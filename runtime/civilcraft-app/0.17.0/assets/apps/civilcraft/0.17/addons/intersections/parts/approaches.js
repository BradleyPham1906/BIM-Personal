/* SPDX-License-Identifier: Apache-2.0 */
/**
 * parts/approaches.js — an intersection as APPROACHES around one point, and the CONNECTION ZONES between neighbors. Any number, any angle; no DOM.
 *   approach on the drawing = { key, line (alignment), sta (the crossing on it), dir +1 | -1 (stations rising or falling outward), other (a line it
 *                               crosses), len, ux, uy (unit vector outward), x, y, bearing }
 * Seen outward, incoming traffic is on the LEFT where people drive on the right and on the RIGHT where they drive on the left.
 *   meeting(tx, t, lines, near) → { x, y, roads: [{ line, name, sta, ways: [approach +, approach -] }], angle }
 *   around(list) → the approaches counter-clockwise, with `next` / `prev` keys and `mate` (the same road on the other side)
 *   sideOf(a, 'l' | 'r') → 'L' | 'R'   an approach's left or right (outward) as the side of its alignment's own direction
 *   lanesOf(lanes, traffic) → { thru, cross, curb, out }   cross = the turn lanes at the centerline (they cross the oncoming traffic), curb = at the curb
 */
export const sgn = (side) => (side === 'L' ? -1 : 1);
export const sideOf = (a, lr) => ((lr === 'l') === (a.dir > 0) ? 'L' : 'R');
export const inSide = (traffic) => (traffic === 'left' ? 'r' : 'l');
const whole = (v, d = 0) => (Number.isInteger(v) && v >= 0 ? v : d);
export function lanesOf(v = {}, traffic = 'right') {
  const left = whole(v.left), right = whole(v.right);
  return { thru: whole(v.thru, 1), cross: traffic === 'left' ? right : left, curb: traffic === 'left' ? left : right, out: whole(v.out, 1) };
}
export const CLOSE = 0.05;   // meters: roads whose crossings are this near each other meet at one point
export function meeting(tx, t, lines, near = null, k = 1) {
  if (lines.length < 2 || lines.some((x) => !x) || new Set(lines).size !== lines.length) tx.fail(t('err.two'));
  const L = lines.map((id) => tx.line(id));
  if (L.some((x) => !x)) tx.fail(t('err.line'));
  const all = tx.crossings(lines[0], lines[1]);
  if (!all.length) tx.fail(t('err.apart', { a: L[0].name, b: L[1].name }));
  const c = near ? all.reduce((m, q) => (Math.hypot(q.x - near.x, q.y - near.y) < Math.hypot(m.x - near.x, m.y - near.y) ? q : m)) : all[0];
  const roads = lines.map((line, i) => {
    let sta = i === 0 ? c.sta : c.other;
    if (i > 1) {
      const q = tx.crossings(lines[0], line).reduce((m, x) => (!m || Math.hypot(x.x - c.x, x.y - c.y) < Math.hypot(m.x - c.x, m.y - c.y) ? x : m), null);
      if (!q || Math.hypot(q.x - c.x, q.y - c.y) * k > CLOSE) tx.fail(t('err.point', { name: L[i].name }));
      sta = q.other;
    }
    const d = L[i].pointAt(Math.min(L[i].end, Math.max(L[i].start, sta))).dir;
    const way = (dir) => ({ line, dir, sta, x: c.x, y: c.y, other: lines[i ? 0 : 1], len: dir > 0 ? L[i].end - sta : sta - L[i].start, ux: Math.cos(d) * dir, uy: Math.sin(d) * dir });
    return { line, name: L[i].name, sta, ways: [way(-1), way(1)] };
  });
  const a = roads[0].ways[1], b = roads[1].ways[1], turn = Math.acos(Math.min(1, Math.abs(a.ux * b.ux + a.uy * b.uy)));
  return { x: c.x, y: c.y, roads, count: all.length, angle: (turn * 180) / Math.PI };
}
export function around(list) {
  const out = list.map((a) => ({ ...a, bearing: Math.atan2(a.uy, a.ux) })).sort((a, b) => a.bearing - b.bearing), n = out.length;
  out.forEach((a, i) => {
    const q = out[(i + 1) % n];
    a.next = q.key; q.prev = a.key; a.gap = (q.bearing - a.bearing + 2 * Math.PI) % (2 * Math.PI);
    a.mate = out.find((x) => x !== a && x.line === a.line)?.key || null;
  });
  return out;
}
