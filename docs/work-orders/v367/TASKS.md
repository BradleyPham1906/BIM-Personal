# V367 work orders: present the design in one press

Spec: `SPEC.md` in this folder (part 4 has every function in full). Research: `docs/research/research-analyze-present.md`.
The owner's decisions, 2026-12-24: all as recommended; Claude builds every task. Implementation target: local `main`. One task at a time,
top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude. Claude's C-00 comes first: it makes the
file the `[Cline]` tasks write into. V366 is built first.

Every `[Cline]` task: add its function to the file it names, below the header comment and the earlier tasks' functions, and
change nothing else: not another file, not the `import`/`export` lines, not `canvas_v10.html` (the gate rebuilds it). ES5
only: `var`, `function`; no `let`, `const`, arrow functions, classes, template strings or spread. Use only the names listed.
Implement the whole function; never a placeholder or a `WO-` throw stub.

The tests are in `docs/work-orders/v367/v367.test.mjs`, outside `npm test` while the orders are open. They were proven
against a reference implementation, not kept: all 9 pass with it, none without. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v367/v367.test.mjs
    node --check src/js/engine/sheets/design-figures.js
    npm test

Scores are from `../ROUTING.md`.

---

## [x] C-00 [Claude] The file for WO-01 to WO-05

- Make `src/js/engine/sheets/design-figures.js` with its header comment only, its line in `src/index.html` (SPEC 2), then `npm run modules` and the build.

---

## [x] WO-01 [Cline] `bimDfKpis(d)`

- **Implement:** SPEC 4 WO-01 in full.
- **It must:** return the six key numbers, null where not known, and say which are over their limit.
- **Example:** 4020 m² on a 3000 m² site is a ratio of 1.34; 1200 m² covers 40 %.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/sheets/design-figures.js`, `docs/work-orders/v367/v367.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v367/v367.test.mjs`.
- **Distinguishing case:** with no site the ratio is null, not Infinity or 0. Asserted.
- **Evidence:** the assertions in the `WO-01` cases.
- **Done when:** `python3 tools/gate.py check v367 WO-01` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-02 [Cline] `bimDfRows(rows)`

- **Implement:** SPEC 4 WO-02 in full.
- **It must:** return the areas by usage with whole shares that add up to 100, and their total.
- **Example:** 3200 and 1200 m² are 73 and 27 %.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/sheets/design-figures.js`, `docs/work-orders/v367/v367.test.mjs`
- **Budget:** 35
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v367/v367.test.mjs`.
- **Distinguishing case:** rounding three equal parts gives 99. They must be 34, 33, 33. Asserted.
- **Evidence:** the assertions in the `WO-02` cases.
- **Done when:** `python3 tools/gate.py check v367 WO-02` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-03 [Cline] `bimDfStack(levels, W, H)`

- **Implement:** SPEC 4 WO-03 in full.
- **It must:** return each storey's box, to one scale of height and one of area.
- **Example:** the podium is 300 wide and 45 high at y 248; the tower 100 wide, 248 high at y 0.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/sheets/design-figures.js`, `docs/work-orders/v367/v367.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v367/v367.test.mjs`.
- **Distinguishing case:** a basement is drawn under the ground floor, y growing down. Asserted.
- **Evidence:** the assertions in the `WO-03` cases.
- **Done when:** `python3 tools/gate.py check v367 WO-03` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-04 [Cline] `bimDfViews(b)`

- **Implement:** SPEC 4 WO-04 in full.
- **It must:** return one axonometric and two street views as an eye and a point to look at.
- **Example:** for the podium and tower the south-east eye is at 62.54, 1.6, 57.54.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/sheets/design-figures.js`, `docs/work-orders/v367/v367.test.mjs`
- **Budget:** 35
- **Test:** the cases named `WO-04 ...` in `docs/work-orders/v367/v367.test.mjs`.
- **Distinguishing case:** the eye stands on y0, not on 0: a site 2 m up has its eye at 3.6. Asserted.
- **Evidence:** the assertions in the `WO-04` cases.
- **Done when:** `python3 tools/gate.py check v367 WO-04` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-05 [Cline] `bimDfNeeds(sheets)`

- **Implement:** SPEC 4 WO-05 in full.
- **It must:** group what is missing by what gets it.
- **Example:** climate missing on DA-01 and DA-03: one line with both.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/sheets/design-figures.js`, `docs/work-orders/v367/v367.test.mjs`
- **Budget:** 20
- **Test:** the cases named `WO-05 ...` in `docs/work-orders/v367/v367.test.mjs`.
- **Distinguishing case:** a say named `constructor` must not find an object's own property. Asserted.
- **Evidence:** the assertions in the `WO-05` cases.
- **Done when:** `python3 tools/gate.py check v367 WO-05` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] C-10 [Claude] The design's fields

- SPEC C-10. Unit test: a board reads 4020, 4400, 30, 9, 1.34 and 40 % from the podium and tower, as masses and as a building.

---

## [x] C-11 [Claude] Shadows and perspective in a captured view

- SPEC C-11. Prove first, in the browser, that a sheet made before draws the same picture as today.

---

## [x] C-12 [Claude] The seven figures

- SPEC C-12.

---

## [x] C-13 [Claude] What each sheet holds

- SPEC C-13. Unit test: no DA sheet is without a figure; a sheet the user arranged is not touched.

---

## [x] C-14 [Claude] Present design

- SPEC C-14.

---

## [x] C-15 [Claude] The browser check

- `tests/e2e/bim_phase367_present_check.mjs`: one press; six DA sheets, none empty, their numbers and pictures; a wall moved; what is missing; the PDF; a phone's width; 40 storeys timed.

---

## [x] C-16 [Claude] Close the phase

- The cases into `tests/unit/`, the guide, the log, QUEUE, PIPELINE, Notion.
