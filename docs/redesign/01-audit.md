# 01: Baseline audit

Date: 2026-12-12. Baseline: the `main` commit this branch started from. Everything was run locally: `next dev` on port 3000 and `wrangler dev` on port 8787. The deployed site and its workers.dev server were blocked by this environment's network proxy, so they couldn't be inspected.

## How it was audited

- I read SPEC.md, CLAUDE.md and every file under `apps/web/src`, plus the server routes in `apps/server/src/index.ts`.
- I played a live session with four clients at once: the owner at 1440×900, and guests at 390×844 (phone), 768×1024 (tablet) and 1024×768 (small laptop). I created a table, asked for seats, approved them, played hands, opened the raise panel, refreshed mid-hand, went offline and back, watched as a spectator, and opened a dead link. The script is reproduced in `apps/web/e2e/live.spec.ts`, and the screenshots are in `screenshots/before/`.
- I captured the 20 mocked table states (`/dev/table-states?state=a..s`) at 360, 390, 768, 1024 and 1440 px.
- I took performance measurements from production builds (see 09-performance.md).

## What already worked (and was kept)

- The engine, protocol and server are solid: the server is authoritative, views are built per seat, and every amount is in integer cents. None of that was touched, except for one read-only lookup route (see below).
- `layout.ts` is a well-tested pure layout. It shrinks seats and cards until nothing overlaps, and `layout.test.ts` checks about 1,400 combinations. The redesign kept it and only changed its sizes.
- The SPEC §7 behaviours (three zones, button order, keyboard shortcuts, tags, timers, the raise panel and its presets) were already right. Richard confirmed they stay; only their visuals change.

## Problems found

Severity: **H** affects play or trust, **M** affects clarity or polish, **L** is cosmetic.

| # | Area | Finding | Sev |
|---|------|---------|-----|
| 1 | Identity | Saturated casino greens, pure-white plates and a bright green primary button. It read as a generic web poker clone rather than a premium card game. The top bar showed only the letters "GP". | M |
| 2 | Cards | Default font ranks and Unicode suit glyphs, whose shapes vary by platform. Opponent backs were plain red with a faint pattern. No accessible names on cards. | M |
| 3 | Buttons | Raise and Check/Call were both green and all labels were uppercase, so the "safe" action wasn't distinct from raising. Fold was always one tap, even when a check was free. | H |
| 4 | Misclicks | The action row could take a tap the instant it appeared, so a tap aimed at the previous screen (for example "Back" on the raise panel) could act. | H |
| 5 | Dead links | A link to a table that doesn't exist kept reconnecting forever behind a spinner. Table codes are case-sensitive and nothing said so. | H |
| 6 | Offline | Going offline wasn't noticed until the socket timed out (tens of seconds). The felt stayed fully live-looking. | H |
| 7 | Your turn | No signal at all if your eyes were elsewhere or a sheet was open: no sound, and dialogs covered the action row. | M |
| 8 | Home | A single settings column, with Join below the fold on phones. No way back to a table you'd just been at. | M |
| 9 | Host tools | The stack amount in Players was prefilled with 100 BB, so it was one tap from an accidental change. There was no feedback after Add/Remove/Set. | M |
| 10 | Board | Dealt cards sat left in a 5-card row with no wells, so the flop looked off-centre and the felt looked empty preflop. | L |
| 11 | Seats | Folded plates faded to 48% opacity and became hard to read. The hand-strength tag colours (blue, teal, purple) clashed with the felt. | L |
| 12 | Phone chat | Unread chat was only a dot on Options. | L |
| 13 | Accessibility | Cards had no names, timers had no role, the board had `aria-label` on a plain div (axe: aria-prohibited-attr), the tablist contained a non-tab, and several visible labels didn't match their accessible names (axe: label-content-name-mismatch). | M |
| 14 | Create errors | A failed create showed its error below the sticky submit row, off-screen on phones. | M |

The full list of review findings that came later, and how each was handled, is in 07-test-results.md.
