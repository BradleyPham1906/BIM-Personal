# V374 work orders: work by role

Spec: `SPEC.md` in this folder (part 4 has every function in full). Research: `docs/research/research-work-by-role.md`.
The owner, 2026-12-25: "Go as recommended", D1 to D8, so Claude builds it all.
`[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude. The parts A to E are done in order, each its own pull request.

Every `[Cline]` task: add its function to the file it names, below the header comment and the earlier tasks' functions, and change nothing else: not another file,
not the `import`/`export` lines, not `canvas_v10.html` (the gate rebuilds it). ES5 only: `var`, `function`; no `let`, `const`, arrow functions, classes, template
strings or spread. Use only the names listed. Implement the whole function; never a placeholder or a `WO-` throw stub.

The phase is closed: its tests are in `tests/unit/work-by-role.test.mjs`, and `docs/work-orders/v374/v374.test.mjs`, named below, is gone.

Scores are from `../ROUTING.md`.

---

## [x] C-10 [Claude] Part A: the phone (SPEC 6)

- **Files:** `src/css/shell/left-shell.css`, `src/css/shell/top-bar-start.css`, `src/js/engine/ui/tool-palette.js`, `tests/e2e/bim_phase374_work_by_role_check.mjs`
- **Done when:** SPEC 6, point 1. It needs none of the files below, and can ship the day it is approved.

---

## [x] C-00 [Claude] The files for WO-01 to WO-07

- Each file is made with its part: `commands/words.js` (part B) and `properties/units-text.js` (part C) and `ui/roles.js` (part D); part E's is `field/fr-site.js`, in place of `workflow/wf-site.js`.
- Make `commands/words.js`, `properties/units-text.js`, `ui/roles.js` and `workflow/wf-site.js` with their header comments only, their lines in `src/index.html` before the files that call them, then `npm run modules` and the build.

---

## [x] WO-01 [Claude, by D8] `bimWdFind(q, T)`

- **Implement:** SPEC 4 WO-01 in full.
- **It must:** lead an everyday word to its tools.
- **Example:** `Punch-List` gives the punch item, `drywall` does not give Wall.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/commands/words.js`, `docs/work-orders/v374/v374.test.mjs`
- **Budget:** 26
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v374/v374.test.mjs`.
- **Distinguishing case:** a phrase inside a longer word never counts; `ss` is not a plural. Asserted.
- **Evidence:** the assertions in the `WO-01` cases.
- **Done when:** `python3 tools/gate.py check v374 WO-01` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-02 [Claude, by D8] `bimUnRead(s, key)`

- **Implement:** SPEC 4 WO-02 in full.
- **It must:** read a length as a person types it.
- **Example:** `12'-6 1/2"` is 3.8227.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/properties/units-text.js`, `docs/work-orders/v374/v374.test.mjs`
- **Budget:** 34
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v374/v374.test.mjs`.
- **Distinguishing case:** `-2'-3"` is minus the whole; `6 1/2` in metres is null. Asserted.
- **Evidence:** the assertions in the `WO-02` cases.
- **Done when:** `python3 tools/gate.py check v374 WO-02` passes; then ship it.
- **Score:** 0+0+0+0+2+0 = 2.

---

## [x] WO-03 [Claude, by D8] `bimUnText(m, key, dp)`

- **Implement:** SPEC 4 WO-03 in full.
- **It must:** write a length in the project's unit.
- **Example:** 3.8227 in `ft-in` is `12'-6 1/2"`.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/properties/units-text.js`, `docs/work-orders/v374/v374.test.mjs`
- **Budget:** 22
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v374/v374.test.mjs`.
- **Distinguishing case:** 3.0479 m is `10'-0"`, never `9'-12"`. Asserted.
- **Evidence:** the assertions in the `WO-03` cases.
- **Done when:** `python3 tools/gate.py check v374 WO-03` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-04 [Claude, by D8] `bimUnStar(raw, key)`

- **Implement:** SPEC 4 WO-04 in full.
- **It must:** set the unit the sister apps read, and keep what else is there.
- **Example:** a starred temperature stays.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/properties/units-text.js`, `docs/work-orders/v374/v374.test.mjs`
- **Budget:** 12
- **Test:** the cases named `WO-04 ...` in `docs/work-orders/v374/v374.test.mjs`.
- **Distinguishing case:** a broken entry starts again; an unknown unit changes nothing. Asserted.
- **Evidence:** the assertions in the `WO-04` cases.
- **Done when:** `python3 tools/gate.py check v374 WO-04` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] WO-05 [Claude, by D8] `bimRoStart(R, id, has)`

- **Implement:** SPEC 4 WO-05 in full.
- **It must:** give a role's start without tools that are not there.
- **Example:** a missing first tool leaves room for the next.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/ui/roles.js`, `docs/work-orders/v374/v374.test.mjs`
- **Budget:** 12
- **Test:** the cases named `WO-05 ...` in `docs/work-orders/v374/v374.test.mjs`.
- **Distinguishing case:** six are counted after the missing ones are gone. Asserted.
- **Evidence:** the assertions in the `WO-05` cases.
- **Done when:** `python3 tools/gate.py check v374 WO-05` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [skipped] WO-06 [Claude, dropped] `bimSiClean(L)`

