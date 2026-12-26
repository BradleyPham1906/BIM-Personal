/* start-kinds.test.mjs -- V385 (docs/work-orders/v385/SPEC.md): the three ready templates, worked by hand, then on real Philadelphia lots. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
import { LOTS, serve } from './helpers/philadelphia.mjs';
const X = loadEngine();
void [X.bimTpUses, X.bimTpOver, X.bimTpBeyond, X.bimTpNear, X.bimTpIndustrial, X.bimTpPlan, X.bimTpKind, X.bimTpEmpty, X.bimTpOf, X.bimTpRowHtml, X.BIM_TP, X.BIM_USAGE_DEFAULTS, X.bimUsages, X.bimHomeKindsHtml, X.bimHomeHtml, X.bimRecordEmpty, X.bimZn, X.bimZnProperty, X.bimZnLegs, X.bimPolyArea, X.bimSltFrom, X.bimSltAct, X.bimNewProperty, X.bimLegsFromRing, X.A3D, X.A3D_SLT, X.A3D_UNITS, X.bimEnsureTypes];
const plain = (v) => JSON.parse(JSON.stringify(v)), near = (a, b, t) => assert.ok(Math.abs(a - b) <= (t || 1e-6), a + ' is not ' + b);
const size = (P) => Math.abs(P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
const D = () => plain(X.BIM_USAGE_DEFAULTS), YARD = 41.148;

test('a kind takes the uses the project has, by id or by name, and brings only what is missing', () => {
  const L = D(); L[0].ftf = 2.9; const h = X.bimTpUses('homes', L, D()); assert.equal(h.use[0].ftf, 2.9, 'the person\'s own storey height'); assert.equal(h.add.length, 0);
  const i = X.bimTpUses('industrial', L, D()); assert.deepEqual(plain(i.use.map((u) => u.name)), ['Warehouse']); assert.deepEqual(plain(i.add.map((u) => u.id)), ['use-ind']);
  const own = [{ id: 'q1', name: 'Shopfronts', ftf: 5 }], m = X.bimTpUses('mixed', own, D()); assert.equal(m.use[1].id, 'q1'); assert.deepEqual(plain(m.add.map((u) => u.id)), ['use-res']); assert.equal(own.length, 1, 'nothing is added until it is drawn');
});
const Q = { plate: 1000, lot: 2000, far: null, cover: null, maxH: null, storeys: null, ftf: 3, ratio: 0.9, most: 60, base: { ftf: 4.5, ratio: 1 } };
test('shops under homes: the height, the storeys and the ratio, whichever is met first', () => {
  const f = (o) => plain(X.bimTpOver({ ...Q, ...o })); assert.deepEqual(f({ maxH: 16.5 }), { n: 5, foot: 1000, by: 'height' }); assert.deepEqual(f({ maxH: 16.4 }), { n: 4, foot: 1000, by: 'height' });
  assert.deepEqual(f({ maxH: 16.5, storeys: 3 }), { n: 3, foot: 1000, by: 'storeys' }); assert.deepEqual(f({ maxH: 5 }), { n: 1, foot: 1000, by: 'height' }); assert.equal(X.bimTpOver({ ...Q, maxH: 4 }), null);
  const r = f({ far: 1, maxH: 30 }); assert.equal(r.by, 'far'); assert.equal(r.n, 3); near(r.foot * (1 + 2 * 0.9), 2000); assert.equal(f({ far: 0.2 }).n, 2, 'homes over the shops even when little is allowed'); assert.equal(f({ maxH: 16.5, cover: 40 }).foot, 800); assert.equal(X.bimTpOver(Q), null, 'no limit is known');
});
const box = [[0, 0], [80, 0], [80, 100], [0, 100]], U = [[0, 0], [90, 0], [90, 60], [60, 60], [60, 20], [30, 20], [30, 60], [0, 60]];
test('an outline cut by a line: one piece or nothing', () => {
  near(size(X.bimTpBeyond(box, [0, 0], [0, 1], 40)), 4800); assert.deepEqual(plain(X.bimTpBeyond(box, [0, 0], [0, 1], -1)), box); assert.equal(X.bimTpBeyond(box, [0, 0], [0, 1], 100), null); assert.equal(X.bimTpBeyond(U, [0, 0], [0, 1], 40), null, 'two arms are two pieces'); near(size(X.bimTpBeyond(U, [0, 0], [0, -1], -10)), 900);
  const c = X.bimTpNear(box, [0, 0], [1, 0], 1000); near(size(c.ring), 1000, 1e-5); near(c.t, 10, 1e-6); assert.equal(X.bimTpNear(box, [0, 0], [1, 0], 0), null);
});
const I = { plate: box, lot: box, front: { a: [0, 0], d: [1, 0], n: [0, 1] }, area: 8000, cover: 100, far: null, maxH: null, ware: { ftf: 9, gfa: 0.95 } }, ind = (o) => plain(X.bimTpIndustrial({ ...I, ...o }));
test('a warehouse behind its yard', () => {
  const r = ind(), all = 80 * (100 - YARD); near(size(r.yard), 80 * YARD, 1e-3); near(size(r.house), all, 1e-3); assert.equal(r.h, 9); assert.equal(r.no, '');
  assert.ok(r.house.every((p) => p[1] >= YARD - 1e-6), 'nothing of it is in the yard');
});
test('its limits: coverage, ratio and height; no yard on a short lot or one it would cut in two', () => {
  const s = (r) => size(r.house); near(s(ind({ cover: 25 })), 2000, 1e-3); near(s(ind({ cover: null })), 80 * (100 - YARD), 1e-3); const f = ind({ far: 0.25, cover: null }); near(0.95 * size(f.house), 2000, 0.01);
  const low = ind({ maxH: 6 }); assert.equal(low.h, 6); assert.equal(X.bimTpIndustrial({ ...I, maxH: 4 }), null);
  const short = box.map((p) => [p[0], p[1] * 0.6]), q = ind({ plate: short, lot: short, area: 4800 }); assert.equal(q.no, 'room'); assert.equal(q.yard, null); near(s(q), 4800, 1e-3);
  const V = U.map((p) => [p[0], p[1] * 2]), v = ind({ plate: V, lot: V, area: size(V) }); assert.equal(v.no, 'shape'); assert.equal(v.yard, null);
});
/* ---- on lots ---- */
document.getElementById = () => null; document.querySelector = () => null; document.querySelectorAll = () => [];
const lotOf = (R, z) => { X.bimSltAct('close'); X.A3D.bimModel = null; X.A3D.site = { name: 'Site', zoning: z || {} }; X.A3D.objs = R ? [X.bimNewProperty(R[0], X.bimLegsFromRing(R))] : []; }, plan = (k) => X.bimTpPlan(k, X.bimTpUses(k, X.bimUsages(), X.BIM_USAGE_DEFAULTS).use);
test('homes and mixed use on one lot: the homes stand on the shops, on the same outline', () => {
  lotOf([[0, 0], [30, 0], [30, 40], [0, 40]], { maxH: 20, cover: 60, frontLeg: 0 }); const h = plan('homes').L, m = plan('mixed').L; assert.equal(h.length, 1); near(h[0].h, 6 * 3.1); assert.deepEqual(plain(m.map((x) => [x.name, x.u.name])), [['Shops', 'Retail'], ['Homes', 'Residential']]);
  near(m[0].h, 4.5); near(m[1].y, 4.5); near(m[1].h, 5 * 3.1); assert.deepEqual(plain(m[0].ring), plain(m[1].ring)); near(size(m[0].ring), 720, 0.01); lotOf([[0, 0], [30, 0], [30, 40], [0, 40]], { maxH: 4 }); assert.ok(plan('mixed').no); lotOf([[0, 0], [30, 0], [30, 40], [0, 40]], { maxH: 6 }); assert.equal(plan('mixed').L.length, 1);
});
test('with no lot: a square for homes and shops, a warehouse with its yard', () => {
  lotOf(null); assert.equal(plan('homes').L.length, 1); assert.equal(plan('mixed').L.length, 2); const i = plan('industrial'); near(size(i.L[0].ring), 5000, 0.01); near(size(i.yard.ring), 100 * YARD, 0.01); assert.match(i.say, /yard/);
});
for (const code of ['RM-1', 'CMX-2', 'CMX-3', 'ICMX']) test('on a real ' + code + ' lot each kind stays inside the limits', async () => {
  const l = LOTS.find((q) => q.code === code); serve(globalThis); X.bimSltAct('close'); X.A3D.objs = []; X.A3D.site = { name: 'Site', sun: { lat: l.at[0], lon: l.at[1] } }; X.A3D.bimModel = null; X.A3D_UNITS.key = 'm';
  assert.equal(await X.bimSltFrom(null), 'lots'); X.bimSltAct('use'); await new Promise((r) => setTimeout(r, 20)); const z = X.bimZn(), P = X.bimZnProperty(), G = X.bimZnLegs(P, z.frontLeg, z.legRoles);
  for (const k of ['homes', 'mixed', 'industrial']) {
    const p = plan(k); assert.ok(p.L && p.L.length, k + ': ' + p.no); const foot = k === 'industrial' ? p.L.reduce((s, m) => s + size(m.ring), 0) : size(p.L[0].ring), y = p.L[0].y, top = Math.max(...p.L.map((m) => m.y + m.h)) - y, gfa = p.L.reduce((s, m) => s + size(m.ring) * m.u.gfa * Math.max(1, Math.floor(m.h / m.u.ftf + 1e-6)), 0);
    if (z.cover) assert.ok(foot <= z.cover / 100 * G.area + 0.05, k + ' coverage'); if (z.maxH) assert.ok(top <= z.maxH + 1e-6, k + ' height ' + top); if (z.far) assert.ok(gfa <= z.far * G.area + 0.1, k + ' ratio');
  }
});
test('the kind is kept with the project, and an untouched project of a kind still counts as empty', () => {
  lotOf(null); assert.equal(X.bimTpOf(), null); X.A3D.site.start = 'mixed'; assert.equal(X.bimTpOf().name, 'Mixed use'); const h = X.bimTpRowHtml(); assert.ok(!/kind:mixed/.test(h) && /kind:homes/.test(h) && /data-paact="plain"/.test(h)); X.A3D.site.start = 'x'; assert.equal(X.bimTpOf(), null); assert.ok(!/plain/.test(X.bimTpRowHtml()));
  assert.equal(X.bimRecordEmpty({ site: { name: 'Site', start: 'homes' } }), true); assert.equal(X.bimRecordEmpty({ site: { name: 'Site', start: 'homes', address: 'a' } }), false);
});
test('Home shows the three and the person\'s own, its name made safe', () => {
  const k = { kinds: [{ id: 'homes', name: 'Homes', text: 't' }], own: [{ id: 'tpl-1', name: '<b>Mine', objs: 2 }] }, h = X.bimHomeHtml({ now: new Date(2026, 11, 26, 9), fold: {}, projects: [], active: null, apps: [], ws: [], kinds: k });
  assert.match(h, /data-hmsec="kinds"/); assert.match(h, /data-home="kind" data-k="homes"/); assert.match(h, /data-k="own:tpl-1"/); assert.ok(!h.includes('<b>Mine')); assert.match(h, /2 objects/); assert.ok(!/data-hmsec="kinds"/.test(X.bimHomeHtml({ now: new Date(2026, 11, 26, 9), fold: {}, active: null, apps: [], ws: [] })));
});
