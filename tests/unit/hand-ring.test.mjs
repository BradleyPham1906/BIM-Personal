/* V372: the tool ring, and the hand fixes it rests on (src/js/engine/xr/hand-ring.js, hand-track.js, hand-input.js;
   docs/work-orders/v372/SPEC.md). Expected values come from the geometry of synthetic hands built in the app's camera
   frame [the user's right, up, away from the camera], which is physically right-handed, from the spec's numbers and from
   the research's experiments (E2, E3, E5, E6), not from the implementation. MediaPipe's label is the other hand: the app
   mirrors the picture, and MediaPipe calls the user's right hand 'left' (V362 H7; research E4). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();
const W = 640, H = 480, F = (W / 2) / Math.tan(30 * Math.PI / 180);
const KN = { 5: [-0.030, 0.090], 9: [-0.010, 0.095], 13: [0.010, 0.090], 17: [0.030, 0.080] };
const PH = { 5: [0.040, 0.024, 0.020], 9: [0.044, 0.028, 0.022], 13: [0.041, 0.027, 0.022], 17: [0.032, 0.020, 0.019] };
/* the user's right hand about its wrist, palm toward the camera (-z), fingers up, thumb toward -x (the user's left, the
   body's middle); curl bends every finger joint toward the palm (radians); pinch brings the thumb tip to 1 cm of the
   index tip, the index bent 0.45 at each joint */
function rightHand(curl, pinch) {
  const p = []; p[0] = [0, 0, 0];
  for (const k of [5, 9, 13, 17]) {
    const c = pinch && k === 5 ? 0.45 : curl;
    let x = KN[k][0], y = KN[k][1], z = 0, a = 0; p[k] = [x, y, z];
    for (let s = 0; s < 3; s++) { a += c; y += PH[k][s] * Math.cos(a); z -= PH[k][s] * Math.sin(a); p[k + s + 1] = [x, y, z]; }
  }
  if (pinch) { p[1] = [-0.020, 0.025, -0.005]; p[2] = [-0.045, 0.060, -0.020]; p[3] = [-0.046, 0.105, -0.042]; p[4] = [p[8][0] - 0.006, p[8][1] - 0.005, p[8][2] + 0.006]; }
  else { p[1] = [-0.020, 0.025, -0.005]; p[2] = [-0.045, 0.050, -0.010]; p[3] = [-0.060, 0.075, -0.012]; p[4] = [-0.070, 0.095, -0.012]; }
  return p;
}
const mirror = (p) => p.map((q) => [-q[0], q[1], q[2]]);                       /* the user's left hand */
const turn = (p) => p.map((q) => [-q[0], q[1], -q[2]]);                        /* 180 degrees about up: palm toward the user */
const at = (p, T) => p.map((q) => [q[0] + T[0], q[1] - 0.045 + T[1], q[2] + T[2]]);
/* what MediaPipe answers for camera-frame points P: the mirrored picture's points (0 to 1) and world points about the
   palm's mean (0, 5, 9, 13, 17), y down, z away */
function mp(P, label) {
  const m = [0, 0, 0];
  for (const k of [0, 5, 9, 13, 17]) for (let i = 0; i < 3; i++) m[i] += P[k][i] / 5;
  return { hand: label, score: 0.95, img: P.map((q) => [0.5 + F * q[0] / q[2] / W, 0.5 - F * q[1] / q[2] / H]),
    wld: P.map((q) => [q[0] - m[0], -(q[1] - m[1]), q[2] - m[2]]) };
}
function reset() { E.A3D_HT.hands = { left: null, right: null }; E.A3D_HT.filt = {}; E.A3D_HT.w = W; E.A3D_HT.h = H; }
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

test('C-01 D1 the synthetic hands are what they claim: a pinch within 1 cm, palms where they face', () => {
  const p = rightHand(0, true);
  assert.ok(Math.abs(dist(p[4], p[8]) - Math.hypot(0.006, 0.005, 0.006)) < 1e-12);
  const n = (q) => { const a = [q[5][0] - q[0][0], q[5][1] - q[0][1], q[5][2] - q[0][2]], b = [q[17][0] - q[0][0], q[17][1] - q[0][1], q[17][2] - q[0][2]];
    return a[0] * b[1] - a[1] * b[0]; };                                        /* z of (5 - 0) x (17 - 0) */
  assert.ok(n(rightHand(0)) < 0);                                              /* the right hand's palm normal toward the camera */
  assert.ok(n(turn(rightHand(0))) > 0);
  assert.ok(n(mirror(rightHand(0))) > 0);                                      /* reversed for the left hand, as bimHdPalmFacing reverses it */
});

