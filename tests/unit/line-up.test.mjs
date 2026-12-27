// V379 (docs/work-orders/v379/SPEC.md): a dragged building is pulled into line with a neighbour's side or middle, and to equal gaps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
/* the plan from above, 10 pixels a metre: 116 m by 80 m about the origin */
E.el.cv = { width: 1160, height: 800, clientWidth: 1160, clientHeight: 800, getBoundingClientRect: () => ({ width: 1160, height: 800, left: 0, top: 0 }) };
const PX = 10, cam = (dist) => { E.A3D.cam = { yaw: 0, pitch: Math.PI / 2 - 1e-4, dist, tx: 0, ty: 0, tz: 0 }; const V = E.camVecs(E.A3D.cam), s = (p) => E.toScreen(p, V, 1160, 800); return Math.hypot(s([1, 0, 0])[0] - s([0, 0, 0])[0], s([1, 0, 0])[1] - s([0, 0, 0])[1]); };
E.A3D.flat = true; cam(200 * cam(200) / PX);
const prism = (R, y0, y1) => { const n = R.length; return { v: [...R.map((p) => [p[0], y0, p[1]]), ...R.map((p) => [p[0], y1, p[1]])], f: [R.map((_, i) => n - 1 - i), R.map((_, i) => n + i), ...R.map((_, i) => [i, (i + 1) % n, n + (i + 1) % n, n + i])] }; };
const rect = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]];
const ring = (r, x, z) => Array.from({ length: 48 }, (_, i) => [x + r * Math.cos(i * Math.PI / 24), z + r * Math.sin(i * Math.PI / 24)]);
const solid = (id, R, more = {}, y0 = 0, y1 = 12) => ({ id, t: 'solid', name: id, pos: [0, 0, 0], mesh: prism(R, y0, y1), layer: 'model', ...more });
const map = { context: { kind: 'building' } }, flat = [[1, 0, 0], [0, 0, -1]];
/* drags objs' ids by v in plan: where they are taken to, what it says and what it draws; null when nothing pulls */
const go = (objs, ids, v, { dirs = flat, set = {} } = {}) => {
  E.A3D.objs = objs; ids = [].concat(ids);
  const snaps = E.bimGizmoSnapSetup(ids), o = objs.find((x) => x.id === ids[0]), p = o.mesh ? [o.mesh.v[0][0] + 1, 0, o.mesh.v[0][2] + 1] : [0, 0, 0];
  E.setDrag({ giz: true, gk: 'plane', a: dirs[0], b: dirs[1], P0: p, ids, snaps, ...set });
  const r = E.bimGizmoSnapVec([v[0], v[2] ?? 0, v[1]], dirs);
  E.setDrag(null);
  return r && { x: +(r.v[0] - v[0]).toFixed(6) + 0, z: +(r.v[2] - v[1]).toFixed(6) + 0, y: r.v[1], say: r.lines ? r.lines.say : r.say, corner: !r.lines, G: r.lines && r.lines.G, B: r.lines && r.lines.B };
};
const pull = (r) => r && [r.x, r.z, r.say];
/* the neighbour stands at x 20 to 44, z -20 to -6; the one that moves is 22 by 10 and starts at x -40, z 10 */
const next = (more) => solid('n', rect(20, -20, 24, 14), more), me = (more) => solid('me', rect(-40, 10, 22, 10), more), to = (x, z) => [x + 40, z - 10];

