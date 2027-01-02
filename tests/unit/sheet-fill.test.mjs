/* sheet-fill.test.mjs -- V434: views that fill a sheet, their numbers, and a sheet's name from them. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const X = loadEngine(), B = { x: 26, y: 16, w: 378, h: 268 }, TB = { x: 230, y: 251, w: 180, h: 36 };
const inside = (a, b) => a.x >= b.x - 1e-6 && a.y >= b.y - 1e-6 && a.x + a.w <= b.x + b.w + 1e-6 && a.y + a.h <= b.y + b.h + 1e-6;
const run = (n, T = [TB], p = null) => { let V = []; for (let i = 0; i < n; i++) { const P = X.bimSfPlan(B, V, T, p); if (!P) return null; V = V.map((v) => { const b = P.moves.find((m) => m.id === v.id).b; return { ...v, ...b, ar: X.bimSfSig(b) }; }).concat([{ id: 'e' + i, ...P.b, ar: X.bimSfSig(P.b) }]); } return V; };
test('the room is the largest place clear of the title block, at the foot or at the side', () => {
  assert.deepEqual(X.bimSfRoom(B, [TB]), { x: 26, y: 16, w: 378, h: 229 });
  assert.deepEqual(X.bimSfRoom(B, [{ x: 340, y: 10, w: 70, h: 277 }]), { x: 26, y: 16, w: 308, h: 268 });
  assert.deepEqual(X.bimSfRoom(B, []), B); assert.equal(X.bimSfRoom(B, [{ x: 0, y: 0, w: 500, h: 500 }]), null);
});
test('one view fills the sheet; up to nine share it, whole, apart, and clear of the title block', () => {
  assert.ok(run(1)[0].w * run(1)[0].h > 0.6 * 420 * 297);
  for (let n = 1; n <= 9; n++) { const V = run(n); assert.equal(V.length, n); V.forEach((v, i) => { const t = { ...v, h: v.h + 10 }; assert.ok(inside(t, B), n + ' inside'); assert.ok(!X.bimSfHits(t, TB, 0), n + ' title block'); V.slice(i + 1).forEach((q) => assert.ok(!X.bimSfHits(t, { ...q, h: q.h + 10 }, 0), n + ' apart')); }); }
});
test('a view dropped at the left is first, and the others keep their order', () => {
  const V = run(2), P = X.bimSfPlan(B, V, [TB], [30, 20]); assert.ok(P.moves.every((m) => m.b.x > P.b.x || m.b.y > P.b.y)); assert.deepEqual(P.moves.map((m) => m.id), ['e0', 'e1']);
});
test('a sheet laid out by hand is left alone', () => {
  const V = run(2); assert.equal(X.bimSfPlan(B, [{ ...V[0], x: 40 }, V[1]], [TB], null), null); assert.equal(X.bimSfPlan(B, [{ ...V[0], lk: true }, V[1]], [TB], null), null);
  assert.equal(X.bimSfPlan(B, V, [TB, { x: 60, y: 60, w: 10, h: 10 }], null), null, 'something is drawn on a view'); assert.equal(X.bimSfPlan(B, [], [{ x: 20, y: 10, w: 390, h: 250 }], null), null, 'no room');
});
test('numbers stay with their views; the next free one is given', () => {
  const m = (id, no, o) => ({ id, t: 'map', vno: no, ...o });
  assert.deepEqual({ ...X.bimVnGive([m('a'), m('b'), { id: 'r', t: 'rect' }]) }, { a: '1', b: '2' }); assert.deepEqual({ ...X.bimVnGive([m('b', '2'), m('c')]) }, { b: '2', c: '1' });
  assert.deepEqual({ ...X.bimVnGive([m('a', '1'), m('b', '1'), m('c', 'A')]) }, { a: '1', b: '2', c: 'A' }); assert.deepEqual({ ...X.bimVnGive([m('p', '1', { pm: 1 }), m('a', '1')]) }, { p: '2', a: '1' });
});
test('a sheet is named after its views', () => {
  const N = (...L) => X.bimSfName(L.map(([k, nm]) => ({ k, nm })));
  assert.equal(N(), 'Untitled'); assert.equal(N(['plan', 'Floor Plan: Level 1']), 'Floor Plan: Level 1'); assert.equal(N(['plan', 'Level 1'], ['elev', 'Front']), 'Level 1 and Front'); assert.equal(N(['plan', 'a'], ['plan', 'b']), 'Floor Plans');
  assert.equal(N(['plan', 'a'], ['elev', 'b'], ['elev', 'c'], ['3d', 'd']), 'Floor Plan, Elevations and 3D View'); assert.equal(N(['flat', 'Section A'], ['flat', 'Section B']), 'Sections');
});
