/* mass-numbers.test.mjs -- V371: a mass by its numbers (src/js/engine/site-tools/mass-numbers.js, mass-numbers-run.js, massing.js). The
   cases of docs/work-orders/v371/SPEC.md part 4, worked by hand, and those of C-10 and C-12 that need no page. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();
const fn = (n) => X[n];
const same = (f, ...a) => { const b = JSON.stringify(a), r = f(...a); assert.equal(JSON.stringify(a), b, 'the input was changed'); return r; };

const R = [[0, 0], [60, 0], [60, 30], [0, 30]], S = [[5, 5], [55, 5], [55, 25], [5, 25]];
const st = (n, ring, y, h, area) => ({ n, ring, y, h, area });
const box = (w, d, y, h) => ({ v: [[0, y, 0], [w, y, 0], [w, y, d], [0, y, d], [0, y + h, 0], [w, y + h, 0], [w, y + h, d], [0, y + h, d]], f: [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]] });
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' is not ' + b);

test('WO-01 bimMnStacks: equal storeys are one mass', () => {
  const r = same(fn('bimMnStacks'), [0, 1, 2, 3, 4].map((i) => st(i + 1, R, i * 3.1, 3.1, 1800))); assert.equal(r.length, 1); assert.equal(r[0].n, 5); assert.equal(r[0].y, 0); near(r[0].h, 15.5); near(r[0].area, 9000); assert.deepEqual(r[0].ring, R);
});
test('WO-01 bimMnStacks: a set back or a last, smaller storey starts another', () => {
  const r = fn('bimMnStacks')([st(1, R, 0, 3.1, 1800), st(2, R, 3.1, 3.1, 1800), st(3, S, 6.2, 3.1, 1000), st(4, S, 9.3, 3.1, 1000)]); assert.deepEqual(r.map((s) => s.n), [2, 2]); near(r[1].y, 6.2); near(r[1].h, 6.2); near(r[1].area, 2000); assert.deepEqual(fn('bimMnStacks')([]), []);
});
test('WO-01 bimMnStacks: a millimetre is the same, a centimetre is not; nor is a taller storey', () => {
  const f = fn('bimMnStacks'), m = (e) => R.map((p) => [p[0] + e, p[1]]); assert.equal(f([st(1, R, 0, 3, 1), st(2, m(0.0009), 3, 3, 1)]).length, 1); assert.equal(f([st(1, R, 0, 3, 1), st(2, m(0.01), 3, 3, 1)]).length, 2);
  assert.equal(f([st(1, R, 0, 4.5, 1), st(2, R, 4.5, 3, 1)]).length, 2); assert.equal(f([st(1, R, 0, 3, 1), st(2, R.slice(0, 3), 3, 3, 1)]).length, 2);
});
test('WO-02 bimMnStretch: the top moves, the plan and the base stay', () => {
  const m = box(20, 30, 4.5, 12.4), r = same(fn('bimMnStretch'), m, 18.6); assert.deepEqual(r.v.slice(0, 4), m.v.slice(0, 4)); r.v.slice(4).forEach((p, i) => { near(p[1], 23.1); assert.equal(p[0], m.v[i + 4][0]); assert.equal(p[2], m.v[i + 4][2]); }); assert.deepEqual(r.f, m.f);
});
test('WO-02 bimMnStretch: a shape with anything between its base and its top is refused', () => {
  const f = fn('bimMnStretch'), m = box(10, 10, 0, 9); m.v.push([5, 4, 5]); assert.equal(f(m, 12), null); assert.equal(f(box(10, 10, 0, 9), 0), null); assert.equal(f(box(10, 10, 0, 9), NaN), null); assert.equal(f({ v: [], f: [] }, 3), null); assert.equal(f(box(10, 10, 0, 0), 3), null);
});
test('WO-03 bimMnRoom: the floor area ratio stops it at 5, the height at 8', () => {
  const f = fn('bimMnRoom'), o = { gfa: 1620, ftf: 3.1, base: 0, others: 0, gfaMax: 9000, heightMax: 25 }; assert.deepEqual(same(f, o), { n: 5, by: 'far' }); assert.deepEqual(f({ ...o, gfaMax: null }), { n: 8, by: 'height' }); assert.deepEqual(f({ ...o, gfaMax: 90000 }), { n: 8, by: 'height' });
});
test('WO-03 bimMnRoom: what else stands on the lot, and what it stands on, are taken off', () => {
  const f = fn('bimMnRoom'), o = { gfa: 360, ftf: 3.1, base: 4.5, others: 1140, gfaMax: 4020, heightMax: 40 }; assert.deepEqual(f(o), { n: 8, by: 'far' }); assert.deepEqual(f({ ...o, heightMax: 29.3 }), { n: 8, by: 'far' }); assert.deepEqual(f({ ...o, heightMax: 29.2 }), { n: 7, by: 'height' }); assert.deepEqual(f({ ...o, others: 5000 }), { n: 0, by: 'far' });
});
test('WO-03 bimMnRoom: no limit is no answer, not no storeys', () => {
  const f = fn('bimMnRoom'); assert.deepEqual(f({ gfa: 360, ftf: 3, base: 0, others: 0, gfaMax: null, heightMax: null }), { n: null, by: 'none' }); assert.deepEqual(f({ gfa: 0, ftf: 3, base: 0, others: 0, gfaMax: 900, heightMax: null }), { n: null, by: 'none' });
});
test('C-10 straight up is a corner over each corner: a box is, a cone cut short is not', () => {
  const b = box(10, 10, 0, 9), c = box(10, 10, 0, 9); c.v[4] = [2, 9, 2]; assert.equal(X.bimMnStraight(b), true); assert.equal(X.bimMnStraight(c), false);
});
test('C-10 two outlines share ground when one is in the other or they cross, not side by side', () => {
  const sq = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]];
  assert.equal(X.bimMnOver(sq(0, 0, 40, 30), sq(5, 5, 20, 20)), true); assert.equal(X.bimMnOver(sq(5, 5, 20, 20), sq(0, 0, 40, 30)), true); assert.equal(X.bimMnOver(sq(0, 10, 40, 5), sq(15, 0, 5, 40)), true);
  assert.equal(X.bimMnOver(sq(0, 0, 40, 30), sq(40, 0, 5, 5)), false); assert.equal(X.bimMnOver(sq(0, 0, 40, 30), sq(50, 0, 5, 5)), false);
});
test('C-12 a generated mass with no usage keeps its own floor to floor; a usage gives it another', () => {
  assert.equal(X.bimMassFtf({ massing: { ftf: 3.2 } }, null), 3.2); assert.equal(X.bimMassFtf({ massing: { ftf: 3.2 } }, { ftf: 3.6 }), 3.6); assert.equal(X.bimMassFtf({}, null), 3);
});
test('at its limit, give or take the building\'s millimetres, is not over it', () => {
  const c = (v) => X.bimPaChips({ gfa: v, gfaMax: 9000 }, 1e9, () => 1)[0].over; assert.equal(c(9000.1), false); assert.equal(c(9002), true);
});
