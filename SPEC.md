# GaragePoker — Product & Technical Spec

PokerNow-style home-game tables with every variant and table feature free. No accounts, no real money, no long-term storage.

Positioning: *PokerNow-style tables, every game your group actually plays, no paywall.* PokerNow only offers Hold'em, Omaha and Omaha Hi/Lo, and charges for bomb pots and double board. GaragePoker gives those away.

---

## 1. Game model

Variants are built from seven parameters. Every "mode" is a preset; a new variant should be a config row, not new code.

| Parameter | Values |
| --- | --- |
| Hole cards | 2, 4, 5 |
| Deck | 52, 36 (short deck, 6 to A) |
| Betting | No-limit, pot-limit |
| Board | 5 in a row, dealt 3 / 1 / 1; or a 3×3 grid, dealt 4 / 3 / 2 (Tic-Tac-Toe) |
| Hand rule | Best 5 of all cards; exactly 2 hole + 3 board (Omaha); or exactly 2 hole + one full line of the grid (Tic-Tac-Toe) |
| Pot split | High only; high/low 8-or-better |
| Discards | None; 1 each preflop, flop, turn (Pineapple) |

Two **table modifiers** work with any variant:

- **Boards:** 1 or 2
- **Bomb pot:** off, every hand, or every N hands

"Double board bomb pot PLO" is PLO + 2 boards + bomb pot, not a separate mode.

### Presets

| Preset | Hole | Deck | Board | Betting | Hand rule | Split | Discards |
| --- | --- | --- | --- | --- | --- | --- | --- |
| NLH (default) | 2 | 52 | Row | NL | Best 5 | Hi | None |
| PLO | 4 | 52 | Row | PL | 2 + 3 | Hi | None |
| PLO5 | 5 | 52 | Row | PL | 2 + 3 | Hi | None |
| PLO Hi/Lo | 4 | 52 | Row | PL | 2 + 3, each half | Hi/Lo 8 | None |
| PLO5 Hi/Lo | 5 | 52 | Row | PL | 2 + 3, each half | Hi/Lo 8 | None |
| Pineapple (5-card) | 5 | 52 | Row | NL | Best 5 | Hi | Preflop, flop, turn |
| Short deck | 2 | 36 | Row | NL | Best 5 | Hi | None |
| Tic-Tac-Toe Hold'em | 2 | 52 | Grid | NL | 2 + line | Hi | None |

### Variant rules

- **Pineapple (5-card):** each player is dealt 5 and discards 1 preflop, 1 after the flop and 1 after the turn, so they hold 2 on the river. Showdown is best 5 of 7. Everyone discards face down at the same time, before betting on that street. If the timer expires, the engine discards the player's lowest card.
- **Short deck:** 36 cards (6 through A). Flush beats full house. Three of a kind beats a straight (Triton rules). A-6-7-8-9 is the lowest straight.
- **Hi/Lo:** a low must be 8-or-better with 5 distinct ranks, ace plays low. In Omaha, both the high and the low use exactly 2 hole + 3 board, and can use different hole cards.
- **Tic-Tac-Toe Hold'em:** the board is 9 cards in a 3×3 grid. The flop is the 4 corners, the turn is the middle row (left, centre, right) and the river is the top-middle and bottom-middle squares. A hand is both hole cards plus the 3 cards of one line: a row, a column or a diagonal (8 lines). No line is complete after the flop; after the turn the middle row, both outer columns and both diagonals are; the river completes the top row, bottom row and middle column. Before a line is complete, labels count the hole cards plus the line's dealt cards, as Omaha does preflop. High only.
- **Bomb pots:** every player who isn't away antes (default 2 BB). There is no preflop betting; action starts on the flop. Away players are not included. UTG straddle is off during bomb pots.

---

## 2. Core rules (engine must get these right)

1. **Dealer button.** The button marks the dealer. SB and BB sit to its left. Heads-up, the button posts the SB and acts first preflop. A new player either waits for the BB or posts one to sit in immediately. The button moves one active seat per hand.
2. **Betting.** Actions each street: fold, check, call, raise (bet if no bet yet).
   - Once there is a bet, Check becomes "Call X", showing the amount needed.
   - Min-raise = the size of the last raise (not 2x the bet).
   - An all-in below a full raise does not reopen betting to players who already acted.
