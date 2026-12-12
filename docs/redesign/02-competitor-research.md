# 02: Competitor and pattern research (secondary)

Date: 2026-12-12. Scope: private, no-money home-game poker on the web and mobile.

## 1. Method and limits

**What this is.** This is desk research from public sources: Poker Now's public feedback board, App Store review pages, Trustpilot, Product Hunt, Hacker News, PokerChipForum and Two Plus Two threads, review sites, competitor marketing pages (used only to confirm features), and a few design and accessibility references. About 38 sources were opened or seen in search results. Each one is listed in the tables.

**What this is not.** This is not research with GaragePoker's own users, so it doesn't replace usability testing with real home-game groups. Every implication below is a hypothesis to test.

**Limits**

- **Reddit.** No Reddit thread could be opened directly; search didn't return reddit.com URLs. So Reddit, which the brief asked for, is under-represented. PokerChipForum (home-game hosts) and Poker Now's feedback board fill most of that gap.
- **App Store pages.** These show only 3 or 4 recent reviews, so they're anecdotal.
- **Poker Now feedback board** (`pokernow.com/feedback`, sorted by most votes). This is the strongest single source. Each request is one user's idea, but vote counts show how many others agree. Vote counts were read on 2026-12-12. They come from Poker Now's mix of private games, clubs and public Sit & Gos, so some requests are tournament-specific and out of GaragePoker's scope.
- **Short pages.** Several PokerChipForum pages can only be opened one post at a time (robots rules block whole threads), so dates and usernames are often missing.
- **Biased sources.** Marketing pages (Stacked, EasyPoker, Poker Now's newsletter) are biased. They're used only to confirm what features exist or are paywalled.
- **Quotes.** These are short (under 25 words), taken from fetched page text, and sometimes paraphrased by the fetch tool. Treat exact wording as approximate and check the source before quoting it publicly.

**Evidence strength key**

- **Strong:** many independent users (for example a request with 30 or more votes, or the same complaint across several platforms).
- **Moderate:** a few independent users, or one well-voted request.
- **Weak:** one person, or anecdotal.
- **Assumption:** reasoning or a design reference, not user evidence.

## 2. Findings by topic

### 2.1 Creating and joining private games; accounts; invite links

| # | Finding | Source(s) | Date | Strength | Implication for GaragePoker |
|---|---|---|---|---|---|
| J1 | People like that you can join with no sign-up: you click and share a link. "There's no sign up click to play and then email the link to your group." | PokerChipForum "Online home games Poker Now" https://www.pokerchipforum.com/threads/online-home-games-poker-now.73248/ ; Product Hunt https://www.producthunt.com/products/poker-now ; testimonials https://pokernow.beehiiv.com/testimonials | Apr 2020 to 2024 | Strong (repeated across forum, Product Hunt and testimonials) | Keep "link in, play" as the headline. Joining (name, then request a seat or watch) should be one screen with no account prompts. |
| J2 | App-based rivals add friction. ClubGG needs email, country, a verification code and a password, then you join by typing a club ID. PokerStars Home Games needs a club ID plus an invite code. | PokerListings ClubGG https://www.pokerlistings.com/clubgg ; PokerNews https://www.pokernews.com/strategy/online-poker-with-friends-36910.htm | 2021 to 2026 | Moderate (feature confirmation) | Use a shareable link, never codes. Offer "Copy link" and the native share sheet. A QR code for people in the same room is a cheap extra. |
| J3 | Getting reluctant friends to create accounts is a real hurdle for hosts. | PokerChipForum (Poker Mavens hosting) https://www.pokerchipforum.com/goto/post?id=1048835 | c. 2020 | Weak | Don't ask for an email address. Treat "your friend is in within 10 seconds" as a success metric. |
| J4 | Hosts want guests to enter a name while waiting, and want to see who is in the lobby but not seated. | Poker Now feedback board "Name for Guests" (3 votes) https://www.pokernow.com/feedback ; "Sign into lobby" https://www.pokernow.com/feedback?page=3 | 2026 | Weak to Moderate | Show the owner a "Waiting / watching" list with names next to pending seat requests. |
| J5 | People want late arrivals given random seats rather than choosing their own. | Poker Now feedback "Random seat assignments for late arriving cash game players" (33 votes) https://www.pokernow.com/feedback | Jan 2026 | Strong | Consider an owner setting: "Late joiners: choose a seat / random seat". At minimum, make seat choice part of owner approval. |

### 2.2 Table readability, seat visibility, card sizes

| # | Finding | Source(s) | Date | Strength | Implication |
|---|---|---|---|---|---|
| R1 | Poker Now's web table is called "near-unusable" on iPhone and poor on iPad by home-game hosts. Other browser-based tools are also "terrible on mobile". | PokerChipForum "Online Home Poker" https://www.pokerchipforum.com/goto/post?id=2602564 | c. 2020 to 2021 | Moderate (several posters) | Mobile portrait is the main battleground. Design phone-first, with the player's own cards and the action bar in the bottom third. Check readability at 360 px wide. |
| R2 | Pop-ups and overlays cover hole cards: "Your pop on my phone covers my cards". ClubGG's one flaw in a review is that emoji animations "can sometimes cover hole cards". | Poker Now feedback "Pop up" https://www.pokernow.com/feedback?page=2 ; "Kill pop ups" https://www.pokernow.com/feedback?page=3 ; PokerListings ClubGG https://www.pokerlistings.com/clubgg | 2026 | Moderate (independent across two products) | Never draw anything over the player's own hole cards, the board or the action bar. Toasts and reactions go in a reserved zone. |
| R3 | In double-board views, cards overlap. Users ask for separate rows. | Poker Now feedback "Double Strip" https://www.pokernow.com/feedback?page=3 | Jan 2026 | Weak | Double board and run-it-twice need dedicated layouts (two clear rows, labelled "Board 1 / Board 2", or "Run 1 / Run 2"), tested at phone width. |
| R4 | Players want hand-strength and low-hand labels that are easy to read: low hands sorted high to low, and the hand value moved somewhere larger. | Poker Now feedback "Displaying 'low' hands", "With avatar, move current hand value" https://www.pokernow.com/feedback?page=3 | 2026 | Weak | For Hi-Lo, show separate "High: … / Low: 8-6-4-2-A" labels. Put the current hand name near the player's own cards in readable type. |
| R5 | Poker Now users ask for a different felt colour for Hi-Lo games, so the game type is obvious at a glance. | Poker Now feedback "Visual difference for high-low games" (8 votes) https://www.pokernow.com/feedback | Jun 2026 | Moderate | With many variants (including mixed rotations), show the current game in a persistent pill on the felt (for example "PLO Hi-Lo · 1/2"). Flag a game change at the start of the hand. |
| R6 | Secondary controls are "too dim" to find. | Poker Now feedback "The Side buttons" https://www.pokernow.com/feedback?page=4 | Dec 2026 | Weak | Icon buttons need labels and at least 3:1 contrast (Xbox guideline 102, see D2). |
| R7 | Four-colour decks split opinion live, but the readability case wins in principle: "the usability argument makes complete sense". A live player recounts misreading a heart as a diamond. | PokerChipForum "4 Color Decks - Yay or Nay?" https://www.pokerchipforum.com/goto/post?id=2258449 | c. 2023 | Moderate | Keep four colours as a choice, not forced. Suit shape must be big enough that colour is never the only cue. Consider four-colour as the default on phones (see A1). |

### 2.3 Mobile controls, bet sizing, accidental actions

| # | Finding | Source(s) | Date | Strength | Implication |
|---|---|---|---|---|---|
| M1 | Users complain that confirming a raise sits where Fold was: "Raise confirm button sits where fold is". | Poker Now feedback "Button location" (7 votes) https://www.pokernow.com/feedback | Dec 2025 | Moderate | When the bet panel opens, buttons must not move into the spot where a destructive action just was. Keep Fold in a fixed position, away from the confirm button. |
| M2 | Players fold by mistake when they could check for free. A request to hide Fold when Check is available got 10 votes. | Phenom Poker feedback https://phenompoker.featurebase.app/p/the-fold-button-when-the-check-option-is-available | Mar 2025 | Moderate | When Check is free, make Check the primary button. Either ask "Fold? You can check for free" or quietly turn Fold into Check/Fold. |
| M3 | Raise controls are clumsy: "weird the way you select the raise button then the slid bar". The slider is "very erratic". People ask for editable bet presets and a ⅓-pot button. | PokerChipForum https://www.pokerchipforum.com/threads/online-home-games-poker-now.73248/ ; Poker Now feedback "Sliding Betting" https://www.pokernow.com/feedback?page=4 ; "Bet sizing", "Add a button for 1/3 pot" (5 votes) https://www.pokernow.com/feedback?page=2 and https://www.pokernow.com/feedback | 2020 to 2026 | Strong (spans 6 years) | Use preset chips first (⅓, ½, ⅔, pot, all-in; pot-limit aware), a slider that snaps to big blinds, +/- steps and typed entry. Show the exact amount on the confirm button: "Raise to 1,240". |
| M4 | People want pre-action options such as "check/call any". | Poker Now feedback "check/call any" (8 votes) https://www.pokernow.com/feedback | Dec 2025 | Moderate | Offer the pre-actions Check/Fold, Check, and Call [amount]. When the price changes, clear any pre-action tied to an amount. |
| M5 | A button that changes meaning under the cursor causes misclicks. In Dominion, a fast-clicked "Set Aside" turns into "End Buys". | Steam Dominion discussion https://steamcommunity.com/app/1131620/discussions/0/4299319979684311029 | Mar 2024 | Weak (cross-genre) | Don't swap an action button's meaning in place, for example Check turning into Call when a bet arrives. Animate the change, briefly disable the button (about 300 to 500 ms) after a state change, and keep the label visible. |
| M6 | Board game players are split on confirming actions. They agree confirms help on mobile, where misclicks are common, and prefer a per-user setting to a forced one. Timed auto-confirm splits opinion "50:50". | BGA developers forum https://forum.boardgamearena.com/viewtopic.php?p=66646 | Jul to Aug 2020 | Moderate | Add a per-device "Confirm all-in and fold-when-free" setting: on by default for touch, off for mouse. Don't use timed auto-confirms. |
| M7 | When a client wrongly auto-folds a player, trust drops sharply: "Same problem - folds when I check, folds when I raise". | EA Pogo forum https://forums.ea.com/discussions/pogo-technical-issues-en/poker-town-folds-me-when-i-have-bet-checked/13162004 | c. 2025 | Moderate | Every automatic action (timeout check/fold, away fold) must be labelled in the log and on the seat ("Timed out: folded"), so it never looks like a bug. |

### 2.4 Confusing game states, timers, away and disconnect handling

| # | Finding | Source(s) | Date | Strength | Implication |
|---|---|---|---|---|---|
| S1 | The most-voted request on Poker Now's whole board is to fold offline players immediately, not wait on their clock. Many more ask to remove offline or AFK players sooner (after 60 s, 2 min or one orbit). | Poker Now feedback "Fold offline players immediately" (62 votes) https://www.pokernow.com/feedback ; "remove offline players sooner", "Auto kick", "Kick AFK People", "Faster playing" https://www.pokernow.com/feedback?page=2 and https://www.pokernow.com/feedback?page=4 | Dec 2025 to Nov 2026 | Strong | Show the waiting state well: seat badge "Disconnected · 0:12", and a visible count-down. Consider letting the owner shorten the clock for disconnected players. SPEC §5 already marks them away after the hand; make that visible. |
| S2 | When ClubGG shows "reconnecting", the player's hand gets folded and they must find "I'm back". | ClubGG App Store review https://apps.apple.com/us/app/clubgg-poker/id1529839330 | Jul 2024 | Weak | Explain on reconnect what happened while you were gone ("You were folded at 0:00 on the turn. You're sitting out. [I'm back]"). Make "I'm back" the biggest thing on screen. |
| S3 | Players can't tell when a player who drops off is dealt in or skipped. Poker Now changed its rules after it was "causing confusion". | Poker Now blog https://www.pokernow.com/blog/update-january-11-2021 | Jan 2021 | Moderate (vendor admits confusion) | Show "AWAY · not dealt in" on the seat, and tell the player: "You'll sit out from the next hand." |
| S4 | Switching tabs or leaving the app breaks sessions. iOS audio dies after a tab switch, and a refresh then wipes chat. On Pokerrrr, leaving the app "freezes and locks up". People ask for chat that persists. | Poker Now feedback "Audio issues", "Persistent chat" https://www.pokernow.com/feedback?page=3 and https://www.pokernow.com/feedback?page=2 ; Pokerrrr App Store https://apps.apple.com/us/app/id592081067 | 2022 to 2026 | Moderate | Reconnect when the page becomes visible again (SPEC §8 already does). Restore chat and the hand log after a refresh. Show a small "Reconnecting…" pill, not a blocking modal. |
| S5 | Some want separate preflop and postflop clocks, and some find tables slow when players use the full timer. | Poker Now feedback "Different time settings for preflop and postflop" https://www.pokernow.com/feedback?page=2 ; Replay Poker Trustpilot https://www.trustpilot.com/review/replaypoker.com?page=4 | 2025 to 2026 | Weak to Moderate | Make the timer obvious (a ring round the acting seat, plus a numeric clock near the action bar for yourself) and show the time bank separately. |
| S6 | On Poker Mavens, a player on a bad connection "will not see the action change to them", and only a refresh fixes it. | PokerChipForum https://www.pokerchipforum.com/goto/post?id=1071299 | c. 2020 | Weak | Show a "connected / last update" heartbeat for yourself. If the view is stale for more than N seconds, show "Reconnecting" rather than a frozen table. |

