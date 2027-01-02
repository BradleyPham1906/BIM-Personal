# V426 tasks

Started 2027-01-02, after V425 was merged and the owner said to.

- [x] 1. `[Claude]` Tesseract in a folder of its own. `src/js/engine/sheets/pdf-words.js`, `tools/check_runtime.py`; `tests/unit/pdf-pages.test.mjs`
- [x] 2. `[Claude]` An old project still opens whole, its `markup` record kept. `src/js/engine/io/craft-docs.js`; `tests/unit/craft-docs.test.mjs`
- [x] 3. `[Claude]` The tab, its ribbon, search entries, routes and exports taken out. `src/js/engine/ui/ribbon.js`, `src/js/engine/hub/manifests.js`, `src/js/engine/io/file-route.js`, `src/js/engine/io/export-set.js`; `tests/unit/file-route.test.mjs`, `tests/unit/export-set.test.mjs`
- [x] 4. `[Claude]` The folder and its weekly update taken out. `tools/upstream_check.py`, `tools/craft_tools.py`; `tests/unit/upstream-update.test.mjs`
- [x] 5. `[Claude]` Work left in MarkupCraft's recovery store is looked for once, and offered. `src/js/engine/sheets/markup-across.js`; `tests/unit/markup-read.test.mjs`
- [x] 6. `[Claude]` One browser check: `tests/e2e/bim_phase426_no_markup_tab_check.mjs`
