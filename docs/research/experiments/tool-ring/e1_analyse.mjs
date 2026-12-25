/* e1_analyse.mjs -- V372 (V368 while written) research experiment E1's numbers from e1_run.cjs's raw answers (data, not a suite).
   node docs/research/experiments/tool-ring/e1_analyse.mjs [e1-raw.json] [e1-results.json]
   For every frame: the candidate ring anchors (the palm centre from the image points; the palm centre, the wrist, a point
   8 cm beyond the little-finger side and a point 5 cm out of the palm, from the app's own fit: bimHfShape with a
   calibrated profile, then bimHfPlace), the palm normal (the app's cross product, and a plane fit of the five palm
   points), the hand's turn in the picture, and the app's own palm-facing flag (bimHdFrom21, bimHdPalmFacing with
   MediaPipe's label and the eye at [0, 0, 0.6], as hand-track.js calls it), each against the rendered truth. Held poses
   give the error of the mean and the jitter (spread over the noisy frames); sweeps give the error per frame, the
   frame-to-frame jitter, and the palm-centre anchor through the app's One Euro filter and a calmer one. Pixels are the
   640 by 480 camera picture's. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../../../../tests/unit/helpers/engine.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const E = loadEngine();
const RAW = JSON.parse(fs.readFileSync(process.argv[2] || path.join(HERE, 'e1-raw.json'), 'utf8'));
const OUT = process.argv[3] || path.join(HERE, 'e1-results.json');
const W = RAW.w, H = RAW.h, F = RAW.fx, PALM = [0, 5, 9, 13, 17], TIPS = [4, 8, 12, 16, 20], EYE = [0, 0, 0.6];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.sqrt(dot(a, a)), unit = (a) => { const l = len(a); return l > 1e-12 ? mul(a, 1 / l) : null; };
const mean = (P, idx) => { const m = [0, 0, 0]; idx.forEach((i) => { m[0] += P[i][0] / idx.length; m[1] += P[i][1] / idx.length; m[2] += (P[i][2] || 0) / idx.length; }); return m; };
const deg = (r) => r * 180 / Math.PI, ang = (a, b) => deg(Math.acos(Math.max(-1, Math.min(1, dot(unit(a), unit(b))))));
const proj = (p) => [W / 2 + F * p[0] / p[2], H / 2 - F * p[1] / p[2]];          /* camera frame -> picture pixels */
const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const r1 = (x) => (x === null || x === undefined || !isFinite(x)) ? null : Math.round(x * 10) / 10;
const r3 = (x) => (x === null || x === undefined || !isFinite(x)) ? null : Math.round(x * 1000) / 1000;
const median = (a) => { const s = a.filter((x) => x !== null && isFinite(x)).sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const pct = (a, p) => { const s = a.filter((x) => x !== null && isFinite(x)).sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null; };
/* the plane through the five palm points (least squares): the eigenvector of the smallest eigenvalue of their scatter, by
   inverse power iteration on the 3 by 3 matrix (shifted so it is never singular) */
function planeNormal(P, idx, ref) {
  const c = mean(P, idx), A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  idx.forEach((i) => { const d = sub(P[i], c); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) A[a][b] += d[a] * d[b]; });
  const tr = A[0][0] + A[1][1] + A[2][2], eps = 1e-9 * (tr + 1e-12);
  for (let a = 0; a < 3; a++) A[a][a] += eps;
  const det = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const solve = (m, r) => { const D = det(m); return [0, 1, 2].map((k) => det(m.map((row, a) => row.map((x, b) => b === k ? r[a] : x))) / D); };
  let v = unit(ref) || [0, 0, 1];
  for (let it = 0; it < 30; it++) v = unit(solve(A, v)) || v;
  return dot(v, ref) < 0 ? mul(v, -1) : v;
}
function solve3(m, r) {
  const det = (q) => q[0][0] * (q[1][1] * q[2][2] - q[1][2] * q[2][1]) - q[0][1] * (q[1][0] * q[2][2] - q[1][2] * q[2][0]) + q[0][2] * (q[1][0] * q[2][1] - q[1][1] * q[2][0]);
  const D = det(m); return [0, 1, 2].map((k) => det(m.map((row, a) => row.map((x, b) => b === k ? r[a] : x))) / D);
}
/* the hand's own frame from the truth: x across the knuckles (index to little finger), y from the wrist toward the middle
   knuckle, z = x cross y. An error that keeps its place in this frame is a fixed offset (MediaPipe's landmarks are not
   where the generic model puts its joints): it moves with the hand, so a ring drawn there sits a little off but does
   not slide. What is left after it is taken away is the error that changes as the hand turns. */
function handFrame(TM) { const ex = unit(sub(TM[17], TM[5])), y0 = unit(sub(TM[9], TM[0])), ez = unit(cross(ex, y0)), ey = cross(ez, ex); return [ex, ey, ez]; }
const toHand = (F3, v) => [dot(F3[0], v), dot(F3[1], v), dot(F3[2], v)];
const fromHand = (F3, h) => add(add(mul(F3[0], h[0]), mul(F3[1], h[1])), mul(F3[2], h[2]));
const toCam = (w) => w.map((p) => [p[0], -p[1], p[2]]);                         /* MediaPipe world (y down) -> [right, up, forward] */
const mirror = (P) => P.map((p) => [-p[0], p[1], p[2]]);                        /* the rendered truth into the app's mirrored frame */
const imgPx = (img) => img.map((p) => [p[0] * W, p[1] * H]);
/* the calibration each hand would have: its median bone lengths over the yaw holds (a half turn and more) and one size,
   as bimHfCalibrate gives with a typed hand length equal to the true one */
