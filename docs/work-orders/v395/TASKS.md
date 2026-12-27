# V395 tasks

All `[Claude]`: they change what every new site waits for.

- [x] 1. The table of countries that keep one time. `tools/zone_table.py`, `src/js/engine/site/zone-table.js`; `tests/unit/site-zone.test.mjs`
- [x] 2. The rules: the country's own, whom to ask, the first good answer. `src/js/engine/site/site-zone.js`; `tests/unit/site-zone.test.mjs`
- [x] 3. The site's set-up uses them, and names together those that failed alike. `src/js/engine/map/site-setup.js`; `tests/unit/first-press.test.mjs`
- [x] 4. The services busy, silent and gone, in a browser. `tests/e2e/bim_phase395_time_zone_check.mjs`

## Checked, 2026-12-27

- 1,663 unit tests pass, ten of them V395's. `npm run check` passes.
- V395's browser check, all six parts: Hanoi's hours known at once and Analyze run there with every service gone, on a desktop and a phone; in
  Philadelphia, the first service busy, the first silent (2.0 s), all of Open-Meteo silent (4.0 s), and none answering, when the hours are typed.
- The real services, asked from a page (part `live`): all can be read. One request to Open-Meteo's second address was dropped, then 12 of 12 answered.
- V373's check, the parts of the site's set-up: `site`, `failing` and `stop` pass. No full regression.
