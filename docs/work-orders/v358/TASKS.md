# V358 work orders: Adaptive reuse and stacking

Spec: `SPEC.md` in this folder (part 5 has every function in full). Implementation target: local `main`.
One task at a time, top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude.

Every `[Cline]` task: add one function (and any table its task names, just above it) to `src/js/engine/bim/layout-reuse.js`, below the
file's header comment, and change nothing else: not another file, not the `import`/`export` lines, not
`canvas_v10.html`. ES5 only: `var`, `function`; no `let`, `const`, arrow functions, classes or template strings.
Use only the names listed; never a name from another file. Implement the whole function; never a placeholder.

The tests are in `docs/work-orders/v358/v358.test.mjs`, outside `npm test` while the orders are open, so main stays green. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v358/v358.test.mjs
    node --check src/js/engine/bim/layout-reuse.js
    npm test

Nothing calls these functions until Claude's first task after them. Scores are from `../ROUTING.md`.

---

## [ ] WO-01 [Cline] `bimReuseDepth(X, Y, usable, cell, limit)`

- **It must:** SPEC 5 WO-01: {error: 'bad input'} unless usable has X Y entries and cell is positive. A 4-neighbour breadth-first search over usable cells from those with a neighbour that is not usable (outside the grid counts), starting at 0.5 and adding 1 per step; depth = steps times cell. Returns {maxDepth: the largest depth, deepShare: the share of usable cells deeper than limit (when limit is positive, else 0)}. Example: an 18 x 18 m plate of 1 m cells gives {maxDepth: 8.5, deepShare: 0} with limit 9.
- **May use:** nothing.
- **Files:** `src/js/engine/bim/layout-reuse.js`, `docs/work-orders/v358/v358.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v358/v358.test.mjs`. **Score:** 0.

---

## [ ] WO-02 [Cline] `bimReuseScreen(b, rules)`

- **It must:** SPEC 5 WO-02: the screen's findings, in this order, each {check, ok, value, limit}: when rules.minStoreyHeight and b.storeyHeight are finite, 'storey height', ok when b.storeyHeight >= the minimum; when rules.maxDepth and b.depth are finite, 'depth from core to exterior wall', ok when b.depth <= the maximum; when b.slab is 'post-tensioned', 'post-tensioned slab: openings need scanning', ok false, value the slab, limit null; when b.zoningEligible is false, 'zoning eligibility', ok false, value false, limit true. Nothing known: [].
- **May use:** nothing.
- **Files:** `src/js/engine/bim/layout-reuse.js`, `docs/work-orders/v358/v358.test.mjs`
- **Budget:** 21
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v358/v358.test.mjs`. **Score:** 0.

---

## [ ] WO-03 [Cline] `bimUnitWidthOk(w, d, ratio)`

- **It must:** SPEC 5 WO-03: false unless w, d and ratio are positive; else w >= ratio d (within 1e-9). Example: (5, 20, 0.25) is true, (4.9, 20, 0.25) false.
- **May use:** nothing.
- **Files:** `src/js/engine/bim/layout-reuse.js`, `docs/work-orders/v358/v358.test.mjs`
- **Budget:** 8
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v358/v358.test.mjs`. **Score:** 0.

---

## [ ] WO-04 [Cline] `bimStackCost(floors, V)`

- **It must:** SPEC 5 WO-04: the sum over pairs i < j with V[i][j] not 0 of V[i][j] |floors[i] - floors[j]|.
- **May use:** nothing.
- **Files:** `src/js/engine/bim/layout-reuse.js`, `docs/work-orders/v358/v358.test.mjs`
- **Budget:** 9
- **Test:** the cases named `WO-04 ...` in `docs/work-orders/v358/v358.test.mjs`. **Score:** 0.

---

## [ ] WO-05 [Cline] `bimStackAssign(areas, caps, V)`

- **It must:** SPEC 5 WO-05: departments (areas) to floors (capacities caps, floor index from 0) with vertical link weights V. Greedy: departments by area descending (then index); each goes to the floor with room for it (remaining capacity >= its area) that adds the least V[i][j] |f - floor_j| over already placed j, the lowest floor first (a later floor must be cheaper by 1e-9); none: {error: 'does not fit: department ' + i}. Then best-improvement swaps of two departments on different floors when both floors keep enough room, the largest saving above 1e-9 by bimStackCost, until none saves. Returns {floors, cost}.
- **May use:** bimStackCost (WO-04).
- **Files:** `src/js/engine/bim/layout-reuse.js`, `docs/work-orders/v358/v358.test.mjs`
- **Budget:** 54
- **Test:** the cases named `WO-05 ...` in `docs/work-orders/v358/v358.test.mjs`. **Score:** 0+0+0+0+1+0 = 1.

---

## [ ] C-06 [Claude] The wiring

The screen, the registry entries, stacking then per-floor layout. The test to tests/unit/; npm run modules; the browser check.

---

## [ ] C-07 [Claude] The records

PIPELINE row 358, the engineering log, Notion.
