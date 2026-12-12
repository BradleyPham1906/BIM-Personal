# V354 work orders: The adjacency calculation

Spec: `SPEC.md` in this folder (part 5 has every function in full). Implementation target: local `main`.
One task at a time, top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude.

Every `[Cline]` task: add one function (and any table its task names, just above it) to `src/js/engine/bim/adjacency-score.js`, below the
file's header comment, and change nothing else: not another file, not the `import`/`export` lines, not
`canvas_v10.html`. ES5 only: `var`, `function`; no `let`, `const`, arrow functions, classes or template strings.
Use only the names listed; never a name from another file. Implement the whole function; never a placeholder.

The tests are in `docs/work-orders/v354/v354.test.mjs`, outside `npm test` while the orders are open, so main stays green. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v354/v354.test.mjs
    node --check src/js/engine/bim/adjacency-score.js
    npm test

Nothing calls these functions until Claude's first task after them. Scores are from `../ROUTING.md`.

---

## [ ] WO-01 [Cline] `bimRelValue(letter, scale)`

- **It must:** SPEC 5 WO-01: with BIM_REL_SCALES just above it ({muther: {A: 4, E: 3, I: 2, O: 1, U: 0, X: -1}, aldep: {A: 64, E: 16, I: 4, O: 1, U: 0, X: -1024}, corelap: {A: 6, E: 5, I: 4, O: 3, U: 2, X: 1}}): the letter's value in the scale (muther when scale is missing); NaN for an unknown scale or a letter that is not an own property (so 'toString' is NaN).
- **May use:** BIM_REL_SCALES (this task).
- **Files:** `src/js/engine/bim/adjacency-score.js`, `docs/work-orders/v354/v354.test.mjs`
- **Budget:** 21
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v354/v354.test.mjs`. **Score:** 0.

---

## [ ] WO-02 [Cline] `bimRelLetter(r)`

- **It must:** SPEC 5 WO-02: a programme relation as a letter: 'U' when r is missing or r.status is 'rejected'; kind 'required' 'A'; 'forbidden' 'X'; 'desired' with strength 1 'E', 2 'I', 3 'O', other 'U'; any other kind 'U'.
- **May use:** nothing.
- **Files:** `src/js/engine/bim/adjacency-score.js`, `docs/work-orders/v354/v354.test.mjs`
- **Budget:** 15
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v354/v354.test.mjs`. **Score:** 0.

---

## [ ] WO-03 [Cline] `bimRelMatrix(ids, relations)`

