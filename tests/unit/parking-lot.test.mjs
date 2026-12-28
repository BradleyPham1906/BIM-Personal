/* parking-lot.test.mjs -- V396: parking laid out on the lot (src/js/engine/site-tools/parking-lot.js; docs/work-orders/v396/SPEC.md). The rows are
   CivilCraft's own engine's, the one the app loads. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();
const K = await import('../../runtime/civilcraft-app/0.17.0/assets/apps/civilcraft/0.17/parking.js');
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const turn = (P, d) => { const t = d * Math.PI / 180; return P.map((p) => [p[0] * Math.cos(t) - p[1] * Math.sin(t), p[0] * Math.sin(t) + p[1] * Math.cos(t)]); };
const inside = (P, p) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > p[1]) !== (P[j][1] > p[1]) && p[0] < (P[j][0] - P[i][0]) * (p[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const mid = (P) => [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length];
function plan(area, holes, need = 0, own = {}, fronts = [[area[0], area[1]]]) {
  const S = { area, holes, grown: [].concat(...holes.map((h) => X.bimPkGrow(h, X.BIM_PK.clear))), fronts, at: mid(holes[0] || area), clear: X.BIM_PK.clear,
    o: { ...X.bimPkSizes(true), edge: X.BIM_PK.edge, acc: null, ...own } };
  let best = null;
  for (const T of X.bimPkTries(S)) { const r = X.bimPkTry(K.layout, S, T); if (X.bimPkBetter(r, best, need)) best = r; }
  return best && X.bimPkDraw(S, X.bimPkFinish(K.layout, S, best, need));
}
/* can a car drive from the street to the open end of every space: a walk over the paving on a half metre grid */
function reached(N, area, fronts) {
  const road = N.pave, park = N.spaces.map((s) => s.p).concat(N.hatch), step = 0.5, seen = new Set(), q = [];
  const ok = (p) => road.some((r) => inside(r, p)) && !park.some((r) => inside(r, p));
  for (const [a, b] of fronts) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = mid(area);
    for (let s = 0; s <= l; s += step) for (const d of [0.4, 0.8]) {
      const e = [a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l], n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], z = (m[0] - e[0]) * n[0] + (m[1] - e[1]) * n[1] > 0 ? 1 : -1;
      q.push([Math.round((e[0] + n[0] * z * d) / step), Math.round((e[1] + n[1] * z * d) / step)]);
    }
  }
  while (q.length) { const c = q.pop(), k = c.join(); if (seen.has(k) || !ok([c[0] * step, c[1] * step])) continue; seen.add(k); q.push([c[0] + 1, c[1]], [c[0] - 1, c[1]], [c[0], c[1] + 1], [c[0], c[1] - 1]); }
  const cells = [...seen].map((k) => k.split(',').map((v) => v * step));
  return N.spaces.every((s) => { const o = s.up ? [s.p[0], s.p[1]] : [s.p[3], s.p[2]], c = [(o[0][0] + o[1][0]) / 2, (o[0][1] + o[1][1]) / 2]; return cells.some((p) => Math.hypot(p[0] - c[0], p[1] - c[1]) < 1.2); });
}
const LOTS = {
  'a building at the front': [rect(0, 0, 60, 70), [rect(12, 4, 40, 18)]],
  'in the middle': [rect(0, 0, 80, 80), [rect(28, 28, 24, 24)]],
  'turned': [turn(rect(0, 0, 60, 70), 23), [turn(rect(12, 4, 40, 18), 23)]],
  'an L': [[[0, 0], [70, 0], [70, 35], [35, 35], [35, 80], [0, 80]], [rect(5, 45, 20, 25)]],
  'narrow': [rect(0, 0, 14, 40), []],
  'three sides': [[[0, 0], [90, 0], [20, 80]], [rect(20, 5, 20, 12)]],
};

