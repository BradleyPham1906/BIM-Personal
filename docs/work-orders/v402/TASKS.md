# V402 work orders: seven faults on the screen

Spec: `SPEC.md` in this folder. Research: `docs/research/research-interface-order.md`. Started 2026-12-27 on the owner's word, with the extra fixes (SPEC 1, point 7).
Implementation target: local `main`. One task at a time, top to bottom. `[ ]` open, `[x]` done, `[skipped]` left for Claude.

Every `[Cline]` task: add its function to the file it names, below the header comment and the earlier tasks' functions, and
change nothing else: not another file, not the `import`/`export` lines, not `canvas_v10.html` (the gate rebuilds it). ES5
only: `var`, `function`; no `let`, `const`, arrow functions, classes, template strings or spread. Use only the names listed.
Implement the whole function; never a placeholder or a `WO-` throw stub.

The tests are in `docs/work-orders/v402/v402.test.mjs`, outside `npm test` while the orders are open. They were proven
against a reference implementation, not kept: all pass with it, none without. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v402/v402.test.mjs
    npm test

Scores are from `../ROUTING.md`.

---

## [x] C-00 [Claude] The file for WO-01 and WO-02

- Make `src/js/engine/ui/fit-bar.js` with its header comment only, its line in `src/index.html` before `clean-screen.js`, then `npm run modules` and the build.

---

## [ ] WO-01 [Cline] `bimFbRoom(o)`

- **Implement:** SPEC part 4, WO-01, in full.
- **It must:** give the start and the width of the free space at the foot, between the left panel and whatever stands at the right.
- **Example:** 1280 px wide, left panel to 294, Analyze 290 wide, zoom 36, gaps 12: from 306, 624 wide.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/ui/fit-bar.js`, `docs/work-orders/v402/v402.test.mjs`
- **Budget:** 12
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v402/v402.test.mjs`.
- **Distinguishing case:** with no zoom buttons their gap is not taken either. Asserted.
- **Evidence:** the assertions in the `WO-01` cases.
- **Done when:** `python3 tools/gate.py check v402 WO-01` passes; then ship it.
- **Score:** 0+0+0+0+0+0 = 0.

---

## [ ] WO-02 [Cline] `bimFbFit(sizes, room, gap, more)`

- **Implement:** SPEC part 4, WO-02, in full.
- **It must:** say how many tools fit, keeping room for More when not all do.
- **Example:** three of 60 in 187: two, and More.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/ui/fit-bar.js`, `docs/work-orders/v402/v402.test.mjs`
- **Budget:** 20
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v402/v402.test.mjs`.
- **Distinguishing case:** `[60, 200, 20]` in 200 gives one, not two: the narrow third must not jump ahead of the second. Asserted.
- **Evidence:** the assertions in the `WO-02` cases.
- **Done when:** `python3 tools/gate.py check v402 WO-02` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [ ] WO-03 [Cline] `bimCsFor(step, panel)`

- **Implement:** SPEC part 4, WO-03, in full.
- **It must:** name the step whose tools an open panel brings.
- **Example:** `bimCsFor('mass', 'analyze')` returns `'analyze'`.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/ui/clean-tools.js`, `docs/work-orders/v402/v402.test.mjs`
- **Budget:** 8
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v402/v402.test.mjs`.
- **Distinguishing case:** `'layers'` leaves the step alone, and so does `'toString'`. Asserted.
- **Evidence:** the assertions in the `WO-03` cases.
- **Done when:** `python3 tools/gate.py check v402 WO-03` passes; then ship it.
- **Score:** 0+0+0+0+0+0 = 0.

---

## [ ] WO-04 [Cline] `bimUnMatter(kind, v, feet)`

- **Implement:** SPEC part 4, WO-04, in full.
- **It must:** write a volume or a mass in the project's unit, with no more figures than are known.
- **Example:** `bimUnMatter('mass', 2400, false)` returns `['Mass (kg)', '2,400']`.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/properties/units-text.js`, `docs/work-orders/v402/v402.test.mjs`
- **Budget:** 20
- **Test:** the cases named `WO-04 ...` in `docs/work-orders/v402/v402.test.mjs`.
- **Distinguishing case:** zero is a value (`0.00`), nothing is not (an em dash). Asserted.
- **Evidence:** the assertions in the `WO-04` cases.
- **Done when:** `python3 tools/gate.py check v402 WO-04` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [ ] C-05 [Claude] The toolbar in the room it has, and the tools of the open panel

- SPEC 4, Claude's, first point. `src/js/engine/ui/clean-screen.js`, `src/css/shell/clean-screen.css`.
- The panel's tools go back when it is shut. A step pressed in the top bar wins over the panel.

---

## [x] C-06 [Claude] The step's card under the numbers, one grey

- The card starts below `#a3d-cnums` when the two would meet: `bimPbTop`, `bimPbPlace` in `src/js/engine/ui/path-bar.js`. The grey: `src/css/shell/left-shell.css`. Not yet seen in a browser: C-08.

---

## [x] C-07a [Claude] Select everything, and the extra fixes

- SPEC 1, points 2 and 7. `tests/unit/screen-faults.test.mjs`.

---

## [ ] C-07b [Claude] Volume and mass in the project's unit

- After WO-04. Both places that write Volume (m³) and Mass (kg) read `bimUnMatter`; so does a footing's Concrete (m³).

---

## [ ] C-08 [Claude] The check, once, before the phase closes

- `tests/e2e/bim_phase402_screen_faults_check.mjs`: at 1024, 1280, 1440 and 1920 px, at a tablet and a phone, with each of nothing, Analyze, Properties and the Assistant open: no tool is covered or cut. Ctrl+A takes the model, and a field's text in a field.
- Four older checks expect a home's storey of 3.1 m in a browser set to US English, where it is now 10 feet: `bim_phase131`, `bim_phase364`, `bim_phase371` and `bim_phase388`. Give them the new height.
- The first storey a new project comes with is still 3 m, 9'-10 1/8": walls take their height from it, so many older checks do too. The owner is asked.
- Move the tests to `tests/unit/v402.test.mjs`. The guide, PIPELINE, Notion.
