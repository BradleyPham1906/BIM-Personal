// V276: the hand placed and posed (src/js/engine/xr/hand-pose.js): MediaPipe's two answers to the camera frame, into
// the model, the calibration, and the joints' orientations for the skinned hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();
const near = (a, b, eps = 1e-9, m = '') => assert.ok(Math.abs(a - b) <= eps, `${m} ${a} is not ${b}`);
const rot = (q, v) => {   // the quaternion q [x, y, z, w] applied to v
  const [x, y, z, w] = q, ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2];
  return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x];
};
// a right hand, palm down, fingers forward (-Z in the model)
const MP = [
  [0, 0, 0], [-0.03, 0, -0.02], [-0.045, 0, -0.04], [-0.055, 0, -0.06], [-0.06, 0, -0.08],
  [-0.025, 0, -0.09], [-0.026, 0, -0.13], [-0.027, 0, -0.155], [-0.028, 0, -0.175],
  [0, 0, -0.092], [0, 0, -0.135], [0, 0, -0.162], [0, 0, -0.184],
  [0.022, 0, -0.088], [0.023, 0, -0.128], [0.024, 0, -0.152], [0.025, 0, -0.172],
  [0.042, 0, -0.08], [0.044, 0, -0.11], [0.045, 0, -0.128], [0.046, 0, -0.145]
];

test('a focal length from a field of view, and from the calibration', () => {
  near(E.bimHdFocal(640, 90), 320, 1e-9);
  near(E.bimHdFocal(640), 320 / Math.tan(Math.PI / 6), 1e-9, 'the default 60 degrees');
  assert.equal(E.bimHdFocal(0, 60), null);
  near(E.bimHdCalib(0.07, 112, 0.4), 640, 1e-9, 'a 7 cm span 112 px wide at 40 cm');
  assert.equal(E.bimHdCalib(0.07, 0, 0.4), null);
});

test('a hand in front of the camera: depth from its span, its middle on its own ray', () => {
  // the hand's middle at the image centre, its span 0.07 m seen 100 px wide by a 500 px focal length: 0.35 m away
  const wld = MP.map((p) => [p[0], -p[2], 0]);           // MediaPipe's world points: y down, here the fingers up
  const mid = [0, 5, 9, 13, 17].reduce((a, i) => [a[0] + wld[i][0] / 5, a[1] + wld[i][1] / 5], [0, 0]);
  const span = Math.hypot(wld[5][0] - wld[17][0], wld[5][1] - wld[17][1]);
  const px = 100 / span;                                  // pixels a metre at that depth
  const img = wld.map((p) => [0.5 + (p[0] - mid[0]) * px / 640, 0.5 + (p[1] - mid[1]) * px / 480]);
  const c = E.bimHdToCamera(img, wld, 640, 480, 500);
  near(c.spanPx, 100, 1e-9); near(c.z, span * 500 / 100, 1e-12, 'depth');
  const m = [0, 5, 9, 13, 17].reduce((a, i) => [a[0] + c.pts[i][0] / 5, a[1] + c.pts[i][1] / 5, a[2] + c.pts[i][2] / 5], [0, 0, 0]);
  near(m[0], 0, 1e-12); near(m[1], 0, 1e-12); near(m[2], c.z, 1e-12, 'the middle on the centre ray');
  assert.ok(c.pts[12][1] < c.pts[0][1], 'image y down becomes up: the fingertips (world y down) are below the wrist here');
  assert.equal(E.bimHdToCamera(img.slice(0, 20), wld, 640, 480, 500), null);
});

test('camera points into the model: forward is away from the eye', () => {
  const V = { r: [1, 0, 0], u: [0, 1, 0], d: [0, 0, 1], eye: [0, 0, 10] };
  const w = E.bimHdToWorld([[0, 0, 0.45], [0.1, 0.2, 0.45]], V, 10 / 0.45);
  near(w[0][2], 0, 1e-9, 'a hand at 0.45 m reaches the focus');
  near(w[1][0], 0.1 * 10 / 0.45, 1e-9); near(w[1][1], 0.2 * 10 / 0.45, 1e-9);
});

test('the joints\' orientations: -Z along each bone, +Y out of the back of the hand, the thumb\'s +X into the palm (right)', () => {
  const j = E.bimHdFrom21(MP), q = E.bimHdFrames(j, 'right');
  assert.equal(q.length, 25);
  const dir = (a, b) => { const d = [j[b][0] - j[a][0], j[b][1] - j[a][1], j[b][2] - j[a][2]], l = Math.hypot(...d); return d.map((v) => v / l); };
  for (const [i, c] of [[6, 7], [11, 12], [21, 22], [2, 3]]) {
    const z = rot(q[i], [0, 0, -1]), d = dir(i, c);
    near(z[0] * d[0] + z[1] * d[1] + z[2] * d[2], 1, 1e-9, 'joint ' + i + ' -Z along its bone');
  }
  // palm down: the back of the hand is up (+Y in the model)
  near(rot(q[11], [0, 1, 0])[1], 1, 1e-6, 'middle proximal +Y up');
  // the right thumb's +X into the palm: the palm faces down, so +X points up after its bone's direction is taken out
  assert.ok(rot(q[2], [1, 0, 0])[1] > 0.9, 'thumb +X ' + rot(q[2], [1, 0, 0]));
  const len = (v) => Math.hypot(...v);
  q.forEach((r, i) => near(len(r), 1, 1e-9, 'unit ' + i));
  assert.equal(E.bimHdFrames(j.slice(0, 24), 'right'), null);
});

test('the pinch point is between the thumb and index tips', () => {
  const j = E.bimHdFrom21(MP), p = E.bimHdPinchPoint(j);
  near(p[0], (j[4][0] + j[9][0]) / 2); near(p[2], (j[4][2] + j[9][2]) / 2);
});