3. **Pot-limit.** The maximum raise is a pot-sized raise: call first, then raise the size of the pot after the call. In PL, the "All in" preset is capped at that maximum.
4. **Side pots.** Every all-in creates a side pot. Each pot is resolved independently.
5. **Splitting pots.**
   - Double board: each board takes half of each pot.
   - Hi/Lo: within a board, the high hand and the qualifying low hand each take half. If there is no qualifying low, the high hand takes all of it.
   - Both together give quartered pots.
   - Ties split evenly.
   - Odd chips go to the high hand, then to the first seat left of the button.
6. **Hand labels.** Show every player's current best hand at all times: "Pair", "Two pair", "Straight", "Flush", and so on. Every one-pair hand is just "Pair" (no top pair, overpair or pocket pair). In Omaha, the label must obey the exactly 2 + 3 rule; in Tic-Tac-Toe, the 2 + line rule. In Hi/Lo, show both halves, e.g. "Flush / 8-6 low".
7. **Run it twice.**
   - Only offered when every remaining player is all-in (or all but one) and no more action is possible.
   - Every player in the pot must accept; any decline or a 5-second timeout means it runs once.
   - Each run takes half of each pot.
   - Disabled wherever the deck math fails (section 3).
8. **Rabbit hunt.** When allowed, after a hand ends before the river, any player can reveal the cards that would have come. Display only; no effect on the pot.
9. **Showdown.** When "reveal hands when no more action is possible" is on, all live hands are shown face up as soon as action is closed, before the remaining board is dealt.
10. **Dealing.**
    - The deck is shuffled once per hand, server-side, before any card is dealt, using a CSPRNG with unbiased Fisher-Yates.
    - Cards are never sent to a client until that client is allowed to see them.
    - No burn cards: they stop card marking at a live table and do nothing with a server-side shuffle.

---

## 3. Deck math

Formula the engine enforces when the owner saves settings:

```
seats × hole cards + boards × board cards × runs ≤ deck size
```

`board cards` is 5, or 9 for the Tic-Tac-Toe grid. `runs` = 2 when run it twice is enabled, otherwise 1. If a setting fails, grey out the offending option in the UI with the reason. Never fail mid-hand.

| Config (8 seats, no burns) | Deck | Cards needed | With run it twice |
| --- | --- | --- | --- |
| NLH | 52 | 21 | 26 |
| PLO | 52 | 37 | 42 |
| PLO5 | 52 | 45 | 50 |
| Pineapple | 52 | 45 | 50 |
| PLO, double board | 52 | 42 | 52 |
| PLO5, double board | 52 | 50 | **60 (not allowed)** |
| Short deck | 36 | 21 | 26 |
| Short deck, double board | 36 | 26 | 36 |
| Tic-Tac-Toe | 52 | 25 | 34 |
| Tic-Tac-Toe, double board | 52 | 34 | **52** |

---

## 4. Tables, identity and ownership

- **No accounts.**
  - Each browser gets a random player token, stored in localStorage and a cookie. The token, not the nickname, owns the seat, so a page refresh keeps your seat.
  - Players pick a nickname when they sit.
