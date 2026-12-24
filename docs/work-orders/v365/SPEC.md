# V365 spec: mass to building

Research: `docs/research/research-mass-to-building.md` (decisions D4 to D6 in its part 6: **waiting for the owner**; written
here as recommended). After V364. Implementation target: local `main`. Written by Claude, 2026-12-24.

## 1. What it does for the user

- Select a mass, press **Make building** (Properties, the Site workspace's massing panel, or type MAKEBUILDING). It becomes
  a real BIM building: a level at every floor, joined outer walls, a floor slab on each level. Open BIM and go on from there.
- Several masses at once: a podium with a tower on it, or two towers. The storeys Generate massing makes work too.
- GBA, GFA, NSA, FAR and units stay as they were: each level takes its mass's usage, and the mass stops counting.
- The mass is hidden, not deleted. "Use the mass again" in its Properties brings it back and counts it.
- One Undo takes all of it back.
- What cannot be made is refused, with the reason and what to do. Nothing is half made.
- The same on phone, tablet and desktop, and in a file opened from disk.

## 2. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/site-tools/mass-building.js` | new, right after `site-tools/massing.js` in `src/index.html` | WO-01 to WO-06, pure | Claude makes the file (C-00); Cline |
| `src/js/engine/site-tools/mass-building-run.js` | new, right after it | the masses' floors, the BimCraft change, the command | Claude (C-10, C-11) |
| `src/js/engine/bim/usages-live-areas.js` | changed | a mass made into a building does not count | Claude (C-12) |
| `src/js/engine/properties/usages.js`, the massing panel, the command catalogue | changed | the buttons and the command | Claude (C-13) |
| `docs/work-orders/v365/v365.test.mjs` | new | the tests of WO-01 to WO-06 | Claude (done) |
| `tests/e2e/bim_phase365_mass_check.mjs` | new | the one browser check | Claude (C-14) |

## 3. Data

- **Plan points.** The app's plan is `[x, z]` in metres, z towards the south. BimCraft's is `[x, y]` in mm, y towards the
  north: `x * 1000`, `-z * 1000`. Turning z over also turns the direction of a ring.
- **A mass's floors**, given to WO-04: `{id, usage, floors: [{y, h, ring, holes}]}`: y the floor's height and h its storey
  height in metres, ring its outline as the app's plan points, holes how many openings the slice has. usage `''` for none.
- **A stack**: `{levels: [{y, h, usage, parts: [{id, ring, h}]}]}`, or `{error, id?, n?}`.
- **A mass made into a building** keeps `made: {layer: '<its layer before>'}`.

## 4. Functions

ES5. Pure: never changes what it is given; uses no name from another file.

- **WO-01** `bimMbRing(ring)`: an outline as BimCraft's plan points.
  - Not an array, or a point that is missing or not finite: null.
  - Each point `[Math.round(x * 1000), Math.round(-z * 1000)]`.
  - Then take out, until none is left, a point equal to the one before it (the ring is closed: the first follows the last),
    or less than 1 mm from the line through its two neighbours, or whose two neighbours are the same point.
  - Fewer than 3 points, or an area under 1 m² (1e6 mm²): null. Returned counter-clockwise (positive area, y north).
- **WO-02** `bimMbInset(P, d)`: a counter-clockwise ring moved in by d mm: the walls' centre lines.
  - P not an array of 3 or more, or d not a number of 0 or more: null.
  - At point p, e and g are the unit directions of the edge before and the edge after; a zero edge: null. The left normals
    are `[-e.y, e.x]` and `[-g.y, g.x]`. `k = 1 + e·g`; k under 0.02 (a needle): null.
    The new point is `p + (normal of e + normal of g) * d / k`.
  - Any edge whose new length along its old direction is under 100 mm (or turned round): null.
- **WO-03** `bimMbSeed(P)`: a point well inside the ring. Not 3 points: null.
  - The distinct y values, sorted. For each two next to each other, at the y half way: where the ring's edges cross it,
    sorted, taken in pairs. Each pair is a span. Its score is the smaller of its width and the two y values' distance.
  - The middle of the span with the best score, the first of equals.
- **WO-04** `bimMbStack(masses)`: the levels the masses need. Checks in this order:
  - A floor with holes above 0: `{error: 'courtyard', id}`. No floors at all: `{error: 'none'}`.
  - Sort the floors by y (equal ones keep their order). A floor within 0.05 m of the level's y joins it, else it starts a
    new level at its own y. A floor whose usage is not its level's: `{error: 'usages', id}`.
  - More than 60 levels: `{error: 'many', n}`.
  - A level under 2 m below the next, or with a floor whose h passes the next level by more than 0.05 m: `{error: 'levels'}`.
  - A level's h is the distance to the next; the top one's is its tallest floor's. A part keeps its own h.
- **WO-05** `bimMbFit(have, want)`: the building's levels to use, and those to add.
  - `have`: `[{guid, name, elevation, height}]` in mm, or not an array for none. `want`: `[{y, h}]` in metres.
  - For each wanted level, the nearest of have. Within 50 mm: its guid goes in `guids`. Otherwise under 2000 mm:
    `{error: 'levels', y, name}`, name being that level's. Otherwise `''` in `guids`, and in `add`
    `{i, name, elevation, height}` in whole mm, i its index in want.
  - A new level's name is `'Level '` and the lowest number from 1 that neither have nor an added level uses.
  - Returns `{guids, add}`.
- **WO-06** `bimMbSaid(r)`: the words shown.
  - `{floors, walls, area, added, over}`: `'Building made: '`, or `'Added to the building: '` when added; then
    `'5 floors, 30 walls, 2880 m²'` (one is singular; the area rounded). over above 0.05 adds `'. The top 1.4 m of the
    mass is less than a floor and was left out'`, to 2 decimals.
  - `{error}`: a sentence of its own for each of `none`, `courtyard`, `usages`, `levels`, `many` and `shape`, saying what is
    wrong and what to do. Any other: `'The building could not be made: '` and the error.

### Claude's wiring

- **C-10** `bimMbFloors(o)`: a mass's floors, cut as `bimUsageMeasure` cuts them (its usage's floor to floor, 3 m without
  one, sliced at mid height), so the building has the area the mass had. An object with `massing` (Generate massing) is one
  floor of its whole height. What is left at the top is `over`. More than one outline on a floor makes a part each.
