import { DEFAULT_SETTINGS, type RandomSource, type TableSettings, validateConfig } from "@garagepoker/engine";
import {
  type ClientMessageType,
  clientMessageSchema,
  createTableSchema,
  encode,
  MAX_CLIENT_MESSAGE_BYTES,
  type ServerMessage,
} from "@garagepoker/protocol";
import { DurableObject } from "cloudflare:workers";
import { clientKey } from "./rateLimit.js";
import { newTableData, randomId, Table, type TableData, TableError } from "./table.js";
import { seal } from "./fairness.js";
import {
	ALARM_CLAMP_MS,
	CREATE_TABLE_LIMIT,
	CREATE_TABLE_WINDOW_MS,
	MESSAGE_BURST,
	MESSAGE_WINDOW_MS,
	parseAllowedOrigins,
	scheduleAlarm,
	STALE_SOCKET_MS,
} from "./limits.js";
import { buildReplay, canReview, replayText } from "./replay.js";
import { HISTORY_KEEP, handKey, type StoredHand } from "./session.js";
import { upgradeTableData } from "./upgrade.js";
import { buildView } from "./view.js";

export { RateLimiter } from "./rateLimit.js";

const cryptoRandom: RandomSource = (buf) => {
	crypto.getRandomValues(buf);
};

interface Attachment {
	/** Set by the "hello" message. */
	playerId: string | null;
	/** Real time (ms) of the last message from this socket, or when it opened. */
	seenAt?: number;
}


/**
 * One TableRoom per table. Validates every message with Zod, runs it through
 * the Table rules, persists the table (so it survives hibernation), then
 * sends each connection its own redacted view.
 */
export class TableRoom extends DurableObject<Env> {
	private data: TableData | null = null;

