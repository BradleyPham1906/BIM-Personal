# V366 spec: analyze the design, mass or building

Research: `docs/research/research-analyze-present.md` (decisions D1 to D3 in its part 6, all as recommended). Implementation target: local
`main`. Written by Claude, 2026-12-24.

## 1. What it does for the user

- Sun hours, solar, shadows, wind and Ladybug's studies give a building the numbers its mass had. Today a building's solar
  yield is up to eight times too high.
- One button, **Analyze design**, runs sun hours and solar together and shows the result in one place.
- A result says when the design has changed since, everywhere it is shown, boards included.
- Make building closes the top with a flat roof. Colour by usage colours the building by level.
- The same on phone, tablet and desktop, and in a file opened from disk.

## 2. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/analysis/design-bodies.js` | new, right before `analysis/simulation.js` in `src/index.html` | WO-01 to WO-06, pure | Claude makes the file (C-00); Cline |
| `src/js/engine/bim/bim-model.js` | changed | each level's outlines kept; a part knows its level | Claude (C-10) |
| `src/js/engine/analysis/simulation.js`, `src/js/engine/site/shadows.js`, `src/js/engine/analysis/wind-panel.js` | changed | the bodies in place of the parts | Claude (C-11, C-12, C-14) |
| `src/js/engine/sheets/live-sources.js`, `src/js/engine/analysis/analyze-tab.js` | changed | the kept result; Analyze design | Claude (C-12) |
| `src/js/engine/ladybug/studies.js` | changed | Ladybug on the same cells | Claude (C-13) |
| `src/js/engine/site-tools/mass-building-run.js`, `src/js/engine/map/colour-lens.js` | changed | the roof; the colour | Claude (C-15, C-16) |
| `docs/work-orders/v366/v366.test.mjs` | new | the tests of WO-01 to WO-06 | Claude (done) |
| `tests/e2e/bim_phase366_analyze_check.mjs` | new | the one browser check | Claude (C-17) |

## 3. Data

- **An outline**: `[[x, z], ...]` in the app's metres, 3 corners or more, not closed.
- **A level**, on `A3D.bimModel.levels` (V364), gains `rings`: its outlines. A project saved before has none: it is measured
  again the first time an analysis asks.
- **A body**: `{ring, y0, y1}`: a closed upright block.
- **The kept result**: `A3D.site.design = {solar: {roofKwh, roofArea, facadeKwh, facadeArea, size, stamp, at}, sun: {date, min,
  max, sixPlus, stamp, at}}`. `stamp` is the model it was made from (`bimSimStamp`).

## 4. Functions

ES5. Pure: a function never changes what it is given. WO-02 and WO-05 call WO-01; no other uses another's name.

- **WO-01** `bimDbSame(a, b, tol)`: whether two outlines are one, whatever corner each starts from and whichever way round.
  - Same number of corners, 3 or more, and for some start and direction every corner is within tol in x and in z.
  - Not arrays, or under 3 corners: false. The same corners in another order (a bow tie): false.
- **WO-02** `bimDbBodies(levels)`: the bodies of `[{elev, h, rings}]`.
  - Leave out a level that is not an object, whose elev is not a finite number, or with no outline of 3 corners. Sort by elev.
  - A level runs up to the next level **kept**; the last one to elev + h. A level of no height is left out.
  - An outline that is the same (WO-01, 0.005) as one of the level just below makes that body taller. Otherwise a new body,
    `{ring, y0, y1}`. An outline that goes and comes back is two bodies. One body takes one outline a level.
  - In the order first met. Not an array: `[]`.
- **WO-03** `bimDbCut(mesh, size, max)`: a mesh cut into triangles with no edge over size.
  - `mesh`: `{v: [[x, y, z]], f: [[i, ...]]}`. Each face as a fan from its first corner; then halve the longest edge of any
    triangle with an edge over size, joining the middle to the opposite corner. Each triangle keeps its face's direction.
  - More than max triangles: start again with twice the size, until it fits. Stop counting as soon as max is passed.
  - Returns `{v, f, from, size}`: from is each triangle's face index in `mesh.f`, size the one used. Bad input: null.
