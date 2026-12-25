/* e2_select.mjs -- V372 (V368 while written) research experiment E2 (data, not a suite): how often a ring of N items picks the wrong item
   under the tracker noise E1 measured, for three ways of choosing, with and without hysteresis. A seeded Monte Carlo
   simulation (mulberry32, seed 368); it uses the app's own One Euro filter (bimHdEuro, loaded as the unit tests load
   the engine) where a filter is named.
     node docs/research/experiments/tool-ring/e2_select.mjs [e2-results.json]
   Units: pixels of the 640 by 480 camera picture at 0.45 m (12.3 px per cm; E1's units); 30 frames a second.
   Methods (section 2.3 of docs/research/research-tool-ring/math.md):
     dir   the ring is frozen where it opened; the same hand moves out toward an item (a marking menu). 'cross' takes the
           sector the measured point is in when it first passes r0 = R/2; 'confirm' lets the hand rest at R for 0.4 s
           with the sector highlighted every frame, and a pinch at the end takes the highlighted item.
     point the other hand's index fingertip goes to the item (an annular sector, 0.5 R to 1.5 R) and holds; a dwell of
           0.5 s on one item selects it (time-out 3 s).
     roll  the menu hand turns in the picture's plane like a dial over +-60 degrees; after 0.4 s at the target a pinch
           takes the highlighted item.
   Noise: the tracker's white jitter per axis per frame, a per-trial offset that stands for E1's pose-dependent error
   (the hand turns a little as it moves), and the human's own aim (angle for 'dir', end-point scatter for 'point',
   dial angle for 'roll'). Levels: 'E1' as measured on rendered hands, 'webcam' three times the jitter and twice the
   offset, 'poor' six times and three times. Human aim: low, mid, high (section 2.3 gives the sources). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../../../../tests/unit/helpers/engine.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const E = loadEngine();
const OUT = process.argv[2] || path.join(HERE, 'e2-results.json');
let seed = 368;
function rnd() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
function gauss() { let u = 0, v = 0; while (u === 0) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
const FPS = 30, DT = 1 / FPS, PXCM = 554.26 / 45, R = 8 * PXCM;     /* the ring's radius: 8 cm at 0.45 m, 98.5 px */
const D2R = Math.PI / 180, TRIALS = 20000;
const TRACK = { E1: { jit: 0.5, off: 2.5, rollJit: 0.3, rollOff: 1.5 }, webcam: { jit: 1.5, off: 5, rollJit: 0.9, rollOff: 3 }, poor: { jit: 3, off: 7.5, rollJit: 1.8, rollOff: 4.5 } };
const HUMAN = { low: { dir: 6, point: 0.4 * PXCM, roll: 3 }, mid: { dir: 9, point: 0.8 * PXCM, roll: 5 }, high: { dir: 12, point: 1.2 * PXCM, roll: 8 } };
const NS = [6, 8, 10, 12];
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const sectorOf = (ang, N) => { const w = 2 * Math.PI / N; let k = Math.floor((wrap(ang) + w / 2 + 2 * Math.PI) / w) % N; return k; };
/* hysteresis on a ring of sectors: keep the current sector until the angle is h past its edge */
function sectorHyst(ang, N, cur, h) {
  if (cur < 0 || !h) return sectorOf(ang, N);
  const w = 2 * Math.PI / N, off = Math.abs(wrap(ang - cur * w));
  return off <= w / 2 + h ? cur : sectorOf(ang, N);
}
const minJerk = (s) => s <= 0 ? 0 : s >= 1 ? 1 : 10 * s ** 3 - 15 * s ** 4 + 6 * s ** 5;
/* pointer filters: none; the app's per-axis One Euro (each coordinate its own speed); a vector One Euro (one cutoff
   from the speed's magnitude, the same alpha for both axes) */