### 2.5 Sound, animation, video

| # | Finding | Source(s) | Date | Strength | Implication |
|---|---|---|---|---|---|
| V1 | Chat sounds become constant noise, and mute is hard to find. | Poker Now feedback "make it easier to mute chat" https://www.pokernow.com/feedback?page=3 ; "why does the mute not mute anyone anymore" https://www.pokernow.com/feedback?page=2 | 2026 | Moderate | Use separate toggles for "Your turn" alerts (keep these) and chat and table sounds, all one tap from the table. |
| V2 | A turn alert is valued: Poker Now's "sound alarm alerts you if you get distracted". | WorldPokerDeals Poker Now review https://worldpokerdeals.com/rakeback-deals/pokernow-review | Jul 2022 | Weak | When sounds ship, the first should be "your turn" (plus a tab-title flash and optional vibration). |
| V3 | Many home groups use video, and paywalling it (Poker Now) generated a lot of complaints ("Allow free video/audio again", "give us our cameras back"). Groups often run Zoom or Discord alongside. | Poker Now feedback https://www.pokernow.com/feedback?page=2 and https://www.pokernow.com/feedback?page=4 ; PokerChipForum https://www.pokerchipforum.com/threads/online-home-games-poker-now.73248/ | 2020 to 2026 | Strong | GaragePoker has no voice or video by design. Make the table work well next to a video call: compact layout, a desktop window that fits beside Zoom or Discord, no audio clashes. |
| V4 | One user finds a dark-to-bright screen change jarring. | Poker Now feedback https://www.pokernow.com/feedback?page=2 | Oct 2026 | Weak | Keep one consistent theme across lobby, join and table screens. |
| V5 | Fast online pace is noticed ("online is much, much faster"). One group complains that with video on, "dealing is too fast" and the winning hand isn't shown. | PokerChipForum https://www.pokerchipforum.com/goto/post?id=1071299 ; https://www.pokerchipforum.com/goto/post?id=2073842 | c. 2020 | Weak | At showdown, hold the result long enough to read: winning hand name, the cards that make it, and the amount won. Respect "reduce motion". |