function truthLen(T) { const b = E.bimHfBones(T); return E.bimHfHandLength(b); }
const prof = {};
for (const side of ['right', 'left']) {
  const fr = RAW.frames.filter((f) => f.hand === side && f.set === 'yaw' && f.mode === 'hold' && f.mp.length);
  if (!fr.length) continue;
  const c = E.bimHfCalibrate({ frames: fr.map((f) => f.mp[0].wld), len: truthLen(fr[0].truth), f: F });
  prof[side] = c.ok ? { bones: c.bones, k: c.k, len: c.len, turn: c.turn, frames: c.frames } : { why: c.why };
}
function frameMetrics(f) {
  const o = { hand: f.hand, set: f.set, mode: f.mode, angle: f.angle, i: f.i, k: f.k, found: f.mp.length };
  const TM = mirror(f.truth), TI = TM.map(proj), tPalm = mean(TM, PALM), tPalmPx = proj(tPalm);
  let nT = cross(sub(TM[5], TM[0]), sub(TM[17], TM[0]));
  /* the out-of-palm sign of the raw cross product in the app's frame, from the truth's own geometry: the user's right
     hand keeps it, the left reverses it (checked against the truth at yaw 0 in the summary) */
  const outSign = f.hand === 'right' ? 1 : -1, nTo = unit(mul(nT, outSign));
  o.truth = { palmPx: tPalmPx, z: tPalm[2], facingCamDeg: ang(nTo, mul(tPalm, -1)), facingEyeCos: dot(nTo, unit(sub(EYE, tPalm))),
    facingEyeDeg: ang(nTo, sub(EYE, tPalm)) };
  const tUl0 = unit(sub(TM[17], TM[5]));
  o._F = handFrame(TM);
  o._t = { palm: tPalm, wrist: TM[0], tips: mean(TM, TIPS), beside: add(tPalm, mul(tUl0, 0.08)), front: add(tPalm, mul(nTo, 0.05)), n: nTo };
  if (!f.mp.length) return o;
  const m = f.mp.slice().sort((a, b) => b.score - a.score)[0], IP = imgPx(m.img);
  o.label = m.hand; o.score = m.score;
  /* the 2D anchors, straight from MediaPipe's picture points */
  const p2 = mean(IP, PALM), w2 = IP[0], t2 = mean(IP, TIPS);
  o.palm2d = [p2[0], p2[1]]; o.palm2dErr = d2(p2, tPalmPx); o.wrist2dErr = d2(w2, TI[0]); o.tips2dErr = d2(t2, mean(TI, TIPS));
  o._m2 = { palm: [p2[0], p2[1]], wrist: [w2[0], w2[1]], tips: [t2[0], t2[1]] };
  o.rollDeg = deg(Math.atan2(-(IP[9][1] - IP[0][1]), IP[9][0] - IP[0][0])); o.rollTruthDeg = deg(Math.atan2(-(TI[9][1] - TI[0][1]), TI[9][0] - TI[0][0]));
  let dr = o.rollDeg - o.rollTruthDeg; while (dr > 180) dr -= 360; while (dr < -180) dr += 360; o.rollErrDeg = dr;
  o.spanPx = d2(IP[5], IP[17]); o.palmLenPx = d2(IP[0], IP[9]);
  /* the 3D anchors from the app's fit, calibrated and not */
  for (const [key, pr] of [['cal', prof[f.hand]], ['raw', null]]) {
    const shape = E.bimHfShape(m.wld, pr && pr.bones ? pr.bones : null, pr && pr.k ? pr.k : 1);
    const pl = shape ? E.bimHfPlace(m.img, shape, W, H, F) : null;
    if (!pl) { o[key] = null; continue; }
    const P = pl.pts, pc = mean(P, PALM), nR = cross(sub(P[5], P[0]), sub(P[17], P[0])), nO = unit(mul(nR, outSign));
    const ulnar = unit(sub(P[17], P[5])), tUl = unit(sub(TM[17], TM[5]));
    const q = {
      palm: pc, palmErrMm: len(sub(pc, tPalm)) * 1000, palmPx: proj(pc), palmPxErr: d2(proj(pc), tPalmPx), zErrMm: (pc[2] - tPalm[2]) * 1000,
      wristErrMm: len(sub(P[0], TM[0])) * 1000, wristPx: proj(P[0]), wristPxErr: d2(proj(P[0]), TI[0]),
      besideErrMm: len(sub(add(pc, mul(ulnar, 0.08)), add(tPalm, mul(tUl, 0.08)))) * 1000,
      besidePxErr: d2(proj(add(pc, mul(ulnar, 0.08))), proj(add(tPalm, mul(tUl, 0.08)))),
      frontErrMm: len(sub(add(pc, mul(nO, 0.05)), add(tPalm, mul(nTo, 0.05)))) * 1000,
      frontPxErr: d2(proj(add(pc, mul(nO, 0.05))), proj(add(tPalm, mul(nTo, 0.05)))),
      n: nO, nErrDeg: ang(nO, nTo), facingCamDeg: ang(nO, mul(pc, -1)),
      plane: null
    };
    const nP = planeNormal(P, PALM, nO), nPT = planeNormal(TM, PALM, nTo);
    q.nPlane = nP; q.nPlaneErrDeg = ang(nP, nPT);
    if (key === 'cal') {
      /* the app's own flag, as hand-track.js computes it: the 25 joints, MediaPipe's label as the side, the eye 0.6 m out */
      const jc = E.bimHdFrom21(P);
      o.appPalmFacing = E.bimHdPalmFacing(jc, m.hand === 'left' ? 'left' : 'right', EYE);
      o.truePalmFacingUser = o.truth.facingEyeCos > 0.5;
      /* the same with the side the tracker would hold (bimHfAssign keeps a hand's side once it has one): the label MediaPipe
         gives this hand in most frames ('left' for the user's right hand in the mirrored picture, V362 E3) */
      o.appPalmFacingStable = E.bimHdPalmFacing(jc, f.hand === 'right' ? 'left' : 'right', EYE);
      /* the proposed correction: the user's own hand as the side (bimHfUser of the tracked side) */
      o.fixPalmFacing = E.bimHdPalmFacing(jc, f.hand, EYE);
      o._m3 = { palm: pc, wrist: P[0], beside: add(pc, mul(ulnar, 0.08)), front: add(pc, mul(nO, 0.05)), n: nO };
      /* the palm's side without the handedness label: the fingers curl toward the palm, so the tips lie on the palm's side
         of the palm plane; the sign of (tips - palm centre) on the raw cross product, against the true sign */
      const tipsOff = dot(nR, sub(mean(P, [8, 12, 16, 20]), pc)), thumbOff = dot(nR, sub(P[4], pc));
      o.curlSignOk = Math.sign(tipsOff) === outSign; o.thumbSignOk = Math.sign(thumbOff) === outSign;
      const WCc = toCam(m.wld), nRw = cross(sub(WCc[5], WCc[0]), sub(WCc[17], WCc[0])), pcw = mean(WCc, PALM);
      o.curlSignOkWorld = Math.sign(dot(nRw, sub(mean(WCc, [8, 12, 16, 20]), pcw))) === outSign;
      o.tipsOffMm = Math.abs(tipsOff) / len(nR) * 1000;
      o.facingEyeDegMeas = ang(nO, sub(EYE, pc));
    }
    o[key] = q;
  }
  /* the world points' own normal (no fit), into the app frame */
  const WC = toCam(m.wld), nW = unit(mul(cross(sub(WC[5], WC[0]), sub(WC[17], WC[0])), outSign));
  o.nWorldErrDeg = ang(nW, nTo);
  return o;
}
const M = RAW.frames.map(frameMetrics);
/* held poses: per (hand, set, angle), the noisy frames k >= 1 */
const groups = {};
for (const o of M) if (o.mode === 'hold' && o.k >= 1) { const g = o.hand + '|' + o.set + '|' + o.angle; (groups[g] = groups[g] || []).push(o); }
function spread2(pts) { const m = [0, 0]; pts.forEach((p) => { m[0] += p[0] / pts.length; m[1] += p[1] / pts.length; }); return { m, rms: Math.sqrt(pts.reduce((s, p) => s + (p[0] - m[0]) ** 2 + (p[1] - m[1]) ** 2, 0) / pts.length) }; }
function spreadN(ns) { const m = unit(ns.reduce((s, n) => add(s, n), [0, 0, 0])); return { m, rms: Math.sqrt(ns.reduce((s, n) => s + ang(n, m) ** 2, 0) / ns.length) }; }
function sd(a) { const m = a.reduce((s, x) => s + x, 0) / a.length; return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / a.length); }
const held = [];
for (const g of Object.keys(groups)) {
  const G = groups[g], F1 = G.filter((o) => o.found && o.cal), [hand, set, angle] = g.split('|');
  const row = { hand, set, angle: +angle, frames: G.length, found: F1.length, label: F1.length ? F1[0].label : null,
    trueFacingCamDeg: r1(G[0].truth.facingCamDeg) };
  if (F1.length >= 2) {
    const tp = G[0].truth.palmPx;
    const s2 = spread2(F1.map((o) => o.palm2d)), s3 = spread2(F1.map((o) => o.cal.palmPx)), sw = spread2(F1.map((o) => o.cal.wristPx));
    const sn = spreadN(F1.map((o) => o.cal.n)), snp = spreadN(F1.map((o) => o.cal.nPlane));
    Object.assign(row, {
      palm2d: { biasPx: r1(d2(s2.m, tp)), biasVec: [r1(s2.m[0] - tp[0]), r1(s2.m[1] - tp[1])], jitterPx: r3(s2.rms) },
      palmFit: { biasPx: r1(d2(s3.m, tp)), biasVec: [r1(s3.m[0] - tp[0]), r1(s3.m[1] - tp[1])], jitterPx: r3(s3.rms), errMm: r1(median(F1.map((o) => o.cal.palmErrMm))), zErrMm: r1(median(F1.map((o) => o.cal.zErrMm))), zJitterMm: r3(sd(F1.map((o) => o.cal.zErrMm))) },
      palmFitRaw: F1.every((o) => o.raw) ? { errMm: r1(median(F1.map((o) => o.raw.palmErrMm))), zErrMm: r1(median(F1.map((o) => o.raw.zErrMm))) } : null,
      wrist2dErrPx: r1(median(F1.map((o) => o.wrist2dErr))), wristFitErrPx: r1(median(F1.map((o) => o.cal.wristPxErr))),
      wristFitJitterPx: r3(sw.rms),
      besideErrPx: r1(median(F1.map((o) => o.cal.besidePxErr))), besideErrMm: r1(median(F1.map((o) => o.cal.besideErrMm))),
      frontErrPx: r1(median(F1.map((o) => o.cal.frontPxErr))), frontErrMm: r1(median(F1.map((o) => o.cal.frontErrMm))),
      tips2dErrPx: r1(median(F1.map((o) => o.tips2dErr))),
      normal: { errDeg: r1(median(F1.map((o) => o.cal.nErrDeg))), jitterDeg: r3(sn.rms),
        planeErrDeg: r1(median(F1.map((o) => o.cal.nPlaneErrDeg))), planeJitterDeg: r3(snp.rms), worldErrDeg: r1(median(F1.map((o) => o.nWorldErrDeg))),
        measFacingCamDeg: r1(median(F1.map((o) => o.cal.facingCamDeg))) },
      roll: { errDeg: r1(median(F1.map((o) => o.rollErrDeg))), jitterDeg: r3(sd(F1.map((o) => o.rollDeg))) },
      spanPx: r1(median(F1.map((o) => o.spanPx))), palmLenPx: r1(median(F1.map((o) => o.palmLenPx))),
      appPalmFacing: F1.filter((o) => o.appPalmFacing).length + '/' + F1.length, truePalmFacingUser: !!G[0].truth.facingEyeCos && G[0].truth.facingEyeCos > 0.5
    });
  }
  held.push(row);
}
held.sort((a, b) => a.hand.localeCompare(b.hand) || a.set.localeCompare(b.set) || a.angle - b.angle);
/* sweeps: per frame, and the palm-centre anchor through two One Euro settings (on the fitted 3D centre, metres) */
const sweeps = [];
const EUROS = { app: { minCutoff: 1, beta: 0.5, dCutoff: 1 }, calm: { minCutoff: 0.3, beta: 0.5, dCutoff: 1 } };
for (const side of ['right', 'left']) for (const set of ['yaw', 'roll', 'pitchB']) {
  const S = M.filter((o) => o.hand === side && o.set === set && o.mode === 'sweep');
  if (!S.length) continue;
  const found = S.filter((o) => o.found && o.cal);
  const jit = (get) => { const d = []; for (let i = 1; i < S.length; i++) { const a = get(S[i - 1]), b = get(S[i]); if (a && b) d.push(Math.hypot(b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0))); } return d; };
  const errVec2 = (o) => o.found && o.cal ? [o.palm2d[0] - o.truth.palmPx[0], o.palm2d[1] - o.truth.palmPx[1]] : null;
  const errVecFit = (o) => o.found && o.cal ? [o.cal.palmPx[0] - o.truth.palmPx[0], o.cal.palmPx[1] - o.truth.palmPx[1]] : null;
  const filt = {};
  for (const [name, cfg] of Object.entries(EUROS)) {
    const st = [null, null, null], errs = []; let t = 0;
    for (const o of S) { t += 1 / 30; if (!(o.found && o.cal)) continue; const v = o.cal.palm.map((x, c) => { const r = E.bimHdEuro(st[c], x, t, cfg); st[c] = r.state; return r.value; }); errs.push(d2(proj(v), o.truth.palmPx)); }
    filt[name] = { medianPx: r1(median(errs)), p90Px: r1(pct(errs, 0.9)), maxPx: r1(Math.max(...errs)) };
  }
  /* the 2D palm centre (picture pixels) through a One Euro filter: its lag behind the unfiltered point over the sweep's
     second half (nearer the steady state). 'appEquiv' is the app's beta 0.5 per m/s in pixels at 0.45 m (F/0.45 px per
     metre); 'casiez' the paper's cursor values; 'calm' a slower anchor */
  const px2 = {};
  for (const [name, cfg] of Object.entries({ appEquiv: { minCutoff: 1, beta: 0.5 / (F / 0.45), dCutoff: 1 }, casiez: { minCutoff: 1, beta: 0.007, dCutoff: 1 }, calm: { minCutoff: 0.5, beta: 0.007, dCutoff: 1 } })) {
    const st = [null, null], lag = []; let t = 0, i = 0;
    for (const o of S) { t += 1 / 30; i++; if (!(o.found && o.cal)) continue; const v = [0, 1].map((c) => { const r = E.bimHdEuro(st[c], o.palm2d[c], t, cfg); st[c] = r.state; return r.value; }); if (i > S.length / 2) lag.push(d2(v, o.palm2d)); }
    px2[name] = { lagMedianPx: r1(median(lag)), lagMaxPx: r1(Math.max(...lag)) };
  }
  const spd = []; for (let i = 1; i < S.length; i++) if (S[i].found && S[i - 1].found && S[i].palm2d && S[i - 1].palm2d) spd.push(d2(S[i].palm2d, S[i - 1].palm2d) * 30);
  sweeps.push({ hand: side, set, frames: S.length, found: found.length, degPerFrame: 6, degPerSecAt30fps: 180,
    palm2dSpeedPxPerS: { median: r1(median(spd)), max: r1(Math.max(...spd)) }, palm2dFiltered: px2,
    palm2dErrPx: { median: r1(median(found.map((o) => o.palm2dErr))), p90: r1(pct(found.map((o) => o.palm2dErr), 0.9)), max: r1(Math.max(...found.map((o) => o.palm2dErr))) },
    palmFitErrPx: { median: r1(median(found.map((o) => o.cal.palmPxErr))), p90: r1(pct(found.map((o) => o.cal.palmPxErr), 0.9)), max: r1(Math.max(...found.map((o) => o.cal.palmPxErr))) },
    palm2dFrameJitterPx: { median: r1(median(jit(errVec2))), p90: r1(pct(jit(errVec2), 0.9)) },
    palmFitFrameJitterPx: { median: r1(median(jit(errVecFit))), p90: r1(pct(jit(errVecFit), 0.9)) },
    zErrMm: { median: r1(median(found.map((o) => o.cal.zErrMm))), p90abs: r1(pct(found.map((o) => Math.abs(o.cal.zErrMm)), 0.9)) },
    normalErrDeg: { median: r1(median(found.map((o) => o.cal.nErrDeg))), p90: r1(pct(found.map((o) => o.cal.nErrDeg), 0.9)), max: r1(Math.max(...found.map((o) => o.cal.nErrDeg))) },
    normalFrameJitterDeg: (() => { const d = []; for (let i = 1; i < S.length; i++) { const a = S[i - 1], b = S[i]; if (a.found && a.cal && b.found && b.cal) d.push(Math.abs(ang(a.cal.n, b.cal.n) - 6 * (set === 'yaw' || set === 'pitchB' ? 1 : 0))); } return { median: r1(median(d)), p90: r1(pct(d, 0.9)) }; })(),
    rollErrDeg: { median: r1(median(found.map((o) => Math.abs(o.rollErrDeg)))), p90: r1(pct(found.map((o) => Math.abs(o.rollErrDeg)), 0.9)) },
    palmFitFiltered: filt,
    palm2dWanderPx: (() => { const v = found.map(errVec2), m = [0, 0]; v.forEach((p) => { m[0] += p[0] / v.length; m[1] += p[1] / v.length; });
      return { rmsAboutMean: r1(Math.sqrt(v.reduce((s, p) => s + (p[0] - m[0]) ** 2 + (p[1] - m[1]) ** 2, 0) / v.length)), maxFromFirst: r1(Math.max(...v.map((p) => d2(p, v[0])))) }; })(),
    palmFitWanderPx: (() => { const v = found.map(errVecFit), m = [0, 0]; v.forEach((p) => { m[0] += p[0] / v.length; m[1] += p[1] / v.length; });
      return { rmsAboutMean: r1(Math.sqrt(v.reduce((s, p) => s + (p[0] - m[0]) ** 2 + (p[1] - m[1]) ** 2, 0) / v.length)), maxFromFirst: r1(Math.max(...v.map((p) => d2(p, v[0])))) }; })(),
    labels: [...new Set(found.map((o) => o.label))] });
}
/* the sign check: at yaw 0 (palm to the camera) the out-of-palm normal must point at the camera */
const signCheck = {};
for (const side of ['right', 'left']) {
  const o = M.find((x) => x.hand === side && x.set === 'yaw' && x.mode === 'hold' && x.angle === 0);
  if (o) signCheck[side] = { trueFacingCamDeg: r1(o.truth.facingCamDeg), note: 'raw cross product (index knuckle - wrist) x (pinky knuckle - wrist) in the app camera frame, times ' + (side === 'right' ? '+1' : '-1') + ', points out of the palm when this is near 0' };
}
/* the app's palm flag against the truth, over every held frame */
const flag = { app_true_truth_true: 0, app_true_truth_false: 0, app_false_truth_true: 0, app_false_truth_false: 0 };
for (const o of M) if (o.mode === 'hold' && o.k >= 1 && o.found && o.cal) flag['app_' + o.appPalmFacing + '_truth_' + o.truePalmFacingUser]++;
/* aggregates over held poses, per set and over all */
function agg(rows) {
  const R = rows.filter((r) => r.palm2d);
  const pick = (f) => R.map(f).filter((x) => x !== null && x !== undefined);
  /* how far the anchor's error moves as the hand turns: each pose's mean error against the first pose's (the drift a
     user sees as the ring sliding over the hand), and the error vectors' spread about their own mean */
  const drift = (get) => { const v = R.map(get); if (!v.length) return null; const m = [0, 0]; v.forEach((p) => { m[0] += p[0] / v.length; m[1] += p[1] / v.length; });
    return { maxFromFirstPx: r1(Math.max(...v.map((p) => d2(p, v[0])))), rmsAboutMeanPx: r1(Math.sqrt(v.reduce((s, p) => s + (p[0] - m[0]) ** 2 + (p[1] - m[1]) ** 2, 0) / v.length)) }; };
  return { poses: rows.length, posesFound: R.length,
    palm2dDrift: drift((r) => r.palm2d.biasVec), palmFitDrift: drift((r) => r.palmFit.biasVec),
    palm2dBiasPx: { median: r1(median(pick((r) => r.palm2d.biasPx))), max: r1(Math.max(...pick((r) => r.palm2d.biasPx))) },
    palm2dJitterPx: { median: r3(median(pick((r) => r.palm2d.jitterPx))), max: r3(Math.max(...pick((r) => r.palm2d.jitterPx))) },
    palmFitBiasPx: { median: r1(median(pick((r) => r.palmFit.biasPx))), max: r1(Math.max(...pick((r) => r.palmFit.biasPx))) },
    palmFitJitterPx: { median: r3(median(pick((r) => r.palmFit.jitterPx))), max: r3(Math.max(...pick((r) => r.palmFit.jitterPx))) },
    palmFitErrMm: { median: r1(median(pick((r) => r.palmFit.errMm))), max: r1(Math.max(...pick((r) => r.palmFit.errMm))) },
    zErrMm: { median: r1(median(pick((r) => r.palmFit.zErrMm))), maxAbs: r1(Math.max(...pick((r) => Math.abs(r.palmFit.zErrMm)))) },
    zJitterMm: { median: r3(median(pick((r) => r.palmFit.zJitterMm))), max: r3(Math.max(...pick((r) => r.palmFit.zJitterMm))) },
    zErrRawMm: { median: r1(median(pick((r) => r.palmFitRaw && r.palmFitRaw.zErrMm))), maxAbs: r1(Math.max(...pick((r) => r.palmFitRaw && Math.abs(r.palmFitRaw.zErrMm)))) },
    wrist2dErrPx: { median: r1(median(pick((r) => r.wrist2dErrPx))), max: r1(Math.max(...pick((r) => r.wrist2dErrPx))) },
    besideErrPx: { median: r1(median(pick((r) => r.besideErrPx))), max: r1(Math.max(...pick((r) => r.besideErrPx))) },
    frontErrPx: { median: r1(median(pick((r) => r.frontErrPx))), max: r1(Math.max(...pick((r) => r.frontErrPx))) },
    tips2dErrPx: { median: r1(median(pick((r) => r.tips2dErrPx))), max: r1(Math.max(...pick((r) => r.tips2dErrPx))) },
    normalErrDeg: { median: r1(median(pick((r) => r.normal.errDeg))), max: r1(Math.max(...pick((r) => r.normal.errDeg))) },
    normalJitterDeg: { median: r3(median(pick((r) => r.normal.jitterDeg))), max: r3(Math.max(...pick((r) => r.normal.jitterDeg))) },
    normalPlaneErrDeg: { median: r1(median(pick((r) => r.normal.planeErrDeg))), max: r1(Math.max(...pick((r) => r.normal.planeErrDeg))) },
    normalPlaneJitterDeg: { median: r3(median(pick((r) => r.normal.planeJitterDeg))), max: r3(Math.max(...pick((r) => r.normal.planeJitterDeg))) },
    normalWorldErrDeg: { median: r1(median(pick((r) => r.normal.worldErrDeg))), max: r1(Math.max(...pick((r) => r.normal.worldErrDeg))) },
    rollErrDeg: { median: r1(median(pick((r) => Math.abs(r.roll.errDeg)))), max: r1(Math.max(...pick((r) => Math.abs(r.roll.errDeg)))) },
    rollJitterDeg: { median: r3(median(pick((r) => r.roll.jitterDeg))), max: r3(Math.max(...pick((r) => r.roll.jitterDeg))) } };
}
const aggregates = { all: agg(held) };
for (const set of ['yaw', 'pitchP', 'pitchB', 'roll']) aggregates[set] = agg(held.filter((r) => r.set === set));
/* ---- the error that changes as the hand turns: the fixed offset (in the hand's frame) is fitted on the yaw and roll
   holds (well seen poses) and taken away; the rest is measured on every pose ---- */
