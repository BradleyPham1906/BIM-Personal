# V368 work orders: the path always in view

Spec: `SPEC.md` in this folder (part 4 has every function in full). Research: `docs/research/research-path-options.md`.
The owner's decisions (D1 to D4, D8) are open; no task starts before them. Implementation target: local `main`. One task at a time,
top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude. Claude's C-00 comes first: it makes the
file the `[Cline]` tasks write into.

Every `[Cline]` task: add its function to the file it names, below the header comment and the earlier tasks' functions, and
change nothing else: not another file, not the `import`/`export` lines, not `canvas_v10.html` (the gate rebuilds it). ES5
only: `var`, `function`; no `let`, `const`, arrow functions, classes, template strings or spread. Use only the names listed.
Implement the whole function; never a placeholder or a `WO-` throw stub.

The tests are in `docs/work-orders/v368/v368.test.mjs`, outside `npm test` while the orders are open. They were proven
against a reference implementation, not kept: all 11 pass with it, none without. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v368/v368.test.mjs
    node --check src/js/engine/ui/path-steps.js
    npm test

Scores are from `../ROUTING.md`.

---

## [x] C-00 [Claude] The file for WO-01 to WO-04

- Make `src/js/engine/ui/path-steps.js` with its header comment only, its line in `src/index.html` (SPEC 2), then `npm run modules` and the build.

---

## [x] WO-01 [Cline] `bimPaSteps(f)`

- **Implement:** SPEC 4 WO-01 in full.
- **It must:** give the five steps, their state, words and action, and mark the next one.
- **Example:** a building whose mass has changed: Building is `old`, says to update it, and is next.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/ui/path-steps.js`, `docs/work-orders/v368/v368.test.mjs`
- **Budget:** 45
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v368/v368.test.mjs`.
- **Distinguishing case:** a building with no mass left to count is still a design: Mass is done. Asserted.
- **Evidence:** the assertions in the `WO-01` cases.
- **Done when:** `python3 tools/gate.py check v368 WO-01` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-02 [Cline] `bimPaChips(d, W, width)`

- **Implement:** SPEC 4 WO-02 in full.
- **It must:** give the numbers that fit a width, one over its limit never dropped before one within.
- **Example:** 170 px: GFA and Height, since Height is over its limit.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/ui/path-steps.js`, `docs/work-orders/v368/v368.test.mjs`
- **Budget:** 40
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v368/v368.test.mjs`.
- **Distinguishing case:** at 169 px GFA does not fit, and FAR after it must not take its place. Asserted.
- **Evidence:** the assertions in the `WO-02` cases.
- **Done when:** `python3 tools/gate.py check v368 WO-02` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-03 [Cline] `bimPaSig(masses)`

- **Implement:** SPEC 4 WO-03 in full.
- **It must:** give one string for the same masses and another for any change that matters.
- **Example:** the same two masses in the other order: the same string.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/ui/path-steps.js`, `docs/work-orders/v368/v368.test.mjs`
- **Budget:** 20
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v368/v368.test.mjs`.
- **Distinguishing case:** a mark inside a name must not make two different masses one. Asserted.
- **Evidence:** the assertions in the `WO-03` cases.
- **Done when:** `python3 tools/gate.py check v368 WO-03` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-04 [Cline] `bimPaRemake(o)`

- **Implement:** SPEC 4 WO-04 in full.
- **It must:** say whether a building can be made again from its masses.
- **Example:** the tower higher, the building untouched: `replace`.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/ui/path-steps.js`, `docs/work-orders/v368/v368.test.mjs`
- **Budget:** 20
- **Test:** the cases named `WO-04 ...` in `docs/work-orders/v368/v368.test.mjs`.
- **Distinguishing case:** drawn on in BIM but no mass changed is `same`, not `ask`. Asserted.
- **Evidence:** the assertions in the `WO-04` cases.
- **Done when:** `python3 tools/gate.py check v368 WO-04` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] C-10 [Claude] The boards kept

- SPEC C-10. The fault of `experiments/v368-path-options/e05-lost.mjs`; it can ship first, on its own.

---

## [x] C-11 [Claude] Made again

- SPEC C-11. Unit test with BimCraft's own core: the tower two floors higher gives 44 walls, not 80.

---

## [x] C-12 [Claude] Back to the mass

- SPEC C-12. Unit test: 4400 m2, not 8800.

---

## [x] C-13 [Claude] The bar

- SPEC C-13.

---

## [x] C-14 [Claude] Narrow

- SPEC C-14.

---

## [x] C-15 [Claude] The browser check

- `tests/e2e/bim_phase368_path_check.mjs`: from an empty project to the slide show by the bar's buttons; the numbers; a mass changed; back to the mass; a version restored; a sister app's view; a phone; 40 storeys timed.

---

## [x] C-16 [Claude] Close the phase

- The cases into `tests/unit/`, the guide, the log, QUEUE, PIPELINE, Notion. Run the checks that run only on main (`.github/workflows/upstream-checks.yml`) before the merge.
