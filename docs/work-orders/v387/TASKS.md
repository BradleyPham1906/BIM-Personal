# V387 tasks: one small start window

All Claude's. `SPEC.md` says what each must do.

- [x] A, the form, the name from an address, what the fields change (`src/js/engine/ui/start-window.js`). Test: `tests/unit/start-window.test.mjs`.
- [x] B, the window on the page, on to the found or the drawn lot (`ui/start-window-run.js`, `css/shell/start-window.css`). Test: `tests/unit/start-window.test.mjs`.
- [x] C, where it opens: Home, the plus, `NEW`, the templates, a first visit (`src/js/shell/shell.js`, `commands/command-map.js`, `site-tools/start-kinds-run.js`, `ui/clean-screen.js`, `ui/roles-run.js`). Test: `tests/e2e/bim_phase387_start_window_check.mjs`.
- [x] D, the browser check, the records and the guide.

Unit tests: 6 new. Browser check: `tests/e2e/bim_phase387_start_window_check.mjs`, by parts, 48 checks.

## Checked, 2026-12-26

- 1,543 unit tests pass, and `npm run check`. V387's own 48 pass, on a desktop and a phone, with recorded answers and no internet.
- The checks and the pictures found two faults, both fixed: on a phone a message covered the window's title; the new name reached the top bar a second late.
- Neighbours: V376 (99), V377 (179), V384 (45, its speed part not run), V385 (39) and V386 (34) on the clean screen; V368 (17), V370 (desktop, phone, faults) and V374 (all its parts) on the full screen.
- V374's word check failed before this phase: `lot` and `template` named two ids that are no commands (added in V385 and V386). Both removed; `DRAWLOT` and `TEMPLATE` stay.
- Failing before and after alike: V349a's "Clear empty projects" and nine lines of suite 115 (project tabs), compared on the build of V386.
- `common.mjs`, which the newer checks open with, presses Skip on a first visit. V385's check looks for the address in the window instead of in the Site card.
- No full regression.

