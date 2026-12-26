# V382 tasks: pushed walls that line up

All Claude's. `SPEC.md` says what each must do.

- [x] A, the side, its pulls and which one holds (`src/js/engine/gizmo/push-lines.js`). Test: `tests/unit/push-lines.test.mjs`.
- [x] B, in the push and drawn (`editing/push-pull.js`, `editing/faces-push-pull.js`). Test: `tests/unit/push-lines.test.mjs`.
- [x] C, the browser check by parts, and the older ones again.
- [x] D, the records and the guide.

Unit tests: `tests/unit/push-lines.test.mjs`, 9. Browser check: `tests/e2e/bim_phase382_pushed_sides_check.mjs`, by parts, 26 checks.

## Measured, 2026-12-26

- Simulated (`docs/research/experiments/giraffe-snaptrude/e09-side-feel.txt`): a side is held for 4 to 8 % of a push among the map's row houses and 11 % on a campus, 0 to 3 % before. No
  jump over 9 pixels. A move takes 0.02 to 0.04 ms.
- 100 masses in V380's scene, a side pushed: no frame of 254 over 33 ms, the slowest 32 ms.
- The checks of V376 to V381 and suites 110 and 112 pass. Suite 123: 107 of 108. The one that fails, a copied column keeping its own type, failed before V380. No full regression.
