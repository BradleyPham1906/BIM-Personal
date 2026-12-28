/* SPDX-License-Identifier: Apache-2.0 */
/**
 * types/interchange.js — two roads at different levels joined by ramps: diamond, diverging diamond, single-point, cloverleaf, trumpet. No DOM.
 * The first road is the through road: it is never part of the surface. The surface is the crossroad, the ramps and the speed-change lanes beside the
 * through road, all at one height in any place, so it stays one ordinary surface. Which road is over is read from the two profiles. When the crossroad
 * is over, the part above the through road is left out of the proposed ground (a clip with the bridge outline); when it is under, the through road's own
 * corridor is cut there instead.
 *   A ramp is a path with a profile of its own that starts and ends at the height, grade and cross slope of the road it leaves or joins.
 *   Quadrant = a through-road approach m and a crossroad approach c beside it; g = +1 when c is counter-clockwise (left, looking outward) of m.
 */
import { resolve as meet } from '../engine.js';
import cross from './cross.js';
import tee from './tee.js';
import { way, shapeOf } from '../parts/way.js';
import { site, outValue, sectionOf } from '../parts/site.js';
import { arcPis, trace, union, areaOf } from '../parts/path.js';
const smooth = (v) => { const u = Math.min(1, Math.max(0, v)); return u * u * (3 - 2 * u); }, add = (p, d, k) => ({ x: p.x + d.x * k, y: p.y + d.y * k }), sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y }), len = (v) => Math.hypot(v.x, v.y), unit = (v) => { const l = len(v) || 1; return { x: v.x / l, y: v.y / l }; }, left = (d) => ({ x: -d.y, y: d.x });
const P = (key, m, ft) => ({ key, kind: 'length', start: [m, ft] });
const common = (gore) => [P('gore', ...gore), P('rampw', 7, 24), P('rr', 120, 400), P('auxl', 100, 330), P('taper', 60, 200), P('deck', 1.5, 5), P('clear', 5, 16.5)];

