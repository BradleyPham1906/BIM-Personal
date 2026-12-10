// V192 WO-07: a facade's wall faces and the check-point error (map/facade-tex.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
// a 10 m long, 3 m high, 0.2 m thick wall along x, its faces turned out
const box = (x0, y0, z0, x1, y1, z1) => ({ v: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
  f: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] });
const W = { id: 'w', t: 'solid', mesh: box(0, 0, 0, 10, 3, 0.2) };

test('a wall\'s upright faces, largest first, each in metres seen from outside', () => {
  const F = E.bimFacFaces(W);
  assert.equal(F.length, 2, 'the two long faces; the 0.6 m2 ends (under 1 m2) are left out');
  for (const f of F) { assert.ok(Math.abs(f.w - 10) < 1e-9 && Math.abs(f.h - 3) < 1e-9); assert.equal(Math.abs(f.n[2]), 1); }
  const back = F.find((f) => f.n[2] < 0);
  // seen from -z, looking toward +z, right is -x: s = 0 is the x = 10 end
  const p = E.bimFacWallPt(back, 0, 0);
  assert.deepEqual(p.map((x) => Math.round(x * 1e9) / 1e9), [10, 0, 0]);
  const fr = F.find((f) => f.n[2] > 0);
  assert.deepEqual(E.bimFacWallPt(fr, 0, 3).map((x) => Math.round(x * 1e9) / 1e9), [0, 3, 0.2]);
});
test('control pairs fix the picture; check pairs give its error in metres, over 5 cm not for measuring', () => {
  // the photo is the wall at 50 px a metre, y down, plus a slight perspective
  const Hp = [[50, 2, 20], [1, -48, 180], [0.001, 0.0005, 1]];
  const ph = (q) => { const w = Hp[2][0] * q[0] + Hp[2][1] * q[1] + 1; return [(Hp[0][0] * q[0] + Hp[0][1] * q[1] + Hp[0][2]) / w, (Hp[1][0] * q[0] + Hp[1][1] * q[1] + Hp[1][2]) / w]; };
  const wall = [[0, 0], [10, 0], [10, 3], [0, 3], [5, 1.5]];
  const pairs = wall.map((q) => ({ wall: q, photo: ph(q), check: false }));
  assert.match(E.bimFacSolveSet(pairs.slice(0, 3)).error, /Four control pairs/);
  let S = E.bimFacSolveSet(pairs);
  assert.equal(S.checks, 0); assert.equal(S.measurable, false); assert.match(S.why, /no check point/);
  S = E.bimFacSolveSet(pairs.concat([{ wall: [2, 2], photo: ph([2, 2]), check: true }]));
  assert.ok(S.rms < 1e-6 && S.measurable, 'an exact check point');
  S = E.bimFacSolveSet(pairs.concat([{ wall: [2.1, 2], photo: ph([2, 2]), check: true }]));
  assert.ok(Math.abs(S.rms - 0.1) < 1e-6 && !S.measurable && /over 5 cm/.test(S.why), 'a check point 10 cm off');
  assert.match(E.bimFacSolveSet([0, 1, 2, 3].map((i) => ({ wall: [i, i], photo: [i, i] }))).error, /do not fix/);
});
