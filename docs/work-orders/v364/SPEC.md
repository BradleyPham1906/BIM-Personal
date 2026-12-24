# V364 spec: connect the data

Research: `docs/research/research-mass-to-building.md` (decisions D1 to D3 in its part 6: **waiting for the owner**; written
here as recommended). Implementation target: local `main`. Written by Claude, 2026-12-24.

## 1. What it does for the user

- Give the building a usage in Properties, and any level its own. Its floors then count in GBA, GFA, NSA, units, FAR,
  coverage, the pro forma and the trips, as a mass's do. Today they count nowhere.
- Change a wall in BIM and apply: those numbers change by themselves.
- The Properties show, by level, the gross area and the area measured inside the walls.
- Select a wall in the model, open BIM: it is selected there. Select in BIM, come back: it is selected in the model. In
  split view it follows at once.
- The same on phone, tablet and desktop. In a file opened from disk the areas work; selection needs BIM, which is web only.

## 2. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/bim/building-areas.js` | new, right after `bim/bim-model.js` in `src/index.html` | WO-01 to WO-04, pure | Claude makes the file (C-00); Cline |
| `src/js/engine/hub/hub-select.js` | new, right before `hub/hub-live.js` | WO-05 to WO-07, pure | Claude makes the file (C-00); Cline |
| `src/js/engine/bim/bim-model.js` | changed | areas read after each draw; the usage kept through a change | Claude (C-10) |
| `src/js/engine/bim/usages-live-areas.js` | changed | the building in `bimUsageSummary` | Claude (C-11) |
| `src/js/engine/properties/usages.js` | changed | the building's usage and its levels | Claude (C-12) |
| `src/js/engine/site-analysis/zoning-envelope.js`, `src/js/engine/history/branches-merge.js` | changed | coverage; a branch's own building | Claude (C-13) |
| `src/js/engine/hub/hub-live.js`, `src/js/engine/bim/bimcraft-app.js` | changed | the selection link | Claude (C-14, C-15) |
| `docs/work-orders/v364/v364.test.mjs` | new | the tests of WO-01 to WO-07 | Claude (done) |
| `tests/e2e/bim_phase364_connect_check.mjs` | new | the one browser check | Claude (C-16) |

## 3. Data

- **A level's areas**, metres and square metres: `{guid, name, elev, h, gross, net, rooms}`. `guid` is the storey's
  GlobalId; `gross` is to the outside of the outer walls, `net` inside the walls, `rooms` how many.
- **The building's usage**: `{all: 'use-res', lv: {'<level guid>': 'use-ret'}}`. `all` is `''` for none. A level absent from
  `lv` follows `all`; a level whose value is `''` has none.
- Both are kept on the project's building: `A3D.bimModel = {ifc, name, rev, use, levels}`. So Undo, the browser store, the
  project file and versions carry them with no list of their own. A project saved before V364 has neither.
- **A usage group**: `{usage, floors: [{guid, name, elev, gba}], GBA, net, levels, height, footprint}`.

## 4. Functions

ES5. Every function is pure: it never changes what it is given and uses no name from another file. "A number" means
`typeof v === 'number'` and finite. "Own" means `Object.prototype.hasOwnProperty.call(...)`.

- **WO-01** `bimBldLevelAreas(levels, loops)`: the levels' areas from BimCraft's numbers.
  - `levels`: `[{guid, name, elevation, height}]` in mm. `loops`: one for each level, at the same index:
    `{outlines: [{area}], rooms: [{area}]}` in mm², or null. levels not an array: `[]`.
  - Leave out a level that is not an object or whose guid is not a non-empty string.
  - `gross`: the sum of the outlines' areas that are numbers above 0, over 1e6, rounded to 4 decimals. `net`: the same of
    the rooms. `rooms`: how many rooms were summed. No list: 0.
  - `elev` and `h`: elevation and height over 1000; 0 when not a number. `name`: `''` when not a string.
  - Sorted by elev, lowest first; equal ones keep their order. Each level keeps its **own** loops: read them before sorting.
- **WO-02** `bimBldUseOf(use, guid)`: a level's usage id. When `use.lv` is an object with its own key guid holding a string,
  that string, even `''`. Else `use.all` when a string. Else `''`. use null: `''`.