- **C-11** `bimMassToBuilding(ids)`:
  1. BIM open with changes not applied: apply them first (`bimCraftAppBring`).
  2. WO-04, then WO-05 against the building's levels. An existing level used, whose usage differs: the `usages` refusal.
     WO-01 and WO-02 for every part, null giving `shape`. Every refusal comes before anything is written.
  3. `bimCoreLoad`. No building: `newModel.newBuilding` with the levels. Else the building's own bytes, and `newLevel` a new one.
  4. **One** `modelOps.op`: every wall (`modelWalls.addWall`, `generic-200`, its line moved in 100 mm, the part's height),
     `settleFor`, every floor (`modelSlabs.addFloor`, mode `building`, concrete, 200 mm, WO-03's seed), `settleFor`. One
     change a level took 24 s for 40 floors, one for all 3 s (e01, e02).
  5. One `pushUndo`, then in that step: `bimBldCommit(text, name, {undo: false})`, the levels' usages (`bimBldUseSet`), the
     masses' `made` and their layer. A failure anywhere leaves the project as it was and says why.
  6. While it works, the status bar says so; a second press waits.
- **C-12** `bimUsageTarget` returns `''` for an object with `made` while the project has a building. The masses go to a layer
  "Masses made into the building", which is off. "Use the mass again" gives back the layer and takes `made` away.
- **C-13** The button shows for a selection of masses only. The command joins the catalogue as MAKEBUILDING.

## 5. Order of the work

C-00, then WO-01 to WO-06 in any order, then C-10 to C-15. With WO-01 to WO-06 built,
`node docs/research/experiments/v364-mass-building/e05-chain.mjs .` runs the whole chain on the shipped core without a page.

**Done when:** the podium and tower of e05 give 4400 m² of GBA before and after, by usage; the walls' outside is on the
mass's edge; one Undo brings the mass back and removes the building; BIM opens it and a wall moved there changes the areas;
each refusal leaves the project untouched.

## 6. Not in this phase

Courtyards (refused). A roof, windows, a core or rooms: BIM's tools. Sloped or tapering floors as sloped walls: each floor is
its outline at mid height, straight up. The building following a mass edited later: make it again after Undo. Going from a
building back to a mass. A choice of wall type before making: change it in BIM.
