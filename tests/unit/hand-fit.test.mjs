/* V362: the user's own hand, calibrated and fitted (src/js/engine/xr/hand-fit.js; docs/work-orders/v362/SPEC.md).
   Expected values come from the geometry of a synthetic hand (as docs/research/experiments/hand-calibration/
   depth_and_lag.mjs builds it), the research's bounds and Lee and Jung's joint ranges, not from the implementation. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();
const W = 640, H = 480, F = (W / 2) / Math.tan(30 * Math.PI / 180);
const KN = { 5: [0.025, 0.085], 9: [0.005, 0.090], 13: [-0.013, 0.085], 17: [-0.030, 0.075] };
const PH = { 5: [0.040, 0.024, 0.020], 9: [0.044, 0.028, 0.022], 13: [0.041, 0.027, 0.022], 17: [0.032, 0.020, 0.019] };
/* an open right hand, metres, x toward the thumb, y along the fingers, z out of the back, wrist at 0 */
function hand(curl) {
  const p = []; p[0] = [0, 0, 0];
  p[1] = [0.020, 0.025, -0.005]; p[2] = [0.045, 0.050, -0.010]; p[3] = [0.060, 0.075, -0.012]; p[4] = [0.070, 0.095, -0.012];
  for (const k of [5, 9, 13, 17]) {
    let x = KN[k][0], y = KN[k][1], z = 0, a = 0; p[k] = [x, y, z];
    for (let s = 0; s < 3; s++) { a += curl; y += PH[k][s] * Math.cos(a); z -= PH[k][s] * Math.sin(a); p[k + s + 1] = [x, y, z]; }
  }
  return p;
}
const rotY = (p, t) => [Math.cos(t) * p[0] + Math.sin(t) * p[2], p[1], -Math.sin(t) * p[0] + Math.cos(t) * p[2]];
/* the hand in the camera [right, up, forward], palm to the camera, turned t about its long axis, at T */
const place = (s, t, T) => s.map(q => { const r = rotY([q[0], q[1] - 0.045, -q[2]], t); return [r[0] + T[0], r[1] + T[1], r[2] + T[2]]; });
const project = P => P.map(q => [0.5 + F * q[0] / q[2] / W, 0.5 - F * q[1] / q[2] / H]);
/* MediaPipe-like world points: about the palm's mean (0, 5, 9, 13, 17), y down, times c */
function world(P, c) {
  const m = [0, 0, 0];
  for (const k of [0, 5, 9, 13, 17]) for (let i = 0; i < 3; i++) m[i] += P[k][i] / 5;
  return P.map(q => [c * (q[0] - m[0]), -c * (q[1] - m[1]), c * (q[2] - m[2])]);
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const angle = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - b[0], c[1] - b[1], c[2] - b[2]];
  return Math.acos((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI; };

test('WO-01 bimHfBones and bimHfHandLength: the 20 bones, the wrist to the middle tip', () => {
  const p = hand(0), b = E.bimHfBones(p);
  assert.equal(b.length, 20);
  assert.ok(Math.abs(b[8] - Math.hypot(0.005, 0.090)) < 1e-12);         /* wrist to the middle knuckle */
  assert.ok(Math.abs(b[9] - 0.044) < 1e-12 && Math.abs(b[11] - 0.022) < 1e-12);
  assert.ok(Math.abs(E.bimHfHandLength(b) - (Math.hypot(0.005, 0.090) + 0.044 + 0.028 + 0.022)) < 1e-12);
  assert.equal(E.bimHfBones(p.slice(0, 20)), null);
  assert.equal(E.bimHfHandLength([1, 2]), null);
});

test('WO-02 bimHfSizeCheck: refused outside 0.14 to 0.24 m, a note outside 0.16 to 0.22 m', () => {
  assert.equal(E.bimHfSizeCheck(0.13), 'refuse');
  assert.equal(E.bimHfSizeCheck(0.15), 'note');
  assert.equal(E.bimHfSizeCheck(0.19), 'ok');
  assert.equal(E.bimHfSizeCheck(0.23), 'note');
  assert.equal(E.bimHfSizeCheck(0.25), 'refuse');
  assert.equal(E.bimHfSizeCheck(null), 'refuse');
});

test('WO-03 bimHfTurn: the largest turn of the palm from the first frame', () => {
  const s = hand(0.15), fr = [];
  for (let d = 0; d <= 120; d += 10) fr.push(world(place(s, d * Math.PI / 180, [0, 0, 0.45]), 1));
  assert.ok(Math.abs(E.bimHfTurn(fr) - 120) < 1e-6);
  assert.equal(E.bimHfTurn([fr[0]]), 0);
  assert.equal(E.bimHfTurn([]), 0);
});

test('WO-05 bimHfShape: the calibrated bone lengths along the measured directions, times k', () => {
  const p = world(place(hand(0.3), 0.5, [0, 0, 0.45]), 1);
  const bones = E.bimHfBones(p).map(x => x * 1.1);
  const s = E.bimHfShape(p, bones, 2);
  const got = E.bimHfBones(s);
  for (let i = 0; i < 20; i++) assert.ok(Math.abs(got[i] - bones[i] * 2) < 1e-9, 'bone ' + i);
  /* each bone keeps its direction */
  const pairs = [[9, 10], [13, 14], [2, 3]];
  for (const [a, b] of pairs) {
    const u = [p[b][0] - p[a][0], p[b][1] - p[a][1], p[b][2] - p[a][2]], v = [s[b][0] - s[a][0], s[b][1] - s[a][1], s[b][2] - s[a][2]];
    assert.ok(Math.abs((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v) - 1) < 1e-9);
  }
  /* no bones given: the points' own lengths, so k = 1 gives the points back */
  const same = E.bimHfShape(p, null, 1);
  for (let i = 0; i < 21; i++) assert.ok(dist(same[i], p[i]) < 1e-12);
  assert.equal(E.bimHfShape(p.slice(1), null, 1), null);
});

test('WO-05 bimHfShape: a joint bent past its range is held at it (PIP 117, DIP 80 degrees)', () => {
  const p = hand(0);
  p[11] = [p[10][0], p[10][1] - 0.025, p[10][2] - 0.005];   /* the middle PIP folded back on itself, about 169 degrees */
  p[12] = [p[11][0], p[11][1] - 0.02, p[11][2]];
  assert.ok(angle(p[9], p[10], p[11]) > 150);
  const s = E.bimHfShape(p, null, 1);
  assert.ok(Math.abs(angle(s[9], s[10], s[11]) - 117) < 1e-6);
  assert.ok(angle(s[10], s[11], s[12]) <= 80 + 1e-6);
  /* a bend inside the range is untouched */
  const q = hand(0.5), t = E.bimHfShape(q, null, 1);
  for (let i = 0; i < 21; i++) assert.ok(dist(t[i], q[i]) < 1e-12);
});

test('WO-06 bimHfPlace: the hand\'s place from all 21 points, whatever its turn', () => {
  const s = hand(0.15), T = [0.03, -0.02, 0.45];
  for (const deg of [0, 45, 85, 150]) {
    const P = place(s, deg * Math.PI / 180, T), wld = world(P, 1), r = E.bimHfPlace(project(P), wld, W, H, F);
    for (let i = 0; i < 21; i++) assert.ok(dist(r.pts[i], P[i]) < 1e-9, deg + ' degrees, point ' + i);
    const zTrue = [0, 5, 9, 13, 17].reduce((a, k) => a + P[k][2] / 5, 0);
    assert.ok(Math.abs(r.z - zTrue) < 1e-9);
  }
  /* the depth grows with the size it is given (the calibration's k) */
  const P = place(s, 0, T), r1 = E.bimHfPlace(project(P), world(P, 1), W, H, F), r2 = E.bimHfPlace(project(P), world(P, 2), W, H, F);
  assert.ok(Math.abs(r2.t[2] - 2 * r1.t[2]) < 1e-9);
  assert.equal(E.bimHfPlace(project(P).slice(1), world(P, 1), W, H, F), null);
  assert.equal(E.bimHfPlace(project(P), world(P, 1), W, H, 0), null);
});

test('WO-04 bimHfCalibrate: bones from the median, the size from the hold\'s distance', () => {
  const s = hand(0.15), c = 1 / 1.1, frames = [], holdZ = [];
  /* the user's hand 10 percent larger than the tracker's: the hold at 0.4 m, then a turn to 150 degrees */
  const big = s.map(q => q.map(x => x * 1.1));
  for (let n = 0; n < 10; n++) { const P = place(big, 0, [0, 0, 0.4]), w = world(P, c); frames.push(w); holdZ.push(E.bimHfPlace(project(P), w, W, H, F).z); }
  for (let d = 0; d <= 150; d += 6) frames.push(world(place(big, d * Math.PI / 180, [0, 0, 0.4]), c));
  const r = E.bimHfCalibrate({ frames, holdZ, dist: 0.4, f: F });
  assert.equal(r.ok, true);
  assert.ok(Math.abs(r.k - 1.1) < 1e-6, 'k ' + r.k);
  assert.ok(Math.abs(r.len - E.bimHfHandLength(E.bimHfBones(big))) < 1e-6);
  assert.equal(r.f, F);
  assert.ok(r.turn >= 150 - 1e-6);
  const want = E.bimHfBones(world(big, c));
  for (let i = 0; i < 20; i++) assert.ok(Math.abs(r.bones[i] - want[i]) < 1e-9);
});

test('WO-04 bimHfCalibrate: a typed length sets the size, and the focal length follows the hold', () => {
  const s = hand(0.15), frames = [], holdZ = [], F2 = F * 1.2;
  for (let n = 0; n < 10; n++) { const P = place(s, 0, [0, 0, 0.4]), w = world(P, 1); frames.push(w); holdZ.push(E.bimHfPlace(project(P), w, W, H, F2).z); }
  for (let d = 0; d <= 120; d += 6) frames.push(world(place(s, d * Math.PI / 180, [0, 0, 0.4]), 1));
  const len = E.bimHfHandLength(E.bimHfBones(s));
  const r = E.bimHfCalibrate({ frames, holdZ, dist: 0.4, f: F2, len });
  assert.equal(r.ok, true);
  assert.ok(Math.abs(r.k - 1) < 1e-9);
  assert.ok(Math.abs(r.f - F) / F < 0.02, 'f ' + r.f);   /* the focal length found again, to within the rule's approximation */
});

test('WO-04 bimHfCalibrate: too few frames, too little turn, no hold, a size outside every adult', () => {
  const s = hand(0.15), few = [], still = [], turn = [];
  for (let n = 0; n < 10; n++) few.push(world(place(s, n * 0.2, [0, 0, 0.4]), 1));
  assert.equal(E.bimHfCalibrate({ frames: few, holdZ: [0.4], dist: 0.4, f: F }).why, 'frames');
  for (let n = 0; n < 30; n++) still.push(world(place(s, n * Math.PI / 180, [0, 0, 0.4]), 1));
  assert.equal(E.bimHfCalibrate({ frames: still, holdZ: [0.4], dist: 0.4, f: F }).why, 'turn');
  for (let d = 0; d <= 150; d += 5) turn.push(world(place(s, d * Math.PI / 180, [0, 0, 0.4]), 1));
  assert.equal(E.bimHfCalibrate({ frames: turn, holdZ: [], dist: 0.4, f: F }).why, 'hold');
  assert.equal(E.bimHfCalibrate({ frames: turn, holdZ: [0.4], dist: 0.4, f: F, len: 0.30 }).why, 'size');
  assert.equal(E.bimHfCalibrate({ frames: turn, holdZ: [0.4], dist: 0.4, f: F, len: 0.15 }).check, 'note');
});

test('WO-07 bimHfAssign: a tracked hand keeps its side whatever MediaPipe says', () => {
  const prev = { left: [0.3, 0.5], right: [0.7, 0.5] };
  assert.deepEqual(E.bimHfAssign(prev, [{ hand: 'right', score: 0.6, c: [0.32, 0.5] }]), ['left']);
  assert.deepEqual(E.bimHfAssign(prev, [{ hand: 'left', c: [0.69, 0.52] }, { hand: 'left', c: [0.31, 0.5] }]), ['right', 'left']);
  assert.deepEqual(E.bimHfAssign({ left: [0.3, 0.5], right: null }, [{ hand: 'left', c: [0.8, 0.5] }, { hand: 'left', c: [0.31, 0.5] }]), ['right', 'left']);
  /* far from every track: MediaPipe's label */
  assert.deepEqual(E.bimHfAssign(prev, [{ hand: 'right', c: [0.5, 0.1] }]), ['right']);
  /* untracked, both called left: the higher score keeps it */
  assert.deepEqual(E.bimHfAssign({}, [{ hand: 'left', score: 0.6, c: [0.2, 0.5] }, { hand: 'left', score: 0.9, c: [0.8, 0.5] }]), ['right', 'left']);
  assert.deepEqual(E.bimHfAssign(null, []), []);
});

test('WO-08 bimHfUser: the mirrored frame\'s label is the other hand', () => {
  assert.equal(E.bimHfUser('left'), 'right');
  assert.equal(E.bimHfUser('right'), 'left');
  assert.equal(E.bimHfUser(''), null);
});