const good = (o) => o.found && o.cal && o._m3;
const fitOn = (o) => o.mode === 'hold' && o.k >= 1 && good(o) && (o.set === 'yaw' || o.set === 'roll');
function offset2D(frames, key) {          /* least squares (Gauss-Newton): proj(truth + R c) against the measured point */
  let c = [0, 0, 0];
  for (let it = 0; it < 20; it++) {
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0];
    for (const o of frames) {
      const base = o._t[key], m = o._m2[key], f0 = proj(add(base, fromHand(o._F, c))), r = [m[0] - f0[0], m[1] - f0[1]];
      const J = [0, 1, 2].map((a) => { const dc = c.slice(); dc[a] += 1e-5; const f1 = proj(add(base, fromHand(o._F, dc))); return [(f1[0] - f0[0]) / 1e-5, (f1[1] - f0[1]) / 1e-5]; });
      for (let a = 0; a < 3; a++) { b[a] += J[a][0] * r[0] + J[a][1] * r[1]; for (let q = 0; q < 3; q++) A[a][q] += J[a][0] * J[q][0] + J[a][1] * J[q][1]; }
    }
    for (let a = 0; a < 3; a++) A[a][a] *= 1.000001;
    const dc = solve3(A, b); c = add(c, dc); if (len(dc) < 1e-8) break;
  }
  return c;
}
function offset3D(frames, key) {         /* the per-component median of the hand-frame error of a fitted 3D anchor */
  const e = frames.map((o) => toHand(o._F, sub(o._m3[key], o._t[key])));
  return [0, 1, 2].map((a) => median(e.map((v) => v[a])));
}
const OFF = {};
for (const side of ['right', 'left']) {
  const fr = M.filter((o) => o.hand === side && fitOn(o));
  if (!fr.length) continue;
  const nh = fr.map((o) => toHand(o._F, o._m3.n)), cn = unit(nh.reduce((s, v) => add(s, v), [0, 0, 0]));
  OFF[side] = { n: fr.length, d2: {}, d3: {}, normal: cn, normalTiltDeg: ang(cn, toHand(fr[0]._F, fr[0]._t.n)), roll: median(fr.map((o) => o.rollErrDeg)) };
  for (const k of ['palm', 'wrist', 'tips']) OFF[side].d2[k] = offset2D(fr, k);
  for (const k of ['palm', 'wrist', 'beside', 'front']) OFF[side].d3[k] = offset3D(fr, k);
}
for (const o of M) {
  if (!good(o) || !OFF[o.hand]) continue;
  const Z = OFF[o.hand], R = {};
  for (const k of ['palm', 'wrist', 'tips']) { const e = proj(add(o._t[k], fromHand(o._F, Z.d2[k]))); R['px2_' + k] = [o._m2[k][0] - e[0], o._m2[k][1] - e[1]]; }
  for (const k of ['palm', 'wrist', 'beside', 'front']) {
    const e3 = add(o._t[k], fromHand(o._F, Z.d3[k])), pe = proj(e3), pm = proj(o._m3[k]);
    R['px3_' + k] = [pm[0] - pe[0], pm[1] - pe[1]]; R['mm3_' + k] = len(sub(o._m3[k], e3)) * 1000; if (k === 'palm') R.zmm = (o._m3[k][2] - e3[2]) * 1000;
  }
  R.nDeg = ang(toHand(o._F, o._m3.n), Z.normal);
  R.rollDeg = o.rollErrDeg - Z.roll;
  o.res = R;
}
const nrm = (v) => Math.hypot(v[0], v[1]);
function resSummary(rows) {
  const R = rows.filter((o) => o.res), out = { frames: R.length };
  for (const k of ['palm', 'wrist', 'tips']) { const v = R.map((o) => nrm(o.res['px2_' + k])); out['img_' + k + '_px'] = { median: r1(median(v)), p90: r1(pct(v, 0.9)), max: r1(Math.max(...v)) }; }
  for (const k of ['palm', 'wrist', 'beside', 'front']) { const v = R.map((o) => nrm(o.res['px3_' + k])), w = R.map((o) => o.res['mm3_' + k]);
    out['fit_' + k + '_px'] = { median: r1(median(v)), p90: r1(pct(v, 0.9)), max: r1(Math.max(...v)) }; out['fit_' + k + '_mm'] = { median: r1(median(w)), p90: r1(pct(w, 0.9)), max: r1(Math.max(...w)) }; }
  const z = R.map((o) => Math.abs(o.res.zmm)), n = R.map((o) => o.res.nDeg), ro = R.map((o) => Math.abs(o.res.rollDeg));
  out.fit_palm_z_mm = { median: r1(median(z)), p90: r1(pct(z, 0.9)), max: r1(Math.max(...z)) };
  out.normal_deg = { median: r1(median(n)), p90: r1(pct(n, 0.9)), max: r1(Math.max(...n)) };
  out.roll_deg = { median: r1(median(ro)), p90: r1(pct(ro, 0.9)), max: r1(Math.max(...ro)) };
  return out;
}
/* sweeps: the frame-to-frame change of the residual (what a user sees as the ring shaking as the hand turns) */
function stepSummary(S) {
  const out = {};
  const steps = (get) => { const d = []; for (let i = 1; i < S.length; i++) { const a = S[i - 1].res, b = S[i].res; if (a && b) d.push(get(a, b)); } return d; };
  for (const k of ['palm', 'wrist', 'tips']) { const d = steps((a, b) => nrm([b['px2_' + k][0] - a['px2_' + k][0], b['px2_' + k][1] - a['px2_' + k][1]])); out['img_' + k + '_step_px'] = { median: r1(median(d)), p90: r1(pct(d, 0.9)), max: r1(Math.max(...d)) }; }
  for (const k of ['palm', 'beside', 'front']) { const d = steps((a, b) => nrm([b['px3_' + k][0] - a['px3_' + k][0], b['px3_' + k][1] - a['px3_' + k][1]])); out['fit_' + k + '_step_px'] = { median: r1(median(d)), p90: r1(pct(d, 0.9)), max: r1(Math.max(...d)) }; }
  const dn = steps((a, b) => Math.abs(b.nDeg - a.nDeg)), dr = steps((a, b) => Math.abs(b.rollDeg - a.rollDeg));
  out.normal_step_deg = { median: r1(median(dn)), p90: r1(pct(dn, 0.9)), max: r1(Math.max(...dn)) };
  out.roll_step_deg = { median: r1(median(dr)), p90: r1(pct(dr, 0.9)), max: r1(Math.max(...dr)) };
  return out;
}
const handFixed = { offsets: {}, held: {}, sweeps: [] };
for (const side of Object.keys(OFF)) {
  const Z = OFF[side];
  handFixed.offsets[side] = { fitFrames: Z.n, normalTiltDeg: r1(Z.normalTiltDeg), rollDeg: r1(Z.roll),
    img_mm: Object.fromEntries(Object.entries(Z.d2).map(([k, v]) => [k, v.map((x) => r1(x * 1000))])),
    fit_mm: Object.fromEntries(Object.entries(Z.d3).map(([k, v]) => [k, v.map((x) => r1(x * 1000))])) };
}
const HOLD = M.filter((o) => o.mode === 'hold' && o.k >= 1);
handFixed.held.all = resSummary(HOLD);
for (const set of ['yaw', 'pitchP', 'pitchB', 'roll']) handFixed.held[set] = resSummary(HOLD.filter((o) => o.set === set));
/* the turn the ring has to survive: palm to camera through side-on, |pitch| up to 60 degrees (the extreme poses apart) */
handFixed.held.within60 = resSummary(HOLD.filter((o) => (o.set === 'yaw' && o.angle <= 60) || o.set === 'roll' || ((o.set === 'pitchP' || o.set === 'pitchB') && Math.abs(o.angle) <= 60)));
for (const side of ['right', 'left']) for (const set of ['yaw', 'roll', 'pitchB']) {
  const S = M.filter((o) => o.hand === side && o.set === set && o.mode === 'sweep');
  if (S.length) handFixed.sweeps.push(Object.assign({ hand: side, set }, resSummary(S), stepSummary(S)));
}
/* the app's flag with the side the tracker would hold, and with the proposed correction (the user's own hand) */
const flagStable = { app_true_truth_true: 0, app_true_truth_false: 0, app_false_truth_true: 0, app_false_truth_false: 0 };
const flagFix = { app_true_truth_true: 0, app_true_truth_false: 0, app_false_truth_true: 0, app_false_truth_false: 0 };
for (const o of HOLD) if (good(o)) { flagStable['app_' + o.appPalmFacingStable + '_truth_' + o.truePalmFacingUser]++; flagFix['app_' + o.fixPalmFacing + '_truth_' + o.truePalmFacingUser]++; }
/* the palm's side from the curl, without the label; and MediaPipe's label against the one it gives this hand usually */
const curl = { fit_tips: 0, fit_thumb: 0, world_tips: 0, n: 0, tipsOffMm: null, bySet: {} };
for (const o of HOLD) if (good(o)) { curl.n++; if (o.curlSignOk) curl.fit_tips++; if (o.thumbSignOk) curl.fit_thumb++; if (o.curlSignOkWorld) curl.world_tips++;
  const b = curl.bySet[o.set] = curl.bySet[o.set] || { n: 0, world_tips: 0 }; b.n++; if (o.curlSignOkWorld) b.world_tips++; }