### 2.6 Spectators, host management, game history, ledger

| # | Finding | Source(s) | Date | Strength | Implication |
|---|---|---|---|---|---|
| H1 | Hosts want to save a game's settings and reuse them: "there MUST be a better way to SAVE a game config!" (marked Planned). | Poker Now feedback "Saving Game Configurations" https://www.pokernow.com/feedback?page=2 | 2026 | Moderate | Without accounts: a "Copy settings link" or browser-local "Last used settings" prefilled on Create table. |
| H2 | Hosts want a clear way to end a game ("Show an END GAME button") and to share admin rights in case the owner leaves. | Poker Now feedback https://www.pokernow.com/feedback?page=2 | 2026 | Moderate | Keep End game clearly labelled (SPEC already has it). Show the ownership-transfer rule in the Players menu. Consider a co-host role later. |
| H3 | Rebuys and top-ups cause friction: requests for auto-rebuy (26 votes), an "add chips" button applied next hand, and a hotkey to add chips. Replay users complain they can't add chips mid-game. | Poker Now feedback https://www.pokernow.com/feedback (26 votes) ; Product Hunt comment https://www.producthunt.com/products/poker-now ; Replay Trustpilot https://www.trustpilot.com/review/replaypoker.com?page=2 | 2020 to 2026 | Strong | Put Rebuy and top-up one tap from a bust-out ("You're out of chips. [Rebuy 100 BB]"). Show the owner pending requests inline. Consider an owner setting to auto-approve rebuys. |
| H4 | Hosts track money in spreadsheets and settle by Venmo or PayPal; one wished for "the system tracking everyone's bankrolls". People ask for live won/lost by each name and for players who left shown greyed in the ledger. | PokerChipForum https://www.pokerchipforum.com/goto/post?id=2602564 , https://www.pokerchipforum.com/goto/post?id=1071299 , https://www.pokerchipforum.com/goto/post?id=2073842 ; Poker Now feedback https://www.pokernow.com/feedback?page=3 | 2020 to 2026 | Strong | Settle-up ("Sam pays Alex $32") is a core value. Make it prominent at game end and one tap away mid-game. Consider an optional +/- net on each seat (owner setting). |
| H5 | People ask for spectator features: spectator mode itself (2020), a delayed hole-card view, and emoji for spectators. | Product Hunt https://www.producthunt.com/products/poker-now ; Poker Now feedback https://www.pokernow.com/feedback?page=2 | 2020 to 2026 | Weak to Moderate | Spectators need their own clear state ("Watching · Request seat") and lightweight reactions that never cover the table. A delayed hole-card view is out of scope (it could leak cards). |
| H6 | Hand history is valued but hard to reach: the replayer is "three clicks" away, there's "no easy way out of the replayer" on mobile, and people want filters (biggest pots), chronological logs and per-street pot sizes. | Poker Now feedback https://www.pokernow.com/feedback?page=2 , https://www.pokernow.com/feedback?page=4 , https://www.pokernow.com/feedback (8 votes for replayer filter) | 2025 to 2026 | Moderate | Put "Last hand" one tap from the table, with a clear close (✕ / back). Show the pot per street in the log. Offer a "Biggest pots" sort in Hands. |
| H7 | People want run-it-twice choices set in advance and shown on each player's label. | Poker Now feedback "Run-it-Once or Twice Pre-Selected and Displayed on Player Labels" (17 votes) https://www.pokernow.com/feedback | Jan 2026 | Moderate | Add a per-player RIT preference (Ask / Always once / Always twice) shown as a small badge, so all-in hands don't stall on prompts. |

