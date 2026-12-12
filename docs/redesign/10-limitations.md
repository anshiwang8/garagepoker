# 10: Limitations and recommendations

## Limitations of this work

1. **The deployed site wasn't inspected.** This environment's network proxy blocks `garagepoker-flax.vercel.app` and the workers.dev server. The audit, tests and screenshots all ran against local builds of the same code. The redesign should be checked on a Vercel preview before it's promoted.
2. **No real devices or assistive technology.** Phones and tablets were emulated in Chromium (touch, viewport and device-pixel ratio). Safari/WebKit, real iOS and Android, and VoiceOver, TalkBack and NVDA weren't tested.
3. **Desk research only.** The competitor and user research (02) comes from public sources, with no interviews or usability sessions with GaragePoker's own players. Reddit couldn't be opened directly.
4. **Performance was measured locally, with throttling.** No field data (RUM) was gathered, and the numbers predate the last review-fix commit (see 09).
5. **Only the chosen visual direction was built.** The three directions were written up and compared against the same four screens (see 04), but the two rejected ones were never coded.

## Things deliberately left alone

- **The join-code sheet shows seated nicknames before approval.** This is existing server behaviour (the view sent to a not-yet-seated visitor). Changing what the server reveals is a product decision, not a visual one. Recommendation: decide whether a visitor should see nicknames before the owner approves them.
- **Seats renumber visually as players join**, because your seat is always at the bottom (SPEC §7). That is kept as specified.
- **SPEC §7 behaviours** (zones, button order, shortcuts, tags, timers) are unchanged. Richard chose "keep behaviour, restyle".

## New behaviour beyond pure restyling (please confirm)

These were added to fix reliability problems the audit and reviews found. SPEC §7 has been updated to describe them, and any of them can be reverted on its own:

- A soft **your-turn chime** when Sound is on. Sound was already a stored preference with no sounds, and it defaults to on. If the chime should be opt-in, change `soundFallback` in `TopBar.tsx` to `false`.
- A **350 ms misclick guard** on the action row, and **Fold asks first when checking is free**.
- An **"It's your turn" strip** in open dialogs, and a **phone Chat button** while there are unread messages.
- **Your tables** on the home page (browser-only, 24 h, at most 6).
- **Dead-link detection**: a new read-only `GET /api/tables/:id` route on the Worker returns `{exists}`, with an origin check and `no-store`.

## Recommendations (next steps)

1. **Rate-limit `GET /api/tables/:id`** (for example with a Cloudflare rate-limiting rule or a per-IP counter). It only reveals whether a 10-character code exists (62¹⁰ possible codes), but it costs a Durable Object wake per call.
2. **Run a Vercel preview with five or so real players on mixed phones** for one evening. Watch for misclicks, whether the chime is welcome, and whether the empty board wells read correctly.
3. **Add WebKit to the Playwright projects** once a WebKit build is available on the CI image.
4. **Test with VoiceOver and TalkBack**, especially the turn announcement and the raise panel.
5. **Consider a "table position" description** for screen readers (for example "Maya, two seats to your left").
6. **Keep the token rules** in 05-design-system.md. Add new colours as tokens with a contrast check, never as raw hex in components.

## Deploying

The web app changes deploy with Vercel as usual. **`apps/server` changed** (the new lookup route), so the server needs a deploy too. On Windows (PowerShell):

```powershell
cd apps/server
npx wrangler deploy
```

Deploy the server before (or together with) the web app. The web app treats a missing lookup route as "unknown" and falls back to the old reconnect behaviour, so the order isn't critical.
