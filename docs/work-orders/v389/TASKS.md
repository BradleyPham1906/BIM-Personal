# V389 tasks: the first look

All Claude's. `SPEC.md` says what each must do.

- [x] A, a step goes where it says (`src/js/engine/ui/step-go.js`, `ui/path-bar.js`). Test: `tests/unit/step-go.test.mjs`.
- [x] B, the left panel (`ui/clean-tools.js`, `ui/clean-screen.js`, `css/shell/clean-screen.css`). Test: `tests/unit/clean-screen.test.mjs`.
- [x] C, the tabs out of the foot, the number in the panel (`sheets/layout-tabs.js`, `sheets/boards.js`, `sheets/presentation-panel.js`, `ui/revit-dock.js`). Test: `tests/unit/revit-dock.test.mjs`.
- [x] D, 3D after making (`site-tools/start-kinds-run.js`, `site-tools/mass-numbers-run.js`, `site-tools/mass-building-run.js`), Present design's first page (`sheets/design-present.js`), Home
  (`ui/home.js`). Test: `tests/unit/home.test.mjs`.
- [x] E, the browser check: `tests/e2e/bim_phase389_first_look_check.mjs`, by parts.

## Checked, 2026-12-26

- 1,557 unit tests pass, and V389's own check, all five parts, on a desktop, a tablet and a phone.
- Its pictures found one fault, fixed: a new building opened too close, its sides cut off.
- Neighbours: V377 (180), V384, V385, V387, V388, V367, V349e and V175c's layouts pass. V349a, V374, V377 and V175c's layouts were changed where the owner's asks changed the app: the panel, the
  folded cards, the tabs.
- Failing before and after alike, checked on both builds: V349a's Clear empty projects, V175c's free drag, V368's one chip on a phone, V374's six-second Duct while the machine is busy.
- No full regression.
