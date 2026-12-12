# V360 spec: Paths within a slope limit

Research: `docs/research/research-adaptive-layout.md` (part 4.4) and `docs/research/research-adaptive-layout/landscape-automation.md`; the independent check in `docs/research/research-adaptive-layout/independent-check.md`. The owner's decisions: as the research recommends (part 11 of the note; the owner, 2026-12-12: "as recommended, then write the work orders."; overrule any here). Implementation target: local `main`. Written by Claude, 2026-12-12.

## 1. The decisions this spec follows

- Least-cost paths on the site's height grid that refuse moves over the slope limit, as Esri's Binary vertical factor does; 1:20 by default (ADA 403.3) with ramps flagged, 1:12 (405.2) and ABA's trail rules as options (decision 14).
- Places joined by a minimum spanning tree over the path costs (Esri's Optimal Region Connections).
- No legal route is said, never drawn (the research: steeper ground has none).
- Expected numbers are the research experiment's (`landscape_slope_path.py`), reproduced here in JavaScript.

## 2. What it does for the user

Site, Paths: pick places (entrances, parking, a playground); the paths join them within the slope limit, each with its length, its steepest move and any stretch over 1:20; where none exists, the tool says so.

## 3. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/site-tools/site-paths.js` | new, after `js/engine/site-tools/parking-landscape.js` in `src/index.html` (header done) | 3 pure functions (part 5) | Cline, WO-01 to WO-03 |
| `docs/work-orders/v360/v360.test.mjs` | new | their tests | Claude (done) |
| the app's own files | changed | wiring, the interface, saving and undo | Claude, C-04, C-05 |

## 4. Units

Cells of the height grid (row by row), heights and cell size in m; slopes as rise over run.

## 5. Functions, `src/js/engine/site-tools/site-paths.js`

ES5. Every function is pure: it never changes what it is given and uses no name from another file. A later function may use an earlier one of this file, as its task says.

- **WO-01 `bimPathSlope(z, nx, ny, cell, a, b, opts)`**: opts {maxSlope (none unless positive), neighbours (16 or 8 by default)}. {error: 'bad input'} unless z has nx ny entries and cell is positive. Dijkstra from a = [column, row] to b over moves to 8 neighbours (1,0), (-1,0), (0,1), (0,-1), (1,1), (1,-1), (-1,1), (-1,-1), plus for 16 (2,1), (1,2), (-1,2), (-2,1), (-2,-1), (-1,-2), (1,-2), (2,-1); a move's length = its offset's length times cell, its slope = |z difference| / length; a move steeper than maxSlope (by more than 1e-12) is refused; use a binary heap written inside the function. b unreached: {error: 'no route within the slope limit'}. Returns {path: [[column, row], ...] from a to b, length}.
- **WO-02 `bimPathMst(n, cost)`**: Prim's minimum spanning tree over n places with a cost matrix, starting at 0, adding each time the unjoined place with the lowest cost (the lowest index on ties): {error: 'not all points can be joined'} when that cost is Infinity. Returns {edges: [[from, to]] in the order added, total}; n of 0 or 1 gives {edges: [], total: 0}.
- **WO-03 `bimPathProfile(path, z, nx, cell, limit)`**: over consecutive cells of a path: each move's length (its offset's length times cell) and slope (|z difference| / length); returns {length: the sum, steepest: the largest slope, over: the length of moves steeper than limit (by more than 1e-12), longestRunOver: the longest stretch of consecutive such moves}.

## 6. Order of the work

WO-01 to WO-03 in order. Then Claude: **C-04** the path tool on the site: the height grid sampled from the terrain TIN (as V247 samples it), places picked, pairwise costs by `bimPathSlope`, joined by `bimPathMst`, drawn with each path's profile; ADA and ABA limits as registry entries; the test to tests/unit/; npm run modules; **C-05** the records.

## 7. Not in this phase

Landings and the 30 in rise of ramps; cross slope; the steepest point inside a long 16-neighbour move; Steiner points.