	/** The clock. Tests replace this to drive timers. */
	now: () => number = () => Date.now();
	/** Real time, for socket liveness (keep-alive timestamps are real). Tests may replace it. */
	realNow: () => number = () => Date.now();
	/** In memory only; resets when the object hibernates, which is fine for a rate limit. */
	private budgets = new Map<WebSocket, { start: number; count: number }>();

	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		ctx.blockConcurrencyWhile(async () => {
			const stored = (await ctx.storage.get<TableData>("table")) ?? null;
			// Saves from an older deploy get any newer fields filled in; written back on the next change.
			if (stored) {
				stored.settings = { ...DEFAULT_SETTINGS, ...stored.settings };
				if (stored.pendingSettings) stored.pendingSettings = { ...DEFAULT_SETTINGS, ...stored.pendingSettings };
				upgradeTableData(stored);
			}
			this.data = stored;
		});
		// Keep-alive pings are answered without waking the object.
		ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
	}

	/** RPC from the Worker: is this id a table? (Lets a page tell a dead link from a network problem.) */
	async exists(): Promise<boolean> {
		return this.data !== null;
	}

	/** RPC from the Worker. Returns false if this id is already a table. */
	async create(id: string, ownerToken: string, settings: TableSettings): Promise<boolean> {
		if (this.data) return false;
		this.data = newTableData(id, ownerToken, settings, { now: this.now(), random: cryptoRandom });
		await this.persist(new Table(this.data, this.deps()));
		return true;
	}

	async fetch(request: Request): Promise<Response> {
		if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
			return new Response("Expected a WebSocket upgrade", { status: 426 });
		}
		// Ended tables still accept connections so players can see the final ledger.
		if (!this.data) return new Response("Table not found", { status: 404 });
		const { 0: client, 1: server } = new WebSocketPair();
		this.ctx.acceptWebSocket(server);
		server.serializeAttachment({ playerId: null, seenAt: this.realNow() } satisfies Attachment);
		return new Response(null, { status: 101, webSocket: client });
	}

	async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
		if (!this.data) return ws.close(1011, "Table not found");
		if (!this.withinBudget(ws)) return send(ws, { type: "error", message: "Too many messages: slow down" });
		ws.serializeAttachment({ ...attachment(ws), seenAt: this.realNow() } satisfies Attachment);
		if (typeof raw !== "string" || raw.length > MAX_CLIENT_MESSAGE_BYTES) {
			return send(ws, { type: "error", message: "Message too large or not text" });
		}
		let json: unknown;
		try {
			json = JSON.parse(raw);
		} catch {
			return send(ws, { type: "error", message: "Message is not valid JSON" });
		}
		const parsed = clientMessageSchema.safeParse(json);
		if (!parsed.success) {
			return send(ws, { type: "error", message: `Invalid message: ${parsed.error.issues[0]?.message}` });
		}
		const m = parsed.data;

		if (m.type === "hello") {
			const before = attachment(ws);
			await this.mutate(
				ws,
				m.type,
				(table) => {
					const playerId = table.hello(m.token);
					ws.serializeAttachment({ ...before, playerId } satisfies Attachment);
				},
				undefined,
				// Rolled back: this socket must not keep a player id the table doesn't know.
				() => ws.serializeAttachment(before),
			);
			return;
		}
		const playerId = attachment(ws).playerId;
		if (!playerId) return send(ws, { type: "error", message: "Send hello first", for: m.type });
		// Read-only: answered to this socket alone, no state change or broadcast.
		if (m.type === "getReplay") {
			const stored = m.hand !== undefined && m.hand !== this.data.prevRecord?.hand ? await this.storedHand(m.hand) : null;
			if (m.hand !== undefined && m.hand !== this.data.prevRecord?.hand && !stored) {
				return send(ws, { type: "replay", replay: null });
			}
			return send(ws, { type: "replay", replay: buildReplay(this.data, playerId, stored) });
		}
		if (m.type === "getHistory") return send(ws, { type: "history", entries: this.historyFor(playerId) });
		if (m.type === "exportHistory") return send(ws, { type: "historyExport", text: await this.exportFor(playerId) });
		await this.mutate(ws, m.type, (table) => table.handle(playerId, m));
	}

	async webSocketClose(ws: WebSocket): Promise<void> {
		this.budgets.delete(ws);
		await this.mutate(null, undefined, () => {}, ws);
	}

	async webSocketError(ws: WebSocket): Promise<void> {
		await this.mutate(null, undefined, () => {}, ws);
	}

	async alarm(): Promise<void> {
		this.closeStaleSockets();
		await this.mutate(null, undefined, () => {});
	}

	/** True while a socket is within its message budget. */
	private withinBudget(ws: WebSocket): boolean {
		const now = this.realNow();
		const b = this.budgets.get(ws);
		if (!b || now - b.start >= MESSAGE_WINDOW_MS) {
			this.budgets.set(ws, { start: now, count: 1 });
			return true;
		}
		b.count++;
		return b.count <= MESSAGE_BURST;
	}

	/** Has this socket been heard from lately (a message, or a keep-alive ping)? */
	private isLive(ws: WebSocket): boolean {
		const pinged = this.ctx.getWebSocketAutoResponseTimestamp(ws)?.getTime() ?? 0;
		const last = Math.max(attachment(ws).seenAt ?? 0, pinged);
		// (Sockets from before seenAt existed have neither: treat them as live.)
		return last === 0 || this.realNow() - last < STALE_SOCKET_MS;
	}

	/** Closes sockets that went silent (a half-open connection); the client reconnects if it's still there. */
	private closeStaleSockets(): void {
		for (const ws of this.ctx.getWebSockets()) {
			if (!this.isLive(ws)) {
				try {
					ws.close(4000, "No keep-alive");
				} catch {
					// Already closing.
				}
			}
		}
	}

	// -------------------------------------------------------------------------

	private connectedIds(closing?: WebSocket): Set<string> {
		const ids = new Set<string>();
		for (const ws of this.ctx.getWebSockets()) {
			if (ws === closing || !this.isLive(ws)) continue;
			const id = attachment(ws).playerId;
			if (id) ids.add(id);
		}
		return ids;
	}

	private deps(closing?: WebSocket) {
		return { now: this.now(), random: cryptoRandom, connected: this.connectedIds(closing) };
	}

	/**
	 * Applies a change and everything that follows from it (timers, presence),
	 * then persists and broadcasts.
	 *
	 * A player's mistake (TableError) leaves the table untouched. Anything else
	 * is a bug: the change is undone, and if the table can't even run its own
	 * timers without it (state that throws on every wake), the hand is
	 * cancelled with stacks restored and the table paused, rather than left
	 * frozen with no alarm. Either way the table is saved and its next alarm
	 * set.
	 */
	private async mutate(
		ws: WebSocket | null,
		type: ClientMessageType | undefined,
		change: (table: Table) => void,
		closing?: WebSocket,
		onRollback?: () => void,
	): Promise<void> {
		if (!this.data) return;
		const before = structuredClone(this.data);
		let table: Table;
		try {
			change(new Table(this.data, this.deps(closing)));
			table = await this.advance(closing);
		} catch (err) {
			this.data = before;
			onRollback?.();
			const message = err instanceof TableError ? err.message : "Something went wrong";
			if (ws) send(ws, { type: "error", message, ...(type && { for: type }) });
			if (err instanceof TableError) return;
			console.error("TableRoom error", err);
			try {
				table = await this.advance(closing);
			} catch (again) {
				console.error("TableRoom recovering: cancelling the hand", again);
				this.data = structuredClone(before);
				table = new Table(this.data, this.deps(closing));
				table.recover();
				table.syncPresence();
			}
		}
		if (table.shouldDelete()) {
			await this.destroy();
			return;
		}
		this.data.rev++;
		await this.persist(table);
		this.broadcast(closing);
	}

	/** Presence and timers after a change; commits to a new hand's deck before anyone sees it. */
	private async advance(closing?: WebSocket): Promise<Table> {
		// hello may have added a connection, so recompute presence before timers.
		const table = new Table(this.data!, this.deps(closing));
		table.syncPresence();
		table.tick();
		if (this.data!.fairness && this.data!.fairness.commitment === null) await seal(this.data!.fairness);
		return table;
	}

	/** A finished hand's full record from storage (not the last hand: that's in the table record). */
	private async storedHand(hand: number): Promise<StoredHand | null> {
		return (await this.ctx.storage.get<StoredHand>(handKey(hand))) ?? null;
	}

	/** The history list for one viewer, newest first. */
	private historyFor(playerId: string) {
		const data = this.data!;
		if (!canReview(data, playerId)) return [];
		return [...(data.session?.history ?? [])].reverse().map((h) => ({
			hand: h.hand,
			endedAt: h.endedAt,
			variant: h.variant,
			pot: h.pot,
			winners: h.winners,
			best: h.best?.label ? `${h.best.nickname}: ${h.best.label}` : null,
			yourNet: h.players.find((p) => p.playerId === playerId)?.net ?? null,
		}));
	}

	/** The viewer's permitted history as text, oldest hand first. */
	private async exportFor(playerId: string): Promise<string> {
		const data = this.data!;
		const history = data.session?.history ?? [];
		if (!canReview(data, playerId) || history.length === 0) return "";
		const wanted = history.map((h) => h.hand).filter((n) => n !== data.prevRecord?.hand);
		const loaded = new Map<string, StoredHand>();
		// storage.get takes at most 128 keys at a time.
		for (let i = 0; i < wanted.length; i += 128) {
			const got = await this.ctx.storage.get<StoredHand>(wanted.slice(i, i + 128).map(handKey));
			for (const [k, v] of got) loaded.set(k, v);
		}
		const blocks: string[] = [];
		for (const h of history) {
			const stored = h.hand === data.prevRecord?.hand ? null : (loaded.get(handKey(h.hand)) ?? undefined);
			if (stored === undefined) continue;
			const replay = buildReplay(data, playerId, stored);
			if (!replay) continue;
			const seat = h.players.find((p) => p.playerId === playerId)?.seat ?? null;
			blocks.push(replayText(replay, { variant: h.variant, endedAt: h.endedAt, cents: data.settings.displayCents, viewerSeat: seat }));
		}
		return `GaragePoker table ${data.id}: your hand history (your cards, and cards that were shown)\n\n${blocks.join("\n\n")}\n`;
	}

	private async persist(table: Table): Promise<void> {
		// Finished hands go to their own keys (last HISTORY_KEEP), so the table record stays small.
		const outbox = this.data?.session?.outbox ?? [];
		if (outbox.length > 0) {
			for (const h of outbox) {
				await this.ctx.storage.put(handKey(h.hand), h);
				if (h.hand > HISTORY_KEEP) await this.ctx.storage.delete(handKey(h.hand - HISTORY_KEEP));
			}
			this.data!.session!.outbox = [];
		}
		await this.ctx.storage.put("table", this.data);
		const next = table.nextAlarm();
		if (next === null) {
			await this.ctx.storage.deleteAlarm();
			return;
		}
		const { at, clamped } = scheduleAlarm(next.at, this.now());
		if (clamped) {
			console.warn(
				`TableRoom ${this.data?.id}: "${next.timer}" alarm was due at ${new Date(next.at).toISOString()}, ` +
					`not in the future; clamped to +${ALARM_CLAMP_MS / 1000} s to avoid an alarm loop`,
			);
		}
		await this.ctx.storage.setAlarm(at);
	}

	private broadcast(closing?: WebSocket): void {
		if (!this.data) return;
		const connected = this.connectedIds(closing);
		const now = this.now();
		for (const ws of this.ctx.getWebSockets()) {
			if (ws === closing) continue;
			const playerId = attachment(ws).playerId;
			if (playerId) send(ws, { type: "view", view: buildView(this.data, playerId, connected, now) });
		}
	}

	private async destroy(): Promise<void> {
		for (const ws of this.ctx.getWebSockets()) ws.close(1000, "Table closed");
		this.data = null;
		await this.ctx.storage.deleteAlarm();
		await this.ctx.storage.deleteAll();
	}
}

