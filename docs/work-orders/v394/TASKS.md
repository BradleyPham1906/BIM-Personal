# V394 tasks

All `[Claude]`: they change the sheet, the screen and its colours, which every tool shares.

- [x] 1. The list of views, dragged or pressed onto a sheet, and updated together. `src/js/engine/sheets/views-panel.js`, `src/js/engine/sheets/views-panel-run.js`; `tests/unit/views-look.test.mjs`
- [x] 2. The light look by one press, its ground, its inks and what was left dark. `src/js/engine/ui/light-look.js`, `src/css/workspace/light-look.css`; `tests/unit/views-look.test.mjs`
- [x] 3. The toolbar at any edge. `src/js/engine/ui/tool-place.js`, `src/css/shell/tool-place.css`; `tests/unit/views-look.test.mjs`
- [x] 4. Panel layouts kept under a name. `src/js/engine/ui/kept-layouts.js`; `tests/unit/views-look.test.mjs`
- [x] 5. All four by mouse, keys and finger. `tests/e2e/bim_phase394_views_look_check.mjs`

## Checked, 2026-12-26

- 1,653 unit tests pass, and V394's own check, all of its parts, on a desktop, a tablet and a phone.
- It found faults, fixed: Escape did not stop a view being dragged, because the app's own keys answered it first; the first press after that was ignored; a pressed view covered others on a full page.
- V377's check found the grip narrower than 24 px, fixed. The check itself counts the tools without the grip now.
- Every text and every surface of the light look was measured in thirteen states of the screen: no text under 3.2 to 1, and the only dark surface left is Analyze's chosen row, which is meant to be.
- The checks of V376, V377, V389, V390, V391, V392 and V393 pass. No full regression.