### 2.7 Variants, paywalls, trust

| # | Finding | Source(s) | Date | Strength | Implication |
|---|---|---|---|---|---|
| P1 | Poker Now locks bomb pots behind Plus. Marketing pages say 7-2 and double board are also Plus. Users push back on paywalled audio and video. People request variants such as Short Deck (13), Pineapple, stud and mixed games, and PLO bomb pots in Hold'em games (30). | Poker Now newsletter https://pokernow.beehiiv.com/p/poker-now-bomb-pots ; Stacked https://stackedpoker.io/pokernow-alternative ; Poker Now feedback https://www.pokernow.com/feedback ; Product Hunt https://www.producthunt.com/products/poker-now | 2020 to 2026 | Strong | "Everything free" is a real differentiator, so say so on the Create screen. Surface variants and table options (bomb pot, double board, 7-2) in the create flow rather than burying them. |
| P2 | A recurring complaint across apps is that dealing looks "rigged" (strange hands, too many quads). | Pokerrrr App Store https://apps.apple.com/us/app/id592081067 ; Replay Trustpilot https://www.trustpilot.com/review/replaypoker.com?page=4 ; Product Hunt https://www.producthunt.com/products/poker-now | 2020 to 2026 | Strong | GaragePoker's provable fairness (SPEC §8) is a trust feature. Give it a plain-language "How shuffling works · Verify this hand" entry in the last-hand view, not just hashes. |
| P3 | Users like that it's clean, with no ads or promos ("no advertisement or promotional clutter", "Not a bunch of distractions"). | Poker Now testimonials https://pokernow.beehiiv.com/testimonials ; Replay Trustpilot https://www.trustpilot.com/review/replaypoker.com?page=4 | 2024 to 2026 | Moderate | Keep the table chrome minimal. Never interrupt play with modals. |
| P4 | A minority wants a native app ("Please make it a app"). Competitors note that browser limits apply "especially on a phone". | Poker Now feedback https://www.pokernow.com/feedback ; EasyPoker (marketing) https://easy.poker/poker-now/ | 2025 to 2026 | Weak | Make it installable as a PWA (home-screen icon, full-screen, no browser chrome) and keep the screen awake during a hand. |