- **Creating a table:** anyone can open a table and pick settings. The table URL uses an unguessable 10-character ID. Anyone with the link can request a seat or spectate.
- **Owner:** the creator's token is the owner. The owner can hand off ownership from the Players menu. If the owner has been offline for 5 minutes and an eligible player (seated, not away, connected) is present, ownership passes to the longest-seated eligible player. This is checked when someone connects or disconnects, when someone taps "I'm back" and when a hand ends, never on a timer.
- **Seats:** 2–9 seats (default 8). A player taps an empty seat and enters their name and buy-in amount.
- **Seat approval:** the owner gets a popup to approve or decline each seat request. In that popup they can edit the player's starting stack before they sit. Rebuy requests use the same popup.
- **Disconnects:** a disconnected player keeps their seat. Mid-hand, their timer runs and they auto-check or fold. A player who drops out while already using their time bank gets 15 s (or what's left of the bank) to reconnect before that happens. A connection that has gone silent for 75 s (no keep-alive) counts as disconnected. If they're still disconnected when the hand ends, they're marked away for the next hand. Reconnecting doesn't clear away: the player taps "I'm back".
- **Away:** a player can toggle Away to sit out from the next hand. Away players are skipped: they're dealt no cards and post no blinds or bomb-pot antes.
- **Pause / end:** the owner has Pause and End buttons, which take effect after the current hand. Between hands, if fewer than 2 seated players are active (not away, with chips), the game pauses automatically and shows "Paused: waiting for players"; only the owner can press Start to resume. A new table also starts paused. The owner presses Start Game to begin or resume.
- **Kicking:** the owner can kick a player. Kicking takes effect after the current hand, and the player's stack is cashed out to the ledger. Until then, a kicked player (like one who chose Leave seat) checks or folds at once whenever it's their turn, so the hand doesn't wait on them.
- **Spectators:** anyone with the link can watch without a seat. They never see hole cards before showdown, or before every live hand is shown once nobody can bet any more (SPEC §2.9).
- **Blocking:** the owner can kick and block a player: they can't ask for a seat, chat or watch until unblocked (Players menu). Without accounts this is per browser, so it stops a forwarded link, not a determined person.
- **Join code (optional):** the owner can set a code of 4–12 letters or digits. Newcomers enter it before they can watch or ask for a seat; the owner and players already seated never need it. Ten wrong codes lock that browser out.
- **Lifetime:** a table is kept in its Durable Object's storage (so it survives the object being evicted) and nowhere else. A table with no connected players for 12 hours is deleted, storage included. When the owner ends a game, the final ledger and settle-up are shown and can be downloaded as CSV.

---

## 5. Table settings (owner menu)

**Creating a table** uses the same settings, laid out for speed:
- **Quick starts:** Casual Hold'em, Competitive Hold'em and Omaha Night, plus presets you saved, plus Custom. Saved presets live in this browser only (localStorage), never on the server.
- **Always shown:** game, blinds and ante, seats.
- **Folded sections,** each with a one-line summary of its values: Table options (boards, bomb pots, run it twice, straddle, rabbit hunt), Timers (decision time, time bank, auto-start), Players and display (spectators, rebuys, cent mode). Custom opens them all; the owner menu shows them open.
- **The Create button** stays at the bottom of the screen on phones.
- **Inviting:** while no hand is running, the table shows Copy link, and Share (the phone's share sheet) where the browser has one.

The owner can change settings at any time, including during a hand. Changes apply from the next hand, never mid-hand; until then every player sees a "Changes apply next hand" notice.

| Setting | Default | Notes |
| --- | --- | --- |
| Variant | NLH | Dropdown of presets |
| SB / BB / ante | 10 / 20 / 0 | |
| Seats | 8 | 2–9, capped by deck math |
| Boards | 1 | 1 or 2 |
| Bomb pot | Off | Off / every hand / every N hands; ante in BB (default 2 BB); away players skip it |
| Cent mode | Off | Amounts are always stored as integers, never floats. Off: shown as whole numbers (1980); inputs take whole numbers. On: shown as amount / 100 with 2 decimals (1980 → 19.80) everywhere (stacks, pot, bets, blinds, antes, ledger, settle-up); inputs accept decimals and multiply by 100 (0.50 → 50) |
| UTG straddle (2 BB) | No | Off automatically during bomb pots |
| Run it twice | No | No / ask players / always; disabled where deck math fails |
| Rabbit hunt | No | |
| Decision time | 20 s | Plus a 60 s time bank per player, refilled 10 s every 10 hands |
| Auto-start next hand | Yes | 3 s pause to show results; 5 s while anyone can still show their cards (§7) |
| Reveal hands when no more action is possible | Yes | |
| Rebuys | Yes | Through the owner approval popup |
| Chat | Yes | |
| Spectators | Yes | |

### Players tab (owner menu)

- Lists every player, with their current stack.
- The owner can add to, remove from or set any player's stack. Every change is written to the ledger.
- Kick button.
- Transfer ownership.

---

## 6. Ledger and settle-up

**Ledger**, in the Options sheet, opens a table for the current session only.

| Column | Meaning |
| --- | --- |
| Player | Nickname |
| Buy-in | Total chips brought in |
| Buy-out | Total chips taken out |
| Stack | Current chips at the table |
| Net | Buy-out + stack − buy-in |

Store one entry per event, so the ledger is an audit log, not just running totals:

| Event | Effect |
| --- | --- |
| Approved sit-in at X | Buy-in += X |
| Rebuy / owner adds X | Buy-in += X |
| Owner removes X | Buy-out += X |
| Owner sets stack to Y | The difference goes to buy-in (if up) or buy-out (if down) |
| Player leaves or is kicked | Buy-out += stack; stack = 0 |

**Invariant:** between hands, the sum of all players' nets must be 0. Assert this on the server after every hand; it catches pot-splitting bugs.

**Settle-up:** when the game ends, show the fewest payments that settle the ledger, e.g. "Sam pays Alex $32". Greedily match the largest debtor to the largest creditor, which needs at most n − 1 payments. Offer a CSV download. The app never handles real money; it only does the arithmetic.

---

## 7. UI

Phone portrait first (390×844; also 360×740 and 430×932), desktop second (≥ 1024 px wide). GaragePoker branding only: our GP mark, our own card back (deep red with a fine lattice and a GP lozenge) and the "Club Room" palette: a graphite room, a walnut rail with a brass hairline, muted green cloth, ivory cards and primary controls, oxblood for fold and danger, and brass only for the owner, the dealer and winners. Type is Instrument Sans for the interface and Fraunces for card ranks, the pot and headings. The design tokens live in `apps/web/src/app/globals.css` and are documented in `docs/redesign/05-design-system.md`. No third-party logos, wordmarks or card-back artwork.

- **Layout:** three zones on the page background, top to bottom, with no background bars. On screens 1024 px and wider, a collapsible sidebar on the right holds Chat and the Log (tabs); collapsed, it's a small Chat tab on the right edge with an unread count, and the choice is remembered in the browser:
  - **Top icon bar.** Left: Options, Leave seat (two-tap confirm) and Away ("I'm back", in brass, when away), each an icon with a small label (under the icon on phones, beside it on desktop). On phones, a Chat button with a dot joins them while there are unread messages. Right: square icon buttons for Sound on/off (a stored preference; the only sound is a soft two-note chime when it becomes your turn, and it never plays before your first tap or click on the page) and, for the owner only, Pause/Resume and End game (two-tap confirm). Pause and End take effect after the current hand.
  - **Felt.** Fills the height in between: a tall rounded rectangle on phones and a stadium (at most ~1200 px wide) on desktop, with a walnut rail whose width grows with the table (11 to 24 px) and a brass hairline. Seats sit on the rail. While the connection is down, the felt dims and a banner says it's reconnecting.
  - **Bottom action zone.** Holds exactly one thing at a time: the action row, the raise panel, the show-cards bar, a prompt (run it twice, Pineapple discard, waiting for approval) or a status pill. It grows when the raise panel opens, and the felt shrinks rather than being covered. On desktop it sits under the felt, beside the sidebar.
- **Options sheet:** Ledger, Last hand, Log (this hand's actions), Rebuy (if allowed), Table settings and Players (owner), Copy table link. On phones, Chat and Log live here.
- **Felt centre**, top to bottom:
  - A bomb-pot badge on bomb-pot hands.
  - The pot pill, showing the collected pot, with a small "total X" tag (pot plus this street's bets) while bets are out.
  - After a hand, a one-line result ("B1 high: Ann 60 · B2 high: Bob 60") with a Details link to the full breakdown (winners, Verify, run twice).
  - The board: up to 5 cards, as large as fit. During a hand, cards not yet dealt are faint empty wells so the board keeps its shape (none between hands). A double board (or run twice) stacks rows labelled "B1"/"B2" (or "R1"/"R2").
  - Tic-Tac-Toe: each board is a 3×3 grid of squares; undealt squares are faint outlines so the grid keeps its shape. Several boards or runs sit side by side, labelled the same way. At showdown, the line each winner used is highlighted.
  - Table info: "HOSTED BY NAME" and "NLH 10 / 20".
  - When no hand is running (new, paused or waiting for players), the info shows that state ("Waiting for players", "Paused by owner") with an ivory **Copy link** button that copies the table URL and briefly shows "Copied".
- There are no chip stacks, only numbers; bet pills carry a small flat chip mark.
- **Seats:** you are always at the bottom centre; the others go clockwise round the rail. Empty seats show a "Sit" circle only to people without a seat. Each seat is a name plate (name, with ★ for the owner; stack) with its cards above it and no box around them:
  - Opponents: face-down GP card backs fanned above the plate (Omaha and Pineapple fans are smaller). Folded players have no cards and a dimmed plate with a "FOLDED" tag; away players have a dimmed plate with an "AWAY" tag. Dimmed plates stay readable.
  - Your seat: large face-up cards, fanned, over the rail, with your plate under them.
  - On narrow screens or full tables, opponent plates and cards shrink rather than overlap anything.
- **Hero area:** no opponent plate, card, bet or button ever overlaps your cards, tags or plate.
- **Hand-strength tag:** a small coloured, uppercase tag over the bottom edge of the cards, coloured by strength: graphite for high card and pair, sage for two pair and trips, bronze for straight, flush and full house, oxblood for quads and better. Hi/Lo shows both halves ("FLUSH · 8-6 LOW"); a double board shows two tags ("B1 PAIR", "B2 TWO PAIR"). Only the card's owner sees it, until showdown. Opponents' showdown tags use short names ("TRIPS", "QUADS").
- **Dealer button:** a brass "D" disc beside the dealer's plate, on the felt side.
- **Bets:** each street's bet (blinds and antes included) is an ivory pill with a chip mark on the felt between the player and the pot.
- **Whose turn:** that player's plate turns ivory with a soft glow, and a thin timer bar along its bottom edge shrinks from sage to amber to red. In the time bank the bar turns bronze, and an "EXTRA TIME" banner shows beside the plate for 2 s. When it becomes your turn, the chime plays if Sound is on. If a dialog or sheet is open on your turn, it shows an "It's your turn" strip that closes it.
- **Action row (your turn):** three large buttons in one row (right-aligned on phones, centred under the felt on desktop): Raise (Bet when there's no bet yet), Check or "Call 40", and Fold, in that order. Check/Call is the ivory primary, Raise a graphite key, Fold an oxblood-ruled button. They're at least 56 px tall with 16 px text. For 350 ms after the row appears, taps are ignored (the row shows slightly faded), so a tap meant for the previous screen can't act. When checking is free, Fold asks first ("Fold?", "Check is free"); a second tap or F within 3 s folds. An unavailable action stays visible but dimmed. A call that puts you all in reads "Call all in 430".
  - Keyboard shortcuts: K check, C call, R opens the raise panel with the amount selected, F fold (twice when checking is free); in the raise panel Enter bets and Escape goes back. They're ignored while typing or under a dialog, and each button shows its key in a corner on devices with a keyboard.
- **Otherwise,** a status pill: "Waiting for Bob…", "Your turn in 2" (players still to act before you) or "Hand over". The owner gets Start game here while the game is paused.
- **Raise panel:** it replaces the action row.
  - On the left, "Your bet" in a big editable amount box (decimal keypad in cent mode) with a small graphite tag showing its size in big blinds ("7.5BB").
  - Under it, a row of presets, then a slider between − and + buttons. The slider runs from the min raise to the max; − and + step by one big blind.
  - On the right, Back (returns without acting) and Raise, which reads Bet when there's no bet yet and All in at your whole stack.
  - Typed amounts are checked against the min and max, and an invalid one says why.
- **Presets:**
  - Preflop when nobody has raised yet: Min raise, 2 BB, 3 BB, All in.
  - Otherwise: Min raise, ½ pot, ¾ pot, Pot, All in.
  - A pot fraction raises to the current bet plus that share of the pot after calling.
  - In pot-limit games every preset is capped at the maximum pot-sized raise, and a capped All in is labelled "Pot (max)".
  - Presets below the min raise or above your stack are hidden; presets that land on the same amount are shown once.
- **End of hand:** winners' plates glow brass, and every seat that won or lost chips shows its net for the hand beside its stack ("+120" in green, "−60" in red). Hands shown down turn face up at their seats, with tags.
- **Show cards after a hand:** from the end of a hand until the next deal, anyone who was dealt in and whose hand wasn't shown down (they folded, or won uncontested) gets the show-cards bar, under the line "Show your cards to the table? Showing is final.": Show all cards, then one button per hole card (rank and suit, in suit colour). Tapping a card shows it to everyone at once. That button then reads "Shown", because showing is final. Shown cards appear face up at that seat for everyone, including spectators, until the next deal, and are recorded in the last-hand replay and the fairness proof. The server only accepts cards the player held at the end of the hand (never a Pineapple discard), and never sends unshown cards to anyone else.
- **Rabbit hunt:** when it's on and a hand ended before the river, the missing board cards show as face-down GP backs with a "Reveal" strip across them. Any seated player can tap it to show everyone what would have come. It's display only and gone at the next deal.
- **Run it twice:** a prompt appears in the action zone when it's eligible and disappears after 5 s; no answer means it runs once.
- **Pineapple:** a discard picker appears in the action zone on each discard street.
- **Approval popup:** the owner's popup waits until they've acted.
- **Refresh:** reloading the page mid-game reconnects to the same table, seat and cards, with no re-join prompt.
- **Table states:** loading shows a felt skeleton. A link to a table that doesn't exist (codes are case-sensitive) says "This table isn't here" with Start a new table and Try another code, and stops reconnecting; the server answers `GET /api/tables/:id` with `{exists}` for this. If the server can't be reached it says so and keeps retrying.
- **Your tables (home page):** tables you opened in this browser in the last 24 hours (at most 6) are listed on the home page, stored only in this browser; a table found to be gone is dropped.
- **Chat** (if enabled): plain text, 200 characters, one message a second per person, the last 100 kept for the session (40 shown). Seated players chat; so do spectators where they can watch. Desktop: the sidebar. Phones: Options → Chat, or the Chat button in the top bar while there are unread messages.
- **Session history (this session only):** every finished hand (the last 200) is listed newest first in Hands (desktop sidebar; phones: Options → Hand history) and can be replayed. "Download my hand history" saves a text file with your own cards and cards that were shown, nothing else. Earlier hands are stored under their own keys and deleted with the table.
- **Session stats:** per player, from public actions only: hands, VPIP and PFR (hands with preflop betting), showdowns won/played, pots won, biggest pot, net, each explained in a line. **Highlights** are deterministic: biggest pot, best hand shown (two pair or better), biggest comeback (10 BB or more back from a loss), rare hands (quads or better), and a bluff only when the winner chose to show every card and it was high card.
- **Session recap:** results, hands played and highlights, downloadable as an image drawn in the browser; the ledger CSV can be downloaded at any time.
- **Appearance (Options → Appearance, this browser only):** GaragePoker-branded choices: felt (green, blue, burgundy, charcoal), card back (GP red, navy, black), four-colour or two-colour deck, large card corners, reduce motion. Chips stay numbers. Applied before the first paint so nothing flickers.
- **Learn mode:** Options → How to play explains this table's game, hand rankings, the actions, and no-limit vs pot-limit. Optional hints (a preference) say in a line above your buttons what you can do on your turn, from your own legal actions only.
- **House rules (settings):** the 7-2 game (win a pot with 7-2 offsuit and show it, at showdown or after: every other player dealt in pays a bounty of 1–10 BB, as far as their stack goes; 2-card games with a full deck) and mixed games (two or more games rotating one orbit each, in the order picked; every game in the rotation must pass deck math). Bounties show in the hand result and count in the ledger and session stats.
- **Fairness:** at hand start, show a short deck hash. After the hand, a "Verify" link checks the revealed cards against it in the browser (per-card commitments: see §8).

---

## 8. Architecture

```
Browser (Next.js on Vercel)
   │  sends actions over WebSocket
   ▼
Table Durable Object (Cloudflare, one per table, its own storage)
   1. Validate   — is it this seat's turn? is the amount legal?
   2. Engine     — pure reducer: state + action → new state
   3. Ledger     — append event, assert sum of nets = 0
   4. Redact     — build each seat's view (only their own hole cards)
   │  broadcasts each player's view
   ▼
Browsers render only what they receive
```

- The server is authoritative. Clients never compute game state.
- The engine is a pure reducer with no I/O, no `Date.now` and no `Math.random`; randomness and time are passed in. The action log doubles as hand history and makes hands replayable.
- **Provable fairness (per-card commitments):** at hand start, each deck position gets its own random salt and hash SHA-256(salt:index:card), and the server publishes SHA-256 of all those hashes. After the hand it reveals every position hash, plus the salt and card only for cards that became public (boards, shown hands, rabbit cards once hunted), so folded hands and discards stay secret.
- **Reliability:**
  - Every action and Pineapple discard carries the hand's log length the client saw (`seq`). The server drops one sent before the hand moved on, so a double tap or a slow network can never act on the next turn or street. Action buttons show as sent until the table moves on.
  - A player's mistake leaves the table untouched. An unexpected server error undoes the change; if the table's own timers can't run, the hand in progress is cancelled with every stack restored to the start of the hand, and the table pauses ("Hand cancelled after an error") for the owner to resume. A table never freezes.
  - Each connection may send at most 40 messages in 10 s. Browsers that only ever looked are forgotten once a table has 200 players on record; a table refuses new browsers beyond 500.
  - Clients ping every 25 s and reconnect if no pong comes back within 10 s, when the network comes back, or when the tab is shown again.

## 9. Stack

| Layer | Pick |
| --- | --- |
| Language | TypeScript everywhere |
| Monorepo | pnpm workspaces: `apps/web`, `apps/server`, `packages/engine` |
| Frontend | Next.js (App Router) + Tailwind, deployed on Vercel |
| Realtime / state | Cloudflare Durable Objects with SQLite storage (required on the free plan), deployed with Wrangler |
| WebSockets | Durable Object WebSocket Hibernation API (`ctx.acceptWebSocket`), so idle tables aren't charged for run time |
| Message validation | Zod, on every client message, on the server |
| Shuffle | `crypto.getRandomValues` + unbiased Fisher-Yates |
| Hashing | Web Crypto SHA-256 |
| Hand evaluator | Custom (brute-force combinations handle Omaha 2+3, short deck and Hi/Lo cleanly) |
| Tests | Vitest + fast-check |

Deployed Worker: `garagepoker.anshiwang.workers.dev`. The Durable Object class is `TableRoom`, with binding `TABLE`.

---

## 10. Build phases

Each phase has a hard exit test. Don't start the next phase until it passes.

1. **Engine only (`packages/engine`).**
   - Cards, deck, shuffle, evaluator, NLH/PLO/PLO5 hand state machine, side pots, pot-limit math.
   - **Exit:**
     - Exhaustive 5-card evaluator test: 52-card deck category counts 1302540 / 1098240 / 123552 / 54912 / 10200 / 5108 / 3744 / 624 / 40.
     - Property test over 100k random hands: chips are conserved and no card is dealt twice.
     - Every Omaha label uses 2 + 3.
2. **Playable table.**
   - Durable Object, WebSocket protocol, seat request and owner approval with stack edit, owner menu, ledger, away, pause/end, mobile-first UI.
   - **Exit:** a full real session with friends with no manual fixes.
3. **The wedge (launch).**
   - Bomb pots, double board, PLO Hi/Lo, PLO5 Hi/Lo, settle-up + CSV.
   - **Exit:** a fixed test case where a double-board Hi/Lo hand with a side pot splits correctly.
4. **Depth.**
   - Run it twice, rabbit hunt, Pineapple, short deck, provable fairness UI, spectators, last-hand replay.

---

## 11. Out of scope

- Accounts, persistent history across sessions, and real-money handling.
- Tournaments.
- Native apps.