curl.tipsOffMm = r1(median(HOLD.filter(good).map((o) => o.tipsOffMm)));
const labels = {};
for (const o of M) if (o.found) { const key = o.hand + '|' + o.set + '|' + o.mode, exp = o.hand === 'right' ? 'left' : 'right';
  const b = labels[key] = labels[key] || { n: 0, usual: 0, flippedAt: [] }; b.n++; if (o.label === exp) b.usual++; else if (b.flippedAt.indexOf(o.angle) < 0) b.flippedAt.push(o.angle); }
/* how well the measured palm normal tells where the palm faces: the measured against the true angle to the camera and to
   the eye, binned by the true angle, every held frame */
const facing = { camera: [], eye: [] };
for (const [name, tget, mget] of [['camera', (o) => o.truth.facingCamDeg, (o) => o.cal.facingCamDeg], ['eye', (o) => o.truth.facingEyeDeg, (o) => o.facingEyeDegMeas]]) {
  for (let lo = 0; lo < 180; lo += 30) {
    const R = HOLD.filter((o) => good(o) && tget(o) >= lo && tget(o) < lo + 30), e = R.map((o) => mget(o) - tget(o));
    facing[name].push({ trueDeg: lo + '-' + (lo + 30), frames: R.length, meanErr: r1(e.reduce((s, x) => s + x, 0) / (e.length || 1)), medianAbs: r1(median(e.map(Math.abs))), p90Abs: r1(pct(e.map(Math.abs), 0.9)), maxAbs: r1(e.length ? Math.max(...e.map(Math.abs)) : null) });
  }
}
/* a cone test on the measured angle against the truth: the frames a threshold opens wrongly (true angle over the threshold
   plus 15 degrees) or misses (true angle under the threshold minus 15) */
