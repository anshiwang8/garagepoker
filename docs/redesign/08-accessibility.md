# 08: Accessibility (target: WCAG 2.2 AA)

## How it was checked

- **Automated:** `@axe-core/playwright` (devDependency, added for this) runs the `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa` and `wcag22aa` rules. It covers the home page and table states a, b, c, e, g, h, i, l and m at four screen sizes, in `apps/web/e2e/a11y.spec.ts`. It now reports **0 violations**.
- **Keyboard tests (automated):**
  - Options opens with focus inside the dialog, Escape closes it, and focus returns to the Options button.
  - With a free check, F asks first ("Fold?") and a second F folds.
- **Manual checks:** tab order on the home page and the table, focus visibility on every control, 200% browser zoom at 1440 px, reduced motion (both the system setting and the in-app preference), and the screen-reader names of cards, plates and timers (read through the accessibility tree in Playwright).
- **Not done:** testing with real assistive technology (VoiceOver, TalkBack, NVDA) on real devices. See 10-limitations.md.

## Issues found and fixed

| Issue (WCAG SC) | Fix |
|---|---|
| Cards had no text alternative (1.1.1) | Every card is `role="img"` with a name like "Queen of hearts" or "Face-down card" |
| `aria-label` on a plain board `div` (4.1.2, axe aria-prohibited-attr) | Board rows are `role="group"` |
| Sidebar tablist contained the hide button (4.1.2, axe aria-required-children) | Hide button moved out of the tablist |
| Visible label not in accessible name: home link, Sit, Show-card buttons (2.5.3) | Removed `aria-label`; visible text plus sr-only words ("Sit" + " in seat 3") |
| Timer bar was decorative only (1.3.1, 4.1.2) | `role="timer"`, and the plate's name includes "to act, 12 seconds" |
| Status changes not announced (4.1.3) | Stable `role="status"` regions for the status pill, fold confirmation, host stack edits, the your-turn strip and the connection banner |
| Sound and Away toggles had no state (4.1.2) | `aria-pressed` |
| Misclick risk on the action row (2.5.x intent; SPEC behaviour) | 350 ms arming guard; a free check asks before folding |
| Touch targets (2.5.8) | Every button is at least 44 px (`min-h-11`); action keys are at least 56 px; the "Details" link has an enlarged hit area |
| Dialog focus (2.4.3, 2.1.2) | Focus trap, Escape, focus return, and `aria-modal` |
| Motion (2.3.3) | All keyframes off under `prefers-reduced-motion` or the "Reduce motion" preference |

## Contrast of the main pairs

Measured with the WCAG relative-luminance formula. AA needs 4.5:1 for body text and 3:1 for large text and UI parts.

| Pair | Colours | Ratio |
|---|---|---|
| Text on panel | `#f3eee2` on `#171a18` | 15.1:1 |
| Muted text on panel | `#9a9384` on `#171a18` | 5.7:1 |
| Plate name (ivory-400) on plate | `#b9b1a0` on `#1d201e` | 7.7:1 |
| Primary button text | `#15130f` on `#f3eee2` | 16.0:1 |
| Felt text on felt | `#d6e3d9` on `#1f3a2d` | 9.3:1 |
| Felt muted on felt | `#93ab9b` on `#1f3a2d` | 5.0:1 |
| Brass on panel | `#c9ab6c` on `#171a18` | 8.0:1 |
| Fold / error text | `#e0716b` on `#171a18` | 5.6:1 |
| Tag tiers, white text | on `#343935` / `#2f6a44` / `#6f5a33` / `#9e2f35` | 11.1 / 6.1 / 6.2 / 6.8:1 |
| Suits on card stock | ♠ ♥ ♦ ♣ on `#fbf8f1` | 16.8 / 6.2 / 6.6 / 5.6:1 |
| Faint (ivory-600) on panel | `#7a7468` on `#171a18` | 3.8:1 (placeholders and decorative text only) |

## Known gaps

- `faint` (3.8:1) is used for input placeholders. Each field also has a visible label, but placeholders below 4.5:1 are a judgement call. They should be raised if they ever carry instructions.
- The felt layout is visual. A screen-reader user gets plates, cards and the pot as named elements in seat order, but not their position around the table.
- No testing with real assistive technology on real devices yet.
