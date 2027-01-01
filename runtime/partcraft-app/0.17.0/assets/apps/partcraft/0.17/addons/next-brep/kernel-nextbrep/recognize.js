/* SPDX-License-Identifier: Apache-2.0 */
/* i18n-ignore-file: cc-kernel-nextbrep is a library; no words for people here. */
/**
 * recognize.js — cc-kernel-nextbrep: which of the contract's five classes a NURBS face is. next.BREP's JSON ABI gives a face's
 * surface as control points only, so the class is worked out here from points and normals sampled on it (the module's own
 * evaluator): a plane, a sphere, or a surface of revolution whose profile is a line (cylinder, cone) or a circle (torus). A class
 * is accepted only when every sample fits it to 1e-9 of the size. DOM-free; imports only its own folder.
 *
 *   recognize(samples: [{ p, n }]) → { type: 'plane'|'cylinder'|'cone'|'sphere'|'torus'|'other', n?, o?, axis?, r?, k?, c?, R?,
 *                                      distance(q) → number (not for 'other') }
 */
import { sub, add, mul, dot, cross, len, unit, dist } from './curves.js';

/** Eigenvalues and vectors of a small symmetric matrix (cyclic Jacobi), smallest first. */
function eigen(A) {
  const n = A.length, M = A.map((r) => r.slice()), V = A.map((_, i) => A.map((__, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += M[i][j] * M[i][j];
    if (off < 1e-30) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(M[p][q]) < 1e-300) continue;
      const th = (M[q][q] - M[p][p]) / (2 * M[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const a = M[k][p], b = M[k][q]; M[k][p] = c * a - s * b; M[k][q] = s * a + c * b; }
      for (let k = 0; k < n; k++) { const a = M[p][k], b = M[q][k]; M[p][k] = c * a - s * b; M[q][k] = s * a + c * b; }
      for (let k = 0; k < n; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b; }
    }
  }
  return M.map((r, i) => ({ value: r[i], vector: V.map((row) => row[i]) })).sort((a, b) => a.value - b.value);
}
function solve(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-12) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((r, i) => r[n] / r[i]);
}
function lsq(rows, rhs) {
  const n = rows[0].length, A = Array.from({ length: n }, () => new Array(n).fill(0)), b = new Array(n).fill(0);
  rows.forEach((r, k) => { for (let i = 0; i < n; i++) { b[i] += r[i] * rhs[k]; for (let j = 0; j < n; j++) A[i][j] += r[i] * r[j]; } });
  return solve(A, b);
}

