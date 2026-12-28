/* SPDX-License-Identifier: Apache-2.0 */
/**
 * parts/islands.js — islands of a crossing made of road edges and curb returns. No DOM.
 *   cornerIsland(tx, o) → { island: [{x,y}] | null, inner, middle (paths of the turning roadway, parts/path.js form) }
 *       between the curb return and the through lanes: o = { curve (its line id), w (turning roadway), p, q: { W (way.js), e (offset of its lanes,
 *       + left) }, nose }. null: the curve is too tight to leave an island beside a roadway that wide
 *   medianIsland(W, from, to, width) → [{x,y}]
 *   soften(poly, corners, r)      the polygon with those corners rounded
 */
import { way } from './way.js';
import { trace, segCross, areaOf } from './path.js';
export function soften(P, corners, r) {
  const n = P.length, cut = new Map(), len = P.map((p, i) => Math.hypot(P[(i + 1) % n].x - p.x, P[(i + 1) % n].y - p.y));
  const walk = (i, g, d) => { let k = i, m = 0; while (m < n) { const j = g > 0 ? k : (k + n - 1) % n, l = len[j]; if (d <= l) { const a = P[k], b = P[(k + g + n) % n], u = l ? d / l : 0; return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, k, m }; } d -= l; k = (k + g + n) % n; m++; } return null; };
  const arm = (i, g) => { let s = 0, k = i; for (let m = 0; m < n; m++) { s += len[g > 0 ? k : (k + n - 1) % n]; k = (k + g + n) % n; if (corners.includes(k)) break; } return s; };
  for (const i of corners) {
    const max = 0.45 * Math.min(arm(i, 1), arm(i, -1)); let T = Math.min(r, max), A, B;
    for (let q = 0; q < 6; q++) { A = walk(i, -1, T); B = walk(i, 1, T); const c = ((A.x - P[i].x) * (B.x - P[i].x) + (A.y - P[i].y) * (B.y - P[i].y)) / (T * T), al = Math.acos(Math.max(-1, Math.min(1, c))); T = Math.min(max, r / Math.max(1e-3, Math.tan(al / 2))); }
    A = walk(i, -1, T); B = walk(i, 1, T); cut.set(i, { A, B });
  }
  const gone = new Set(); for (const [i, { A, B }] of cut) { for (let m = 0; m <= A.m; m++) gone.add((i - m + n) % n); for (let m = 0; m <= B.m; m++) gone.add((i + m) % n); }
  const out = [];
  for (let i = 0; i < n; i++) {
    if (cut.has(i)) { const { A, B } = cut.get(i), C = P[i]; for (let j = 0; j <= 8; j++) { const v = j / 8, u = 1 - v; out.push({ x: u * u * A.x + 2 * u * v * C.x + v * v * B.x, y: u * u * A.y + 2 * u * v * C.y + v * v * B.y }); } } else if (!gone.has(i)) out.push({ x: P[i].x, y: P[i].y });
  }
  return out;
}
/** Where two polylines cross first, from the start of each: { x, y, i, j } */
function meet(A, B) { for (let i = 1; i < A.length; i++) for (let j = 1; j < B.length; j++) { const c = segCross(A[i - 1], A[i], B[j - 1], B[j]); if (c && c.u >= 0 && c.u <= 1) { const d = segCross(B[j - 1], B[j], A[i - 1], A[i]); if (d && d.u >= 0 && d.u <= 1) return { x: c.x, y: c.y, i, j }; } } return null; }
export function cornerIsland(tx, { curve, w, p, q, nose, far }) {
  const L = tx.line(curve), C = way(tx, curve, L.start, 1), X = p.W.at(0), m = C.at(C.len / 2), g = (X.x - m.x) * -m.uy + (X.y - m.y) * m.ux > 0 ? 1 : -1;   // the crossing is on this side of the curve
  const inner = C.pis(0, C.len, g * w), middle = C.pis(0, C.len, (g * w) / 2), none = { island: null, inner, middle };
  if (!inner) return none;
  const G = trace(inner, w), n = 60, P = [], Q = [];
  for (let i = 0; i <= n; i++) { P.push(p.W.off((far * i) / n - far * 0.1, p.e)); Q.push(q.W.off((far * i) / n - far * 0.1, q.e)); }
  const K = meet(P, Q), a = meet(G, P), b = meet(G.slice().reverse(), Q);
  if (!K || !a || !b) return none;
  const ib = G.length - b.i, poly = [{ x: K.x, y: K.y }];
  if (a.i > ib || a.j < K.i) return none;
  for (let i = K.i; i < a.j; i++) poly.push(P[i]);
  const c1 = poly.push({ x: a.x, y: a.y }) - 1; for (let i = a.i; i < ib; i++) poly.push(G[i]);
  const c2 = poly.push({ x: b.x, y: b.y }) - 1; for (let i = b.j - 1; i >= K.j; i--) poly.push(Q[i]);
  const area = Math.abs(areaOf(poly));
  return area > 4 * nose * nose + 1e-6 ? { island: soften(poly, [0, c1, c2], nose), inner, middle, area } : none;
}
export function medianIsland(W, from, to, width) {
  const n = Math.max(2, Math.ceil((to - from) / 5)), L = [], R = [];
  for (let i = 0; i <= n; i++) { const d = from + ((to - from) * i) / n; L.push(W.off(d, width / 2)); R.push(W.off(d, -width / 2)); }
  return soften([...L, ...R.reverse()], [0, n, n + 1, 2 * n + 1], width * 0.45);
}
