# V392 tasks

All `[Claude]`: they change the brief, the rooms and the bar at the top.

- [x] 1. The table's arithmetic: rows, totals, under and over, sizes, placing, reading and writing rows. `src/js/engine/bim/room-table.js`; `tests/unit/room-table.test.mjs`
- [x] 2. The page, and its changes to the model. `src/js/engine/bim/room-table-run.js`, `src/css/panels/room-table.css`; `tests/e2e/bim_phase392_rooms_check.mjs`
- [x] 3. The Areas panel's sums and ring. `src/js/engine/bim/area-panel.js`; the unit test
- [x] 4. The panel beside Properties, what a room counts as. `src/js/engine/bim/area-panel-run.js`; the browser check
- [x] 5. The Program tab, the Menu, the commands and the words people use. `src/js/engine/ui/clean-screen.js`, `src/js/engine/ui/path-bar.js`; the same two

## Checked, 2026-12-26

- 1,601 unit tests pass, 17 of them new, and V392's own check, all four parts, on a desktop, a tablet and a phone; V377's and V389's checks again.
- It found faults, fixed: rooms made in a second go stood on those of the first; Properties opened over the table when rooms were made; a difference of nothing read as +0; the view buttons stood on the table.
- V391's `COPYUP`, `COPYDOWN` and `MAKEUNIQUE` could not be typed: their names were never registered. A test now holds that every command the words point to can be.
- `PROGRAM` was a second name of both `BUBBLES` and `USAGES`; it is the table's now, and theirs stay.
- V377's check found V391's three-dot button 2 px too narrow for a press; widened. That check now presses Site, since the first tab, Program, has no card.
- No full regression.
