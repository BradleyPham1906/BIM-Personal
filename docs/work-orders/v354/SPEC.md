# V354 spec: The adjacency calculation

Research: `docs/research/research-adaptive-layout.md` (part 4.1) and `docs/research/research-adaptive-layout/layout-algorithms.md`; the independent check in `docs/research/research-adaptive-layout/independent-check.md`. The owner's decisions: as the research recommends (part 11 of the note; the owner, 2026-12-12: "as recommended, then write the work orders."; overrule any here). Implementation target: local `main`. Written by Claude, 2026-12-12.

## 1. The decisions this spec follows

- The REL chart's letters A, E, I, O, U, X with their values by method: Muther (A 4, E 3, I 2, O 1, U 0, X -1; his own document, the default), ALDEP (64, 16, 4, 1, 0, -1024) and CORELAP (6 to 1), all selectable (decision 1).
- The programme's relations as letters: required A, forbidden X, desired strength 1, 2, 3 (1 strongest, as V234 keeps it) E, I, O; rejected or other U.
- Scores: TCR per room, the layout score over touching pairs, flow times rectilinear centroid distance (CRAFT, QAP); CORELAP's order and CRAFT's estimated savings as the classic construction and improvement steps.
- Every number tested is published (Goetschalckx's course text reproducing Tompkins and Moore; QAPLIB's nug12).

## 2. What it does for the user

The Programme panel: the adjacency matrix shown as REL letters with the method's values, each room's TCR, and the score of the current layout; a layout's scorecard (V236) gains the adjacency score by the chosen method.

## 3. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/bim/adjacency-score.js` | new, after `js/engine/bim/program-layout.js` in `src/index.html` (header done) | 12 pure functions and the table BIM_REL_SCALES (part 5) | Cline, WO-01 to WO-12 |
| `docs/work-orders/v354/v354.test.mjs` | new | their tests | Claude (done) |
| the app's own files | changed | wiring, the interface, saving and undo | Claude, C-13, C-14 |

## 4. Units

Cells of a department grid (row by row, a department index per cell, null or negative for none); flows and distances as given.

## 5. Functions, `src/js/engine/bim/adjacency-score.js`

ES5. Every function is pure: it never changes what it is given and uses no name from another file. A later function may use an earlier one of this file, as its task says.

- **WO-01 `bimRelValue(letter, scale)`**: with BIM_REL_SCALES just above it ({muther: {A: 4, E: 3, I: 2, O: 1, U: 0, X: -1}, aldep: {A: 64, E: 16, I: 4, O: 1, U: 0, X: -1024}, corelap: {A: 6, E: 5, I: 4, O: 3, U: 2, X: 1}}): the letter's value in the scale (muther when scale is missing); NaN for an unknown scale or a letter that is not an own property (so 'toString' is NaN).
- **WO-02 `bimRelLetter(r)`**: a programme relation as a letter: 'U' when r is missing or r.status is 'rejected'; kind 'required' 'A'; 'forbidden' 'X'; 'desired' with strength 1 'E', 2 'I', 3 'O', other 'U'; any other kind 'U'.
- **WO-03 `bimRelMatrix(ids, relations)`**: an n x n matrix of letters for the ids in order: null on the diagonal, 'U' elsewhere; then for each relation with both ends in ids and different, L = bimRelLetter(r), set on both [a][b] and [b][a] when the cell is 'U', or L is 'X', or (the cell is not 'X' and L comes earlier than it in 'AEIOUX'); a 'U' never replaces a letter. Example: ids [a, b], a desired strength 3 then a desired strength 1 between them gives E.
- **WO-04 `bimRelTcr(M, scale)`**: the total closeness rating of each row: the sum of bimRelValue of every letter off the diagonal. Example: the Tompkins and Moore chart with 'corelap' gives 19, 22, 14, 19, 23, 22, 17.
- **WO-05 `bimGridTouch(g, n, corners)`**: an n x n matrix of 0 and 1: 1 where two different departments (0 to n - 1) occupy neighbouring cells, by sides only, or also by corners when corners is true; cells that are null, negative or n or more are skipped.
- **WO-06 `bimGridCentroids(g, n, side)`**: for each department 0 to n - 1 the centroid of its cells [x, y], a cell's centre at ((column + 0.5) side, (row + 0.5) side); null for a department with no cell; null, negative or out-of-range cells skipped.
- **WO-07 `bimFlowDistance(cent, F)`**: the sum over pairs i < j with both centroids present and F[i][j] not 0 of F[i][j] times the rectilinear distance between the centroids. Example: the ALDEP layout with side 10 gives 8150.
- **WO-08 `bimRelLayoutScore(touch, M, scale)`**: the sum over pairs i < j (i, j < M.length) that touch (touch[i][j] truthy) of bimRelValue(M[i][j], scale). Example: the ALDEP layout's corner touching with 'aldep' gives 130.
- **WO-09 `bimCorelapOrder(M, areas)`**: CORELAP's placement order (indexes): TCR by bimRelTcr(M, 'corelap'); 'better' is a higher TCR, then a larger area, then a lower index. First the best of all. Then while two or more are left: for the letters A, E, I, O in turn and, within a letter, for the placed rooms in the order placed, take the unplaced rooms whose letter with that placed room is that letter; the first non-empty set gives its best; when no A to O link remains, take the best left. The last room left goes last. Example: Tompkins and Moore with areas 2, 1, 1, 2, 1, 2, 2 gives (1-based) 5, 6, 7, 2, 1, 4, 3.
- **WO-10 `bimCraftSavings(g, n, F, side)`**: CRAFT's estimated savings: centroids by bimGridCentroids, the base by bimFlowDistance; each department's area its cell count. For j from 1 to n - 1 and, within it, i from 0 to j - 1, with both centroids present and (equal areas, or touching by sides by bimGridTouch(g, n, false)): saving = base - bimFlowDistance of the centroids with i's and j's swapped. Returns [{a: i, b: j, saving}] in that order. Example: the ALDEP layout with the dummy H gives Table 17.30's 16 pairs (1-2: 60, ..., 4-8: 90).
- **WO-11 `bimQapCost(F, D, p)`**: the Koopmans-Beckmann cost: the sum over all i and j of F[i][j] D[p[i]][p[j]]. Example: nug12's optimal assignment gives 578.
- **WO-12 `bimQapPairwise(F, D, p0)`**: best-improvement pairwise exchange from a copy of p0: in each round try every pair i < j swapped, keep the swap with the largest saving above 1e-9 (the first found on ties); stop when none saves. Returns {p, cost}. p0 is not changed. Example: the 4 x 2 cells with Tompkins and Moore's flows stop at 580 from three starts (the exact optimum is 570).

## 6. Order of the work

WO-01 to WO-12 in order. Then Claude: **C-13** the method chooser (Muther by default) in the Programme panel, the matrix shown as letters with the chosen values, each room's TCR, and V236's scorecard gaining the adjacency score; a CORELAP or ALDEP order offered as the order V236 places in; the test to tests/unit/; npm run modules; **C-14** the records.

## 7. Not in this phase

ALDEP's random selection and serpentine placement as a generator (V236 places rooms); CRAFT's cell exchange of unequal areas (V355 compares alternatives); the MILP search (later, with HiGHS).
