# V407 work orders: the right side

Spec: `SPEC.md` in this folder. Research: `docs/research/research-interface-order.md`. D2 answered as recommended (the owner, 2026-12-27). After V402 and V404.
Implementation target: local `main`. One task at a time, top to bottom. `[ ]` open, `[x]` done, `[skipped]` left for Claude.

Every `[Cline]` task: add its function to the file it names, below the header comment and the earlier tasks' functions, and
change nothing else: not another file, not the `import`/`export` lines, not `canvas_v10.html` (the gate rebuilds it). ES5
only: `var`, `function`; no `let`, `const`, arrow functions, classes, template strings or spread. Use only the names listed.
Implement the whole function; never a placeholder or a `WO-` throw stub.

The tests are in `tests/unit/v407.test.mjs`. After each task:

    node --test --test-name-pattern="WO-01" tests/unit/v407.test.mjs
    npm test

Scores are from `../ROUTING.md`.

---

## [x] C-00 [Claude] The file for WO-01 to WO-03

- Make `src/js/engine/ui/right-tabs.js` with its header comment and `BIM_RP_FIRST`, its line in `src/index.html` before `clean-screen.js`; `npm run modules`, the build.

---

## [x] WO-01 [Claude] `bimRpTabs(s)`

- **Implement:** SPEC part 4, WO-01, in full.
- **It must:** say which tabs there are, which one is on, and whether the panel is open.
- **Example:** the Assistant asked for, then a mass selected: the Assistant stays on.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/ui/right-tabs.js`, `tests/unit/v407.test.mjs`
- **Budget:** 26
- **Test:** the cases named `WO-01 ...` in `tests/unit/v407.test.mjs`.
- **Distinguishing case:** shut for this selection stays shut; another selection opens it. Asserted.
- **Evidence:** the assertions in the `WO-01` cases.
- **Done when:** `python3 tools/gate.py check v407 WO-01` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-02 [Claude] `bimRpWide(want, page, left)`

- **Implement:** SPEC part 4, WO-02, in full.
- **It must:** keep the panel between 280 and 560 px and leave the drawing 480.
- **Example:** 560 wanted on a 1280 page with a left panel to 294: 506.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/ui/right-tabs.js`, `tests/unit/v407.test.mjs`
- **Budget:** 10
- **Test:** the cases named `WO-02 ...` in `tests/unit/v407.test.mjs`.
- **Distinguishing case:** room for only 266 gives 0, a sheet, not a panel of 266. Asserted.
- **Evidence:** the assertions in the `WO-02` cases.
- **Done when:** `python3 tools/gate.py check v407 WO-02` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-03 [Claude] `bimRpOrder(groups, first)`

- **Implement:** SPEC part 4, WO-03, in full.
- **It must:** put the groups a person changes first, first.
- **Example:** Identity Data, Constraints, Dimensions, Program with Dimensions and Program first: Dimensions, Program, Identity Data, Constraints.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/ui/right-tabs.js`, `tests/unit/v407.test.mjs`
- **Budget:** 14
- **Test:** the cases named `WO-03 ...` in `tests/unit/v407.test.mjs`.
- **Distinguishing case:** a group with no rows is left out even when it is named in `first`. Asserted.
- **Evidence:** the assertions in the `WO-03` cases.
- **Done when:** `python3 tools/gate.py check v407 WO-03` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] C-04 [Claude] One panel, fixed, with its edge

- SPEC 4, Claude's. The two widths become one. Keys: the edge moves by arrow keys; the tabs are `role="tab"`.

- **Done:** the edge has a press too, the next width. The drawing's own parts, twelve places in the code and the styles, no longer reckon with a panel over it.

---

## [x] C-05 [Claude] Properties in its order, in the kit's fields

- Read-only rows look read-only. The drop-downs drawn as the kit's, still real `select`s on a phone.

- **Done:** they are the real `select` everywhere, drawn as the kit's. The program's table is in feet in a feet project.

---

## [x] C-06 [Claude] The check, once, before the phase closes

- `tests/e2e/bim_phase407_right_panel_check.mjs`: each tab, sized, shut and reopened; a selection under each; a value typed in Properties is applied (V175a's fault); 1024 to 1920, a tablet, a phone; nothing covered.
- Tests to `tests/unit/`. The guide, PIPELINE, Notion.

- **Done:** it found four faults, all fixed: the drawing moved 9 px when the panel opened, Results could not be shut in Analyze, a message stood over the panel, and Cost over the view cube in a narrow window.
