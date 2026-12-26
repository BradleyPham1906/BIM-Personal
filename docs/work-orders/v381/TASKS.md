# V381 tasks: a height handle on the roof

All Claude's. `SPEC.md` says what each must do.

- [x] A, where it stands: `bimShTop`, pure, in `src/js/engine/gizmo/simple-handles.js`. Test: `tests/unit/roof-handle.test.mjs`.
- [x] B, the roof, the drag, the typed height, what stands on it (`gizmo/roof-handle.js`; small changes in `gizmo/gizmo-handles.js`, `gizmo/pointer-answers.js`,
  `editing/push-pull.js`, `editing/faces-push-pull.js`, `gizmo/heights-run.js`, `sheets/presentation-panel.js`). Test: `tests/unit/roof-handle.test.mjs`.
- [x] C, the browser check by parts, and the older ones again.
- [x] D, the records and the guide.

Unit tests: `tests/unit/roof-handle.test.mjs`, 7. Browser check: `tests/e2e/bim_phase381_height_handle_check.mjs`, by parts, 41 checks.

## Measured, 2026-12-26

- 100 masses in V380's scene, the handle dragged, four runs: 1 or 2 of about 260 frames over 33 ms, the slowest 36 ms.
- In a closer scene, 0 to 34 of about 250 frames were over 33 ms, and the old push by double-click was the same (6 to 19). The time is the browser's drawing, on a machine
  without a graphics card.
- 16 views round a building, near and far: the handle is there in all, never on the building or the turn knob.
- The checks of V376 to V380 and suites 110 and 112 pass. Suite 123: 107 of 108. The one that fails, a copied column keeping its own type, failed before V380.
- V376's check had two presses on points that Properties covers once a building is selected; on the merged V380 they failed too. It now leaves such points out. No full regression.
