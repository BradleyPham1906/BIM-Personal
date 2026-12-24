# V366 work orders: analyze the design, mass or building

Spec: `SPEC.md` in this folder (part 4 has every function in full). Research: `docs/research/research-analyze-present.md`.
The owner's decisions, 2026-12-24: all as recommended; Claude builds every task. Implementation target: local `main`. One task at a time,
top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude. Claude's C-00 comes first: it makes the
file the `[Cline]` tasks write into. 

Every `[Cline]` task: add its function to the file it names, below the header comment and the earlier tasks' functions, and
change nothing else: not another file, not the `import`/`export` lines, not `canvas_v10.html` (the gate rebuilds it). ES5
only: `var`, `function`; no `let`, `const`, arrow functions, classes, template strings or spread. Use only the names listed.
Implement the whole function; never a placeholder or a `WO-` throw stub.

The tests are in `docs/work-orders/v366/v366.test.mjs`, outside `npm test` while the orders are open. They were proven
against a reference implementation, not kept: all 11 pass with it, none without. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v366/v366.test.mjs
    node --check src/js/engine/analysis/design-bodies.js
    npm test

Scores are from `../ROUTING.md`.

---

## [x] C-00 [Claude] The file for WO-01 to WO-06

- Make `src/js/engine/analysis/design-bodies.js` with its header comment only, its line in `src/index.html` (SPEC 2), then `npm run modules` and the build.

---

## [x] WO-01 [Cline] `bimDbSame(a, b, tol)`

- **Implement:** SPEC 4 WO-01 in full.
- **It must:** say whether two outlines are one, from any first corner and either way round.
- **Example:** a square and the same square from its third corner, turned round: true.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/analysis/design-bodies.js`, `docs/work-orders/v366/v366.test.mjs`
- **Budget:** 25
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v366/v366.test.mjs`.
- **Distinguishing case:** comparing the corners as a set takes a bow tie for the square. Asserted.
- **Evidence:** the assertions in the `WO-01` cases.
- **Done when:** `python3 tools/gate.py check v366 WO-01` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-02 [Cline] `bimDbBodies(levels)`

- **Implement:** SPEC 4 WO-02 in full.
- **It must:** join levels with the same outline into one closed body each.
- **Example:** the podium and tower's 9 levels give 2 bodies, 0 to 4.5 and 4.5 to 29.3.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** `bimDbSame` (WO-01).
- **Files:** `src/js/engine/analysis/design-bodies.js`, `docs/work-orders/v366/v366.test.mjs`
- **Budget:** 40
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v366/v366.test.mjs`.
- **Distinguishing case:** a reference level with no walls, 1 m up, must not cut the body to 1 m. Asserted.
- **Evidence:** the assertions in the `WO-02` cases.
- **Done when:** `python3 tools/gate.py check v366 WO-02` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-03 [Cline] `bimDbCut(mesh, size, max)`

- **Implement:** SPEC 4 WO-03 in full.
- **It must:** cut a mesh into triangles with no edge over size, the area kept and each one's face known.
- **Example:** a 40 x 30 x 4.5 block cut at 3 m keeps 3030 m².
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/analysis/design-bodies.js`, `docs/work-orders/v366/v366.test.mjs`
- **Budget:** 45
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v366/v366.test.mjs`.
- **Distinguishing case:** cutting only four-cornered faces leaves the podium's roof in two triangles. The longest edge is asserted.
- **Evidence:** the assertions in the `WO-03` cases.
- **Done when:** `python3 tools/gate.py check v366 WO-03` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-04 [Cline] `bimDbOpen(cells, bodies, own)`

- **Implement:** SPEC 4 WO-04 in full.
- **It must:** say which cells the weather reaches.
- **Example:** the podium's roof under the tower: false; beside it: true.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/analysis/design-bodies.js`, `docs/work-orders/v366/v366.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-04 ...` in `docs/work-orders/v366/v366.test.mjs`.
- **Distinguishing case:** testing the cell's own body too closes the top of every sloped mass. Asserted.
- **Evidence:** the assertions in the `WO-04` cases.
- **Done when:** `python3 tools/gate.py check v366 WO-04` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-05 [Cline] `bimDbRoofs(levels)`

- **Implement:** SPEC 4 WO-05 in full.
- **It must:** list the parts with no equal outline on the level above, with their height.
- **Example:** the podium and tower: level 0 at 4.5 and level 8 at 3.1.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** `bimDbSame` (WO-01).
- **Files:** `src/js/engine/analysis/design-bodies.js`, `docs/work-orders/v366/v366.test.mjs`
- **Budget:** 20
- **Test:** the cases named `WO-05 ...` in `docs/work-orders/v366/v366.test.mjs`.
- **Distinguishing case:** one tower of two stopping lower gets its own roof at its own height, 2.8. Asserted.
- **Evidence:** the assertions in the `WO-05` cases.
- **Done when:** `python3 tools/gate.py check v366 WO-05` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-06 [Cline] `bimDbWindFit(dx, H, across)`

- **Implement:** SPEC 4 WO-06 in full.
- **It must:** refuse a wind grid that cannot see the building, and warn of a coarse one.
- **Example:** 39.4 m cells and a tower 24 m across: 0.6 cells, refused.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/analysis/design-bodies.js`, `docs/work-orders/v366/v366.test.mjs`
- **Budget:** 20
- **Test:** the cases named `WO-06 ...` in `docs/work-orders/v366/v366.test.mjs`.
- **Distinguishing case:** looking at the height alone lets the 124 m tower through with 3.1 cells. Asserted.
- **Evidence:** the assertions in the `WO-06` cases.
- **Done when:** `python3 tools/gate.py check v366 WO-06` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] C-10 [Claude] The outlines kept

- SPEC C-10. A unit test on BimCraft's core: the podium and tower's rings, and a project saved without them.

---

## [x] C-11 [Claude] One list of what is studied

- SPEC C-11. Unit test: masses and building give the same facade, roof and shadow area; hidden layers stay out.

---

## [x] C-12 [Claude] Solar on cells, the kept result, Analyze design

- SPEC C-12. Unit test: 2614 m², 1200 m² within 1 %, the board's number once and out of date after a change.

---

## [x] C-13 [Claude] Ladybug on the same cells

- SPEC C-13. Time it first and write the times in the note, part 7.

---

## [x] C-14 [Claude] Wind on the bodies

- SPEC C-14. Unit test: an L is not filled in; the 40-storey tower is refused with its reason.

---

## [x] C-15 [Claude] The roof

- SPEC C-15. Unit test on BimCraft's core: every level's area unchanged, the slab's top at 29.3 m.

---

## [x] C-16 [Claude] Colour by usage

- SPEC C-16. Unit test: a part on a Retail level is Retail.

---

## [x] C-17 [Claude] The browser check

- `tests/e2e/bim_phase366_analyze_check.mjs`: the podium and tower analyzed as masses, made a building, analyzed again; a wall moved; the board's number; colours; one Undo; a phone's width; 40 storeys timed.

---

## [x] C-18 [Claude] Close the phase

- The cases into `tests/unit/`, the guide (`docs/src/site.md`, `bim.md`), the log, QUEUE, PIPELINE, Notion.