test('a side is pulled into line with a side that faces the same way, and slides freely along it', () => {
  for (const x of [-30, -28.37, -25]) assert.deepEqual(pull(go([next(), me()], 'me', to(x, -19.5))), [0, -0.5, 'In line']);
  assert.deepEqual(pull(go([next(), me()], 'me', to(-30, -20.7))), [0, 0.7, 'In line'], 'from the other side of the line as well');
  assert.equal(go([next(), me()], 'me', to(-30, -19.1)), null, 'nine pixels are too far');
  const r = go([next(), me()], 'me', to(-30, -19.5)); assert.equal(r.G.length, 1);
  assert.deepEqual([r.G[0].a, r.G[0].b].map((p) => p.map((q) => +q.toFixed(6))).sort((a, b) => a[0] - b[0]), [[-30, -20], [44, -20]], 'the line runs through both');
});
test('not with a side that faces the other way, unless the two lie against each other', () => {
  assert.equal(go([next(), me()], 'me', to(-30, -30.3)), null);
  assert.deepEqual(pull(go([next(), me()], 'me', to(26, -30.3))), [0, 0.3, 'Touching']);
  assert.deepEqual(pull(go([next(), me()], 'me', to(26, -29.6))), [0, -0.4, 'Touching'], 'and from inside it, back to its side');
});
test('at any angle', () => {
  for (const deg of [10, 37, 63.4, 129, 200]) {
    const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180), t = (p) => [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
    const A = [solid('n', rect(-10, -20, 24, 14).map(t)), solid('me', rect(-5, 10, 22, 10).map(t))], r = go(A, 'me', t([10.5, -40.3]));   /* above it, its lower side 0.3 m from the other's upper */
    assert.equal(r.say, 'Touching'); const d = t([0, 0.3]); assert.ok(Math.hypot(r.x - d[0], r.z - d[1]) < 1e-5, deg + ' degrees');
  }
});
test('its middle is brought into line with the middle of the other', () => {
  const r = go([next(), me()], 'me', to(-30, -17.6)); assert.deepEqual(pull(r), [0, -0.4, 'Centres in line']); assert.equal(r.G[0].k, 'mid');
  const L = [[0, 0], [24, 0], [24, 5], [6, 5], [6, 14], [0, 14]].map((p) => [p[0] + 20, p[1] - 20]);
  assert.equal(go([solid('n', L), me()], 'me', to(-30, -17.6)), null, 'an L has no middle to line up with');
  assert.deepEqual(pull(go([solid('n', L), me()], 'me', to(-30, -19.5))), [0, -0.5, 'In line'], 'but it has sides');
});
test('in a row, the gap is made equal to the next one; between two, it stands halfway', () => {
  const r = go([next(), solid('n2', rect(54, -20, 16, 14)), me()], 'me', to(-12.5, -17)); assert.deepEqual(pull(r), [0.5, 0, 'Equal gaps']);
  assert.deepEqual(r.B.map((b) => +b.d.toFixed(6)), [10, 10]);
  const m = go([solid('l', rect(-50, -20, 24, 14)), solid('r', rect(30, -20, 16, 14)), me()], 'me', to(-8.6, -17)); assert.deepEqual(pull(m), [-0.4, 0, 'Equal gaps']);
  assert.deepEqual(m.B.map((b) => +b.d.toFixed(6)), [17, 17]);
  const four = go([...[0, 1, 2, 3, 4].map((i) => solid('q' + i, rect(-20 + i * 15, -20, 9, 14))), me()], 'me', to(-48.4, -17)); assert.deepEqual(four.B.map((b) => +b.d.toFixed(6)), [6, 6, 6, 6], 'a bar on each, four at the most');
  assert.equal(go([next(), solid('n2', rect(44.2, -20, 16, 14)), me()], 'me', to(-2.9, -17)), null, 'under 0.3 m is a joint, not a gap');
});
test('in line and at an equal gap at once', () => {
  const r = go([next(), solid('n2', rect(54, -20, 16, 14)), me()], 'me', to(-12.5, -19.5)); assert.deepEqual(pull(r), [0.5, -0.5, 'In line, equal gaps']);
});
test('a gap has nothing in it: the building between is the neighbour', () => {
  const r = go([solid('a', rect(20, -20, 8, 14)), solid('b', rect(38, -20, 8, 14)), solid('c', rect(56, -20, 2, 14)), me()], 'me', to(-12.4, -17)); assert.deepEqual(pull(r), [0.4, 0, 'Equal gaps']); assert.equal(r.B[0].d.toFixed(6), '10.000000');
});
test('it is never pulled into another building; what it stood in at the start does not count, nor does an old one on the map', () => {
  const far = solid('f', rect(-55, -20, 10, 10)), over = to(16, -19.5);   /* in line with f's side, but across n */
  assert.equal(go([far, solid('n', rect(20, -26, 24, 14)), me()], 'me', over), null);
  assert.deepEqual(pull(go([far, me()], 'me', over)), [0, -0.5, 'In line']);
  const pod = solid('p', rect(-45, -26, 90, 56)); assert.deepEqual(pull(go([far, pod, me()], 'me', over)), [0, -0.5, 'In line'], 'the podium it stands in from the start');
  assert.deepEqual(pull(go([far, solid('old', rect(18, -24, 24, 18), map), me()], 'me', over)), [0, -0.5, 'In line'], 'the old building it replaces');
  const roof = solid('r', rect(20, -26, 24, 16), {}, 0, 20), up = (y) => solid('me', rect(-40, 10, 22, 10), {}, y, y + 10);
  assert.deepEqual(pull(go([roof, up(20)], 'me', to(20.4, -24.5))), [-0.4, 0, 'In line'], 'on its roof, with the edge of the roof');
  assert.equal(go([roof, up(0)], 'me', to(20.4, -24.5)), null, 'not inside it');
  assert.deepEqual(pull(go([roof, up(20)], 'me', to(26, -36.3))), [0, 0.3, 'In line'], 'over its edge it does not touch it'); assert.deepEqual(pull(go([roof, up(0)], 'me', to(26, -36.3))), [0, 0.3, 'Touching']);
});
test('nothing jumps as a drag starts, and what is in line stays so while it slides along', () => {
  const near = (z) => solid('me', rect(-40, z, 22, 10));   /* the line is at z -20 */
  assert.equal(go([next(), near(-19.5)], 'me', [0.2, 0]), null, 'half a metre off the line, dragged two pixels');
  assert.deepEqual(pull(go([next(), near(-19.5)], 'me', [0.6, 0])), [0, -0.5, 'In line']);
  assert.equal(go([next(), near(-20)], 'me', [0, 0.3]), null, 'in line, dragged away from it');
  assert.equal(go([next(), near(-20)], 'me', [0.6, 0.3]), null);
  assert.deepEqual(pull(go([next(), near(-20)], 'me', [3, 0.3])), [0, -0.3, 'In line'], 'dragged along it, with a hand that is not quite steady');
});
test("the map's buildings pull half as far, by their sides", () => {
  assert.deepEqual(pull(go([next(map), me()], 'me', to(-30, -19.7))), [0, -0.3, 'In line']);
  assert.equal(go([next(map), me()], 'me', to(-30, -19.5)), null);
  assert.equal(go([next(map), me()], 'me', to(-30, -17.7)), null, 'not by their middles');
  assert.equal(go([next(), me()], 'me', to(-3, -20.5)).corner, true, 'a corner of ours, 11 pixels off'); assert.equal(go([next(map), me()], 'me', to(-2.6, -20.6)), null, "one of the map's, 8 pixels off");
  assert.equal(go([next(map), me()], 'me', to(-2.3, -20.4)).corner, true, '5 pixels off');
});
test('a lot found by its address: its corners, its midpoints, its sides and its setback line', () => {
  const R = rect(-20, -20, 60, 34), lot = E.bimNewProperty(R[0], E.bimLegsFromRing(R)); lot.id = 'lot'; lot.layer = 'model'; lot.setbacks = [3, 3, 3, 3];
  E.A3D.objs = [me(), lot]; const t = E.bimGizmoSnapSetup(['me']).tgt, at = (k) => t.filter((p) => p[3] === k).map((p) => [+p[0].toFixed(3), p[1], +p[2].toFixed(3)].join()).sort();
  assert.deepEqual(at('end'), ['-17,0,-17', '-17,0,11', '-20,0,-20', '-20,0,14', '37,0,-17', '37,0,11', '40,0,-20', '40,0,14']); assert.equal(at('mid').length, 8);
  assert.deepEqual(pull(go([me(), lot], 'me', to(1, -19.6))), [0, -0.4, 'On the lot line']); assert.deepEqual(pull(go([me(), lot], 'me', to(1, -17.5))), [0, 0.5, 'On the setback line']);
  assert.deepEqual(pull(go([me(), lot], 'me', to(3, -8.3))), [0, 0.3, 'Centres in line']);
  assert.equal(go([me(), lot], 'me', to(-20.8, -20.6)).say, 'Corner');
});
test('the zoning limit, a grid line, a construction line and a drawn line say what they are', () => {
  const v = to(-30, -19.5);
  assert.deepEqual(pull(go([me(), solid('z', rect(-55, -20, 100, 50), { envelope: true })], 'me', v)), [0, -0.5, 'On the zoning limit']);
  assert.deepEqual(pull(go([me(), { id: 'c', t: 'cline', name: 'c', layer: 'model', p: [30, -20], dir: [1, 0], y: 0 }], 'me', v)), [0, -0.5, 'On the construction line']);
  const line = { id: 's', t: 'sketch', name: 's', layer: 'model', y: 0, closed: false, pts: [[10, -20], [50, -20]] };
  assert.deepEqual(pull(go([me(), line], 'me', v)), [0, -0.5, 'In line']); assert.equal(go([me(), { ...line, context: { kind: 'road' } }], 'me', v), null, 'not a street on the map');
  E.A3D.grids = [{ id: 'g', name: 'A', p1: [-50, -20], p2: [50, -20] }]; try { assert.deepEqual(pull(go([me()], 'me', v)), [0, -0.5, 'On the grid line']); } finally { E.A3D.grids = []; }
});
test('a corner within its twelve pixels comes first', () => {
  const r = go([next(), me()], 'me', to(-3, -19.7)); assert.equal(r.say, 'Corner'); assert.deepEqual([r.x, r.z], [1, -0.3]);
});
test('an arrow is pulled along itself; lifting is not', () => {
  const v = to(-30, -19.5), one = (d) => ({ dirs: [d] });
  assert.deepEqual(pull(go([next(), solid('me', rect(-30, 10, 22, 10))], 'me', [0, v[1]], one([0, 0, -1]))), [0, -0.5, 'In line']);
  const c = Math.cos(0.4), s = Math.sin(0.4), t = (p) => [p[0] * c - p[1] * s, p[0] * s + p[1] * c], r = go([solid('n', rect(-10, -20, 24, 14).map(t)), solid('me', rect(-45, 10, 22, 10).map(t))], 'me', [0, -29.5 / c], one([0, 0, -1]));
  if (r) assert.equal(r.x, 0, 'only the way it may go');
  assert.equal(go([next(), me()], 'me', [0, 0, 11.7], one([0, 1, 0])), null);
});
test('Shift, F3, a fine drag and each of the two in OSNAP turn it off', () => {
  const O = () => [next(), solid('n2', rect(54, -20, 16, 14)), me()], v = to(-12.5, -19.5), say = (set) => { const r = go(O(), 'me', v, { set }); return r && r.say; };
  assert.equal(say({}), 'In line, equal gaps'); assert.equal(say({ free: true }), null); assert.equal(say({ fine: true }), null);
  E.A3D_SNAP.point = false; try { assert.equal(say({}), null); } finally { E.A3D_SNAP.point = true; }
  E.A3D_OSNAP.gap = false; try { assert.equal(say({}), 'In line'); E.A3D_OSNAP.line = false; assert.equal(say({}), null); E.A3D_OSNAP.gap = true; assert.equal(say({}), 'Equal gaps'); } finally { E.A3D_OSNAP.gap = E.A3D_OSNAP.line = true; }
});
test('a round tower: its edge touches, comes in line, and keeps a gap', () => {
  const T = solid('me', ring(6, -30, 20)), at = (x, z) => [x + 30, z - 20];
  assert.deepEqual(pull(go([next(), T], 'me', at(28, -26.3))), [0, 0.3, 'Touching']);
  assert.deepEqual(pull(go([next(), T], 'me', at(-30, -13.6))), [0, -0.4, 'In line']);
  const r = go([next(), solid('n2', rect(54, -20, 16, 14)), T], 'me', at(3.6, -11)); assert.deepEqual(pull(r), [0.4, 0, 'Equal gaps']);
  assert.deepEqual(pull(go([solid('t', ring(6, 30, -20)), me()], 'me', to(-30, -26.4))), [0, 0.4, 'In line'], 'and the others with it');
});
test('a wall goes by its line, a column by its middle, evenly spaced', () => {
  const wall = (id, z) => solid(id, rect(-10, z - 0.1, 20, 0.2), { bim: { centerline: [[-10, z], [10, z]], baseY: 0 } }), col = (id, x, z) => solid(id, rect(x - 0.3, z - 0.3, 0.6, 0.6), { bim: { center: [x, z], baseY: 0 } });
  const r = go([wall('a', -20), wall('b', -14), wall('me', 5)], 'me', [3, -13.4]); assert.deepEqual(pull(r), [0, 0.4, 'Equal gaps']); assert.deepEqual(r.B.map((b) => +b.d.toFixed(6)), [6, 6], 'from line to line');
  assert.deepEqual(pull(go([wall('a', -20), wall('me', 5)], 'me', [25, -24.7])), [0, -0.3, 'In line']);
  const c = go([col('a', 0, 0), col('b', 8, 0), col('me', 30, 12)], 'me', [16.2 - 30, 0.2 - 12]); assert.deepEqual(pull(c), [-0.2, -0.2, 'In line, equal gaps']); assert.deepEqual(c.B.map((b) => +b.d.toFixed(6)), [8, 8], 'from middle to middle');
});
test('several move as one', () => {
  const two = [next(), me(), solid('m2', rect(-14, 12, 8, 8))], r = go(two, ['me', 'm2'], to(-30, -19.5)); assert.deepEqual(pull(r), [0, -0.5, 'In line']);
  assert.deepEqual(pull(go(two, ['me', 'm2'], to(-30, -21.6))), [0, -0.4, 'In line'], 'by a side of either');
});
test('not what is hidden, off the screen, or small beside it', () => {
  const v = to(-30, -19.5); E.A3D.layers.push({ id: 'off', name: 'Off', visible: false }); try { assert.equal(go([next({ layer: 'off' }), me()], 'me', v), null, 'on a layer that is off'); } finally { E.A3D.layers.pop(); }
  assert.equal(go([solid('n', rect(70, -20, 24, 14)), me()], 'me', v), null, 'beyond the edge of the screen'); assert.equal(go([solid('n', rect(20, -20, 4, 4)), me()], 'me', v), null, 'a shed'); assert.equal(go([next({ asset: 'tree' }), me()], 'me', v), null, 'a tree');
});
test('among thousands a drag starts at once and keeps up', () => {
  const R = (i, w) => rect(-300 + (i % 60) * 11, -300 + ((i / 60) | 0) * 13, w, 9), O = [...Array.from({ length: 3000 }, (_, i) => solid('c' + i, R(i, 8), map)), ...Array.from({ length: 100 }, (_, i) => solid('o' + i, R(i * 7, 9.5))), me()];
  E.A3D.objs = O; let t = performance.now(); const snaps = E.bimGizmoSnapSetup(['me']); const start = performance.now() - t; t = performance.now();
  for (let i = 0; i < 200; i++) { E.setDrag({ giz: true, gk: 'plane', P0: [-39, 0, 11], ids: ['me'], snaps }); E.bimGizmoSnapVec([i * 0.2, 0, -i * 0.1], flat); } E.setDrag(null); const move = (performance.now() - t) / 200;
  console.log('   3,100 buildings: start ' + start.toFixed(0) + ' ms, a move ' + move.toFixed(2) + ' ms'); assert.ok(start < 500, start); assert.ok(move < 8, move);
});

