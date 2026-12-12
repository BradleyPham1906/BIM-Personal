# V357 spec: Layout in real boundaries: grid growth

Research: `docs/research/research-adaptive-layout.md` (part 4.3) and `docs/research/research-adaptive-layout/boundaries-reuse-stacking.md`; the independent check in `docs/research/research-adaptive-layout/independent-check.md`. The owner's decisions: as the research recommends (part 11 of the note; the owner, 2026-12-12: "as recommended, then write the work orders."; overrule any here). Implementation target: local `main`. Written by Claude, 2026-12-12.

## 1. The decisions this spec follows

- Irregular outlines, courtyards and existing buildings by constrained growth on a grid (Lopes et al. 2010): columns, cores and shafts are blocked cells; v1 stays for plain rectangles (decision 6).
- Cell size: a divisor of the column grid when there is one, else 0.5 m (decision 7; Claude's wiring picks it).
- A fit check runs first: a programme larger than the free floor is said, not squeezed.
- Cap mode leaves leftover floor as spare (circulation candidates) and keeps area errors small; fill mode gives every cell to a room.
- Dragging on grids keeps and repairs, falling back to a fresh solve when any room is more than 10 % short (decision 9; Claude's wiring, since keep-and-repair needs the previous cells).
- Every expected number in the tests is the research experiment's output (`e-b1-growth-boundaries.mjs`).

## 2. What it does for the user

Layout view: an L-shaped, courtyard or existing-building outline (with its columns and cores) is laid out by growing rooms on a grid; the scorecard shows adjacencies met, area errors, spare floor and rooms without a window.

## 3. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/bim/layout-grow.js` | new, after `js/engine/bim/layout-redim.js` in `src/index.html` (header done) | 9 pure functions and the constants BIM_GROW_FREE, BIM_GROW_CORE, BIM_GROW_COL and BIM_GROW_OUT (part 5) | Cline, WO-01 to WO-09 |
| `docs/work-orders/v357/v357.test.mjs` | new | their tests | Claude (done) |
| the app's own files | changed | wiring, the interface, saving and undo | Claude, C-10, C-11 |

## 4. Units

Cells (one cell = the chosen size); targets in cells; codes: -1 free, -2 core, -3 column, -9 outside, 0 and up a room.

## 5. Functions, `src/js/engine/bim/layout-grow.js`

ES5. Every function is pure: it never changes what it is given and uses no name from another file. A later function may use an earlier one of this file, as its task says.

- **WO-01 `bimGrowRng(seed)`**: the same mulberry32 generator as V355's bimAltRng, written again here (no other file's names): a = seed >>> 0; each call a = (a + 0x6D2B79F5) >>> 0; t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296.
- **WO-02 `bimGrowGrid(site)`**: with BIM_GROW_FREE = -1, BIM_GROW_CORE = -2, BIM_GROW_COL = -3, BIM_GROW_OUT = -9 just above it. site {X, Y, inside (X Y flags, row by row), cores [{x, y, w, h}], columns [[x, y]]}: {error: 'bad site'} unless X and Y are positive and inside has X Y entries. g[i] = FREE when inside, else OUT; then each core's cells inside the grid and not OUT become CORE; then each column inside the grid on a FREE cell becomes COL. Returns {X, Y, g}.
- **WO-03 `bimGrowDist(grid, kind)`**: a distance per cell in cell steps by a 4-neighbour breadth-first search; 1e9 where unreached. kind 'facade': cells that are not OUT, starting at 0.5 on those with an OUT neighbour (outside the grid counts as OUT), spreading through cells that are not OUT. Any other kind (the wall distance): FREE cells, starting at 0.5 on those with a neighbour that is not FREE, spreading through FREE cells only. A neighbour's distance becomes the current + 1 when that is smaller.
- **WO-04 `bimGrowFit(grid, targets)`**: free = the number of FREE cells, needed = the sum of targets; {free, needed, fits: needed <= free, short: max(0, needed - free)}.
- **WO-05 `bimGrowSeeds(grid, rooms, W, opts)`**: rooms [{target (cells), window (true when it needs a facade)}]; W an n x (n + 1) matrix of link weights, column n the core; opts {core {x, y, w, h} or none, seed}. On a copy of grid.g; facade and wall distances by bimGrowDist; rand = bimGrowRng(opts.seed) when a seed is given. Order: by the sum of W's row (descending), then target (descending), then index. For each room r (s = sqrt(target)), over FREE cells i (centre x = column + 0.5, y = row + 0.5): sc = 1 when wall[i] >= min(s/2, 3) else 0.2; a window room adds 1 when facade[i] <= s, another room 0.5 when facade[i] > 3; for each k with W[r][k]: k = n uses the core's centre and size 4 (skipped without a core), else a seeded room k's seed centre and sqrt(target_k), adding W[r][k] max(0, 1 - distance / (0.5 (s + sk) + 2)); then over seeded rooms k: near = the smallest distance / (0.5 (s + sqrt(target_k))), and sc = -1 when a distance is below 0.35 (s + sqrt(target_k)); when sc >= 0 add 1.5 min(1, near / 2); with rand add 0.6 rand(); the best is the first strictly above the previous best by 1e-9. No cell: {error: 'no seed cell for room ' + r}. The chosen cell is marked r in the copy. Returns {seeds} (cell indexes by room).
- **WO-06 `bimGrowRect(grid, seeds, targets)`**: rectangular growth on a copy of grid.g: each seed cell set to its room, area 1, bounding box the seed. Active rooms: all; repeatedly sort them by area/target (then index) and take the first r; for each side E, W, N, S the strip just outside its box (E: column x1 + 1 over its rows, W: x0 - 1, N: row y1 + 1 over its columns, S: y0 - 1); a strip is allowed when every cell is FREE (outside the grid is OUT) and adding it brings the area strictly closer to the target; its score = 1000 when the new box's aspect (long side / short side) is at most 2, minus 10 times that aspect, plus the strip's cells; take the highest (the first on ties); none: drop r from the active rooms; else fill the strip, add its cells to the area, widen the box. Returns {g, area}.
- **WO-07 `bimGrowL(grid, st, targets, fill)`**: L-shaped growth on copies of st.g and st.area. Repeatedly sort the active rooms by area/target (then index) and take the first r; for each direction (1, 0), (-1, 0), (0, 1), (0, -1): the FREE cells just beyond r's cells in that direction, grouped by the line they lie on (x for horizontal moves, y for vertical) in first-met order, each line's positions sorted and split into runs of consecutive cells; without fill, a run is cut to the deficit (target - area, not below 0) when it would overshoot, and must bring the area strictly closer; the longest usable run wins (the first on ties). None: drop r; else fill the run. With fill, afterwards: repeatedly, each FREE cell joins the room most of its 4 neighbours belong to (the first counted on ties) until nothing changes. Returns {g, area}.
- **WO-08 `bimGrowMeasure(grid, g, W, targets, windows)`**: R = targets.length. Shared-wall counts between rooms and the core (index R): for each room cell, its four neighbours: an OUT neighbour (outside the grid too) adds to that room's facade count; a neighbour to the right or above (the directions (1, 0) and (0, 1)) that is another room or CORE adds 1 to the pair; then each CORE cell's left and below neighbours that are rooms add 1 to (core, room). A link with weight w is required; it is met when the pair's count is at least 1; weighted = the met weights / all weights (1 when none). area = cells per room; maxAreaError = the largest |area - target| / target; spare = FREE cells; noWindow = rooms with windows[r] true and fewer than 2 facade edges. Returns {required, met, weighted, maxAreaError, spare, noWindow, area}.
- **WO-09 `bimGrowLargestRect(grid)`**: the largest axis-aligned rectangle of FREE cells by the histogram method (heights of FREE runs per column, a stack per row), and the count of FREE cells: {area, usable}. Example: the research's L gives {area: 210, usable: 470}.

## 6. Order of the work

WO-01 to WO-09 in order. Then Claude: **C-10** the layout view on a non-rectangular or existing outline: the cell size (a divisor of the column grid, else 0.5 m), the site from the outline, cores and columns, `bimGrowFit` first, then seeds, rect and L growth, the measures in the scorecard, spare floor shown; keep and repair while dragging with the fall back at 10 % short; rooms out as V228-keyed elements (rectangles merged from cells); the test to tests/unit/; npm run modules; **C-11** the records.

## 7. Not in this phase

Corridors through the spare floor (V236's path router applies later); multiple storeys (V358 stacks, then this lays out each floor); D-infinity or rotated grids per wing.