const cones = [];
for (const [name, tget, mget] of [['camera', (o) => o.truth.facingCamDeg, (o) => o.cal.facingCamDeg], ['eye', (o) => o.truth.facingEyeDeg, (o) => o.facingEyeDegMeas]]) {
  for (const th of [30, 45, 60]) {
    const R = HOLD.filter(good), fp = R.filter((o) => mget(o) < th && tget(o) > th + 15).length, fn = R.filter((o) => mget(o) >= th && tget(o) < th - 15).length;
    cones.push({ toward: name, thresholdDeg: th, frames: R.length, wrongOpen: fp, wrongOpenTrueBeyond: th + 15, missed: fn, missedTrueWithin: th - 15,
      outside: R.filter((o) => tget(o) > th + 15).length, inside: R.filter((o) => tget(o) < th - 15).length });
  }
}
const res = { env: RAW.env, cfg: RAW.cfg, camera: { w: W, h: H, fx: r1(F) }, profiles: Object.fromEntries(Object.entries(prof).map(([k, v]) => [k, { k: r3(v.k), len: r3(v.len), turn: r1(v.turn), frames: v.frames, why: v.why }])),
  signCheck, appPalmFlag: flag, appPalmFlagStableSide: flagStable, fixedPalmFlag: flagFix, curl, labels, facing, cones, handFixed, aggregates, held, sweeps };
fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
console.log(JSON.stringify({ profiles: res.profiles, signCheck, appPalmFlag: flag, appPalmFlagStableSide: flagStable, fixedPalmFlag: flagFix, curl, labels, facing, cones, handFixed }, null, 0).replace(/\},\{/g, '},\n{'));
