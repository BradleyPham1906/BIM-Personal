// V380 (docs/work-orders/v380/SPEC.md): Space evenly, and choosing several one by one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine(), T = [];
E.el.cv = { width: 1160, height: 800, clientWidth: 1160, clientHeight: 800, getBoundingClientRect: () => ({ width: 1160, height: 800, left: 0, top: 0 }) };
E.A3D.on = false;
const up = (x) => Math.round(x * 1000) / 1000 + 0;
const rect = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]], turn = (R, a) => R.map(([x, z]) => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)]);
const th = (id, P, more) => ({ id, name: id, P, mid: false, lock: false, ...more }), row = (xs, w = 10, d = 12) => xs.map((x, i) => th('b' + i, rect(x, 0, w, d)));
/* {id: [dx, dz]} of everything that moves */
const moves = (S) => Object.fromEntries((S.U || []).flatMap((k, j) => (Math.abs(S.D[j]) < 1e-6 ? [] : k.T.map((t) => [t.id, [up(S.u[0] * S.D[j]), up(S.u[1] * S.D[j])]]))));

test('three in a row: the ends stay, the gaps are made the same', () => {
  const S = E.bimSeWork(row([0, 14, 50])); assert.ok(S.ok); assert.equal(up(S.g), 15); assert.deepEqual(moves(S), { b1: [11, 0] }); assert.deepEqual(E.bimSeBars(S).map((b) => up(b.d)), [15, 15]);
  assert.deepEqual(E.bimSeBars(S).map((b) => [b.a, b.b].map((p) => p.map(up))), [[[10, 6], [25, 6]], [[35, 6], [50, 6]]], 'a bar across each');
  const W = E.bimSeWork([th('a', rect(0, 0, 10, 12)), th('wide', rect(12, 0, 20, 12)), th('c', rect(40, 0, 6, 12)), th('d', rect(60, 0, 4, 12))]); assert.equal(up(W.g), 8); assert.deepEqual(moves(W), { wide: [6, 0], c: [6, 0] });
});
test('whatever the order they were chosen in, and across the page as well as along it', () => {
  assert.deepEqual(moves(E.bimSeWork([2, 0, 1].map((i) => row([0, 14, 50])[i]))), { b1: [11, 0] });
  assert.deepEqual(moves(E.bimSeWork(row([0, 14, 50]).map((t) => ({ ...t, P: t.P.map(([x, z]) => [z, x]) })))), { b1: [0, 11] });
});
test('a street that runs at an angle: along its buildings\' sides, and none leaves the building line', () => {
  const a = 0.35, S = E.bimSeWork([rect(0, 0, 10, 12), rect(14, 3, 10, 12), rect(50, 1, 10, 12)].map((R, i) => th('b' + i, turn(R, a)))); assert.ok(S.ok);
  assert.deepEqual(moves(S).b1.map((x) => up(x)), [11 * Math.cos(a), 11 * Math.sin(a)].map(up)); assert.equal(up(S.g), 15);
});
test('round things and a row of their own angle go along the line of their middles', () => {
  const ring = (x, z, r) => Array.from({ length: 24 }, (_, i) => [x + r * Math.cos(i * Math.PI / 12), z + r * Math.sin(i * Math.PI / 12)]), S = E.bimSeWork([th('a', ring(0, 0, 2)), th('b', ring(6, 6, 2)), th('c', ring(30, 30, 2))]), m = moves(S).b;
  assert.ok(Math.abs(m[0] - m[1]) < 1e-6 && Math.abs(m[0] - 9) < 0.01, 'to the middle, on the slant'); assert.equal(E.bimSeSide(ring(0, 0, 2)), null); assert.ok(Math.abs(E.bimSeSide(turn(rect(0, 0, 9, 4), 0.2)) - 0.2) < 1e-9);
  const L = E.bimSeWork([rect(0, 0, 4, 4), rect(10, 10, 4, 4), rect(40, 40, 4, 4)].map((R, i) => th('b' + i, R))); assert.ok(Math.abs(moves(L).b1[0] - moves(L).b1[1]) < 1e-6, 'a row at 45 degrees to its buildings');
});
test('a tower and its podium move as one; so do the houses of one column of a grid', () => {
  const S = E.bimSeWork([th('a', rect(0, 0, 10, 12)), th('podium', rect(14, 0, 12, 12)), th('tower', rect(16, 2, 6, 6)), th('c', rect(60, 0, 10, 12))]); assert.deepEqual(moves(S), { podium: [15, 0], tower: [15, 0] });
  const G = []; [0, 14, 50].forEach((x, i) => [0, 20, 60].forEach((z, j) => G.push(th('g' + i + j, rect(x, z, 10, 12))))); const go = (L, S) => L.map((t) => ({ ...t, P: t.P.map(([x, z]) => { const d = moves(S)[t.id] || [0, 0]; return [x + d[0], z + d[1]]; }) }));
  const A = E.bimSeWork(G); assert.deepEqual(moves(A), { g01: [0, 10], g11: [0, 10], g21: [0, 10] }, 'the longer way first'); assert.equal(up(A.g), 18);
  const B = E.bimSeWork(go(G, A)); assert.ok(B.ok, 'again: the other way'); assert.deepEqual(moves(B), { g10: [11, 0], g11: [11, 0], g12: [11, 0] }); assert.equal(up(B.g), 15);
  const C = E.bimSeWork(go(go(G, A), B)); assert.deepEqual([C.even, up(C.g), up(C.two)], [true, 18, 15], 'then it is even both ways');
});
test('a turned square grid goes by its buildings\' sides', () => {
  const a = 0.6, G = []; [0, 25, 40].forEach((x, i) => [0, 20, 40].forEach((z, j) => G.push(th('g' + i + j, turn(rect(x, z, 10, 10), a))))); const S = E.bimSeWork(G); assert.ok(S.ok); assert.deepEqual(moves(S).g10, [-5 * Math.cos(a), -5 * Math.sin(a)].map(up));
});
test('columns are spaced from middle to middle', () => {
  const c = (id, x, w) => th(id, rect(x - w / 2, 0, w, 0.4), { mid: true }), S = E.bimSeWork([c('a', 0, 0.4), c('b', 2, 0.8), c('d', 9, 0.4)]); assert.ok(S.mid); assert.equal(up(S.g), 4.5); assert.deepEqual(moves(S), { b: [2.5, 0] });
});
test('what cannot be done is said, and nothing moves', () => {
  assert.deepEqual([E.bimSeWork(row([0, 40])).why, E.bimSeWork([...row([0, 40]), th('on', rect(1, 1, 5, 5))]).why], ['row', 'row']);
  const N = E.bimSeWork(row([0, 9, 18])); assert.deepEqual([N.why, up(N.short)], ['room', 2]); assert.ok(E.bimSeWork(row([0, 8, 20])).ok, 'touching is room enough'); assert.equal(up(E.bimSeWork(row([0, 8, 20])).g), 0);
  const L = row([0, 14, 50]); L[1].lock = true; assert.deepEqual([E.bimSeWork(L).why, E.bimSeWork(L).name], ['lock', 'b1']); L[1].lock = false; L[0].lock = L[2].lock = true; assert.ok(E.bimSeWork(L).ok, 'the ends may be locked');
  const even = E.bimSeWork(row([0, 25, 50])); assert.deepEqual([even.even, up(even.g), even.two], [true, 15, undefined]);
});

