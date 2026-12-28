# V419 tasks

- [x] 1. `[Claude]` The record: designs, fields, what a sheet keeps, the ones to start from, field names in words and back. `src/js/engine/sheets/title-block.js`, `src/js/engine/sheets/board-objects.js`, `src/js/engine/sheets/boards.js`; `tests/unit/title-block.test.mjs`
- [x] 2. `[Claude]` The fields live, and drawn the same on the screen and in print, pictures too. `src/js/engine/sheets/live-sources.js`, `src/js/engine/sheets/board-design.js`, `src/js/engine/sheets/layout-open.js`, `src/js/engine/sheets/board-images.js`; `tests/unit/title-block.test.mjs`
- [x] 3. `[Claude]` Filling in on the sheet and in Properties. `src/js/engine/sheets/title-block-run.js`, `src/js/engine/sheets/layout-point.js`, `src/js/engine/sheets/board-design-props.js`, `src/js/engine/sheets/viewports.js`
- [x] 4. `[Claude]` Editing in place. `src/js/engine/sheets/title-block-edit.js`, `src/js/engine/sheets/board-figures.js`, `src/js/engine/sheets/board-design-edit.js`, `src/js/engine/sheets/layout-view.js`, `src/js/engine/sheets/layout-draw-run.js`
- [x] 5. `[Claude]` The library and the list in Presentation. `src/js/engine/sheets/title-block-list.js`, `src/js/engine/assets/family-library.js`, `src/js/engine/assets/library.js`, `src/js/engine/sheets/views-panel-run.js`, `src/css/sheets/title-block.css`
- [x] 6. `[Claude]` One browser check: `tests/e2e/bim_phase419_title_block_check.mjs`

## Likely to go wrong, each with a test

- An old sheet's title block looks different on opening (task 1).
- A field's name is typed in other capitals, or with a bracket that is no field (task 1).
- A strip drawn for one page height is used on another (task 1).
- A file someone sent has markup in a field's value or name (task 2).
- The words dialog, saved, drops the fields made here (task 3).
- Undo while the title block is edited, down past the change that made it (task 6).
- The same field in two projects has two ids, and a library title block brings the other's values (task 5).
