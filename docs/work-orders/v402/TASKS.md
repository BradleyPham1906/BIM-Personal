# V402 tasks

- [x] 1. `[Claude]` A catch that reaches less for a small building, and never into another. `src/js/engine/gizmo/drag-snaps.js`, `src/js/engine/gizmo/line-up.js`, `src/js/engine/gizmo/line-up-run.js`; `tests/unit/line-up.test.mjs`
- [x] 2. `[Claude]` Feet throughout, and storeys round in feet. `src/js/engine/properties/units-amounts.js`; `tests/unit/units-amounts.test.mjs`
- [x] 3. `[Claude]` The left list, the tools beside the zoom buttons, the first message. `src/js/engine/ui/view-tabs.js`, `src/css/shell/clean-screen.css`, `src/js/engine/core/project-store.js`; `tests/e2e/bim_phase402_rough_spots_check.mjs`

## Checked, 2026-12-27

- 1,743 unit tests pass. `npm run check` passes.
- The browser check of all five: every part passes, at 1440, 1280 and 1100 px wide.
- Snapping's own checks still pass: V378 30 of 30, V379 39 of 39, V380 55 of 55, V383 22 of 22.
- Eight older checks expected metric storeys, areas or words in a US browser, and were changed to what the app now does: V131, V172f (its message), V179, V349b, V371, V385, V391, V399.
- V349b and V364 could not be finished: the page crashes when an embedded app opens on this machine, and does the same on the build before. V172f has three
  failures, the same three as the build before. V166b
  stops at a structure tool that V333 took out.
- No full regression.
