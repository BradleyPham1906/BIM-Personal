/* SPDX-License-Identifier: Apache-2.0 */
/**
 * parts/way.js — a road seen from a point on it, outward: distances d along it, offsets o to the LEFT of the outward direction. No DOM.
 *   way(tx, line, sta, dir) → { L, len, sta(d), at(d) → { x, y, ux, uy, z }, off(d, o) → { x, y }, pis(d0, d1, o, corner) → the parallel path from d0
 *                               to d1 (parts/path.js form; corner = radius put on a bend the road has no curve at), z(p, slope) → the road's elevation at
 *                               a point beside it: its profile at the nearest place, less the slope times the distance; null without a profile }
 *   solve(f, a, b)            the first d from a toward b where f changes sign | null
 *   shapeOf(type, def, k)     the type's own values in drawing units; fills in the ones not set yet (kept in meters in def.shape[type.id])
 */
import { arcPis } from './path.js';
export function way(tx, line, sta, dir) {
  const L = tx.line(line), at = (d) => { const s = Math.min(L.end, Math.max(L.start, sta + dir * d)), p = L.pointAt(s), c = Math.cos(p.dir) * dir, n = Math.sin(p.dir) * dir, over = sta + dir * d - s; return { x: p.x + Math.cos(p.dir) * over, y: p.y + Math.sin(p.dir) * over, ux: c, uy: n, z: L.elevationAt(s) }; };
  const off = (d, o) => { const p = at(d); return { x: p.x - p.uy * o, y: p.y + p.ux * o }; };
  const W = { L, line, dir, len: dir > 0 ? L.end - sta : sta - L.start, sta: (d) => sta + dir * d, at, off,
    pis(d0, d1, o, corner = 0) {
      const s0 = sta + dir * d0, s1 = sta + dir * d1, up = s1 > s0, ro = -o * dir, P = L.pieces(Math.min(s0, s1), Math.max(s0, s1)), out = [off(d0, o)], list = up ? P : P.reverse();
      let was = null;
      for (const q of list) {
        const from = up ? q.a : q.b, e = 1e-7 * (up ? 1 : -1), p = L.pointAt(from + e), h = { x: Math.cos(p.dir), y: Math.sin(p.dir) };
        if (was) { const w = Math.atan2(was.x * h.y - was.y * h.x, was.x * h.x + was.y * h.y); if (Math.abs(w) > 1e-4) { const c = Math.cos(w / 2), mx = (was.y + h.y) / 2, my = -(was.x + h.x) / 2, m = Math.hypot(mx, my); out.push({ x: p.x + (mx / m) * (ro / c), y: p.y + (my / m) * (ro / c), ...(corner > 0 ? { r: corner } : {}) }); } }
        if (q.k) {
          const R = 1 / q.k, m = L.pointAt((q.a + q.b) / 2), c = { x: m.x - Math.sin(m.dir) * R, y: m.y + Math.cos(m.dir) * R }, r = Math.abs(R) + Math.sign(q.k) * ro;
          if (!(r > 1e-3)) return null;
          out.push(...arcPis(c, r, Math.atan2(m.y - c.y, m.x - c.x) - (q.k * (q.b - q.a) * (up ? 1 : -1)) / 2, q.k * (q.b - q.a) * (up ? 1 : -1)));
        }
        const l = L.pointAt((up ? q.b : q.a) - e); was = { x: Math.cos(l.dir), y: Math.sin(l.dir) };
      }
      out.push(off(d1, o));
      return out;
    },
    z(p, slope) { const k = L.stationOffset(p.x, p.y); if (!k) return null; const s = Math.min(L.end, Math.max(L.start, k.sta)), z = L.elevationAt(s), q = L.pointAt(s); return z === null ? null : z - slope * Math.hypot(p.x - q.x, p.y - q.y); } };
  return W;
}
export function solve(f, a, b, n = 400) {
  let u = a, fu = f(a);
  for (let i = 1; i <= n; i++) {
    let v = a + ((b - a) * i) / n; const fv = f(v);
    if (fu === 0) return u;
    if (fu * fv <= 0) { for (let j = 0; j < 80; j++) { const m = (u + v) / 2, fm = f(m); if (fu * fm <= 0) v = m; else { u = m; fu = fm; } } return (u + v) / 2; }
    u = v; fu = fv;
  }
  return null;
}
export function shapeOf(type, def, k) {
  const all = (def.shape ||= {}), S = (all[type.id] ||= {}), out = {};
  for (const f of type.params) { if (S[f.key] === undefined) S[f.key] = f.kind === 'length' ? f.start[k === 1 ? 0 : 1] * k : f.start; out[f.key] = f.kind === 'length' ? S[f.key] / k : S[f.key]; }
  return out;
}
