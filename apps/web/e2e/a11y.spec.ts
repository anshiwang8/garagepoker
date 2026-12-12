import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Automated WCAG 2.2 A/AA checks (axe-core) on the home page and a spread of
 * table states. axe can't judge everything (focus order, meaning); the
 * keyboard tests below and docs/redesign/08-accessibility.md cover the rest.
 */
const PAGES = ["/", ...["a", "b", "c", "e", "g", "h", "i", "l", "m"].map((s) => `/dev/table-states?state=${s}`)];

for (const path of PAGES) {
  test(`no WCAG A/AA violations: ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForTimeout(600);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} × ${v.nodes[0]?.target.join(" ")}`);
    expect(summary).toEqual([]);
  });
}

test("keyboard: Options opens a dialog, focus moves in, Escape returns it", async ({ page }) => {
  await page.goto("/dev/table-states?state=e");
  const options = page.getByRole("button", { name: "Options" });
  await options.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Options" });
  await expect(dialog).toBeVisible();
  await expect(dialog).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(options).toBeFocused();
});

test("keyboard: F asks twice when a check is free", async ({ page, isMobile }) => {
  test.skip(!!isMobile, "hardware keyboard shortcuts");
  await page.goto("/dev/table-states?state=t");
  await expect(page.getByRole("group", { name: "Your turn" })).toBeVisible();
  await page.waitForTimeout(500);
  await page.keyboard.press("f");
  await expect(page.getByRole("button", { name: /Tap again/ })).toBeVisible();
  await page.keyboard.press("f");
  // Sent: the dev preview has no server, so the row stays in its sent state.
  await expect(page.getByRole("group", { name: "Your turn" })).toHaveAttribute("aria-busy", "true");
});
