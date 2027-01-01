/* SPDX-License-Identifier: Apache-2.0 */
/* i18n-ignore-file: cc-kernel-nextbrep is a library; its errors are codes (krn.err.*), the host words them. */
/**
 * curves.js — cc-kernel-nextbrep: the contract's profile and path curves ({ kind: 'line' | 'arc' | 'circle' | 'ellipse' | 'nurbs' },
 * the forms lib/kernel-smlib/curves.js documents) written as the curve records next.BREP's JSON ABI takes
 * ({ degree, knots, control_points: [{ x, y, z, w }] }, control points homogeneous). DOM-free; no imports.
 *
 *   toNurbs(c) → record | null        startOf(rec) · endOf(rec) · tangentAt(rec, atEnd)      loops(records, tol) → [[index]] | null
 *   moved(rec, f) → the record with every control point mapped by the affine f(point) → point
 */
const isNum = (x) => typeof x === 'number' && Number.isFinite(x);
const isVec = (p) => Array.isArray(p) && p.length === 3 && p.every(isNum);
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a) => { const l = len(a); return l > 0 ? mul(a, 1 / l) : null; };
export const dist = (a, b) => len(sub(a, b));
const TAU = 2 * Math.PI;

const cp = (p, w = 1) => ({ x: p[0] * w, y: p[1] * w, z: p[2] * w, w });
export const point = (c) => [c.x / c.w, c.y / c.w, c.z / c.w];
const rec = (degree, knots, pts, ws) => ({ degree, knots, control_points: pts.map((p, i) => cp(p, ws ? ws[i] : 1)) });

/** An elliptic (or circular) arc c + a cos t X + b sin t Y, t0 → t1, as a rational quadratic with a span for each quarter turn. */
function conic(c, X, Y, a, b, t0, t1) {
  const n = Math.max(1, Math.ceil((t1 - t0) / (Math.PI / 2) - 1e-9)), h = (t1 - t0) / n, w = Math.cos(h / 2);
  const at = (t, s = 1) => add(c, add(mul(X, a * Math.cos(t) * s), mul(Y, b * Math.sin(t) * s)));
  const pts = [at(t0)], ws = [1], knots = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    pts.push(at(t0 + h * (i + 0.5), 1 / w), at(t0 + h * (i + 1)));
    ws.push(w, 1);
    if (i < n - 1) knots.push((i + 1) / n, (i + 1) / n);
  }
  knots.push(1, 1, 1);
  if (t1 - t0 >= TAU - 1e-12) pts[pts.length - 1] = pts[0].slice();
  return rec(2, knots, pts, ws);
}

export function toNurbs(c) {
  if (!c || typeof c !== 'object') return null;
  if (c.kind === 'line') return isVec(c.a) && isVec(c.b) && dist(c.a, c.b) > 0 ? rec(1, [0, 0, 1, 1], [c.a, c.b]) : null;
  if (c.kind === 'arc' || c.kind === 'circle') {
    if (!isVec(c.c) || !isVec(c.x) || !isVec(c.y) || !(isNum(c.r) && c.r > 0)) return null;
    const t0 = c.kind === 'circle' ? 0 : c.t0, t1 = c.kind === 'circle' ? TAU : c.t1;
    if (!isNum(t0) || !isNum(t1) || !(t1 > t0) || t1 - t0 > TAU * (1 + 1e-12)) return null;
    return conic(c.c, c.x, c.y, c.r, c.r, t0, Math.min(t1, t0 + TAU));
  }
  if (c.kind === 'ellipse') {
    if (!isVec(c.c) || !isVec(c.x) || !isVec(c.y) || !(isNum(c.a) && c.a > 0) || !(isNum(c.b) && c.b > 0)) return null;
    const t0 = c.t0 === undefined ? 0 : c.t0, t1 = c.t1 === undefined ? t0 + TAU : c.t1;
    if (!isNum(t0) || !isNum(t1) || !(t1 > t0) || t1 - t0 > TAU * (1 + 1e-12)) return null;
    return conic(c.c, c.x, c.y, c.a, c.b, t0, t1);
  }
  if (c.kind === 'nurbs') {
    if (!Number.isInteger(c.degree) || !Array.isArray(c.knots) || !Array.isArray(c.cps)) return null;
    const pts = c.cps.length && isNum(c.cps[0]) ? Array.from({ length: c.cps.length / 3 }, (_, i) => c.cps.slice(i * 3, i * 3 + 3)) : c.cps;
    if (!pts.every(isVec) || c.knots.length !== pts.length + c.degree + 1) return null;
    return rec(c.degree, c.knots.slice(), pts, Array.isArray(c.w) && c.w.length ? c.w : null);
  }
  return null;
}

// clamped curves only (what toNurbs writes and what the contract's hosts pass): the ends are the end control points
export const startOf = (r) => point(r.control_points[0]);
export const endOf = (r) => point(r.control_points[r.control_points.length - 1]);
export function tangentAt(r, atEnd) {
  const P = r.control_points.map(point);
  if (atEnd) { for (let i = P.length - 2; i >= 0; i--) { const d = unit(sub(P[P.length - 1], P[i])); if (d) return d; } } else for (let i = 1; i < P.length; i++) { const d = unit(sub(P[i], P[0])); if (d) return d; }
  return null;
}
export const moved = (r, f) => ({ degree: r.degree, knots: r.knots.slice(), control_points: r.control_points.map((c) => cp(f(point(c)), c.w)) });

/** Records joined end to end into closed loops, in the order given: [[index, …]] or null when a chain does not close. */
export function loops(records, tol = 1e-7) {
  const out = [];
  let cur = [];
  for (let i = 0; i < records.length; i++) {
    if (cur.length && dist(endOf(records[cur[cur.length - 1]]), startOf(records[i])) > tol) return null;
    cur.push(i);
    if (dist(endOf(records[i]), startOf(records[cur[0]])) <= tol) { out.push(cur); cur = []; }
  }
  return cur.length ? null : out;
}

/** The same curve record run the other way. */
export const reversedRec = (r) => { const a = r.knots[0], b = r.knots[r.knots.length - 1]; return { degree: r.degree, knots: r.knots.map((k) => a + b - k).reverse(), control_points: r.control_points.slice().reverse() }; };
/** Curves given end to end with some drawn the other way round: each turned where needed so that every loop runs head to
 *  tail (the order of the curves is kept). null when they do not chain either way. */
export function oriented(records, tol = 1e-7) {
  const out = records.slice();
  let first = -1;
  for (let i = 0; i < out.length; i++) {
    if (first < 0) {
      if (dist(endOf(out[i]), startOf(out[i])) <= tol) continue;          // closed by itself
      first = i;
      const next = out[i + 1];
      if (next && dist(endOf(out[i]), startOf(next)) > tol && dist(endOf(out[i]), endOf(next)) > tol) out[i] = reversedRec(out[i]);
    } else {
      const end = endOf(out[i - 1]);
      if (dist(end, startOf(out[i])) > tol) { if (dist(end, endOf(out[i])) > tol) return null; out[i] = reversedRec(out[i]); }
      if (dist(endOf(out[i]), startOf(out[first])) <= tol) first = -1;
    }
  }
  return first < 0 ? out : null;
}