function attachment(ws: WebSocket): Attachment {
	return (ws.deserializeAttachment() as Attachment | null) ?? { playerId: null };
}

function send(ws: WebSocket, message: ServerMessage): void {
	try {
		ws.send(encode(message));
	} catch {
		// The socket closed; its close handler will clean up.
	}
}

// ---------------------------------------------------------------------------
// Worker: routes HTTP and WebSocket requests to the right TableRoom.
// ---------------------------------------------------------------------------

/**
 * The request's Origin if it's allowed, else null. Browsers always send
 * Origin on cross-origin POSTs and WebSocket upgrades, so a missing Origin
 * (curl, scripts) is rejected too. This stops other websites from using a
 * visitor's browser against the API; it can't stop non-browser clients,
 * which can send any Origin — that's what the rate limit is for.
 */
function allowedOrigin(request: Request, env: Env): string | null {
	const origin = request.headers.get("Origin");
	return origin !== null && parseAllowedOrigins(env.ALLOWED_ORIGINS).includes(origin) ? origin : null;
}

function corsHeaders(origin: string | null): Record<string, string> {
	const headers: Record<string, string> = { Vary: "Origin" };
	if (origin) {
		headers["Access-Control-Allow-Origin"] = origin;
		headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
		headers["Access-Control-Allow-Headers"] = "Content-Type";
		headers["Access-Control-Max-Age"] = "600";
	}
	return headers;
}

