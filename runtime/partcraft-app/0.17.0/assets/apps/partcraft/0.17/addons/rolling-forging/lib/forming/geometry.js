/* SPDX-License-Identifier: Apache-2.0 */
/**
 * geometry.js - part geometry for Rolling and Forging (lane B). DOM-free, own code, SI units (m).
 *
 *   measure({ positions, indices }, { axis, parting, slices, cell, scale, normal }) -> Geom (spec 5.2)
 *   sectionArea(mesh, axis, x, { scale }) -> m2          x = coordinate along the axis
 *   principalAxis(mesh) -> [3]                            direction of greatest volume spread
 *
 * positions: flat xyz (array or typed array); indices: flat triangle list, closed surface. scale multiplies positions (1e-3 for mm).
 * Methods: volume = divergence sum; A(x) = signed area of the plane cut, each segment oriented by its triangle; projected area and
 * outline perimeter = silhouette on the plane normal to the die stroke, sampled on a grid of cell size `cell` with every crossing
 * located by bisection (holes or gaps narrower than one cell are not seen).
 * Geom.x is measured from the start of the part along the axis (0 .. length); stations are slab centers.
 * The die stroke (normal of the parting plane) defaults to the shorter of the two directions across the axis.
 */

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]); if (!(l > 0)) throw new Error('geometry: zero direction'); return [a[0] / l, a[1] / l, a[2] / l]; };
const AXES = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };

function prepare(mesh, scale = 1) {
  const P = mesh && mesh.positions, I = mesh && mesh.indices;
  if (!P || !I || P.length < 9 || I.length < 12 || I.length % 3) throw new Error('geometry: the mesh needs a closed triangle surface');
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  const X = new Float64Array(P.length);
  for (let i = 0; i < P.length; i++) {
    const v = P[i] * scale;
    if (!Number.isFinite(v)) throw new Error('geometry: a coordinate is not a number');
    X[i] = v;
  }
  for (let i = 0; i < I.length; i++) {
    const k = 3 * I[i];
    if (!(k >= 0 && k + 2 < X.length)) throw new Error('geometry: a triangle index is out of range');
    for (let d = 0; d < 3; d++) { if (X[k + d] < min[d]) min[d] = X[k + d]; if (X[k + d] > max[d]) max[d] = X[k + d]; }
  }
  // work about the box center so that sums keep their digits
  const c = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
  for (let i = 0; i < X.length; i++) X[i] -= c[i % 3];
  return { X, I, min, max, c, nt: I.length / 3 };
}

const vert = (m, i) => { const k = 3 * m.I[i]; return [m.X[k], m.X[k + 1], m.X[k + 2]]; };

/** Signed volume, first moments and second moments about the working origin. */
function moments(m) {
  let V = 0; const S = [0, 0, 0], C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let t = 0; t < m.nt; t++) {
    const a = vert(m, 3 * t), b = vert(m, 3 * t + 1), c = vert(m, 3 * t + 2);
    const v = dot(a, cross(b, c)) / 6;
    V += v;
    for (let i = 0; i < 3; i++) {
      const si = a[i] + b[i] + c[i];
      S[i] += v * si / 4;
      for (let j = 0; j < 3; j++) C[i][j] += v / 20 * (a[i] * a[j] + b[i] * b[j] + c[i] * c[j] + si * (a[j] + b[j] + c[j]));
    }
  }
  return { V, S, C };
}

