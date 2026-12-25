/* e5_fist_pinch.mjs -- V372 build check E5 (data, not a suite): does a closed hand read as a pinch?
     node docs/research/experiments/tool-ring/e5_fist_pinch.mjs [e3-raw.json] > e5-results.txt
   The bloom opens the ring from a fist. The app's pinch is the thumb tip within 2.5 cm of the index tip (BIM_HT_PIN,
   hand-track.js), so if a fist read as a pinch, making the fist would press the pointer (a click, or a point placed by a
   drawing tool) before the ring opens. Every frame of E3 (six hand shapes, both hands, MediaPipe 1.2.3 on rendered
   hands) is put through the app's own fit as bimHtFeed does (bimHfShape, bimHfPlace, bimHdFrom21, without the filter),
   uncalibrated (MediaPipe's own size, as before a calibration) and calibrated (E3's profile from the flat yaw frames
   at the true hand length), and the pinch distance d = |joint 4 - joint 9| is compared with the 2.5 cm threshold.
   Reported for frames whose palm faces the camera within 60 degrees (measured, the user's own hand's sign: the pose the
   bloom starts from), and for all frames. Also the straightness test the bloom calls closed (mean under 0.75), and a
   remedy: a pinch may begin only while the index finger is not folded (its own straightness, knuckle to tip over the
   three segments, from MediaPipe's world points, at least IDX_MIN): the share of each shape's frames that rule lets
   pinch, and each shape's index straightness (5th, 50th and 95th percentiles). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../../../../tests/unit/helpers/engine.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const E = loadEngine();
const RAW = JSON.parse(fs.readFileSync(process.argv[2] || path.join(HERE, 'e3-raw.json'), 'utf8'));
const W = RAW.w, H = RAW.h, F = RAW.fx, PALM = [0, 5, 9, 13, 17], ENTER = 0.025, IDX_MIN = 0.55;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.sqrt(dot(a, a)), unit = (a) => { const l = len(a); return l > 1e-12 ? [a[0] / l, a[1] / l, a[2] / l] : null; };
const mean = (P, idx) => { const m = [0, 0, 0]; idx.forEach((i) => { for (let c = 0; c < 3; c++) m[c] += P[i][c] / idx.length; }); return m; };
const ang = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(unit(a), unit(b))))) * 180 / Math.PI;
const FINGERS = [[5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
const fstr = (P, f) => len(sub(P[f[3]], P[f[0]])) / (len(sub(P[f[1]], P[f[0]])) + len(sub(P[f[2]], P[f[1]])) + len(sub(P[f[3]], P[f[2]])));
const straight = (P) => FINGERS.map((f) => fstr(P, f)).reduce((a, b) => a + b, 0) / 4;
const truthLen = (T) => E.bimHfHandLength(E.bimHfBones(T));
const prof = {};
for (const side of ['right', 'left']) {
  const fr = RAW.frames.filter((f) => f.hand === side && f.shape === 'flat' && f.set === 'yaw' && f.mp.length);
  const c = E.bimHfCalibrate({ frames: fr.map((f) => f.mp[0].wld), len: truthLen(fr[0].truth), f: F });
  prof[side] = c.ok ? c : null;
}
const rows = [];
for (const f of RAW.frames) {
  if (!f.mp.length || f.k < 1) continue;   /* k 0: the frame the tracker settles on a new pose (E3's rule) */
  const m = f.mp.slice().sort((a, b) => b.score - a.score)[0];
  const out = { shape: f.shape, hand: f.hand };
  for (const cal of [false, true]) {
    const pr = cal ? prof[f.hand] : null, s = E.bimHfShape(m.wld, pr ? pr.bones : null, pr ? pr.k : 1);
    const pl = s ? E.bimHfPlace(m.img, s, W, H, F) : null;
    if (!pl) continue;
    const j = E.bimHdFrom21(pl.pts), d = len(sub(j[4], j[9]));
    const sign = f.hand === 'right' ? 1 : -1, P = pl.pts, n = cross(sub(P[5], P[0]), sub(P[17], P[0]));
    out[cal ? 'dCal' : 'd'] = d;
    if (!cal) { out.camDeg = ang([n[0] * sign, n[1] * sign, n[2] * sign], mean(P, PALM).map((x) => -x)); out.straight = straight(m.wld); out.idx = fstr(m.wld, FINGERS[0]); }
  }
  if (typeof out.d === 'number') rows.push(out);
}
const pct = (a, fn) => a.length ? (100 * a.filter(fn).length / a.length).toFixed(1) + ' %' : '-';
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null; };
console.log('E5: a closed hand read as a pinch (d under ' + ENTER * 100 + ' cm), E3 frames after settling, both hands');
console.log('shape    | frames palm<=60 | pinch uncal | pinch cal | median d uncal, cm | closed (mean < 0.75) | index straightness p5/p50/p95 | pinch uncal with index >= ' + IDX_MIN + ' | all frames: pinch uncal, with the rule');
for (const sh of ['fist', 'half', 'grip', 'relaxed', 'point', 'flat']) {
  const all = rows.filter((r) => r.shape === sh), toward = all.filter((r) => r.camDeg <= 60);
  const ix = all.map((r) => r.idx);
  console.log(sh.padEnd(8), '|', String(toward.length).padStart(15), '|', pct(toward, (r) => r.d < ENTER).padStart(11), '|',
    pct(toward.filter((r) => typeof r.dCal === 'number'), (r) => r.dCal < ENTER).padStart(9), '|',
    String(toward.length ? (100 * med(toward.map((r) => r.d))).toFixed(1) : '-').padStart(18), '|', pct(toward, (r) => r.straight < 0.75).padStart(20), '|',
    (q(ix, 0.05).toFixed(2) + ' / ' + q(ix, 0.5).toFixed(2) + ' / ' + q(ix, 0.95).toFixed(2)).padStart(29), '|',
    pct(toward, (r) => r.d < ENTER && r.idx >= IDX_MIN).padStart(26), '|', pct(all, (r) => r.d < ENTER), ',', pct(all, (r) => r.d < ENTER && r.idx >= IDX_MIN));
}
