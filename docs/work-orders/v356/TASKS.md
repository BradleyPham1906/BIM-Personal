# V356 work orders: Live re-dimensioning

Spec: `SPEC.md` in this folder (part 5 has every function in full). Implementation target: local `main`.
One task at a time, top to bottom. `[ ]` open, `[x]` done (its tests pass), `[skipped]` left for Claude.

Every `[Cline]` task: add one function (and any table its task names, just above it) to `src/js/engine/bim/layout-redim.js`, below the
file's header comment, and change nothing else: not another file, not the `import`/`export` lines, not
`canvas_v10.html`. ES5 only: `var`, `function`; no `let`, `const`, arrow functions, classes or template strings.
Use only the names listed; never a name from another file. Implement the whole function; never a placeholder.

The tests are in `docs/work-orders/v356/v356.test.mjs`, outside `npm test` while the orders are open, so main stays green. After each task:

    node --test --test-name-pattern="WO-01" docs/work-orders/v356/v356.test.mjs
    node --check src/js/engine/bim/layout-redim.js
    npm test

Nothing calls these functions until Claude's first task after them. Scores are from `../ROUTING.md`.

---

## [ ] WO-01 [Cline] `bimLpSimplex(c, A, b, ops)`

- **It must:** SPEC 5 WO-01: maximises c.x subject to rows A[i].x ops[i] b[i] (ops '<=', '>=' or '=') and x >= 0, by a dense two-phase simplex. {status: 'bad input'} unless every row has c.length entries, b[i] is finite and ops[i] is one of the three. A row with b below 0 is multiplied by -1 (its op flipped). Columns: the n variables, a slack per inequality (+1 for <=, -1 for >=), an artificial per >= and = row. Phase 1 maximises minus the sum of the artificials; above 1e-7 left is {status: 'infeasible'}; artificials still in the basis are pivoted out on any non-artificial column with a coefficient above 1e-9. Phase 2 maximises c over the non-artificial columns. Entering column: the first with a reduced cost above 1e-9 (Bland); leaving row: the smallest ratio, ties to the lower basis index; no row: {status: 'unbounded'}; at most 5000 pivots per phase, else that status ('iterations'). Returns {status: 'optimal', x, value}. Example: max 3x + 5y with x <= 4, 2y <= 12, 3x + 2y <= 18 gives 36 at (2, 6).
- **May use:** nothing.
- **Files:** `src/js/engine/bim/layout-redim.js`, `docs/work-orders/v356/v356.test.mjs`
- **Budget:** 90
- **Test:** the cases named `WO-01 ...` in `docs/work-orders/v356/v356.test.mjs`. **Score:** 0+1+0+0+2+0 = 3.

---

## [ ] WO-02 [Cline] `bimRectTopology(rects)`

- **It must:** SPEC 5 WO-02: for each pair i < j: the four gaps g = [q.x - (p.x + p.w), p.x - (q.x + q.w), q.y - (p.y + p.h), p.y - (q.y + q.h)] for 'L', 'R', 'B', 'T' (p = rects[i], q = rects[j]); rel is the largest (ties to the earlier in that order, more than 1e-9 needed to win); touch is true when that gap is within 1e-6 of 0 and the overlap on the other axis is above 1e-6. Returns [{i, j, rel, touch}].
- **May use:** nothing.
- **Files:** `src/js/engine/bim/layout-redim.js`, `docs/work-orders/v356/v356.test.mjs`
- **Budget:** 21
- **Test:** the cases named `WO-02 ...` in `docs/work-orders/v356/v356.test.mjs`. **Score:** 0.

---

## [ ] WO-03 [Cline] `bimRedim(rects, topo, W, H, targets, opts)`

- **It must:** SPEC 5 WO-03: opts {door (1 unless positive), aspect beta (3 unless positive), mu (1 when not finite)}. Variables per room x, y, w, h (4 i to 4 i + 3). Per room with a = targets[i]: ub = min(sqrt(a beta), W, H), lb = a / sqrt(a beta); {error: 'room ' + i + ' cannot fit'} unless a > 0 and ub >= lb; rows x + w <= W, y + h <= H, lb <= w <= ub, lb <= h <= ub, and for k = 0 to 5 with wk = lb + (ub - lb) k / 5: h + (a / wk^2) w >= 2 a / wk. Per pair in topo: L: x_i + w_i - x_j, R: x_j + w_j - x_i, B: y_i + h_i - y_j, T: y_j + h_j - y_i, '=' 0 when touch else '<=' 0; a touching pair also keeps a door's overlap: for L or R y_i - y_j - h_j <= -door and y_j - y_i - h_i <= -door, for B or T the same in x. Objective: -mu on every w and h, 0 on x and y. bimLpSimplex; infeasible gives {error: 'does not fit with this arrangement'}, another status {error: 'no solution (' + status + ')'}. Returns {rects: [{id, x, y, w, h}]} in the rooms' order.
- **May use:** bimLpSimplex (WO-01).
- **Files:** `src/js/engine/bim/layout-redim.js`, `docs/work-orders/v356/v356.test.mjs`
- **Budget:** 68
- **Test:** the cases named `WO-03 ...` in `docs/work-orders/v356/v356.test.mjs`. **Score:** 0+1+0+0+2+0 = 3.

---

## [ ] C-04 [Claude] The wiring

Live dragging with the arrangement kept, and the fall back. The test to tests/unit/; npm run modules; the browser check.

---

## [ ] C-05 [Claude] The records

PIPELINE row 356, the engineering log, Notion.