function plan2(tx, t, given, type, preset, { traffic, k }) {
  given = structuredClone(given); given.roads = given.roads.map((id) => (/^f\d/.test(id) ? tx.alignmentFrom(id) : id));
  const { def, ring, s, at, roads, angle } = type.resolve(tx, t, given, preset, k), T = def.traffic || traffic, name = def.name, main = def.roads[0], u = (v) => v / k;
  for (const q of type.params) if (q.kind === 'length' && !(s[q.key] > 0)) tx.fail(t('err.positive', { what: t('p.' + q.key) }));
  const by = Object.fromEntries(ring.map((a) => [a.key, a]));
  for (const a of ring) {
    a.W = way(tx, a.line, a.sta, a.dir); a.sec = sectionOf(a.def, k); const n = a.def.lanes, m = a.sec.median / 2;
    if (!(a.sec.lane > 0)) tx.fail(t('err.lane', { leg: a.key }));
    const inn = m + Math.max(1, n.thru) * a.sec.lane + a.sec.shoulder, out = m + n.out * a.sec.lane + a.sec.shoulder;
    a.h = T === 'left' ? { l: out, r: inn } : { l: inn, r: out };
  }
  for (const a of ring) if (a.mate) { const b = by[a.mate]; a.h.l = b.h.r = Math.max(a.h.l, b.h.r); }   // one width on each side of a road, the wider of its two ends
  const M = ring.filter((a) => a.line === main), X = ring.filter((a) => a.line !== main), plan = M[0].W.at(0).z === null || X[0].W.at(0).z === null, D = site(tx, t, def, { k, plan });
  const slopeM = M[0].sec.slope, slopeX = X[0].sec.slope, zM = (p) => (plan ? 0 : M[0].W.z(p, slopeM));
  const Wx = X[0].W, end = X.length === 1, E0 = Wx.at(0), E1 = Wx.at(Math.min(Wx.len, u(3))), g0 = plan ? 0 : (E1.z - E0.z) / Math.min(Wx.len, u(3));   // a road that ends on the through road goes on straight across it
  const frame = (p) => { const v = sub(p, E0); return { d: v.x * E0.ux + v.y * E0.uy, o: v.x * -E0.uy + v.y * E0.ux }; };
  const zX = (p) => { if (plan) return 0; if (end) { const f = frame(p); if (f.d < 0) return E0.z + g0 * f.d - slopeX * Math.abs(f.o); } return Wx.z(p, slopeX); };
  const B = { tx, t, def, ring, by, s, at, T, name, main, u, M, X, plan, D, zM, zX, slopeM, slopeX, Wx, frame, polys: [], facts: [], ramps: [], reach: {}, need(a, d) { B.reach[a.key] = Math.max(B.reach[a.key] || 0, d); if (d > a.W.len + 1e-6) tx.fail(t('err.short', { leg: a.key, name: a.W.L.name, need: Math.ceil(d), have: Math.max(0, Math.floor(a.W.len)) })); } };
  B.poly = (pts) => { const P1 = pts.filter((p, i) => { const q = pts[(i + 1) % pts.length]; return Math.hypot(p.x - q.x, p.y - q.y) > 1e-5; }); if (P1.length > 2) B.polys.push(areaOf(P1) < 0 ? P1.reverse() : P1); };
  B.angle = angle; B.roads = roads; B.k = k;
  return B;
}
const hOf = (a, g) => (g > 0 ? a.h.l : a.h.r);
/** Height, grade along h and slope to the left of h that a road's surface has at p. */
function tie(z, p, h, e) { const n = left(h); return { z: z(p), g: (z(add(p, h, e)) - z(add(p, h, -e))) / (2 * e), e: (z(add(p, n, e)) - z(add(p, n, -e))) / (2 * e) }; }
/** Radii that fit their straights; the smallest one used comes back as `min`. */
function fit(pis, r) {
  const n = pis.length, out = pis.map((p) => ({ ...p })); let min = Infinity;
  for (let i = 1; i < n - 1; i++) {
    if (out[i].r) continue;
    const a = unit(sub(pis[i], pis[i - 1])), b = unit(sub(pis[i + 1], pis[i])), w = Math.abs(Math.atan2(a.x * b.y - a.y * b.x, a.x * b.x + a.y * b.y));
    if (w < 1e-3) continue;
    const room = Math.min(len(sub(pis[i], pis[i - 1])) * (i === 1 ? 0.98 : 0.49), len(sub(pis[i + 1], pis[i])) * (i === n - 2 ? 0.98 : 0.49)), R = Math.min(r, room / Math.tan(w / 2));
    out[i].r = R; min = Math.min(min, R);
  }
  return { pis: out, min };
}
/** One ramp: its centerline with the profile, its two edges, its strip in the outline. o = { key, pis, from, to (tie()), w, near(p) → { z, w } | null, skip } */
function ramp(B, o) {
  const { D, t, name, plan, s, u } = B, w = o.w || s.rampw, T = trace(o.pis, D.step), L = T[T.length - 1].s, a = o.from, b = o.to;
  let top = 0;
  const h = (x) => { const v = Math.min(1, Math.max(0, x / L)), v2 = v * v, v3 = v2 * v; return (2 * v3 - 3 * v2 + 1) * a.z + (v3 - 2 * v2 + v) * L * a.g + (-2 * v3 + 3 * v2) * b.z + (v3 - v2) * L * b.g; }, e = (x) => a.e + (b.e - a.e) * smooth(x / L);
  if (!plan) for (let i = 1; i <= 100; i++) top = Math.max(top, Math.abs(h((L * i) / 100) - h((L * (i - 1)) / 100)) / (L / 100));
  const c = D.path('ramp:' + o.key, t('n.ramp', { name, ramp: o.key }), o.pis, (p, x) => h(x), {}), line = plan ? null : B.tx.line(c.id);
  const height = (x) => (line ? line.elevationAt(Math.min(line.end, line.start + x)) : 0);
  const z = (p, x = null) => { if (plan) return 0; let q; if (x === null) { const f = line.stationOffset(p.x, p.y); q = height(f.sta - line.start) - f.off * e(f.sta - line.start); } else q = height(x[0]) + x[1] * e(x[0]); const m = o.near?.(p); return m ? q * m.w + m.z * (1 - m.w) : q; };
  const side = (g) => T.map((p) => { const q = { x: p.x - Math.sin(p.dir) * g * (w / 2), y: p.y + Math.cos(p.dir) * g * (w / 2) }; return { ...q, z: z(q, [p.s, g * (w / 2)]) }; }), l = side(1), r = side(-1);
  const mid = T.map((p) => ({ x: p.x, y: p.y, z: z(p, [p.s, 0]) })).filter((p) => !o.skip || !o.skip(p)); if (mid.length > 1) D.line('mid:' + o.key, t('n.mid', { name, ramp: o.key }), mid);
  B.poly([...r, ...(o.tail ? [{ ...o.tail[0], z: o.tailz(o.tail[0]) }, { ...o.tail[1], z: o.tailz(o.tail[1]) }] : []), ...l.slice().reverse()]);
  for (const [g, q] of [['l', l], ['r', r]]) D.path('edge:' + o.key + ':' + g, t('n.rampedge', { name, ramp: o.key, side: t('side.' + g.toUpperCase()) }), chords(q), null);
  B.facts.push(['fact.ramp', { ramp: o.key, l: L, r: Number.isFinite(o.min) ? o.min : '-', g: plan ? '-' : (top * 100).toFixed(1) }]);
  const out = { z, T, L, line, w, pts: T.map((p) => ({ x: p.x, y: p.y })) }; B.ramps.push(out); void u; return out;
}
const chords = (q) => q.map((p) => ({ x: p.x, y: p.y }));
/** A lane beside road a on side g, from d0 to d1 outward and out of it over `taper` more; z = that road's height. */
function lane(B, a, g, key, d0, d1, taper, z, { surface = true } = {}) {
  const { D, t, name, s, u } = B, w = s.rampw, h = hOf(a, g), n = Math.max(2, Math.ceil((d1 - d0) / D.step)), inn = [], out = [], Z = (p) => ({ ...p, z: z(p) });
  for (let i = 0; i <= n; i++) { const d = d0 + ((d1 - d0) * i) / n; inn.push(a.W.off(d, g * h)); out.push(a.W.off(d, g * (h + w))); }
  if (taper > 0) { const m = Math.max(2, Math.ceil(taper / D.step)); for (let i = 1; i <= m; i++) { const v = i / m, d = d1 + taper * v; inn.push(a.W.off(d, g * h)); if (i < m) out.push(a.W.off(d, g * (h + w * (1 - v)))); } B.need(a, d1 + taper); } else B.need(a, d1);
  if (surface) B.poly([...inn.map(Z), ...out.map(Z).reverse()]);
  const edge = a.W.pis(d0, d1, g * (h + w)); if (edge) D.path('edge:lane:' + key, t('n.lane', { name, lane: key }), taper > 0 ? [...edge, a.W.off(d1 + taper, g * h)] : edge, null); void u;
}
/** Whether a road is straight between two distances, where a shape is built on its tangent. */
function straight(B, a, d0, d1) { const p = a.W.at(0); for (let i = 0; i <= 20; i++) { const d = d0 + ((d1 - d0) * i) / 20, q = a.W.off(d, 0); if (Math.abs((q.x - p.x) * -p.uy + (q.y - p.y) * p.ux) > B.u(0.05)) B.tx.fail(B.t('err.straight', { name: a.W.L.name, d: Math.ceil(d1) })); } }
function apart(B, a, b, what) { let m = Infinity; for (const p of a.pts) for (const q of b.pts) m = Math.min(m, Math.hypot(p.x - q.x, p.y - q.y)); if (m < (a.w + b.w) / 2) B.tx.fail(B.t('err.overlap', { what })); }
/** The quadrants: each through-road approach with the crossroad approach on either side of it. */
function quadrants(B) { const out = []; for (const m of B.M) for (const g of [1, -1]) { const c = B.by[g > 0 ? m.next : m.prev]; if (c && c.line !== B.main) out.push({ m, c, g, key: m.key + c.key, exit: (B.T === 'right') === (g > 0) }); } return out; }

