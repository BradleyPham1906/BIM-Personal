# V386 tasks: draw a lot on the map

All Claude's. `SPEC.md` says what each must do.

- [x] A, the corners as a lot, and why they are not one (`src/js/engine/map/site-draw.js`). Test: `tests/unit/site-draw.test.mjs`.
- [x] B, the drawing tool, its card and the picture under it (`map/site-draw-run.js`, `drawing/drawing-input.js`, `map/map-tiles.js`). Test: `tests/unit/site-draw.test.mjs`.
- [x] C, a drawn lot takes the path a found one does: limits, front, the site setting itself up (`map/site-lots-run.js`, `map/site-lots-rules.js`). Test: `tests/unit/site-draw.test.mjs`.
- [x] D, a drawn lot's corners dragged (`render/viewcube.js`, `drawing/add-vertex.js`, `editing/push-pull.js`, `sheets/presentation-panel.js`). Test: `tests/unit/site-draw.test.mjs`.
- [x] E, where it is offered: the Site step, its tools, the lots card, `DRAWLOT` (`ui/path-steps.js`, `ui/path-bar.js`, `ui/clean-tools.js`). Test: `tests/unit/path-steps.test.mjs`.
- [x] F, the browser check, the records and the guide.

Unit tests: 10 new. Browser check: `tests/e2e/bim_phase386_draw_lot_check.mjs`, by parts, 34 checks.

## Checked, 2026-12-26

- 1,537 unit tests pass, and `npm run check`. V386's own 34 pass, on a desktop and a phone, with no internet and the City's recorded zoning.
- Tried once on the live services: an Austin address with no lot of its own, traced over the satellite picture.
- The checks and that try found three faults, all fixed: a new project's plan showed less than a lot; Finish left the keys in the card's first box, so Ctrl+Z did nothing; finding an address turns the
  street map on, which hid the picture a lot is traced from.
- Neighbours: V376 (99), V377 (179), V384 (45, its speed part not run) and V385 (three of its five parts) on the clean screen; V368, V370, V371 and V375 on the full screen. V370's check now looks for the new
  button's words.
- No full regression.

## Seen, not done

- On a phone the card of the finished lot covers part of the lot; its corners are reached by closing the card and selecting the lot.
- Property line has left the Site step's nine tools for Draw the lot. It is in Find a tool, in All tools and on the cards as Type its bearings.
