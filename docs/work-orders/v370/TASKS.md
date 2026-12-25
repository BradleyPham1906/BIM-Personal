# V370 work orders: a site from an address

Spec: `SPEC.md` in this folder (part 4 has every function in full). Research: `docs/research/research-site-mass.md`.
The owner, 2026-12-25: "Go." (D1 to D5 and D8 as recommended). Claude built it all, the `[Cline]` tasks too. Implementation target: local `main`. One task at a time,
top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude. Claude's C-00 comes first: it makes the
file the `[Cline]` tasks write into.

Every `[Cline]` task: add its function to the file it names, below the header comment and the earlier tasks' functions, and
change nothing else: not another file, not the `import`/`export` lines, not `canvas_v10.html` (the gate rebuilds it). ES5
only: `var`, `function`; no `let`, `const`, arrow functions, classes, template strings or spread. Use only the names listed.
Implement the whole function; never a placeholder or a `WO-` throw stub.

The tests are in `docs/work-orders/v370/v370.test.mjs`, now in `tests/unit/site-lots.test.mjs`. They were proven
against a reference implementation, not kept: all 10 pass with it, none without. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v370/v370.test.mjs
    node --check src/js/engine/map/site-lots.js
    npm test

Scores are from `../ROUTING.md`.

---

## [x] C-00 [Claude] The file for WO-01 to WO-04

- Make `src/js/engine/map/site-lots.js` with its header comment only, its line in `src/index.html` (SPEC 2), then `npm run modules` and the build.

---

## [x] WO-01 [Cline] `bimSlFor(table, lat, lon)`

- **Implement:** SPEC 4 WO-01 in full.
- **It must:** give the services that cover a place, the most local first.
- **Example:** Philadelphia: the city before the country.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/map/site-lots.js`, `docs/work-orders/v370/v370.test.mjs`
- **Budget:** 15
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v370/v370.test.mjs`.
- **Distinguishing case:** a place on the box's edge counts. Asserted.
- **Evidence:** the assertions in the `WO-01` cases.
- **Done when:** `python3 tools/gate.py check v370 WO-01` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-02 [Cline] `bimSlPick(lots, p, reach)`

- **Implement:** SPEC 4 WO-02 in full.
- **It must:** find the lot an address is in, or the nearest one from the street.
- **Example:** 10 m away with a reach of 30: that lot, at 10.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/map/site-lots.js`, `docs/work-orders/v370/v370.test.mjs`
- **Budget:** 45
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v370/v370.test.mjs`.
- **Distinguishing case:** a point in a lot's hole is not in the lot. Asserted.
- **Evidence:** the assertions in the `WO-02` cases.
- **Done when:** `python3 tools/gate.py check v370 WO-02` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-03 [Cline] `bimSlKeep(props, service)`

- **Implement:** SPEC 4 WO-03 in full.
- **It must:** keep the lot's number, address and area and nothing else.
- **Example:** `{parcelid, address, gross_area, owner1}`: no owner.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/map/site-lots.js`, `docs/work-orders/v370/v370.test.mjs`
- **Budget:** 15
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v370/v370.test.mjs`.
- **Distinguishing case:** a number of 0 is kept, an empty address is not. Asserted.
- **Evidence:** the assertions in the `WO-03` cases.
- **Done when:** `python3 tools/gate.py check v370 WO-03` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-04 [Cline] `bimSlLimits(props, service, res)`

- **Implement:** SPEC 4 WO-04 in full.
- **It must:** read the limits a service publishes and list those it does not.
- **Example:** ResidFAR 10 and CommFAR 15: 10 for homes, 15 for offices.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/map/site-lots.js`, `docs/work-orders/v370/v370.test.mjs`
- **Budget:** 35
- **Test:** the cases named `WO-04 ...` in `docs/work-orders/v370/v370.test.mjs`.
- **Distinguishing case:** a residential ratio of 0 falls to the commercial one. Asserted.
- **Evidence:** the assertions in the `WO-04` cases.
- **Done when:** `python3 tools/gate.py check v370 WO-04` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] C-10 [Claude] The faults, first and on their own

- SPEC C-10: counted twice, deleted unasked, not counted, 10 drawn as 3.5 m, and V329's check. Its own commit.

---

## [x] C-11 [Claude] The lots around an address

- SPEC C-11.

---

## [x] C-12 [Claude] No owners' names

- SPEC C-12.

---

## [x] C-13 [Claude] The Site card

- SPEC C-13.

---

## [x] C-14 [Claude] The browser check

- `tests/e2e/bim_phase370_site_check.mjs`, from recorded replies: Philadelphia, New York, the Netherlands, no service, a failing server, no internet, Undo, the saved file searched for owners, a phone.

---

## [x] C-15 [Claude] Close the phase

- The cases into `tests/unit/`, the guide, THIRD_PARTY_NOTICES (the data credits), the log, QUEUE, PIPELINE, Notion. Run the checks that run only on main before the merge.
