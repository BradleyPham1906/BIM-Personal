# V368 spec: the path always in view

Research: `docs/research/research-path-options.md` (decisions D1 to D4 and D8 in its part 6, all as recommended, 2026-12-24). Implementation target: local
`main`. Written by Claude, 2026-12-24.

## 1. What it does for the user

- One bar, always in view: Site, Mass, Building, Analyze, Present, each done, next, out of date or not started.
- The design's numbers beside it (GFA, FAR, homes, height, coverage, storeys), a number over its zoning limit marked.
- Pressing a step says what is next and has the one button that does it.
- A mass changed after Make building: one press brings the building up to date. Going back to the mass counts nothing twice.
- Boards and the report survive restoring a version or opening another branch.
- The same on phone, tablet and desktop, and in a file opened from disk.

## 2. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/drawing/plan-mode-sketch.js` | changed | C-10: the boards kept | Claude |
| `src/js/engine/ui/path-steps.js` | new, right before `ui/studio-bar.js` in `src/index.html` | WO-01 to WO-04, pure | Claude makes the file (C-00); Cline |
| `src/js/engine/site-tools/mass-building-run.js` | changed | the record of what a building was made from; made again; back to the mass | Claude (C-11, C-12) |
| `src/js/engine/ui/path-bar.js`, `src/css/shell/path-bar.css` | new | the bar, the card, the phone's chip | Claude (C-13, C-14) |
| `docs/work-orders/v368/v368.test.mjs` | new | the tests of WO-01 to WO-04 | Claude (done) |
| `tests/e2e/bim_phase368_path_check.mjs` | new | the one browser check | Claude (C-15) |

## 3. Data

- **The facts of the path**: `{place, lot, masses, building, changed, study, sheets, missing}`: `place` and `lot` are true when the
  location and a property line are set; `masses` is how many masses count; `building` that there is one; `changed` that a mass changed
  since; `study` is `'none'`, `'old'` or `'ok'`; `sheets` how many the report has; `missing` how many of them still miss something.
- **A step**: `{id, name, state, say, act, next}`. `state`: `'todo'`, `'done'`, `'old'` or `'part'`. `act` is a word the bar knows, or `''`.
- **What a building was made from**: `A3D.bimModel.made = {ids, sig, text, fresh}`: the masses' ids, their signature (WO-03), the hash of
  the building's text right after it was made, and `fresh`: there was no building before. A project saved before V368 has none.

## 4. Functions

ES5. Pure: a function never changes what it is given. No one uses another's name.

### WO-01 `bimPaSteps(f)` -> five steps

`design` below means `f.masses > 0` or `f.building`. The steps, in this order, `[id, name]`: `site` Site, `mass` Mass, `building` Building,
`analyze` Analyze, `present` Present. The first row that holds gives `state`, `say`, `act`:

| Step | When | state | say | act |
|---|---|---|---|---|
| site | not `place` | todo | `Set the location` | location |
| | not `lot` | todo | `Draw the property line` | property |
| | else | done | `The location and the property line are set` | (empty) |
| mass | no design | todo | `Draw a mass` | mass |
| | else | done | `Drawn` | mass |
| building, analyze, present | no design | todo | `Draw a mass first` | (empty) |
| building | not `building` | todo | `Make building` | makebuilding |
| | `changed` | old | `A mass has changed: update the building` | makebuilding |
| | else | done | `Made` | building |
| analyze | `study` is ok | done | `Up to date` | analyzedesign |
| | `study` is old | old | `The design has changed: analyze it again` | analyzedesign |
| | else | todo | `Analyze design` | analyzedesign |
| present | no `sheets` | todo | `Present design` | presentdesign |
| | `missing` is 1 | part | `1 sheet still misses something` | presentdesign |
| | `missing` over 1 | part | `N sheets still miss something` | presentdesign |
| | else | done | `1 sheet`, or `N sheets` | presentdesign |

