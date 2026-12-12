# V357 work orders: Layout in real boundaries: grid growth

Spec: `SPEC.md` in this folder (part 5 has every function in full). Implementation target: local `main`.
One task at a time, top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude.

Every `[Cline]` task: add one function (and any table its task names, just above it) to `src/js/engine/bim/layout-grow.js`, below the
file's header comment, and change nothing else: not another file, not the `import`/`export` lines, not
`canvas_v10.html`. ES5 only: `var`, `function`; no `let`, `const`, arrow functions, classes or template strings.
Use only the names listed; never a name from another file. Implement the whole function; never a placeholder.

The tests are in `docs/work-orders/v357/v357.test.mjs`, outside `npm test` while the orders are open, so main stays green. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v357/v357.test.mjs
    node --check src/js/engine/bim/layout-grow.js
    npm test

Nothing calls these functions until Claude's first task after them. Scores are from `../ROUTING.md`.

---

## [ ] WO-01 [Cline] `bimGrowRng(seed)`

- **It must:** SPEC 5 WO-01: the same mulberry32 generator as V355's bimAltRng, written again here (no other file's names): a = seed >>> 0; each call a = (a + 0x6D2B79F5) >>> 0; t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296.
- **May use:** nothing.
- **Files:** `src/js/engine/bim/layout-grow.js`, `docs/work-orders/v357/v357.test.mjs`
- **Budget:** 12
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v357/v357.test.mjs`. **Score:** 0.

---

## [ ] WO-02 [Cline] `bimGrowGrid(site)`

- **It must:** SPEC 5 WO-02: with BIM_GROW_FREE = -1, BIM_GROW_CORE = -2, BIM_GROW_COL = -3, BIM_GROW_OUT = -9 just above it. site {X, Y, inside (X Y flags, row by row), cores [{x, y, w, h}], columns [[x, y]]}: {error: 'bad site'} unless X and Y are positive and inside has X Y entries. g[i] = FREE when inside, else OUT; then each core's cells inside the grid and not OUT become CORE; then each column inside the grid on a FREE cell becomes COL. Returns {X, Y, g}.
- **May use:** BIM_GROW_FREE, BIM_GROW_CORE, BIM_GROW_COL, BIM_GROW_OUT (this task).
- **Files:** `src/js/engine/bim/layout-grow.js`, `docs/work-orders/v357/v357.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v357/v357.test.mjs`. **Score:** 0.

---

## [ ] WO-03 [Cline] `bimGrowDist(grid, kind)`

- **It must:** SPEC 5 WO-03: a distance per cell in cell steps by a 4-neighbour breadth-first search; 1e9 where unreached. kind 'facade': cells that are not OUT, starting at 0.5 on those with an OUT neighbour (outside the grid counts as OUT), spreading through cells that are not OUT. Any other kind (the wall distance): FREE cells, starting at 0.5 on those with a neighbour that is not FREE, spreading through FREE cells only. A neighbour's distance becomes the current + 1 when that is smaller.
- **May use:** BIM_GROW_FREE, BIM_GROW_OUT (WO-02).
- **Files:** `src/js/engine/bim/layout-grow.js`, `docs/work-orders/v357/v357.test.mjs`
- **Budget:** 36
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v357/v357.test.mjs`. **Score:** 0+0+0+0+1+0 = 1.

---

## [ ] WO-04 [Cline] `bimGrowFit(grid, targets)`

- **It must:** SPEC 5 WO-04: free = the number of FREE cells, needed = the sum of targets; {free, needed, fits: needed <= free, short: max(0, needed - free)}.
- **May use:** BIM_GROW_FREE (WO-02).
- **Files:** `src/js/engine/bim/layout-grow.js`, `docs/work-orders/v357/v357.test.mjs`
- **Budget:** 12
- **Test:** the cases named `WO-04 ...` in `docs/work-orders/v357/v357.test.mjs`. **Score:** 0.

---

## [ ] WO-05 [Cline] `bimGrowSeeds(grid, rooms, W, opts)`

- **It must:** SPEC 5 WO-05: rooms [{target (cells), window (true when it needs a facade)}]; W an n x (n + 1) matrix of link weights, column n the core; opts {core {x, y, w, h} or none, seed}. On a copy of grid.g; facade and wall distances by bimGrowDist; rand = bimGrowRng(opts.seed) when a seed is given. Order: by the sum of W's row (descending), then target (descending), then index. For each room r (s = sqrt(target)), over FREE cells i (centre x = column + 0.5, y = row + 0.5): sc = 1 when wall[i] >= min(s/2, 3) else 0.2; a window room adds 1 when facade[i] <= s, another room 0.5 when facade[i] > 3; for each k with W[r][k]: k = n uses the core's centre and size 4 (skipped without a core), else a seeded room k's seed centre and sqrt(target_k), adding W[r][k] max(0, 1 - distance / (0.5 (s + sk) + 2)); then over seeded rooms k: near = the smallest distance / (0.5 (s + sqrt(target_k))), and sc = -1 when a distance is below 0.35 (s + sqrt(target_k)); when sc >= 0 add 1.5 min(1, near / 2); with rand add 0.6 rand(); the best is the first strictly above the previous best by 1e-9. No cell: {error: 'no seed cell for room ' + r}. The chosen cell is marked r in the copy. Returns {seeds} (cell indexes by room).
- **May use:** bimGrowDist (WO-03), bimGrowRng (WO-01), BIM_GROW_FREE (WO-02).
- **Files:** `src/js/engine/bim/layout-grow.js`, `docs/work-orders/v357/v357.test.mjs`
- **Budget:** 75
- **Test:** the cases named `WO-05 ...` in `docs/work-orders/v357/v357.test.mjs`. **Score:** 0+1+0+0+2+0 = 3.

