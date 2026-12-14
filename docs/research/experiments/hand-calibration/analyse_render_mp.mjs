/* analyse_render_mp.mjs -- V362 E3's numbers from render_mp.html's raw answer (data, not a suite).
   node docs/research/experiments/hand-calibration/analyse_render_mp.mjs <e3-raw.json>
   For each frame: found or not, handedness and its score, MediaPipe's image points against the truth (pixels),
   its world points' size against the truth (the hand's scale it assumes), and the hand's depth by the app's span
   rule (bimHdToCamera) and by the least-squares fit of all 21 points (with MediaPipe's size, and with the true size
   as a calibration would give it). */
import fs from 'node:fs';
import { loadEngine } from '../../../../tests/unit/helpers/engine.mjs';
const E = loadEngine(), R = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), W = 640, H = 480, F = R.fx;
const BONES = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[0,9],[9,10],[10,11],[11,12],[0,13],[13,14],[14,15],[15,16],[0,17],[17,18],[18,19],[19,20]];
const d3 = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
const size = (P, flipY) => BONES.reduce((s, [a, b]) => s + d3(P[a], P[b]), 0);
function fitT(img, wld, k) {
  const A = [[0,0,0],[0,0,0],[0,0,0]], b = [0,0,0];
  const row = (r, y) => { for (let i = 0; i < 3; i++) { b[i] += r[i]*y; for (let j = 0; j < 3; j++) A[i][j] += r[i]*r[j]; } };
  for (let i = 0; i < 21; i++) {
    const X = k*wld[i][0], Y = -k*wld[i][1], Z = k*wld[i][2], u = (img[i][0]-0.5)*W, v = -(img[i][1]-0.5)*H;
    row([F, 0, -u], u*Z - F*X); row([0, F, -v], v*Z - F*Y);
  }
  const d = m => m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1]) - m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0]) + m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0]);
  const D = d(A), T = [];
  for (let c = 0; c < 3; c++) T.push(d(A.map((r, i) => r.map((x, j) => j === c ? b[i] : x))) / D);
  return T;
}
/* the image is mirrored, so the camera frame's x is minus the mirrored image's; the truth as MediaPipe would see it */
const timg = P => P.map(p => [1 - (0.5 + F*p[0]/p[2]/W), 0.5 - F*p[1]/p[2]/H]);
const mirror = P => P.map(p => [-p[0], p[1], p[2]]);
function frame(f) {
  const truth = mirror(f.truth), o = { pose: f.pose, turn: f.turn, found: f.mp.length };
  if (!f.mp.length) return o;
  const m = f.mp[0], ti = timg(f.truth);
  o.hand = m.hand; o.score = +m.score.toFixed(2);
  o.imgErr_px = +(m.img.reduce((s, p, i) => s + Math.hypot((p[0]-ti[i][0])*W, (p[1]-ti[i][1])*H), 0) / 21).toFixed(1);
  const kTrue = size(truth) / size(m.wld);
  o.mpScale = +(1 / kTrue).toFixed(3);    /* MediaPipe's hand size over the true one */
  const zTrue = [0,5,9,13,17].reduce((s, k) => s + truth[k][2]/5, 0);
  const cam = E.bimHdToCamera(m.img, m.wld, W, H, F);
  o.zTrue_mm = Math.round(zTrue*1000);
  o.spanRule_mm = cam ? Math.round((cam.z - zTrue)*1000) : null;
  o.fit21_mm = Math.round((fitT(m.img, m.wld, 1)[2] - zTrue)*1000);
  o.fit21Calibrated_mm = Math.round((fitT(m.img, m.wld, kTrue)[2] - zTrue)*1000);
  return o;
}
const still = R.still.map(frame), sweep = R.sweep.map(frame);
let flips = 0, last = null; for (const s of sweep) { if (s.hand && last && s.hand !== last) flips++; if (s.hand) last = s.hand; }
console.log(JSON.stringify({ still, sweep, sweepSummary: { frames: sweep.length, found: sweep.filter(s => s.found).length,
  handednessFlips: flips, hands: [...new Set(sweep.map(s => s.hand))] } }, null, 0).replace(/\},\{/g, '},\n{'));
