import { env, runInDurableObject, SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { CREATE_TABLE_LIMIT, parseAllowedOrigins } from "../src/limits.js";
import { clientKey, type RateLimiter } from "../src/rateLimit.js";
import { freshIp, ORIGIN, token } from "./helpers.js";

const create = (headers: Record<string, string>, body: unknown = { token: token("sec") }) =>
	SELF.fetch("https://gp.test/api/tables", { method: "POST", headers, body: JSON.stringify(body) });
const upgrade = (tableId: string, headers: Record<string, string>) =>
	SELF.fetch(`https://gp.test/api/tables/${tableId}/ws`, { headers: { Upgrade: "websocket", ...headers } });

const ALLOWED_ORIGINS = parseAllowedOrigins(env.ALLOWED_ORIGINS);

describe("allowed origins", () => {
	it("reads exactly the production site and local dev from the ALLOWED_ORIGINS var", () => {
		expect(ALLOWED_ORIGINS).toEqual(["https://garagepoker-flax.vercel.app", "http://localhost:3000"]);
	});

	it("parses the var leniently but fails closed", () => {
		expect(parseAllowedOrigins(" https://a.example/ ,http://localhost:3000,, ")).toEqual([
			"https://a.example",
			"http://localhost:3000",
		]);
		expect(parseAllowedOrigins("")).toEqual([]);
		expect(parseAllowedOrigins(undefined)).toEqual([]);
	});

	it("answers CORS preflight only for allowed origins, echoing the origin", async () => {
		for (const origin of ALLOWED_ORIGINS) {
			const res = await SELF.fetch("https://gp.test/api/tables", { method: "OPTIONS", headers: { Origin: origin } });
			expect(res.status).toBe(204);
			expect(res.headers.get("Access-Control-Allow-Origin")).toBe(origin);
			expect(res.headers.get("Vary")).toBe("Origin");
		}
		const evil = await SELF.fetch("https://gp.test/api/tables", {
			method: "OPTIONS",
			headers: { Origin: "https://evil.example" },
		});
		expect(evil.status).toBe(403);
		expect(evil.headers.get("Access-Control-Allow-Origin")).toBeNull();
	});

	it("creates tables only from allowed origins; never sends a wildcard", async () => {
		const ok = await create({ Origin: "https://garagepoker-flax.vercel.app", "CF-Connecting-IP": freshIp() });
		expect(ok.status).toBe(201);
		expect(ok.headers.get("Access-Control-Allow-Origin")).toBe("https://garagepoker-flax.vercel.app");

		for (const origin of ["https://evil.example", "https://garagepoker-flax.vercel.app.evil.example", "null"]) {
			const res = await create({ Origin: origin, "CF-Connecting-IP": freshIp() });
			expect(res.status).toBe(403);
			expect(res.headers.get("Access-Control-Allow-Origin")).toBeNull();
		}
		// No Origin at all (curl, scripts): rejected.
		expect((await create({ "CF-Connecting-IP": freshIp() })).status).toBe(403);
	});

	it("rejects WebSocket upgrades from other origins or with no origin", async () => {
		const res = await create({ Origin: ORIGIN, "CF-Connecting-IP": freshIp() });
		const { tableId } = (await res.json()) as { tableId: string };
		expect((await upgrade(tableId, { Origin: "https://evil.example" })).status).toBe(403);
		expect((await upgrade(tableId, {})).status).toBe(403);
		const ok = await upgrade(tableId, { Origin: ORIGIN });
		expect(ok.status).toBe(101);
		ok.webSocket!.accept();
		ok.webSocket!.close();
	});
});

describe("rate limit on POST /api/tables", () => {
	it(`allows ${CREATE_TABLE_LIMIT} per minute per IP, then 429 until the window passes`, async () => {
		const ip = "203.0.113.7";
		const headers = { Origin: ORIGIN, "CF-Connecting-IP": ip };
		// Invalid requests count too: the limit is checked before the body.
		expect((await create(headers, { token: "bad" })).status).toBe(400);
		for (let i = 1; i < CREATE_TABLE_LIMIT; i++) expect((await create(headers)).status).toBe(201);

		const limited = await create(headers);
		expect(limited.status).toBe(429);
		expect(Number(limited.headers.get("Retry-After"))).toBeGreaterThan(0);
		expect(Number(limited.headers.get("Retry-After"))).toBeLessThanOrEqual(60);
		expect(limited.headers.get("Access-Control-Allow-Origin")).toBe(ORIGIN);
		expect(((await limited.json()) as { error: string }).error).toMatch(/Too many new tables/);

		// Other IPs are unaffected.
		expect((await create({ Origin: ORIGIN, "CF-Connecting-IP": "203.0.113.8" })).status).toBe(201);

		// A minute later, the same IP can create again.
		await runInDurableObject(env.RATE_LIMITER.getByName(`create-table:${ip}`), (limiter: RateLimiter) => {
			const start = Date.now();
			limiter.now = () => start + 60_001;
		});
		expect((await create(headers)).status).toBe(201);
	});

	it("keys IPv6 clients by /64 and IPv4-mapped addresses by the IPv4 address", () => {
		expect(clientKey("198.51.100.4")).toBe("198.51.100.4");
		expect(clientKey("2001:db8:1:2:aaaa::1")).toBe("2001:db8:1:2::/64");
		expect(clientKey("2001:0db8:0001:0002:ffff:ffff:ffff:ffff")).toBe("2001:db8:1:2::/64");
		expect(clientKey("2001:db8::1")).toBe("2001:db8:0:0::/64");
		expect(clientKey("2001:db8:1:3::1")).not.toBe(clientKey("2001:db8:1:2::1"));
		expect(clientKey("::ffff:192.0.2.9")).toBe("192.0.2.9");
		expect(clientKey(null)).toBe("unknown");
	});
});

describe("table lookup", () => {
	const lookup = (id: string, headers: Record<string, string> = { Origin: ORIGIN }) =>
		SELF.fetch(`https://gp.test/api/tables/${id}`, { headers });

	it("says whether a table exists, so a dead link isn't mistaken for a network problem", async () => {
		const res = await create({ "Content-Type": "application/json", Origin: ORIGIN, "CF-Connecting-IP": freshIp() });
		const { tableId } = (await res.json()) as { tableId: string };
		const found = await lookup(tableId);
		expect(found.status).toBe(200);
		expect(await found.json()).toEqual({ exists: true });
		const missing = await lookup("ZZZZZZZZZZ");
		expect(missing.status).toBe(404);
		expect(await missing.json()).toEqual({ exists: false });
	});

	it("only answers allowed origins, and only well-formed ids", async () => {
		expect((await lookup("ZZZZZZZZZZ", { Origin: "https://evil.example" })).status).toBe(403);
		expect((await lookup("short")).status).toBe(404);
	});
});