### 2.8 Accessibility and customization

| # | Finding | Source(s) | Date | Strength | Implication |
|---|---|---|---|---|---|
| A1 | Even with a high-contrast deck, a colour-blind Balatro player still slips "a diamond into a hearts flush" and asks for full colour-blind modes. | Steam Balatro discussion https://steamcommunity.com/app/2379780/discussions/0/4356744017101325379 | Apr 2024 | Weak (one user, but a well-known issue) | Use two cues for suits: colour plus large suit glyphs in the card corner. Test both decks with a colour-blindness simulator. |
| A2 | One request asks for owner control over video size for a visually impaired player. | Poker Now feedback "Larger player video image" https://www.pokernow.com/feedback?page=2 | Aug 2026 | Weak | SPEC already has "large card corners". Extend it to a text-size step for stacks, pot and names. |
| A3 | People want display customizations (felts, avatars that persist, colour tags that cover the whole name badge), but a subscriber reports themes that won't apply. | Poker Now feedback https://www.pokernow.com/feedback?page=3 , https://www.pokernow.com/feedback?page=2 , https://www.pokernow.com/feedback | 2026 | Moderate | Keep personal appearance settings local and instant (SPEC §9). Remember your name and preferences between tables in localStorage. |

### 2.9 Design references (short)

