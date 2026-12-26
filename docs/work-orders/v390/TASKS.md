# V390 tasks: draw on a sheet

All Claude's. `SPEC.md` says what each must do.

- [x] A, the arithmetic: lengths, catching, viewports, dimensions, grips (`src/js/engine/sheets/layout-draw.js`). Test: `tests/unit/layout-draw.test.mjs`.
- [x] B, the page, its tools and its pointer (`sheets/layout-view.js`, `sheets/layout-draw-run.js`, `sheets/layout-point.js`, `css/sheets/layout-draw.css`).
- [x] C, the two new objects, polyline and dimension (`sheets/board-objects.js`, `sheets/board-design.js`, `sheets/board-design-props.js`). Test: `tests/unit/layout-draw.test.mjs`.
- [x] D, print, Present and the panel's pictures as the screen (`sheets/layout-print.js`, `sheets/layout-open.js`, `sheets/present.js`, `sheets/boards.js`). Test: `tests/unit/layout-merge.test.mjs`.
- [x] E, every way to a new sheet, and the older sheets (`sheets/layout-tabs.js`, `sheets/presentation-panel.js`, `sheets/viewports.js`).
- [x] F, the browser check: `tests/e2e/bim_phase390_sheet_drawing_check.mjs`, by parts.

## Checked, 2026-12-26

- 1,570 unit tests pass, and V390's own check, all four parts, on a desktop, a tablet and a phone.
- Its pictures found faults, fixed: the print had another title block and left masses out; a diagonal across flat roofs in a plan; the front wall showing in a plan; the panel's picture cut
  off a sheet's right side; Present cut off its foot; the New Sheet window was taller than the screen.
- Neighbours: V389, V377 (180), V367 and V175c's three pass. V175c's layouts and V389 were changed where a new sheet is now one to draw on.
- No full regression.
