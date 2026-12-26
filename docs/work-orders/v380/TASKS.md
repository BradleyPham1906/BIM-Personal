# V380 tasks: lining up heights, and even spacing

All Claude's. `SPEC.md` says what each must do.

- [x] A, heights: which pull wins and what is said (`src/js/engine/gizmo/heights.js`, pure); the model read and the lines drawn (`gizmo/heights-run.js`). Test: `tests/unit/heights.test.mjs`.
- [x] B, a push that uses them, and the point under the pointer only when reached for (`editing/push-pull.js`, `editing/faces-push-pull.js`). Measured by
  `docs/research/experiments/giraffe-snaptrude/e08-push-feel.mjs`.
- [x] C, a lift that uses them (`gizmo/drag-snaps.js`, `gizmo/gizmo-handles.js`).
- [x] D, choosing several (`editing/pick-several.js`, `sheets/presentation-panel.js`, `ui/touch-input.js`, `render/gpu-batches.js`, `map/terrain-3d.js`). Test: `tests/unit/space-evenly.test.mjs`.
- [x] E, Space evenly (`editing/space-evenly.js`, pure; `editing/space-evenly-run.js`), and everywhere Align is. Test: `tests/unit/space-evenly.test.mjs`.
- [x] F, the browser check by parts, and the older ones again.
- [x] G, the records and the guide.

Unit tests: `tests/unit/heights.test.mjs`, 12; `tests/unit/space-evenly.test.mjs`, 12. Browser check: `tests/e2e/bim_phase380_heights_check.mjs`, by parts, 55 checks.

## Measured, 2026-12-26

`experiments/giraffe-snaptrude/e08-push-feel.txt`: a roof pushed and drawn back in ten made-up scenes, before and after.

| | Before | V380 |
|---|---|---|
| Jumps over 9 pixels, in 100 pixels | 0.5 to 3.4 | none |
| Furthest from the pointer | 11.6 to 46.5 m | 0.2 to 1.3 m |
| Movement that is not the hand's | 110 to 313 % | 18 to 51 % |
| Held away from the pointer | 5 to 42 % | 15 to 39 % |

- 100 masses, a roof pushed: every frame under 33 ms, the slowest 20 ms; the first move 44 ms.
- The checks of V376 to V379 and suites 110 and 112 pass. Suite 123: 107 of 108. The one that fails, a copied column keeping its own type, failed before V380.