/** Jacobi eigenvalues of a symmetric 3x3 matrix -> [{ value, vector }] largest first. */
function eigen3(A) {
  const a = A.map((r) => r.slice()), v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let sweep = 0; sweep < 30; sweep++) {
    for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
      if (Math.abs(a[p][q]) < 1e-300) continue;
      const th = 0.5 * Math.atan2(2 * a[p][q], a[q][q] - a[p][p]), cs = Math.cos(th), sn = Math.sin(th);
      for (let k = 0; k < 3; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = cs * x - sn * y; a[k][q] = sn * x + cs * y; }
      for (let k = 0; k < 3; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = cs * x - sn * y; a[q][k] = sn * x + cs * y; }
      for (let k = 0; k < 3; k++) { const x = v[k][p], y = v[k][q]; v[k][p] = cs * x - sn * y; v[k][q] = sn * x + cs * y; }
    }
  }
  return [0, 1, 2].map((i) => ({ value: a[i][i], vector: [v[0][i], v[1][i], v[2][i]] })).sort((p, q) => q.value - p.value);
}

function autoAxis(m) {
  const { V, S, C } = moments(m);
  const ext = [m.max[0] - m.min[0], m.max[1] - m.min[1], m.max[2] - m.min[2]];
  const longest = () => { let k = 0; for (let d = 1; d < 3; d++) if (ext[d] > ext[k] * (1 + 1e-9)) k = d; return AXES['xyz'[k]].slice(); };
  if (!(Math.abs(V) > 0)) return longest();
  const cov = C.map((r, i) => r.map((x, j) => x / V - S[i] * S[j] / (V * V)));
  const e = eigen3(cov);
  // a round or square section (two equal spreads) has no single axis: take the longest box direction
  if (!(e[0].value - e[1].value > 0.02 * Math.abs(e[0].value))) return longest();
  let v = unit(e[0].vector);
  for (let d = 0; d < 3; d++) if (Math.abs(v[d]) > Math.cos(2 * Math.PI / 180)) return AXES['xyz'[d]].slice();
  const big = v.map(Math.abs).indexOf(Math.max(...v.map(Math.abs)));
  if (v[big] < 0) v = [-v[0], -v[1], -v[2]];
  return v;
}

export function principalAxis(mesh) { return autoAxis(prepare(mesh)); }

const toDir = (m, axis) => {
  if (axis == null || axis === 'auto') return autoAxis(m);
  if (typeof axis === 'string') { if (!AXES[axis]) throw new Error('geometry: unknown axis ' + axis); return AXES[axis].slice(); }
  return unit(axis);
};

/** Two unit vectors across the axis; for a coordinate axis they are the other two coordinate axes, in order. */
function transverse(a) {
  const k = a.findIndex((x) => Math.abs(x) === 1);
  if (k >= 0) return [AXES['xyz'[k === 0 ? 1 : 0]].slice(), AXES['xyz'[k === 2 ? 1 : 2]].slice()];
  const seed = Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0];
  const e2 = unit(sub(seed, a.map((x) => x * dot(seed, a)))), e1 = unit(cross(e2, a));
  return [e1, e2];
}

function extentAlong(m, d) {
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < m.I.length; i++) { const s = dot(vert(m, i), d); if (s < lo) lo = s; if (s > hi) hi = s; }
  return [lo, hi];
}

/** Cut segments of the surface with the plane a . p = s -> [[p, q], ...] oriented so that the outward normal is to the right. */
function cut(m, a, s) {
  const segs = [];
  for (let t = 0; t < m.nt; t++) {
    const p = [vert(m, 3 * t), vert(m, 3 * t + 1), vert(m, 3 * t + 2)];
    const d = p.map((q) => dot(q, a) - s);
    const up = d.map((x) => x >= 0);
    if (up[0] === up[1] && up[1] === up[2]) continue;
    const pts = [];
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      if (up[i] === up[j]) continue;
      const f = d[i] / (d[i] - d[j]);
      pts.push([p[i][0] + f * (p[j][0] - p[i][0]), p[i][1] + f * (p[j][1] - p[i][1]), p[i][2] + f * (p[j][2] - p[i][2])]);
    }
    const n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    if (dot(sub(pts[1], pts[0]), cross(a, n)) < 0) pts.reverse();
    segs.push(pts);
  }
  return segs;
}