/** The corner between a ramp's end and the edge of the crossroad: radius r on side e of the ramp. */
function corner(B, Tn, n, tn, e, half, r, z) {
  if (!(r > 0)) return;
  const K = add(Tn, tn, e * half), C = add(add(K, n, r), tn, e * r), m = 12, pts = [add(K, n, -B.u(0.3)), add(K, n, r)], a0 = Math.atan2(-tn.y * e, -tn.x * e);
  const a1 = Math.atan2(-n.y, -n.x), sw = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
  for (let i = 1; i <= m; i++) { const a = a0 + (sw * i) / m; pts.push({ x: C.x + Math.cos(a) * r, y: C.y + Math.sin(a) * r }); }
  pts.push(add(pts[pts.length - 1], n, -B.u(0.3)));
  B.poly(pts.map((p) => ({ ...p, z: z(p) })));
}
/** A ramp that ends square on the crossroad at distance `term` from the crossing. rad = [corner radius away from the through road, toward it] */
function square(B, q, key, term, rad, { from = null, w = B.s.rampw } = {}) {
  const { m, c, g } = q, { s, u, tx, t } = B, hm = hOf(m, g), hx = hOf(c, -g), Tn = c.W.off(term, -g * hx), n = unit(sub(c.W.off(term, -g * (hx + 1)), Tn)), pc = c.W.at(term), tn = { x: pc.ux, y: pc.uy }, stub = Math.max(u(30), rad[0] + u(5), rad[1] + u(5)), Q = add(Tn, n, stub);
  B.need(c, term + w / 2 + rad[0] + B.def.beyond / B.k);
  const depth = Math.max(rad[0], rad[1], u(8)), near = (p) => { const d = (p.x - Tn.x) * n.x + (p.y - Tn.y) * n.y; return d < depth ? { w: smooth(d / depth), z: B.zX(p) } : null; };
  let start, head, tieA, A;
  if (from) { start = from.p; head = from.h; tieA = from.tie; A = add(start, head, from.lead); } else {
    start = m.W.off(s.gore, g * (hm + w / 2)); A = m.W.off(s.gore - u(25), g * (hm + w / 2)); const a = m.W.at(s.gore); head = { x: -a.ux, y: -a.uy }; tieA = tie(B.zM, start, head, u(1));
    if ((Q.x - A.x) * head.x + (Q.y - A.y) * head.y < u(10)) tx.fail(t('err.gore'));
  }
  const F = fit([start, A, Q, Tn], s.rr), back = { x: -n.x, y: -n.y };
  const R = ramp(B, { key, pis: F.pis, min: F.min, w, from: tieA, to: tie(B.zX, add(Tn, n, 0), back, u(1)), near, skip: from?.skip, tail: [1, -1].map((e) => add(add(Tn, back, u(0.3)), left(back), -e * (w / 2))).map((p) => p), tailz: B.zX });
  const z = (p) => { const f = near(p), d = (p.x - Tn.x) * n.x + (p.y - Tn.y) * n.y; if (d <= 0) return B.zX(p); const r = R.line ? (() => { const v = R.line.stationOffset(p.x, p.y); return R.line.elevationAt(v.sta) - v.off * B.edgeSlope(R, p); })() : 0; return f ? r * f.w + f.z * (1 - f.w) : r; };
  corner(B, Tn, n, tn, 1, w / 2, rad[0], z); corner(B, Tn, n, tn, -1, w / 2, rad[1], z);
  return { ...R, Tn, n, tn, F, stub, start, A, Q, term };
}
/** The crossroad as one strip. */
function crossroad(B, wide = {}) {
  const { X, D, zX } = B, A = X[0], C = X[1], d1 = B.reach[A.key], d0 = C ? -B.reach[C.key] : -(wide.back || 0), n = Math.max(2, Math.ceil((d1 - d0) / D.step)), l = [], r = [];
  for (let i = 0; i <= n; i++) { const d = d0 + ((d1 - d0) * i) / n; for (const [L, g] of [[l, 1], [r, -1]]) { const p = A.W.off(d, g * hOf(A, g)); L.push({ ...p, z: zX(p) }); } }
  B.poly([...r, ...l.reverse()]);
  crown(B, d0, d1);
  for (const [g, key] of [[1, 'L'], [-1, 'R']]) { const q = A.W.pis(Math.max(d0, C ? d0 : 0), d1, g * hOf(A, g)); if (q) D.path('edge:cross:' + key, B.t('n.crossedge', { name: B.name, side: B.t('side.' + key) }), C ? q : [A.W.off(d0, g * hOf(A, g)), ...q], null); }
}
function crown(B, d0, d1) { const { X, D } = B, A = X[0], S0 = A.W.sta(X[1] ? d0 : 0), S1 = A.W.sta(d1); D.member({ kind: 'offset', id: A.line, from: { sta: Math.min(S0, S1) }, to: { sta: Math.max(S0, S1) } }); if (!X[1] && d0 < 0) D.line('stem', B.t('n.stem', { name: B.name }), trace([A.W.off(d0, 0), A.W.off(0, 0)], D.step).map((p) => ({ ...p, z: B.zX(p) }))); }

