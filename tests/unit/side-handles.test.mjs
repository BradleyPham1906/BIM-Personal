// V393 (docs/work-orders/v393/SPEC.md part 1): an arrow on each side of the chosen building.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine(), W = 1160, H = 800;
document.getElementById = () => null; document.querySelector = () => null; document.querySelectorAll = () => [];   /* an empty page */
E.el.cv = { width: W, height: H, clientWidth: W, clientHeight: H, getBoundingClientRect: () => ({ width: W, height: H, left: 0, top: 0 }) };
E.A3D.on = false; E.A3D_UNITS.key = 'm'; E.A3D.cam = { yaw: 0.7, pitch: 0.5, dist: 60, tx: 0, ty: 5, tz: 0 };
const V = () => E.camVecs(E.A3D.cam), B = { x0: 0, y0: 0, x1: W, y1: H };
const up = (R, y0, y1) => { const n = R.length; return { v: [...R.map((p) => [p[0], y0, p[1]]), ...R.map((p) => [p[0], y1, p[1]])], f: [R.map((_, i) => i), R.map((_, i) => 2 * n - 1 - i), ...R.map((_, i) => [i, i + n, (i + 1) % n + n, (i + 1) % n])] }; };
const prism = (x, z, w, d, y0, y1) => up([[x, z], [x, z + d], [x + w, z + d], [x + w, z]], y0, y1);
const solid = (id, m, more = {}) => ({ id, t: 'solid', name: id, pos: [0, 0, 0], mesh: m, layer: 'model', ...more });
const only = (...L) => { E.A3D.objs = L; E.A3D.sel = L[0].id; E.A3D.selSet = [L[0].id]; E.A3D.face = null; E.A3D.meshes = {}; return L[0]; };
const place = (o, more = {}) => { const P = E.bimObjScreenPoints(o, V(), W, H); return E.bimEhPlace({ ids: [o.id], knob: E.bimShKnob(P, B), ...more }, { P, B }, V(), W, H); };
const size = (id) => { const b = E.objBBox(E.objById(id)); return [0, 1, 2].map((k) => Math.round((b.mx[k] - b.mn[k]) * 1e6) / 1e6); };
const by = (o, n) => E.bimEhSides(o).find((e) => Math.abs(e.N[0] - n[0]) + Math.abs(e.N[2] - n[1]) < 1e-6);
const k = (o, n) => { const e = by(o, n), c = E.toScreen(e.C, V(), W, H); return { id: o.id, side: { C: e.C.slice(), N: e.N.slice(), i: 0 }, x: c[0], y: c[1], ax: c[0], ay: c[1], cx: c[0], cy: c[1], u: [1, 0] }; };

