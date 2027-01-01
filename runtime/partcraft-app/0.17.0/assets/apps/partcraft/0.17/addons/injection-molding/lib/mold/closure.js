/* SPDX-License-Identifier: Apache-2.0 */
/**
 * closure.js - an orthotropic closure for the fourth-order fiber orientation tensor (lane INT). Own code from published relations.
 *
 * The closure: for a second-order tensor A with principal values l1 >= l2 >= l3 (sum 1) take the Bingham orientation distribution
 *   psi(p) = exp(b1 p1^2 + b2 p2^2 + b3 p3^2) / Z      (b3 = 0: only the differences count since |p| = 1)
 * whose second moments equal A, and return its fourth moments A4_ijkl = <p_i p_j p_k p_l>. The result is orthotropic (symmetric about the
 * principal planes of A), has the exact contraction A4_ijkk = A_ij, equals the exact linear closure for the isotropic state and the exact
 * quadratic closure for the aligned state. (Bingham 1974; use as a closure: Jackson, Advani and Tucker 1991, Chung and Kwon 2001: the
 * "natural" closure family. Written here from the definition: moments by Gauss-Legendre x uniform quadrature on the sphere, the parameters b by
 * Newton iteration with the covariance of p_i^2 as Jacobian, a table over (l1, s) with bilinear interpolation so one closure call costs a few
 * hundred flops.) The table is built once, on first use.
 *
 *   binghamMoments(b1, b2, nGauss) -> { l:[3], a4:[a1111,a2222,a3333,a1122,a1133,a2233] }     exact quadrature of the distribution
 *   closureTable() -> table                                                                    the interpolation table
 *   a4Orthotropic(A) -> Float64Array(81)  A4 (row-major i,j,k,l) in the frame of A                A = 9 entries, symmetric, trace 1
 *   eigenSystem(A) -> { values:[3] descending, vectors: 3 columns as [v1, v2, v3] }
 */

/** Eigenvalues (descending) and unit eigenvectors of a symmetric 3x3 by Jacobi rotations. */
export function eigenSystem(A) {
  const a = [A.slice(0, 3), A.slice(3, 6), A.slice(6, 9)], v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let sweep = 0; sweep < 60; sweep++) {
    const off = Math.abs(a[0][1]) + Math.abs(a[0][2]) + Math.abs(a[1][2]);
    if (off < 1e-16) break;
    for (let p = 0; p < 2; p++) for (let q = p + 1; q < 3; q++) {
      if (Math.abs(a[p][q]) < 1e-300) continue;
      const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < 3; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < 3; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < 3; k++) { const x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  const idx = [0, 1, 2].sort((x, y) => a[y][y] - a[x][x]);
  return { values: idx.map((i) => a[i][i]), vectors: idx.map((i) => [v[0][i], v[1][i], v[2][i]]) };
}

// quadrature on the sphere: Gauss-Legendre in cos(theta) x uniform in phi
function gaussLegendre(n) {
  const x = new Float64Array(n), w = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let z = Math.cos(Math.PI * (i + 0.75) / (n + 0.5)), pp = 0;
    for (let it = 0; it < 100; it++) {
      let p1 = 1, p2 = 0; for (let j = 1; j <= n; j++) { const p3 = p2; p2 = p1; p1 = ((2 * j - 1) * z * p2 - (j - 1) * p3) / j; }
      pp = n * (z * p1 - p2) / (z * z - 1); const dz = p1 / pp; z -= dz; if (Math.abs(dz) < 1e-15) break;
    }
    x[i] = z; w[i] = 2 / ((1 - z * z) * pp * pp);
  }
  return { x, w };
}
const QUAD = {};
function sphere(nG) {
  if (QUAD[nG]) return QUAD[nG];
  const g = gaussLegendre(nG), nPhi = 2 * nG, pts = [];
  for (let i = 0; i < nG; i++) for (let j = 0; j < nPhi; j++) {
    const c = g.x[i], s = Math.sqrt(1 - c * c), ph = 2 * Math.PI * (j + 0.5) / nPhi;
    pts.push([c, s * Math.cos(ph), s * Math.sin(ph), g.w[i] * 2 * Math.PI / nPhi / (4 * Math.PI)]);    // polar axis = principal axis 1, where the distribution peaks; weights sum to 1
  }
  return (QUAD[nG] = pts);
}

/** Moments of the Bingham distribution exp(b1 p1^2 + b2 p2^2): second moments l, fourth moments [1111, 2222, 3333, 1122, 1133, 2233], and the covariance of p_i^2. */
export function binghamMoments(b1, b2, nGauss = 36) {
  const P = sphere(nGauss);
  let Z = 0; const m2 = [0, 0, 0], m4 = [0, 0, 0, 0, 0, 0];
  const shift = Math.max(b1, b2, 0);
  for (const [x, y, z, w] of P) {
    const x2 = x * x, y2 = y * y, z2 = z * z, f = w * Math.exp(b1 * x2 + b2 * y2 - shift);
    Z += f; m2[0] += f * x2; m2[1] += f * y2; m2[2] += f * z2;
    m4[0] += f * x2 * x2; m4[1] += f * y2 * y2; m4[2] += f * z2 * z2; m4[3] += f * x2 * y2; m4[4] += f * x2 * z2; m4[5] += f * y2 * z2;
  }
  const l = m2.map((v) => v / Z), a4 = m4.map((v) => v / Z);
  const cov = [[a4[0] - l[0] * l[0], a4[3] - l[0] * l[1]], [a4[3] - l[0] * l[1], a4[1] - l[1] * l[1]]];
  return { l, a4, cov };
}