- **It must:** SPEC 5 WO-03: an n x n matrix of letters for the ids in order: null on the diagonal, 'U' elsewhere; then for each relation with both ends in ids and different, L = bimRelLetter(r), set on both [a][b] and [b][a] when the cell is 'U', or L is 'X', or (the cell is not 'X' and L comes earlier than it in 'AEIOUX'); a 'U' never replaces a letter. Example: ids [a, b], a desired strength 3 then a desired strength 1 between them gives E.
- **May use:** bimRelLetter (WO-02).
- **Files:** `src/js/engine/bim/adjacency-score.js`, `docs/work-orders/v354/v354.test.mjs`
- **Budget:** 24
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v354/v354.test.mjs`. **Score:** 0.

---

## [ ] WO-04 [Cline] `bimRelTcr(M, scale)`

- **It must:** SPEC 5 WO-04: the total closeness rating of each row: the sum of bimRelValue of every letter off the diagonal. Example: the Tompkins and Moore chart with 'corelap' gives 19, 22, 14, 19, 23, 22, 17.
- **May use:** bimRelValue (WO-01).
- **Files:** `src/js/engine/bim/adjacency-score.js`, `docs/work-orders/v354/v354.test.mjs`
- **Budget:** 12
- **Test:** the cases named `WO-04 ...` in `docs/work-orders/v354/v354.test.mjs`. **Score:** 0.

---

## [ ] WO-05 [Cline] `bimGridTouch(g, n, corners)`

- **It must:** SPEC 5 WO-05: an n x n matrix of 0 and 1: 1 where two different departments (0 to n - 1) occupy neighbouring cells, by sides only, or also by corners when corners is true; cells that are null, negative or n or more are skipped.
- **May use:** nothing.
- **Files:** `src/js/engine/bim/adjacency-score.js`, `docs/work-orders/v354/v354.test.mjs`
- **Budget:** 24
- **Test:** the cases named `WO-05 ...` in `docs/work-orders/v354/v354.test.mjs`. **Score:** 0.

---

## [ ] WO-06 [Cline] `bimGridCentroids(g, n, side)`

- **It must:** SPEC 5 WO-06: for each department 0 to n - 1 the centroid of its cells [x, y], a cell's centre at ((column + 0.5) side, (row + 0.5) side); null for a department with no cell; null, negative or out-of-range cells skipped.
- **May use:** nothing.
- **Files:** `src/js/engine/bim/adjacency-score.js`, `docs/work-orders/v354/v354.test.mjs`
- **Budget:** 18
- **Test:** the cases named `WO-06 ...` in `docs/work-orders/v354/v354.test.mjs`. **Score:** 0.

---

## [ ] WO-07 [Cline] `bimFlowDistance(cent, F)`

- **It must:** SPEC 5 WO-07: the sum over pairs i < j with both centroids present and F[i][j] not 0 of F[i][j] times the rectilinear distance between the centroids. Example: the ALDEP layout with side 10 gives 8150.
- **May use:** nothing.
- **Files:** `src/js/engine/bim/adjacency-score.js`, `docs/work-orders/v354/v354.test.mjs`
- **Budget:** 12
- **Test:** the cases named `WO-07 ...` in `docs/work-orders/v354/v354.test.mjs`. **Score:** 0.

---

## [ ] WO-08 [Cline] `bimRelLayoutScore(touch, M, scale)`

- **It must:** SPEC 5 WO-08: the sum over pairs i < j (i, j < M.length) that touch (touch[i][j] truthy) of bimRelValue(M[i][j], scale). Example: the ALDEP layout's corner touching with 'aldep' gives 130.
- **May use:** bimRelValue (WO-01).
- **Files:** `src/js/engine/bim/adjacency-score.js`, `docs/work-orders/v354/v354.test.mjs`
- **Budget:** 12
- **Test:** the cases named `WO-08 ...` in `docs/work-orders/v354/v354.test.mjs`. **Score:** 0.

---

## [ ] WO-09 [Cline] `bimCorelapOrder(M, areas)`

- **It must:** SPEC 5 WO-09: CORELAP's placement order (indexes): TCR by bimRelTcr(M, 'corelap'); 'better' is a higher TCR, then a larger area, then a lower index. First the best of all. Then while two or more are left: for the letters A, E, I, O in turn and, within a letter, for the placed rooms in the order placed, take the unplaced rooms whose letter with that placed room is that letter; the first non-empty set gives its best; when no A to O link remains, take the best left. The last room left goes last. Example: Tompkins and Moore with areas 2, 1, 1, 2, 1, 2, 2 gives (1-based) 5, 6, 7, 2, 1, 4, 3.
- **May use:** bimRelTcr (WO-04).
- **Files:** `src/js/engine/bim/adjacency-score.js`, `docs/work-orders/v354/v354.test.mjs`
- **Budget:** 39
- **Test:** the cases named `WO-09 ...` in `docs/work-orders/v354/v354.test.mjs`. **Score:** 0+0+0+0+1+0 = 1.

---

## [ ] WO-10 [Cline] `bimCraftSavings(g, n, F, side)`

- **It must:** SPEC 5 WO-10: CRAFT's estimated savings: centroids by bimGridCentroids, the base by bimFlowDistance; each department's area its cell count. For j from 1 to n - 1 and, within it, i from 0 to j - 1, with both centroids present and (equal areas, or touching by sides by bimGridTouch(g, n, false)): saving = base - bimFlowDistance of the centroids with i's and j's swapped. Returns [{a: i, b: j, saving}] in that order. Example: the ALDEP layout with the dummy H gives Table 17.30's 16 pairs (1-2: 60, ..., 4-8: 90).
- **May use:** bimGridCentroids (WO-06), bimFlowDistance (WO-07), bimGridTouch (WO-05).
- **Files:** `src/js/engine/bim/adjacency-score.js`, `docs/work-orders/v354/v354.test.mjs`
- **Budget:** 30
- **Test:** the cases named `WO-10 ...` in `docs/work-orders/v354/v354.test.mjs`. **Score:** 0+0+0+0+1+0 = 1.

---

## [ ] WO-11 [Cline] `bimQapCost(F, D, p)`

- **It must:** SPEC 5 WO-11: the Koopmans-Beckmann cost: the sum over all i and j of F[i][j] D[p[i]][p[j]]. Example: nug12's optimal assignment gives 578.
- **May use:** nothing.
- **Files:** `src/js/engine/bim/adjacency-score.js`, `docs/work-orders/v354/v354.test.mjs`
- **Budget:** 9
- **Test:** the cases named `WO-11 ...` in `docs/work-orders/v354/v354.test.mjs`. **Score:** 0.

---

## [ ] WO-12 [Cline] `bimQapPairwise(F, D, p0)`

- **It must:** SPEC 5 WO-12: best-improvement pairwise exchange from a copy of p0: in each round try every pair i < j swapped, keep the swap with the largest saving above 1e-9 (the first found on ties); stop when none saves. Returns {p, cost}. p0 is not changed. Example: the 4 x 2 cells with Tompkins and Moore's flows stop at 580 from three starts (the exact optimum is 570).
- **May use:** bimQapCost (WO-11).
- **Files:** `src/js/engine/bim/adjacency-score.js`, `docs/work-orders/v354/v354.test.mjs`
- **Budget:** 24
- **Test:** the cases named `WO-12 ...` in `docs/work-orders/v354/v354.test.mjs`. **Score:** 0.

---

## [ ] C-13 [Claude] The wiring

The method, the letters, TCR, the scorecard. The test to tests/unit/; npm run modules; the browser check.

---

## [ ] C-14 [Claude] The records

PIPELINE row 354, the engineering log, Notion.
