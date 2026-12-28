# V413 tasks

- [x] 1. `[Claude]` No sheet tabs on the clean screen. `src/js/engine/ui/revit-dock.js`, `src/css/sheets/layouts-pages-present.css`; `tests/unit/revit-dock.test.mjs`
- [x] 2. `[Claude]` One pick in Layers, and Delete by it. `src/js/engine/layers/layer-pick.js`; `tests/unit/layers-one-list.test.mjs`
- [x] 3. `[Claude]` An object's colour, eye, lock and name in its row. `src/js/engine/layers/object-rows.js`, `src/js/engine/layers/layer-rules.js`; `tests/unit/layers-one-list.test.mjs`
- [x] 4. `[Claude]` Results and data layers in the one list. `src/js/engine/layers/analysis-data-rows.js`; `tests/unit/layers-one-list.test.mjs`
- [x] 5. `[Claude]` One browser check: `tests/e2e/bim_phase413_layers_check.mjs`

## Checked, 2026-12-28

- 1,818 unit tests pass, and `npm run check`. The browser check passes: 26 of 26, on a computer and a phone.
- The V148, V158 and V161 suites were changed to the one list and only compiled, not run.
- No full regression.
