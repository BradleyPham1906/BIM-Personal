# V365 work orders: mass to building

Spec: `SPEC.md` in this folder (part 4 has every function in full). Research: `docs/research/research-mass-to-building.md`.
The owner's decisions: all as recommended (2026-12-24). The owner, 2026-12-24: "You build them
all", so Claude built every task, the `[Cline]` ones included. Closed the same day; the cases and the wiring's joined `npm test` in
`tests/unit/mass-building.test.mjs`, and one script is the browser check of both phases: `tests/e2e/bim_phase364_connect_check.mjs`. Implementation target: local `main`. One task at a
time, top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude. Claude's C-00 comes first: it makes
the file the `[Cline]` tasks write into.

Every `[Cline]` task: add its function to the file it names, below the header comment and the earlier tasks' functions, and
change nothing else: not another file, not the `import`/`export` lines, not `canvas_v10.html` (the gate rebuilds it). ES5
only: `var`, `function`; no `let`, `const`, arrow functions, classes, template strings or spread. Use only the names listed.
Implement the whole function; never a placeholder or a `WO-` throw stub.

The tests are in `docs/work-orders/v365/v365.test.mjs`, outside `npm test` while the orders are open. They were proven
against a reference implementation, not kept: all 11 pass with it, none without. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v365/v365.test.mjs
    node --check src/js/engine/site-tools/mass-building.js
    npm test

Nothing calls these functions until Claude's C-10 and C-11. Scores are from `../ROUTING.md`.

---

## [x] C-00 [Claude] The file for WO-01 to WO-06

- Done 2026-12-24 with V364's: WO-01 to WO-06 are pure and need nothing of V364; C-10 on does. Made `src/js/engine/site-tools/mass-building.js` with its header comment only, its line in `src/index.html` (SPEC 2), then
  `npm run modules` and the build. Claude's: `src/index.html` is a protected path.

---

## [x] WO-01 [Cline] `bimMbRing(ring)`

- **Implement:** SPEC 4 WO-01 in full.
- **It must:** turn the app's `[x, z]` metres into BimCraft's `[x, y]` whole mm (y is minus z), take out repeated and in-line points,
  and return the ring counter-clockwise, or null under 3 points or 1 m².
- **Example:** `[[0, 0], [10, 0], [10, -5], [0, -5]]` gives four points with 50e6 mm² and a corner at `[10000, 5000]`.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/site-tools/mass-building.js`, `docs/work-orders/v365/v365.test.mjs`
- **Budget:** 35
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v365/v365.test.mjs`.
- **Distinguishing case:** keeping the ring's direction after turning z over puts the walls outside the mass. Both directions are asserted.
- **Evidence:** the assertions in the `WO-01` cases.
- **Done when:** `python3 tools/gate.py check v365 WO-01` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-02 [Cline] `bimMbInset(P, d)`

- **Implement:** SPEC 4 WO-02 in full.
- **It must:** move a counter-clockwise ring in by d mm, and return null where the walls do not fit.
- **Example:** the L of 576 m² moved in 200 mm has 552.16 m².
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/site-tools/mass-building.js`, `docs/work-orders/v365/v365.test.mjs`
- **Budget:** 35
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v365/v365.test.mjs`.
- **Distinguishing case:** shrinking about the centre moves an L's inner corner the wrong way; not checking the edges returns a turned-over
  ring for a strip 150 mm wide. Both asserted.
- **Evidence:** the assertions in the `WO-02` cases.
- **Done when:** `python3 tools/gate.py check v365 WO-02` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-03 [Cline] `bimMbSeed(P)`

- **Implement:** SPEC 4 WO-03 in full.
- **It must:** return a point well inside the ring, by the widest span half way between neighbouring y values.
- **Example:** a 10000 by 5000 rectangle gives `[5000, 2500]`.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/site-tools/mass-building.js`, `docs/work-orders/v365/v365.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v365/v365.test.mjs`.
- **Distinguishing case:** the corners' average is outside a U. Asserted.
- **Evidence:** the assertions in the `WO-03` cases.
- **Done when:** `python3 tools/gate.py check v365 WO-03` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-04 [Cline] `bimMbStack(masses)`

- **Implement:** SPEC 4 WO-04 in full.
- **It must:** put the masses' floors on common levels, lowest first, or return the first refusal in SPEC's order.
- **Example:** a podium 4.5 m high under two 3 m floors gives levels at 0, 4.5 and 7.5 with heights 4.5, 3 and 3.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/site-tools/mass-building.js`, `docs/work-orders/v365/v365.test.mjs`
- **Budget:** 45
- **Test:** the cases named `WO-04 ...` in `docs/work-orders/v365/v365.test.mjs`.
- **Distinguishing case:** comparing each floor with the one before it, not with the level's y, lets floors drift apart 50 mm at a time; letting
  the last usage win hides a mixed level. The mixed level is asserted.
- **Evidence:** the assertions in the `WO-04` cases.
- **Done when:** `python3 tools/gate.py check v365 WO-04` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-05 [Cline] `bimMbFit(have, want)`

- **Implement:** SPEC 4 WO-05 in full.
- **It must:** match the wanted levels (m) with the building's (mm) within 50 mm, name the ones to add, and refuse one under 2 m away.
- **Example:** with Level 1 at 0 and Level 3 at 3620, floors at 0, 3.6 and 7.2 use both and add `Level 2` at 7200.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/site-tools/mass-building.js`, `docs/work-orders/v365/v365.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-05 ...` in `docs/work-orders/v365/v365.test.mjs`.
- **Distinguishing case:** naming new levels by position gives a second `Level 3`. Asserted.
- **Evidence:** the assertions in the `WO-05` cases.
- **Done when:** `python3 tools/gate.py check v365 WO-05` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-06 [Cline] `bimMbSaid(r)`

- **Implement:** SPEC 4 WO-06 in full.
- **It must:** return the sentence for what was made, or a plain reason and what to do for each refusal.
- **Example:** `{floors: 5, walls: 30, area: 2880.2, over: 0}` gives `'Building made: 5 floors, 30 walls, 2880 m²'`.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/site-tools/mass-building.js`, `docs/work-orders/v365/v365.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-06 ...` in `docs/work-orders/v365/v365.test.mjs`.
- **Distinguishing case:** `1 floors`, or a refusal shown as its key. Both asserted.
- **Evidence:** the assertions in the `WO-06` cases.
- **Done when:** `python3 tools/gate.py check v365 WO-06` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] C-10 [Claude] A mass's floors

SPEC 4, C-10. Unit test: the floors' areas add up to `bimUsageMeasure`'s GBA for a box, a drum and a generated storey.

---

## [x] C-11 [Claude] The building written

SPEC 4, C-11. First run e05 on the built functions.

---

## [x] C-12 [Claude] The mass set aside, not counted twice

SPEC 4, C-12. Unit test: the project's GBA is the same before, after, and after Undo.

---

## [x] C-13 [Claude] The button and the command

SPEC 4, C-13.

---

## [x] C-14 [Claude] The browser check

`tests/e2e/bim_phase365_mass_check.mjs`, once, before the phase closes (CLAUDE.md Rule #1): SPEC 5's "Done when", on a desktop
and a phone width, with the time 5 and 40 floors take in the page.

---

## [x] C-15 [Claude] Close

The tests to `tests/unit/`, the guide's page, QUEUE, PIPELINE, the log, Notion.