- **WO-04** `bimDbOpen(cells, bodies, own)`: which cells the weather reaches: a list of true and false.
  - `cells`: `[{c: [x, y, z], n: [x, y, z]}]`, centre and outward direction. Looking down (n's y under -0.99): false.
  - Move c 0.05 m along n. Inside any body but `bodies[own]` (above y0, below y1, inside the ring): false. Else true.
- **WO-05** `bimDbRoofs(levels)`: where Make building puts a roof. `levels`: `bimMbStack`'s, `[{y, h, parts: [{ring, h}]}]`.
  - Each part whose outline is not (WO-01, 0.005) one of the next level's: `{level, part, h}`, its indices and its own height.
- **WO-06** `bimDbWindFit(dx, H, across)`: whether a wind grid of dx metres can see a building H high and across wide.
  - `n`: the smaller of H and across over dx, rounded **down** to 1 decimal. Returns `{ok, n, say}`.
  - n under 2: ok false, `'The building is too slim for the wind grid: 0.6
  cells across, 2 at least. The study would miss it, so it is not run'` (there is no finer grid to choose: one that sees a 124 m
  tower takes about 700 MB).
  - n under 4: ok true, `'A coarse grid: 3.1 cells across the building'`. Else ok true, `''`.
  - Any number not above 0: `{ok: false, n: 0, say: 'There is nothing to put in the wind'}`.

### Claude's wiring

- **C-10** `bimBldMeasure` keeps each level's outlines as `rings` (mm to metres, y turned over). A drawn part gets
  `bim.level`, its storey's GlobalId.
- **C-11** `bimDesignSolids()`: what the analyses study: every shown solid that is not a part of the building and not a mass made
  into it, then the building's bodies (`padMesh`) as `bld:0`, `bld:1` and so on. Roofs drawn in BIM (IfcRoof) stay as they are.
  `bimSolarTargets`, `bimSolarOccluders`, `bimShadowCasters` and `bimWindBlocks` read it. A part selected means the whole building. No
  outlines: the parts, and the result says so.
- **C-12** Solar cuts each target with WO-03 (3 m, 20,000 at most) and drops the cells WO-04 closes. The totals go to
  `A3D.site.design`; `bimLiveSolar` and `bimLiveSun` read it and say when it is out of date. The old `o.solar` of a building part
  or a made mass is never added. **Analyze design** in Analyze and in Properties, Building; ANALYZEDESIGN in the catalogue.
- **C-13** Ladybug: time 1000 and 3000 cells first. Over a minute here: a coarser cell for it, and say which. Draw the cells.
- **C-14** Wind: a body's own outline, not its convex one; WO-06 before it runs. ok false: refused with the words.
- **C-15** Make building adds WO-05's roofs in the same change: `modelSlabs.addFloor`, concrete, 200 mm, offset the part's height
  in mm (e04). They are not floor area. The words shown count them: "2 roofs".
- **C-16** `bimLensValue` for `usage`: a building part takes its level's usage (`bimBldUseOf`).

## 5. Order of the work

C-00, WO-01 to WO-06 in any order after WO-01. C-10, C-11, C-12 fix the wrong numbers and come first. Then C-13 to C-18.

**Done when:** the podium and tower give a facade of 2614 m², a roof of 1200 m² within 1 %, and the same solar year as masses and
as a building; a wall moved in BIM marks the board's number out of date; 40 storeys take under 1 s; a mass with no building
still works; one Undo takes the building and its roofs back.

## 6. Not in this phase

Windows, balconies and pitched roofs in the bodies. Daylight inside. A finer wind grid. Energy use. Compliance: these studies
show, they do not certify.
