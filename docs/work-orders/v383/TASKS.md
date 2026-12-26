# V383 tasks: the typed gap

All Claude's. `SPEC.md` says what each must do.

- [x] A, the moves for a gap that is given (`src/js/engine/editing/space-evenly.js`, `bimSeGap`). Test: `tests/unit/space-evenly.test.mjs`.
- [x] B, asked for, done and shown (`src/js/engine/editing/space-evenly-run.js`). Test: `tests/unit/space-evenly.test.mjs`.
- [x] C, the menu, the command, the words it is found by, the Modify tools.
- [x] D, the browser check, the records and the guide.

Unit tests: 4 new. Browser check: `tests/e2e/bim_phase383_gap_check.mjs`, by parts, 22 checks.

## Checked, 2026-12-26

1,499 unit tests pass. The browser checks of V376 (99), V377 (179) and V380 (55) pass. Those of V378, V379, V381 and V382 and suites 110, 112 and 123 were not run: no dragging code changed. No full regression.