/** How far along one road the band `half` wide beside the other reaches, for a line `off` from the first road. */
const across = (B, half, off) => { const q = (B.angle * Math.PI) / 180, k = Math.max(0.3, Math.sin(q)); return half / k + off * (Math.cos(q) / k); };

/** The bridge, the outline and the rest. far = how far the bridge outline runs past the crossroad on each side, extra = [left, right of the first approach] */
function finish(B, { ext, extra = [0, 0] }) {
  const { tx, t, D, M, X, name, plan, s, u, def, T, at } = B, a = M[0], hx = Math.max(X[0].h.l, X[0].h.r), dz = plan ? 0 : B.zX(at) - B.zM(at), over = dz > 0, clip = over ? [def.roads[1]] : def.roads;
  const strip = (W, d, l, r) => { const n = Math.max(2, Math.ceil((2 * d) / D.step)), L = [], R = []; for (let i = 0; i <= n; i++) { const x = -d + (2 * d * i) / n; L.push(W.off(x, l)); R.push(W.off(x, -r)); } return [...R, ...L.reverse()]; };
  const deck = over || plan ? strip(a.W, across(B, hx, Math.max(a.h.l + extra[0], a.h.r + extra[1])) + ext, a.h.l + extra[0], a.h.r + extra[1]) : strip(X[0].W, across(B, Math.max(a.h.l, a.h.r), hx) + u(1), X[0].h.l, X[0].h.r), id = tx.featureLine('deck', { name: t(over || plan ? 'n.deck' : 'n.under', { name }), closed: true, pts: deck.map((p) => ({ ...p, z: plan ? 0 : over ? B.zX(p) : B.zM(p) })) });
  const U = union(B.polys.map((p) => p.map((q) => ({ ...q, z: plan ? 0 : q.z }))));
  if (!U.outer) tx.fail(t('err.outline'));
  if (U.parts > 1) tx.note(t('note.parts'));
  U.holes.filter((h) => Math.abs(areaOf(h)) > u(1) * u(1)).forEach((h, i) => D.island('gap:' + (i + 1), t('n.gap', { name, n: i + 1 }), h));
  if (!plan) {
    let gap = Infinity;
    const hs = [X[0].h.l, 0, -X[0].h.r], hm = [a.h.l + extra[0], 0, -a.h.r - extra[1]];   // over every crossing of an edge or a centerline of the two roads
    for (const o of hs) for (const v of hm) { const p = cut(X[0].W, o, a.W, v); if (p) gap = Math.min(gap, Math.abs(B.zX(p) - B.zM(p))); }
    const free = gap - s.deck; B.clear = free;
    B.facts.unshift([over ? 'fact.over' : 'fact.under', { d: free, want: s.clear, depth: s.deck }]);
    if (free < s.clear - 1e-9) tx.note(t('note.clear', { d: free.toFixed(2), want: s.clear.toFixed(2) }));
    if (!over && B.def.clip) tx.note(t('note.under'));
  }
  D.finish({ outline: U.outer, clip, about: { traffic: T } });
  if (over && !plan) tx.bridge({ name: t('n.deck', { name }), shape: id });
  return outValue(B.ring.map((q) => ({ a: q.def, W: q.W, reach: B.reach[q.key] || hx, stop: 0, half: q.h, section: q.sec })), { traffic: T, at, plan, main: B.main, more: { angle: B.angle, facts: B.facts, clear: B.clear ?? null, over: plan ? null : over } });
}
function cut(A, o, C, v) { const p = A.off(0, o), q = A.off(1, o), r = C.off(0, v), w = C.off(1, v), a = sub(q, p), b = sub(w, r), m = a.x * b.y - a.y * b.x; if (Math.abs(m) < 1e-9) return null; const f = ((r.x - p.x) * b.y - (r.y - p.y) * b.x) / m; return add(p, a, f); }

