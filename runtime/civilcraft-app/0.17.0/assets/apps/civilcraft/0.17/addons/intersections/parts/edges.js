/* SPDX-License-Identifier: Apache-2.0 */
/**
 * parts/edges.js — how wide each side of an approach is, and the tables of its edges with turn bays and tapers.
 *   halves(a, mate, traffic, open) → { l, r } of { near, far, bay }     a, mate = { lanes, section } of the approach and of the same road beyond
 *       near = from the centerline to the pavement edge at the crossing, far = the same farther out, bay = true on the incoming side
 *       incoming: near = every lane, far = the through lanes (at least one). Leaving: near = what the through lanes from the other side run into (they
 *       keep their line past its turn lanes), at least the leaving lanes where a road opens on that side (open.l / open.r), far = the leaving lanes.
 *   rows(a, near, far, hold, run, lr) → table rows: `near` up to `hold` from the crossing, `far` after a taper `run` long · join(…rows) one table
 */
import { lanesOf, inSide, sideOf, sgn } from './approaches.js';
export const half = (s) => (s.median || 0) / 2;
export function halves(a, mate, traffic, open) {
  const L = lanesOf(a.lanes, traffic), s = a.section, M = mate ? lanesOf(mate.lanes, traffic) : null, i = inSide(traffic), o = i === 'l' ? 'r' : 'l';
  const leave = half(s) + L.out * s.lane + s.shoulder, go = M && M.thru > 0 ? half(mate.section) + (M.cross + M.thru) * mate.section.lane + mate.section.shoulder : 0;
  // with the side closed the edge is one line with the incoming side beyond, turn lanes at the centerline and all
  const held = M ? half(mate.section) + (M.cross + M.thru + M.curb) * mate.section.lane + mate.section.shoulder : 0;
  return {
    [i]: { near: half(s) + (L.cross + L.thru + L.curb) * s.lane + s.shoulder, far: half(s) + Math.max(1, L.thru) * s.lane + s.shoulder, bay: true },
    [o]: { near: open[o] ? Math.max(go, leave) : held || leave, far: leave, bay: false },
  };
}
const same = (a, b) => Math.abs(a - b) < 1e-9;
export function rows(a, near, far, hold, run, lr) {
  const k = sgn(sideOf(a, lr)), at = (d, w) => ({ sta: a.sta + a.dir * d, off: k * w });
  return same(near, far) ? [at(0, near)] : [at(0, near), at(hold, near), at(hold + run, far)];
}
export function join(...list) {
  const out = [];
  for (const r of list.flat().sort((a, b) => a.sta - b.sta)) if (!out.length || r.sta - out[out.length - 1].sta > 1e-6) out.push(r);
  return out;
}
