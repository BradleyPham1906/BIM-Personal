# V359 work orders: Parking-lot landscape

Spec: `SPEC.md` in this folder (part 5 has every function in full). Implementation target: local `main`.
One task at a time, top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude.

Every `[Cline]` task: add one function (and any table its task names, just above it) to `src/js/engine/site-tools/parking-landscape.js`, below the
file's header comment, and change nothing else: not another file, not the `import`/`export` lines, not
`canvas_v10.html`. ES5 only: `var`, `function`; no `let`, `const`, arrow functions, classes or template strings.
Use only the names listed; never a name from another file. Implement the whole function; never a placeholder.

The tests are in `docs/work-orders/v359/v359.test.mjs`, outside `npm test` while the orders are open, so main stays green. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v359/v359.test.mjs
    node --check src/js/engine/site-tools/parking-landscape.js
    npm test

Nothing calls these functions until Claude's first task after them. Scores are from `../ROUTING.md`.

---

## [ ] WO-01 [Cline] `bimStallDepth(L, W, deg)`

- **It must:** SPEC 5 WO-01: the stall's depth across the aisle: NaN unless L and W are positive and 0 < deg <= 90; L at exactly 90; else L sin a + W cos a (a in radians from deg). Example: (19, 9, 45) gives 19.80.
- **May use:** nothing.
- **Files:** `src/js/engine/site-tools/parking-landscape.js`, `docs/work-orders/v359/v359.test.mjs`
- **Budget:** 9
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v359/v359.test.mjs`. **Score:** 0.

---

## [ ] WO-02 [Cline] `bimStallAlongAisle(W, deg)`

- **It must:** SPEC 5 WO-02: the stall's width along the aisle: NaN unless W is positive and 0 < deg <= 90; W at 90; else W / sin a. Example: (9, 45) gives 12.73.
- **May use:** nothing.
- **Files:** `src/js/engine/site-tools/parking-landscape.js`, `docs/work-orders/v359/v359.test.mjs`
- **Budget:** 8
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v359/v359.test.mjs`. **Score:** 0.

---

## [ ] WO-03 [Cline] `bimTreesRequired(spaces, rule)`

- **It must:** SPEC 5 WO-03: NaN unless spaces >= 0 and rule.perSpaces is positive; 0 when rule.minSpaces is finite and spaces is below it; r = spaces / perSpaces; rule.round 'half-up': floor(r + 0.5); 'down': floor(r); otherwise up: 0 when r <= 0, else ceil(r - 1e-9) (never -0). Example: 84 spaces at one per 8, half-up, gives 11.
- **May use:** nothing.
- **Files:** `src/js/engine/site-tools/parking-landscape.js`, `docs/work-orders/v359/v359.test.mjs`
- **Budget:** 15
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v359/v359.test.mjs`. **Score:** 0.

---

## [ ] WO-04 [Cline] `bimRowIslands(positions, maxRun, minRow)`

- **It must:** SPEC 5 WO-04: the islands of one row of stall positions: {error: 'bad input'} unless positions >= 0. When positions >= minRow, islands at 0 and positions - 1 (only 0 when there is one position); then walking k from 1 (or 0 without end islands) up to but not including positions - 1 (or positions): when the run so far equals maxRun, k becomes an island and the run restarts at 0, else the run grows by 1. Returns {stalls: positions - islands, islands: sorted}. Example: (24, 15, 7) gives {stalls: 21, islands: [0, 16, 23]}.
- **May use:** nothing.
- **Files:** `src/js/engine/site-tools/parking-landscape.js`, `docs/work-orders/v359/v359.test.mjs`
- **Budget:** 21
- **Test:** the cases named `WO-04 ...` in `docs/work-orders/v359/v359.test.mjs`. **Score:** 0.

---

## [ ] WO-05 [Cline] `bimIslandSolve(rows, rule, treesPerIsland)`

- **It must:** SPEC 5 WO-05: rows [{positions, islands}] (copied; not changed); treesPerIsland 1 unless positive. Repeat: stalls = positions minus islands over all rows, need = bimTreesRequired(stalls, rule); when islands times treesPerIsland >= need, return {stalls, islands, trees: need, added}. Else find the longest run of stall positions between islands (or a row's ends) over all rows, the first found on ties (rows in order, runs left to right); none longer than 0: {error: 'no stall left to make an island'}; put an island at the run's start + floor((length - 1) / 2) and count it in added. Example: NYC on four rows of 40 positions adds 2 islands (142 stalls, 18 trees).
- **May use:** bimTreesRequired (WO-03).
- **Files:** `src/js/engine/site-tools/parking-landscape.js`, `docs/work-orders/v359/v359.test.mjs`
- **Budget:** 42
- **Test:** the cases named `WO-05 ...` in `docs/work-orders/v359/v359.test.mjs`. **Score:** 0+0+0+0+1+0 = 1.

---

## [ ] C-06 [Claude] The wiring

Ordinances as data, the tools, the lot read and drawn. The test to tests/unit/; npm run modules; the browser check.

---

## [ ] C-07 [Claude] The records

PIPELINE row 359, the engineering log, Notion.