function makeFilter(kind, cfg) {
  if (kind === 'none') return (p) => p;
  if (kind === 'axis') { const st = [null, null]; let t = 0; return (p) => { t += DT; return [0, 1].map((c) => { const r = E.bimHdEuro(st[c], p[c], t, cfg); st[c] = r.state; return r.value; }); }; }
  /* vector: the One Euro steps of bimHdEuro, written for a 2-vector (alpha from tau = 1 / (2 pi fc), fc from |v|) */
  let x = null, dx = [0, 0];
  const alpha = (fc) => 1 / (1 + 1 / (2 * Math.PI * fc) / DT);
  return (p) => {
    if (!x) { x = p.slice(); return x.slice(); }
    const raw = [(p[0] - x[0]) / DT, (p[1] - x[1]) / DT], ad = alpha(cfg.dCutoff);
    dx = [dx[0] + ad * (raw[0] - dx[0]), dx[1] + ad * (raw[1] - dx[1])];
    const a = alpha(cfg.minCutoff + cfg.beta * Math.hypot(dx[0], dx[1]));
    x = [x[0] + a * (p[0] - x[0]), x[1] + a * (p[1] - x[1])]; return x.slice();
  };
}
const CASIEZ = { minCutoff: 1, beta: 0.007, dCutoff: 1 }, APPEQ = { minCutoff: 1, beta: 0.5 / (554.26 / 0.45), dCutoff: 1 };
const CALM = { minCutoff: 0.5, beta: 0.007, dCutoff: 1 };
/* the ring's centre from a still menu hand through the calm anchor filter (per axis, as the app filters): 'warm' frames
   first (the hand held still while the ring opens), then one value per call */
