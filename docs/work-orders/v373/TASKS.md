# V373 work orders: the first press works

Spec: `SPEC.md` in this folder (part 4 has every function in full). Research: `docs/research/research-first-press.md`.
The owner, 2026-12-25: "Build V373" (D1 to D5 as recommended). Claude built it all, the `[Cline]` tasks too. Implementation target: local `main`. One task at a time, top to bottom. `[ ]` open,
`[x]` done (its tests pass), `[skipped]` left for Claude. Claude's C-00 comes first: it makes the files the `[Cline]` tasks write into.

Every `[Cline]` task: add its function to the file it names, below the header comment and the earlier tasks' functions, and
change nothing else: not another file, not the `import`/`export` lines, not `canvas_v10.html` (the gate rebuilds it). ES5
only: `var`, `function`; no `let`, `const`, arrow functions, classes, template strings or spread. Use only the names listed.
Implement the whole function; never a placeholder or a `WO-` throw stub.

The tests are in `docs/work-orders/v373/v373.test.mjs`, now in `tests/unit/first-press.test.mjs`. They were proven against a reference implementation, not kept: all 14
pass with it, none without. After each task (with its own file and number):

    node --test --test-name-pattern="WO-01" docs/work-orders/v373/v373.test.mjs
    node --check src/js/engine/hub/press-wait.js
    npm test

Scores are from `../ROUTING.md`.

---

## [x] C-00 [Claude] The files for WO-01 to WO-05

- Make `hub/press-wait.js`, `site/site-zone.js` and `sheets/plan-sheet.js` with their header comments only, their lines in `src/index.html` (SPEC 2), then `npm run modules` and the build.

---

## [x] WO-01 [Cline] `bimPwNext(s)`

- **Implement:** SPEC 4 WO-01 in full.
- **It must:** say what a waiting press does next.
- **Example:** page ready, project has a building, nothing open yet: `wait`.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/hub/press-wait.js`, `docs/work-orders/v373/v373.test.mjs`
- **Budget:** 15
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v373/v373.test.mjs`.
- **Distinguishing case:** a building in the project never answers `new`; a tool off for its own reason stops at once. Asserted.
- **Evidence:** the assertions in the `WO-01` cases.
- **Done when:** `python3 tools/gate.py check v373 WO-01` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-02 [Cline] `bimSzRead(js)`

- **Implement:** SPEC 4 WO-02 in full.
- **It must:** read a time zone from the service's answer.
- **Example:** -18000 and America/New_York: `{tz: -5, zone: 'America/New_York'}`.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/site/site-zone.js`, `docs/work-orders/v373/v373.test.mjs`
- **Budget:** 8
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v373/v373.test.mjs`.
- **Distinguishing case:** an offset of 0 is an answer, `'3600'` is not. Asserted.
- **Evidence:** the assertions in the `WO-02` cases.
- **Done when:** `python3 tools/gate.py check v373 WO-02` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-03 [Cline] `bimSzKeep(sun, got, std)`

- **Implement:** SPEC 4 WO-03 in full.
- **It must:** keep what the owner typed and replace what the app found.
- **Example:** a site moved with no answer: the last place's zone goes.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/site/site-zone.js`, `docs/work-orders/v373/v373.test.mjs`
- **Budget:** 18
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v373/v373.test.mjs`.
- **Distinguishing case:** a typed 0 stays, an automatic 0 is replaced. Asserted.
- **Evidence:** the assertions in the `WO-03` cases.
- **Done when:** `python3 tools/gate.py check v373 WO-03` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-04 [Cline] `bimPlSheet(w, d)`

- **Implement:** SPEC 4 WO-04 in full.
- **It must:** choose the scale and which way up the A3 is.
- **Example:** 20 x 20 m: 1:100, on its side.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/sheets/plan-sheet.js`, `docs/work-orders/v373/v373.test.mjs`
- **Budget:** 18
- **Test:** the cases named `WO-04 ...` in `docs/work-orders/v373/v373.test.mjs`.
- **Distinguishing case:** 80 x 150 m stands upright at 1:500. Asserted.
- **Evidence:** the assertions in the `WO-04` cases.
- **Done when:** `python3 tools/gate.py check v373 WO-04` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-05 [Cline] `bimPlMeasure(o)`

- **Implement:** SPEC 4 WO-05 in full.
- **It must:** write the scale a PDF reader measures by.
- **Example:** 1:100 in metres: a point is 0.0352777778 m.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/sheets/plan-sheet.js`, `docs/work-orders/v373/v373.test.mjs`
- **Budget:** 15
- **Test:** the cases named `WO-05 ...` in `docs/work-orders/v373/v373.test.mjs`.
- **Distinguishing case:** feet use 304.8, and no scale writes nothing. Asserted.
- **Evidence:** the assertions in the `WO-05` cases.
- **Done when:** `python3 tools/gate.py check v373 WO-05` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] C-10 [Claude] A press that waits

- SPEC C-10.

---

## [x] C-11 [Claude] The panel a tool opens

- SPEC C-11.

---

## [x] C-12 [Claude] The plan, printed

- SPEC C-12.

---

## [x] C-13 [Claude] The site, set up

- SPEC C-13.

---

## [x] C-14 [Claude] The browser check

- `tests/e2e/bim_phase373_first_press_check.mjs`: the seven points of SPEC 5, from an empty project, with the services answered from recorded files and then failing; each part a run of its own, side by side. It sets no fact by hand: V370's check set the UTC offset first and so missed that nothing else does.

---

## [x] C-15 [Claude] Close the phase

- The cases into `tests/unit/`, the guide, the log, QUEUE, PIPELINE, Notion. Run the checks that run only on main before the merge, and V342's (Markup), V366's and V368's (the building), V370's (the lot) after.
