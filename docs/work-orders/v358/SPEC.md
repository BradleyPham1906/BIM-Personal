# V358 spec: Adaptive reuse and stacking

Research: `docs/research/research-adaptive-layout.md` (part 4.3) and `docs/research/research-adaptive-layout/boundaries-reuse-stacking.md`; the independent check in `docs/research/research-adaptive-layout/independent-check.md`. The owner's decisions: as the research recommends (part 11 of the note; the owner, 2026-12-12: "as recommended, then write the work orders."; overrule any here). Implementation target: local `main`. Written by Claude, 2026-12-12.

## 1. The decisions this spec follows

- Before any layout of an existing building, a screen: storey height, depth from core to exterior wall, a post-tensioned slab (openings need scanning) and zoning eligibility; what the grid cannot hold is checked here (H4).
- Daylight depth as a registry entry with its source: TAMU 2023's 25 to 35 ft core to exterior wall for residential conversions; NYC ZR 15-112(c)'s unit width at least a quarter of its depth where NYC applies (decision 8).
- Several storeys in two stages, as practice and the papers do: departments to floors by a greedy assignment plus swaps (no library), then each floor by V357 with the core repeated (decision 10).

## 2. What it does for the user

Layout view, existing building: the screen's findings before laying out; several storeys: a stacking plan (which department on which floor) with its cost, then each floor's layout.

## 3. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/bim/layout-reuse.js` | new, after `js/engine/bim/layout-grow.js` in `src/index.html` (header done) | 5 pure functions (part 5) | Cline, WO-01 to WO-05 |
| `docs/work-orders/v358/v358.test.mjs` | new | their tests | Claude (done) |
| the app's own files | changed | wiring, the interface, saving and undo | Claude, C-06, C-07 |

## 4. Units

m; areas in m2; floors numbered from 0.

## 5. Functions, `src/js/engine/bim/layout-reuse.js`

ES5. Every function is pure: it never changes what it is given and uses no name from another file. A later function may use an earlier one of this file, as its task says.

- **WO-01 `bimReuseDepth(X, Y, usable, cell, limit)`**: {error: 'bad input'} unless usable has X Y entries and cell is positive. A 4-neighbour breadth-first search over usable cells from those with a neighbour that is not usable (outside the grid counts), starting at 0.5 and adding 1 per step; depth = steps times cell. Returns {maxDepth: the largest depth, deepShare: the share of usable cells deeper than limit (when limit is positive, else 0)}. Example: an 18 x 18 m plate of 1 m cells gives {maxDepth: 8.5, deepShare: 0} with limit 9.
- **WO-02 `bimReuseScreen(b, rules)`**: the screen's findings, in this order, each {check, ok, value, limit}: when rules.minStoreyHeight and b.storeyHeight are finite, 'storey height', ok when b.storeyHeight >= the minimum; when rules.maxDepth and b.depth are finite, 'depth from core to exterior wall', ok when b.depth <= the maximum; when b.slab is 'post-tensioned', 'post-tensioned slab: openings need scanning', ok false, value the slab, limit null; when b.zoningEligible is false, 'zoning eligibility', ok false, value false, limit true. Nothing known: [].
- **WO-03 `bimUnitWidthOk(w, d, ratio)`**: false unless w, d and ratio are positive; else w >= ratio d (within 1e-9). Example: (5, 20, 0.25) is true, (4.9, 20, 0.25) false.
- **WO-04 `bimStackCost(floors, V)`**: the sum over pairs i < j with V[i][j] not 0 of V[i][j] |floors[i] - floors[j]|.
- **WO-05 `bimStackAssign(areas, caps, V)`**: departments (areas) to floors (capacities caps, floor index from 0) with vertical link weights V. Greedy: departments by area descending (then index); each goes to the floor with room for it (remaining capacity >= its area) that adds the least V[i][j] |f - floor_j| over already placed j, the lowest floor first (a later floor must be cheaper by 1e-9); none: {error: 'does not fit: department ' + i}. Then best-improvement swaps of two departments on different floors when both floors keep enough room, the largest saving above 1e-9 by bimStackCost, until none saves. Returns {floors, cost}.

## 6. Order of the work

WO-01 to WO-05 in order. Then Claude: **C-06** the screen in the layout view for an existing building (its fields from the model: storey height, slab type, core and facade, zoning), the TAMU and NYC entries in the registry with their sources, depth from `bimReuseDepth` on V357's grid; the stacking step for several storeys (departments from the programme, capacities from the floor plates, vertical weights from the matrix) and each floor through V357; the test to tests/unit/; npm run modules; **C-07** the records.

## 7. Not in this phase

Structural checks of the existing building (BimCraft's); risers and lifts placed by the tool; codes beyond NYC's width rule; stacking by a solver.