test('a box of a building has four sides, each with how far it is across', () => {
  const S = E.bimEhSides(only(solid('a', prism(-10, -6, 20, 12, 0, 12)))); assert.equal(S.length, 4); assert.deepEqual([...S.map((e) => Math.round(e.deep * 1e6) / 1e6)].sort((a, b) => a - b), [12, 12, 20, 20]); S.forEach((e) => assert.equal(e.C[1], 6));
});
test('they point out, whichever way the faces run', () => {
  const m = prism(-10, -6, 20, 12, 0, 12), o = only(solid('a', { v: m.v, f: m.f.map((f) => f.slice().reverse()) })); E.bimEhSides(o).forEach((e) => assert.ok(e.C[0] * e.N[0] + e.C[2] * e.N[2] > 0));
});
test('an L: the length is to the first side met, straight in; a slanted side has none', () => {
  const L = only(solid('l', up([[0, 0], [0, 20], [8, 20], [8, 6], [30, 6], [30, 0]], 0, 9))); assert.equal(E.bimEhSides(L).length, 6);
  const right = E.bimEhSides(L).find((e) => e.N[0] > 0.99 && e.C[0] > 20), left = by(L, [-1, 0]); assert.ok(Math.abs(right.deep - 30) < 1e-6); assert.ok(Math.abs(left.deep - 8) < 1e-6);
  const S = only(solid('s', up([[0, 0], [0, 10], [14, 10], [10, 0]], 0, 9))); assert.equal(E.bimEhSides(S).find((e) => e.N[0] > 0.5).deep, null);
});
test('a box primitive has them; a map building, a pinned one, a round one and a sketch do not', () => {
  assert.equal(E.bimEhSides(only({ id: 'b', t: 'box', name: 'b', pos: [0, 0, 0], prm: { Length: 10000, Width: 8000, Height: 6000 }, layer: 'model' })).length, 4);
  const p = prism(-5, -5, 10, 10, 0, 9); assert.equal(E.bimEhSides(only(solid('c', p, { context: { kind: 'building' } }))).length, 0); assert.equal(E.bimEhSides(only(solid('d', p, { locked: true }))).length, 0); assert.equal(E.bimEhSides(only(solid('e', p, { envelope: true }))).length, 0);
  assert.equal(E.bimEhSides(only(solid('r', up(Array.from({ length: 40 }, (_, i) => [8 * Math.cos(-i * Math.PI / 20), 8 * Math.sin(-i * Math.PI / 20)]), 0, 9)))).length, 0);
  assert.equal(E.bimEhSides(only({ id: 's', t: 'sketch', name: 's', pos: [0, 0, 0], y: 0, closed: true, pts: [[0, 0], [5, 0], [5, 5]], layer: 'model' })).length, 0);
});
test('in 3D those turned to the viewer have one, clear of the other handles; in a plan all four', () => {
  const o = only(solid('a', prism(-10, -6, 20, 12, 0, 12))), L = place(o); assert.equal(L.length, 2); L.forEach((q) => { const e = [V().eye[0] - q.side.C[0], V().eye[2] - q.side.C[2]]; assert.ok(e[0] * q.side.N[0] + e[1] * q.side.N[2] > 0); });
  const M = place(o, { roof: { x: L[0].x, y: L[0].y } }); assert.equal(M.length, 2, 'moved along its side'); M.forEach((q) => assert.ok(Math.hypot(q.x - L[0].x, q.y - L[0].y) > 20)); assert.equal(place(o, { storeys: { x: 0, y: 0, w: W, h: H } }).length, 0, 'no room: none');
  E.A3D.cam.dist = 900; assert.equal(place(o).length, 0, 'too small on screen'); E.A3D.cam.dist = 60;
  assert.equal(E.bimEhHit(L, L[1].x + 3, L[1].y), 1); assert.equal(E.bimEhHit(L, 0, 0), -1);
});
test('a length typed moves that side only; Undo has one step', () => {
  const o = only(solid('a', prism(-10, -6, 20, 12, 0, 12))), q = k(o, [1, 0]), n = E.UNDO_STACK.length; assert.equal(E.bimPushValue(5, q), null); assert.deepEqual(size('a'), [25, 12, 12]); assert.equal(E.objBBox(E.objById('a')).mn[0], -10); assert.equal(E.UNDO_STACK.length, n + 1); assert.equal(E.A3D.face, null); assert.equal(E.A3D.sel, 'a');
  assert.equal(E.bimEhOf(q), null, 'the old place has no side'); assert.ok(E.bimPushValue(-40, k(E.objById('a'), [1, 0])), 'not through the other side'); assert.deepEqual(size('a'), [25, 12, 12]);
});
test('while it is dragged the read-out says the length, and no storeys', () => {
  const o = only(solid('a', prism(-10, -6, 20, 12, 0, 12))), d = E.bimRhPress(k(o, [1, 0]), [500, 400], null); d.moved = true; E.setDrag(d); assert.ok(E.bimPushBegin(d, true)); d.free = true; E.bimPushTo(3); const s = E.bimPushReadout(d); assert.match(s, /^LENGTH 23/); assert.doesNotMatch(s, /storey/); E.setDrag(null); E.bimPushBack(d); assert.deepEqual(size('a'), [20, 12, 12]);
});
test('a length written on a side says which way the side runs', () => { const L = E.bimSdLabels([[0, 0], [100, 0], [100, 80], [0, 80]], (p) => [p[0], p[1]], () => [0, 1, 0]); L.forEach((s) => assert.ok(Math.abs(Math.hypot(s.ux, s.uy) - 1) < 1e-9)); });
