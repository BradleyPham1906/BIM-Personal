import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const e = loadEngine(), J = v => JSON.parse(JSON.stringify(v)), near = (a, b, d = 1e-3) => assert.ok(Math.abs(a - b) < d, a + ' is not ' + b);
const mk = (k, pts, o) => Object.assign({ id: 'e1', t: 'mk', k, col: '#1e48c8', sw: 0.35, ts: 9 }, (({ t, ...r }) => r)(e.bimLdrPline(pts, false)), { den: 1 }, o);
const much = n => e.bimMeMuch(n, e.bimLdrPlinePts(n));

test('an angle is read at its corner, whichever side comes first', () => {
  near(much(mk('ang', [[10, 0], [0, 0], [0, 10]])).v, 90); near(much(mk('ang', [[0, 10], [0, 0], [10, 0]])).v, 90);
  near(much(mk('ang', [[10, 0], [0, 0], [-10, 0.0001]])).v, 180, 0.01); near(much(mk('ang', [[10, 0], [0, 0], [10, 10]])).v, 45);
});
test('a radius is that of the circle through three points, at the view\'s scale', () => {
  const P = [0, 1, 2.5].map(a => [50 + 20 * Math.cos(a), 50 + 20 * Math.sin(a)]);
  near(much(mk('rad', P, { den: 100 })).v, 2); assert.equal(much(mk('rad', P, { den: 100 })).far, true);
  assert.equal(e.bimMeSpoke([[0, 0], [1, 1], [2, 2]]), null, 'points in a line have none');
});
test('a perimeter closes; a length does not', () => {
  const P = [[0, 0], [40, 0], [40, 30], [0, 30]];
  near(much(mk('len', P, { den: 100 })).v, 11); near(much(mk('len', P, { den: 100, cl: true })).v, 14);
  assert.equal(e.bimMkName(mk('len', P, { cl: true })), 'Perimeter');
});
test('what is cut out is taken off an area, and a depth makes it a volume', () => {
  const n = mk('area', [[0, 0], [40, 0], [40, 30], [0, 30]], { den: 100 }); near(much(n).v, 12);
  e.bimMeSet(n, [[[10, 10], [20, 10], [20, 20], [10, 20]]]); near(much(n).v, 11);
  n.dp = 3; assert.equal(much(n).m, 'vol'); near(much(n).v, 33); assert.equal(e.bimMkName(n), 'Volume');
  n.den = 1; assert.equal(much(n).m, 'area', 'on bare paper a depth means nothing');
});
test('a ring is cut out only inside the area, and once', () => {
  const P = [[0, 0], [40, 0], [40, 30], [0, 30]], H = [[10, 10], [20, 10], [20, 20], [10, 20]];
  assert.equal(e.bimMeCut(P, [], H), ''); assert.equal(e.bimMeCut(P, [], [[0, 0], [10, 0], [10, 10], [0, 10]]), '', 'its edge may be the area\'s own');
  assert.match(e.bimMeCut(P, [], [[30, 10], [50, 10], [50, 20]]), /inside/); assert.match(e.bimMeCut(P, [H], H), /already/);
  assert.match(e.bimMeCut(P, [H], [[15, 15], [25, 15], [25, 25], [15, 25]]), /already/); assert.equal(e.bimMeCut(P, [H], [[20, 10], [30, 10], [30, 20], [20, 20]]), '', 'beside it');
  const L = [[0, 0], [40, 0], [40, 10], [10, 10], [10, 40], [0, 40]]; assert.match(e.bimMeCut(L, [], [[5, 5], [35, 5], [5, 35]]), /inside/, 'across the notch of an L');
});
test('a corner moved leaves what is cut out where it was', () => {
  const n = mk('area', [[0, 0], [40, 0], [40, 30], [0, 30]], { den: 100 }), H = [[10, 10], [20, 10], [20, 20], [10, 20]]; e.bimMeSet(n, [H]);
  const c = e.bimLdrGripTo(n, 2, [60, 50]); J(e.bimMeHoles(c))[0].forEach((p, i) => { near(p[0], H[i][0]); near(p[1], H[i][1]); });
});
test('a file keeps them, and what is not good is left out', () => {
  const keep = n => { const q = e.bimBobValid([n], []); return q && q[0] ? J(q[0]) : null; }, P = [[0, 0], [40, 0], [40, 30], [0, 30]];
  const a = mk('area', P, { dp: 2.5 }); e.bimMeSet(a, [[[1, 1], [5, 1], [5, 5]]]); const k = keep(a); assert.equal(k.dp, 2.5); assert.equal(k.ho.length, 1);
  assert.equal(keep(mk('area', P, { dp: -1, ho: [[[0, 0]], 'x'] })).dp, undefined); assert.equal(keep(mk('area', P, { ho: [[[0, 0]], 'x'] })).ho, undefined);
  assert.equal(keep(mk('len', P, { cl: true })).cl, true); assert.equal(keep(mk('ang', P)), null, 'an angle has three points'); assert.ok(keep(mk('ang', P.slice(0, 3))));
});
test('lines that fill an area stop at what is cut out', () => {
  const L = e.bimMkHatch([[0, 0], [40, 0], [40, 30], [0, 30]], 0, 5, [[[10, 0], [30, 0], [30, 30], [10, 30]]]);
  assert.ok(L.length > 5 && L.every(l => Math.abs(l[1][0] - l[0][0]) < 10.01));
});
test('a legend counts by name and colour, and adds up what is measured in the model', () => {
  const q = (nm, k, col, m) => ({ nm, n: { k, col }, q: m || null });
  const R = J(e.bimMgRows([q('Door', 'cnt', '#111111', { m: 'cnt', v: 5, far: true }), q('Door', 'cnt', '#111111', { m: 'cnt', v: 2, far: true }), q('Area', 'area', '#1', { m: 'area', v: 10, far: true }), q('Area', 'area', '#1', { m: 'area', v: 1e-5, far: false }), q('Cloud', 'cloud', '#2'), q('Cloud', 'cloud', '#3')]));
  assert.deepEqual(R.map(r => [r.nm, r.c, r.v]), [['Area', 2, 10], ['Cloud', 1, 0], ['Cloud', 1, 0], ['Door', 7, 0]]);
  assert.deepEqual(J(e.bimMgRows([q('A', 'cloud', '#1'), q('B', 'cloud', '#1')], ['B'])).map(r => r.nm), ['B']);
});
test('a legend is kept, and what it says is not', () => {
  const k = J(e.bimBobValid([{ id: 'e1', t: 'mklg', x: 5, y: 5, w: 90, h: 10, lk: 'leg', ttl: 'Doors', on: 'all', of: ['Door', 'Door', 3, ' '], rows: [1] }], []))[0];
  assert.deepEqual(k.of, ['Door']); assert.equal(k.on, 'all'); assert.equal(k.fs, 7); assert.equal(k.rows, undefined);
  for (const c of [{ lk: 'leg' }, { lk: 'punch' }, { lk: 'punch', on: 'all' }]) near(e.bimMgCols(c).reduce((a, x) => a + x[2], 0), 1, 1e-9);
});
test('a tool kept from a perimeter or a volume draws one again', () => {
  const t = (k, o) => e.bimMtTool(Object.assign({ k }, o));
  assert.deepEqual([t('len'), t('len', { cl: true }), t('area'), t('area', { dp: 2 }), t('ang'), t('rad')], ['mklen', 'mkper', 'mkarea', 'mkvol', 'mkang', 'mkrad']);
});
