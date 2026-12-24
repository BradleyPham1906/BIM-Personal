# V364 work orders: connect the data

Spec: `SPEC.md` in this folder (part 4 has every function in full). Research: `docs/research/research-mass-to-building.md`.
The owner's decisions: all as recommended (2026-12-24). The owner, 2026-12-24: "You build them
all", so Claude built every task, the `[Cline]` ones included. Closed the same day; the cases and the wiring's joined `npm test` in
`tests/unit/building-areas.test.mjs`, and one script is the browser check of both phases: `tests/e2e/bim_phase364_connect_check.mjs`. Implementation target: local `main`. One task at a
time, top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude. Claude's C-00 comes first: it makes
the files the `[Cline]` tasks write into.

Every `[Cline]` task: add its function to the file it names, below the header comment and the earlier tasks' functions, and
change nothing else: not another file, not the `import`/`export` lines, not `canvas_v10.html` (the gate rebuilds it). ES5
only: `var`, `function`; no `let`, `const`, arrow functions, classes, template strings or spread. Use only the names listed.
Implement the whole function; never a placeholder or a `WO-` throw stub.

The tests are in `docs/work-orders/v364/v364.test.mjs`, outside `npm test` while the orders are open. They were proven
against a reference implementation, not kept: all 9 pass with it, none without. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v364/v364.test.mjs
    node --check src/js/engine/bim/building-areas.js
    node --check src/js/engine/hub/hub-select.js
    npm test

Nothing calls these functions until Claude's C-10 to C-15. Scores are from `../ROUTING.md`.

---

## [x] C-00 [Claude] The files for WO-01 to WO-07

- Make `src/js/engine/bim/building-areas.js` and `src/js/engine/hub/hub-select.js` with their header comments only, their lines in `src/index.html` (SPEC 2), then `npm run modules`
  and the build. Claude's: `src/index.html` is a protected path.

---

## [x] WO-01 [Cline] `bimBldLevelAreas(levels, loops)`

- **Implement:** SPEC 4 WO-01 in full.
- **It must:** turn BimCraft's levels (mm) and their loops (mm²) into areas in m², lowest level first, each level with its own loops;
  leave out a level with no GlobalId; count only areas that are numbers above 0; round to 4 decimals.
- **Example:** a level at 3600 with an outline of 576e6 and rooms of 500e6 and 52.16e6 gives
  `{guid: 'g2', name: 'Level 2', elev: 3.6, h: 3.6, gross: 576, net: 552.16, rooms: 2}`.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/bim/building-areas.js`, `docs/work-orders/v364/v364.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v364/v364.test.mjs`.
- **Distinguishing case:** sorting the levels before pairing them with loops gives Level 1 two rooms instead of one. Asserted.
- **Evidence:** the assertions in the `WO-01` cases.
- **Done when:** `python3 tools/gate.py check v364 WO-01` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-02 [Cline] `bimBldUseOf(use, guid)`

- **Implement:** SPEC 4 WO-02 in full.
- **It must:** return the level's own usage when `use.lv` has it as its own key, even `''`; else the building's; else `''`.
- **Example:** `bimBldUseOf({all: 'use-res', lv: {g2: ''}}, 'g2')` returns `''`.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/bim/building-areas.js`, `docs/work-orders/v364/v364.test.mjs`
- **Budget:** 12
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v364/v364.test.mjs`.
- **Distinguishing case:** `use.lv[guid] || use.all` gives a level set to none the building's usage. Asserted.
- **Evidence:** the assertions in the `WO-02` cases.
- **Done when:** `python3 tools/gate.py check v364 WO-02` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-03 [Cline] `bimBldUseSet(use, guid, id)`

- **Implement:** SPEC 4 WO-03 in full.
- **It must:** return a new record: guid `''` sets the building and clears the levels; a guid sets that level; id null gives the level
  back to the building. Never change the record given: Undo holds it.
- **Example:** `bimBldUseSet({all: 'use-res', lv: {g1: 'use-ret'}}, 'g1', null)` returns `{all: 'use-res', lv: {}}`.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/bim/building-areas.js`, `docs/work-orders/v364/v364.test.mjs`
- **Budget:** 18
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v364/v364.test.mjs`.
- **Distinguishing case:** treating id `''` as null loses "none" for a level; writing into `use.lv` changes the undo step. Both asserted.
- **Evidence:** the assertions in the `WO-03` cases.
- **Done when:** `python3 tools/gate.py check v364 WO-03` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-04 [Cline] `bimBldUseGroups(levels, use)`

- **Implement:** SPEC 4 WO-04 in full.
- **It must:** group the measured levels by usage, one group a usage, skipping levels with no usage or no area.
- **Example:** three levels of 600, 576 and 576 m² with the first `use-ret` and the rest `use-res` give two groups, GBA 600 and 1152.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** `bimBldUseOf` (the same file, WO-02).
- **Files:** `src/js/engine/bim/building-areas.js`, `docs/work-orders/v364/v364.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-04 ...` in `docs/work-orders/v364/v364.test.mjs`.
- **Distinguishing case:** a group for each level would round units down on every floor instead of once. Asserted by the two floors in one group.
- **Evidence:** the assertions in the `WO-04` cases.
- **Done when:** `python3 tools/gate.py check v364 WO-04` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-05 [Cline] `bimSelGuids(objs, ids)`

- **Implement:** SPEC 4 WO-05 in full.
- **It must:** return the GlobalIds of the building's elements among the selected ids, once each, in the selection's order.
- **Example:** ids `['w2', 'm1', 'w1']`, m1 a mass, give `['G2', 'G1']`.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/hub/hub-select.js`, `docs/work-orders/v364/v364.test.mjs`
- **Budget:** 20
- **Test:** the cases named `WO-05 ...` in `docs/work-orders/v364/v364.test.mjs`.
- **Distinguishing case:** taking any object with a guid also takes an imported file's elements. Asserted.
- **Evidence:** the assertions in the `WO-05` cases.
- **Done when:** `python3 tools/gate.py check v364 WO-05` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-06 [Cline] `bimSelIds(objs, guids)`

