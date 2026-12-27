/* V397 (docs/work-orders/v397/SPEC.md): a lot split into smaller lots */
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const X = loadEngine();
const D = { w: 15, a: 450, road: 12, turn: X.BIM_LS.turn, dead: X.BIM_LS.dead, even: 'widths' }, R = (w, d) => [[0, 0], [w, 0], [w, d], [0, d]];
const plan = (ring, streets, o) => X.bimLsPlan({ ...D, ring, streets, ...o }), area = (P) => Math.abs(X.bimLsSum(P)), near = (a, b, e = 0.05) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const front = (l) => l.ring.reduce((s, p, i) => { const q = l.ring[(i + 1) % l.ring.length]; return s + (l.front[i] ? Math.hypot(p[0] - q[0], p[1] - q[1]) : 0); }, 0);
const turned = (P, a) => P.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a) + 30, x * Math.sin(a) + y * Math.cos(a) - 20]);
/* what holds for every split: nothing lost, nothing twice, every lot big enough and on a street or a road */
function sound(N, ring, o) {
  const S = { ...D, ...o };
  near(N.lots.reduce((s, l) => s + l.area, 0) + N.area + N.left, area(ring), 0.5);
  near(N.roads.reduce((s, P) => s + area(P), 0), N.area, 0.5);
  N.lots.forEach((l) => { near(l.area, area(l.ring), 0.2); assert.ok(l.area >= S.a * 0.998, `area ${l.area}`); assert.ok(front(l) >= S.w * 0.79, `front ${front(l)}`); assert.equal(l.front.length, l.ring.length); });
  for (let k = 0; k < 400; k++) {   /* a point is in one lot at most, and in no road as well */
    const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), u = (k * 0.61803) % 1, v = (k * 0.41421) % 1, p = [Math.min(...xs) + u * (Math.max(...xs) - Math.min(...xs)) + 0.013, Math.min(...ys) + v * (Math.max(...ys) - Math.min(...ys)) + 0.017];
    assert.ok(N.lots.filter((l) => X.bimPointInPoly(p, l.ring)).length + N.roads.filter((P) => X.bimPointInPoly(p, P)).length <= 1, 'twice at ' + p);
  }
}

