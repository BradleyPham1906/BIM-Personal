# V396 tasks

All `[Claude]`: they join a sister app's engine to the path and touch the painter.

- [x] 1. The rules, tested against the engine itself. `src/js/engine/site-tools/parking-lot.js`; `tests/unit/parking-lot.test.mjs`
- [x] 2. The ground, the drawing, following the design, the card, the command. `src/js/engine/site-tools/parking-lot-run.js`, `src/js/engine/ui/path-bar.js`; `tests/e2e/bim_phase396_parking_check.mjs`
- [x] 3. Prints, pictures, sun studies, drainage and the zoning table. `src/js/engine/map/terrain-3d.js`, `src/js/engine/sheets/design-views.js`; `tests/unit/parking-lot.test.mjs`

## Checked, 2026-12-27

- 1,671 unit tests pass, eight of them V396's; one walks a grid from the street to every space. `npm run check` passes.
- V396's browser check, all seven parts, 34 of 34: laid out, followed, undone, changed in Settings, in a chosen shape, on a lot too small, on a real
  Philadelphia lot, in the presentation's picture, on a phone.
- Seen in the pictures and put right: the parking was faded as a locked layer is; the presentation's picture showed seams and cut it off.
- No full regression.
