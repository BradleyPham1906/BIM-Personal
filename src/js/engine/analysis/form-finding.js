

  /* ================= __acad3dV246: Form-finding, the pure part =================
     docs/research/research-physical-world.md and docs/work-orders/v246/SPEC.md. The force density method (Schek 1974) and dynamic relaxation with kinetic damping (Day, Barnes), with their own dense solve. Each function is a work order,
     added below as it is built; none uses another file's names. */

/* WO-01: A X = B, Gaussian elimination with partial pivoting on a copy; null when a pivot is not above 1e-12. */
function bimFfSolve(A, B) {
  var n = A.length, m = n ? B[0].length : 0, M = [], X = [], i, j, k, p, t;
  for (i = 0; i < n; i++) M.push(A[i].slice().concat(B[i]));
  for (k = 0; k < n; k++) {
    p = k;
    for (i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
    if (!(Math.abs(M[p][k]) > 1e-12)) return null;
    t = M[k]; M[k] = M[p]; M[p] = t;
    for (i = k + 1; i < n; i++) {
      t = M[i][k] / M[k][k];
      for (j = k; j < n + m; j++) M[i][j] -= t * M[k][j];
    }
  }
  for (i = n - 1; i >= 0; i--) {
    X[i] = [];
    for (j = 0; j < m; j++) {
      t = M[i][n + j];
      for (k = i + 1; k < n; k++) t -= M[i][k] * X[k][j];
      X[i][j] = t / M[i][i];
    }
  }
  return X;
}

/* audited 2026-12-10: an edge must join two different nodes that exist */
function bimFfEdgesOk(n, E) {
  for (var e = 0; e < E.length; e++) {
    var a = E[e] && E[e][0], b = E[e] && E[e][1];
    if (!(a >= 0 && a < n && b >= 0 && b < n && Math.floor(a) === a && Math.floor(b) === b) || a === b) return false;
  }
  return true;
}

/* WO-02: the force density method (Schek 1974): one linear solve for the free nodes. */
function bimFdm(o) {
  if (!o || !o.xyz || !o.xyz.length || !o.edges || !o.edges.length || !o.q || o.q.length !== o.edges.length) return { error: 'bad input' };
  if (!bimFfEdgesOk(o.xyz.length, o.edges)) return { error: 'bad input' };
  var n = o.xyz.length, E = o.edges, loads = o.loads || [], fixed = o.fixed || [], fx = {}, idx = [], D = [], R = [];
  var xyz = [], lengths = [], forces = [], i, j, e, a, s, t, c, X, L;
  for (i = 0; i < fixed.length; i++) fx[fixed[i]] = true;
  for (i = 0; i < n; i++) {
    idx.push(fx[i] ? -1 : R.length);
    if (!fx[i]) { c = loads[i] || []; R.push([c[0] || 0, c[1] || 0, c[2] || 0]); }
  }
  for (i = 0; i < R.length; i++) { D.push([]); for (j = 0; j < R.length; j++) D[i].push(0); }
  for (e = 0; e < E.length; e++) for (a = 0; a < 2; a++) {
    s = idx[E[e][a]]; t = E[e][1 - a];
    if (s < 0) continue;
    D[s][s] += o.q[e];
    if (idx[t] >= 0) D[s][idx[t]] -= o.q[e];
    else for (c = 0; c < 3; c++) R[s][c] += o.q[e] * o.xyz[t][c];
  }
  X = bimFfSolve(D, R);
  if (!X) return { error: 'singular: a free node has no path to a support, or q is zero' };
  for (i = 0; i < n; i++) xyz.push(idx[i] >= 0 ? X[idx[i]].slice() : o.xyz[i].slice());
  for (e = 0; e < E.length; e++) {
    s = xyz[E[e][0]]; t = xyz[E[e][1]];
    L = Math.sqrt((t[0] - s[0]) * (t[0] - s[0]) + (t[1] - s[1]) * (t[1] - s[1]) + (t[2] - s[2]) * (t[2] - s[2]));
    lengths.push(L); forces.push(o.q[e] * L);
  }
  return { xyz: xyz, lengths: lengths, forces: forces };
}

/* WO-03: dynamic relaxation of springs with kinetic damping; rest length 0 and k = q reach the FDM shape. */
function bimDr(o) {
  if (!o || !o.xyz || !o.xyz.length || !o.edges || !o.k || o.k.length !== o.edges.length || !bimFfEdgesOk(o.xyz.length, o.edges)) return { error: 'bad input' };
  var n = o.xyz.length, E = o.edges, rest = o.rest || [], loads = o.loads || [], fixed = o.fixed || [];
  var tol = isFinite(o.tol) ? o.tol : 1e-9, kmax = o.kmax > 0 ? o.kmax : 10000, fx = {}, free = [];
  var xyz = [], m = [], v = [], R, ke, prev = 0, fresh = true, res = 0, it, i, c, f;
  var resid = function () {
    var r = [], e, a, b, d, L, g, w, h;
    for (a = 0; a < n; a++) { h = loads[a] || []; r.push([h[0] || 0, h[1] || 0, h[2] || 0]); }
    for (e = 0; e < E.length; e++) {
      a = E[e][0]; b = E[e][1];
      if (a === b) continue;
      d = [xyz[b][0] - xyz[a][0], xyz[b][1] - xyz[a][1], xyz[b][2] - xyz[a][2]];
      L = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
      g = L ? o.k[e] * (L - (rest[e] || 0)) / L : o.k[e];
      for (w = 0; w < 3; w++) { r[a][w] += g * d[w]; r[b][w] -= g * d[w]; }
    }
    res = 0;
    for (a = 0; a < free.length; a++) for (w = 0; w < 3; w++) res = Math.max(res, Math.abs(r[free[a]][w]));
    return r;
  };
  for (i = 0; i < fixed.length; i++) fx[fixed[i]] = true;
  for (i = 0; i < n; i++) { xyz.push(o.xyz[i].slice()); m.push(0); v.push([0, 0, 0]); if (!fx[i]) free.push(i); }
  for (i = 0; i < E.length; i++) { m[E[i][0]] += o.k[i] / 2; m[E[i][1]] += o.k[i] / 2; }
  for (i = 0; i < n; i++) if (!m[i]) m[i] = 1;
  R = resid();
  for (it = 1; it <= kmax; it++) {
    ke = 0;
    for (f = 0; f < free.length; f++) for (i = free[f], c = 0; c < 3; c++) {
      v[i][c] = fresh ? R[i][c] / (2 * m[i]) : v[i][c] + R[i][c] / m[i];
      xyz[i][c] += v[i][c]; ke += 0.5 * m[i] * v[i][c] * v[i][c];
    }
    fresh = false;
    if (ke < prev) {
      for (f = 0; f < free.length; f++) for (i = free[f], c = 0; c < 3; c++) {
        xyz[i][c] += -1.5 * v[i][c] + 0.5 * R[i][c] / m[i]; v[i][c] = 0;
      }
      ke = 0; fresh = true;
    }
    prev = ke; R = resid();
    if (res < tol) return { xyz: xyz, iterations: it, residual: res, converged: true };
  }
  return { xyz: xyz, iterations: kmax, residual: res, converged: false };
}
export { bimDr, bimFdm };