test('a shallow lot is one row, equal in width, with no road', () => {
  const N = plan(R(62, 30), [0]); sound(N, R(62, 30));
  assert.equal(N.lots.length, 4); assert.equal(N.ways, 0); assert.equal(N.plain, 4); N.lots.forEach((l) => near(l.area, 465)); near(N.left, 0);
});
test('a shallower one gives wider lots, never smaller ones', () => {
  const N = plan(R(60, 20), [0]); assert.equal(N.lots.length, 2); near(N.lots[0].area, 600); assert.equal(plan(R(12, 30), [0]), null); assert.equal(plan(R(60, 30), []), null);
});
test('a deep lot takes a road where that gives more, with a turning circle past 150 ft', () => {
  const P = R(80, 120), N = plan(P, [0]); sound(N, P);
  assert.equal(N.lots.length, 14); assert.equal(N.ways, 1); assert.equal(N.plain, 5); assert.ok(N.dead && N.round); near(N.len, 120, 0.1);
  const xs = N.roads.flat().map((p) => p[0]); near(Math.max(...xs) - Math.min(...xs), 29.26, 0.2);
  const M = plan(P, [0], { none: true }); assert.equal(M.lots.length, 5); assert.equal(M.ways, 0);
});
test('a short dead end has no circle, a road from street to street neither', () => {
  const A = plan(R(76, 44), [0]), B = plan(R(75, 120), [0, 2]); if (A.ways) assert.equal(A.round, false);
  sound(B, R(75, 120)); assert.equal(B.ways, 1); assert.equal(B.dead, false); assert.equal(B.round, false); assert.equal(B.lots.length, 16);
});
test('streets at the front and the back: two rows, back to back', () => {
  const P = R(80, 70), N = plan(P, [0, 2]); sound(N, P); assert.equal(N.lots.length, 10); assert.equal(N.ways, 0); N.lots.forEach((l) => near(l.area, 560));
});
test('turned, and drawn the other way round, it is the same split', () => {
  const P = R(80, 120), n = plan(P, [0]).lots.map((l) => l.area).sort();
  [0.4, 2, 4.5].forEach((a) => { const Q = turned(P, a), N = plan(Q, [0]); sound(N, Q); assert.equal(N.lots.length, n.length); });
  const C = P.slice().reverse(), N = plan(C, [2]); sound(N, C); assert.equal(N.lots.length, n.length);
});
test('slanted, bent, L-shaped and three-sided lots: nothing lost, nothing twice', () => {
  [[[[0, 0], [60, 0], [70, 40], [10, 40]], [0]], [[[0, 0], [120, 0], [120, 40], [50, 40], [50, 120], [0, 120]], [0]], [[[0, 0], [90, 0], [45, 70]], [0]], [[[0, 0], [260, 10], [240, 150], [-10, 130]], [0]],
    [[[0, 0], [40, 0], [40, 90], [0, 90]], [0, 1]], [[[0, 0], [50, 0], [100, 6], [96, 110], [40, 90], [-4, 104]], [0, 1]], [[[0, 0], [100, 0], [100, 100], [60, 100], [60, 30], [40, 30], [40, 100], [0, 100]], [0]]].forEach(([P, s]) => {
    ['widths', 'areas'].forEach((even) => { const N = plan(P, s, { even }); assert.ok(N, JSON.stringify(P)); sound(N, P); });
  });
  const N = plan([[0, 0], [60, 0], [70, 40], [10, 40]], [0]); assert.equal(N.lots.length, 4); near(N.left, 0);   /* the side lines run as the lot's own */
});
test('a road has to earn its land; the most lots only when they are asked for', () => {
  const P = R(36.576, 87.782), o = { w: 15.24, a: 464.5, road: 12.192 }, N = plan(P, [0], o), M = plan(P, [0], { ...o, most: true });   /* a real lot of 120 by 288 ft */
  assert.equal(N.ways, 0); assert.equal(N.lots.length, 2); assert.equal(N.more.n, M.lots.length); assert.ok(M.lots.length > 2 && M.ways === 1); assert.equal(M.more, null); sound(M, P, o);
  assert.ok((M.lots.length - M.plain) * M.lots[0].area < M.area);
});
test('a front with a bend too slight to see is one front', () => {
  const P = [[0, 0], [72.3, 0], [78.8, 0.0006], [78.8, 37.8], [0, 37.8]], N = plan(P, [0, 1], { w: 15.24, a: 464.5 }); sound(N, P); assert.equal(N.lots.length, 5); near(N.left, 0, 0.1);
});
test('equal areas are equal', () => {
  const P = [[0, 0], [100, 0], [100, 30], [0, 60]], N = plan(P, [0], { even: 'areas', none: true }), a = N.lots.map((l) => l.area); sound(N, P); near(Math.max(...a) - Math.min(...a), 0, 0.5);
});
test('a line through a shape cuts it whole, however it bends', () => {
  const U = [[0, 0], [100, 0], [100, 100], [60, 100], [60, 30], [40, 30], [40, 100], [0, 100]], Z = X.bimLsCut(U, 1, 50);
  assert.equal(Z.a.length, 2); assert.equal(Z.b.length, 1); near([...Z.a, ...Z.b].reduce((s, P) => s + area(P), 0), area(U));
  const Y = X.bimLsCut(U, 1, 30); near([...Y.a, ...Y.b].reduce((s, P) => s + area(P), 0), area(U)); assert.equal(Y.a.length, 2);
  assert.deepEqual(X.bimLsCut(U, 0, 200).a, []);
});
test('setbacks: the street side, the side across from it, the others; the number stands inside', () => {
  const N = plan(R(60, 30), [0]); assert.deepEqual(X.bimLsBacks(N.lots[1], { front: 5, side: 2, rear: 7 }).slice().sort(), [2, 2, 5, 7]);
  const l = N.lots[1], b = X.bimLsBacks(l, { front: 5, side: 2, rear: 7 }); assert.equal(b[l.front.indexOf(true)], 5); assert.equal(b[(l.front.indexOf(true) + 2) % 4], 7);
  const C = [[0, 0], [100, 0], [100, 10], [10, 10], [10, 90], [100, 90], [100, 100], [0, 100]]; assert.ok(X.bimPointInPoly(X.bimLsMid(C), C));
});
test('Philadelphia: the least lot of each district with one, and it is enough for its homes', () => {
  assert.deepEqual(X.BIM_ZD_PHL['RSA-5'].lot, [16, 1440]); assert.deepEqual(X.BIM_ZD_PHL['RSD-1'].lot, [75, 10000]); assert.deepEqual(X.BIM_ZD_PHL['RM-1'].lot, [16, 1440]); assert.equal(X.BIM_ZD_PHL['CMX-2'].lot, undefined);
  Object.values(X.BIM_ZD_PHL).forEach((d) => { if (d.lotSay) assert.ok(X.BIM_ZD_SAY[d.lotSay]); });
  const N = plan(R(48, 30), [0], { w: 16 * 0.3048, a: 1440 * 0.09290304 }); assert.equal(N.lots.length, 9);
});
test('the menu on the ground of the lot offers it', () => {
  const k = (F) => X.bimOmRows(F).map((r) => r.k); assert.ok(k({ n: 0, own: true }).includes('split')); assert.ok(!k({ n: 0 }).includes('split')); assert.match(X.bimOmRows({ n: 0, own: true, part: 'Lot 3' }).find((r) => r.k === 'shape').t, /Lot 3/);
});
test('a big site is worked out quickly', () => {
  const t = Date.now(), P = R(500, 400), N = plan(P, [0]); assert.ok(N.lots.length > 200, N.lots.length); assert.ok(Date.now() - t < 1500, Date.now() - t);
});
