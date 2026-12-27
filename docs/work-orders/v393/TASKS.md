# V393 tasks

All `[Claude]`: they change the gizmo, the typing and the menu that every tool shares.

- [x] 1. An arrow on each side. `src/js/engine/gizmo/side-handles.js`; `tests/unit/side-handles.test.mjs`
- [x] 2. A length, Tab, its angle. `src/js/engine/drawing/type-fields.js`; `tests/unit/type-fields.test.mjs`
- [x] 3. Select the same, show only this, choose all, the last commands. `src/js/engine/editing/quick-picks.js`; `tests/unit/quick-picks.test.mjs`
- [x] 4. Two lots as one, taken apart, a shape from a lot. `src/js/engine/map/lots-merge.js`, `src/js/engine/map/lots-merge-run.js`; `tests/unit/lots-merge.test.mjs`
- [x] 5. Copy and paste, on top of a building. `src/js/engine/editing/clipboard.js`; `tests/unit/quick-picks.test.mjs`
- [x] 6. All five by mouse, keys and finger. `tests/e2e/bim_phase393_smooth_check.mjs`

## Checked, 2026-12-26

- 1,643 unit tests pass, and V393's own check, all of its parts, on a desktop and a phone.
- It found faults, fixed: a paste on the ground landed at the wrong depth; in a plan the side at the foot had no handle when the storeys bar stood there; two lots merged in the middle of a block
  were taken for a corner lot and given its coverage.
- An older check (V382's) showed that Zoom to fit left part of the design behind the Properties panel, which floats over the drawing. It keeps clear of the panel now, and the turn knob and the height handle do too
  (`src/js/engine/ui/chrome-framing.js`, `tests/unit/safe-view.test.mjs`).
- The checks of V376, V381 and V382 were brought up to date: the new menu, and the view that fits beside the panel. The Python suite of V79, which covers the same framing, could not run here: its
  Playwright package is not installed.
- No full regression.