`next` is true on the first step whose state is not `done`, false on every other. All done: none is next.

### WO-02 `bimPaChips(d, W, width)` -> the numbers that fit

- `d` has `gfa, gfaMax, far, farMax, units, height, heightMax, cover, coverMax, storeys`; null or no `d`: `[]`.
- The numbers in this order, `[k, label, limit]`: `gfa` GFA `gfaMax`; `far` FAR `farMax`; `units` Homes, none; `height` Height
  `heightMax`; `cover` Coverage `coverMax`; `storeys` Storeys, none. One that is not a finite number above 0 is left out.
- Each is `{k, label, v, max, over}`: `max` the limit when it is above 0, else null; `over` when `v > max * (1 + 1e-6)`.
- `width(chip)` gives a chip's width in px. Take the chips over their limit first, then the rest, each in the order above, while the
  sum is at most `W`. At the first that does not fit, stop: none after it is taken. Return those taken, in the order above.

### WO-03 `bimPaSig(masses)` -> a string

- `masses`: `[{id, usage, ftf, v: [[x, y, z], ...]}]`, in metres. None: `''`.
- The same for the same masses in any order. Another id, usage, floor height or corner gives another string. Lengths are rounded to the
  millimetre, and minus zero is zero. Nothing else a mass holds is in it. Use `JSON.stringify`, so no mark in a name can mix two up.

### WO-04 `bimPaRemake(o)` -> `'none'`, `'same'`, `'replace'` or `'ask'`

- `o`: `{made: {sig, text, fresh}, sig, text}`: the record, the masses' signature now, the hash of the building's text now.
- No `o`, no `made`, no `made.sig`, no `made.text` or an empty `o.sig`: `'none'`. The same `sig`: `'same'`.
- Then `'replace'` when `made.fresh` and the text is the one that was made; else `'ask'`.

## 5. Claude's tasks, and what done means

- **C-10 The boards kept.** `bimRestoreState` sets `A3D.pres` only when the state has it. Undo still takes a new report away. Unit test:
  a version restored, a branch opened and a merge each keep the boards. It can ship on its own, ahead of the rest.
- **C-11 Made again.** Make building writes `made`. When a mass in it has changed, Properties, the bar and MAKEBUILDING offer **Update the
  building**: `'replace'` writes the building anew from the masses and swaps it in one undo step, usages kept by level name; `'ask'` says
  what would be lost and offers Replace or Keep the building. Never walls on walls.
- **C-12 Back to the mass.** Use the mass again takes the building out in the same undo step when it is `fresh` and untouched. When it is
  not, it asks: take the building out, or keep it and clear its usage. The masses made with it come back together.
- **C-13 The bar.** `path-bar.js`: the facts from `bimDvFacts`, `bimSunNow`, `bimZnProperty`, `bimDesignRec`, `bimPrdNeeds` and WO-04;
  worked out once for each model revision, never in a drawing loop. At the right of the project tabs' row, after the tabs. The card: the
  step, what it says, one button, and Go to it where there is a place to go. Keys: Tab, Enter, Esc. In every view, a sister app's too.
- **C-14 Narrow.** Under 760 px, or when the row has less room than the five steps need, one chip: the next step and how many are done.
  It opens a sheet with the steps and every number.
- **C-15 The browser check**; **C-16 close the phase** as in `TASKS.md`.

**Done when**, on the podium and tower: an empty project says Set the location; five presses from the bar's own buttons go from a mass to
the slide show; the bar reads 4,020 m2, FAR 1.34, 30 homes, 29.3 m marked over 25; the tower two floors higher and one press: 44 walls and
5200 m2; back to the masses: 4400, not 8800; a restored version keeps the six boards; the bar takes no height from the drawing; on 390 px the
chip opens the steps; a wall dragged stays as smooth as before with 40 storeys (the facts under 10 ms a revision).

## 6. Not in this phase

Options (V369). Changing the ribbon or the workspaces. A path the user can edit. A sheet of targets.