function calmCentre(T, base, warm) {
  const f = makeFilter('axis', CALM); let c = null;
  for (let i = 0; i < warm; i++) c = f([base[0] + T.jit * gauss(), base[1] + T.jit * gauss()]);
  return { now: c, next: () => (c = f([base[0] + T.jit * gauss(), base[1] + T.jit * gauss()])) };
}
/* ---- dir: a marking menu from a frozen centre ---- */
function runDir(N, tr, hu, opt) {
  const T = TRACK[tr], H = HUMAN[hu], hyst = (opt.hyst || 0) * D2R, move = 0.4, rest = 0.4, r0 = 0.5 * R;
  let errCross = 0, errConf = 0, flick = 0, biasSum = 0, biasN = 0, missCross = 0;
  for (let n = 0; n < TRIALS; n++) {
    const k = Math.floor(rnd() * N), aim = k * 2 * Math.PI / N + H.dir * D2R * gauss();
    /* the centre, frozen at opening after a still hold of 1 s through the calm filter */
    const c0 = calmCentre(T, [0, 0], 30).now, off = [T.off * gauss(), T.off * gauss()];
    const f = makeFilter(opt.filter || 'none', opt.cfg || CASIEZ);
    let crossed = -1, cur = -1, changes = 0, conf = -1;
    const frames = Math.round((move + rest) / DT);
    for (let i = 1; i <= frames + 1; i++) {
      const s = minJerk(i * DT / move), rr = R * s;
      const p = [rr * Math.cos(aim) + off[0] * s + T.jit * gauss(), rr * Math.sin(aim) + off[1] * s + T.jit * gauss()];
      const q = f(p), d = [q[0] - c0[0], q[1] - c0[1]], dist = Math.hypot(d[0], d[1]), ang = Math.atan2(d[1], d[0]);
      if (crossed < 0 && dist >= r0) { crossed = sectorOf(ang, N); biasSum += wrap(ang - aim) / D2R; biasN++; }
      if (i * DT > move) { const nx = sectorHyst(ang, N, cur, hyst); if (cur >= 0 && nx !== cur) changes++; cur = nx; conf = cur; }
    }
    if (crossed < 0) missCross++; else if (crossed !== k) errCross++;
    if (conf !== k) errConf++;
    flick += changes;
  }
  return { errCross: errCross / TRIALS, missCross: missCross / TRIALS, errConfirm: errConf / TRIALS, flickerPerTrial: flick / TRIALS, meanAngleBiasDeg: biasN ? biasSum / biasN : null };
}
/* ---- point: the other hand's fingertip on an annular sector, dwell to select ---- */
function runPoint(N, tr, hu, opt) {
  const T = TRACK[tr], H = HUMAN[hu], hyst = (opt.hyst || 0) * D2R, dwell = Math.round(0.5 / DT), limit = Math.round(3 / DT);
  let err = 0, miss = 0, tSum = 0, tN = 0, resets = 0;
  for (let n = 0; n < TRIALS; n++) {
    const k = Math.floor(rnd() * N), th = k * 2 * Math.PI / N;
    /* the ring follows the menu hand through the calm filter: its centre carries the filter's residual jitter each frame
       and the menu hand's own offset; the fingertip lands with the human's scatter and holds with the tracker's noise */
    const cen = calmCentre(T, [T.off * 0.5 * gauss(), T.off * 0.5 * gauss()], 30), land = [R * Math.cos(th) + H.point * gauss(), R * Math.sin(th) + H.point * gauss()];
    const pOff = [T.off * gauss(), T.off * gauss()], hr = opt.hyst ? 0.1 * R : 0;
    let cur = -1, run = 0, sel = -1, i;
    for (i = 1; i <= limit; i++) {
      const c = cen.next();
      const p = [land[0] + pOff[0] + T.jit * gauss(), land[1] + pOff[1] + T.jit * gauss()];
      const d = [p[0] - c[0], p[1] - c[1]], dist = Math.hypot(d[0], d[1]), ang = Math.atan2(d[1], d[0]);
      const inRing = cur >= 0 ? (dist >= 0.5 * R - hr && dist <= 1.5 * R + hr) : (dist >= 0.5 * R && dist <= 1.5 * R);
      const nx = inRing ? sectorHyst(ang, N, cur, hyst) : -1;
      if (nx === cur && nx >= 0) run++; else { if (cur >= 0 && run > 0) resets++; cur = nx; run = nx >= 0 ? 1 : 0; }
      if (run >= dwell) { sel = cur; break; }
    }
    if (sel < 0) miss++; else { if (sel !== k) err++; tSum += i * DT; tN++; }
  }
  return { err: err / TRIALS, miss: miss / TRIALS, meanDwellSec: tN ? tSum / tN : null, resetsPerTrial: resets / TRIALS };
}
/* ---- roll: a dial over +-60 degrees ---- */
function runRoll(N, tr, hu, opt) {
  const T = TRACK[tr], H = HUMAN[hu], hyst = (opt.hyst || 0), PHI = opt.phi || 60, w = 2 * PHI / N, frames = Math.round(0.4 / DT);
  let err = 0, flick = 0;
  for (let n = 0; n < TRIALS; n++) {
    const k = Math.floor(rnd() * N), target = -PHI + (k + 0.5) * w + H.roll * gauss(), off = T.rollOff * gauss(), r0 = T.rollJit * gauss();
    let cur = -1, changes = 0;
    for (let i = 0; i < frames; i++) {
      const rho = target + off + T.rollJit * gauss() - r0;
      let nx = Math.max(0, Math.min(N - 1, Math.floor((rho + PHI) / w)));
      if (cur >= 0 && hyst && nx !== cur) { const lo = -PHI + cur * w - hyst, hi = -PHI + (cur + 1) * w + hyst; if (rho >= lo && rho <= hi) nx = cur; }
      if (cur >= 0 && nx !== cur) changes++; cur = nx;
    }
    if (cur !== k) err++; flick += changes;
  }
  return { err: err / TRIALS, flickerPerTrial: flick / TRIALS, degPerItem: w };
}
const t0 = Date.now(), res = { seed: 368, trials: TRIALS, R_px: R, px_per_cm: PXCM, track: TRACK, human: HUMAN, dir: [], dirFilters: [], point: [], roll: [] };
for (const N of NS) for (const tr of Object.keys(TRACK)) for (const hu of Object.keys(HUMAN)) {
  for (const hyst of [0, 5]) {
    const a = runDir(N, tr, hu, { hyst }); res.dir.push(Object.assign({ N, track: tr, human: hu, hystDeg: hyst }, a));
    const b = runPoint(N, tr, hu, { hyst }); res.point.push(Object.assign({ N, track: tr, human: hu, hystDeg: hyst }, b));
    const c = runRoll(N, tr, hu, { hyst }); res.roll.push(Object.assign({ N, track: tr, human: hu, hystDeg: hyst }, c));
  }
}
/* the dial over the wrist's own sideways range (radial and ulnar deviation, 30 and 15 degrees in Rahman et al. 2009's
   source, so +-22.5 about the middle) rather than a forearm roll of +-60 */
