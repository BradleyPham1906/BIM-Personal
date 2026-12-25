# V369 spec: design options

Research: `docs/research/research-path-options.md` (decisions D5 to D8 in its part 6, all as recommended, 2026-12-24). Needs V368 (its C-10 above all).
Implementation target: local `main`. Written by Claude, 2026-12-24.

## 1. What it does for the user

- **New option** in one press, from the bar: a copy of the design on screen, or an empty site.
- Opening another option is one press. The work on screen is kept by itself; nothing is refused.
- All options stand on one site. A property line, a limit or a neighbour changed in one is changed in all.
- **Compare options**: each option's picture and numbers side by side, over a limit marked. It is a board figure too, so it can go in
  the report.
- The boards follow the option on screen, so each option can be presented.
- The same on phone, tablet and desktop, and in a file opened from disk.

## 2. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/history/options.js` | new, right after `history/branches-merge.js` in `src/index.html` | WO-01 to WO-03, pure | Claude makes the file (C-00); Cline |
| `src/js/engine/history/options-run.js` | new | new, open, rename, delete; another option read and pictured | Claude (C-10 to C-12) |
| `src/js/engine/history/branches-merge.js` | changed | opening a branch goes through WO-01 | Claude (C-10) |
| `src/js/engine/ui/path-bar.js`, `src/css/shell/path-bar.css` | changed | the option's name and menu, at the start of the bar | Claude (C-11) |
| `src/js/engine/sheets/design-boards.js`, `src/js/engine/sheets/board-figures.js` | changed | the figure `mdl.options` | Claude (C-13) |
| `docs/work-orders/v369/v369.test.mjs` | new | the tests of WO-01 to WO-03 | Claude (done) |
| `tests/e2e/bim_phase369_options_check.mjs` | new | the one browser check | Claude (C-14) |

## 3. Data

- **An option is a branch** of the project's history (V151). `main` is shown as Option A. A project with one branch has one option and
  sees no change but the button.
- **A state** is what a version describes: `{objs, site, levels, layers, views, sheets, titleBlock, bimModel, ...}`.
- **Shared by all options**: `site` but its `design` (the analysis' results), the site's own objects (property lines, site context,
  terrain), `titleBlock`, `views`, `sheets`, and what a version never holds (the boards, the pro forma, the sister apps' documents).
- **An option's numbers**: `{gfa, gfaMax, far, farMax, units, storeys, height, heightMax, cover, coverMax, solar, solarOld}`.

## 4. Functions

ES5. Pure: a function never changes what it is given. No one uses another's name.

### WO-01 `bimOpCarry(own, live, isSite)` -> a state

- `own`: the option's kept state. `live`: the state on screen. `isSite(o)`: whether an object is the site's.
- A new object with every key of `own`, then:
  - `titleBlock`, `views`, `sheets`: from `live`, each where `live` has it.
  - `objs`: `own`'s that are not the site's, in their order, then `live`'s that are, in theirs.
  - `site`: every key of `live.site` but `design`; then `design` from `own.site` when it has one. No results of its own: no `design`.
  - `layers`: `live`'s, in order, then `own`'s whose id is not among them.
- A missing `objs`, `layers` or `site` counts as empty.

### WO-02 `bimOpNext(names)` -> a name

- `Option B`, or the first of `Option B` to `Option Z`, then `Option 27`, `Option 28` and on, that is not among `names`, whatever the
  case of the letters. `Option A` is never given: it is `main`'s.

### WO-03 `bimOpRows(list)` -> the rows of the comparison

- `list`: `[{name, f}]`, `f` an option's numbers or null.
- The rows in this order, `[k, label, unit, limit]`: `gfa` Gross floor area, `m²`, `gfaMax`; `far` Floor area ratio, none, `farMax`; `units`
  Homes, none, none; `storeys` Storeys, none, none; `height` Height, `m`, `heightMax`; `cover` Site coverage, `%`, `coverMax`; `solar` Sun on
  roofs, `MWh a year`, none.
- Each is `{k, label, unit, max, vals, differ}`. `vals` has one `{v, over, old}` an option: `v` the number, or null when it is not a finite
  one above 0; `over` when `v` is over that option's limit by more than one part in a million; `old` only for `solar`, `f.solarOld`.
  `max`: the first limit above 0 among the options, else null. `differ`: some `v` is not the first one's.
- A row where every `v` is null is left out.

## 5. Claude's tasks, and what done means

- **C-10 One site.** Opening a branch goes through WO-01. Merge, restore and the repository's sync do not: they give back what was kept.
- **C-11 New and open.** The option's name at the start of the bar, with a menu: the options, New option (a copy, or an empty site),
  Compare, Rename, Delete (asked). What is on screen is kept first, as a version named `Kept on opening Option B`. What was drawn in an open
  BIM page is applied first; if it cannot be, the option does not open and it says why. Commands: NEWOPTION, OPTIONS.
- **C-12 Another option's numbers and picture**, without opening it: the model swapped and put back, as `bimHistMetricsOf` does for GBA,
  through WO-01. **Prove first** that the drawing, the selection, the undo steps and every kept result are the same after as before. If a
  picture cannot be drawn so, take it when the option is left. Kept by the version's id and the site's hash.
- **C-13 Compare options.** A panel, and the figure `mdl.options`: a card an option (picture, name, WO-03's rows), the one on screen
  marked, Open on each. No option is called the best: the numbers are shown, the choice is the user's.
- **C-14 The browser check**; **C-15 close the phase** as in `TASKS.md`.

**Done when**, on the podium and tower: New option, a slab in place of the tower, back to A and to B again, with nothing lost or refused; a
limit set in A is read in B; both options' pictures and numbers are in Compare, A's equal to what V367's DA-02 says; the report's
sheets follow the option on screen; Undo works after opening one; a project saved before opens as Option A; 4 options of 40 storeys
compare in under 5 s; 390 px shows the cards one under another.

## 6. Not in this phase

Options drawn over each other. Options of a part of a building. Merging two BIM buildings. A score or a ranking (V355 compares generated
plans). Costs of each option: the pro forma is the project's.