- **WO-03** `bimBldUseSet(use, guid, id)`: a new usage record.
  - guid `''`: the whole building: `{all: id, lv: {}}`; id not a string gives `all: ''`.
  - A guid: a copy of use with that level set to id. id not a string (null): the level's own value is removed, so it
    follows `all` again. id `''` is kept: it means none. use null: starts from `{all: '', lv: {}}`.
- **WO-04** `bimBldUseGroups(levels, use)`: the measured levels grouped by usage.
  - Skip a level whose gross is not above 0 or whose usage (WO-02) is `''`. levels not an array: `[]`.
  - One group a usage, in the order first met. `GBA` sums gross; `net` sums net; `levels` counts; `height` sums h;
    `footprint` is the gross of the group's first level (the lowest, as WO-01 sorts).
- **WO-05** `bimSelGuids(objs, ids)`: the building elements among the selected ids: each object with `bim.building === true`
  and a non-empty string `bim.guid`, its guid once, in the order of ids. Either argument not an array: `[]`.
- **WO-06** `bimSelIds(objs, guids)`: the ids of every object with `bim.building === true` whose `bim.guid` is among guids, in
  the order of objs. An element can be several objects. Either argument not an array: `[]`.
- **WO-07** `bimSelSame(a, b)`: whether two lists hold the same set of strings, whatever the order or repeats. Not an array
  counts as empty. It stops the two selections from answering each other for ever.

### Claude's wiring

- **C-10** `bimBldNext` keeps `prev.use` and `prev.levels`. After `bimBldDraw` has drawn, `bimBldMeasure()` makes an
  `IfcEditor` on the loaded model, reads `modelOps.snapshotModel(ed).levels` and `modelOps.loopsOf(ed, level.id)`, and puts
  `bimBldLevelAreas(...)` on `A3D.bimModel.levels`, only if the revision is still the one it read. It runs before
  `building.changed` is announced. A failure is warned and toasted, and leaves `levels` empty, never old numbers. A saved
  project with a building and no `levels` is measured the first time its usage is shown or set.
- **C-11** `bimUsageSummary(null)` adds one measured record a usage group, in the shape `bimUsageMeasure` returns
  (`kind: 'building'`, `floors` by the app's level, `values` through `bimUsageValues`), so units are counted once over the
  usage, as for one mass. GFA and NSA are the usage's ratios (D1). A call with ids, for a selection, is unchanged.
- **C-12** Properties, with a building element selected and in the project's own page: a Building group with Usage for the
  whole building and a row a level (name, usage or "As the building", gross, inside the walls). A level at 0 with walls
  drawn says "Could not be measured". One undo a change.
- **C-13** Zoning's coverage takes the lowest building level's gross when that level is at or above the lot. Branch compare
  measures a branch with that branch's own `bimModel`, not the open one.
- **C-14** Prove the selection interface first, in the browser: `frame.contentWindow.ccAddons.loader.makeApi(...)` with the
  smallest base that works, then `model.select`, `model.selection`, `model.read`. If it cannot be made from outside, stop,
  record why, close V364 without C-15 and tell the owner. BimCraft's files are not edited.
- **C-15** The link: `selection.changed` sends the model's building elements to BIM while it is loaded; a click or key in
  the frame reads BIM's selection back. Each side skips a set it already has (`bimSelSame`). A redraw of the building keeps
  the selection by GlobalId. An element drawn in BIM and not yet applied has no solid in the model: nothing is selected.

## 5. Order of the work

C-00, then WO-01 to WO-07 in any order. C-10 to C-13 need WO-01 to WO-04: after them the owner can give a building a usage
and see FAR and the pro forma follow. C-14 and C-15 need WO-05 to WO-07. Then C-16 and C-17. Areas do not wait for selection.

**Done when:** a building of known size shows its GBA, GFA and NSA right in Properties, zoning and the pro forma; a wall
moved in BIM changes them; undo restores both the building and its usage; a project saved and opened again shows the same
numbers without loading BimCraft; a selection made on either side shows on the other.

## 6. Not in this phase

Making a building from a mass (V365). Two usages on one level. Room by room usages. Open courtyards (counted as inside; note
part 3). Hiding, isolating or changing levels in step. Selection in the other sister apps. A number strip or new navigation.
