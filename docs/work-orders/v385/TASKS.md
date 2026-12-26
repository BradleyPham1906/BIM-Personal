# V385 tasks: three ready templates

All Claude's. `SPEC.md` says what each must do.

- [x] A, the kinds, their uses and their first design (`src/js/engine/site-tools/start-kinds.js`). Test: `tests/unit/start-kinds.test.mjs`.
- [x] B, one storey of another use under a mass (`site-tools/mass-numbers-run.js`). Test: `tests/unit/start-kinds.test.mjs`, `tests/unit/first-mass.test.mjs`.
- [x] C, drawing them, the Mass step's row, the command `TEMPLATE` (`site-tools/start-kinds-run.js`, `ui/path-bar.js`). Test: `tests/unit/start-kinds.test.mjs`.
- [x] D, Home's cards, with the person's own templates (`ui/home.js`). Test: `tests/unit/start-kinds.test.mjs`.
- [x] E, the browser check, the records and the guide.

Unit tests: 13 new. Browser check: `tests/e2e/bim_phase385_templates_check.mjs`, by parts, 39 checks.

## Checked, 2026-12-26

- 1,527 unit tests pass, and `npm run check`. V385's own 39 pass, on a desktop and a phone, with the City's recorded lots.
- The checks and the pictures found three faults, all fixed: Make building refused a warehouse with offices beside it (now one use); on a phone the message covered the address box; Home's new
  cards would have been counted as workspaces by V349a's check.
- Neighbours: V370, V371, V376, V377 (179) and V384 (45, its speed part not run) pass on the clean screen, V368 and V375 on the full screen, as they were written for.
- Failing before this phase too, measured on main: V349a's "Clear empty projects" (one of its 24).
- No full regression.

## Seen, not done

The yard has no label on the drawing: its name shows when it is pressed.