test('C-01 D1 a palm toward the camera pinches and a palm toward the user does not, for both hands, with MediaPipe\'s labels', () => {
  const cases = [
    ['right hand, palm to the camera', rightHand(0, true), 'left', false],
    ['right hand, palm to the user', turn(rightHand(0, true)), 'left', true],
    ['left hand, palm to the camera', mirror(rightHand(0, true)), 'right', false],
    ['left hand, palm to the user', turn(mirror(rightHand(0, true))), 'right', true]
  ];
  for (const [name, hand, label, toUser] of cases) {
    reset();
    const out = E.bimHtFeed([mp(at(hand, [0, 0, 0.45]), label)], 1000, W, H), hd = out[label];
    assert.ok(hd, name + ': the hand is tracked');
    assert.equal(hd.user, label === 'left' ? 'right' : 'left', name + ': the user\'s own hand');
    assert.ok(hd.d < 0.025, name + ': the thumb tip is within the pinch distance (' + hd.d + ')');
    assert.equal(hd.palm, toUser, name + ': palm toward the user');
    assert.equal(hd.pinch, !toUser, name + ': pinching');
  }
});

/* a hand moving at speed (m/s) along axis for 1 s at 30 frames a second: how far the fitted wrist trails the truth */
function trail(axis, speed) {
  reset();
  const base = rightHand(0.15);
  let hd = null, truth = null;
  for (let i = 0; i <= 30; i++) {
    const T = [0, 0, 0.45]; T[axis] += speed * i / 30;
    const P = at(base, T); truth = P[0];
    hd = E.bimHtFeed([mp(P, 'left')], 1000 + i * 1000 / 30, W, H).left;
  }
  return Math.abs(truth[axis] - hd.cam[0][axis]);
}

test('C-02 D2 the hand moving across the picture at 0.3 m/s trails by under 10 mm (E2: 8.3 mm at beta 8.6, 29.9 at 0.5)', () => {
  const lx = trail(0, 0.3), ly = trail(1, 0.3);
  assert.ok(lx < 0.010, 'across: ' + lx);
  assert.ok(ly < 0.010, 'up: ' + ly);
});

test('C-02 D2 the depth keeps beta 0.5 (E6): moving away at 0.3 m/s it trails by 20 to 40 mm', () => {
  const lz = trail(2, 0.3);
  assert.ok(lz > 0.020 && lz < 0.040, 'depth: ' + lz);
});

