# V411 tasks

- [x] 1. `[Claude]` The picture shifted in place of the camera. `src/js/engine/core/mesh-primitives.js`, `src/js/engine/ui/right-tabs-run.js`; `tests/unit/camera-aside.test.mjs`
- [x] 2. `[Claude]` The split's halves fill the room beside the panel. `src/js/engine/ui/view-split.js`
- [x] 3. `[Claude]` One browser check: `tests/e2e/bim_phase411_still_view_check.mjs`

## Checked, 2026-12-28

- 1,805 unit tests pass, and `npm run check`. The browser check: 24 of 24; before the change it failed with 37, 48 and 33 px. Four other buildings, compared as pictures before and after the panel opened: 0 pixels differ.
- V407's check 65 of 65; the drag checks V378 30, V379 39, V380 55, V381 41, V382 26, V383 22, V410 17, all passing.
- V378's speed part looked for a catch 20 times and saw one on `main`; it now looks 80 times (10 on `main`, 7 here).
- V349e's check, 11 of 12: "Sheets opens the project's sheet" fails on `main` too.
- V386's check, 33 of 34: on a phone the fourth tap of a drawn lot is not taken. It fails on `main` too.
- V203's walk check, 20 of 25: the walker does not take the keys in it. The same five fail on `main`; not looked into here.
- No full regression.
