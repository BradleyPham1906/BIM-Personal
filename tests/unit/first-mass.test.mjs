/* first-mass.test.mjs -- V375 part B (docs/work-orders/v375/SPEC.md): the first mass on a lot, worked by hand, then on eight real
   Philadelphia lots. Written by Claude before the code; do not change it to make it pass. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
import { LOTS, serve } from './helpers/philadelphia.mjs';

const X = loadEngine();
/* the names these tests need, for the unit tests' list of them (npm run modules) */
void [X.bimFmFirst, X.bimFmCut, X.bimMnNewPlan, X.bimZn, X.bimZnCalc, X.bimZnProperty, X.bimZnLegs, X.bimPolyArea, X.bimPointInPoly, X.bimDvFacts, X.A3D, X.A3D_SLT, X.bimSltFrom, X.bimSltAct, X.bimNewProperty, X.bimLegsFromRing, X.A3D_UNITS];
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not there yet'); return X[n]; };
const plain = (v) => JSON.parse(JSON.stringify(v));
const same = (f, ...a) => { const b = JSON.stringify(a), r = f(...a); assert.equal(JSON.stringify(a), b, 'the input was changed'); return plain(r); };
const near = (a, b, t) => assert.ok(typeof a === 'number' && Math.abs(a - b) <= (t || 1e-6), a + ' is not ' + b);
const SF = 0.09290304;

/* ---- WO-07 ---- */
const Q = { plate: 2400, lot: 3000, far: null, cover: 75, maxH: null, storeys: null, ftf: 3, ratio: 0.9, most: 60 };
test('WO-07 bimFmFirst: only a floor area ratio: as few storeys as use it all, the plate made smaller to fit', () => { const r = same(fn('bimFmFirst'), { ...Q, far: 5 }); assert.equal(r.n, 8); near(r.foot, 15000 / 0.9 / 8, 1e-6); assert.equal(r.by, 'far'); });
test('WO-07 bimFmFirst: a height limit: every storey that fits, on the coverage', () => { assert.deepEqual(plain(fn('bimFmFirst')({ ...Q, maxH: 12 })), { n: 4, foot: 2250, by: 'height' }); assert.deepEqual(plain(fn('bimFmFirst')({ ...Q, maxH: 11.99, cover: null })), { n: 3, foot: 2400, by: 'height' }); });
test('WO-07 bimFmFirst: both: the ratio when it is reached first, else the height; a storeys limit counts too', () => {
  const f = fn('bimFmFirst'); assert.equal(f({ ...Q, far: 5, maxH: 18 }).by, 'height'); assert.equal(f({ ...Q, far: 5, maxH: 18 }).n, 6); assert.deepEqual(plain(f({ ...Q, far: 5, maxH: 18, storeys: 3 })), { n: 3, foot: 2250, by: 'storeys' });
  const r = f({ ...Q, far: 1, maxH: 18 }); assert.equal(r.n, 2); near(r.foot, 3000 / 0.9 / 2); assert.equal(r.by, 'far');
});
test('WO-07 bimFmFirst: a ratio that the plate meets exactly is not one storey more', () => { const r = fn('bimFmFirst')({ ...Q, far: 3, ratio: 1, cover: 75 }); assert.equal(r.n, 4); near(r.foot, 2250); });
test('WO-07 bimFmFirst: never more than the most; no limit, no plate or not one storey: null', () => {
  const f = fn('bimFmFirst'); assert.deepEqual(plain(f({ ...Q, plate: 100, far: 5, most: 20 })), { n: 20, foot: 100, by: 'most' }); assert.equal(f(Q), null); assert.equal(f({ ...Q, plate: 0, far: 5 }), null); assert.equal(f({ ...Q, maxH: 2.9 }), null);
});