| # | Lesson | Source | Strength | Implication |
|---|---|---|---|---|
| D1 | Pointer targets of at least 44×44 CSS px (WCAG 2.5.5, AAA). Apple's guidance is the same size in points. | W3C https://www.w3.org/WAI/WCAG21/Understanding/target-size.html | Strong (standard) | Every action-bar button at least 44 px tall on touch, ideally 48 px or more, with at least 8 px between Fold and the other actions. |
| D2 | Game UI contrast: 4.5:1 for important text, 3:1 for large text and UI elements, 7:1 in high-contrast mode. "Avoid relying on color alone." | Xbox Accessibility Guideline 102 https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/102 | Strong (standard) | Measure stack, pot and timer text against the felt, at the lowest-contrast spot. |
| D3 | Apple HIG: "Help people recover from mistakes", "Provide clear feedback", and "Keep content and controls in consistent, predictable positions". | Apple HIG Design principles https://developer.apple.com/design/human-interface-guidelines/design-principles.md | Strong (guideline) | Supports M1 and M5: the action bar never reflows during your turn. |
| D4 | Discord offers Reduced Motion and Saturation settings and lets you show role colour as a dot instead of colouring the name. | Discord blog https://discord.com/blog/improving-app-accessibility-a11y-updates | Moderate | Reduce motion also covers chip-slide and card-flip animations. Player colour tags can be dots, which keeps names readable. |
| D5 | Raycast: Enter runs the primary action, ⌘K opens all actions, and "Each action shows its keyboard shortcut on the right". | Raycast manual https://manual.raycast.com/action-panel | Moderate | Desktop: show key hints on action buttons (F fold, C check/call, R raise, Enter confirm) and add a ⌘K / Ctrl-K palette for owner and menu actions. |
| D6 | Linear feels fast because of optimistic local updates, small re-renders and restrained animation (transform and opacity only). | dev.to analysis https://dev.to/0xgosu/why-linear-feels-fast-local-data-small-updates-and-product-discipline-1m53 | Moderate | Acknowledge a tapped action straight away with a "sent" state while waiting for the server (which stays authoritative). Animate only transform and opacity. |
| D7 | Slay the Spire's intent display came "over hundreds of hours of play testing" to make dense state readable. | Nintygamer https://nintygamer.com/slay-the-spire-war-stories/ | Weak | Give every seat an obvious status: to act, acting, all-in, folded, away, disconnected. Play-test these with real groups. |
| D8 | Balatro is tagged for "Colour Blind Friendly", "No Screen Shake" and "Outline Interactive Elements". | Family Gaming Database https://www.familygamingdatabase.com/accessibility/Balatro | Moderate | Give interactive elements (your cards in Pineapple discard, the Reveal strip) a visible outline or focus state. |

