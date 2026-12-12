# 05: Design system ("Club Room")

The design system's source of truth is `apps/web/src/app/globals.css`: Tailwind 4 `@theme` tokens plus a few material classes. This page explains those tokens; it doesn't replace them. The old semantic token names (`ink`, `panel`, `accent`, `act`, `danger`, `chip`, `tier-*`, `timer-*` and so on) are kept and now point at the new palette, so no component had to change token names.

## Colour

### Primitives

| Family | Steps | Use |
|---|---|---|
| Graphite | 950 `#0c0d0c` · 900 `#121413` · 850 `#171a18` · 800 `#1d201e` · 700 `#272b28` · 600 `#343935` · 500 `#4a504b` | The room, panels, plates and secondary keys |
| Ivory | 50 `#fbf8f1` · 100 `#f3eee2` · 200 `#e6dfcf` · 400 `#b9b1a0` · 500 `#9a9384` · 600 `#7a7468` | Text, card stock and the one primary action |
| Brass | 300 `#dcc48f` · 400 `#c9ab6c` · 600 `#8c7449` | Status only: owner ★, dealer, winners, Host |
| Oxblood | 300 `#f09a95` · 400 `#e0716b` · 600 `#9e2f35` · 700 `#7c232a` | Fold, leave, kick, errors, the GP card back |
| Sage | 300 `#a9d4b3` · 500 `#5f9e72` · 700 `#2f6a44` | Success, toggles, timer "ok", net wins |
| Felt | `#1f3a2d` / `#142a20`, text `#d6e3d9`, muted `#93ab9b` | Table cloth (other felts come from the Appearance preference) |
| Suits (on card) | ♠ `#17181a` ♥ `#b3242e` ♦ `#1f54b5` ♣ `#23714a` | Four-colour deck; two-colour folds ♦→♥ and ♣→♠ |

### Semantic roles

- `accent` = ivory-100, with `on-accent` = graphite-950. This is the primary button and the active plate.
- `danger` = oxblood-600, with `danger-text` = oxblood-400.
- `tier-1..4` are the hand-strength tags: graphite, sage, bronze `#6f5a33` and oxblood. White text on each is at least 6:1.
- `timer-ok`, `timer-warn` and `timer-low` are sage-700, amber `#a8781f` and red `#9b2227`. `bank` is bronze `#6f5a33`.

The measured contrast pairs are listed in 08-accessibility.md.

## Type

| Role | Face | Size / weight |
|---|---|---|
| Interface | Instrument Sans (variable, `wdth` axis for narrow plates) | 12.5–16 px; 500/600 |
| Card ranks, pot, dialog titles, wordmark | Fraunces (variable, `opsz` axis only) | 14 px and up, never smaller |
| Numbers | Instrument Sans with `tabular-nums` (`.tabular`) | Stacks, bets, timers |

Both fonts are self-hosted through `next/font`. About 124 KB is preloaded in total, after dropping Fraunces's SOFT axis.

## Space, radius, elevation, motion

- Radius: `xs` 4 px, `sm` 6 px, `md` 10 px (plates and buttons), `lg` 14 px, `xl` 20 px (sheets). Cards use 9% of their width.
- Shadows: `--shadow-1/2/3`, from a hairline lift up to a floating sheet. The rest of the depth comes from 1 px inset highlights (`rgb(255 255 255 / .05–.07)`), not big blurs.
- Easing: `--ease-out` `cubic-bezier(.22,1,.36,1)` for arrivals and `--ease-in-out` for state changes.
- Keyframes: `deal-in` (hole cards), `board-in` (staggered 130 ms), `settle` (bet and pot amounts), `fade-up` (result lines and toasts), `sheet-up` and `scrim-in` (dialogs), and `turn-arrive` (active plate).
- Motion is turned off by `prefers-reduced-motion` or by the in-app "Reduce motion" preference (`data-motion="reduce"`).

## Materials

- `.grain`: a 2% SVG noise over the room. It sits on its own stacking layer (`isolation: isolate`, `z-index: -1`) so it never covers content.
- `.table-rail`: an oiled walnut gradient with a brass hairline (`--rail` sets the width, which ranges from 11 to 24 px with the table size).
- `.table-felt`: a radial cloth gradient with a faint betting line.
- `.card-face`: ivory stock with an inner edge. `CardBack` draws a lattice from two repeating gradients, plus a GP lozenge at 44 px and wider. Its colour comes from the Appearance preference (`--back-1..3`, `--back-line`).

## Components

| Component | File | Notes |
|---|---|---|
| PlayingCard / CardBack / SuitIcon | `components/table/PlayingCard.tsx` | Custom SVG suits (no Unicode glyphs). `role="img"` with names like "Ace of spades". |
| NamePlate, BetChip, DealerButton, SitButton | `components/table/Seat.tsx` | Graphite plate, ivory when active. 3 px `role="timer"` bar. Corner tag (CHECK, FOLDED, ALL IN…). |
| Felt, Rail, Center | `components/table/Felt.tsx` | Pot pill, result line, board with empty wells, rabbit-hunt strip, table info |
| ActionZone (ActButton, RaisePanel, ShowCardsBar) | `components/table/ActionZone.tsx` | Tones: `primary` ivory, `raise` graphite, `fold` oxblood rule, `foldArmed` oxblood fill. 350 ms arming guard. |
| TopBar (BarButton, SquareIcon, Monogram) | `components/table/TopBar.tsx` | Icon above label on phones, inline at `lg`. `aria-pressed` for Sound and Away. |
| Button, Modal, Field, Toggle, ChipInput, CopyLinkButton | `components/ui.tsx` | Buttons are at least 44 px. Modal is a sheet on phones and centred at `sm`, with a focus trap, Escape and focus return. It shows an "It's your turn" strip when it's your turn. |
| SettingsForm | `components/SettingsForm.tsx` | Two-column variant cards, segmented controls, and a sticky submit row with a config summary and errors |
| Home extras | `components/home/HomeExtras.tsx` | HeroCards, Your tables, Appearance |

## Rules of use

1. Only one ivory (`primary`) control per view.
2. Never use brass on something you can press, except the "Details" text link on the felt.
3. Use oxblood only for actions that lose something, and for errors.
4. Don't use Fraunces below 14 px.
5. Every new colour pair needs AA contrast (4.5:1 for text, 3:1 for large text and UI parts). Add it to the table in 08-accessibility.md.