function json(body: unknown, status: number, origin: string | null, extra: Record<string, string> = {}): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json", ...corsHeaders(origin), ...extra },
	});
}

const WS_PATH = /^\/api\/tables\/([A-Za-z0-9]{10})\/ws$/;
const INFO_PATH = /^\/api\/tables\/([A-Za-z0-9]{10})$/;

export default {
	async fetch(request, env): Promise<Response> {
		const url = new URL(request.url);
		const origin = allowedOrigin(request, env);

		if (request.method === "OPTIONS") {
			return new Response(null, { status: origin ? 204 : 403, headers: corsHeaders(origin) });
		}

		if (url.pathname === "/api/tables" && request.method === "POST") {
			if (!origin) return json({ error: "Origin not allowed" }, 403, null);

			// Counted before the body is read, so malformed requests count too.
			const key = clientKey(request.headers.get("CF-Connecting-IP"));
			const limit = await env.RATE_LIMITER.getByName(`create-table:${key}`).take(
				CREATE_TABLE_LIMIT,
				CREATE_TABLE_WINDOW_MS,
			);
			if (!limit.allowed) {
				return json(
					{ error: `Too many new tables. Try again in ${limit.retryAfterSec} s.` },
					429,
					origin,
					{ "Retry-After": String(limit.retryAfterSec) },
				);
			}

			const text = await request.text();
			if (text.length > MAX_CLIENT_MESSAGE_BYTES) return json({ error: "Request too large" }, 413, origin);
			let body: unknown;
			try {
				body = JSON.parse(text);
			} catch {
				return json({ error: "Body must be JSON" }, 400, origin);
			}
			const parsed = createTableSchema.safeParse(body);
			if (!parsed.success) return json({ error: "Invalid request", issues: parsed.error.issues }, 400, origin);
			const settings: TableSettings = { ...DEFAULT_SETTINGS, ...parsed.data.settings };
			const issues = validateConfig(settings);
			if (issues.length) return json({ error: "Invalid settings", issues }, 400, origin);
			// 62^10 ids: collisions are vanishingly rare, but retry anyway.
			for (let attempt = 0; attempt < 3; attempt++) {
				const tableId = randomId(10, cryptoRandom);
				if (await env.TABLE.getByName(tableId).create(tableId, parsed.data.token, settings)) {
					return json({ tableId }, 201, origin);
				}
			}
			return json({ error: "Could not create a table" }, 500, origin);
		}

		// Does a table exist? A WebSocket upgrade can't show its 404 to the page, so
		// the table page asks here when it can't connect. Reveals nothing else.
		const info = INFO_PATH.exec(url.pathname);
		if (info && request.method === "GET") {
			if (!origin) return json({ error: "Origin not allowed" }, 403, null);
			const exists = await env.TABLE.getByName(info[1]!).exists();
			return json({ exists }, exists ? 200 : 404, origin, { "Cache-Control": "no-store" });
		}

		const ws = WS_PATH.exec(url.pathname);
		if (ws && request.method === "GET") {
			// Blocks cross-site WebSocket hijacking from other websites.
			if (!origin) return new Response("Origin not allowed", { status: 403 });
			return env.TABLE.getByName(ws[1]!).fetch(request);
		}

		return json({ error: "Not found" }, 404, origin);
	},
} satisfies ExportedHandler<Env>;