/* on the model */
const prism = (R0, y0, y1) => { const R = R0, n = R.length; return { v: [...R.map((p) => [p[0], y0, p[1]]), ...R.map((p) => [p[0], y1, p[1]])], f: [R.map((_, i) => i), R.map((_, i) => 2 * n - 1 - i), ...R.map((_, i) => [i, n + i, n + (i + 1) % n, (i + 1) % n])] }; };
const solid = (id, R, y0, y1, more = {}) => ({ id, t: 'solid', name: id, pos: [0, 0, 0], mesh: prism(R, y0, y1), layer: 'model', ...more });
const at = (id) => E.objById(id).pos.map(up), pick = (ids) => { E.A3D.sel = ids[0] || null; E.A3D.sel2 = null; E.A3D.selSet = ids.slice(); };
const street = () => { E.A3D.objs = [solid('a', rect(0, 0, 10, 12), 0, 9), solid('b', rect(14, 0, 10, 12), 0, 15), solid('top', rect(15, 1, 5, 5), 15, 21), solid('c', rect(50, 0, 10, 12), 0, 9), solid('map', rect(30, 0, 4, 4), 0, 6, { context: { kind: 'building' } }), { id: 'lot', t: 'property', name: 'Lot', pos: [0, 0, 0], start: [-5, -5], legs: [{ az: 90, d: 90 }, { az: 180, d: 40 }, { az: 270, d: 90 }, { az: 0, d: 40 }], setbacks: [] }, { id: 's', t: 'sketch', name: 's', pos: [2, 0, 0], y: 0, closed: true, pts: rect(70, 0, 4, 4), layer: 'model' }]; };
const run = (ids) => { pick(ids); const T = E.bimSeChosen().T, S = E.bimSeWork(T); if (S.ok) E.bimSeApply(S, T); return S; };
test('on the model: one undo step, what stands on a mass goes with it, the map and the lot stay out of it', () => {
  street(); const n = E.UNDO_STACK.length; assert.ok(run(['c', 'a', 'b', 'map', 'lot']).ok); assert.equal(E.UNDO_STACK.length, n + 1); assert.equal(E.bimSeChosen().left, 2);
  assert.deepEqual([at('a'), at('b'), at('top'), at('c'), at('map')], [[0, 0, 0], [11, 0, 0], [11, 0, 0], [0, 0, 0], [0, 0, 0]]); assert.ok(run(['a', 'b', 'c']).even, 'again: it is even'); assert.equal(E.UNDO_STACK.length, n + 1);
  street(); assert.ok(run(['a', 'b', 'top', 'c', 's']).ok, 'a drawn shape too, where it stands'); const x = [10, 14 + at('b')[0], 24 + at('b')[0], 50 + at('c')[0], 60 + at('c')[0], 72]; assert.deepEqual([x[1] - x[0], x[3] - x[2], x[5] - x[4]].map(up), Array(3).fill(up((76 - 34) / 3))); assert.deepEqual([at('top'), at('s')], [at('b'), [2, 0, 0]]);
});
test('fewer than three, and one that is locked between the ends: nothing moves and no undo step is made', () => {
  street(); const n = E.UNDO_STACK.length; for (const ids of [['a', 'b'], ['a', 'b', 'map'], ['a', 'b', 'top']]) assert.ok(!run(ids).ok, ids.join());
  E.objById('b').locked = true; assert.equal(run(['a', 'b', 'c']).why, 'lock'); assert.deepEqual([at('b'), E.UNDO_STACK.length], [[0, 0, 0], n]);
});
test('Ctrl and click adds a thing or takes it out; the first stays the first; the second of two is the pair\'s', () => {
  const S = (sel, sel2, selSet) => ({ sel, sel2, selSet }), t = E.bimPsToggle; assert.deepEqual(t(S(null, null, []), 'a'), S('a', null, ['a'])); assert.deepEqual(t(S('a', null, ['a']), 'b'), S('a', 'b', ['a', 'b'])); assert.deepEqual(t(S('a', 'b', ['a', 'b']), 'c'), S('a', null, ['a', 'b', 'c']), 'three: no pair');
  assert.deepEqual(t(S('a', null, ['a', 'b', 'c']), 'a'), S('b', 'c', ['b', 'c']), 'the first taken out'); assert.deepEqual(t(S('a', null, ['a']), 'a'), S(null, null, [])); assert.deepEqual(t(S('a', 'b', ['a']), 'c'), S('a', null, ['a', 'b', 'c']), 'a pair kept the old way');
  assert.deepEqual(E.bimPsLit(S('a', 'b', ['a', 'b'])), { a: 1, b: 2 }); assert.deepEqual(E.bimPsLit(S('a', null, ['a', 'b', 'c'])), { a: 1, b: 1, c: 1 }); assert.deepEqual([E.bimPsInk({ a: 1, b: 2 }, 'a', 'x'), E.bimPsInk({ a: 1, b: 2 }, 'b', 'x'), E.bimPsInk({}, 'a', 'x')], ['#4ea1ff', '#ffb454', 'x']);
});
test('the menu has Space evenly for several, and says why it is off for two', () => {
  const R = (n) => E.bimOmRows({ n, locked: 0, mass: false }).find((r) => r.k === 'even'); assert.equal(R(1), undefined); assert.equal(R(2).off, 'Select three or more'); assert.equal(R(3).off, '');
});