/* ---------------- C-03: the ring's pure core (src/js/engine/xr/hand-ring.js) ---------------- */
const chordOverSum = (p, f) => dist(p[f[0]], p[f[3]]) / (dist(p[f[0]], p[f[1]]) + dist(p[f[1]], p[f[2]]) + dist(p[f[2]], p[f[3]]));
const FING = [[5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];

test('C-03 bimRgStraight: knuckle to tip over the three segments, mean and least of the four fingers', () => {
  const open = E.bimRgStraight(rightHand(0));
  assert.ok(Math.abs(open.mean - 1) < 1e-12 && Math.abs(open.min - 1) < 1e-12);
  const fist = rightHand(1.4), s = E.bimRgStraight(fist), want = FING.map((f) => chordOverSum(fist, f));
  assert.ok(Math.abs(s.mean - want.reduce((a, b) => a + b, 0) / 4) < 1e-12);
  assert.ok(Math.abs(s.min - Math.min(...want)) < 1e-12);
  assert.ok(s.mean < 0.75, 'a fist reads closed (' + s.mean + ')');
  const relaxed = E.bimRgStraight(rightHand(0.15));
  assert.ok(relaxed.mean >= 0.9 && relaxed.min >= 0.85, 'a slightly bent hand still reads open (' + relaxed.mean + ')');
  assert.equal(E.bimRgStraight(rightHand(0).slice(0, 20)), null);
  assert.equal(E.bimRgStraight(null), null);
});

test('C-03 bimRgCamDeg: the palm\'s angle to the camera, for the user\'s own hand', () => {
  const J = (p) => E.bimHdFrom21(at(p, [0, 0, 0.45]));
  const c = (p) => { const q = at(p, [0, 0, 0.45]), m = [0, 0, 0]; for (const k of [0, 5, 9, 13, 17]) for (let i = 0; i < 3; i++) m[i] += q[k][i] / 5; return m; };
  /* the palm normal is -z exactly (all four knuckles and the wrist at z 0), so the angle is the palm centre's off the axis */
  const m = c(rightHand(0)), off = Math.atan2(Math.hypot(m[0], m[1]), m[2]) * 180 / Math.PI;
  assert.ok(Math.abs(E.bimRgCamDeg(J(rightHand(0)), 'right') - off) < 1e-9);
  assert.ok(Math.abs(E.bimRgCamDeg(J(turn(rightHand(0))), 'right') - (180 - off)) < 1e-9);
  assert.ok(Math.abs(E.bimRgCamDeg(J(mirror(rightHand(0))), 'left') - off) < 1e-9);
  assert.ok(E.bimRgCamDeg(J(mirror(rightHand(0))), 'right') > 170, 'the wrong hand\'s sign reads the palm away');
  const rot = (p, deg) => { const t = deg * Math.PI / 180; return p.map((q) => [Math.cos(t) * q[0] + Math.sin(t) * q[2], q[1], -Math.sin(t) * q[0] + Math.cos(t) * q[2]]); };
  const a50 = E.bimRgCamDeg(J(rot(rightHand(0), 50)), 'right');
  assert.ok(Math.abs(a50 - 50) < off + 1e-9, 'turned 50 degrees about up: ' + a50);
  assert.equal(E.bimRgCamDeg(null, 'right'), null);
});

test('C-03 bimRgBloom: a fist, then an open palm toward the screen held 0.8 s, opens; nothing else does', () => {
  let st = null, r, t = 0;
  const step = (f) => { r = E.bimRgBloom(st, Object.assign({ t }, f)); st = r.st; t += 33; return r; };
  for (let i = 0; i < 10; i++) assert.equal(step({ closed: true }).fire, false);
  const t0 = t; let fired = null, prog = [];
  while (t < t0 + 1000 && fired === null) { step({ open: true, toward: true }); prog.push(r.prog); if (r.fire) fired = t - 33; }
  assert.ok(fired !== null && fired - t0 >= 800 && fired - t0 < 833, 'opens at 0.8 s (' + (fired - t0) + ' ms)');
  assert.ok(prog.slice(0, -1).every((v, i, a) => i === 0 || v > a[i - 1]), 'the progress grows while held');
  assert.equal(step({ open: true, toward: true }).fire, false, 'and does not open again at once');
  /* the open run must begin within 0.6 s of a closed frame */
  st = null; t = 0;
  step({ closed: true }); t = 700;
  for (let i = 0; i < 40; i++) assert.equal(step({ open: true, toward: true }).fire, false);
  /* a frame that breaks the run ends it (not toward the screen): the hold starts again from the next run, which is armed
     only if it too begins within 0.6 s of the fist */
  st = null; t = 0;
  step({ closed: true });
  for (let i = 0; i < 12; i++) step({ open: true, toward: true });
  step({ open: true, toward: false });
  const t1 = t; fired = null;
  while (t < t1 + 1000 && fired === null) { step({ open: true, toward: true }); if (r.fire) fired = t - 33; }
  assert.ok(fired !== null && fired - t1 >= 800, 'the hold starts again after a break (' + (fired - t1) + ' ms after the new run)');
  st = null; t = 0;
  step({ closed: true });
  for (let i = 0; i < 20; i++) step({ open: true, toward: true });
  step({ open: true, toward: false });
  for (let i = 0; i < 40; i++) assert.equal(step({ open: true, toward: true }).fire, false, 'a run beginning 0.6 s or more after the fist stays unarmed');
  /* a still open palm with no fist before it never opens (research H2: static gates opened 4.6 to 22 times a minute) */
  st = null; t = 0;
  for (let i = 0; i < 60; i++) assert.equal(step({ open: true, toward: true }).fire, false);
});

test('C-03 bimRgEuro2: Casiez\'s filter with one cutoff from the two-axis speed', () => {
  const o = { minCutoff: 0.5, beta: 0.007, dCutoff: 1 };
  let st = null, sx = null, r, q;
  for (let i = 0; i <= 30; i++) {
    const t = i / 30, x = 100 + 320 * t;
    r = E.bimRgEuro2(st, [x, 50], t, o); st = r.state;
    q = E.bimHdEuro(sx, x, t, o); sx = q.state;
    assert.ok(Math.abs(r.value[0] - q.value) < 1e-9, 'along one axis it is the one-number filter');
    assert.equal(r.value[1], 50);
  }
  st = null;
  for (let i = 0; i <= 30; i++) { const t = i / 30; r = E.bimRgEuro2(st, [300 * t, 400 * t], t, o); st = r.state; }
  const lag = [300 - r.value[0], 400 - r.value[1]];
  assert.ok(lag[0] > 0 && Math.abs(lag[1] / lag[0] - 4 / 3) < 1e-9, 'both axes lag by the same share: ' + lag);
  st = null;
  for (let i = 0; i < 10; i++) { r = E.bimRgEuro2(st, [7, 9], i / 30, o); st = r.state; }
  assert.deepEqual(r.value, [7, 9]);
});

test('C-03 bimRgRadius and bimRgCentre: 120 px to 0.4 of the smaller side; kept R + 34 px from the edges', () => {
  assert.equal(E.bimRgRadius(300, 1600, 900), 300);
  assert.equal(E.bimRgRadius(50, 1600, 900), 120);
  assert.equal(E.bimRgRadius(500, 1600, 900), 360);
  assert.equal(E.bimRgRadius(100, 250, 250), 100, 'a view too small for 120 px: the view wins');
  assert.deepEqual(E.bimRgCentre([10, 450], 200, 1600, 900), [234, 450]);
  assert.deepEqual(E.bimRgCentre([1590, 890], 200, 1600, 900), [1366, 666]);
  assert.deepEqual(E.bimRgCentre([800, 450], 200, 1600, 900), [800, 450]);
  assert.deepEqual(E.bimRgCentre([10, 10], 200, 300, 900), [150, 234]);
});

test('C-03 bimRgPlaces: eight places clockwise from the top', () => {
  const p = E.bimRgPlaces([500, 400], 100, 8), near = (a, b) => Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
  assert.ok(near(p[0], [500, 300]) && near(p[2], [600, 400]) && near(p[4], [500, 500]) && near(p[6], [400, 400]));
  assert.ok(near(p[1], [500 + 100 * Math.SQRT1_2, 400 - 100 * Math.SQRT1_2]));
});

test('C-03 bimRgPick: lit from half the radius, cleared inside a quarter, 5 degrees of hysteresis', () => {
  const R = 200, S = E.bimRgSlots(null), at2 = (deg, r) => [r * Math.cos(deg * Math.PI / 180), r * Math.sin(deg * Math.PI / 180)];
  assert.equal(E.bimRgPick(-1, at2(0, 0.6 * R), R, S), 2, 'right: Line');
  assert.equal(E.bimRgPick(-1, at2(-90, 0.6 * R), R, S), 0, 'up (the screen\'s y is down): Select');
  assert.equal(E.bimRgPick(-1, at2(180, 0.6 * R), R, S), 6, 'left: Undo');
  assert.equal(E.bimRgPick(-1, at2(0, 0.4 * R), R, S), -1, 'not yet half the radius out');
  assert.equal(E.bimRgPick(2, at2(10, 0.4 * R), R, S), 2, 'a lit item stays lit between a quarter and a half');
  assert.equal(E.bimRgPick(2, at2(0, 0.2 * R), R, S), -1, 'cleared inside a quarter');
  assert.equal(E.bimRgPick(2, at2(22.5 + 4, 0.6 * R), R, S), 2, '4 degrees past the edge: still Line');
  assert.equal(E.bimRgPick(2, at2(22.5 + 6, 0.6 * R), R, S), 3, '6 degrees past: Circle');
  assert.equal(E.bimRgPick(3, at2(22.5 - 4, 0.6 * R), R, S), 3, 'and back: 4 degrees past the other way, still Circle');
  const opt = E.bimRgSlots({ undo: true });
  assert.equal(E.bimRgPick(-1, at2(10, 0.6 * R), R, opt), 4, 'empty places are skipped: Cancel is nearest');
  assert.equal(E.bimRgPick(-1, at2(0, 0.6 * R), 0, S), -1);
});

test('C-03 bimRgDwell: the same item lit 0.4 s runs it', () => {
  let r = E.bimRgDwell(null, 3, 0);
  assert.equal(r.run, false);
  assert.equal(E.bimRgDwell(r.st, 3, 399).run, false);
  assert.equal(E.bimRgDwell(r.st, 3, 400).run, true);
  const moved = E.bimRgDwell(r.st, 2, 300);
  assert.equal(moved.run, false);
  assert.equal(E.bimRgDwell(moved.st, 2, 650).run, false, 'the clock starts again on another item');
  assert.equal(E.bimRgDwell(moved.st, 2, 700).run, true);
  assert.equal(E.bimRgDwell(r.st, -1, 500).run, false);
});

test('C-03 bimRgGate: an open hand\'s pinch presses at once; a fist\'s waits, and opening into the gesture presses nothing', () => {
  const run = (frames) => { let g = null; const out = []; for (const f of frames) { const r = E.bimRgGate(g, f); g = r.g; out.push(r.out.map((e) => e.type + '@' + e.p.join(','))); } return { g, out }; };
  /* an open hand: down, move, up, as before the gate */
  let r = run([{ pinch: true, closed: false, t: 0, p: [10, 10] }, { pinch: true, closed: false, t: 33, p: [12, 10] }, { pinch: false, closed: false, t: 66, p: [12, 10] }]);
  assert.deepEqual(r.out, [['down@10,10'], ['move@12,10'], ['up@12,10']]);
  /* the gesture's fist: a pinch in a closed hand, held, let go as the hand opens: nothing pressed */
  r = run([{ pinch: false, closed: true, t: 0, p: [50, 50] }, { pinch: true, closed: true, t: 33, p: [50, 50] }, { pinch: true, closed: true, t: 300, p: [55, 52] },
    { pinch: false, closed: true, t: 333, p: [55, 52] }, { pinch: false, closed: false, t: 366, p: [56, 52] }]);
  assert.deepEqual(r.out, [['move@50,50'], [], [], [], ['move@56,52']]);
  assert.equal(r.g.ph, 'idle');
  /* a pinch in a closed hand let go and still closed 250 ms later: a click where it began */
  r = run([{ pinch: true, closed: true, t: 0, p: [20, 30] }, { pinch: false, closed: true, t: 100, p: [21, 30] }, { pinch: false, closed: true, t: 300, p: [21, 30] },
    { pinch: false, closed: true, t: 350, p: [21, 31] }]);
  assert.deepEqual(r.out, [[], [], [], ['down@20,30', 'up@20,30', 'move@21,31']]);
  /* a pinch in a closed hand that moves 32 px: a drag pressed where it began */
  r = run([{ pinch: true, closed: true, t: 0, p: [100, 100] }, { pinch: true, closed: true, t: 33, p: [120, 100] }, { pinch: true, closed: true, t: 66, p: [132, 100] },
    { pinch: true, closed: true, t: 99, p: [150, 100] }, { pinch: false, closed: true, t: 132, p: [150, 100] }]);
  assert.deepEqual(r.out, [[], [], ['down@100,100', 'move@132,100'], ['move@150,100'], ['up@150,100']]);
  /* pinched again while deciding: the first was a click */
  r = run([{ pinch: true, closed: true, t: 0, p: [5, 5] }, { pinch: false, closed: true, t: 50, p: [5, 5] }, { pinch: true, closed: true, t: 120, p: [6, 5] }]);
  assert.deepEqual(r.out, [[], [], ['down@5,5', 'up@5,5']]);
  assert.equal(r.g.ph, 'wait');
  assert.deepEqual(E.bimRgGate(null, null).out, []);
});

test('C-03 bimRgSlots: the default eight, and a running tool\'s options in their places', () => {
  assert.deepEqual(E.bimRgSlots(null), ['select', 's:rect', 's:line', 's:circle', 'm:del', 'bim:dim', 'undo', 'pan']);
  assert.deepEqual(E.bimRgSlots({ close: true, arc: true, undo: true }), ['finish', 'close', 'arc', null, 'cancel', null, 'undopt', null]);
  assert.deepEqual(E.bimRgSlots({ line: true }), ['finish', null, 'line', null, 'cancel', null, null, null]);
});
