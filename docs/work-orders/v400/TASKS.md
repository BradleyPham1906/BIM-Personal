# V400 tasks

- [x] 1. `[Claude]` The window, and every kind of Revit file sent to it. `src/js/engine/io/revit-file.js`, `src/js/engine/io/file-route.js`; `tests/unit/revit-file.test.mjs`, `tests/e2e/bim_phase400_revit_file_check.mjs`
- [x] 2. `[Claude]` The research note on opening the building itself. `docs/research/research-open-revit.md`

## Checked, 2026-12-27

- 1,727 unit tests pass. `npm run check` passes.
- The browser check, 13 of 13, desktop and phone: the window, the IFC chosen in it coming in, a cut file, a file that is not Revit's, Import, nothing sent out.
- **Not checked: a real Revit file.** None is in the repository. The files used are made by `tests/unit/helpers/revit.mjs`, laid out as Revit's are, with no building in them.
- Not checked: Windows, browsers other than Chromium. No full regression.
