/* SPDX-License-Identifier: Apache-2.0 */
/**
 * types/culdesac.js — the end of one road: a round bulb (centered or to one side) or a hammerhead. The road's own line ends at the middle of the bulb or
 * of the head. The pavement edge is one path; the surface falls away from the road's centerline, and from the end of it, at the cross slope.
 */
import { newApproach } from '../engine.js';
import { way, solve, shapeOf } from '../parts/way.js';
import { site, outValue, sectionOf } from '../parts/site.js';
import { arcTo, circle, trace } from '../parts/path.js';
const round = (s) => s.form !== 'hammer', hammer = (s) => s.form === 'hammer';
export default {
  id: 'culdesac', roads: [1, 1], own: true, section: ['lane', 'shoulder', 'gutter', 'curb', 'walk', 'slope'], sample: [[-1, 0, 0, 0]],
  params: [
    { key: 'form', kind: 'choice', choices: ['center', 'left', 'right', 'hammer'], start: 'center' },
    { key: 'end', kind: 'choice', choices: ['end', 'start'], start: 'end' },
    { key: 'bulb', kind: 'length', start: [13, 45], when: round }, { key: 'middle', kind: 'length', start: [0, 0], when: round },
    { key: 'arml', kind: 'length', start: [15, 50], when: hammer }, { key: 'armr', kind: 'length', start: [15, 50], when: hammer }, { key: 'armw', kind: 'length', start: [7, 24], when: hammer },
    { key: 'ret', kind: 'length', start: [10, 35] },
  ],
  resolve(tx, t, given, preset, k) {
    const def = structuredClone(given), id = def.roads[0], L = id && tx.line(id);
    if (!L) tx.fail(t('err.line'));
    const s = shapeOf(this, def, k), dir = s.end === 'end' ? -1 : 1, sta = s.end === 'end' ? L.end : L.start, W = way(tx, id, sta, dir), p = W.at(0);
    const a = (def.approaches || []).find((q) => q.road === 0) || newApproach('A', 0, dir, preset);
    def.approaches = [{ ...a, key: 'A', dir }]; def.zones = []; def.at = { x: p.x, y: p.y };
    return { def, at: def.at, angle: 0, roads: [{ line: id, name: L.name, sta }], ring: [{ key: 'A', line: id, dir, sta, ux: p.ux, uy: p.uy, mate: null, next: 'A', prev: 'A', def: def.approaches[0] }], W, s };
  },
  build(tx, t, given, preset, { traffic, k }) {
    given = structuredClone(given); given.roads = given.roads.map((id) => (/^f\d/.test(id) ? tx.alignmentFrom(id) : id));
    const { def, W, s, at } = this.resolve(tx, t, given, preset, k), a = def.approaches[0], sec = sectionOf(a, k), plan = W.at(0).z === null, D = site(tx, t, def, { k, plan }), name = def.name;
    const T = def.traffic || traffic, inn = a.lanes.thru * sec.lane + sec.shoulder, out = a.lanes.out * sec.lane + sec.shoulder, h = T === 'left' ? { l: out, r: inn } : { l: inn, r: out };
    if (!(sec.lane > 0)) tx.fail(t('err.lane', { leg: 'A' }));
    if (!(s.ret > 0)) tx.fail(t('err.positive', { what: t('p.ret') }));
    const E0 = W.at(0), n = { x: -E0.uy, y: E0.ux }, back = (p) => (p.x - E0.x) * E0.ux + (p.y - E0.y) * E0.uy, far = Math.min(W.len, D.u(1000)), pts = {}, facts = [];
    let pis, z, stop, C = { x: E0.x, y: E0.y };
    const zr = (p) => W.z(p, sec.slope);
    if (s.form !== 'hammer') {
      const R = s.bulb;
      if (!(R > Math.max(h.l, h.r) + D.u(0.5))) tx.fail(t('err.bulb'));
      const d = s.form === 'left' ? R - h.r : s.form === 'right' ? -(R - h.l) : 0;   // to one side: the other edge runs straight into the circle
      C = { x: E0.x + n.x * d, y: E0.y + n.y * d };
      for (const [key, g] of [['l', 1], ['r', -1]]) {
        const w = h[key] + s.ret, f = (q) => { const c = W.off(q, g * w); return Math.hypot(c.x - C.x, c.y - C.y) - (R + s.ret); };
        const q = f(0) > -1e-6 ? 0 : solve(f, 0, far);
        if (q === null) tx.fail(t('err.leg.short', { name: W.L.name }));
        const c = W.off(q, g * w), m = Math.hypot(c.x - C.x, c.y - C.y);
        pts[key] = { d: q, e: W.off(q, g * h[key]), c, b: { x: C.x + ((c.x - C.x) * R) / m, y: C.y + ((c.y - C.y) * R) / m } };
      }
      stop = Math.max(pts.l.d, pts.r.d);
      pis = (d1) => [...W.pis(d1, pts.l.d, h.l).slice(0, -1), ...arcTo(pts.l.c, s.ret, pts.l.e, pts.l.b, false).pis, ...arcTo(C, R, pts.l.b, pts.r.b, true).pis, ...arcTo(pts.r.c, s.ret, pts.r.b, pts.r.e, false).pis, ...W.pis(pts.r.d, d1, -h.r).slice(1)];
      // looking outward the left edge comes in to the bulb; the path goes round it counter-clockwise as seen from outside: turned when it is not
      z = zr;
      if (s.middle > 0) { if (!(s.middle < R - sec.lane)) tx.fail(t('err.middle')); D.island('middle', t('n.middle', { name }), circle(C, s.middle, 16), z); }
    } else {
      const w = s.armw / 2, top = (o) => ({ x: E0.x - E0.ux * w + n.x * o, y: E0.y - E0.uy * w + n.y * o }), low = (o) => ({ x: E0.x + E0.ux * w + n.x * o, y: E0.y + E0.uy * w + n.y * o });
      if (!(w > 0)) tx.fail(t('err.positive', { what: t('p.armw') }));
      const one = (key, g, arm) => {
        if (!(arm > 0)) return { d: 0, end: top(g * h[key]), tail: null };
        if (!(arm > h[key] + s.ret)) tx.fail(t('err.arm'));
        const q = solve((v) => back(W.off(v, g * (h[key] + s.ret))) - (w + s.ret), 0, far);
        if (q === null) tx.fail(t('err.leg.short', { name: W.L.name }));
        const c = W.off(q, g * (h[key] + s.ret)), m = { x: c.x - E0.ux * s.ret, y: c.y - E0.uy * s.ret };
        return { d: q, c, e: W.off(q, g * h[key]), m, a: low(g * arm), end: top(g * arm) };
      };
      const l = one('l', 1, s.arml), r = one('r', -1, s.armr);
      if (l.d + r.d === 0) tx.fail(t('err.arms'));
      stop = Math.max(l.d, r.d, w);
      const half = (q, key, g, d1) => (q.c ? [...W.pis(d1, q.d, g * h[key]).slice(0, -1), ...arcTo(q.c, s.ret, q.e, q.m, g < 0).pis, q.a, q.end] : [...W.pis(d1, 0, g * h[key]).slice(0, -1), q.end]);
      pis = (d1) => [...half(l, 'l', 1, d1), ...half(r, 'r', -1, d1).reverse()];
      const g0 = (() => { const q = W.at(Math.min(far, D.u(2))); return plan ? 0 : (q.z - E0.z) / Math.min(far, D.u(2)); })(), lo = s.armr > 0 ? -s.armr : 0, hi = s.arml > 0 ? s.arml : 0;
      const zh = (p) => { const b = back(p), o = (p.x - E0.x) * n.x + (p.y - E0.y) * n.y, x = o - Math.min(hi, Math.max(lo, o)); return E0.z + g0 * b - sec.slope * Math.hypot(b, x); };
      z = (p) => (zr(p) === null ? null : Math.max(zr(p), zh(p)));
      const axis = [lo, hi].map((o) => ({ x: E0.x + n.x * o * 0.98, y: E0.y + n.y * o * 0.98 }));
      D.line('head', t('n.head', { name }), trace(axis, D.step).map((p) => ({ ...p, z: plan ? 0 : z(p) })));
    }
    const reach = stop + def.beyond / k;
    if (reach > W.len) tx.fail(t('err.short', { leg: 'A', name: W.L.name, need: reach.toFixed(1), have: W.len.toFixed(1) }));
    const P = pis(reach);
    const edge = D.path('edge:A', t('n.pave', { name }), P, z), g = Math.sign(cross(W, edge.pts));
    D.beside('edge:A', P, g, sec);
    const S1 = W.sta(0), S2 = W.sta(reach), crown = W.at(reach);
    D.member({ kind: 'offset', id: W.line, from: { sta: Math.min(S1, S2) }, to: { sta: Math.max(S1, S2) } });
    D.finish({ outline: [...edge.pts, { x: crown.x, y: crown.y, z: crown.z }] });
    return outValue([{ a, W, reach, stop, half: h, section: sec }], { traffic: T, at, plan, main: W.line, more: { facts } });
  },
};
/** Which side of the path is outside: + right. */
function cross(W, P) { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += (p.x - P[0].x) * (q.y - P[0].y) - (q.x - P[0].x) * (p.y - P[0].y); } return a; }