/** Find (b1, b2) so that the second moments are (l1, l2). Damped Newton, b clamped to [0, 80]. */
export function fitBingham(l1, l2) {
  let b1 = 0, b2 = 0, last = null;
  for (let it = 0; it < 60; it++) {
    const M = binghamMoments(b1, b2), r1 = M.l[0] - l1, r2 = M.l[1] - l2;
    last = M;
    if (Math.abs(r1) < 1e-11 && Math.abs(r2) < 1e-11) break;
    const J = M.cov, det = J[0][0] * J[1][1] - J[0][1] * J[1][0];
    if (!(Math.abs(det) > 1e-300)) break;
    let d1 = (J[1][1] * r1 - J[0][1] * r2) / det, d2 = (-J[1][0] * r1 + J[0][0] * r2) / det;
    const big = Math.max(Math.abs(d1), Math.abs(d2)); if (big > 6) { d1 *= 6 / big; d2 *= 6 / big; }
    b1 = Math.min(80, Math.max(-80, b1 - d1)); b2 = Math.min(80, Math.max(-80, b2 - d2));
  }
  return { b1, b2, M: binghamMoments(b1, b2), last };
}

let TABLE = null;
const NL = 40, NS = 13, LMAX = 0.99;
/** Table over u = l1 in [1/3, LMAX] and s' in [0, 1] (s = (l2 - l3)/(1 - l1) scaled to its allowed range). Values: 6 principal fourth moments. */
export function closureTable() {
  if (TABLE) return TABLE;
  const us = [], vals = [];
  for (let i = 0; i < NL; i++) us.push(1 / 3 + (LMAX - 1 / 3) * (1 - Math.pow(1 - i / (NL - 1), 2)));   // denser toward the aligned end, where the tensor changes fastest
  for (const u of us) {
    const smax = Math.min(1, 2 * u / (1 - u) - 1), row = [];
    for (let j = 0; j < NS; j++) {
      const sp = j / (NS - 1), s = sp * smax, l2 = (1 - u) * (1 + s) / 2, l3 = (1 - u) * (1 - s) / 2;
      const f = fitBingham(u, Math.max(l2, l3 + 1e-9));
      row.push(f.M.a4);
    }
    vals.push(row);
  }
  return (TABLE = { us, vals });
}

/** Principal-frame fourth moments [1111, 2222, 3333, 1122, 1133, 2233] for principal values l (descending, sum 1). */
export function principalFourth(l) {
  const T = closureTable(), u = Math.min(Math.max(l[0], T.us[0]), LMAX);
  if (l[0] > LMAX) return [l[0] * l[0] + 0, l[1] * l[1], l[2] * l[2], l[0] * l[1], l[0] * l[2], l[1] * l[2]].map((v, i) => (i < 3 ? v : v));   // aligned limit: exact quadratic closure
  let i0 = 0; while (i0 + 2 < T.us.length && T.us[i0 + 1] < u) i0++;
  const tu = (u - T.us[i0]) / (T.us[i0 + 1] - T.us[i0]);
  const sOf = (uu) => { const smax = Math.min(1, 2 * uu / (1 - uu) - 1); return smax > 1e-12 ? Math.min(1, Math.max(0, ((l[1] - l[2]) / (1 - l[0])) / smax)) : 0; };
  const out = new Array(6).fill(0);
  for (const [ii, wu] of [[i0, 1 - tu], [i0 + 1, tu]]) {
    const sp = sOf(T.us[ii]) * (NS - 1), j0 = Math.min(NS - 2, Math.floor(sp)), ts = sp - j0;
    for (let c = 0; c < 6; c++) out[c] += wu * ((1 - ts) * T.vals[ii][j0][c] + ts * T.vals[ii][j0 + 1][c]);
  }
  // restore the exact normalization A4_aakk = l_a after interpolation: least-change projection onto the three linear constraints
  const r = [out[0] + out[3] + out[4] - l[0], out[1] + out[3] + out[5] - l[1], out[2] + out[4] + out[5] - l[2]];
  // (M M^T)^-1 for M M^T = [[3,1,1],[1,3,1],[1,1,3]] is (1/10) [[4,-1,-1],[-1,4,-1],[-1,-1,4]] ... solved by the closed form below
  const y = [(4 * r[0] - r[1] - r[2]) / 10, (4 * r[1] - r[0] - r[2]) / 10, (4 * r[2] - r[0] - r[1]) / 10];
  out[0] -= y[0]; out[1] -= y[1]; out[2] -= y[2]; out[3] -= y[0] + y[1]; out[4] -= y[0] + y[2]; out[5] -= y[1] + y[2];
  return out;
}

/** A4 (81 entries, index ((i*3+j)*3+k)*3+l) of the orthotropic closure for the second-order tensor A (9 entries). */
export function a4Orthotropic(A) {
  const { values: l, vectors: v } = eigenSystem(A), p = principalFourth(l), out = new Float64Array(81);
  // principal-frame components: A_aaaa = p[0..2]; A_aabb = p[3] (12), p[4] (13), p[5] (23)
  const pair = { '0,1': p[3], '0,2': p[4], '1,2': p[5] };
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) for (let m = 0; m < 3; m++) {
    let s = 0;
    for (let a = 0; a < 3; a++) s += p[a] * v[a][i] * v[a][j] * v[a][k] * v[a][m];
    for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) {
      const q = pair[a + ',' + b], x = v[a], y = v[b];
      s += q * (x[i] * x[j] * y[k] * y[m] + x[i] * y[j] * x[k] * y[m] + x[i] * y[j] * y[k] * x[m] + y[i] * y[j] * x[k] * x[m] + y[i] * x[j] * y[k] * x[m] + y[i] * x[j] * x[k] * y[m]);
    }
    out[((i * 3 + j) * 3 + k) * 3 + m] = s;
  }
  return out;
}