- **Implement:** SPEC 4 WO-06 in full.
- **It must:** make a stored list of site items safe.
- **Example:** an SVG or a script address is not a photo.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/workflow/wf-site.js`, `docs/work-orders/v374/v374.test.mjs`
- **Budget:** 36
- **Test:** the cases named `WO-06 ...` in `docs/work-orders/v374/v374.test.mjs`.
- **Distinguishing case:** `done: 'yes'` is not done. Asserted.
- **Evidence:** the assertions in the `WO-06` cases.
- **Done when:** `python3 tools/gate.py check v374 WO-06` passes; then ship it.
- **Score:** 0+0+0+0+2+0 = 2.

---

## [skipped] WO-07 [Claude, refitted as `frDaySum`] `bimSiDay(L, day)`

- **Implement:** SPEC 4 WO-07 in full.
- **It must:** add up one day on site.
- **Example:** an item closed on the 30th was open on the 28th.
- **User path:** internal only (Claude's wiring calls it).
- **May use:** nothing.
- **Files:** `src/js/engine/workflow/wf-site.js`, `docs/work-orders/v374/v374.test.mjs`
- **Budget:** 24
- **Test:** the cases named `WO-07 ...` in `docs/work-orders/v374/v374.test.mjs`.
- **Distinguishing case:** open on that day, not now. Asserted.
- **Evidence:** the assertions in the `WO-07` cases.
- **Done when:** `python3 tools/gate.py check v374 WO-07` passes; then ship it.
- **Score:** 0+0+0+0+1+0 = 1.

---

## [x] C-11 [Claude] Part B: words (after WO-01)

- Done 2026-12-25. BimCraft's list is written by `tools/bim_tools.mjs` into `hub/bim-tools.js`; `npm run check` fails when another edition is vendored and it was not read again.
- Left for part E: the words of site records (punch list, daily log, RFI) lead to Markup, where they are kept today, with a line that says so; E gives them their own page.
- Not as the spec's table: "Time against the fee" cannot act in this edition even with a building open, so gantt leads to Workflow alone.

## [x] C-12 [Claude] Part C: units (after WO-02 to WO-04)

- Done 2026-12-25. The app's side of it is `properties/units-project.js`. The tests of WO-02 to WO-04 are in `tests/unit/work-by-role.test.mjs`.
- Beyond the spec: a unit once picked in BimCraft's own bar was read before the shared one, so telling the apps also clears it.
- Still metric, and labelled so: volumes, a building usage's least areas, the dimension style and text heights, ground elevations, facade openings, the analysis boards (D5).

## [x] C-13 [Claude] Part D: roles (after WO-05, and after B and C)

- Done 2026-12-25. What the page does is `ui/roles-run.js`; the tests of WO-05 are in `tests/unit/work-by-role.test.mjs`.
- Not as the spec's table: a tool that refuses an empty project is not a start, so printing the plan, cut and fill, slopes, survey checks and LandXML out gave
  their places to the next. A role lands on a ribbon tab of ours, so choosing one opens no sister app by itself.
- The strip is in the row above the drawing, not over it: buttons where eight fit, else a list.

## [x] C-14 [Claude] Part E: on site

- Done 2026-12-25, on the Field report (V363). The owner: "Use the Field report, start part E". A second list would have split the items.
- WO-06 is dropped (`frClean` does it). WO-07 is `frDaySum(R, day)` in `field/fr-site.js`: what was opened and closed that day, and what was open and late at its end.
- Resolved counts as done, as Closed does. The day an item was done is when its status was last set, so one set Resolved on Monday and Closed on Wednesday counts as closed on Wednesday.
- A place on the plan needs no model: with none under the tap the pin goes on the current level.
- Beyond the spec: a photo was left out of a project file saved after a reload, unless the report had been opened first; the save now reads them. A tap on a button straight from a typed field did
  nothing, for the panel was drawn again in between; it waits for the click.
- Not as the spec: the calendar's tab lists the dated tasks and items, but the .ics file still holds events alone. 60 drawn photos of 2048 by 1536 make a project file of 61 MB.

## [x] C-15 [Claude] Close the phase

- The guide, the changelog, the engineering log, `PIPELINE.md`, the module map, `QUEUE.md`, Notion. The tests are in `tests/unit/work-by-role.test.mjs`.