/* V410 (docs/work-orders/v410/SPEC.md): among many buildings */
test('a catch reaches less for a building that is small on the screen', () => {
  const f = E.bimLuReach; assert.equal(f(200), 1); assert.equal(f(120), 1); assert.equal(f(60), 0.5); assert.equal(f(10), 0.3, 'never less than this'); assert.equal(f(0), 1); assert.equal(f(NaN), 1);
  const small = () => solid('me', rect(-40, 10, 3, 2)), at = (d) => go([next(), small()], 'me', [10, -30 + d]);
  assert.ok(at(0.2), 'two pixels off, a building 30 pixels wide is in line'); assert.equal(at(0.5), null, 'five pixels off it is free, where a large one is caught at eight');
});
test('it is never caught to where it would stand in another of the project\'s; one it stood in at the start, or the map\'s, does not count', () => {
  const inside = (t, v) => { E.A3D.objs = [t, me()]; const s = E.bimGizmoSnapSetup(['me']); return E.bimLuInside(s.lu, v); };
  assert.equal(inside(next(), [65, 0, -28]), true); assert.equal(inside(next(), [0, 0, 1]), false); assert.equal(inside(next(map), [65, 0, -28]), false);
  assert.equal(inside(solid('n', rect(-35, 12, 24, 14)), [1, 0, 1]), false);
});