// ------------------------------------------------------------------ the forms
function diamond(B) {
  const { s, u } = B;
  for (const q of quadrants(B)) { if (s.term - s.rampw / 2 - s.cr < hOf(q.m, q.g)) B.tx.fail(B.t('err.term')); square(B, q, q.key, s.term, [s.cr, s.cr]); lane(B, q.m, q.g, q.key, s.gore, s.gore + s.auxl, s.taper, B.zM); }
  crossroad(B); return finish(B, { ext: u(1) });
}
function single(B) {
  const { s, u, D, t, name } = B;
  for (const q of quadrants(B)) {
    if (s.left > s.term - s.rampw / 2 + 1e-9) B.tx.fail(B.t('err.left', { r: (s.term - s.rampw / 2).toFixed(1) }));
    if (s.term - s.rampw / 2 < hOf(q.m, q.g)) B.tx.fail(B.t('err.term'));
    const R = square(B, q, q.key, s.term, [s.cr, s.left]), far = hOf(q.c, q.g) - q.c.sec.shoulder - q.c.sec.lane / 2, o = q.g * far;   // left turns (right turns on the left-hand side) meet in the middle of the crossroad
    const c0 = q.c.W.off(R.term, o), c1 = q.c.W.off(R.term - s.left - s.rampw / 2, o), a = add(R.Tn, R.n, s.left), l = Math.min(len(sub(c0, a)), len(sub(c1, c0)));
    D.path('left:' + q.key, t('n.leftpath', { name, ramp: q.key }), [a, { ...c0, r: l * 0.98 }, c1], null);
    lane(B, q.m, q.g, q.key, s.gore, s.gore + s.auxl, s.taper, B.zM);
  }
  crossroad(B); return finish(B, { ext: s.left + u(1) });
}
function diverging(B) {
  const { s, u, X, D, t, name, tx, T } = B, A = X[0], C = X[1], sec = { ...A.sec, median: Math.max(A.sec.median, C.sec.median) }, wc = Math.max(A.h.l - A.sec.median / 2, C.h.l - C.sec.median / 2, A.h.r - A.sec.median / 2), c = sec.median / 2 + wc / 2, th = s.theta, J = c / Math.tan((th * Math.PI) / 360), pad = s.cr + s.rampw / 2 + u(2), D1 = s.term + J + pad, D2 = s.term - J - pad;
  if (!(th >= 15 && th <= 90)) tx.fail(t('err.theta'));
  for (const a of X) a.h.l = a.h.r = sec.median / 2 + wc;
  for (const q of quadrants(B)) {
    if (D2 - s.rampw / 2 - s.cr < hOf(q.m, q.g)) tx.fail(t('err.term'));
    const R = square(B, q, q.key, D2, [s.cr, s.cr]), dir = unit(sub(R.Q, R.A)), run = len(sub(R.Q, R.A)), cuts = R.T.findIndex((p) => len(sub(p, R.start)) > u(25) + run * 0.45), at = R.T[Math.max(1, cuts)], h = { x: Math.cos(at.dir), y: Math.sin(at.dir) }; void dir;
    const inTrunk = (p) => { if (!R.line) { return R.pts.some((v) => Math.hypot(v.x - p.x, v.y - p.y) < s.rampw / 2); } const f = R.line.stationOffset(p.x, p.y); return Math.abs(f.off) < s.rampw / 2 + u(0.1); };
    square(B, q, q.key + '2', D1, [s.cr, s.cr], { from: { p: { x: at.x, y: at.y }, h, lead: u(20), tie: tie((p) => R.z(p), at, h, u(0.5)), skip: inTrunk } });
    lane(B, q.m, q.g, q.key, s.gore, s.gore + s.auxl, s.taper, B.zM);
  }
  for (const a of X) straight(B, a, 0, B.reach[a.key]);
  const f = T === 'left' ? 1 : -1, r1 = B.reach[A.key], r0 = B.reach[C.key];
  for (const [i, g] of [f, -f].entries()) {   // each direction: its own side outside the two crossings, the other side between them
    const W = A.W, F = fit([W.off(-r0, g * c), W.off(-(s.term + J), g * c), W.off(-(s.term - J), -g * c), W.off(s.term - J, -g * c), W.off(s.term + J, g * c), W.off(r1, g * c)], s.rr / 2), Tr = trace(F.pis, D.step), side = (e) => Tr.map((p) => { const q = { x: p.x - Math.sin(p.dir) * e * (wc / 2), y: p.y + Math.cos(p.dir) * e * (wc / 2) }; return { ...q, z: B.zX(q) }; }), l = side(1), r = side(-1);
    B.poly([...r, ...l.slice().reverse()]);
    D.path('way:' + (i + 1), t('n.way', { name, n: i + 1 }), F.pis, null); for (const [e, q] of [['l', l], ['r', r]]) D.path('edge:way:' + (i + 1) + ':' + e, t('n.wayedge', { name, n: i + 1, side: t('side.' + e.toUpperCase()) }), chords(q), null);
  }
  if (!(sec.median > 0)) crown(B, -r0, r1);
  return finish(B, { ext: u(1) });
}
/** A turn from beside one road to beside the other without crossing them (cloverleaf, trumpet). */
function connector(B, q, key, gx) {
  const { m, c, g } = q, { s, u } = B, w = s.rampw, om = g * (hOf(m, g) + w / 2), ox = -g * (hOf(c, -g) + w / 2), a = m.W.off(s.gore, om), A = m.W.off(s.gore - u(25), om), C = c.W.off(gx - u(25), ox), e = c.W.off(gx, ox), pm = m.W.at(s.gore), pc = c.W.at(gx), h0 = { x: -pm.ux, y: -pm.uy }, h1 = { x: pc.ux, y: pc.uy };
  const F = fit([a, A, C, e], s.rr);
  const R = ramp(B, { key, pis: F.pis, min: F.min, from: tie(B.zM, a, h0, u(1)), to: tie(B.zX, e, h1, u(1)) });
  lane(B, m, g, key, s.gore, s.gore + s.auxl, s.taper, B.zM); lane(B, c, -g, key + ':x', gx, gx + s.auxl, s.taper, B.zX);
  return R;
}
/** The circle in quadrant q that touches a line beside each road. → { pis, start (on the through road's line), end, d (distance from the crossing) } */
function loopPath(m, c, g, om, oc, r) {
  const p = m.W.at(0), q = c.W.at(0), um = { x: p.ux, y: p.uy }, uc = { x: q.ux, y: q.uy }, a = m.W.off(0, om), b = c.W.off(0, oc), den = um.x * uc.y - um.y * uc.x, K = add(a, um, ((b.x - a.x) * uc.y - (b.y - a.y) * uc.x) / den), gap = Math.acos(Math.max(-1, Math.min(1, um.x * uc.x + um.y * uc.y))), tan = r / Math.tan(gap / 2), S = add(K, um, tan), E = add(K, uc, tan), C = add(S, left(um), g * r);
  const sweep = g * (Math.PI + gap), P0 = add(S, um, 0);
  return { pis: [P0, ...arcPis(C, r, Math.atan2(S.y - C.y, S.x - C.x), sweep), E], S, E, um, uc, dm: (S.x - p.x) * um.x + (S.y - p.y) * um.y, dc: (E.x - q.x) * uc.x + (E.y - q.y) * uc.y };
}
function cloverleaf(B) {
  const { s, u, D, t, name, X } = B, w = s.rampw; let hold = 0;
  for (const q of quadrants(B)) {
    const { m, c, g } = q, L = loopPath(m, c, g, g * (hOf(m, g) + w / 2), -g * (hOf(c, -g) + w / 2), s.loop);
    straight(B, m, 0, L.dm); straight(B, c, 0, L.dc);
    const out = connector(B, q, q.key, s.gorex), R = ramp(B, { key: q.key + ':loop', pis: L.pis, min: s.loop, from: tie(B.zM, L.S, L.um, u(1)), to: tie(B.zX, L.E, { x: -L.uc.x, y: -L.uc.y }, u(1)) });
    apart(B, out, R, q.key);
    const clear = across(B, hOf(c, -g) + w, hOf(m, g) + w) + u(1); hold = Math.max(hold, clear);
    if (L.dm > clear + u(1)) lane(B, m, g, q.key + ':weave', clear, L.dm, 0, B.zM);
    lane(B, c, -g, q.key + ':weave2', 0, L.dc, 0, B.zX);
  }
  for (const m of B.M.slice(0, 1)) for (const g of [1, -1]) { const p = m.W.pis(-hold, hold, g * (hOf(m, g) + w)); if (p) D.path('weave:' + (g > 0 ? 'L' : 'R'), t('n.weave', { name, side: t('side.' + (g > 0 ? 'L' : 'R')) }), p, null); }
  for (const a of X) B.need(a, B.reach[a.key] + B.def.beyond / B.k);
  crossroad(B); return finish(B, { ext: w + u(1), extra: [w, w] });
}
function trumpet(B) {
  const { s, u, D, t, name, X, by, T, tx } = B, w = s.rampw, c = X[0], g = T === 'left' ? -1 : 1, mI = by[g > 0 ? c.next : c.prev], mO = by[g > 0 ? c.prev : c.next];   // g: the side of the crossroad its traffic comes in on
  if (Math.abs(B.angle - 90) > 30) tx.fail(t('err.skew'));
  const farH = hOf(mI, g), hi = hOf(c, g), ho = hOf(c, -g), S = across(B, farH + w, Math.max(hi, ho)) + u(3), oi = g * (hi - w / 2), oo = -g * (ho - w / 2), W = c.W, down = { x: -W.at(0).ux, y: -W.at(0).uy }, up = { x: -down.x, y: -down.y };
  if (hi < w || ho < w) tx.fail(t('err.stem'));
  connector(B, { m: mI, c, g: -g }, mI.key + c.key, s.gorex); connector(B, { m: mO, c, g }, mO.key + c.key, s.gorex);
  // the loop: from the crossroad past the through road, round into its far side
  const ghost = { W: { at: () => ({ ...W.at(0), ux: down.x, uy: down.y }), off: (d, o) => W.off(-d, -o) } }, L = loopPath(mI, ghost, g, g * (farH + w / 2), -oi, s.loop), begin = W.off(-S, oi);
  straight(B, mI, 0, L.dm);
  if (L.dc < S) tx.fail(t('err.loop'));
  const F = [begin, L.E, ...L.pis.slice(1, -1).reverse(), L.S].filter((p, i, A) => i === 0 || i === A.length - 1 || p.r), R = ramp(B, { key: 'loop', pis: F, min: s.loop, from: tie(B.zX, begin, down, u(1)), to: tie(B.zM, L.S, { x: -L.um.x, y: -L.um.y }, u(1)) });
  const lap = across(B, hi, farH + w) + u(1), past = across(B, ho, farH + w) + u(1); if (L.dm > lap + u(1)) lane(B, mI, g, 'loop', lap, L.dm, 0, B.zM);
  lane(B, mO, -g, 'join', past, past + s.auxl, s.taper, B.zM, { surface: false }); tx.note(t('note.join'));
  // the way round it: off the through road before the loop, under it and up into the crossroad
  const pm = mI.W.at(s.gore), h0 = { x: -pm.ux, y: -pm.uy }, a = mI.W.off(s.gore, g * (farH + w / 2)), A = mI.W.off(s.gore - u(25), g * (farH + w / 2)), low = -(L.dc + s.loop + w + u(4)), P1 = W.off(low, g * (Math.abs(oi) + 1.6 * s.loop)), P2 = W.off(low, oo), stop = W.off(-S, oo), G = fit([a, A, P1, P2, stop], s.rr);
  const O = ramp(B, { key: 'around', pis: G.pis, min: G.min, from: tie(B.zM, a, h0, u(1)), to: tie(B.zX, stop, up, u(1)) });
  lane(B, mI, g, 'around', s.gore, s.gore + s.auxl, s.taper, B.zM); apart(B, O, R, t('n.ramp', { name, ramp: 'around' })); void D;
  B.need(c, B.reach[c.key] + B.def.beyond / B.k);
  crossroad(B, { back: S });
  return finish(B, { ext: u(1), extra: g > 0 === (B.M[0] === mI) ? [w, 0] : [0, w] });
}

