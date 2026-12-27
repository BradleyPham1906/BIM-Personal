# V401 tasks

- [x] 1. `[Claude]` The page a design is looked at on, published and kept in the app. `src/look/look.html`, `tools/embed_py.py`, `tools/build_site.py`; `tests/unit/look-link.test.mjs`
- [x] 2. `[Claude]` The design packed into a link, and the window. `src/js/engine/io/look-link.js`, `src/js/engine/io/look-link-run.js`; `tests/unit/look-link.test.mjs`, `tests/e2e/bim_phase401_look_link_check.mjs`

## Checked, 2026-12-27

- 1,733 unit tests pass. `npm run check` passes.
- The browser check, 59 of 59, desktop and phone: the link copied and opened in a browser of its own, the numbers, turning, a part's name, a saved page opened from the disk, a link cut short, a newer one, one with markup and wrong figures in it, the buildings around, the lot.
- It found two faults, both put right: the page drew nothing (its two shaders disagreed on a precision) and did not say so; on a phone the numbers lay over the buttons.
- Not checked: the published address itself, which exists only once this is merged; Safari and Firefox; a very large building. No full regression.
