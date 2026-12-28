/* SPDX-License-Identifier: Apache-2.0 */
/**
 * types/roundabout.js — single-lane, mini and multilane roundabouts where three to twelve approaches meet at one point, on either driving side.
 * Between two neighbors the edge of pavement is one path: the edge of the first road, its entry or exit curve, the outside circle, the curve of the
 * next road and its edge. An approach widens toward the circle by the width of its splitter island, so its lanes keep their width.
 * Elevations: near the circle, a plane through the crossing with the first road's grade, falling outward at the circle's own cross slope; along each
 * approach this fades into the road's own crown over `blend`.
 */
import { resolve as meet } from '../engine.js';
import multi from './multi.js';
import { way, shapeOf } from '../parts/way.js';
import { site, outValue, sectionOf } from '../parts/site.js';
import { arcTo, circle, trace } from '../parts/path.js';
import { soften } from '../parts/islands.js';
const FORMS = { single: { ring: [18, 60], cw: [5.5, 18], apron: [2, 6], entry: [18, 60], exit: [20, 65], sl: [12, 40], sw: [3, 10] }, mini: { ring: [11, 36], cw: [6.5, 21], apron: [0, 0], entry: [8, 26], exit: [9, 30], sl: [5, 16], sw: [1.2, 4] }, multi: { ring: [27, 88], cw: [4.75, 15.5], apron: [2, 6], entry: [24, 80], exit: [28, 90], sl: [16, 52], sw: [4, 13] } };
const big = (s) => s.form !== 'mini', TAU = Math.PI * 2, smooth = (v) => { const u = Math.min(1, Math.max(0, v)); return u * u * (3 - 2 * u); };
const L = (key, when) => ({ key, kind: 'length', start: FORMS.single[key], ...(when ? { when } : {}) });
/** The circle of radius r touching the line A→B on its side g (+ left) and the circle C, R from outside. */
function touch(A, B, g, r, C, R) {
  const l = Math.hypot(B.x - A.x, B.y - A.y), ux = (B.x - A.x) / l, uy = (B.y - A.y) / l, ox = A.x - uy * r * g - C.x, oy = A.y + ux * r * g - C.y, b = ox * ux + oy * uy, c = ox * ox + oy * oy - (R + r) * (R + r), D = b * b - c;
  if (D < 0) return null;
  const s = -b - Math.sqrt(D), q = { x: C.x + ox + ux * s, y: C.y + oy + uy * s };   // the first one met, coming in from A
  return s > -1e-6 ? { q, s, e: { x: A.x + ux * s, y: A.y + uy * s }, b: { x: C.x + ((q.x - C.x) * R) / (R + r), y: C.y + ((q.y - C.y) * R) / (R + r) } } : null;
}
export default {
  id: 'roundabout', roads: [2, 6], own: true, section: ['lane', 'shoulder', 'gutter', 'curb', 'walk', 'slope'], sample: [[-1, 0, 1, 0], [0, 1, 0, -1]],
  params: [
    { key: 'form', kind: 'choice', choices: ['single', 'mini', 'multi'], start: 'single', then: (s, k) => { for (const [q, v] of Object.entries(FORMS[s.form])) s[q] = k === 1 ? v[0] : v[1] * k; } },
    L('ring'), { key: 'cn', kind: 'choice', choices: ['2', '3'], start: '2', when: (s) => s.form === 'multi' }, L('cw'), L('apron', big), L('entry'), L('exit'), L('sl'), L('sw'),
    { key: 'cs', kind: 'percent', start: 0.02 }, { key: 'blend', kind: 'length', start: [15, 50] },
  ],
  ways: multi.ways,
  resolve(tx, t, given, preset, k) {
    const R = meet(tx, t, given, this, preset, k), s = shapeOf(this, R.def, k);
    R.def.zones = [];
    return { ...R, s };
  },
  build(tx, t, given, preset, { traffic, k }) {
    given = structuredClone(given); given.roads = given.roads.map((id) => (/^f\d/.test(id) ? tx.alignmentFrom(id) : id));
    const { def, ring, s, at, roads } = this.resolve(tx, t, given, preset, k), T = def.traffic || traffic, name = def.name, C = { x: at.x, y: at.y }, R = s.ring, N = s.form === 'multi' ? Number(s.cn) : 1;
    const Wm = way(tx, ring.find((a) => a.line === def.roads[0]).line, roads[0].sta, 1), z0 = Wm.at(0).z, plan = ring.some((a) => way(tx, a.line, a.sta, a.dir).at(0).z === null), D = site(tx, t, def, { k, plan });
    for (const key of ['ring', 'cw', 'entry', 'exit', 'sl', 'blend']) if (!(s[key] > 0)) tx.fail(t('err.positive', { what: t('p.' + key) }));
    const ri = R - N * s.cw, isle = ri - (big(s) ? s.apron : 0);
    if (!(ri > D.u(0.5)) || !(isle > 0)) tx.fail(t('err.ring'));
    const legs = ring.map((a) => {
      const W = way(tx, a.line, a.sta, a.dir), sec = sectionOf(a.def, k), n = a.def.lanes;
      if (!(sec.lane > 0)) tx.fail(t('err.lane', { leg: a.key }));
      if (n.thru < 1) tx.fail(t('err.nolane', { leg: a.key }));
      const inn = n.thru * sec.lane + sec.shoulder, out = n.out * sec.lane + sec.shoulder, h = T === 'left' ? { l: out, r: inn } : { l: inn, r: out }, far = R + s.sl;
      if (n.thru > N || n.out > N) tx.note(t('note.lanes', { leg: a.key, n: Math.max(n.thru, n.out), ring: N }));
      const line = (g, q) => { const r = (T === 'left') === (g > 0) ? s.exit : s.entry, A = W.off(far, g * q), B = W.off(R * 0.8, g * (q + (s.sw / 2) * (1 + (0.2 * R) / s.sl))), c = touch(A, B, -g, r, C, R); return { g, h: q, r, A, B, c }; };
      return { a, W, sec, h, far, l: line(1, h.l), r: line(-1, h.r), key: a.key };
    });
    for (const q of legs) for (const e of [q.l, q.r]) if (!e.c || e.c.s > Math.hypot(e.B.x - e.A.x, e.B.y - e.A.y) + R) tx.fail(t('err.entry', { leg: q.key }));
    const reachMin = Math.max(s.sl + R, R + s.blend) + def.beyond / k;
    for (const q of legs) { q.stop = R; q.reach = reachMin; if (q.reach > q.W.len + 1e-6) tx.fail(t('err.short', { leg: q.key, name: q.W.L.name, need: Math.ceil(q.reach), have: Math.max(0, Math.floor(q.W.len)) })); }
    // elevations
    const e = D.u(1), p1 = Wm.at(Math.min(Wm.len, e)), p0 = Wm.at(-Math.min(Wm.sta(0) - Wm.L.start, e)), lm = Math.hypot(p1.x - p0.x, p1.y - p0.y), gm = plan ? 0 : (p1.z - p0.z) / lm, gx = plan ? 0 : (gm * (p1.x - p0.x)) / lm, gy = plan ? 0 : (gm * (p1.y - p0.y)) / lm;
    const plane = (p) => { const r = Math.hypot(p.x - C.x, p.y - C.y); return z0 + gx * (p.x - C.x) + gy * (p.y - C.y) - s.cs * (r - ri); };
    const zOf = (q) => (p) => { if (plan) return null; const r = Math.hypot(p.x - C.x, p.y - C.y), w = smooth((r - R) / s.blend); return w === 0 ? plane(p) : plane(p) * (1 - w) + q.W.z(p, q.sec.slope) * w; };
    // the edge between each pair of neighbors, counter-clockwise
    const outline = [], edges = [];
    legs.forEach((A, i) => {
      const B = legs[(i + 1) % legs.length], a = A.l, b = B.r, side = (q, e2) => q.W.pis(q.reach, q.far, e2.g * e2.h), t0 = Math.atan2(a.c.b.y - C.y, a.c.b.x - C.x), t1 = Math.atan2(b.c.b.y - C.y, b.c.b.x - C.x), turn = (((t1 - t0) % TAU) + TAU) % TAU;
      const gap = (((Math.atan2(B.a.uy, B.a.ux) - Math.atan2(A.a.uy, A.a.ux)) % TAU) + TAU) % TAU, s1 = side(A, a), s2 = side(B, b);
      if (!s1 || !s2) tx.fail(t('err.tight', { name: A.W.L.name }));
      let mid, r1 = a.c.s, r2 = b.c.s;   // room for easing the bend where the approach starts to widen
      if (turn < gap) mid = [...arcTo(a.c.q, a.r, a.c.e, a.c.b, false).pis, ...arcTo(C, R, a.c.b, b.c.b, true).pis, ...arcTo(b.c.q, b.r, b.c.b, b.c.e, false).pis];
      else {   // the two curves meet before they reach the circle: one curve round the corner
        const d1 = { x: a.B.x - a.A.x, y: a.B.y - a.A.y }, d2 = { x: b.A.x - b.B.x, y: b.A.y - b.B.y }, m = d1.x * d2.y - d1.y * d2.x, u = ((b.A.x - a.A.x) * d2.y - (b.A.y - a.A.y) * d2.x) / m, K = { x: a.A.x + d1.x * u, y: a.A.y + d1.y * u };
        if (Math.abs(m) < 1e-9 || !(u > 0)) tx.fail(t('err.pair', { a: A.key, b: B.key }));
        const l1 = Math.hypot(d1.x, d1.y), l2 = Math.hypot(d2.x, d2.y), v = Math.PI - Math.acos(Math.max(-1, Math.min(1, -(d1.x * d2.x + d1.y * d2.y) / l1 / l2))), rr = Math.max(a.r, b.r), Tn = rr * Math.tan(v / 2);
        const near2 = Math.hypot(K.x - C.x, K.y - C.y) + rr * (1 / Math.cos(v / 2) - 1);
        if (Tn > u * l1 || Tn > Math.hypot(b.A.x - K.x, b.A.y - K.y) || near2 < R - 1e-6) tx.fail(t('err.pair', { a: A.key, b: B.key }));
        r1 = u * l1 - Tn; r2 = Math.hypot(b.A.x - K.x, b.A.y - K.y) - Tn; mid = [{ ...K, r: rr }]; tx.note(t('note.pair', { a: A.key, b: B.key }));
      }
      const ease = (S1, e2, room, q) => {
        const X = S1[S1.length - 1], Y = S1[S1.length - 2], w = Math.abs(Math.asin(Math.max(-1, Math.min(1, ((X.x - Y.x) * (e2.B.y - X.y) - (X.y - Y.y) * (e2.B.x - X.x)) / Math.hypot(X.x - Y.x, X.y - Y.y) / Math.hypot(e2.B.x - X.x, e2.B.y - X.y)))));
        const Tn = Math.min(D.u(2), 0.8 * room, 0.5 * (q.reach - q.far)); return S1.length > 2 || w < 1e-3 || Tn < D.u(0.05) ? X : { ...X, r: Tn / Math.tan(w / 2) };   // on a curved road the bend stays as it is
      };
      const pis = [...s1.slice(0, -1), ease(s1, a, r1, A), ...mid, ease(s2, b, r2, B), ...s2.slice(0, -1).reverse()];
      const mida = Math.atan2(A.a.uy, A.a.ux) + gap / 2, zA = zOf(A), zB = zOf(B), z = (p) => { let w = Math.atan2(p.y - C.y, p.x - C.x) - mida; w = Math.atan2(Math.sin(w), Math.cos(w)); return w <= 0 ? zA(p) : zB(p); };
      const E = D.path('edge:' + A.key + '-' + B.key, t('n.corner', { name, a: A.key, b: B.key }), pis, z);
      D.beside(A.key + '-' + B.key, pis, 1, { gutter: Math.max(A.sec.gutter, B.sec.gutter), curb: Math.max(A.sec.curb, B.sec.curb), walk: Math.max(A.sec.walk, B.sec.walk) });
      edges.push(E); outline.push(...E.pts); const c = B.W.at(B.reach); outline.push({ x: c.x, y: c.y, z: c.z });
    });
    // centerlines, splitter islands, the circles
    for (const q of legs) {
      const z = zOf(q); D.path('center:' + q.key, t('n.center', { name, leg: q.key }), q.W.pis(q.reach, ri * 1.02, 0), z, { member: 'surface', on: def.show?.offsets !== false });
      if (s.sw > D.u(0.3)) {
        const g = D.u(big(s) ? 0.6 : 0.3), d0 = R + g, w = (d) => Math.max(D.u(0.15), (s.sw / 2) * (1 - (d - R) / s.sl) - (big(s) ? D.u(0.3) : 0) * (1 - (d - R) / s.sl)), n = 6, P = [];
        if (s.sl > 3 * g) {
          for (let i = 0; i <= n; i++) { const d = d0 + ((s.sl - 2 * g) * i) / n; P.push(q.W.off(d, w(d))); }
          for (let i = n; i >= 0; i--) { const d = d0 + ((s.sl - 2 * g) * i) / n; P.push(q.W.off(d, -w(d))); }
          const pts = soften(P, [0, 2 * n + 1], Math.min(D.u(0.6), s.sw * 0.3));
          if (big(s)) D.island('splitter:' + q.key, t('n.splitter', { name, leg: q.key }), pts, z);
          else D.path('splitter:' + q.key, t('n.splitter', { name, leg: q.key }), [...pts, pts[0]], null);
        }
      }
      // where the entering lanes give way
      const g = T === 'left' ? -1 : 1, e2 = g > 0 ? q.l : q.r, a0 = Math.atan2(e2.c.b.y - C.y, e2.c.b.x - C.x), m = q.W.off(R, (g * s.sw) / 2), a1 = Math.atan2(m.y - C.y, m.x - C.x);
      D.path('yield:' + q.key, t('n.yield', { name, leg: q.key }), arc(C, R, a0, Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0))), null);
    }
    const loop = (r, n = 72) => Array.from({ length: n }, (_, i) => { const p = { x: C.x + r * Math.cos((i * TAU) / n), y: C.y + r * Math.sin((i * TAU) / n) }; return { ...p, z: plan ? 0 : plane(p) }; });
    const closed = (r) => { const P = loop(r); return [...P, P[0]]; };
    D.line('circle', t('n.circle', { name }), closed(ri + (R - ri) / 2));
    for (let i = 1; i < N; i++) D.path('lane:' + i, t('n.ringlane', { name, n: i }), arc(C, ri + i * s.cw, 0, TAU * 0.9999), null);
    if (big(s)) { if (s.apron > 0) D.line('apron', t('n.apron', { name }), closed(ri)); D.island('middle', t('n.middle', { name }), circle(C, isle, 48).map(({ x, y }) => ({ x, y })), plane); }
    else { D.line('dome', t('n.dome', { name }), closed(ri)); D.line('top', t('n.top', { name }), trace([{ x: C.x - ri * 0.2, y: C.y }, { x: C.x + ri * 0.2, y: C.y }], ri * 0.2).map((p) => ({ ...p, z: plan ? 0 : z0 + gx * (p.x - C.x) + gy * (p.y - C.y) }))); }
    D.finish({ outline, about: { traffic: T } });
    return outValue(legs.map((q) => ({ a: q.a.def, W: q.W, reach: q.reach, stop: q.stop, half: q.h, section: q.sec })), { traffic: T, at, plan, main: def.roads[0], more: { facts: [['fact.ring', { d: 2 * R }]] } });
  },
};
/** An arc as a path: its two ends and what lies between. */
function arc(c, r, a0, sweep) {
  const p = (a) => ({ x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) }), n = Math.max(1, Math.ceil(Math.abs(sweep) / 1.5)), h = sweep / n / 2;
  return [p(a0), ...Array.from({ length: n }, (_, i) => { const a = a0 + (2 * i + 1) * h, d = r / Math.cos(h); return { x: c.x + d * Math.cos(a), y: c.y + d * Math.sin(a), r: r * (1 - 1e-7) }; }), p(a0 + sweep)];
}
