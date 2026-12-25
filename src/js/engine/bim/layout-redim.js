

  /* ================= __acad3dV356: Live re-dimensioning, the pure part =================
     docs/research/research-adaptive-layout.md and docs/work-orders/v356/SPEC.md. A small two-phase simplex, a layout's arrangement (left, right, below, above, touching), and the linear program that re-sizes the rooms in a new boundary keeping that arrangement. Each function is a work order,
     added below as it is built; none uses another file's names. */

  function bimLpSimplex(c, A, b, ops) {
    var n = c.length, m = A.length, eps = 1e-9, rows = [], basis = [], sense = [];
    var slack = n, artificial, end = n, rhs, i, j, sign, op, status, x, value = 0;
    for (i = 0; i < m; i++) {
      op = ops[i];
      if (!Array.isArray(A[i]) || A[i].length !== n || typeof b[i] !== 'number' || !isFinite(b[i]) ||
          ['<=', '>=', '='].indexOf(op) < 0) return {status: 'bad input'};
      if (b[i] < 0 && op !== '=') op = op === '<=' ? '>=' : '<=';
      sense.push(op);
      if (op !== '=') end++;
    }
    // Columns before end survive phase one. The last column is the right-hand side.
    artificial = end;
    rhs = end + sense.filter(function (s) { return s !== '<='; }).length;
    for (i = 0; i < m; i++) {
      sign = b[i] < 0 ? -1 : 1;
      rows[i] = [];
      for (j = 0; j < rhs; j++) rows[i][j] = j < n ? sign * A[i][j] : 0;
      rows[i][rhs] = Math.abs(b[i]);
      basis[i] = sense[i] === '<=' ? slack : artificial++;
      if (sense[i] !== '=') rows[i][slack++] = sense[i] === '<=' ? 1 : -1;
      rows[i][basis[i]] = 1;
    }
    function eliminate(row, pivotRow, col) {
      var factor = row[col], k;
      if (!factor) return;
      for (k = 0; k <= rhs; k++) row[k] -= factor * pivotRow[k];
      row[col] = 0;
    }
    function pivot(r, col) {
      var row = rows[r], divisor = row[col], k;
      for (k = 0; k <= rhs; k++) row[k] /= divisor;
      for (k = 0; k < m; k++) if (k !== r) eliminate(rows[k], row, col);
      basis[r] = col;
    }
    function solve(first) {
      var limit = first ? rhs : end, cost = [], col, r, leave, ratio, best, count = 0;
      for (col = 0; col <= rhs; col++) {
        cost[col] = first ? (col >= end && col < rhs ? -1 : 0) : (col < n ? c[col] : 0);
      }
      for (r = 0; r < m; r++) eliminate(cost, rows[r], basis[r]);
      while (true) {
        for (col = 0; col < limit && cost[col] <= eps; col++) {}
        if (col === limit) return 'optimal';
        leave = -1;
        for (r = 0; r < m; r++) {
          if (rows[r][col] <= eps) continue;
          ratio = rows[r][rhs] / rows[r][col];
          if (leave < 0 || ratio < best || (ratio === best && basis[r] < basis[leave])) {
            best = ratio;
            leave = r;
          }
        }
        if (leave < 0) return 'unbounded';
        if (count++ >= 5000) return 'iterations';
        pivot(leave, col);
        eliminate(cost, rows[leave], col);
      }
    }
    status = solve(true);
    if (status !== 'optimal') return {status: status};
    for (i = 0; i < m; i++) if (basis[i] >= end) value += rows[i][rhs];
    if (value > 1e-7) return {status: 'infeasible'};
    for (i = 0; i < m; i++) {
      if (basis[i] < end) continue;
      rows[i][rhs] = 0;
      for (j = 0; j < end; j++) {
        if (Math.abs(rows[i][j]) > eps) {
          pivot(i, j);
          break;
        }
      }
    }
    status = solve(false);
    if (status !== 'optimal') return {status: status};
    x = c.map(function () { return 0; });
    for (i = 0; i < m; i++) if (basis[i] < n) x[basis[i]] = rows[i][rhs];
    value = x.reduce(function (sum, v, k) { return sum + v * c[k]; }, 0);
    return {status: 'optimal', x: x, value: value};
  }

  function bimRectTopology(rects) {
    var result = [];
    rects.forEach(function (p, i) {
      var j, q, gaps, axis, k, overlap;
      for (j = i + 1; j < rects.length; j++) {
        q = rects[j];
        gaps = [q.x - (p.x + p.w), p.x - (q.x + q.w), q.y - (p.y + p.h), p.y - (q.y + q.h)];
        axis = 0;
        for (k = 1; k < 4; k++) if (gaps[k] > gaps[axis] + 1e-9) axis = k;
        overlap = axis < 2 ? Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y) :
          Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x);
        result.push({i: i, j: j, rel: 'LRBT'[axis], touch: Math.abs(gaps[axis]) <= 1e-6 && overlap > 1e-6});
      }
    });
    return result;
  }

  function bimRedim(rects, topo, W, H, targets, opts) {
    var c = [], A = [], b = [], ops = [], i, a, span, lb, ub, w, k, t, solution;
    opts = opts || {};
    var door = opts.door > 0 ? opts.door : 1, beta = opts.beta > 0 ? opts.beta : 3;
    var mu = typeof opts.mu === 'number' && isFinite(opts.mu) ? opts.mu : 1;
    function row(op, bound, terms) {
      var values = c.map(function () { return 0; }), j;
      for (j = 0; j < terms.length; j += 2) values[terms[j]] = terms[j + 1];
      A.push(values);
      b.push(bound);
      ops.push(op);
    }
    for (i = 0; i < rects.length; i++) c.push(0, 0, -mu, -mu);
    for (i = 0; i < rects.length; i++) {
      a = targets[i];
      span = Math.sqrt(a * beta);
      lb = a / span;
      ub = Math.min(span, W, H);
      if (!(a > 0 && ub >= lb)) return {error: 'room ' + i + ' cannot fit'};
      t = 4 * i;
      row('<=', W, [t, 1, t + 2, 1]);
      row('<=', H, [t + 1, 1, t + 3, 1]);
      row('>=', lb, [t + 2, 1]);
      row('<=', ub, [t + 2, 1]);
      row('>=', lb, [t + 3, 1]);
      row('<=', ub, [t + 3, 1]);
      // Six tangent cuts approximate the minimum area curve h = a / w.
      for (k = 0; k <= 5; k++) {
        w = lb + (ub - lb) * k / 5;
        row('>=', 2 * a / w, [t + 3, 1, t + 2, a / (w * w)]);
      }
    }
    topo.forEach(function (pair) {
      var axis = pair.rel === 'L' || pair.rel === 'R' ? 0 : 1;
      var reverse = pair.rel === 'R' || pair.rel === 'T';
      var p = 4 * (reverse ? pair.j : pair.i), q = 4 * (reverse ? pair.i : pair.j);
      row(pair.touch ? '=' : '<=', 0, [p + axis, 1, p + axis + 2, 1, q + axis, -1]);
      if (pair.touch) {
        p += 1 - axis;
        q += 1 - axis;
        row('<=', -door, [p, 1, q, -1, q + 2, -1]);
        row('<=', -door, [q, 1, p, -1, p + 2, -1]);
      }
    });
    solution = bimLpSimplex(c, A, b, ops);
    if (solution.status === 'infeasible') return {error: 'does not fit with this arrangement'};
    if (solution.status !== 'optimal') return {error: 'no solution (' + solution.status + ')'};
    return {rects: rects.map(function (r, index) {
      var x = solution.x, j = 4 * index;
      return {id: r.id, x: x[j], y: x[j + 1], w: x[j + 2], h: x[j + 3]};
    })};
  }
export { bimRectTopology, bimRedim };