const areaOf = (segs, a) => { let A = 0; for (const [p, q] of segs) A += dot(cross(p, q), a); return A / 2; };

export function sectionArea(mesh, axis, x, opts = {}) {
  const m = prepare(mesh, opts.scale ?? 1), a = toDir(m, axis);
  const sign = moments(m).V < 0 ? -1 : 1;
  return Math.max(0, sign * areaOf(cut(m, a, x - dot(m.c, a)), a));
}

/** Area and outline length of the union of the projected triangles. */
function silhouette(m, e1, e2, cell) {
  const P = new Float64Array(2 * m.I.length);
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
  for (let i = 0; i < m.I.length; i++) {
    const p = vert(m, i), u = dot(p, e1), v = dot(p, e2);
    P[2 * i] = u; P[2 * i + 1] = v;
    u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
  }
  let h = cell > 0 ? cell : Math.max(u1 - u0, v1 - v0) / 400;
  h = Math.max(h, Math.max(u1 - u0, v1 - v0) / 1500);
  // samples are shifted by an odd fraction of a cell so that they do not sit on mesh edges
  const gu = u0 - h * 1.3183, gv = v0 - h * 1.2719;
  const nu = Math.ceil((u1 - gu) / h) + 3, nv = Math.ceil((v1 - gv) / h) + 3;
  const bins = Array.from({ length: nu * nv }, () => null);
  for (let t = 0; t < m.nt; t++) {
    const o = 6 * t;
    const det = (P[o + 2] - P[o]) * (P[o + 5] - P[o + 1]) - (P[o + 4] - P[o]) * (P[o + 3] - P[o + 1]);
    if (Math.abs(det) < 1e-12 * h * h) continue;                                  // seen edge-on
    const i0 = Math.max(0, Math.floor((Math.min(P[o], P[o + 2], P[o + 4]) - gu) / h)), i1 = Math.min(nu - 1, Math.floor((Math.max(P[o], P[o + 2], P[o + 4]) - gu) / h));
    const j0 = Math.max(0, Math.floor((Math.min(P[o + 1], P[o + 3], P[o + 5]) - gv) / h)), j1 = Math.min(nv - 1, Math.floor((Math.max(P[o + 1], P[o + 3], P[o + 5]) - gv) / h));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) (bins[j * nu + i] || (bins[j * nu + i] = [])).push(t);
  }
  const tol = 1e-9 * h * h;
  const inside = (u, v) => {
    const i = Math.floor((u - gu) / h), j = Math.floor((v - gv) / h);
    const list = i >= 0 && j >= 0 && i < nu && j < nv ? bins[j * nu + i] : null;
    if (!list) return false;
    for (const t of list) {
      const o = 6 * t;
      const a = (P[o + 2] - P[o]) * (v - P[o + 1]) - (P[o + 3] - P[o + 1]) * (u - P[o]);
      const b = (P[o + 4] - P[o + 2]) * (v - P[o + 3]) - (P[o + 5] - P[o + 3]) * (u - P[o + 2]);
      const c = (P[o] - P[o + 4]) * (v - P[o + 5]) - (P[o + 1] - P[o + 5]) * (u - P[o + 4]);
      if ((a >= -tol && b >= -tol && c >= -tol) || (a <= tol && b <= tol && c <= tol)) return true;
    }
    return false;
  };
  const S = new Uint8Array(nu * nv);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) S[j * nu + i] = inside(gu + i * h, gv + j * h) ? 1 : 0;
  const cache = new Map();
  const crossing = (ka, a, kb, b) => {                                             // a inside, b outside
    const key = ka < kb ? ka * S.length + kb : kb * S.length + ka;
    let p = cache.get(key);
    if (p) return p;
    let lo = a, hi = b;
    for (let n = 0; n < 24; n++) { const mid = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2]; if (inside(mid[0], mid[1])) lo = mid; else hi = mid; }
    p = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2];
    cache.set(key, p);
    return p;
  };
  let area = 0, perim = 0;
  for (let j = 0; j + 1 < nv; j++) for (let i = 0; i + 1 < nu; i++) {
    const k = [j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i];
    const s = k.map((n) => S[n]);
    const n = s[0] + s[1] + s[2] + s[3];
    if (!n) continue;
    if (n === 4) { area += h * h; continue; }
    const c = [[gu + i * h, gv + j * h], [gu + (i + 1) * h, gv + j * h], [gu + (i + 1) * h, gv + (j + 1) * h], [gu + i * h, gv + (j + 1) * h]];
    const poly = [];                                                               // counterclockwise: corners inside and crossings
    for (let q = 0; q < 4; q++) {
      const r = (q + 1) % 4;
      if (s[q]) poly.push({ p: c[q], x: 0 });
      if (s[q] !== s[r]) poly.push({ p: s[q] ? crossing(k[q], c[q], k[r], c[r]) : crossing(k[r], c[r], k[q], c[q]), x: s[q] ? 1 : -1 });
    }
    for (let q = 0; q < poly.length; q++) {
      const a = poly[q].p, b = poly[(q + 1) % poly.length];
      area += ((a[0] - gu - i * h) * (b.p[1] - gv - j * h) - (b.p[0] - gu - i * h) * (a[1] - gv - j * h)) / 2;
      if (poly[q].x === 1) perim += Math.hypot(b.p[0] - a[0], b.p[1] - a[1]);      // exit crossing -> next entry crossing
    }
  }
  return { area, perim, cell: h };
}