## 3. Assumptions (not verified)

These are reasoned or common industry knowledge, not backed by user evidence found in this research.

1. **Hearthstone.** Its big End Turn button that changes state (yellow or green when you have no moves left) is a good model for "your turn" emphasis. Only a GDC talk listing was seen (https://gdcvault.com/play/1022036/Hearthstone-How-to-Create-an); its content wasn't verified.
2. **Steam Big Picture.** Its larger UI and controller navigation suggest a "couch / TV" mode is a nice-to-have. Not researched.
3. **Board Game Arena.** It appears to offer per-user confirm and undo settings broadly. Only one 2020 developer thread was verified (M6).
4. **Pre-action clearing.** Most players expect pre-actions tied to an amount ("Call 40") to clear when the amount changes. This is standard on major real-money clients; no user source was opened.
5. **Phones and orientation.** Most home-game players join on phones and play in portrait. Inferred from R1 and app-first rivals (ClubGG portrait-only, PokerBros mobile-only). Not measured.
6. **Turn alerts.** A "your turn" sound, a tab-title flash and vibration cut stalls more than shorter timers. Supported only indirectly by S1 and V2.
7. **Fairness proof.** A plain-language proof will lower "rigged" suspicion. Untested; some players may ignore it.
8. **Reddit coverage.** Reddit opinion (r/poker, r/pokernow) is assumed to match the PokerChipForum and feedback-board themes, but couldn't be checked directly.
9. **Four-colour default on phones.** Small cards on phones make the four-colour deck more valuable there than live. This is reasoning, not user data.

## 4. Top 15 actionable recommendations (prioritised)

1. **Make the action bar misclick-proof.** Keep Fold in a fixed position. Never put a confirm or raise button where Fold just was. Briefly lock the buttons (about 400 ms) after the price changes. Don't relabel a button in place under the finger. (M1, M5, D3)
2. **Protect free checks.** When Check is available, make Check the primary button and turn Fold into Check/Fold or ask for a soft confirm. Add a per-device "confirm all-in / fold-when-free" setting, on by default for touch. (M2, M6)
3. **Redo bet sizing.** Use pot-fraction presets (⅓, ½, ⅔, pot, all-in; pot-limit aware), a slider that snaps to big blinds, +/- steps, typed entry, and a confirm button that shows the exact amount. (M3)
4. **Add pre-actions** (Check/Fold, Check, Call X / Call any) that clear when the price changes. (M4)
5. **Make away and disconnected states visible.** Add seat badges with a live count-down, label every automatic action in the log and on the seat, and show a "while you were gone" summary with a large "I'm back" button. (S1, S2, S3, M7)
6. **Never cover the cards.** Keep toasts, reactions and chat out of the hole-card, board and action-bar zones. Use a reserved notification strip instead. (R2)
7. **Design phone portrait first.** Put your cards, hand name and actions in the bottom third, with 44 to 48 px targets and at least 8 px gaps. Check at 360 px wide, and in a desktop window beside a video call. (R1, D1, V3)
8. **Give double board, run-it-twice and Hi-Lo dedicated layouts.** Use two labelled board rows and a split High/Low result. Show the current variant in a persistent pill, with a cue when a mixed game changes. (R3, R4, R5)
9. **Keep joining to one screen.** Name, then Request seat or Watch. Offer Copy link, the share sheet and a QR code. Give the owner a waiting list with names. Remember your name locally. (J1 to J4, A3)
10. **Handle rebuys and settle-up well.** Offer one-tap rebuy at bust-out and owner approval inline. Make settle-up prominent at End game and reachable mid-game. Consider an optional live +/- net on seats. (H3, H4)
11. **Make hands easy to read at showdown.** Hold the result long enough to read the winning hand name, the highlighted cards and the amount. Respect reduce motion. (V5, D4)
12. **Explain fairness in plain words.** Add "How shuffling works · Verify this hand" to the last-hand view, to answer the cross-app "rigged" complaint. (P2)
13. **Add sound with control.** Ship a "your turn" alert (sound, tab-title flash, optional vibration) with chat and table sounds toggled separately, one tap from the table. (V1, V2, S5)
14. **Improve readability and accessibility settings.** Use colour plus a large suit glyph. Offer four-colour (consider it the default on phones), large corners and a text-size step. Meet 4.5:1 or 3:1 contrast on the felt and label all icon buttons. (R6, R7, A1, A2, D2)
15. **Add speed features for regulars.** Desktop shortcuts shown on the buttons (Raycast style), a Ctrl-K menu for owner actions, browser-local "last used settings" or a shareable settings link, a per-player run-it-twice preference badge, and an optimistic "sent" state on actions. (D5, D6, H1, H7)

### Source list (opened or seen)

PokerChipForum: https://www.pokerchipforum.com/threads/online-home-games-poker-now.73248/ · https://www.pokerchipforum.com/goto/post?id=2073842 · https://www.pokerchipforum.com/goto/post?id=2602564 · https://pokerchipforum.com/threads/virtual-home-poker-games.112495/post-2316553 · https://www.pokerchipforum.com/goto/post?id=1071299 · https://www.pokerchipforum.com/goto/post?id=1048835 · https://www.pokerchipforum.com/goto/post?id=2258449

Poker Now: https://www.pokernow.com/feedback · https://www.pokernow.com/feedback?page=2 · https://www.pokernow.com/feedback?page=3 · https://www.pokernow.com/feedback?page=4 · https://www.pokernow.com/blog/update-january-11-2021 · https://pokernow.beehiiv.com/p/poker-now-bomb-pots · https://pokernow.beehiiv.com/p/club-features · https://pokernow.beehiiv.com/testimonials

Reviews and app stores: https://www.producthunt.com/products/poker-now · https://hn.nuxtjs.org/item/22787855 · https://apps.apple.com/us/app/id592081067 · https://apps.apple.com/us/app/clubgg-poker/id1529839330 · https://www.trustpilot.com/review/replaypoker.com?page=2 · https://uk.trustpilot.com/review/replaypoker.com?page=3 · https://www.trustpilot.com/review/replaypoker.com?page=4 · https://www.pokerlistings.com/clubgg · https://www.pokerlistings.com/pokerrrr · https://worldpokerdeals.com/rakeback-deals/pokernow-review · https://www.pokernews.com/strategy/online-poker-with-friends-36910.htm

Competitor marketing (feature confirmation only): https://stackedpoker.io/pokernow-alternative · https://easy.poker/poker-now/

Other games and forums: https://phenompoker.featurebase.app/p/the-fold-button-when-the-check-option-is-available · https://forums.ea.com/discussions/pogo-technical-issues-en/poker-town-folds-me-when-i-have-bet-checked/13162004 · https://forum.boardgamearena.com/viewtopic.php?p=66646 · https://steamcommunity.com/app/1131620/discussions/0/4299319979684311029 · https://steamcommunity.com/app/2379780/discussions/0/4356744017101325379 · https://nintygamer.com/slay-the-spire-war-stories/

Design and accessibility references: https://www.familygamingdatabase.com/accessibility/Balatro · https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/102 · https://www.w3.org/WAI/WCAG21/Understanding/target-size.html · https://developer.apple.com/design/human-interface-guidelines/design-principles.md · https://discord.com/blog/improving-app-accessibility-a11y-updates · https://manual.raycast.com/action-panel · https://dev.to/0xgosu/why-linear-feels-fast-local-data-small-updates-and-product-discipline-1m53
