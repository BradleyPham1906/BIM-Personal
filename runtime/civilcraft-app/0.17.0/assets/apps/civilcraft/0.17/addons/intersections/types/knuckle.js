/* SPDX-License-Identifier: Apache-2.0 */
/**
 * types/knuckle.js — a widening of one road that runs on: a knuckle on the outside of a bend, or an eyebrow on one side of the road. The bulb is a circle
 * around a point `shift` outside the centerline; return curves join it to the edge of the road.
 */
import { newApproach } from '../engine.js';
import { way, solve, shapeOf } from '../parts/way.js';
import { site, outValue, sectionOf } from '../parts/site.js';
import { arcTo, circle } from '../parts/path.js';
const bend = (s) => s.form === 'bend';
/** The sharpest bend of a line: { sta (its middle), turn (radians, + left) } | null */
export function sharpest(L) {
  const P = L.pieces(L.start, L.end), list = []; let run = null, was = null;
  for (const q of P) {
    const d = L.pointAt(q.a + 1e-7).dir;
    if (was !== null) { const w = Math.atan2(Math.sin(d - was), Math.cos(d - was)); if (Math.abs(w) > 0.01) { list.push({ sta: q.a, turn: w }); run = null; } }
    const turn = q.k * (q.b - q.a);
    if (q.k) { if (run && Math.sign(run.turn) === Math.sign(turn)) { run.turn += turn; run.b = q.b; } else { run = { a: q.a, b: q.b, turn }; list.push(run); } } else run = null;
    was = L.pointAt(q.b - 1e-7).dir;
  }
  const m = list.reduce((x, q) => (!x || Math.abs(q.turn) > Math.abs(x.turn) ? q : x), null);
  return m && Math.abs(m.turn) > 0.1 ? { sta: m.sta ?? (m.a + m.b) / 2, turn: m.turn } : null;
}
/** W.z(), and where the road has a corner without a curve: the two sides eased into each other, so the inside of the corner has no step. */
function bendZ(W, slope, near) {
  const S = W.sta(0), a = W.L.pointAt(S - 1e-6).dir, b = W.L.pointAt(S + 1e-6).dir, P = W.at(0);
  if (Math.abs(Math.sin((b - a) / 2)) < 0.01) return (p) => W.z(p, slope);
  return (p) => {
    const x = p.x - P.x, y = p.y - P.y;
    if (Math.hypot(x, y) > near) return W.z(p, slope);
    const side = (q, g) => { const s = g * Math.max(0, g * (x * Math.cos(q) + y * Math.sin(q))), d = Math.hypot(x - s * Math.cos(q), y - s * Math.sin(q)), z = W.L.elevationAt(S + s); return z === null ? null : { d, z: z - slope * d }; }, A = side(a, -1), B = side(b, 1);
    if (!A || !B) return null;
    const m = A.d * A.d + B.d * B.d; return m < 1e-12 ? A.z : (A.z * B.d * B.d + B.z * A.d * A.d) / m;
  };
}
export default {
  id: 'knuckle', roads: [1, 1], own: true, section: ['lane', 'shoulder', 'gutter', 'curb', 'walk', 'slope'], sample: [[-1, 0, 0, 0, 0, -1]],
  params: [
    { key: 'form', kind: 'choice', choices: ['bend', 'side'], start: 'bend' }, { key: 'side', kind: 'choice', choices: ['left', 'right'], start: 'right', when: (s) => !bend(s) },
    { key: 'sta', kind: 'station', start: null },
    { key: 'bulb', kind: 'length', start: [13, 45] }, { key: 'shift', kind: 'length', start: [3, 10] }, { key: 'middle', kind: 'length', start: [0, 0] },
    { key: 'ret', kind: 'length', start: [10, 35] }, { key: 'inner', kind: 'length', start: [8, 25], when: bend },
  ],
  resolve(tx, t, given, preset, k) {
    const def = structuredClone(given), id = def.roads[0], L = id && tx.line(id);
    if (!L) tx.fail(t('err.line'));
    const s = shapeOf(this, def, k), own = Number.isFinite(s.sta) ? s.sta : null, B = bend(s) ? sharpest(L) : null;
    if (bend(s) && own === null && !B) tx.fail(t('err.nobend', { name: L.name }));
    const sta = own ?? B?.sta ?? (L.start + L.end) / 2;
    if (sta <= L.start || sta >= L.end) tx.fail(t('err.sta', { name: L.name }));
    let turn = B?.turn ?? 0;
    if (bend(s) && own !== null) { const e = Math.min(sta - L.start, L.end - sta, 60 / k) * 0.9, d = L.pointAt(sta + e).dir - L.pointAt(sta - e).dir; turn = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(turn) < 0.1) tx.fail(t('err.nobend', { name: L.name })); }
    const g = bend(s) ? (turn > 0 ? -1 : 1) : s.side === 'left' ? 1 : -1, W = way(tx, id, sta, 1), p = W.at(0), a = (def.approaches || []).find((q) => q.road === 0) || newApproach('A', 0, 1, preset);
    def.approaches = [{ ...a, key: 'A', dir: 1 }]; def.zones = []; def.at = { x: p.x, y: p.y };
    return { def, at: def.at, angle: 0, roads: [{ line: id, name: L.name, sta }], ring: [{ key: 'A', line: id, dir: 1, sta, ux: p.ux, uy: p.uy, mate: null, next: 'A', prev: 'A', def: def.approaches[0] }], W, s, g };
  },
  build(tx, t, given, preset, { traffic, k }) {
    given = structuredClone(given); given.roads = given.roads.map((id) => (/^f\d/.test(id) ? tx.alignmentFrom(id) : id));
    const { def, W, s, at, g } = this.resolve(tx, t, given, preset, k), a = def.approaches[0], sec = sectionOf(a, k), plan = W.at(0).z === null, D = site(tx, t, def, { k, plan }), name = def.name;
    const T = def.traffic || traffic, inn = a.lanes.thru * sec.lane + sec.shoulder, out = a.lanes.out * sec.lane + sec.shoulder, side = { l: T === 'left' ? out : inn, r: T === 'left' ? inn : out };
    if (!(sec.lane > 0)) tx.fail(t('err.lane', { leg: 'A' }));
    if (!(s.ret > 0)) tx.fail(t('err.positive', { what: t('p.ret') }));
    const hb = g > 0 ? side.l : side.r, hi = g > 0 ? side.r : side.l, C = W.off(0, g * s.shift), R = s.bulb;
    if (!(R + s.shift > hb + D.u(0.3))) tx.fail(t('err.bulb'));
    const f = (q) => { const c = W.off(q, g * (hb + s.ret)); return Math.hypot(c.x - C.x, c.y - C.y) - (R + s.ret); }, lo = W.sta(0) - W.L.start, end = (q) => { const c = W.off(q, g * (hb + s.ret)), m = Math.hypot(c.x - C.x, c.y - C.y); return { d: q, c, e: W.off(q, g * hb), b: { x: C.x + ((c.x - C.x) * R) / m, y: C.y + ((c.y - C.y) * R) / m } }; };
    const q1 = solve(f, 0, -Math.min(lo, D.u(500))), q2 = solve(f, 0, Math.min(W.len, D.u(500)));
    if (q1 === null || q2 === null) tx.fail(t('err.leg.short', { name: W.L.name }));
    const A = end(q1), B = end(q2), d1 = q1 - def.beyond / k, d2 = q2 + def.beyond / k;
    if (-d1 > lo || d2 > W.len) tx.fail(t('err.short', { leg: 'A', name: W.L.name, need: Math.max(-d1, d2).toFixed(1), have: Math.min(lo, W.len).toFixed(1) }));
    const e1 = W.pis(d1, A.d, g * hb, s.ret), e2 = W.pis(B.d, d2, g * hb, s.ret), e3 = W.pis(d1, d2, -g * hi, s.inner);
    if (!e1 || !e2 || !e3) tx.fail(t('err.tight', { name: W.L.name }));
    const P = [...e1.slice(0, -1), ...arcTo(A.c, s.ret, A.e, A.b, g > 0).pis, ...arcTo(C, R, A.b, B.b, g < 0).pis, ...arcTo(B.c, s.ret, B.b, B.e, g > 0).pis, ...e2.slice(1)], z = bendZ(W, sec.slope, D.u(60));
    if (s.middle > 0) {
      if (!(s.middle < R - sec.lane) || !(s.shift - s.middle > hb)) tx.fail(t('err.brow')); D.island('middle', t('n.middle', { name }), circle(C, s.middle, 16), z);
    }
    const o = D.path('edge:A', t('n.pave', { name }), P, z), i = D.path('edge:B', t('n.inner', { name }), e3, z);
    D.beside('edge:A', P, -g, sec); D.beside('edge:B', e3, g, sec);
    D.member({ kind: 'offset', id: W.line, from: { sta: W.sta(d1) }, to: { sta: W.sta(d2) } });
    const c1 = W.at(d1), c2 = W.at(d2);
    D.finish({ outline: [...o.pts, c2, ...i.pts.slice().reverse(), c1] });
    return outValue([{ a, W, reach: d2, stop: q2, half: side, section: sec }], { traffic: T, at, plan, main: W.line, more: {} });
  },
};
