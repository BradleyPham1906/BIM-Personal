# V415 tasks

- [x] 1. `[Claude]` What is open, what is under More, what a shut line says, what a search finds. `src/js/engine/properties/props-short.js`; `tests/unit/props-short.test.mjs`
- [x] 2. `[Claude]` The panel brought down to it. `src/js/engine/properties/props-short-run.js`, `src/js/engine/properties/palette.js`, `src/js/engine/site-analysis/panel.js`, `src/css/shell/right-panel.css`
- [x] 3. `[Claude]` One browser check: `tests/e2e/bim_phase415_properties_check.mjs`

## Checked, 2026-12-28

- 1,837 unit tests pass, with V413 and V416 merged in, and `npm run check`. The browser check passes on a computer and a phone, in the dark and the light look.
- The V391, V392 and V407 checks open the group they type in now (`tests/e2e/helpers/props.mjs`). V391 and V392 pass whole; of V407, the values part was run.
- No full regression.
