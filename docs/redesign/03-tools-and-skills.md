# 03 · Tools, skills and libraries for the redesign

Checked 2026-12-12. Read-only evaluation: nothing was installed into the repo and no install scripts were run.

**How it was checked.** `gh api` is blocked for these repos in this session, so maintenance dates come from shallow, blob-less `git clone`s of each repo (last commit on the default branch). Licences come from each repo's `LICENSE` file and `npm view`. READMEs and `SKILL.md` files were read with `git show`. npm versions and sizes come from `npm view <pkg> version license dist.unpackedSize time.modified`. `context7.com` and `gsap.com` can't be reached from this container, so statements about those sites come from their repos and npm metadata only.

**What we already have** (apps/web unless noted): Next 16.3.6, React 19.2.8, Tailwind 4, lucide-react, `@playwright/test` 1.65 with e2e at four viewports (desktop/tablet/mobile/small-mobile, using installed Chrome), and vitest 5. The engine has fast-check 4.10.2 and vitest 5; apps/server has vitest 4 for the Cloudflare plugin. `axe-core` 4.13 is already in `node_modules`, but only as a transitive dependency of `eslint-plugin-jsx-a11y` (through eslint-config-next). It is not used in tests. `globals.css` already has CSS keyframe animations (`deal-in`, `board-in`) and a global `prefers-reduced-motion` reset. `components/ui.tsx` has a hand-written `Modal` with a focus trap, Escape handling and a modal stack. `ActionZone.tsx` uses a native `<input type="range">` for bet sizing. This session already has the `design:accessibility-review`, `design:design-critique`, `design:ux-copy` and `run` skills.

## Summary table

Status key: **ADOPT** = recommended to use. **USE AD HOC** = use during the redesign session from outside the repo, with no repo dependency. **KEEP** = already in the repo, keep using. **EVALUATED ONLY** = not recommended now.

