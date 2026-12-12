# GaragePoker redesign ("Club Room")

This folder holds the deliverables for the 2026-12 UI/UX redesign. The code lives on the same branch, and SPEC.md §7 has been updated to match it.

| # | Document | What's in it |
|---|---|---|
| 01 | [Audit](01-audit.md) | How the baseline was examined, and the 14 problems found |
| 02 | [Competitor and user research](02-competitor-research.md) | Sources, findings by topic, and the top 15 recommendations |
| 03 | [Tools and skills](03-tools-and-skills.md) | MCPs, skills and libraries considered, and what was used |
| 04 | [Visual direction](04-visual-direction.md) | Three directions, why Club Room was chosen, and the principles |
| 05 | [Design system](05-design-system.md) | Tokens, type, motion, materials, components and rules of use |
| 06 | [Before and after](06-before-after.md) | 26 paired screenshots from a scripted four-client session |
| 07 | [Test results and reviews](07-test-results.md) | Suites, live multi-client tests, and three independent review passes |
| 08 | [Accessibility](08-accessibility.md) | WCAG 2.2 AA checks, fixes and contrast table |
| 09 | [Performance](09-performance.md) | LCP, CLS, INP and bundle sizes, before and after |
| 10 | [Limitations and recommendations](10-limitations.md) | What wasn't tested, new behaviours to confirm, next steps, deploy |

## Seeing it locally (Windows PowerShell)

```powershell
pnpm install
cd apps/server; npx wrangler dev        # terminal 1
cd apps/web; pnpm dev                   # terminal 2
# http://localhost:3000            home
# http://localhost:3000/dev/table-states?state=a   mocked table states a–t
# http://localhost:3000/dev/cards                  card specimen
```
