// V274 WO-10: the headset mode's own pure parts (src/js/engine/render/headset-view.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const F = loadEngine();
const near = (a, b, e) => assert.ok(Math.abs(a - b) <= (e || 1e-9), a + ' vs ' + b);

test('an off-axis projection from an eye\'s field', () => {
  const P = F.bimHsProj({ left: 1, right: 1, bottom: 1, top: 1 }, 0.1, 100);
  near(P[0], 1); near(P[5], 1); near(P[8], 0); near(P[9], 0); near(P[11], -1);
  near(P[10], -(100.1) / 99.9); near(P[14], -2 * 100 * 0.1 / 99.9);
  const Q = F.bimHsProj({ left: 1.7320508, right: 1.2128752, bottom: 1.1401467, top: 1.3403824 }, 0.05, 1000);
  // a point straight ahead at the lens centre lands left of centre on the target, by the field's asymmetry
  near(Q[8], (1.2128752 - 1.7320508) / (1.2128752 + 1.7320508), 1e-12);
  near(Q[9], (1.3403824 - 1.1401467) / (1.3403824 + 1.1401467), 1e-12);
});

test('a quaternion\'s axes are a rotation', () => {
  const q = F.bimHsLookQuat(0.7, -0.3);
  const A = F.bimHsAxes(q);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  near(dot(A.r, A.r), 1, 1e-12); near(dot(A.u, A.u), 1, 1e-12); near(dot(A.r, A.u), 0, 1e-12); near(dot(A.u, A.b), 0, 1e-12);
  // the look's heading is its yaw
  near(F.bimHsYaw(q), 0.7, 1e-12);
  const I = F.bimHsAxes([0, 0, 0, 1]);
  assert.deepEqual([I.r, I.u, I.b], [[1, 0, 0], [0, 1, 0], [0, 0, 1]]);
});

test('the two eyes stand half the lens spacing either side, along the view\'s heading', () => {
  const W = F.bimHsEyes([10, 1.6, 5], Math.PI / 2, [0, 0, 0, 1], 0.064);
  // heading 90 degrees: looking along -X, so the right is -Z
  near(W[0][12], 10, 1e-12); near(W[0][14], 5 + 0.032, 1e-12); near(W[1][14], 5 - 0.032, 1e-12); near(W[1][13], 1.6, 1e-12);
  near(W[0][8], 1, 1e-12);   // the back vector is +X
  near(F.bimHsHeading([1, 0, 0]), Math.PI / 2, 1e-12);
  near(F.bimHsHeading([0, 0, 1]), 0, 1e-12);
});

test('settings are cleaned, and a viewer link read or the default kept', () => {
  assert.deepEqual(F.bimHsSetClean(null), { url: '', ppi: 460, cam: false });
  assert.deepEqual(F.bimHsSetClean({ url: 'x', ppi: 5, cam: true }), { url: 'x', ppi: 460, cam: true });
  assert.equal(F.bimHsProfileOf('').P.sl, 0.039);
  const bad = F.bimHsProfileOf('https://example.com/?q=1');
  assert.equal(bad.P.il, 0.064);
  assert.match(bad.note, /could not be read/);
});
