# 07: Test results and review passes

All results below are from this branch, run on 2026-12-12 in a Linux container with Playwright's bundled Chromium.

## Automated suites

| Suite | Command | Result |
|---|---|---|
| Engine (Vitest + fast-check) | `pnpm --filter @garagepoker/engine test` | 136 passed (unchanged; the engine wasn't touched) |
| Web unit (layout, chips) | `pnpm --filter web test` | 8 passed (the layout suite covers about 1,400 seat, size and variant combinations) |
| Server (Vitest, workers pool) | `pnpm --filter server test` | 109 passed, including the new **table lookup** tests (exists, doesn't exist, malformed id, foreign origin) |
| Typecheck | `pnpm typecheck` | Clean |
| Lint | `pnpm --filter web exec eslint src e2e` | Clean |
| Browser: table previews | `pnpm --filter web e2e` (`e2e/table.spec.ts`) | States a–t at 4 screen sizes (small phone, phone, tablet, desktop): nothing drawn off-screen, no sideways scroll, nothing over the board, action buttons at least 56 px. The raise panel works by touch, and the sent state blocks a second tap. All passed. |
| Browser: accessibility | `e2e/a11y.spec.ts` | axe-core (WCAG 2.0/2.1/2.2 A and AA rules) on the home page and table states a, b, c, e, g, h, i, l and m at 4 sizes, plus keyboard tests. All passed. |
| Browser: live multi-client | `LIVE=1` + `e2e/live.spec.ts` (needs `wrangler dev` and `next dev`) | 3 passed (see below) |

Totals for the whole Playwright run: 152 tests, of which 138 passed and 14 were skipped. The skips are the live tests when `LIVE` isn't set, and the hardware-keyboard test on touch projects. The 3 live tests then passed on their own with `LIVE=1`.

### What the live tests do

There are three live tests. They run real browser contexts against a real Durable Object.

1. **Main session** (owner at 1440 px, player at 390 px, spectator at 768 px):
   - The owner creates a table and sits.
   - A phone player with a long nickname asks to sit. The owner edits the buy-in to 1500 in the approval popup and approves.
   - The owner starts the game. The phone sees exactly two **face-down** cards for the owner, so no hole cards leak.
   - One action is played from whichever client has the turn.
   - The phone reloads mid-hand and gets the same cards back, with no Sit buttons (so no re-join).
   - The phone goes offline and back online, and the table recovers (`aria-busy` returns to false).
   - A spectator joins and has no hero cards and no face-up opponent cards.
2. **Dead link:** `/t/ZZZZZZZZZZ` shows "This table isn't here" with Start a new table.
3. **Your tables:** a table you created is linked from the home page.

## Running the browser tests on Windows (PowerShell)

```powershell
# terminal 1
cd apps/server; npx wrangler dev
# terminal 2
cd apps/web; pnpm dev
# terminal 3
cd apps/web; pnpm e2e
$env:LIVE = "1"; pnpm e2e -- e2e/live.spec.ts --project=desktop; Remove-Item Env:LIVE
```

## Independent review passes

Three reviewers ran independently, without my notes: one engineering, one visual design and one UX. Each got the code and a running build. Their findings, and what happened to each:

### Engineering review

| Finding | Outcome |
|---|---|
| Grain overlay sat above content and could intercept taps | Fixed: `isolation:isolate` with the layer at `z-index:-1` |
| Dead link reconnected forever | Fixed: the lookup endpoint plus `missing` state disables the socket |
| Pill live region re-mounted on each change, so announcements were lost | Fixed: stable region with a keyed inner span |
| Arming guard was silent; Back re-armed it | Fixed: row fades while unarmed, and arming moved to the parent |
| Fold confirmation not announced | Fixed: sr-only live status |
| Turn chime could try to autoplay | Fixed: silent until the first gesture unlocks audio |
| Dealer button animated `left`/`top` (layout thrash) | Fixed: transition removed |
| `backdrop-filter` blur on large surfaces | Fixed: removed from the table and sheets |
| Sound button had no pressed state | Fixed: `aria-pressed` |
| Lookup endpoint has no rate limit | **Open**: see 10-limitations.md |

### Visual review

| Finding | Outcome |
|---|---|
| Board looked off-centre; felt empty preflop | Fixed: empty wells for undealt cards |
| Off-palette tag tiers; white dealer button | Fixed: graphite/sage/bronze/oxblood tiers, brass dealer |
| Court-card frame looked busy | Fixed: removed |
| Opponent backs too large | Fixed: desktop 46/38 px, phone 40/36/32 px; lozenge only at 44 px and up |
| Folded plates unreadable at 48% | Fixed: 70% with a FOLDED tag |
| Rail too thin on large screens | Fixed: 11–24 px, scaling with the table |
| Mobile plate fonts | Checked: names are already 12 px and stacks 14 px at the smallest tier |
| Home presets as a 2×2 grid | Not done: pills wrap cleanly at every size tested |
| Pot pill close to the top seat's plate and the rail | Not done: nothing overlaps (checked by the e2e overlap test), but the gap is tight on short desktop windows |

### UX review

| Finding | Outcome |
|---|---|
| Codes are case-sensitive and nothing said so | Fixed: said on the dead-link screen |
| No offline signal | Fixed: `offline` event drops and reconnects at once; banner and dimmed felt |
| Your turn hidden under sheets | Fixed: "It's your turn" strip in every dialog |
| R didn't focus the amount | Fixed: R opens the panel with the amount selected |
| Host stack edits prefilled and silent | Fixed: empty field, buttons disabled until typed, "Adding 500…" confirmation |
| Create error off-screen | Fixed: shown in the sticky submit row |
| Unread chat hard to notice on phones | Fixed: Chat button in the top bar while unread |
| Show-cards prompt unclear | Fixed: "Show your cards to the table? Showing is final." |
| The join-code sheet reveals seated names before approval | **Open**: existing server behaviour, out of scope for a visual redesign; see 10-limitations.md |
