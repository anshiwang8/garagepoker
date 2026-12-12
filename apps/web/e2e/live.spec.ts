import { type Browser, expect, type Page, test } from "@playwright/test";

/**
 * Multi-client tests against a real server: run `npx wrangler dev` in
 * apps/server first, then `LIVE=1 pnpm --filter web e2e e2e/live.spec.ts`.
 * Separate browser contexts are separate players (separate tokens).
 * Skipped unless LIVE=1, so the default e2e run needs no server.
 */
test.skip(!process.env.LIVE, "needs wrangler dev (set LIVE=1)");
test.describe.configure({ mode: "serial" });
// Each test opens its own phone, tablet and desktop contexts: once is enough.
test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "runs once, in the desktop project"));

async function player(browser: Browser, url: string, viewport = { width: 390, height: 844 }): Promise<Page> {
  const ctx = await browser.newContext({ viewport, isMobile: viewport.width < 800, hasTouch: viewport.width < 800 });
  const page = await ctx.newPage();
  await page.goto(url);
  return page;
}

async function sit(page: Page, name: string, owner = false) {
  await page.getByRole("button", { name: /Sit in seat/ }).first().click();
  await page.getByPlaceholder("Nickname").fill(name);
  await page.getByRole("button", { name: owner ? "Sit down" : "Ask to sit" }).click();
}

/** Whoever has the action checks or calls; returns true if someone acted. */
async function actAny(pages: Page[]): Promise<boolean> {
  for (const p of pages) {
    const b = p.getByRole("button", { name: /^(Check|Call)/ });
    if ((await b.count()) && (await b.first().isEnabled())) {
      await p.waitForTimeout(400); // past the misclick guard
      await b.first().click();
      return true;
    }
  }
  return false;
}

test("create, invite, approve, play, refresh, drop and reconnect, watch", async ({ browser, page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByRole("button", { name: "Create private table" }).click();
  await page.waitForURL(/\/t\/[A-Za-z0-9]{10}$/);
  const url = page.url();
  await sit(page, "Host", true);
  await expect(page.locator('[data-box="plate"]', { hasText: "Host" })).toBeVisible();

  // A phone player asks to sit; the host approves with an edited stack.
  const phone = await player(browser, url);
  await sit(phone, "A-very-long-nickname");
  await expect(phone.getByText(/Waiting for the owner to approve/)).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Seat request" })).toBeVisible();
  await page.getByRole("textbox", { name: "Approved amount" }).fill("1500");
  await page.getByRole("button", { name: /^Approve 1500/ }).click();
  await expect(phone.locator('[data-box="plate"]', { hasText: "1500" })).toBeVisible();

  // Start, then play a few actions from whichever client has the turn.
  await page.getByRole("button", { name: "Start game" }).first().click();
  await expect(page.locator('[data-box="hero-cards"]')).toBeVisible();
  // Never another player's hole cards: the phone sees exactly two face-down cards for the host.
  await expect(phone.locator('[data-opp] [aria-label="Face-down card"]')).toHaveCount(2);
  expect(await actAny([page, phone])).toBe(true);

  // Refresh mid-hand: same seat, same cards, no re-join prompt.
  const before = await phone.locator('[data-box="hero-cards"] [role="img"]').evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  await phone.reload();
  await expect(phone.locator('[data-box="hero-cards"]')).toBeVisible();
  const after = await phone.locator('[data-box="hero-cards"] [role="img"]').evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  expect(after).toEqual(before);
  await expect(phone.getByRole("button", { name: /Sit in seat/ })).toHaveCount(0);

  // Network drop: the banner says so and the table fades; it recovers when the network returns.
  await phone.context().setOffline(true);
  await phone.evaluate(() => window.dispatchEvent(new Event("offline")));
  await phone.waitForTimeout(500);
  await phone.context().setOffline(false);
  await phone.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(phone.locator("main[aria-label=Table]")).toHaveAttribute("aria-busy", "false", { timeout: 15_000 });

  // A spectator sees the table but no hole cards except their own (none).
  const watcher = await player(browser, url, { width: 768, height: 1024 });
  await expect(watcher.locator("[data-mode]")).toHaveCount(1);
  await expect(watcher.locator('[data-box="hero-cards"]')).toHaveCount(0);
  const faces = await watcher.locator('[data-opp] .card-face').count();
  expect(faces).toBe(0);
});

test("a dead table link says so", async ({ page }) => {
  await page.goto("/t/ZZZZZZZZZZ");
  await expect(page.getByRole("heading", { name: "This table isn't here" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("link", { name: "Start a new table" })).toBeVisible();
});

test("your tables: a table you opened is one tap away on the home page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Create private table" }).click();
  await page.waitForURL(/\/t\//);
  const id = page.url().split("/").pop()!;
  await expect(page.locator("[data-mode]")).toHaveCount(1);
  await page.goto("/");
  await expect(page.locator(`a[href="/t/${id}"]`)).toBeVisible();
});