- **Implement:** SPEC 4 WO-06 in full.
- **It must:** return the ids of every building object whose GlobalId is asked for, in the model's order.
- **Example:** `['G1']` gives `['w1', 'w1b']` when the element is drawn as two solids.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/hub/hub-select.js`, `docs/work-orders/v364/v364.test.mjs`
- **Budget:** 18
- **Test:** the cases named `WO-06 ...` in `docs/work-orders/v364/v364.test.mjs`.
- **Distinguishing case:** stopping at the first match leaves part of an element unselected. Asserted.
- **Evidence:** the assertions in the `WO-06` cases.
- **Done when:** `python3 tools/gate.py check v364 WO-06` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-07 [Cline] `bimSelSame(a, b)`

- **Implement:** SPEC 4 WO-07 in full.
- **It must:** say whether two lists hold the same set; order and repeats do not matter; not an array is empty.
- **Example:** `bimSelSame(['a', 'b'], ['b', 'a', 'a'])` returns `true`.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/hub/hub-select.js`, `docs/work-orders/v364/v364.test.mjs`
- **Budget:** 18
- **Test:** the cases named `WO-07 ...` in `docs/work-orders/v364/v364.test.mjs`.
- **Distinguishing case:** comparing lengths calls that pair different, and the two selections then answer each other for ever. Asserted.
- **Evidence:** the assertions in the `WO-07` cases.
- **Done when:** `python3 tools/gate.py check v364 WO-07` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] C-10 [Claude] The building measured and its usage kept

SPEC 4, C-10. `bim/bim-model.js` is over several features and holds the save path. A unit test for `bimBldNext` keeping `use`.

---

## [x] C-11 [Claude] The building in the areas by usage

SPEC 4, C-11. Every reader of `bimUsageSummary(null)` gets it at once: zoning, pro forma, trips, Analyze, the schedule. Unit
tests: a mass and a building of the same floors give the same GBA, GFA, NSA and units; a selection's summary is unchanged.

---

## [x] C-12 [Claude] The building's usage in Properties

SPEC 4, C-12.

---

## [x] C-13 [Claude] Coverage and branches

SPEC 4, C-13. `history/` is protected.

---

## [x] C-14 [Claude] Prove BimCraft's selection can be reached

Done 2026-12-24, it can: `docs/research/experiments/v364-mass-building/e06-selection.mjs` (its result beside it). C-15 uses
the same call: `ccAddons.loader.makeApi({onDeactivate, log, storage, t}, {id, manifest})`.

---

## [x] C-15 [Claude] One selection

SPEC 4, C-15.

---

## [x] C-16 [Claude] The browser check

`tests/e2e/bim_phase364_connect_check.mjs`, once, before the phase closes (CLAUDE.md Rule #1): SPEC 5's "Done when", on a desktop
and a phone width.

---

## [x] C-17 [Claude] Close

The tests to `tests/unit/`, the guide's page, QUEUE, PIPELINE, the log, Notion.
