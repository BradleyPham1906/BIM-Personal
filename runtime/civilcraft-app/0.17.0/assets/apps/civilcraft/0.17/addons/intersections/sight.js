/* SPDX-License-Identifier: Apache-2.0 */
/**
 * sight.js — sight triangles of the roads that give way (every road but the first) toward traffic on the first road. No DOM.
 *   sightOf(def, pack, unit) → { speed (m/s | null), gap (s), setback, eye, object (meters) }
 *   triangles(value, sight, u, civil) → [{ id, leg, look 'left'|'right', toward, distance, short, pts [eye, conflict, object], blocked: false | {x,y} | null }]
 *   distance = speed × time gap. blocked null = not checked (no ground or no road profile); only the ground is checked, not objects standing on it.
 */
const fin = (v) => typeof v === 'number' && Number.isFinite(v);
export const SIGHT = { gap: 7.5, setback: 4.5, eye: 1.08, object: 1.08 };   // illustrative, not from a standard

export function sightOf(def, pack) {
  const s = def.sight || {}, p = pack.sight || {}, out = {};
  for (const k of Object.keys(SIGHT)) out[k] = fin(s[k]) && s[k] > 0 ? s[k] : fin(p[k]) && p[k] > 0 ? p[k] : SIGHT[k];
  out.speed = fin(s.speed) && s.speed > 0 ? s.speed : null;
  out.distances = p.distances || null;   // a pack with a table of distances by speed uses it in place of speed x time gap
  out.source = p.source || '';
  return out;
}

export function triangles(v, sight, u, civil) {
  if (!sight.speed) return [];
  const table = sight.distances, row = table?.find((q) => q.speed >= sight.speed * 3.6 - 0.5);
  if (table && !row) return [];   // faster than the table goes: not checked
  const X = v.at, f = v.traffic === 'left' ? -1 : 1, major = v.approaches.filter((a) => a.line === v.main), out = [];
  const D = u(row ? row.d : sight.speed * sight.gap), lines = new Map(), line = (id) => { if (!lines.has(id)) lines.set(id, civil.line(id)); return lines.get(id); };
  const roadZ = (a, p) => { const L = line(a.line), k = L.stationOffset(p.x, p.y); return k ? L.elevationAt(k.sta) : null; };
  for (const a of v.approaches.filter((q) => q.line !== v.main)) for (const b of major) {
    const sin = Math.abs(a.ux * b.uy - a.uy * b.ux);
    if (sin < 0.2) continue;
    // the driver comes in along -u; is b on the driver's left or right
    const look = (-a.uy * b.ux + a.ux * b.uy) * -1 > 0 ? 'left' : 'right';
    const near = (look === 'left') === (f > 0);   // traffic from that side runs in the lane on the driver's side of the first road
    const lat = ((b.section.median || 0) / 2 + 0.5 * b.section.lane) * (near ? 1 : -1);
    // unit normal of the major road toward the minor approach
    let nx = -b.uy, ny = b.ux; if (nx * a.ux + ny * a.uy < 0) { nx = -nx; ny = -ny; }
    const e = ((a.section.median || 0) / 2 + 0.5 * a.section.lane) * f, mx = -a.uy * e, my = a.ux * e;
    const half = Math.max(b.half.l, b.half.r), reach = (half + u(sight.setback)) / sin;
    const eye = { x: X.x + mx + a.ux * reach, y: X.y + my + a.uy * reach };
    // where the driver's lane crosses that major lane
    const t = (lat - (mx * nx + my * ny)) / (a.ux * nx + a.uy * ny), C = { x: X.x + mx + a.ux * t, y: X.y + my + a.uy * t };
    const along = (C.x - X.x) * b.ux + (C.y - X.y) * b.uy, L = line(b.line), have = (b.dir > 0 ? L.end - b.sta : b.sta - L.start);
    const d = Math.min(D, Math.max(0, have - along)), obj = { x: C.x + b.ux * d, y: C.y + b.uy * d };
    const z0 = roadZ(a, eye), z1 = roadZ(b, obj);
    let blocked = null;
    if (fin(z0) && fin(z1)) {
      const A = z0 + u(sight.eye), B = z1 + u(sight.object), len = Math.hypot(obj.x - eye.x, obj.y - eye.y), n = Math.max(2, Math.ceil(len / u(1)));
      let seen = 0;
      for (let i = 1; i < n && !blocked; i++) {
        const k = i / n, x = eye.x + (obj.x - eye.x) * k, y = eye.y + (obj.y - eye.y) * k, g = civil.groundZ(x, y);
        if (g === null) continue;
        seen++; if (g > A + (B - A) * k) blocked = { x, y };
      }
      if (!blocked && seen === n - 1) blocked = false;
      eye.z = A; obj.z = B;
    }
    out.push({ id: a.key + '-' + b.key, leg: a.key, look, toward: b.key, distance: d, need: D, short: D - d > u(0.5), pts: [eye, { ...C, z: eye.z }, obj], blocked });
  }
  return out;
}
