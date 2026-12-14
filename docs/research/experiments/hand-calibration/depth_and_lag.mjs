/* depth_and_lag.mjs -- V362 research experiment E1 and E2 (data, not a suite).
   node docs/research/experiments/hand-calibration/depth_and_lag.mjs > results.json
   E1: the hand's depth while it turns about its long axis: the app's span rule (bimHdToCamera, index-to-pinky
       knuckle width) against a least-squares fit of all 21 points (translation only, linear), with and without the
       user's hand-size factor. E2: bone lengths while the hand turns, with the app's One Euro filter on every
       coordinate. A synthetic right hand, a 640x480 camera with a 60 degree view, noise as stated. Seeded. */
import { loadEngine } from '../../../../tests/unit/helpers/engine.mjs';
const E = loadEngine();
let seed = 12345;
function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
function gauss() { let u = 0, v = 0; while (u === 0) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
/* an open right hand, metres, x toward the thumb, y along the fingers, z out of the back, wrist at 0 */
const KN = { 5: [0.025, 0.085], 9: [0.005, 0.090], 13: [-0.013, 0.085], 17: [-0.030, 0.075] };
const PH = { 5: [0.040, 0.024, 0.020], 9: [0.044, 0.028, 0.022], 13: [0.041, 0.027, 0.022], 17: [0.032, 0.020, 0.019] };
function hand(curl) {
  const p = []; p[0] = [0, 0, 0];
  p[1] = [0.020, 0.025, -0.005]; p[2] = [0.045, 0.050, -0.010]; p[3] = [0.060, 0.075, -0.012]; p[4] = [0.070, 0.095, -0.012];
  for (const k of [5, 9, 13, 17]) {
    let x = KN[k][0], y = KN[k][1], z = 0, a = 0; p[k] = [x, y, z];
    for (let s = 0; s < 3; s++) { a += curl; y += PH[k][s] * Math.cos(a); z -= PH[k][s] * Math.sin(a); p[k + s + 1] = [x, y, z]; }
  }
  return p;
}
const W = 640, H = 480, F = (W / 2) / Math.tan(30 * Math.PI / 180);
function rotY(p, t) { const c = Math.cos(t), s = Math.sin(t); return [c * p[0] + s * p[2], p[1], -s * p[0] + c * p[2]]; }
/* the hand in the camera [right, up, forward]: palm toward the camera, fingers up, turned t about its long axis */
function place(shape, t, T) { return shape.map(q => { const r = rotY([q[0], q[1] - 0.045, -q[2]], t); return [r[0] + T[0], r[1] + T[1], r[2] + T[2]]; }); }
function project(P, px) { return P.map(q => [0.5 + (F * q[0] / q[2] + gauss() * px) / W, 0.5 - (F * q[1] / q[2] + gauss() * px) / H]); }
/* MediaPipe-like world points: about the hand's middle, y down, scaled by c (its idea of the hand's size), noisy */
function world(P, c, mm) {
  const K = [0, 5, 9, 13, 17], m = [0, 0, 0];
  for (const k of K) for (let i = 0; i < 3; i++) m[i] += P[k][i] / 5;
  return P.map(q => [c * (q[0] - m[0]) + gauss() * mm, -c * (q[1] - m[1]) + gauss() * mm, c * (q[2] - m[2]) + gauss() * mm]);
}
/* the fit: translation T minimising f(X+Tx) - u'(Z+Tz) and f(Y+Ty) - v'(Z+Tz), u' v' in pixels from the centre */
function fitT(img, wld, k) {
  const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0];
  function row(r, y) { for (let i = 0; i < 3; i++) { b[i] += r[i] * y; for (let j = 0; j < 3; j++) A[i][j] += r[i] * r[j]; } }
  for (let i = 0; i < 21; i++) {
    const X = k * wld[i][0], Y = -k * wld[i][1], Z = k * wld[i][2];
    const u = (img[i][0] - 0.5) * W, v = -(img[i][1] - 0.5) * H;
    row([F, 0, -u], u * Z - F * X); row([0, F, -v], v * Z - F * Y);
  }
  const d = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = d(A), T = [];
  for (let c = 0; c < 3; c++) { const M = A.map((r, i) => r.map((x, j) => j === c ? b[i] : x)); T.push(d(M) / D); }
  return T;
}
function stats(a) { const s = a.slice().sort((x, y) => x - y); return { mean: +(a.reduce((x, y) => x + y, 0) / a.length * 1000).toFixed(1), p95: +(s[Math.floor(s.length * 0.95)] * 1000).toFixed(1) }; }
const out = { env: { node: process.version, date: '2026-12-12', camera: '640x480, 60 deg horizontal, f=' + F.toFixed(1) + ' px', depth: 0.45, trials: 300 }, E1: [], E2: [] };
/* E1: noise 1.5 px in the image, 4 mm in the world points; the user's hand 10 percent larger than the tracker assumes (c = 1/1.1) */
const NOISE = { px: 1.5, mm: 0.004 }, USER = 1.1, shape = hand(0.15);
for (const deg of [0, 15, 30, 45, 60, 75, 85]) {
  const eSpan = [], eFit = [], eCal = [];
  for (let n = 0; n < 300; n++) {
    const T = [0.05 * (rnd() - 0.5), 0.05 * (rnd() - 0.5), 0.45];
    const P = place(shape.map(q => q.map(x => x * USER)), deg * Math.PI / 180, T);
    const img = project(P, NOISE.px), wld = world(P, 1 / USER, NOISE.mm);
    const zTrue = [0, 5, 9, 13, 17].reduce((s, k) => s + P[k][2] / 5, 0);
    const cam = E.bimHdToCamera(img, wld, W, H, F);
    eSpan.push(cam ? Math.abs(cam.z - zTrue) : 1);
    eFit.push(Math.abs(fitT(img, wld, 1)[2] - zTrue));
    eCal.push(Math.abs(fitT(img, wld, USER)[2] - zTrue));
  }
  out.E1.push({ turnDeg: deg, spanRule_mm: stats(eSpan), fit21_mm: stats(eFit), fit21Calibrated_mm: stats(eCal) });
}
/* E2: the hand turning at 180 deg/s, 30 frames a second, the app's One Euro settings on every coordinate, no noise */
const EURO = { minCutoff: 1, beta: 0.5, dCutoff: 1 }, bones = [[0, 1], [1, 2], [2, 3], [3, 4], [5, 6], [6, 7], [7, 8], [9, 10], [10, 11], [11, 12], [13, 14], [14, 15], [15, 16], [17, 18], [18, 19], [19, 20], [5, 17]];
for (const rate of [90, 180, 360]) {
  const st = [], errs = [], lag = [];
  for (let fr = 0; fr < 60; fr++) {
    const t = fr / 30, P = place(shape, (rate * t) * Math.PI / 180, [0, 0, 0.45]), Q = [];
    for (let j = 0; j < 21; j++) { Q.push([]); for (let c = 0; c < 3; c++) { const r = E.bimHdEuro(st[j * 3 + c] || null, P[j][c], t, EURO); st[j * 3 + c] = r.state; Q[j].push(r.value); } }
    if (fr < 10) continue;
    for (const [a, b] of bones) { const L0 = Math.hypot(...P[a].map((x, i) => x - P[b][i])), L1 = Math.hypot(...Q[a].map((x, i) => x - Q[b][i])); errs.push(Math.abs(L1 - L0) / L0); }
    lag.push(Math.hypot(...P[8].map((x, i) => x - Q[8][i])));
  }
  const s = errs.slice().sort((x, y) => x - y);
  out.E2.push({ degPerSec: rate, boneLengthError_pct: { mean: +(errs.reduce((x, y) => x + y, 0) / errs.length * 100).toFixed(1), p95: +(s[Math.floor(s.length * 0.95)] * 100).toFixed(1), max: +(s[s.length - 1] * 100).toFixed(1) }, indexTipLag_mm: stats(lag) });
}
console.log(JSON.stringify(out, null, 1));