const make = (id, draw, { params, ways = cross.ways, sample = [[-2, 0, 2, 0], [0, -2, 0, 2]] }) => ({
  id, own: true, roads: [2, 2], section: ['lane', 'median', 'shoulder', 'slope'], sample, sampleZ: [0, 7], params, ways, about: 'about.interchange',
  resolve(tx, t, given, preset, k) { const R = meet(tx, t, given, this, preset, k); if (!given.shape?.[id]?.lanes) for (const a of R.def.approaches) { if (a.road === 0 || id === 'trumpet') { a.lanes.thru = Math.max(2, a.lanes.thru); a.lanes.out = Math.max(2, a.lanes.out); } } const s = shapeOf(this, R.def, k); R.def.shape[id].lanes = true; R.def.zones = []; return { ...R, s }; },
  build(tx, t, given, preset, o) {
    const B = plan2(tx, t, given, this, preset, o);
    B.edgeSlope = (R, p) => { const v = R.line.stationOffset(p.x, p.y), q = R.line.pointAt(v.sta), n = { x: -Math.sin(q.dir), y: Math.cos(q.dir) }; return (R.z(add(q, n, 0.5)) - R.z(add(q, n, -0.5))) * 1; };
    return draw(B);
  },
});
const term = (m, ft) => P('term', m, ft), cr = P('cr', 12, 40);
export const INTERCHANGES = [
  // its first use of a type gives the through road two lanes each way (a trumpet's crossroad too: it carries two ramps side by side)
  make('diamond', diamond, { params: [term(70, 230), cr, ...common([260, 850])] }),
  make('ddi', diverging, { params: [term(95, 310), { key: 'theta', kind: 'degrees', start: 40 }, cr, ...common([300, 980])] }),
  make('spui', single, { params: [term(38, 125), P('left', 32, 105), cr, ...common([260, 850])] }),
  make('clover', cloverleaf, { params: [P('loop', 45, 150), P('gorex', 260, 850), ...common([280, 920])] }),
  make('trumpet', trumpet, { ways: tee.ways, sample: [[-2, 0, 2, 0], [0, 0, 0, 2]], params: [P('loop', 45, 150), P('gorex', 200, 650), ...common([330, 1080])] }),
];
