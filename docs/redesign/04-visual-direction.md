# 04: Visual direction

The brief asked for a premium digital card game feel, with no casino glitz and no landing page. I explored three directions against the same four screens: the phone table on your turn, the desktop table at showdown, the raise panel and the home page.

## The three directions

### A. Architectural

A flat charcoal room, a felt drawn as a thin outline, square plates, a monospace stack font, and one signal colour (signal orange) for your turn.

- **For:** very legible, cheap to render, and nothing like any competitor.
- **Against:** it reads as a trading dashboard, not a card game. Without a rail or material, the felt loses its sense of "a table we're sitting at". Monospace numbers are wide, so plates grow on phones. Orange and red suits compete.

### B. Precision

A cool blue-black, a glassy felt, neon-thin accents and heavy use of blur and glow.

- **For:** looks "app-like" and modern in a screenshot.
- **Against:** blur and glow are costly on low-end phones (a measured INP risk), contrast is fragile over glass, and it is the look most real-money apps already use. That pushes away from "home game with friends".

### C. Modern Heritage, chosen and refined as "Club Room"

A warm graphite room, an oiled walnut rail with a brass hairline, muted forest cloth, ivory cards and controls, and a serif for ranks and the pot.

- **For:** it evokes a private card room, not a casino. Warm neutrals let the suits and the one ivory primary action carry the meaning. It needs no blur: materials are gradients plus a 2% grain.
- **Against / risks:** serifs at small sizes, and brown on green contrast. Both were handled: the serif (Fraunces, optical-size axis) is used only at 14 px and above, and every text pair was checked for WCAG AA (see 08-accessibility.md).

## Principles that came out of it

1. **One ivory thing at a time.** The primary action (Check/Call, Create table, Copy link) is ivory. Everything else is graphite, so your eye lands on the safe move.
2. **Brass means status, never action.** It is used for the owner ★, the dealer button, winners' glow and the Host label. Never for a button you press.
3. **Oxblood means "this costs you".** It is used for Fold, Leave seat, Kick and errors.
4. **Material, not effects.** Walnut, cloth and card stock are drawn with gradients and a shared grain. No backdrop blur on the table.
5. **Quiet motion.** Deal-in, board-in, a chip settle and the turn arrival, each 160–320 ms on one easing. All of it is off under reduced motion (system setting or the in-app preference).

## Before and after

See [06-before-after.md](06-before-after.md) for paired screenshots at four screen sizes.
