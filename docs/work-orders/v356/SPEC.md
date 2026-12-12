# V356 spec: Live re-dimensioning

Research: `docs/research/research-adaptive-layout.md` (part 4.3) and `docs/research/research-adaptive-layout/layout-algorithms.md`; the independent check in `docs/research/research-adaptive-layout/independent-check.md`. The owner's decisions: as the research recommends (part 11 of the note; the owner, 2026-12-12: "as recommended, then write the work orders."; overrule any here). Implementation target: local `main`. Written by Claude, 2026-12-12.

## 1. The decisions this spec follows

- While the boundary is dragged, the rooms keep their arrangement (each pair's left, right, below or above, and which pairs touch) and only their sizes and positions change, by a linear program; a fresh solve changed the neighbours of 10 to 12 rooms per step, this changes none (decision 3).
- Our own small dense two-phase simplex (Bland's rule), no library (decision 4); HiGHS-js stays for the optional exact search, after its library research.
- Areas by tangent cuts of w h = a at six widths (area error under 3 %), aspect at most 3, touching pairs keep a door's length (1 m) of shared wall; the objective keeps rooms compact (minus mu times the sum of widths and heights).
- When the arrangement no longer fits, the LP says so and the view falls back to a fresh V236 layout, saying it did.

## 2. What it does for the user

Layout view: drag the boundary's edge and the rooms resize live, keeping who is next to whom; past the point where they no longer fit, the view says "the arrangement no longer fits" and offers a fresh layout.

## 3. The pieces

| File | New or changed | What it holds | Built by |
|---|---|---|---|
| `src/js/engine/bim/layout-redim.js` | new, after `js/engine/bim/layout-alternatives.js` in `src/index.html` (header done) | 3 pure functions (part 5) | Cline, WO-01 to WO-03 |
| `docs/work-orders/v356/v356.test.mjs` | new | their tests | Claude (done) |
| the app's own files | changed | wiring, the interface, saving and undo | Claude, C-04, C-05 |

## 4. Units

m and m2; rectangles {id, x, y, w, h}.

## 5. Functions, `src/js/engine/bim/layout-redim.js`

ES5. Every function is pure: it never changes what it is given and uses no name from another file. A later function may use an earlier one of this file, as its task says.

- **WO-01 `bimLpSimplex(c, A, b, ops)`**: maximises c.x subject to rows A[i].x ops[i] b[i] (ops '<=', '>=' or '=') and x >= 0, by a dense two-phase simplex. {status: 'bad input'} unless every row has c.length entries, b[i] is finite and ops[i] is one of the three. A row with b below 0 is multiplied by -1 (its op flipped). Columns: the n variables, a slack per inequality (+1 for <=, -1 for >=), an artificial per >= and = row. Phase 1 maximises minus the sum of the artificials; above 1e-7 left is {status: 'infeasible'}; artificials still in the basis are pivoted out on any non-artificial column with a coefficient above 1e-9. Phase 2 maximises c over the non-artificial columns. Entering column: the first with a reduced cost above 1e-9 (Bland); leaving row: the smallest ratio, ties to the lower basis index; no row: {status: 'unbounded'}; at most 5000 pivots per phase, else that status ('iterations'). Returns {status: 'optimal', x, value}. Example: max 3x + 5y with x <= 4, 2y <= 12, 3x + 2y <= 18 gives 36 at (2, 6).
- **WO-02 `bimRectTopology(rects)`**: for each pair i < j: the four gaps g = [q.x - (p.x + p.w), p.x - (q.x + q.w), q.y - (p.y + p.h), p.y - (q.y + q.h)] for 'L', 'R', 'B', 'T' (p = rects[i], q = rects[j]); rel is the largest (ties to the earlier in that order, more than 1e-9 needed to win); touch is true when that gap is within 1e-6 of 0 and the overlap on the other axis is above 1e-6. Returns [{i, j, rel, touch}].
- **WO-03 `bimRedim(rects, topo, W, H, targets, opts)`**: opts {door (1 unless positive), aspect beta (3 unless positive), mu (1 when not finite)}. Variables per room x, y, w, h (4 i to 4 i + 3). Per room with a = targets[i]: ub = min(sqrt(a beta), W, H), lb = a / sqrt(a beta); {error: 'room ' + i + ' cannot fit'} unless a > 0 and ub >= lb; rows x + w <= W, y + h <= H, lb <= w <= ub, lb <= h <= ub, and for k = 0 to 5 with wk = lb + (ub - lb) k / 5: h + (a / wk^2) w >= 2 a / wk. Per pair in topo: L: x_i + w_i - x_j, R: x_j + w_j - x_i, B: y_i + h_i - y_j, T: y_j + h_j - y_i, '=' 0 when touch else '<=' 0; a touching pair also keeps a door's overlap: for L or R y_i - y_j - h_j <= -door and y_j - y_i - h_i <= -door, for B or T the same in x. Objective: -mu on every w and h, 0 on x and y. bimLpSimplex; infeasible gives {error: 'does not fit with this arrangement'}, another status {error: 'no solution (' + status + ')'}. Returns {rects: [{id, x, y, w, h}]} in the rooms' order.

## 6. Order of the work

WO-01 to WO-03 in order. Then Claude: **C-04** dragging the boundary in the layout view: on drag start, `bimRectTopology` of the current layout; on each move, `bimRedim` with the new W and H (throttled to the frame rate); on "does not fit", the message and a fresh V236 layout offered; the result applied as one undo step on release, keyed by V228; the test to tests/unit/; npm run modules; **C-05** the records.

## 7. Not in this phase

Corridors as rooms with width bounds; daylight edges; non-rectangular boundaries (V357); the MILP search for a better arrangement (later, with HiGHS).