res.rollDeviation = [];
for (const N of [4, 6, 8]) for (const tr of Object.keys(TRACK)) for (const hu of Object.keys(HUMAN)) for (const hyst of [0, 2]) {
  const c = runRoll(N, tr, hu, { hyst, phi: 22.5 }); res.rollDeviation.push(Object.assign({ N, track: tr, human: hu, hystDeg: hyst, phiDeg: 22.5 }, c));
}
/* the filter on the pointer for 'dir': none, the app's values per axis, Casiez's per axis, Casiez's as a vector */
for (const N of NS) for (const tr of ['E1', 'webcam', 'poor']) for (const [name, filter, cfg] of [['none', 'none', null], ['appAxis', 'axis', APPEQ], ['casiezAxis', 'axis', CASIEZ], ['casiezVector', 'vector', CASIEZ]]) {
  const a = runDir(N, tr, 'mid', { hyst: 5, filter, cfg }); res.dirFilters.push(Object.assign({ N, track: tr, human: 'mid', hystDeg: 5, filter: name }, a));
}
/* the direction bias of a per-axis filter, without noise: the measured angle at r0 against the true one, every 7.5 deg */
res.axisBias = [];
for (const [name, filter, cfg] of [['appAxis', 'axis', APPEQ], ['casiezAxis', 'axis', CASIEZ], ['casiezVector', 'vector', CASIEZ]]) {
  let worst = 0, worstAt = 0;
  for (let deg = 0; deg < 90; deg += 7.5) {
    const aim = deg * D2R, f = makeFilter(filter, cfg); let got = null;
    for (let i = 1; i <= 30 && got === null; i++) { const s = minJerk(i * DT / 0.4), p = [R * s * Math.cos(aim), R * s * Math.sin(aim)], q = f(p); if (Math.hypot(q[0], q[1]) >= 0.5 * R) got = wrap(Math.atan2(q[1], q[0]) - aim) / D2R; }
    if (got !== null && Math.abs(got) > Math.abs(worst)) { worst = got; worstAt = deg; }
  }
  res.axisBias.push({ filter: name, worstBiasDeg: Math.round(worst * 100) / 100, atDeg: worstAt });
}
res.ms = Date.now() - t0;
fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
const pc = (x) => (x * 100).toFixed(1).padStart(5);
console.log('dir (marking menu, frozen centre): errors % cross | confirm h0 | confirm h5 | flicker/trial h0 h5, human mid');
for (const N of NS) for (const tr of Object.keys(TRACK)) { const a = res.dir.find((r) => r.N === N && r.track === tr && r.human === 'mid' && r.hystDeg === 0), b = res.dir.find((r) => r.N === N && r.track === tr && r.human === 'mid' && r.hystDeg === 5);
  console.log(`N ${String(N).padStart(2)} ${tr.padEnd(6)} cross ${pc(a.errCross)} conf ${pc(a.errConfirm)} ${pc(b.errConfirm)} flick ${a.flickerPerTrial.toFixed(3)} ${b.flickerPerTrial.toFixed(3)}`); }
console.log('point (other hand, dwell 0.5 s): err % h0 h5 | miss % h0 h5 | dwell s h0 h5, human mid');
for (const N of NS) for (const tr of Object.keys(TRACK)) { const a = res.point.find((r) => r.N === N && r.track === tr && r.human === 'mid' && r.hystDeg === 0), b = res.point.find((r) => r.N === N && r.track === tr && r.human === 'mid' && r.hystDeg === 5);
  console.log(`N ${String(N).padStart(2)} ${tr.padEnd(6)} err ${pc(a.err)} ${pc(b.err)} miss ${pc(a.miss)} ${pc(b.miss)} t ${a.meanDwellSec.toFixed(2)} ${b.meanDwellSec.toFixed(2)}`); }
console.log('roll (dial +-60): err % h0 h5 | flicker h0 h5, human mid');
for (const N of NS) for (const tr of Object.keys(TRACK)) { const a = res.roll.find((r) => r.N === N && r.track === tr && r.human === 'mid' && r.hystDeg === 0), b = res.roll.find((r) => r.N === N && r.track === tr && r.human === 'mid' && r.hystDeg === 5);
  console.log(`N ${String(N).padStart(2)} ${tr.padEnd(6)} err ${pc(a.err)} ${pc(b.err)} flick ${a.flickerPerTrial.toFixed(3)} ${b.flickerPerTrial.toFixed(3)}`); }
console.log('roll over +-22.5 (wrist deviation): err % h0 h2, human low / mid');
for (const N of [4, 6, 8]) for (const tr of Object.keys(TRACK)) { const g = (hu, h) => res.rollDeviation.find((r) => r.N === N && r.track === tr && r.human === hu && r.hystDeg === h);
  console.log(`N ${String(N).padStart(2)} ${tr.padEnd(6)} low ${pc(g('low', 0).err)} ${pc(g('low', 2).err)} mid ${pc(g('mid', 0).err)} ${pc(g('mid', 2).err)}`); }
console.log('axis bias', JSON.stringify(res.axisBias), 'ms', res.ms);
