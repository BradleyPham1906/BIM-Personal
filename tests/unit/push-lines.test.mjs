// V382 (docs/work-orders/v382/SPEC.md): a side of a building that is pushed is pulled into line with what is near it, and to an equal gap.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine(), W = 1160, H = 800;
E.el.cv = { width: W, height: H, clientWidth: W, clientHeight: H, getBoundingClientRect: () => ({ width: W, height: H, left: 0, top: 0 }) };
/* seen from above and the south, 10 pixels a metre along x */
const PX = 10, cam = (dist) => { E.A3D.cam = { yaw: 0, pitch: 0.9, dist, tx: 0, ty: 0, tz: 0 }; const V = E.camVecs(E.A3D.cam), s = (p) => E.toScreen(p, V, W, H); return Math.abs(s([1, 0, 0])[0] - s([0, 0, 0])[0]); };
E.A3D.on = false; E.A3D.flat = true; cam(200 * cam(200) / PX);
const S = (p) => E.toScreen(p, E.camVecs(E.A3D.cam), W, H), up = (x) => +x.toFixed(6);
const rect = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]];
const turn = (R, deg) => { const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180); return R.map((p) => [p[0] * c - p[1] * s, p[0] * s + p[1] * c]); };
const prism = (R0, y0, y1) => { const R = R0.reduce((a, p, i) => { const q = R0[(i + 1) % R0.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? R0 : [...R0].reverse(), n = R.length; return { v: [...R.map((p) => [p[0], y0, p[1]]), ...R.map((p) => [p[0], y1, p[1]])], f: [R.map((_, i) => i), R.map((_, i) => 2 * n - 1 - i), ...R.map((_, i) => [i, n + i, n + (i + 1) % n, (i + 1) % n])] }; };
const solid = (id, R, y1 = 9, more = {}) => ({ id, t: 'solid', name: id, pos: [0, 0, 0], mesh: prism(R, more.y0 || 0, y1), layer: 'model', ...more }), map = { context: { kind: 'building' } };
const me = () => solid('me', rect(-9, -6, 18, 12));   /* its east side stands at x = 9 */
/* the side of objs' first that faces N and stands at P, pushed v metres by the pointer */
const push = (objs, v, { N = [1, 0, 0], P = [9, 4.5, 0], ev = null } = {}) => {
  const o = objs[0]; E.A3D.objs = objs; E.A3D.sel = o.id; E.A3D.selSet = [o.id]; E.A3D.face = { id: o.id, key: 'solid', N, outward: true, seed: P };
  const a = S(P), b = S(P.map((x, k) => x + N[k] * v)), d = E.bimPushPress([a[0], a[1]], ev); d.moved = true; E.setDrag(d); assert.ok(E.bimPushBegin(d, true), 'the push begins');
  E.bimPushApply([b[0], b[1]]); const h = E.bimPushHeld(d), r = { d: up(d.dist), say: h ? h.say : '', D: h && h.D, at: d.snapAt, out: E.bimPushReadout(d), b: E.objBBox(E.objById(o.id)) }; E.setDrag(null); E.A3D.face = null; return r;
};
/* a neighbour across the street, whose east side stands at x */
const across = (x, more) => solid('n', rect(x - 14, 20, 14, 12), 9, more);

test('a pushed side comes in line with a neighbour\'s, and says so', () => {
  let r = push([me(), across(12)], 2.6); assert.deepEqual([r.d, r.say, up(r.b.mx[0]), up(r.b.mn[0])], [3, 'In line', 12, -9]); assert.match(r.out, /\+3 m {3}In line$/);
  assert.equal(r.D.G.length, 1); assert.deepEqual([r.D.G[0].a[0], r.D.G[0].b[0]].map(up), [12, 12], 'the dashed line stands there'); assert.equal(r.at, null, 'and not a corner as well');
  assert.deepEqual([push([me(), across(12)], 3.5).d, push([me(), across(12)], 2.3).d], [3, 2.3], 'from six pixels off, not seven'); assert.equal(push([me(), across(6)], -2.7).d, -3, 'and pushed in');
  assert.equal(push([me(), across(12, map)], 2.8).d, 3); assert.equal(push([me(), across(12, map)], 2.6).d, 2.6, 'the map\'s from half as far');
});
test('never further than it was pushed, and not held where it stood', () => {
  assert.equal(push([me(), across(9.4)], 0.1).d, 0.1); assert.equal(push([me(), across(9.4)], 0.3).d, 0.4); assert.equal(push([me(), across(9)], 0.3).d, 0.3, 'in line at the start: it leaves at once');
});
test('it goes against a building beside it, and never into one', () => {
  const by = solid('by', rect(14, -4, 10, 8)); let r = push([me(), by], 4.7); assert.deepEqual([r.d, r.say], [5, 'Touching']);
  assert.equal(push([me(), by, solid('far', rect(6, 30, 14, 12))], 10.8).d, 10.8, 'in line with the far one it would stand in the one beside it');
  assert.equal(push([me(), solid('up', rect(14, -4, 10, 8), 30, { y0: 20 }), solid('far', rect(6, 30, 14, 12))], 10.8).d, 11, 'one that is above it is not in the way');
});
test('the gap comes equal to the one behind it, and to the next in the row', () => {
  const west = solid('w', rect(-25, -6, 12, 12)), east = solid('e', rect(20, -6, 12, 12));   /* 4 m to the west, 11 to the east */
  let r = push([me(), west, east], 6.8); assert.deepEqual([r.d, r.say], [7, 'Equal gaps']); assert.deepEqual(r.D.B.map((b) => up(b.d)), [4, 4]);
  r = push([me(), east, solid('e2', rect(37, -6, 12, 12))], 5.7); assert.deepEqual([r.d, r.say, r.D.B.length], [6, 'Equal gaps', 2]);
  r = push([me(), east, solid('e2', rect(37, -6, 12, 12)), solid('e3', rect(54, -6, 12, 12))], 5.7); assert.equal(r.D.B.length, 3, 'the row goes on');
});
test('a wing of an L comes level with the other', () => {
  const L = solid('me', [[-9, -6], [9, -6], [9, 0], [2, 0], [2, 6], [-9, 6]]); const r = push([L], 6.7, { P: [2, 4.5, 3] }); assert.deepEqual([r.d, r.say], [7, 'In line']); assert.equal(up(r.b.mx[0]), 9);
});
test('at any angle, with its own kind only', () => {
  const o = solid('me', turn(rect(-9, -6, 18, 12), 30)), n = solid('n', turn(rect(-2, 20, 14, 12), 30)), N = turn([[1, 0]], 30)[0], P = turn([[9, 0]], 30)[0];
  assert.deepEqual([push([o, n], 2.7, { N: [N[0], 0, N[1]], P: [P[0], 4.5, P[1]] }).d, push([o, n], 2.7, { N: [N[0], 0, N[1]], P: [P[0], 4.5, P[1]] }).say], [3, 'In line']);
  assert.equal(push([me(), solid('n', turn(rect(-2, 20, 14, 12), 8))], 2.7).say.replace(/.*corner/, ''), '', 'eight degrees apart is not in line');
});
test('the lot line and the setback line', () => {
  const lot = { id: 'lot', t: 'property', name: 'Lot', layer: 'model', pos: [0, 0, 0], y: 0, start: [-20, -15], legs: [{ az: 90, d: 40 }, { az: 180, d: 30 }, { az: 270, d: 40 }, { az: 0, d: 30 }], setbacks: [3, 3, 3, 3] };
  assert.deepEqual([push([me(), lot], 7.7).say, push([me(), lot], 10.7).say], ['On the setback line', 'On the lot line']); assert.equal(push([me(), lot], 7.7).d, 8);
});
test('Shift, and each kind by itself, turn it off', () => {
  assert.equal(push([me(), across(12)], 20, { ev: { shiftKey: true } }).say, ''); E.A3D_OSNAP.line = false; E.A3D_OSNAP.gap = false;
  try { assert.equal(push([me(), solid('e', rect(20, -6, 12, 12)), solid('e2', rect(37, -6, 12, 12))], 5.7).d, 5.7); } finally { delete E.A3D_OSNAP.line; delete E.A3D_OSNAP.gap; }
});
test('a curved side, a slope and a roof are not sides', () => {
  assert.equal(E.bimPlSide([[1, 0, 0], [0.7, 0, 0.7], [0.7, 3, 0.7], [1, 3, 0]], [1, 0, 0]), null); assert.equal(E.bimPlSide([[1, 0, 0], [1, 0, 2], [1, 3, 2]], [0.9, 0.4, 0]), null); assert.ok(E.bimPlSide([[1, 0, 0], [1, 0, 2], [1, 3, 2], [1, 3, 0]], [1, 0, 0]));
});
