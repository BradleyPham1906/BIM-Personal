# V371 work orders: a mass by its numbers

Spec: `SPEC.md` in this folder (part 4 has every function in full). Research: `docs/research/research-site-mass.md`.
The owner, 2026-12-25: "Go." (D6 to D8 as recommended). Claude built it all, the `[Cline]` tasks too. Implementation target: local `main`. One task at a time,
top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude. Claude's C-00 comes first: it makes the
file the `[Cline]` tasks write into.

Every `[Cline]` task: add its function to the file it names, below the header comment and the earlier tasks' functions, and
change nothing else: not another file, not the `import`/`export` lines, not `canvas_v10.html` (the gate rebuilds it). ES5
only: `var`, `function`; no `let`, `const`, arrow functions, classes, template strings or spread. Use only the names listed.
Implement the whole function; never a placeholder or a `WO-` throw stub.

The tests are in `docs/work-orders/v371/v371.test.mjs`, now in `tests/unit/mass-numbers.test.mjs`. They were proven
against a reference implementation, not kept: all 8 pass with it, none without. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v371/v371.test.mjs
    node --check src/js/engine/site-tools/mass-numbers.js
    npm test

Scores are from `../ROUTING.md`.

---

## [x] C-00 [Claude] The file for WO-01 to WO-03

- Make `src/js/engine/site-tools/mass-numbers.js` with its header comment only, its line in `src/index.html` (SPEC 2), then `npm run modules` and the build.

---

## [x] WO-01 [Cline] `bimMnStacks(storeys)`

- **Implement:** SPEC 4 WO-01 in full.
- **It must:** make one mass of each run of equal storeys.
- **Example:** five storeys of 1800 m2: one stack, 15.5 m, 9000 m2.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/site-tools/mass-numbers.js`, `docs/work-orders/v371/v371.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v371/v371.test.mjs`.
- **Distinguishing case:** a plan a centimetre off is another stack, a millimetre is not. Asserted.
- **Evidence:** the assertions in the `WO-01` cases.
- **Done when:** `python3 tools/gate.py check v371 WO-01` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-02 [Cline] `bimMnStretch(mesh, h)`

- **Implement:** SPEC 4 WO-02 in full.
- **It must:** make a straight mass taller or lower without moving its plan or base.
- **Example:** a tower from 4.5 m made 18.6 m high: its top is at 23.1.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/site-tools/mass-numbers.js`, `docs/work-orders/v371/v371.test.mjs`
- **Budget:** 25
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v371/v371.test.mjs`.
- **Distinguishing case:** a shape with a vertex between base and top is refused, not bent. Asserted.
- **Evidence:** the assertions in the `WO-02` cases.
- **Done when:** `python3 tools/gate.py check v371 WO-02` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-03 [Cline] `bimMnRoom(o)`

- **Implement:** SPEC 4 WO-03 in full.
- **It must:** say how many storeys fit and which limit stops it.
- **Example:** 1620 GFA a storey, 9000 allowed: 5, by the ratio.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/site-tools/mass-numbers.js`, `docs/work-orders/v371/v371.test.mjs`
- **Budget:** 25
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v371/v371.test.mjs`.
- **Distinguishing case:** no limit answers null, not 0 storeys. Asserted.
- **Evidence:** the assertions in the `WO-03` cases.
- **Done when:** `python3 tools/gate.py check v371 WO-03` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] C-10 [Claude] Storeys of a mass

- SPEC C-10.

---

## [x] C-11 [Claude] The row and the new mass

- SPEC C-11.

---

## [x] C-12 [Claude] Generate massing

- SPEC C-12.

---

## [x] C-13 [Claude] The browser check

- `tests/e2e/bim_phase371_mass_check.mjs`: draw, plus and minus, fill by each limit, generate, a building updated, a tapering mass refused, Undo, a phone, 40 storeys timed.

---

## [x] C-14 [Claude] Close the phase

- The cases into `tests/unit/`, the guide, the log, QUEUE, PIPELINE, Notion. Run the checks that run only on main before the merge.
