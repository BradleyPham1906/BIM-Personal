# V224 work orders: Track E, field work: positions without GPS and step-by-step instructions

Spec: `SPEC.md` in this folder (part 5 has every function in full). Implementation target: local `main`.
One task at a time, top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude.

Every `[Cline]` task: add one function (and any table its task names, just above it) to `src/js/engine/site/field-guide.js`, below the
file's header comment, and change nothing else: not another file, not the `import`/`export` lines, not
`canvas_v10.html`. ES5 only: `var`, `function`; no `let`, `const`, arrow functions, classes or template strings.
Use only the names listed; never a name from another file. Implement the whole function; never a placeholder.

The tests are in `tests/unit/field-guide.test.mjs`, outside `npm test` while the orders are open, so main stays green. After each task:

    node --test --test-name-pattern="WO-01" tests/unit/field-guide.test.mjs
    node --check src/js/engine/site/field-guide.js
    npm test

Nothing calls these functions until Claude's first task after them. Scores are from `../ROUTING.md`.

---

## [x] WO-01 [Cline] `bimFeBearing(a, b)`

- **It must:** SPEC 5 WO-01: the azimuth from a to b in degrees clockwise from north (plan x east, y north), 0 to 360.
- **May use:** nothing.
- **Files:** `src/js/engine/site/field-guide.js`, `tests/unit/field-guide.test.mjs`
- **Budget:** 15
- **Test:** the cases named `WO-01 ...` in `tests/unit/field-guide.test.mjs`. **Score:** 0.
- Done 2026-12-10: built by Claude, the gate not used (the owner, 2026-12-10: "Try to handle cline tasks too"); its cases pass.

---

## [x] WO-02 [Cline] `bimFeIntersect(p1, az1, p2, az2)`

- **It must:** SPEC 5 WO-02: the meeting point of the rays from p1 along az1 and p2 along az2 (directions (sin az, cos az)); null when parallel (|cross| < 1e-9) or when it lies behind either point.
- **May use:** nothing.
- **Files:** `src/js/engine/site/field-guide.js`, `tests/unit/field-guide.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-02 ...` in `tests/unit/field-guide.test.mjs`. **Score:** 0+0+0+0+1+0 = 1.
- Done 2026-12-10: built by Claude; its cases pass.

---

## [x] WO-03 [Cline] `bimFeResect(target, obs)`

- **It must:** SPEC 5 WO-03: obs [{from, az}]: each pair's meeting point (WO-02); null when none; else {p: their mean, spread: the largest distance of one from the mean, pairs: how many}.
- **May use:** bimFeIntersect (WO-02).
- **Files:** `src/js/engine/site/field-guide.js`, `tests/unit/field-guide.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-03 ...` in `tests/unit/field-guide.test.mjs`. **Score:** 0.
- Done 2026-12-10: built by Claude; its cases pass.

---

## [x] WO-04 [Cline] `bimFeNext(steps, done)`

- **It must:** SPEC 5 WO-04: steps [{id, after: [ids]}] in order: the first not done whose prerequisites are all done as next (null when none); blocked lists the not-done steps passed over before it.
- **May use:** nothing.
- **Files:** `src/js/engine/site/field-guide.js`, `tests/unit/field-guide.test.mjs`
- **Budget:** 24
- **Test:** the cases named `WO-04 ...` in `tests/unit/field-guide.test.mjs`. **Score:** 0.
- Done 2026-12-10: built by Claude; its cases pass, and a case added: when no step can start, every step passed over is listed (`blocked`), not an empty list.

---

## [x] WO-05 [Claude] Field mode

Claude's: the compass and camera bearings on the phone, known points from the model, the task list with photos; a field test plan for photo localisation with the owner. The test to tests/unit/; npm run modules; the browser check.
- Done 2026-12-10: `site/field-panel.js`, Site, Field (FIELD): known points are the model's points; a bearing from the phone's compass (`webkitCompassHeading`, or an absolute `alpha`) or typed, magnetic plus the declination typed; where you stand from every pair (`bimFeResect`, the reverse bearings from the points), shown with its spread and marked on the plan as a point; steps with what each waits on, ticked only when those are done, each with a photo kept 640 px JPEG; saved with the project and the snapshot, one undo each. Tests `tests/unit/field-guide.test.mjs` (moved) and `field-panel.test.mjs`; browser check `tests/e2e/bim_phase224_field_check.mjs` 24/24. Photo localisation waits for the field test with the owner's phone, as SPEC 1 says.

---

## [x] WO-06 [Claude] The records

PIPELINE row 224, Notion.
- Done 2026-12-10: PIPELINE row 224, the STATUS block, QUEUE, Notion.
