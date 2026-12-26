# V388 tasks: storeys on the building

All Claude's. `SPEC.md` says what each must do.

- [x] A, where the bar stands and which part is pressed (`src/js/engine/gizmo/storey-handle.js`). Test: `tests/unit/storey-handle.test.mjs`.
- [x] B, the bar drawn, pressed, held and typed in, and the keys (`gizmo/storey-handle-run.js`). Test: `tests/unit/storey-handle.test.mjs`.
- [x] C, where it is reached: the pointer, a finger, the keyboard, the line of keys at the foot (`gizmo/gizmo-handles.js`, `sheets/presentation-panel.js`, `ui/touch-input.js`,
  `ui/clean-tools.js`, `ui/shortcuts.js`); one undo step for several (`site-tools/mass-numbers-run.js`). Test: `tests/e2e/bim_phase388_storeys_check.mjs`.
- [x] D, the browser check, the records and the guide.

Unit tests: 9 new. Browser check: `tests/e2e/bim_phase388_storeys_check.mjs`, by parts, 49 checks.

## Checked, 2026-12-26

- 1,552 unit tests pass, and `npm run check`. V388's own 49 pass, on a desktop and a phone.
- The checks and the pictures found one fault, fixed: the bar could stand under Properties, the compass or a card, where it could not be pressed. On a phone with a building that fills the
  screen it now goes under the building.
- The search for a free place took 4 ms and some 700 questions to the page in the worst case, in every paint; in wider steps it asks about a quarter as many places.
- Neighbours, all their parts: V371 (38, on the full screen), V376 (99), V377 (179), V380 (51), V381 (41), V382 (26), V383 (22), V384 (48) and V385 (39). No frame over 33 ms in
  the speed parts of V376, V381, V382 and V384.
- No full regression.
