// V380 (docs/work-orders/v380/SPEC.md): a pushed roof and a lifted building are pulled level with what is near them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine(), W = 1160, H = 800;
E.el.cv = { width: W, height: H, clientWidth: W, clientHeight: H, getBoundingClientRect: () => ({ width: W, height: H, left: 0, top: 0 }) };
/* seen from the south, 10 pixels a metre: x to the right, up is up */
const PX = 10, cam = (dist) => { E.A3D.cam = { yaw: 0, pitch: 0, dist, tx: 0, ty: 10, tz: 0 }; const V = E.camVecs(E.A3D.cam), s = (p) => E.toScreen(p, V, W, H); return Math.abs(s([0, 1, 0])[1] - s([0, 0, 0])[1]); };
E.A3D.on = false; E.A3D.flat = true; cam(200 * cam(200) / PX);
const S = (p) => E.toScreen(p, E.camVecs(E.A3D.cam), W, H);
const rect = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]];
const wound = (R) => (E.bimPolyArea(R) && R.reduce((a, p, i) => { const q = R[(i + 1) % R.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? R : [...R].reverse());
const prism = (R0, y0, y1) => { const R = wound(R0), n = R.length; return { v: [...R.map((p) => [p[0], y0, p[1]]), ...R.map((p) => [p[0], y1, p[1]])], f: [R.map((_, i) => i), R.map((_, i) => 2 * n - 1 - i), ...R.map((_, i) => [i, n + i, n + (i + 1) % n, (i + 1) % n])] }; };
const solid = (id, R, y0, y1, more = {}) => ({ id, t: 'solid', name: id, pos: [0, 0, 0], mesh: prism(R, y0, y1), layer: 'model', ...more });
const map = { context: { kind: 'building' } }, me = (y0 = 0, y1 = 9.7, more) => solid('me', rect(-9, -6, 18, 12), y0, y1, more), next = (y1, more, y0 = 0) => solid('next', rect(14, -6, 14, 12), y0, y1, more);
const up = (x) => +x.toFixed(6);
/* the held face of objs' first, pushed to a point the pointer goes to: dx, dy pixels from where it was pressed */
const push = (objs, dx, dy, { key = 'solid', N = [0, 1, 0], ev = null, set = {}, entry = false } = {}) => {
  const o = objs[0], b = E.objBBox(o) || { mn: [Math.min(...o.pts.map((p) => p[0])), o.y, Math.min(...o.pts.map((p) => p[1]))], mx: [Math.max(...o.pts.map((p) => p[0])), o.y, Math.max(...o.pts.map((p) => p[1]))] }, y = N[1] ? (N[1] > 0 ? b.mx[1] : b.mn[1]) : (b.mn[1] + b.mx[1]) / 2, x = N[0] ? (N[0] > 0 ? b.mx[0] : b.mn[0]) : (b.mn[0] + b.mx[0]) / 2, c = S([x, y, 0]);
  E.A3D.objs = objs; E.A3D.sel = o.id; E.A3D.selSet = [o.id]; E.A3D.face = { id: o.id, key, N, outward: true, seed: [x, y, (b.mn[2] + b.mx[2]) / 2] };
  const d = E.bimPushPress([c[0], c[1]], ev, entry); d.moved = true; E.setDrag(d); assert.ok(E.bimPushBegin(d, true), 'the push begins'); Object.assign(d, set);
  E.bimPushApply([c[0] + dx, c[1] + dy]); const r = { d: up(d.dist), say: E.bimPushHeld(d) ? E.bimPushHeld(d).say : '', out: E.bimPushReadout(d), S: d.ht && d.ht.S, at: d.snapAt, level: d.snapLevel, b: E.objBBox(E.objById(d.f.kind === 'sketch' ? d.padId : o.id) || o) };
  E.setDrag(null); E.A3D.face = null; return r;
};
/* ids lifted by v metres: where it goes, and what it says */
const lift = (objs, ids, v, set = {}) => {
  E.A3D.objs = objs; ids = [].concat(ids); const snaps = E.bimGizmoSnapSetup(ids, [0, 1, 0]); E.setDrag({ giz: true, gk: 'axis', dir: [0, 1, 0], len2: PX * PX, ids, snaps, ...set });
  const r = E.bimGizmoSnapVec([0, v, 0], [[0, 1, 0]]); E.setDrag(null); return r && [up(r.v[1]), r.ht ? r.ht.say : r.say, r.ht];
};
const two = (r) => r && r.slice(0, 2);

test('a pushed roof is pulled level with a neighbour\'s, from either side of it, and says so', () => {
  let r = push([me(), next(14)], 0, -39); assert.deepEqual([r.d, r.say], [4.3, 'Roofs level']); assert.equal(up(r.b.mx[1]), 14); assert.match(r.out, /^HEIGHT 14 m {2}\+4\.3 m {3}Roofs level$/);
  assert.equal(push([me(), next(14)], 0, -48).d, 4.3); assert.equal(push([me(), next(14)], 0, -51).d, 5.1, 'eight pixels are too far');
  assert.equal(push([me(), next(14, map)], 0, -40.5).say, 'Roofs level', 'a building of the map'); assert.equal(push([me(), next(14, map)], 0, -39).d, 3.9, 'from half as far');
  r = push([me(), next(14)], 0, -43); assert.equal(r.S.D.length, 1, 'its outline is drawn'); assert.deepEqual([r.S.D[0].y, r.S.D[0].on], [14, false]); assert.deepEqual([r.S.J.a, r.S.J.b].map((p) => up(p[0])), [9, 14], 'and a line across, where they are nearest');
});
test('never further than it was moved, and never held where it stood', () => {
  assert.equal(push([me(), next(10)], 0, -1).d, 0.1); assert.equal(push([me(), next(10)], 0, -2).d, 0.3);
  assert.equal(push([me(0, 9), next(9)], 0, -3, { set: { } }).d, 0.3, 'level at the start: it leaves at once');
});
test('each flat part of a stepped roof counts, a small one does not', () => {
  const P = rect(14, -6, 14, 12), T = rect(14, -6, 5, 12), step = (w) => { const a = solid('next', P, 0, 12.4), b = prism(rect(14, -6, w, 12), 12.4, 25), n = a.mesh.v.length; a.mesh = { v: [...a.mesh.v, ...b.v], f: [...a.mesh.f, ...b.f.map((f) => f.map((i) => i + n))] }; return a; };
  assert.equal(T.length, 4); assert.deepEqual([push([me(), step(5)], 0, -25).say, push([me(), step(5)], 0, -152).say], ['Roofs level', 'Roofs level']); assert.equal(push([me(), step(13.5)], 0, -25).say, '', 'a ledge of half a metre');
  assert.deepEqual(E.bimHtFlats(step(5).mesh, (y) => (y > 12.4 ? 60 : 168)), [12.4]); assert.deepEqual(E.bimHtFlats(prism(P, 0, 9), () => 168), []);
});
test('levels, whole storeys, a wall\'s and a column\'s top', () => {
  E.A3D.levels = [{ id: 'l1', name: 'Level 1', elev: 0 }, { id: 'l4', name: 'Level 4', elev: 13 }]; let r = push([me()], 0, -30); assert.deepEqual([r.d, r.say, r.level], [3.3, 'On Level 4', 'Level 4']); E.A3D.levels = [];
  r = push([me(0, 9)], 0, -31); assert.deepEqual([r.d, r.say], [3, '4 storeys']); assert.equal(push([me(0, 9)], 0, -33).d, 3.3); assert.equal(push([me(0, 9)], 0, 59).say, '1 storey');
  assert.equal(push([me(0, 9.7)], 0, -22).say, '', 'one that has no use and does not stand in whole storeys is not counted in them');
  assert.equal(push([me(0, 9), next(12)], 0, -31).say, 'Roofs level, 4 storeys');
  assert.equal(push([solid('me', rect(-9, -6, 18, 12), 0, 3.2), solid('next', rect(12, -6, 0.4, 12), 0, 4, { bim: { type: 'beam' } })], 0, -9).say, 'Tops level', 'not both are buildings');
});
test('the zoning limit, over the lot only', () => {
  const lot = (x, y = 0) => ({ id: 'lot', t: 'property', name: 'Lot', pos: [0, 0, 0], y, start: [x, -20], legs: [{ az: 90, d: 40 }, { az: 180, d: 40 }, { az: 270, d: 40 }, { az: 0, d: 40 }], setbacks: [] }), was = E.A3D.site; E.A3D.site = { zoning: { maxH: 15 } };
  assert.deepEqual([push([me(), lot(-20)], 0, -51).say, push([me(), lot(-20, 1)], 0, -61).say, push([me(), lot(60)], 0, -51).say], ['At the height limit', 'At the height limit', ''], 'from the lot, and not beside it');
  assert.deepEqual(push([me(), lot(-20)], 0, -51).S.D.map((d) => [d.y, d.on, d.R[0].length]), [[15, true, 4]], 'the lot is outlined at that height');
  const r = push([me()], 0, -51); assert.deepEqual([r.d, r.say], [5.3, 'At the height limit'], 'with no lot, from the ground'); E.A3D.site = was;
});
test('a corner beside the arrow\'s way does not throw the roof; reached for, off to the side, it takes it to its height', () => {
  const far = solid('far', rect(40, -6, 8, 12), 0, 25), near = solid('near', rect(10, 20, 3, 12), 0, 25), c = S([13, 25, 20]), p = S([0, 9.7, 0]);   /* near: under a fifth of nobody, 13 m to the side */
  const at = (dx, dy, L) => push([me(), ...L], dx, dy); assert.equal(at(100, -60, [solid('q', rect(10, -6, 14, 12), 0, 15.7)]).d, 6, 'level with it already');
  const low = solid('low', rect(3, 20, 10, 12), 0, 25), k = S([3, 25, 20]); assert.equal(k[0] - p[0] < 40, true); assert.equal(at(k[0] - p[0], k[1] - p[1] + 9, [low]).d, 14.4, 'passed at 30 pixels, 9 below it: not taken');
  let r = at(c[0] - p[0] + 4, c[1] - p[1] + 9, [near]); assert.deepEqual([r.d, !!r.at], [15.3, true], 'reached for, 9 below it: taken'); assert.match(r.say, /level/i);
  r = at(S([40, 25, 0])[0] - p[0], S([40, 0, 0])[1] - p[1], [far]); assert.ok(r.d > -9.7, 'never to a corner it cannot go to'); assert.equal(r.at, null);
});
test('a side is brought in line with a corner', () => {
  const r = push([me(), solid('n', rect(15, 10, 8, 5), 0, 12)], 57, 0, { N: [1, 0, 0] }); assert.equal(r.d, 5.7); const c = S([15, 12, 10]), p = S([9, 4.85, 0]);
  const q = push([me(), solid('n', rect(15, 10, 8, 5), 0, 12)], c[0] - p[0] - 4, c[1] - p[1] + 5, { N: [1, 0, 0] }); assert.deepEqual([q.d, q.say], [6, 'In line with the corner']);
});
test('Shift held, SNAP off, OSNAP\'s box off and a slow drag are not pulled; the grid gives way to what is real', () => {
  const o = () => [me(), next(14)]; assert.equal(push(o(), 0, -41, { set: { free: true } }).d, 4.1);
  E.A3D_SNAP.point = false; assert.equal(push(o(), 0, -41).d, 4.1); E.A3D_SNAP.point = true;
  E.A3D_OSNAP.hgt = false; assert.equal(push(o(), 0, -41).d, 4.1); assert.equal(lift(o(), 'me', 4.1), null); E.A3D_OSNAP.hgt = true;
  assert.equal(push(o(), 0, -164, { ev: { shiftKey: true } }).d, 4.1, 'a quarter as far, and nothing holds it');
  E.A3D_SNAP.grid = true; assert.equal(push(o(), 0, -41).d, 4.3); assert.equal(push(o(), 0, -23).d, 2.5); E.A3D_SNAP.grid = false;
});
test('a base is pushed down to the ground; a sketch pulled up makes a roof, and down a base', () => {
  assert.deepEqual([push([me(3, 9.7)], 0, 28, { N: [0, -1, 0] })].map((r) => [r.d, r.say]), [[3, 'On the ground']]);
  const sk = () => ({ id: 'sk', t: 'sketch', name: 'sk', pos: [0, 0, 0], y: 0, closed: true, pts: rect(-9, -6, 18, 12), layer: 'model' }), pull = (dy) => push([sk(), next(14, {}, -4)], 0, dy, { key: 'region' });
  assert.deepEqual([pull(-137).d, pull(-137).say], [14, 'Roofs level']); assert.deepEqual([pull(37).d, pull(37).say], [-4, 'Bases level']); assert.equal(pull(-37).d, 3.7, 'the base of the other is nothing to a roof');
});
test('a lifted building: its base on what it stands over, on the ground, level with a base; its roof level with a roof, or under what is over it', () => {
  const pod = (y1) => solid('Podium', rect(-23, -20, 40, 40), 0, y1), tower = (y) => me(y, y + 10);
  assert.deepEqual(two(lift([tower(0), pod(12)], 'me', 11.6)), [12, 'On top of Podium']); assert.deepEqual(two(lift([tower(3), pod(12)], 'me', -2.6)), [-3, 'Bases level, on the ground']);
  assert.deepEqual(two(lift([tower(3)], 'me', -2.6)), [-3, 'On the ground']); assert.deepEqual(two(lift([tower(0), next(24.3)], 'me', 14)), [14.3, 'Roofs level']);
  assert.deepEqual(two(lift([tower(0), solid('Bridge', rect(-20, -20, 40, 40), 30, 33)], 'me', 19.7)), [20, 'Touching Bridge']); assert.equal(lift([tower(0), solid('Bridge', rect(60, -20, 40, 40), 30, 33)], 'me', 19.7), null, 'not over it');
  assert.deepEqual(two(lift([tower(0), solid('Old corner shop on Market Street', rect(-6, -6, 12, 9), 0, 6, map)], 'me', 5.8)), [6, 'On top of Old corner shop on...']);
  assert.equal(lift([tower(0), pod(12)], 'me', 11.6, { free: true }), null, 'Shift lets go'); assert.equal(lift([tower(0), pod(12)], 'me', 11.6, { fine: true }), null);
  const h = lift([tower(0), pod(12)], 'me', 11.6)[2]; assert.deepEqual([h.D.length, h.D[0].on, h.J], [1, true, null], 'the roof it stands on is outlined, with no line across');
});
test('several lifted at once go by the lowest base and the highest top', () => {
  assert.deepEqual(two(lift([me(0, 10), solid('b', rect(-9, 10, 18, 12), 0, 16), next(20)], ['me', 'b'], 3.7)), [4, 'Roofs level']); assert.equal(lift([me(0, 10), solid('b', rect(-9, 10, 18, 12), 0, 16), next(20)], ['me', 'b'], 9.8), null);
});
test('which pull, by the numbers', () => {
  const F = [{ y: 10, up: true }], T = [{ k: 'roof', y: 14, up: true, w: 0 }, { k: 'level', y: 14.2, up: true, w: 0.5, name: 'L' }], at = (v, p = 10, lo = -9, hi = 99) => { const r = E.bimHtPick(F, T, v, p, lo, hi); return r && up(r.v); };
  assert.deepEqual([at(3.9), at(4.3), at(4.08), at(5), at(4, 10, -9, 3.5)], [4, 4.2, 4, null, null]);
  const s = [{ k: 'storeys', y: 0, s: 1, step: 3, up: true, w: 2 }]; assert.deepEqual([1.9, 1.7, -7.15, -9.9].map((v) => { const r = E.bimHtPick(F, s, v, 10, -99, 99); return r && up(r.v); }), [2, null, -7, null]);
  assert.equal(up(E.bimHtPick(F, s, 1.6, 2, -99, 99)?.v ?? 0), 0, 'where a storey is six pixels, it holds for a quarter of the way'); assert.deepEqual([E.bimHtReach(200, 41), E.bimHtReach(100, 41), E.bimHtReach(10, 39)], [false, true, false]);
  assert.deepEqual(E.bimHtJoin([[[0, 0], [4, 0]]], [[[6, -3], [6, 3]]]), { a: [4, 0], b: [6, 0] }); assert.equal(E.bimHtJoin([[[0, 0], [4, 0]]], [[[4, 0], [9, 0]]]), null);
});