---

## [ ] WO-06 [Cline] `bimGrowRect(grid, seeds, targets)`

- **It must:** SPEC 5 WO-06: rectangular growth on a copy of grid.g: each seed cell set to its room, area 1, bounding box the seed. Active rooms: all; repeatedly sort them by area/target (then index) and take the first r; for each side E, W, N, S the strip just outside its box (E: column x1 + 1 over its rows, W: x0 - 1, N: row y1 + 1 over its columns, S: y0 - 1); a strip is allowed when every cell is FREE (outside the grid is OUT) and adding it brings the area strictly closer to the target; its score = 1000 when the new box's aspect (long side / short side) is at most 2, minus 10 times that aspect, plus the strip's cells; take the highest (the first on ties); none: drop r from the active rooms; else fill the strip, add its cells to the area, widen the box. Returns {g, area}.
- **May use:** BIM_GROW_FREE, BIM_GROW_OUT (WO-02).
- **Files:** `src/js/engine/bim/layout-grow.js`, `docs/work-orders/v357/v357.test.mjs`
- **Budget:** 60
- **Test:** the cases named `WO-06 ...` in `docs/work-orders/v357/v357.test.mjs`. **Score:** 0+0+0+0+2+0 = 2.

---

## [ ] WO-07 [Cline] `bimGrowL(grid, st, targets, fill)`

- **It must:** SPEC 5 WO-07: L-shaped growth on copies of st.g and st.area. Repeatedly sort the active rooms by area/target (then index) and take the first r; for each direction (1, 0), (-1, 0), (0, 1), (0, -1): the FREE cells just beyond r's cells in that direction, grouped by the line they lie on (x for horizontal moves, y for vertical) in first-met order, each line's positions sorted and split into runs of consecutive cells; without fill, a run is cut to the deficit (target - area, not below 0) when it would overshoot, and must bring the area strictly closer; the longest usable run wins (the first on ties). None: drop r; else fill the run. With fill, afterwards: repeatedly, each FREE cell joins the room most of its 4 neighbours belong to (the first counted on ties) until nothing changes. Returns {g, area}.
- **May use:** BIM_GROW_FREE, BIM_GROW_OUT (WO-02).
- **Files:** `src/js/engine/bim/layout-grow.js`, `docs/work-orders/v357/v357.test.mjs`
- **Budget:** 75
- **Test:** the cases named `WO-07 ...` in `docs/work-orders/v357/v357.test.mjs`. **Score:** 0+1+0+0+2+0 = 3.

---

## [ ] WO-08 [Cline] `bimGrowMeasure(grid, g, W, targets, windows)`

- **It must:** SPEC 5 WO-08: R = targets.length. Shared-wall counts between rooms and the core (index R): for each room cell, its four neighbours: an OUT neighbour (outside the grid too) adds to that room's facade count; a neighbour to the right or above (the directions (1, 0) and (0, 1)) that is another room or CORE adds 1 to the pair; then each CORE cell's left and below neighbours that are rooms add 1 to (core, room). A link with weight w is required; it is met when the pair's count is at least 1; weighted = the met weights / all weights (1 when none). area = cells per room; maxAreaError = the largest |area - target| / target; spare = FREE cells; noWindow = rooms with windows[r] true and fewer than 2 facade edges. Returns {required, met, weighted, maxAreaError, spare, noWindow, area}.
- **May use:** BIM_GROW_FREE, BIM_GROW_CORE, BIM_GROW_OUT (WO-02).
- **Files:** `src/js/engine/bim/layout-grow.js`, `docs/work-orders/v357/v357.test.mjs`
- **Budget:** 60
- **Test:** the cases named `WO-08 ...` in `docs/work-orders/v357/v357.test.mjs`. **Score:** 0+0+0+0+2+0 = 2.

---

## [ ] WO-09 [Cline] `bimGrowLargestRect(grid)`

- **It must:** SPEC 5 WO-09: the largest axis-aligned rectangle of FREE cells by the histogram method (heights of FREE runs per column, a stack per row), and the count of FREE cells: {area, usable}. Example: the research's L gives {area: 210, usable: 470}.
- **May use:** BIM_GROW_FREE (WO-02).
- **Files:** `src/js/engine/bim/layout-grow.js`, `docs/work-orders/v357/v357.test.mjs`
- **Budget:** 24
- **Test:** the cases named `WO-09 ...` in `docs/work-orders/v357/v357.test.mjs`. **Score:** 0.

---

## [ ] C-10 [Claude] The wiring

Grid growth in the layout view, the fit check, the scorecard, dragging. The test to tests/unit/; npm run modules; the browser check.

---

## [ ] C-11 [Claude] The records

PIPELINE row 357, the engineering log, Notion.
