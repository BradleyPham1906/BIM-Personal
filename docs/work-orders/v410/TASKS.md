# V410 tasks

- [x] 1. `[Claude]` A catch that reaches less for a small building, and never into another. `src/js/engine/gizmo/drag-snaps.js`, `src/js/engine/gizmo/line-up.js`, `src/js/engine/gizmo/line-up-run.js`; `tests/unit/line-up.test.mjs`
- [x] 2. `[Claude]` The schedules, areas, densities and earthwork in the project's unit. `src/js/engine/properties/units-amounts.js`; `tests/unit/units-amounts.test.mjs`
- [x] 3. `[Claude]` One browser check: `tests/e2e/bim_phase410_crowd_and_feet_check.mjs`

## Checked, 2026-12-27

- 1,801 unit tests pass, and `npm run check`. The browser check: 17 of 17. V402's own check: 53 of 53.
- The checks of dragging pass: V378 30 of 30, V379 39 of 39, V380 55 of 55, V381 41 of 41, V382 26 of 26, V383 22 of 22.
- V378, V379 and V383 failed on `main` before this: since V407 the panel stands beside the drawing, so it is narrower, and choosing a building moves the view a little.
  They now use a wider page and read a place after the panel has opened.
- V131 and V385 failed on `main` too: they expected metric storeys in a US browser (V402), and "Usage" where V404 says "Use". Changed to what the app does.
- V385 passes 39 of 39 in some runs and misses one step in others, a different one each time: it reads too early. The same on `main`.
- No full regression.
