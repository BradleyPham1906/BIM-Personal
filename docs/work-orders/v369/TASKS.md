# V369 work orders: design options

Spec: `SPEC.md` in this folder (part 4 has every function in full). Research: `docs/research/research-path-options.md`.
The owner's decisions (D5 to D8) are open; no task starts before them. Implementation target: local `main`. One task at a time,
top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude. Claude's C-00 comes first: it makes the
file the `[Cline]` tasks write into.

Every `[Cline]` task: add its function to the file it names, below the header comment and the earlier tasks' functions, and
change nothing else: not another file, not the `import`/`export` lines, not `canvas_v10.html` (the gate rebuilds it). ES5
only: `var`, `function`; no `let`, `const`, arrow functions, classes, template strings or spread. Use only the names listed.
Implement the whole function; never a placeholder or a `WO-` throw stub.

The tests are in `docs/work-orders/v369/v369.test.mjs`, outside `npm test` while the orders are open. They were proven
against a reference implementation, not kept: all 7 pass with it, none without. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v369/v369.test.mjs
    node --check src/js/engine/history/options.js
    npm test

Scores are from `../ROUTING.md`.

---

## [ ] C-00 [Claude] The file for WO-01 to WO-03

- Make `src/js/engine/history/options.js` with its header comment only, its line in `src/index.html` (SPEC 2), then `npm run modules` and the build.

---

## [ ] WO-01 [Cline] `bimOpCarry(own, live, isSite)`

- **Implement:** SPEC 4 WO-01 in full.
- **It must:** give the option its own design on the site that is on screen now.
- **Example:** a limit of 2 set in A: B opens with 2, its own walls and its own results.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/history/options.js`, `docs/work-orders/v369/v369.test.mjs`
- **Budget:** 40
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v369/v369.test.mjs`.
- **Distinguishing case:** an option never analyzed must not take the other one's results. Asserted.
- **Evidence:** the assertions in the `WO-01` cases.
- **Done when:** `python3 tools/gate.py check v369 WO-01` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [ ] WO-02 [Cline] `bimOpNext(names)`

- **Implement:** SPEC 4 WO-02 in full.
- **It must:** give the next option its name.
- **Example:** `main` and Option C: Option B.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/history/options.js`, `docs/work-orders/v369/v369.test.mjs`
- **Budget:** 15
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v369/v369.test.mjs`.
- **Distinguishing case:** `option b` is Option B: the next is C. Asserted.
- **Evidence:** the assertions in the `WO-02` cases.
- **Done when:** `python3 tools/gate.py check v369 WO-02` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [ ] WO-03 [Cline] `bimOpRows(list)`

- **Implement:** SPEC 4 WO-03 in full.
- **It must:** lay the options' numbers out in rows, one value an option.
- **Example:** B's 6300 m2 over its 6000 is marked, A's 4020 is not.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/history/options.js`, `docs/work-orders/v369/v369.test.mjs`
- **Budget:** 40
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v369/v369.test.mjs`.
- **Distinguishing case:** an option with no numbers is null in the row, not left out: the columns must stay in line. Asserted.
- **Evidence:** the assertions in the `WO-03` cases.
- **Done when:** `python3 tools/gate.py check v369 WO-03` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [ ] C-10 [Claude] One site

- SPEC C-10.

---

## [ ] C-11 [Claude] New and open

- SPEC C-11.

---

## [ ] C-12 [Claude] Another option's numbers and picture

- SPEC C-12. Prove the swap first.

---

## [ ] C-13 [Claude] Compare options

- SPEC C-13.

---

## [ ] C-14 [Claude] The browser check

- `tests/e2e/bim_phase369_options_check.mjs`: New option, back and again; one site; Compare; the report follows; Undo; an old project; a phone; 4 options of 40 storeys timed.

---

## [ ] C-15 [Claude] Close the phase

- The cases into `tests/unit/`, the guide, the log, QUEUE, PIPELINE, Notion. Run the checks that run only on main before the merge.
