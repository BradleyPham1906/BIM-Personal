# V408 work orders: All tools

Spec: `SPEC.md` in this folder. Research: `docs/research/research-interface-order.md`. D5 answered as recommended (the owner, 2026-12-27). After V404.
Implementation target: local `main`. One task at a time, top to bottom. `[ ]` open, `[x]` done, `[skipped]` left for Claude.

Every `[Cline]` task: add its function to the file it names, below the header comment and the earlier tasks' functions, and
change nothing else: not another file, not the `import`/`export` lines, not `canvas_v10.html` (the gate rebuilds it). ES5
only: `var`, `function`; no `let`, `const`, arrow functions, classes, template strings or spread. Use only the names listed.
Implement the whole function; never a placeholder or a `WO-` throw stub.

The tests are in `docs/work-orders/v408/v408.test.mjs`, outside `npm test` while the orders are open. They were proven
against a reference implementation, not kept: all pass with it, none without. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v408/v408.test.mjs
    npm test

Scores are from `../ROUTING.md`.

---

## [ ] C-00 [Claude] The map

- Make `src/js/engine/ui/all-tools.js` with its header comment and `BIM_AT_MAP` as SPEC 3, its line in `src/index.html` before `ribbon.js`; `craft` set on the ribbon's model; `npm run modules`, the build.

---

## [ ] WO-01 [Claude] `bimAtPanels(panels)`

- **Implement:** SPEC part 4, WO-01, in full.
- **It must:** join panels of one name, and draw each tool once.
- **Example:** two panels called Datum with the same two tools become one with two.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/ui/all-tools.js`, `docs/work-orders/v408/v408.test.mjs`
- **Budget:** 22
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v408/v408.test.mjs`.
- **Distinguishing case:** a panel left with nothing goes, and the list given is untouched. Asserted.
- **Evidence:** the assertions in the `WO-01` cases.
- **Done when:** `python3 tools/gate.py check v408 WO-01` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [ ] WO-02 [Claude] `bimAtTabs(tabs, map, view)`

- **Implement:** SPEC part 4, WO-02, in full.
- **It must:** gather the source tabs into the map's, and add a sister app's tab only while its view is open.
- **Example:** Architecture and Structure become Build; 2D drawing's tab is there with `view` `'drawing'` and not with `'own'`.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** `bimAtPanels`, the task before it.
- **Files:** `src/js/engine/ui/all-tools.js`, `docs/work-orders/v408/v408.test.mjs`
- **Budget:** 24
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v408/v408.test.mjs`.
- **Distinguishing case:** a row of the map with nothing in it is not shown. Asserted.
- **Evidence:** the assertions in the `WO-02` cases.
- **Done when:** `python3 tools/gate.py check v408 WO-02` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [ ] C-03 [Claude] The ribbon drawn from it

- SPEC 4, Claude's. A test over the real tabs: seven at most and one more; every act of `A3DR_TABS` is in one of them; each source tab is in the map.

---

## [ ] C-04 [Claude] The check, once, before the phase closes

- `tests/e2e/bim_phase408_all_tools_check.mjs`: each tab opened, one tool run from each; Civil opened and shut, its tab with it; pinned and not; 1024 to 1920 px.
- Tests to `tests/unit/`. The guide, PIPELINE, Notion.
