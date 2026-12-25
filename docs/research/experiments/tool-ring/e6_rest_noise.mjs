/* e6_rest_noise.mjs -- V372 build check E6 (data, not a suite): how noisy is each coordinate the tracker filters, at rest,
   and what does D2's quicker filter let through?
     node docs/research/experiments/tool-ring/e6_rest_noise.mjs [e1-raw.json] > e6-results.txt
   D2 raises the One Euro filter's beta from 0.5 to 8.6 per m/s (Casiez's 0.007 per px/s at 554 px over 0.45 m). E2 found
   the jitter left at rest unchanged for noise of 1 to 2 mm but up by a fifth at 5 mm, and the tracker filters every
   coordinate alike: MediaPipe's 63 world coordinates and the fitted place's three (bimHtFeed). Here E1's held poses (the
   same rendered hand, 8 frames each with fresh sensor noise, both hands, every turn set; the first frame of each hold
   skipped as E3 does) give each coordinate's frame-to-frame noise: the standard deviation within a hold, its median over
   the holds. The place is fitted as bimHtFeed fits it (bimHfShape, bimHfPlace, uncalibrated). Then the app's own filter
   (bimHdEuro) is run on the same Gaussian noise of that size, ten runs of 60 s at 30 frames a second, with beta 0.5 and
   8.6, and the share of the noise left (root mean square out over in) is reported, at the median noise and at the p90. A filter that leaves the depth's jitter up by much would move the drawn hand's size and
   its place in the flat view. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../../../../tests/unit/helpers/engine.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const E = loadEngine();
const RAW = JSON.parse(fs.readFileSync(process.argv[2] || path.join(HERE, 'e1-raw.json'), 'utf8'));
const W = RAW.w, H = RAW.h, F = RAW.fx, PXM = 554.2562584220408 / 0.45;
const sd = (a) => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) * (y - m), 0) / (a.length - 1)); };
const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
const groups = {};
for (const f of RAW.frames) {
  if (f.mode !== 'hold' || f.k < 1 || !f.mp.length) continue;
  const key = f.hand + '|' + f.set + '|' + f.angle;
  (groups[key] = groups[key] || []).push(f);
}
const noise = { wld: [], tx: [], ty: [], tz: [] };
for (const key of Object.keys(groups)) {
  const fr = groups[key];
  if (fr.length < 4) continue;
  const wl = [], t = [];
  for (const f of fr) {
    const m = f.mp.slice().sort((a, b) => b.score - a.score)[0];
    const s = E.bimHfShape(m.wld, null, 1), pl = s ? E.bimHfPlace(m.img, s, W, H, F) : null;
    if (!pl) continue;
    wl.push(m.wld); t.push(pl.t);
  }
  if (t.length < 4) continue;
  const per = [];
  for (let j = 0; j < 21; j++) for (let c = 0; c < 3; c++) per.push(sd(wl.map((w) => w[j][c])));
  noise.wld.push(med(per));
  noise.tx.push(sd(t.map((x) => x[0]))); noise.ty.push(sd(t.map((x) => x[1]))); noise.tz.push(sd(t.map((x) => x[2])));
}
let seed = 372;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const gauss = () => { let u = 0, v = 0; while (u === 0) u = rnd(); while (v === 0) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
/* the same noise for both settings: 10 runs of 60 s, each from its own seed, the first 2 s of each left out */
function left(sigma, opts) {
  let o2 = 0, i2 = 0;
  for (let r = 0; r < 10; r++) {
    seed = 372 + r; let st = null;
    for (let i = 0; i < 1800; i++) {
      const x = sigma * gauss(), q = E.bimHdEuro(st, x, i / 30, opts); st = q.state;
      if (i >= 60) { o2 += q.value * q.value; i2 += x * x; }
    }
  }
  return Math.sqrt(o2 / i2);
}
const A = { minCutoff: 1, beta: 0.5, dCutoff: 1 }, B = { minCutoff: 1, beta: 0.007 * PXM, dCutoff: 1 };
console.log('E6: frame-to-frame noise at rest (E1 holds: ' + noise.tz.length + ' holds, both hands), and the share the filter leaves');
console.log('coordinate | noise sd, mm (median of holds) | p90 of holds, mm | left at beta 0.5 | left at beta ' + B.beta.toFixed(1) + ' | change | at the p90: 0.5, ' + B.beta.toFixed(1) + ', change');
for (const [name, a] of [['world points', noise.wld], ['place x', noise.tx], ['place y', noise.ty], ['place z (depth)', noise.tz]]) {
  const s = med(a), p90 = a.slice().sort((x, y) => x - y)[Math.floor(a.length * 0.9)];
  const la = left(s, A), lb = left(s, B), pa = left(p90, A), pb = left(p90, B);
  console.log(name.padEnd(16), '|', (1000 * s).toFixed(2).padStart(30), '|', (1000 * p90).toFixed(2).padStart(16), '|', la.toFixed(3).padStart(16), '|',
    lb.toFixed(3).padStart(15), '|', ((lb / la - 1) * 100).toFixed(0).padStart(5) + ' %', '|', pa.toFixed(3), pb.toFixed(3), ((pb / pa - 1) * 100).toFixed(0) + ' %');
}
