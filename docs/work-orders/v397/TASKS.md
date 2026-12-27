# V397 tasks

All `[Claude]`: they change what every reader of the lot sees.

- [x] 1. The splitter. `src/js/engine/site-tools/lot-split.js`; `tests/unit/lot-split.test.mjs`
- [x] 2. The card, the drawing, following, the command. `src/js/engine/site-tools/lot-split-run.js`, `src/js/engine/ui/path-bar.js`; `tests/e2e/bim_phase397_lot_split_check.mjs`
- [x] 3. The least lot of Philadelphia's districts. `src/js/engine/map/zoning-table.js`; `tests/unit/lot-split.test.mjs`
- [x] 4. The site's own lot told from its parts; sheets, plots, DXF, parking. `src/js/engine/site/property.js`; `tests/e2e/bim_phase397_lot_split_check.mjs`

## Checked, 2026-12-27

- 1,686 unit tests pass, fifteen of them V397's: areas add up to the lot, no point in two lots, every lot wide and big enough and on a street or a road, on turned,
  slanted, L-shaped, U-shaped and three-sided lots. `npm run check` passes.
- V397's browser check, all seven parts, 41 of 41: split, undone, changed in Settings, followed, a real Philadelphia lot, beside parking, opened again, in the
  presentation's picture and the DXF, on a phone. V396's, whose card changed: 34 of 34.
- Found on real Philadelphia lots and put right: a front drawn in two almost straight pieces lost its last lot; a road that took 46% of the land for one lot more was
  laid (rule 5 is from that).
- Seen in the pictures and put right: the tint lay over the buildings; the numbers were hard to read on the dark ground; areas ran into each other on a phone.
- The card did not say what a typed setting gave until it was closed and opened. V396's parking card had the same fault; both are written again in place now.
- No full regression.
