# V377 tasks: the clean screen

All Claude's (the owner, 2026-12-25). `SPEC.md` says what each must do. Paths are under `src/js/engine/`. Unit tests: `tests/unit/clean-screen.test.mjs`, 10.
Browser check: `tests/e2e/bim_phase377_clean_check.mjs`, by parts, 179 checks.

- [x] A, the tools of each step, the Menu, the roles (`ui/clean-tools.js`). Check: `steps`, `tools-<step>`.
- [x] B, the bar, the numbers, the tools, the line below (`ui/clean-screen.js`, `src/css/shell/clean-screen.css`). Check: `first`, `steps`.
- [x] C, All tools and Pin (`ui/ribbon.js`). Check: `all-tools`.
- [x] D, Menu, panels, a sister app's view, Back to the model. Check: `menu`, `app`.
- [x] E, nothing lost: the 1,490 commands, the ribbon's tools, the views and the rail of the build before (`tests/fixtures/data/v377_before.json`) are all still there and reachable.
- [x] F, phone and tablet. Check: `phone`, `tablet`, `tablet-side`.
- [x] G, the older browser suites start on the full screen (`tests/e2e/full_screen/`).

## What differs from the design

- On a phone, All tools opens the list of every tool, as More did: a phone has no ribbon.
- Clean or full is also under light and dark, on the rail: a phone on the full screen has no Pin to press.

## Measured, 2026-12-26

| | Before | Clean | Asked |
|---|---|---|---|
| Controls on the first screen, 1440 by 900 | 110 | 32 | 45 at most |
| Height above the drawing | 203 px, 23 % | 52 px, 6 % | under 8 % |
| The drawing's share of the window | 58 % | 91 % | |
| Presses from an address to a report, Philadelphia | 13 | 12 | 13 at most |

- Pinned, every control is where it was in the build before, at 1440 by 900, on a tablet and on a phone. The one addition is Clean screen, at the ribbon's end.
- Older checks of the parts this touched, on the full screen: V349c, V349d, V368, V374 and V376 pass, phases 110 and 112 too.
- Two failures, both there before this phase: phase 123's copied column type, and V349f's list of the top bar, which does not know Workflow. V374's Duct tool is ready within
  the 6 s asked when the computer is free, and took about 8 s with two checks at once, on the build before this too.
- The other older suites were not run. No full regression (Rule 1).

## Left for later

A dragged mass did not catch another mass's corners or midpoints; V378 added it. The start window, templates and the lighter ground are section 6 of the design.
