# V360 work orders: Paths within a slope limit

Spec: `SPEC.md` in this folder (part 5 has every function in full). Implementation target: local `main`.
One task at a time, top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude.

Every `[Cline]` task: add one function (and any table its task names, just above it) to `src/js/engine/site-tools/site-paths.js`, below the
file's header comment, and change nothing else: not another file, not the `import`/`export` lines, not
`canvas_v10.html`. ES5 only: `var`, `function`; no `let`, `const`, arrow functions, classes or template strings.
Use only the names listed; never a name from another file. Implement the whole function; never a placeholder.

The tests are in `docs/work-orders/v360/v360.test.mjs`, outside `npm test` while the orders are open, so main stays green. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v360/v360.test.mjs
    node --check src/js/engine/site-tools/site-paths.js
    npm test

Nothing calls these functions until Claude's first task after them. Scores are from `../ROUTING.md`.

---

## [ ] WO-01 [Cline] `bimPathSlope(z, nx, ny, cell, a, b, opts)`

- **It must:** SPEC 5 WO-01: opts {maxSlope (none unless positive), neighbours (16 or 8 by default)}. {error: 'bad input'} unless z has nx ny entries and cell is positive. Dijkstra from a = [column, row] to b over moves to 8 neighbours (1,0), (-1,0), (0,1), (0,-1), (1,1), (1,-1), (-1,1), (-1,-1), plus for 16 (2,1), (1,2), (-1,2), (-2,1), (-2,-1), (-1,-2), (1,-2), (2,-1); a move's length = its offset's length times cell, its slope = |z difference| / length; a move steeper than maxSlope (by more than 1e-12) is refused; use a binary heap written inside the function. b unreached: {error: 'no route within the slope limit'}. Returns {path: [[column, row], ...] from a to b, length}.
- **May use:** nothing.
- **Files:** `src/js/engine/site-tools/site-paths.js`, `docs/work-orders/v360/v360.test.mjs`
- **Budget:** 60
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v360/v360.test.mjs`. **Score:** 0+0+0+0+2+0 = 2.

---

## [ ] WO-02 [Cline] `bimPathMst(n, cost)`

- **It must:** SPEC 5 WO-02: Prim's minimum spanning tree over n places with a cost matrix, starting at 0, adding each time the unjoined place with the lowest cost (the lowest index on ties): {error: 'not all points can be joined'} when that cost is Infinity. Returns {edges: [[from, to]] in the order added, total}; n of 0 or 1 gives {edges: [], total: 0}.
- **May use:** nothing.
- **Files:** `src/js/engine/site-tools/site-paths.js`, `docs/work-orders/v360/v360.test.mjs`
- **Budget:** 24
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v360/v360.test.mjs`. **Score:** 0.

---

## [ ] WO-03 [Cline] `bimPathProfile(path, z, nx, cell, limit)`

- **It must:** SPEC 5 WO-03: over consecutive cells of a path: each move's length (its offset's length times cell) and slope (|z difference| / length); returns {length: the sum, steepest: the largest slope, over: the length of moves steeper than limit (by more than 1e-12), longestRunOver: the longest stretch of consecutive such moves}.
- **May use:** nothing.
- **Files:** `src/js/engine/site-tools/site-paths.js`, `docs/work-orders/v360/v360.test.mjs`
- **Budget:** 18
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v360/v360.test.mjs`. **Score:** 0.

---

## [ ] C-04 [Claude] The wiring

The tool, the sampled grid, the drawing and profiles. The test to tests/unit/; npm run modules; the browser check.

---

## [ ] C-05 [Claude] The records

PIPELINE row 360, the engineering log, Notion.