test('every space can be driven to from the street, stands on the lot and clear of the buildings', () => {
  for (const k in LOTS) for (const need of [0, 12]) {
    const [area, holes] = LOTS[k], N = plan(area, holes, need), at = k + ', ' + (need || 'the most');
    assert.ok(N && N.n > 0, at); assert.ok(reached(N, area, [[area[0], area[1]]]), at + ': a car gets to every space');
    for (const s of N.spaces) for (const p of s.p.map((q) => [q[0] + (mid(s.p)[0] - q[0]) * 0.01, q[1] + (mid(s.p)[1] - q[1]) * 0.01])) {
      assert.ok(inside(area, p), at + ': on the lot'); assert.ok(!holes.some((h) => inside(h, p)), at + ': clear of the building');
    }
    for (const r of N.pave) assert.ok(!holes.some((h) => inside(h, mid(r))), at);
    assert.ok(N.ways >= 1, at); assert.equal(N.short, 0, at + ': the accessible spaces');
  }
});
test('no more than are needed, and all that fit when that is asked', () => {
  const [area, holes] = LOTS['in the middle'], most = plan(area, holes), some = plan(area, holes, 30);
  assert.ok(most.n > 80, String(most.n)); assert.ok(some.n >= 30 && some.n <= 33, String(some.n)); assert.ok(some.area < most.area * 0.55, 'less paving');
  assert.equal(plan(area, holes, 5000).n, most.n, 'more than fit: the most');
});
test('accessible spaces: the 2010 ADA Standards, tables 208.2 and 208.2.4, or a number typed', () => {
  for (const [n, want] of [[1, 1], [25, 1], [26, 2], [50, 2], [51, 3], [75, 3], [76, 4], [100, 4], [101, 5], [150, 5], [151, 6], [200, 6], [201, 7], [300, 7], [301, 8], [400, 8], [401, 9], [500, 9], [501, 11], [1000, 20], [1001, 21], [1100, 21], [1101, 22]]) assert.equal(K.accessibleCount(n), want, String(n));
  assert.equal(K.vanCount(6), 1); assert.equal(K.vanCount(7), 2);
  const [area, holes] = LOTS['in the middle'];
  assert.equal(plan(area, holes, 0, { acc: 0 }).acc, 0); assert.equal(plan(area, holes, 0, { acc: 9 }).acc, 9);
  const N = plan(area, holes); assert.equal(N.acc, K.accessibleCount(N.n)); assert.equal(N.van, 1);
});
test('where nothing fits, or no car can get in, there is no plan', () => {
  assert.equal(plan(rect(0, 0, 6, 30), [rect(0, 5, 6, 15)]), null, 'a row house');
  assert.equal(plan(rect(0, 0, 30, 60), [rect(0.5, 14, 29, 12)], 0, {}, [[[0, 0], [30, 0]]])?.spaces.some((s) => mid(s.p)[1] > 26) || false, false, 'nothing behind a building that fills the lot side to side');
});
test('the numbers needed', () => {
  assert.deepEqual({ ...X.bimPkNeed(24, 0, 1, 0, 0) }, { all: 24, lot: 24 }); assert.deepEqual({ ...X.bimPkNeed(24, 450, 1.5, 2, 10) }, { all: 45, lot: 35 });
  assert.deepEqual({ ...X.bimPkNeed(0, 0, 1, 0, 0) }, { all: 0, lot: 0 }); assert.deepEqual({ ...X.bimPkNeed(10, 0, 0.1, 0, 4) }, { all: 1, lot: 0 }); assert.deepEqual({ ...X.bimPkNeed(null, null, 1, 1, null) }, { all: 0, lot: 0 });
});
test('in words', () => {
  assert.equal(X.bimPkSay(1, 0, 0), '1 space'); assert.equal(X.bimPkSay(42, 36, 0), '42 spaces. 36 are needed: 6 to spare'); assert.equal(X.bimPkSay(20, 36, 0), '20 spaces. 36 are needed: 16 short');
  assert.equal(X.bimPkSay(26, 36, 10), '26 spaces on the lot and 10 in the building. 36 are needed: just enough');
});
test('sizes, the ground kept clear, a cut outline and the lines', () => {
  assert.equal(X.bimPkSizes(true).w, 2.7432); assert.equal(X.bimPkSizes(false, { width: 2.4, length: 4.8, aisle90: 6 }).aisle, 6);
  const G = X.bimPkGrow(rect(0, 0, 10, 10), 2); for (const p of [[-1.9, 5], [11.9, -1.9], [5, 5]]) assert.ok(G.some((r) => inside(r, p)), p.join()); assert.ok(!G.some((r) => inside(r, [-2.1, 5])));
  const c = X.bimPkClip(rect(0, 0, 10, 10), rect(8, -5, 10, 8)); assert.equal(c.length, 4); assert.deepEqual([Math.min(...c.map((p) => p[0])), Math.max(...c.map((p) => p[1]))], [8, 3]);
  assert.equal(X.bimPkClip(rect(0, 0, 1, 1), rect(5, 5, 1, 1)).length, 0);
  const N = { spaces: [{ p: rect(0, 0, 3, 5) }, { p: rect(3, 0, 3, 5) }], hatch: [rect(6, 0, 3, 5)] }; assert.equal(X.bimPkLines(N).length, 4 + 3, 'a side shared by two is painted once');
});
test('painted face by face, the parking lies under what stands on the ground', () => {
  const m = { v: [[0, 0, 0]] }, f = (o, at, z) => ({ o, at, z }), top = (y) => X.bimPkRank({}, [[0, 0, 0], [0, y, 0]]);
  const L = [f({ id: 'near' }, top(9), 1), f({ id: 'line', parking: 'line', mesh: m }, 3, 0), f({ id: 'slab' }, top(0), 5), f({ id: 'far' }, top(9), 8), f({ id: 'pave', parking: 'pave', mesh: m }, 1, 0)];
  const ids = (Q) => Q.slice().sort(X.bimPkOrder(Q)).map((p) => p.o.id).join(); assert.equal(ids(L), 'slab,pave,line,far,near'); assert.equal(ids(L.filter((p) => !p.o.parking)), 'far,slab,near', 'without parking, as it was');
  assert.equal(X.bimPkUp([[0, 0, 0], [0, 0, 1], [1, 0, 1]]), true); assert.equal(X.bimPkUp([[1, 0, 1], [0, 0, 1], [0, 0, 0]]), false);
});
