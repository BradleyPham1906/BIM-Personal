# V418 tasks

- [x] 1. `[Claude]` The settings, the styles, what an edit does to them, the composer. `src/js/engine/sheets/type-set.js`; `tests/unit/type-set.test.mjs`
- [x] 2. `[Claude]` Kept with the text and with the set. `src/js/engine/sheets/board-objects.js`, `src/js/engine/sheets/boards.js`; `tests/unit/type-set.test.mjs`
- [x] 3. `[Claude]` Measured and drawn, on the screen and in print. `src/js/engine/sheets/type-draw.js`, `src/js/engine/sheets/board-design.js`, `src/js/engine/sheets/layout-open.js`
- [x] 4. `[Claude]` The text frame and writing in it. `src/js/engine/sheets/layout-draw.js`, `src/js/engine/sheets/layout-draw-run.js`, `src/js/engine/sheets/layout-point.js`
- [x] 5. `[Claude]` Properties, the Styles tab, the panel open beside a sheet. `src/js/engine/sheets/type-panel.js`, `src/css/sheets/type-panel.css`, `src/js/engine/ui/right-tabs.js`, `src/js/engine/ui/right-tabs-run.js`
- [x] 6. `[Claude]` One browser check: `tests/e2e/bim_phase418_type_check.mjs`
- [x] 7. `[Claude]` The owner, 2026-12-28: "a bug that makes the live view laggy throughout the sheets and it glitching on the right panel views boards". `src/js/engine/core/objects-save.js`, `src/js/engine/sheets/board-map.js`, `src/js/engine/sheets/boards.js`, `src/js/engine/site-analysis/climate-board.js`; `tests/e2e/bim_phase418_sheet_speed_check.mjs`

## Likely to go wrong, each with a test

- Old text loses its size or colour on opening (task 2).
- A word is typed before a styled word and the style slides off it (task 1).
- A word longer than its column, an empty paragraph, a frame too small for one line (task 1).
- A style is deleted while text uses it (task 1).
- A font name with quotes in it, from a file someone sent (task 1).