export function recognize(samples) {
  const S = samples.filter((s) => s.n && s.p);
  if (S.length < 6) return { type: 'other' };
  const mean = mul(S.reduce((a, s) => add(a, s.p), [0, 0, 0]), 1 / S.length);
  const size = Math.max(1e-9, ...S.map((s) => dist(s.p, mean)));
  const tol = 1e-9 * Math.max(1, size);
  // plane
  const n0 = S[0].n;
  if (S.every((s) => dist(s.n, n0) < 1e-9 && Math.abs(dot(sub(s.p, S[0].p), n0)) <= tol)) {
    const o = S[0].p.slice();
    return { type: 'plane', n: n0.slice(), o, distance: (q) => Math.abs(dot(sub(q, o), n0)) };
  }
  // points taken about their mean, so the fits stay well conditioned far from the origin
  const P = S.map((s) => sub(s.p, mean));
  // sphere: p − r n = c  (c, r linear)
  {
    const rows = [], rhs = [];
    S.forEach((s, i) => { for (let k = 0; k < 3; k++) { const row = [0, 0, 0, s.n[k]]; row[k] = 1; rows.push(row); rhs.push(P[i][k]); } });
    const x = lsq(rows, rhs);
    if (x) {
      const c = add([x[0], x[1], x[2]], mean), r = Math.abs(x[3]);
      if (r > 0 && S.every((s) => Math.abs(dist(s.p, c) - r) <= tol)) return { type: 'sphere', c, r, distance: (q) => Math.abs(dist(q, c) - r) };
    }
  }
  // a surface of revolution: every normal line meets the axis. For axis direction a and moment m = o × a:
  // a · (p × n) + m · n = 0, linear in (a, m)
  const A = Array.from({ length: 6 }, () => new Array(6).fill(0));
  S.forEach((s, i) => { const v = [...cross(P[i], s.n), ...s.n].map((x, k) => (k < 3 ? x / size : x)); for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) A[r][c] += v[r] * v[c]; });
  const eg = eigen(A);
  const candidates = [];
  for (const e of eg.slice(0, 3)) {
    if (e.value > 1e-12) break;
    const a = e.vector.slice(0, 3).map((x) => x / size), m = e.vector.slice(3), l = len(a);
    if (l < 1e-9) continue;
    const d = mul(a, 1 / l), o = add(cross(d, mul(m, 1 / l)), mean);
    candidates.push({ o, d });
  }
  // a cylinder has a two-dimensional null space (the axis, and a translation of the normals' plane): its axis is square to every normal
  {
    const B = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (const s of S) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) B[r][c] += s.n[r] * s.n[c];
    const [lo] = eigen(B);
    if (lo.value < 1e-12) {
      const d = unit(lo.vector), u = unit(cross(d, Math.abs(d[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(d, u);
      const rows = [], rhs = [];
      S.forEach((s, i) => { const nu = dot(s.n, u), nv = dot(s.n, v), pu = dot(P[i], u), pv = dot(P[i], v); rows.push([1, 0, nu]); rhs.push(pu); rows.push([0, 1, nv]); rhs.push(pv); });
      const x = lsq(rows, rhs);
      if (x) candidates.unshift({ o: add(mean, add(mul(u, x[0]), mul(v, x[1]))), d });
    }
  }
  for (const { o, d } of candidates) {
    const prof = S.map((s) => { const q = sub(s.p, o), h = dot(q, d); return { h, rho: len(sub(q, mul(d, h))) }; });
    const rhoMean = prof.reduce((a, q) => a + q.rho, 0) / prof.length;
    if (prof.every((q) => Math.abs(q.rho - rhoMean) <= tol)) {
      const r = rhoMean;
      return { type: 'cylinder', axis: { o, d }, r, distance: (q) => { const w = sub(q, o), h = dot(w, d); return Math.abs(len(sub(w, mul(d, h))) - r); } };
    }
    // cone: rho = a + k h
    const line = lsq(prof.map((q) => [1, q.h]), prof.map((q) => q.rho));
    if (line && prof.every((q) => Math.abs(q.rho - line[0] - line[1] * q.h) / Math.hypot(1, line[1]) <= tol) && Math.abs(line[1]) > 1e-9) {
      const [a, k] = line, h0 = -a / k, apex = add(o, mul(d, h0)), dd = k > 0 ? d : mul(d, -1), kk = Math.abs(k);
      return { type: 'cone', axis: { o: apex, d: dd }, k: kk, distance: (q) => { const w = sub(q, apex), h = dot(w, dd); return Math.abs(len(sub(w, mul(dd, h))) - kk * h) / Math.hypot(1, kk); } };
    }
    // torus: (rho, h) on a circle
    const circ = lsq(prof.map((q) => [q.rho, q.h, 1]), prof.map((q) => q.rho * q.rho + q.h * q.h));
    if (circ) {
      const R = circ[0] / 2, hc = circ[1] / 2, r = Math.sqrt(Math.max(0, circ[2] + R * R + hc * hc));
      if (R > 0 && r > 0 && prof.every((q) => Math.abs(Math.hypot(q.rho - R, q.h - hc) - r) <= tol)) {
        const c = add(o, mul(d, hc));
        return { type: 'torus', axis: { o: c, d }, R, r, distance: (q) => { const w = sub(q, c), h = dot(w, d); return Math.abs(Math.hypot(len(sub(w, mul(d, h))) - R, h) - r); } };
      }
    }
  }
  return { type: 'other' };
}
