# V404 work orders: one place for each thing

Spec: `SPEC.md` in this folder. Research: `docs/research/research-interface-order.md`. D4 answered as recommended (the owner, 2026-12-27). After V402; V403 is better first, not needed.
Implementation target: local `main`. One task at a time, top to bottom. `[ ]` open, `[x]` done, `[skipped]` left for Claude.

Every `[Cline]` task: add its function to the file it names, below the header comment and the earlier tasks' functions, and
change nothing else: not another file, not the `import`/`export` lines, not `canvas_v10.html` (the gate rebuilds it). ES5
only: `var`, `function`; no `let`, `const`, arrow functions, classes, template strings or spread. Use only the names listed.
Implement the whole function; never a placeholder or a `WO-` throw stub.

The tests are in `docs/work-orders/v404/v404.test.mjs`, outside `npm test` while the orders are open. They were proven
against a reference implementation, not kept: all pass with it, none without. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v404/v404.test.mjs
    npm test

Scores are from `../ROUTING.md`.

---

## [ ] C-00 [Claude] The map

- Make `src/js/engine/ui/places.js` with its header comment, `BIM_PLACES` and `BIM_PL_TWICE` as SPEC 3, its line in `src/index.html` after `clean-tools.js`; `npm run modules`, the build.
- Save the ids of the build before to `tests/fixtures/data/v404_before.json`, as V377 did.

---

## [ ] WO-01 [Claude] `bimPlOf(id, P)`

- **Implement:** SPEC part 4, WO-01, in full.
- **It must:** give the one zone a thing lives in.
- **Example:** `'act:m:exportset'` is of the kind `act`: what stands before the first colon.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/ui/places.js`, `docs/work-orders/v404/v404.test.mjs`
- **Budget:** 10
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v404/v404.test.mjs`.
- **Distinguishing case:** `'toString:x'` is in `'all'`, not a function. Asserted.
- **Evidence:** the assertions in the `WO-01` cases.
- **Done when:** `python3 tools/gate.py check v404 WO-01` passes; then ship it.
- **Score:** 0+0+0+0+0+0 = 0.

---

## [ ] WO-02 [Claude] `bimPlAudit(shown, P, twice)`

- **Implement:** SPEC part 4, WO-02, in full.
- **It must:** find what stands away from its home, and what stands in two places without leave.
- **Example:** 3D model in the card, the toolbar, the Menu and the left: three times away, once in `again` with its four zones.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** `bimPlOf`, the task before it.
- **Files:** `src/js/engine/ui/places.js`, `docs/work-orders/v404/v404.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v404/v404.test.mjs`.
- **Distinguishing case:** a second door in `twice` is in neither list; the same id twice in one zone is one place. Asserted.
- **Evidence:** the assertions in the `WO-02` cases.
- **Done when:** `python3 tools/gate.py check v404 WO-02` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [ ] WO-03 [Claude] `bimPlLost(before, shown, all)`

- **Implement:** SPEC part 4, WO-03, in full.
- **It must:** name everything the build before had that nothing reaches now.
- **Example:** before `a:1 a:2 a:3 a:2 a:4`, shown `a:1`, all `a:4`: `['a:2', 'a:3']`.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/ui/places.js`, `docs/work-orders/v404/v404.test.mjs`
- **Budget:** 14
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v404/v404.test.mjs`.
- **Distinguishing case:** an id met twice is named once. Asserted.
- **Evidence:** the assertions in the `WO-03` cases.
- **Done when:** `python3 tools/gate.py check v404 WO-03` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [ ] C-04 [Claude] The rule as a test

- `tests/unit/places.test.mjs`: over the real lists nothing is away, again or lost; the Menu has 15 entries at most; no name stands for two things and no thing has two names.

---

## [ ] C-05 [Claude] The top bar, the Menu and Settings

- Redo beside Undo, both as icons with tooltips; Share; the button that shuts and opens the right panel. The Menu's fifteen. Settings at the rail's foot, one list for all of it.

---

## [ ] C-06 [Claude] The view cluster and the line

- One cluster under the cube: 2D or 3D, fit, in, out, Display (storeys apart, side lengths, shadows). The line: units and what to do next on the left; level, snap, ortho, grid on the right.

---

## [ ] C-07 [Claude] The names, and Find says where

- One name for each thing (SPEC 3), the old name kept as a word Find knows. Each row in Find ends with its place: *Toolbar, Mass*, *Settings*, *All tools, Modify*.

---

## [ ] C-08 [Claude] The check, once, before the phase closes

- `tests/e2e/bim_phase404_places_check.mjs`: what each zone draws is read from the page and put through `bimPlAudit`; ten things that moved are found and used from their new place, on a desktop, a tablet and a phone.
- V377's and V389's checks changed where they name a moved button, and said here. Tests to `tests/unit/`. The guide, PIPELINE, Notion.
