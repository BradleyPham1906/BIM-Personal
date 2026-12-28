/* SPDX-License-Identifier: Apache-2.0 */
/**
 * grading.js — the grading mode of an intersection, as one field of elevations over the plan. No DOM.
 *   def.grading = { mode: 'all' | 'first' | 'plane' | 'points', blend (meters), points: [{ leg, d, off, z }] (meters; z an elevation) }
 *   all    every road keeps its own crown; they meet at the first road's elevation (the drawing as it was before grading modes)
 *   first  the first road's crown and cross slope run through unchanged; the other roads warp onto them and return to their own profile
 *   plane  inside the curb returns everything lies on one plane (the grades of the first two roads at the crossing), easing out to each road
 *   points elevations given at control points (by leg, distance from the crossing and offset to the right of the road), eased around each
 * Outside the curb returns every change fades out over `blend`, so the ends still tie to the roads.
 */
export const MODES = ['all', 'first', 'plane', 'points'];
export const BLEND = 15;   // meters
export const MAX_POINTS = 24;
const smooth = (u) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };
const fin = (v) => typeof v === 'number' && Number.isFinite(v);

export function gradingOf(def) {
  const g = def.grading || {}, mode = MODES.includes(g.mode) ? g.mode : 'all';
  const points = (Array.isArray(g.points) ? g.points : []).slice(0, MAX_POINTS).filter((q) => q && typeof q.leg === 'string' && fin(q.d) && q.d >= 0 && fin(q.off) && fin(q.z));
  return { mode, blend: fin(g.blend) && g.blend > 0 && g.blend <= 500 ? g.blend : BLEND, points };
}

/** Where a control point is on the plan, and the elevation the roads' own crown and cross slope give there. */
export function pointPlace(tx, ring, q, u) {
  const a = ring.find((x) => x.key === q.leg);
  if (!a) return null;
  const L = tx.line(a.line), sta = a.sta + a.dir * u(q.d);
  if (sta < L.start - 1e-6 || sta > L.end + 1e-6) return null;
  const p = L.pointAt(sta), off = u(q.off), z = L.elevationAt(sta);
  if (z === null) return null;
  return { a, x: p.x + Math.sin(p.dir) * off, y: p.y - Math.cos(p.dir) * off, z: z - a.section.slope * Math.abs(off) };
}

/**
 * o = { grading, ring (approaches with line, sta, dir, stop, section, half), main (the first road's id), at, u (meters → drawing), tx, fail(key, v) }
 * → null (nothing to change) | field(x, y, z) → elevation
 */
export function gradeField({ grading, ring, main, at, u, tx, fail }) {
  if (grading.mode === 'all') return null;
  const blend = u(grading.blend), lines = new Map();
  const line = (id) => { if (!lines.has(id)) lines.set(id, tx.line(id)); return lines.get(id); };
  /** 1 inside the curb returns, 0 from `blend` beyond them: measured along the nearest approach. */
  const core = (x, y) => {
    let best = null;
    for (const a of ring) {
      const k = line(a.line).stationOffset(x, y);
      if (!k) continue;
      const along = (k.sta - a.sta) * a.dir;
      if (along >= -1e-6 && (!best || Math.abs(k.off) < Math.abs(best.off))) best = { off: k.off, e: along - a.stop };
    }
    return best ? 1 - smooth(best.e / blend) : 1;
  };
  if (grading.mode === 'first') {
    const M = line(main), mine = ring.filter((a) => a.line === main);
    return (x, y, z) => {
      const k = M.stationOffset(x, y);
      if (!k) return z;
      const a = mine.find((q) => (k.sta - q.sta) * q.dir >= 0) || mine[0], zc = M.elevationAt(k.sta);
      if (zc === null) return z;
      // the pavement of the first road on this side of its centerline
      const right = k.off > 0, side = (a.dir > 0) === right ? 'r' : 'l', half = a.half[side].near, out = Math.abs(k.off) - half;
      const w = out <= 1e-6 ? 1 : 1 - smooth(out / blend);
      return z + w * (zc - a.section.slope * Math.abs(k.off) - z);
    };
  }
  if (grading.mode === 'plane') {
    const roads = [...new Set(ring.map((a) => a.line))], A = ring.find((a) => a.line === main), B = ring.find((a) => a.line === roads.find((id) => id !== main));
    const grade = (a) => { const L = line(a.line), h = u(1), s0 = Math.max(L.start, a.sta - h), s1 = Math.min(L.end, a.sta + h), z0 = L.elevationAt(s0), z1 = L.elevationAt(s1); return z0 === null || z1 === null || s1 <= s0 ? null : ((z1 - z0) / (s1 - s0)) * a.dir; };
    const g1 = grade(A), g2 = B ? grade(B) : null, z0 = line(main).elevationAt(A.sta);
    if (z0 === null || g1 === null || g2 === null) return null;
    const det = A.ux * B.uy - A.uy * B.ux;
    if (Math.abs(det) < 0.05) fail('err.plane');
    const gx = (g1 * B.uy - g2 * A.uy) / det, gy = (A.ux * g2 - B.ux * g1) / det;
    return (x, y, z) => { const w = core(x, y); return z + w * (z0 + gx * (x - at.x) + gy * (y - at.y) - z); };
  }
  const R = blend, list = [];
  for (const [i, q] of grading.points.entries()) {
    const P = pointPlace(tx, ring, q, u);
    if (!P) fail('err.point.off', { n: i + 1 });
    const f = core(P.x, P.y);
    if (!(f > 0.05)) fail('err.point.far', { n: i + 1 });
    list.push({ x: P.x, y: P.y, dz: u(q.z) - P.z, f });
  }
  if (!list.length) return null;
  return (x, y, z) => {
    let sw = 0, sd = 0, reach = 0, own = 1;
    for (const q of list) {
      const d = Math.hypot(x - q.x, y - q.y), k = 1 - smooth(d / R);
      if (d < 1e-6) return z + q.dz;
      if (!(k > 0)) continue;
      const w = k / (d * d);
      sw += w; sd += w * q.dz; if (k > reach) { reach = k; own = q.f; }
    }
    return sw ? z + (sd / sw) * reach * Math.min(1, core(x, y) / own) : z;
  };
}
