# 09: Performance

## Method

- Production builds (`next build && next start`) of the baseline commit and of this branch, served locally. The server was a local `wrangler dev`.
- Playwright Chromium with **4× CPU throttling**, three runs per page. The pages were the home page and a live table mid-hand (desktop and phone viewports).
- LCP, CLS and INP come from `PerformanceObserver` in the page. INP is the longest event duration over a scripted set of taps (opening Options, a raise preset, closing a dialog).
- Bundle sizes are the gzipped sum of `.next/static` JS and CSS.

The measurements were taken after the main redesign commits. The later review-fix commits changed markup and CSS only, with no new dependencies or routes, so they weren't measured again. Re-measure before release if that matters.

## Results

| Metric | Before | After | Note |
|---|---|---|---|
| Home LCP | 100–236 ms | 112–212 ms | Same range; the hero cards are CSS/SVG, not images |
| Table LCP | 240–304 ms | 244–300 ms | Same |
| CLS (home, table) | 0 | 0 | Fonts use `next/font` with size-adjusted fallbacks |
| INP (worst of scripted taps) | ≤ 96 ms | ≤ 136 ms (mostly ≤ 96 ms) | Within "good" (≤ 200 ms) in every run |
| Static JS (gzip) | 309,397 B | 319,520 B | +10 KB: the SVG suits, sound and recent-tables modules, and the new states |
| CSS (gzip) | 10,135 B | 13,250 B | +3 KB: tokens, materials and keyframes |
| Fonts | Geist + Geist Mono | Instrument Sans + Fraunces, about 124 KB preloaded (57 KB + 67 KB) | Fraunces's SOFT axis was dropped to keep it small |

## Performance choices in the design

- No `backdrop-filter` on the table or sheets. Blur was the biggest paint cost in the Precision direction.
- Materials are gradients plus one tiny SVG noise, with no images on the table.
- Animations use `transform` and `opacity` only. The dealer button no longer animates `left`/`top`.
- The turn chime is synthesised with Web Audio, so there's no audio file to download.
- No new runtime dependencies. One new devDependency, `@axe-core/playwright`, for the accessibility tests.
