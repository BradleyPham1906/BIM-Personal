/* e2_filter.mjs -- V372 (V368 while written) research, part of E2 (data, not a suite): the One Euro filter's two costs, checked against the
   closed forms of section 2.2 of docs/research/research-tool-ring/math.md, with the app's own bimHdEuro.
     node docs/research/experiments/tool-ring/e2_filter.mjs [e2-filter.json]
   1. jitter left on a still point (white noise of a realistic size, 30 frames a second): simulated against
      sqrt(alpha / (2 - alpha)) at minCutoff; the noise itself raises the cutoff when beta > 0, so it is simulated at
      1, 2 and 5 mm for the metre settings and 0.5, 1.5 and 3 px for the pixel ones;
   2. lag behind a point moving at a steady speed: simulated against v tau, tau = 1 / (2 pi (minCutoff + beta v));
   3. the hand's shape: a point 0.10 m from the hand's centre turning at 90, 180 and 360 degrees a second, each
      coordinate filtered on its own as hand-track.js filters MediaPipe's world points; the angle it trails by.
   Settings: the app's (minCutoff 1 Hz, beta 0.5 per m/s), Casiez et al.'s cursor values in camera pixels (1 Hz, 0.007
   per px/s, which is 8.6 per m/s at 0.45 m and 554.26 px focal), and a calm anchor (0.5 Hz, the same beta). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../../../../tests/unit/helpers/engine.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const E = loadEngine();
const OUT = process.argv[2] || path.join(HERE, 'e2-filter.json');
let seed = 3681;
function rnd() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
function gauss() { let u = 0; while (u === 0) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); }
const DT = 1 / 30, PXM = 554.26 / 0.45;
const SETPX = { casiez_px: { minCutoff: 1, beta: 0.007, dCutoff: 1 }, calm_px: { minCutoff: 0.5, beta: 0.007, dCutoff: 1 }, appEquiv_px: { minCutoff: 1, beta: 0.5 / PXM, dCutoff: 1 } };
const SET = { app_m: { minCutoff: 1, beta: 0.5, dCutoff: 1 }, casiez_m: { minCutoff: 1, beta: 0.007 * PXM, dCutoff: 1 }, calm_m: { minCutoff: 0.5, beta: 0.007 * PXM, dCutoff: 1 },
  fixed1Hz: { minCutoff: 1, beta: 0, dCutoff: 1 }, fixed05Hz: { minCutoff: 0.5, beta: 0, dCutoff: 1 } };
const r3 = (x) => Math.round(x * 1000) / 1000;
const alphaOf = (fc) => 1 / (1 + 1 / (2 * Math.PI * fc) / DT);
const res = { dt: DT, still: [], ramp: [], turn: [] };
/* 1. a still point with white noise: the fraction of its sd left */
for (const [group, sizes] of [[SET, [0.001, 0.002, 0.005]], [SETPX, [0.5, 1.5, 3]]]) for (const [name, cfg] of Object.entries(group)) for (const sd of sizes) {
  let st = null, t = 0, s2 = 0, n = 0;
  for (let i = 0; i < 60000; i++) { t += DT; const r = E.bimHdEuro(st, sd * gauss(), t, cfg); st = r.state; if (i > 300) { s2 += r.value * r.value; n++; } }
  const a = alphaOf(cfg.minCutoff);
  res.still.push({ setting: name, noiseSd: sd, fractionLeft: r3(Math.sqrt(s2 / n) / sd), closedFormAtMinCutoff: r3(Math.sqrt(a / (2 - a))) });
}
/* 2. a steady ramp (metres), the lag once settled */
for (const [name, cfg] of Object.entries(SET)) for (const v of [0.05, 0.1, 0.2, 0.3, 0.5, 1.0]) {
  let st = null, t = 0, lag = 0;
  for (let i = 0; i < 300; i++) { t += DT; const x = v * t, r = E.bimHdEuro(st, x, t, cfg); st = r.state; lag = x - r.value; }
  const tau = 1 / (2 * Math.PI * (cfg.minCutoff + cfg.beta * v));
  res.ramp.push({ setting: name, speed_m_s: v, lag_mm: r3(lag * 1000), closedForm_mm: r3(v * tau * 1000), tau_s: r3(tau) });
}
/* 3. a point 0.10 m out turning about the hand's centre, x and y filtered apart */
for (const [name, cfg] of Object.entries(SET)) for (const w of [90, 180, 360]) {
  const st = [null, null]; let t = 0, lagDeg = 0;
  for (let i = 0; i < 300; i++) {
    t += DT; const th = w * Math.PI / 180 * t, p = [0.1 * Math.cos(th), 0.1 * Math.sin(th)];
    const q = p.map((x, c) => { const r = E.bimHdEuro(st[c], x, t, cfg); st[c] = r.state; return r.value; });
    let d = th - Math.atan2(q[1], q[0]); d = Math.atan2(Math.sin(d), Math.cos(d)); lagDeg = d * 180 / Math.PI;
  }
  res.turn.push({ setting: name, deg_per_s: w, trailsByDeg: Math.round(lagDeg * 10) / 10, asTime_ms: Math.round(lagDeg / w * 1000) });
}
fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
console.log(JSON.stringify(res, null, 0).replace(/\},\{/g, '},\n{'));