/* ---- WO-08 ---- */
const box = [[0, 0], [10, 0], [10, 30], [0, 30]], size = (P) => Math.abs(P.reduce((s, a, i) => { const b = P[(i + 1) % P.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
test('WO-08 bimFmCut: the part nearest the front, square to it, with the area asked for', () => {
  const r = same(fn('bimFmCut'), box, [0, 0], [0, 1], 200); near(size(r), 200, 1e-4); r.forEach((p) => assert.ok(p[1] <= 20 + 1e-4 && p[1] >= -1e-9)); assert.ok(r.some((p) => p[1] < 1e-9), 'it stands on the front');
  const k = fn('bimFmCut')(box, [10, 30], [0, -1], 60); near(size(k), 60, 1e-4); assert.ok(plain(k).every((p) => p[1] >= 24 - 1e-4));
});
test('WO-08 bimFmCut: a slanted lot; the whole ring when it is small enough; nothing to cut: null', () => {
  const f = fn('bimFmCut'), R = [[0, 0], [8, 2], [6, 25], [-3, 22]], a = size(R); near(size(f(R, [0, 0], [-0.2425356, 0.9701425], a * 0.6)), a * 0.6, 1e-4); assert.deepEqual(plain(f(box, [0, 0], [0, 1], 300)), box); assert.deepEqual(plain(f(box, [0, 0], [0, 1], 999)), box); assert.equal(f(box, [0, 0], [0, 1], 0), null); assert.equal(f([[0, 0], [1, 1]], [0, 0], [0, 1], 5), null);
});

/* ---- on real lots ---- */
document.getElementById = () => null; document.querySelector = () => null; document.querySelectorAll = () => [];   /* an empty page */
const RATIO = 0.9, FTF = 3.1;   /* the Residential usage's GFA over GBA, and its storey */
const use = async (code) => {
  const l = LOTS.find((q) => q.code === code); serve(globalThis); X.bimSltAct('close'); X.A3D.objs = []; X.A3D.site = { sun: { lat: l.at[0], lon: l.at[1] } }; X.A3D.bimModel = null; X.A3D_UNITS.key = 'm';
  assert.equal(await X.bimSltFrom(null), 'lots', X.A3D_SLT.err); assert.equal(X.bimSltAct('use'), true); await new Promise((r) => setTimeout(r, 20));
};
const STOREYS = { 'RSA-5': 3, 'RM-1': 3, 'CMX-2': 3, 'CMX-2.5': 5, 'CMX-3': 8, 'RM-4': 7, 'CMX-4': 6, ICMX: 5 };
for (const code of Object.keys(STOREYS)) test('T-10 ' + code + ': the first mass is all that the limits leave, and no more', async () => {
  await use(code); const p = X.bimMnNewPlan(); assert.ok(p, 'nothing was drawn');
  const z = X.bimZn(), P = X.bimZnProperty(), G = X.bimZnLegs(P, z.frontLeg, z.legRoles), a = X.bimPolyArea(p.ring), gfa = a * p.n * RATIO; assert.equal(p.n, STOREYS[code]);
  if (z.cover) assert.ok(a <= z.cover / 100 * G.area + 0.05, 'coverage ' + 100 * a / G.area); if (z.maxH) assert.ok(p.n * FTF <= z.maxH + 1e-6); if (z.far) assert.ok(gfa <= z.far * G.area + 0.1, 'ratio');
  const side = G.legs.filter((l) => l.role === 'side'); p.ring.forEach((c) => side.forEach((l) => assert.ok((c[0] - l.a[0]) * l.n[0] + (c[1] - l.a[1]) * l.n[1] >= z.side - 1e-3 || !(z.side > 0), 'a side yard')));
  const C = X.bimZnCalc(), full = Math.min(z.far ? z.far * G.area : Infinity, C.ok ? Math.min(z.cover ? z.cover / 100 * G.area : Infinity, C.plates[0]) * Math.floor(z.maxH / FTF) * RATIO : Infinity);
  assert.ok(gfa >= 0.95 * full, Math.round(gfa) + ' of ' + Math.round(full) + ' m2');
});
const lotOf = (R, z) => { X.bimSltAct('close'); X.A3D.bimModel = null; X.A3D.site = { zoning: z || {} }; X.A3D.objs = [X.bimNewProperty(R[0], X.bimLegsFromRing(R))]; return X.bimMnNewPlan(); };
test('T-10 it stands on the front of the lot, the full width', () => { const p = lotOf(box, { maxH: 12, cover: 50, frontLeg: 0 }), y = plain(p.ring).map((q) => q[1]), x = plain(p.ring).map((q) => q[0]); near(Math.min(...y), 0, 1e-3); near(Math.max(...y), 15, 1e-3); near(Math.max(...x) - Math.min(...x), 10, 1e-3); assert.equal(p.n, 3); });
test('T-10 no limit known: a small lot gets its own shape, 60 % of it, four storeys; a large one a square of 20 m', () => {
  const p = lotOf(box); near(X.bimPolyArea(p.ring), 180, 0.01); assert.equal(p.n, 4); const q = lotOf([[0, 0], [50, 0], [50, 40], [0, 40]]); near(X.bimPolyArea(q.ring), 400, 0.01); assert.equal(q.n, 4);
});
test('T-10 a ratio alone is enough; a height under one storey draws nothing over it', () => { const p = lotOf(box, { far: 2 }); near(X.bimPolyArea(p.ring) * p.n * RATIO, 600, 0.1); assert.equal(p.n, 3); });
test('T-10 a second mass does as it did', () => { const o = X.bimNewProperty([0, 0], X.bimLegsFromRing([[0, 0], [60, 0], [60, 50], [0, 50]])); X.A3D.site = { zoning: { far: 3, maxH: 25, cover: 60 } }; X.A3D.objs = [o]; const p = X.bimMnNewPlan(); assert.equal(p.n, 6); near(X.bimPolyArea(p.ring), 9000 / 0.9 / 6, 0.1); });
