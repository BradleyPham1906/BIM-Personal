# V412 tasks

- [x] 1. `[Claude]` Building's page keeps the width it needs in a narrow half. `src/js/engine/bim/bim-frame-fit.js`, `src/js/engine/bim/bimcraft-app.js`; `tests/unit/bim-frame-fit.test.mjs`
- [x] 2. `[Claude]` One browser check: `tests/e2e/bim_phase412_split_building_check.mjs`

## Checked, 2026-12-28

- 1,807 unit tests pass, and `npm run check`. The browser check: 22 of 22, with a window of the sample house pressed on the screen at 1911 and 1440 px.
- Before the change, the same steps at 1911 px gave the owner's picture: "Entry units" and nothing else.
- V411's check 24 of 24, V322's 12 of 12. V349e's, 11 of 12: "Sheets opens the project's sheet" failed before V411 too.
- No full regression.