export function measure(mesh, opts = {}) {
  const m = prepare(mesh, opts.scale ?? 1);
  const axis = toDir(m, opts.axis);
  const { V } = moments(m);
  const sign = V < 0 ? -1 : 1, volume = Math.abs(V);
  if (!(volume > 0)) throw new Error('geometry: the surface encloses no volume');
  const [s0, s1] = extentAlong(m, axis), length = s1 - s0;
  let [e1, e2] = transverse(axis);
  if (opts.normal != null) {
    const n = toDir(m, opts.normal);
    e2 = unit(sub(n, axis.map((x) => x * dot(n, axis))));
    e1 = unit(cross(e2, axis));
  } else {
    const r1 = extentAlong(m, e1), r2 = extentAlong(m, e2);
    if (r1[1] - r1[0] < (r2[1] - r2[0]) * (1 - 1e-9)) [e1, e2] = [e2, e1];          // e2 = die stroke = the shorter direction
  }
  const k = Math.max(4, Math.min(2000, Math.round(opts.slices || 200)));
  const x = new Float64Array(k), area = new Float64Array(k);
  let best = { area: -1, width: 0, height: 0 };
  for (let i = 0; i < k; i++) {
    x[i] = (i + 0.5) * length / k;
    const segs = cut(m, axis, s0 + x[i]);
    area[i] = Math.max(0, sign * areaOf(segs, axis));
    if (area[i] > best.area * (1 + 1e-9)) {
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (const seg of segs) for (const p of seg) { const u = dot(p, e1), v = dot(p, e2); a0 = Math.min(a0, u); a1 = Math.max(a1, u); b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
      best = { area: area[i], width: a1 - a0, height: b1 - b0 };
    }
  }
  const sil = silhouette(m, axis, e1, opts.cell);                                 // seen along the die stroke e2
  let surface = 0;
  for (let t = 0; t < m.nt; t++) surface += Math.hypot(...cross(sub(vert(m, 3 * t + 1), vert(m, 3 * t)), sub(vert(m, 3 * t + 2), vert(m, 3 * t)))) / 2;
  return { volume, surface, bbox: { min: m.min, max: m.max }, axis, length, x, area, normal: e2, parting: opts.parting ?? null, projArea: sil.area, perimeter: sil.perim,
    rasterCell: sil.cell, maxSection: best };
}
