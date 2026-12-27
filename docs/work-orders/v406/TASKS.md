# V406 work orders: the left panel

Spec: `SPEC.md` in this folder. Research: `docs/research/research-interface-order.md`. D3 answered as recommended (the owner, 2026-12-27). After V404.
Implementation target: local `main`. One task at a time, top to bottom. `[ ]` open, `[x]` done, `[skipped]` left for Claude.

Every `[Cline]` task: add its function to the file it names, below the header comment and the earlier tasks' functions, and
change nothing else: not another file, not the `import`/`export` lines, not `canvas_v10.html` (the gate rebuilds it). ES5
only: `var`, `function`; no `let`, `const`, arrow functions, classes, template strings or spread. Use only the names listed.
Implement the whole function; never a placeholder or a `WO-` throw stub.

The tests are in `tests/unit/v406.test.mjs`, outside `npm test` while the orders are open. They were proven
against a reference implementation, not kept: all pass with it, none without. After each task:

    node --test --test-name-pattern="WO-01" tests/unit/v406.test.mjs
    npm test

Scores are from `../ROUTING.md`.

---

## [x] C-00 [Claude] The file for WO-01 and WO-02

- Make `src/js/engine/ui/left-list.js` with its header comment only, its line in `src/index.html`; `npm run modules`, the build.

---

## [x] WO-01 [Claude] `bimLlTree(d, open)`

- **Implement:** SPEC part 4, WO-01, in full.
- **It must:** give the project's one list as rows, each thing once.
- **Example:** Views open with Project model given twice: it is there once, and the count is 2 with 3D model.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/ui/left-list.js`, `tests/unit/v406.test.mjs`
- **Budget:** 24
- **Test:** the cases named `WO-01 ...` in `tests/unit/v406.test.mjs`.
- **Distinguishing case:** a missing kind still shows its head, with 0. Asserted.
- **Evidence:** the assertions in the `WO-01` cases.
- **Done when:** `python3 tools/gate.py check v406 WO-01` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-02 [Claude] `bimLlSeek(rows, q)`

- **Implement:** SPEC part 4, WO-02, in full.
- **It must:** keep the rows that match, under their heads.
- **Example:** `'level'` keeps Storeys and its levels, and nothing of Views.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/ui/left-list.js`, `tests/unit/v406.test.mjs`
- **Budget:** 20
- **Test:** the cases named `WO-02 ...` in `tests/unit/v406.test.mjs`.
- **Distinguishing case:** `'views'` finds nothing: a head is not a thing to find. Asserted.
- **Evidence:** the assertions in the `WO-02` cases.
- **Done when:** `python3 tools/gate.py check v406 WO-02` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] C-03 [Claude] The Project panel drawn from it

- One Add, for the head it stands on; Import goes under Families' Add. Heights as the project's unit writes them, to the inch in the list (10'-2", the full figure in Properties).

- **Done:** Views has an Add too (Save this view): it stood here as + View, and nothing is taken away. The storeys keep minus beside plus. New building is the last line of the list of buildings; from the selection and Import are Families' Add. A classification's row, which selected what has it, is now Select in the Classifications window. A view of a sister app is listed once, not once a workspace.

---

## [x] C-04 [Claude] The rail with names, one head for the five panels

- 64 px wide; a name is one word. New controls in `A3D_SHELL_CLAIMS`. BIM's panels (V349d) still come in this dock while Building is open.

- **Done:** the words Layers, Presentation and Analyze inside the panels go, for the head says them.

---

## [x] C-05 [Claude] The check, once, before the phase closes

- `tests/e2e/bim_phase406_left_list_check.mjs`: open, add, rename, remove, search, by mouse, keys and finger; a desktop, a tablet, a phone; V391's storeys still all there.
- Tests to `tests/unit/`. The guide, PIPELINE, Notion.
