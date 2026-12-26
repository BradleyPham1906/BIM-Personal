# V391 tasks

All `[Claude]`: they change what every file shares (levels, copies, what a plan shows).

- [x] 1. The arithmetic: names, heights, what moves, what lies under a plan. `src/js/engine/bim/storeys.js`; `tests/unit/storeys.test.mjs`
- [x] 2. The list. `src/js/engine/bim/storeys-run.js`, `src/css/panels/storeys.css`; `tests/e2e/bim_phase391_storeys_check.mjs`
- [x] 3. A storey's plan: that storey alone, the others under it, the snaps. `src/js/engine/bim/storey-plan.js`; the same two
- [x] 4. Copying up and down, linked copies, Make unique, moving to a storey. `src/js/engine/editing/floor-copy.js`; the same two
- [x] 5. The menu, the keys, Properties, the commands and the words people use for them. `src/js/engine/editing/object-menu.js`, `src/js/engine/commands/words.js`; the same two

## Checked, 2026-12-26

- 1,584 unit tests pass, 14 of them new, and V391's own check, all four parts, on a desktop, a tablet and a phone.
- It found faults, fixed: the list did not know its plan was open while the camera turned, nor after an undo; an arrow key's move could not be undone; a sketch showed no level in Properties; the
  buttons fell under the title; a short name was cut.
- No full regression.