| Candidate | Kind | Last commit / version | Licence | Needs / permissions | Overlap with what we have | Fit and practical gain | Status |
|---|---|---|---|---|---|---|---|
| anthropics/skills: **frontend-design** | Claude skill (one SKILL.md, prose) | 2026-12-04 | Apache-2.0 (per-skill LICENSE.txt) | None. Instructions only, no scripts | Partly overlaps the `design:*` skills, but this one is about aesthetic direction, which they don't cover | High. Concrete anti-"AI default" rules, a plan-then-critique process, a quality floor. See the extracted guidance below | **ADOPT** (as guidance) |
| anthropics/skills: **webapp-testing** | Claude skill (Python Playwright + `with_server.py`) | 2026-12-04 | Apache-2.0 | Python Playwright. The helper script starts servers via shell | Duplicates our TS `@playwright/test` setup | Low. The Python approach doesn't match our TS e2e suite. The recon-then-act pattern is worth keeping, but its `networkidle` advice fits poorly with an app that holds a WebSocket open | Ideas only. **EVALUATED ONLY** |
| nextlevelbuilder/ui-ux-pro-max-skill (v2.15.0) | Claude plugin: 7 skills, CSV design database, Python search scripts | 2026-12-10 | MIT | Runs local `python scripts/search.py`. Can write `design-system/<slug>/MASTER.md` into the repo with `--persist`. About 3.8 MB of skill data | Overlaps frontend-design and the `design:*` skills | Medium-low. Generic palettes and font pairings picked by product category ("194 palettes"). This is the kind of templated default that frontend-design warns against. The checklists (44px targets, 4.5:1 contrast, reduced motion, 375/768/1024/1440 widths) are already covered by our e2e viewports and the rules below | **EVALUATED ONLY** |
| wilwaldon/Claude-Code-Frontend-Design-Toolkit | Curated README (64 entries, Nov 2026) | 2026-11-25 | README says MIT, but the repo has **no LICENSE file** | None (it's a list) | n/a | Useful as an index. It pointed to `pbakaus/impeccable` (below). Nothing to install from it | **EVALUATED ONLY** (reference) |
| vercel-labs/agent-skills: **web-design-guidelines** | Claude skill: a review checklist of about 100 rules, pinned snapshot of vercel-labs/web-interface-guidelines | 2026-12-11 (upstream rules 2026-10-05) | MIT | None. It reads files and reports `file:line` | Partly overlaps `design:accessibility-review` | High. A concrete, checkable list for a code review of the redesign. Rules summarised below | **ADOPT** (as review checklist) |
| vercel-labs/agent-skills: **react-best-practices** | Claude skill: 70 rules in 8 categories | 2026-12-11 | MIT | None | No | Medium. Most of the gain is in the re-render and bundle rules for the table screen, which updates on every WebSocket message | **ADOPT** (selected rules) |
| vercel-labs/agent-skills: **react-view-transitions** | Claude skill | 2026-12-11 | MIT | None | No | Medium. `<ViewTransition>` ships with Next's bundled React canary, so no dependency is needed. Good fit for card and board reveals and for dialogs. Browsers without support skip the animation (Safari < 18.2) | Optional, **EVALUATED ONLY** for v1 |
| microsoft/playwright-mcp (`@playwright/mcp` 0.0.87) | MCP server | 2026-12-11 | Apache-2.0 | Runs a browser. Profile is persistent unless `--isolated`. `--caps vision,devtools,network,…` are opt-in | Duplicates the global `playwright` + our e2e | Low. Its own README recommends playwright-cli for coding agents, because it is more token-efficient | **EVALUATED ONLY** |
| microsoft/playwright-cli (`@playwright/cli` 0.1.26) | CLI + skill | 2026-12-10 | Apache-2.0 | `npm i -g`. `install --skills` writes to `.claude/skills` | Mostly duplicates scripted `require('playwright')` | Low-medium. Handy for interactive poking, but we can already script screenshots | **EVALUATED ONLY** |
| ChromeDevTools/chrome-devtools-mcp (1.16.0) | MCP server / CLI (puppeteer) | 2026-12-11 | Apache-2.0 | Officially supports Chrome only. **Usage statistics are on by default** (`--no-usage-statistics`). Perf tools **send URLs to Google CrUX** (`--no-performance-crux`). 11.6 MB | Overlaps Lighthouse and Playwright tracing | Medium for perf traces and INP insights. Its privacy defaults go against our "no external services" ethos | **EVALUATED ONLY** (use only with both opt-out flags) |
| upstash/context7 (`@upstash/context7-mcp` 4.9.9, `ctx7` 0.13.3) | Docs MCP / CLI | 2026-12-11 | MIT | Hosted service. API key or OAuth. **context7.com is blocked by this container's network** | Duplicates `apps/web/node_modules/next/dist/docs/` (Next 16 ships its docs, and `AGENTS.md` tells agents to read them) | None here. Can't be reached, and the docs it would serve are already on disk | **EVALUATED ONLY** |
| greensock/gsap-skills | Claude skill/plugin | 2026-04-21 (oldest of the set) | MIT | None | n/a | Only useful if we adopt GSAP. Note: its README tells agents to "recommend GSAP" whenever an animation library isn't specified. Treat that as vendor bias, not guidance | **EVALUATED ONLY** |
| `gsap` 3.15.1 (+ `@gsap/react` 2.1.2) | Animation library | 2026-11-03 | **GreenSock Standard "no charge" licence**: free, including all plugins and commercial use since Webflow's acquisition, but **not OSI open source** (proprietary terms at gsap.com/standard-license; couldn't fetch them from here) | Client JS. Core ≈ 28 KB gzipped (`gsap.min.js` measured: 28,435 B), plus ScrollTrigger 18 KB and Flip 9.7 KB | We already have CSS keyframes | Overkill. A poker table needs a handful of short transitions, not timelines or scroll choreography | **EVALUATED ONLY** (not adopted) |
| `motion` 15.0.2 (ex framer-motion) | Animation library | 2026-12-11 | MIT | Client JS. Upstream says the React `motion` component is roughly 30+ KB gzipped. `LazyMotion` + `m` and the `animate` mini build are much smaller (a few KB). Not measured here | We already have CSS keyframes + reduced-motion reset | Its main extra is layout and exit animations (`AnimatePresence`). CSS transitions, `@starting-style` and React `<ViewTransition>` cover what we need | **EVALUATED ONLY** (not adopted) |
| react-aria-components 1.23.0 (Adobe) | Headless a11y components | 2026-12-11 | Apache-2.0 | Peer React ^19 ok. Unpacked 7.4 MB, plus react-aria/react-stately (big, but tree-shakes per component) | Replaces our hand-made `Modal` and range input | High quality (Slider, Dialog, NumberField, i18n). Heavy for the few widgets we have | **EVALUATED ONLY**. Fallback if native elements fall short |
| Radix primitives (`radix-ui` 1.8.4, or `@radix-ui/react-dialog` 1.3.4, `react-slider` 1.6.4) | Headless a11y components | 2026-12-11 | MIT | Peer React ^19 ok. Per-package 150–240 KB unpacked | Same as above | Lighter than React Aria and well maintained. Dialog and Slider are the two candidates. A native `<dialog>.showModal()` (inert background, top layer, Escape for free) can replace our hand-rolled focus trap with zero dependencies | **EVALUATED ONLY**. Try native `<dialog>` first; Radix Dialog/Slider if needed |
| `axe-core` 4.14.1 / `@axe-core/playwright` 4.14.1 (dequelabs) | a11y rules engine + Playwright adapter | axe-core 2026-12-11; axe-core-npm 2026-11-24 | **MPL-2.0** (file-level copyleft. Fine as an unmodified dev-only tool, and nothing ships to users) | Dev-only. Adapter is 49 KB, depends on `axe-core ~4.14.1`, peer `playwright-core >=1` (we have 1.65) | We already lint JSX statically with jsx-a11y. Nothing checks the **rendered** DOM | High. One `new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()` per dev table state × 4 viewports catches contrast, names, roles and target size in the real render | **ADOPT** (devDependency of apps/web, e2e only) |
| dubzzz/fast-check 4.11.0 | Property testing | 2026-12-11 | MIT | Dev-only | Already in engine (4.10.2) | Keep. For the redesign, property tests can also cover pure view helpers (chip formatting, seat layout maths) | **KEEP** |
| vitest 5.1.2 | Test runner | 2026-12-11 | MIT | Dev-only | Already in web and engine (5.0.2) and server (4.1.11, pinned by the Cloudflare plugin) | Keep. No change needed for the redesign | **KEEP** |
| **Other: pbakaus/impeccable** (npm `impeccable` 4.13.8) | Skill set + deterministic "slop detector" (62 rules) | 2026-12-11 | Apache-2.0 | `npx impeccable install` writes skills, optional edit hook | Overlaps frontend-design | Medium. `npx impeccable detect src/` is a no-LLM lint for generic-design tells. Could be run once, ad hoc, from /tmp | **EVALUATED ONLY** (optional one-off) |
| **Other: GoogleChrome/lighthouse** 13.8.0 | Node perf/a11y/best-practice audits | 2026-12-10 | Apache-2.0 | 19.5 MB. Runs against a local Chrome (`--chrome-flags=--headless`). No Google calls needed for lab runs | Overlaps axe for a11y (Lighthouse uses axe internally) | Good for a before/after LCP/CLS/TBT and bundle check on `next build && next start` | **USE AD HOC** (`npx lighthouse` from outside the repo, not a dependency) |
| **Other: GoogleChrome/web-vitals** 6.2.3 | Field-metric library (LCP/INP/CLS, attribution build) | 2026-11-09 | Apache-2.0 | ~2 KB gzipped in page if shipped. Can instead be injected from Playwright via `page.addInitScript` | Nothing measures INP today | INP on bet/fold taps is the metric that matters for a table. Measure it in e2e by injecting the script, without shipping it | **USE AD HOC** (inject in a measurement script; don't ship) |
| Other: GoogleChrome/lighthouse-ci (`@lhci/cli` 0.17.0) | CI wrapper with budgets | 2026-12-10 | Apache-2.0 | CI server optional | Wraps Lighthouse | No CI here yet. Too much for now | **EVALUATED ONLY** |

## Notes per candidate

- **anthropics/skills.** Actively maintained (commit 8 days ago). The two skills differ in kind: frontend-design is pure judgement guidance, while webapp-testing is a Python harness. We take the guidance from the first. From the second we keep only the "reconnaissance, then action" habit. For waits, use Playwright's auto-waiting locators and `expect(...).toBeVisible()`, not `networkidle`: a table page holds a WebSocket and Next dev holds an HMR socket.
- **ui-ux-pro-max.** Active and popular, but its output is product-category templates. Example from its README: a spa gets "Soft UI Evolution, #E8B4B8 Soft Pink, Cormorant Garamond / Montserrat". That's the opposite of frontend-design's "ground choices in the subject matter". It also persists files into the repo. Not needed.
- **vercel-labs/agent-skills.** Also contains `composition-patterns`, `react-native-skills`, `vercel-optimize`, `deploy-to-vercel` and `writing-guidelines`. None of those is needed for this redesign. One conflict to resolve: web-design-guidelines asks for **Title Case** buttons and headings, while frontend-design asks for **sentence case**. Use sentence case (it matches the existing UI and frontend-design). Ignore that one Vercel rule.
- **Browser MCPs.** In this container we already drive Chrome with `require('playwright')` and have a four-viewport e2e suite. An MCP adds tool schemas to context and gives no capability we lack. chrome-devtools-mcp's performance insights are the only unique feature, and they come with telemetry and CrUX lookups on by default.
- **GSAP vs Motion vs CSS.** The existing CSS keyframes and reduced-motion reset already handle dealing and board reveals. The redesign needs short state transitions (action buttons, chip-to-pot, card flip, sheet open). All of these are `transform`/`opacity` CSS transitions, plus `@starting-style` for enter animations. That covers Chrome 117+, Safari 17.5+ and Firefox 129+; older browsers in our browserslist (Safari 15) just skip the animation. Adding Motion (about 30 KB+) or GSAP (28 KB, non-OSI licence) isn't justified.
- **React Aria vs Radix.** Both are excellent and React-19 ready. Our needs are one dialog/sheet pattern and one slider. Native `<dialog>` with `showModal()` gives us the inert background and top-layer stacking that the current `Modal` lacks (it traps Tab but doesn't make the page behind it inert for screen readers). Native `<input type="range">` with a styled track, plus +/- buttons and a number field, is enough for bet sizing. Reach for Radix (smaller, MIT) before React Aria if the native elements fall short.
- **axe.** Static jsx-a11y can't see computed contrast, overlapping targets or what the final DOM exposes. `@axe-core/playwright` on `/dev/table-states` at the four existing viewports covers that cheaply.

## Guidance extracted from frontend-design and webapp-testing SKILL.md

### frontend-design (anthropics/skills, Apache-2.0)

**Stance.** Act as a studio design lead whose client has rejected templated work. Make deliberate, opinionated choices about palette, type and layout that are specific to this brief, and take justified aesthetic risk.

**Ground it in the subject.** Distinctive choices come from the subject's industry, materials and vernacular. For us that means the felt, chips, cards, dealer button, and the home-game garage. Build with real content (real stacks, real hand names, real ledger numbers), not filler.

**Design principles**
1. The first screen opens with the most characteristic thing in the subject's world. Avoid the default "big number + small label + stats + gradient accent" hero unless it really is best.
2. Typography carries the personality. Use one or two families; if two, make them clearly distinct. Don't use the families you'd reach for on any project. Set a clear type scale following *The Elements of Typographic Style*, with deliberate weights, widths and spacing. Type used as a headline should be an active design element.
3. Keep line length under 80 characters. Serif body text can run slightly longer and needs a bit more line height than sans.
4. Avoid these typographic tells: accenting a single word in a headline (italic, bold or colour); ALL-CAPS labels; extra labels above content.
5. Visual structure is information. Borders, outlines, numbering, eyebrows, dividers and labels must encode something. Use numbered markers (01/02/03) only for real sequences.
6. Use motion that the user didn't trigger sparingly, and only to draw attention. One orchestrated moment beats scattered effects. A fade-and-slide-up on every section and hover effects on every card read as generated. Motion that **answers a user action** (open, expand, confirm) is welcome when it shows what changed. For us: dealing, a bet landing, the pot moving.

**Generic tells to avoid where the brief leaves the choice free**
1. Cream background (near #F4F1EA) with a high-contrast serif and a terracotta accent (near #D97757).
2. Near-black background with a single acid-green or vermilion accent.
3. Broadsheet layout: hairline rules, zero radius, dense columns.
4. SaaS card kit: identical rounded cards, one radius on everything, the same soft grey shadow `rgba(0,0,0,.1)`, gradient washes.
5. Template chrome: tracked-out ALL-CAPS eyebrows; `A · B · C` meta strings; `WORD — fragment` labels; tinted near-black (#0B0B0B, #111) used instead of black; monospace for small data labels; a `→` appended to buttons and links.

(The brief always wins if it asks for one of these.)

**Process: two passes**
1. Plan a compact token system. **Colour**: 4–6 named hex values. **Type**: the faces and their roles. **Layout**: a one-sentence concept plus ASCII wireframes to compare options, with explicit alignment (left, centre or justified). **Principles**: what makes this one unique.
2. Review the plan against the brief. Any part that you'd produce for any similar app gets revised, with a note of what changed and why. Write code only after that.
3. While coding, watch CSS specificity so classes don't cancel each other out (often padding and margin between sections).

**Restraint and self-critique**
- Spend boldness in one place. One memorable element, everything around it quiet. Cut decoration that doesn't serve the brief ("remove one accessory").
- Quality floor, met without announcing it: responsive down to mobile, visible keyboard focus, reduced motion respected, accessible contrast, a harmonious palette.
- Critique by screenshot as you build. Keep notes of what you tried.

**Writing in the UI**
- Words exist to make the UI easier to understand and use. Write from the user's point of view in plain terms ("manage notifications", not "webhook config"). Describe; don't sell.
- Active voice. A call to action says exactly what happens ("Save changes", not "Submit"). An action keeps its name through the flow: a "Publish" button leads to a "Published" toast.
- Errors say what went wrong and how to fix it, in the interface's voice. They don't apologise and aren't vague. An empty state invites an action.
- Conversational tone, plain verbs, **sentence case**, no filler. Each text element does one job.

### webapp-testing (anthropics/skills, Apache-2.0)

- **Decision tree.** For static HTML, read the file for selectors. For a dynamic app, check whether the server is already running. If not, start it with `scripts/with_server.py --server "<cmd>" --port N -- <test cmd>` (supports several servers, such as backend and frontend). If it is, use reconnaissance-then-action.
- **Reconnaissance, then action.** (1) Navigate and wait for the app to be ready. (2) Take a full-page screenshot and/or inspect `page.content()` and `page.locator('button').all()`. (3) Choose selectors from the **rendered** state. (4) Act.
- **Pitfall it names.** Don't inspect the DOM before the dynamic app has finished rendering (the skill says `wait_for_load_state('networkidle')`).
- **Practices.** Run helper scripts as black boxes (`--help` first, don't read their source into context). Always launch Chromium headless. Always close the browser. Prefer descriptive selectors (`text=`, `role=`, ids). Add explicit waits (`wait_for_selector`). Capture console logs during runs.
- **Our adaptation.** Use TS `@playwright/test` or a `require('playwright')` script against `/dev/table-states`. Use `getByRole` locators and web-first `expect` assertions instead of `networkidle`, because live tables keep a WebSocket open. Screenshot all four existing viewport projects. Collect `page.on('console')` and `pageerror` events and fail on errors.

### web-design-guidelines (vercel-labs, MIT): rules most relevant to the table UI

- **A11y**: icon-only buttons get `aria-label`; decorative icons get `aria-hidden`; use `<button>` for actions and `<a>` for navigation (no clickable divs); async updates such as toasts, turn changes and errors go in `aria-live="polite"`; headings are hierarchical.
- **Focus**: visible `focus-visible` ring on everything; never `outline-none` without a replacement; sticky bars must not cover the focused element.
- **Animation**: honour `prefers-reduced-motion`; animate only `transform`/`opacity`; never `transition: all`; set `transform-origin`; animations must be interruptible.
- **Typography**: `…` not `...`; loading text ends in `…`; `tabular-nums` for stacks, pot and ledger; `text-wrap: balance`/`pretty` on headings.
- **Content**: `min-w-0` on flex children so truncation works; handle long player names and empty states.
- **Touch**: `touch-action: manipulation`; set `-webkit-tap-highlight-color` deliberately; `overscroll-behavior: contain` in sheets; gestures need a tap or keyboard alternative; avoid `autoFocus` on mobile.
- **Layout**: `env(safe-area-inset-*)` for full-bleed; no stray horizontal scroll; flex/grid rather than JS measurement.
- **Theming**: `color-scheme: dark` on `<html>`; `<meta name="theme-color">` matches the background; give native `<select>` explicit background and text colours.
- **Locale**: format numbers with `Intl.NumberFormat` (chip amounts are stored as integer cents, so format only at render).
- **Hover**: interactive states increase contrast compared with rest.
- **Anti-patterns to flag**: `user-scalable=no` or `maximum-scale=1`, `transition: all`, `outline-none` without a replacement, click handlers on divs, icon buttons without labels, unexplained `autoFocus`.

### react-best-practices (vercel-labs, MIT): rules that matter here

`bundle-barrel-imports` (import lucide icons individually), `bundle-dynamic-imports` / `bundle-conditional` (load the replay, ledger, verify and learn dialogs only when opened), `rerender-derived-state` and `rerender-defer-reads` (seats subscribe to derived booleans, not the whole table view), `rerender-memo` for `Seat`/`PlayingCard`, `rerender-transitions` (`startTransition` for non-urgent view updates), `rerender-no-inline-components`, `rendering-conditional-render` (ternary, not `&&` with numbers such as a 0 stack), `rendering-hydration-no-flicker`, and `client-event-listeners` (dedupe global key listeners; the modal stack already does this).

## Recommendation

**Recommended to use**
1. **frontend-design guidance** (above), as the design process for the redesign: token plan, review against the brief, build, critique by screenshot. No install. Follow the rules.
2. **web-design-guidelines + selected react-best-practices rules** as the code review checklist for every redesigned component, with sentence case kept over Vercel's Title Case. No install.
3. **`@axe-core/playwright`** as a **devDependency of apps/web only**: 49 KB, MPL-2.0, test-only, never shipped. Add one e2e spec that runs axe (WCAG 2.0/2.1/2.2 A/AA tags) on every `/dev/table-states` state across the four existing viewport projects, and fails on serious or critical violations. This is the only new repo dependency proposed.
4. **CSS for motion.** Extend the existing keyframes with `transform`/`opacity` transitions and `@starting-style`, keeping the global reduced-motion reset. Optionally use React `<ViewTransition>` (already bundled by Next) for card and board reveals later. **No Motion, no GSAP.**
5. **Native platform primitives first.** Move `Modal` to `<dialog>.showModal()` for a real inert background and top layer. Safari 15.0–15.3 in our browserslist lack `<dialog>`; either raise the floor to 15.4 or keep a fallback. Keep and style the native range input for bet sizing.
6. **Keep fast-check and vitest** as they are, and add property tests for any new pure view helpers.
7. **Ad hoc measurement, outside the repo**: `npx lighthouse` against a production build (before/after LCP, CLS, TBT and JS size), plus `web-vitals` injected through a Playwright script to measure INP on action taps. Neither becomes a dependency.

**Evaluated only (not adopted)**: webapp-testing (Python harness; ideas kept), ui-ux-pro-max (templated output, writes files), the Frontend-Design-Toolkit list (reference; no LICENSE file), playwright-mcp / playwright-cli (duplicate what we script already), chrome-devtools-mcp (telemetry and CrUX on by default; use only with `--no-usage-statistics --no-performance-crux` if ever), context7 (host blocked; Next 16 docs are already in `node_modules/next/dist/docs`), gsap-skills / `gsap` (non-OSI licence, 28 KB+, vendor-biased skill), `motion` (≈30 KB+ for features CSS covers), React Aria and Radix (fallbacks if native `<dialog>`/range fall short, Radix first), impeccable (optional one-off `npx impeccable detect` from /tmp), and Lighthouse CI (no CI yet).
