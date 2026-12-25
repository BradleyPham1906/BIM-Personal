/* e3_analyse.mjs -- V370 (V368 while written) research experiment E3, the analysis (data, not a suite): how often an opening gesture would
   fire by accident in ordinary hand use, and how reliably it fires when meant.
     node docs/research/experiments/tool-ring/e3_analyse.mjs [e3-raw.json] [e3-results.json]
   Part A, measured: every frame of e3-raw.json (six hand shapes, each turned through yaw and both pitch sets, both hands,
   MediaPipe on rendered hands, e3_run.cjs) is put through the app's own fit (bimHfCalibrate, bimHfShape, bimHfPlace, as
   E1 does) and three tests a gate could use: the palm toward the camera (the measured palm normal, with the user's-hand
   sign, against the direction to the camera, within 30, 45 or 60 degrees), the palm toward the user's eye (the app's
   bimHdPalmFacing with that sign, 60 degrees), and an open hand (finger straightness from MediaPipe's world points; and
   MRTK's flat-hand test, the palm normal against the normal of the palm-index tip-ring tip triangle, 45 degrees).
   Part B, a model on the measured frames: a seeded stream of ordinary activities (pinching and dragging, pointing,
   resting, releasing toward the camera, gesturing, closed hands, out of view), each a run of held poses drawn from the
   shapes and orientations it uses, each frame's gate result drawn from that pose's measured frames. It counts the
   openings a gate would make, per minute, for hold times of 0.2 to 0.8 s, and the deliberate gestures it catches and how
   fast; also two gates that need a change first (a closed hand opening, 'bloom'; the hand turned over from its back,
   'flip'). The activity mix and durations are assumptions (stated in OPS below), not measurements. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../../../../tests/unit/helpers/engine.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const E = loadEngine();
const RAW = JSON.parse(fs.readFileSync(process.argv[2] || path.join(HERE, 'e3-raw.json'), 'utf8'));
const OUT = process.argv[3] || path.join(HERE, 'e3-results.json');
const W = RAW.w, H = RAW.h, F = RAW.fx, PALM = [0, 5, 9, 13, 17], EYE = [0, 0, 0.6];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.sqrt(dot(a, a)), unit = (a) => { const l = len(a); return l > 1e-12 ? mul(a, 1 / l) : null; };
const mean = (P, idx) => { const m = [0, 0, 0]; idx.forEach((i) => { m[0] += P[i][0] / idx.length; m[1] += P[i][1] / idx.length; m[2] += (P[i][2] || 0) / idx.length; }); return m; };
const deg = (r) => r * 180 / Math.PI, ang = (a, b) => deg(Math.acos(Math.max(-1, Math.min(1, dot(unit(a), unit(b))))));
const toCam = (w) => w.map((p) => [p[0], -p[1], p[2]]);
const mirror = (P) => P.map((p) => [-p[0], p[1], p[2]]);
const r1 = (x) => (x === null || x === undefined || !isFinite(x)) ? null : Math.round(x * 10) / 10;
const r3 = (x) => (x === null || x === undefined || !isFinite(x)) ? null : Math.round(x * 1000) / 1000;
const median = (a) => { const s = a.filter((x) => x !== null && isFinite(x)).sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const FINGERS = [[5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
/* straightness of a finger: the knuckle-to-tip distance over the length of its three segments (1 when straight) */
function straightness(P) {
  const s = FINGERS.map((f) => len(sub(P[f[3]], P[f[0]])) / (len(sub(P[f[1]], P[f[0]])) + len(sub(P[f[2]], P[f[1]])) + len(sub(P[f[3]], P[f[2]]))));
  return { mean: s.reduce((a, b) => a + b, 0) / 4, min: Math.min(...s) };
}
/* ---- Part A ---- */
function truthLen(T) { return E.bimHfHandLength(E.bimHfBones(T)); }
const prof = {};
for (const side of ['right', 'left']) {
  const fr = RAW.frames.filter((f) => f.hand === side && f.shape === 'flat' && f.set === 'yaw' && f.mp.length);
  const c = E.bimHfCalibrate({ frames: fr.map((f) => f.mp[0].wld), len: truthLen(fr[0].truth), f: F });
  prof[side] = c.ok ? c : null;
}
const GATE_T = [30, 45, 60];
const OPEN = { mean: 0.9, min: 0.85 }, OPEN_LOOSE = { mean: 0.9, min: 0.8 };   /* an open hand: the four fingers' straightness on average and the least of them */
function frameRow(f) {
  const o = { hand: f.hand, shape: f.shape, set: f.set, angle: f.angle, k: f.k, found: f.mp.length > 0 };
  const TM = mirror(f.truth), outSign = f.hand === 'right' ? 1 : -1, tPalm = mean(TM, PALM);
  const nT = unit(mul(cross(sub(TM[5], TM[0]), sub(TM[17], TM[0])), outSign));
  o.trueCamDeg = ang(nT, mul(tPalm, -1)); o.trueEyeDeg = ang(nT, sub(EYE, tPalm));
  const st = straightness(TM); o.trueStraight = st.mean; o.trueStraightMin = st.min;
  if (!o.found) return o;
  const m = f.mp.slice().sort((a, b) => b.score - a.score)[0];
  o.label = m.hand; o.usualLabel = m.hand === (f.hand === 'right' ? 'left' : 'right');
  const pr = prof[f.hand], shape = E.bimHfShape(m.wld, pr ? pr.bones : null, pr ? pr.k : 1), pl = shape ? E.bimHfPlace(m.img, shape, W, H, F) : null;
  if (!pl) { o.fit = false; return o; }
  o.fit = true;
  const P = pl.pts, pc = mean(P, PALM), nO = unit(mul(cross(sub(P[5], P[0]), sub(P[17], P[0])), outSign));
  o.camDeg = ang(nO, mul(pc, -1)); o.eyeDeg = ang(nO, sub(EYE, pc));
  o.appEyeFixed = E.bimHdPalmFacing(E.bimHdFrom21(P), f.hand, EYE);           /* the app's flag with the user's-hand sign */
  const WC = toCam(m.wld), sm = straightness(WC); o.straight = sm.mean; o.straightMin = sm.min;
  const pcw = mean(WC, PALM), nPw = unit(mul(cross(sub(WC[5], WC[0]), sub(WC[17], WC[0])), outSign));
  const nTri = unit(mul(cross(sub(WC[8], pcw), sub(WC[16], WC[8])), outSign));
  o.flatDeg = nTri && nPw ? ang(nTri, nPw) : 180;
  o.open = o.straight >= OPEN.mean && o.straightMin >= OPEN.min; o.openLoose = o.straight >= OPEN_LOOSE.mean && o.straightMin >= OPEN_LOOSE.min; o.flat = o.flatDeg <= 45;
  for (const t of GATE_T) o['cam' + t] = o.camDeg <= t;
  return o;
}
const ROWS = RAW.frames.map(frameRow);
const USE = ROWS.filter((o) => o.k >= 1);                  /* k = 0 is the frame the tracker settles on a new pose */
/* gates: each a test of one frame */
const GATES = {
  cam45: (o) => o.fit && o.cam45,
  cam45_open: (o) => o.fit && o.cam45 && o.open,
  cam45_openLoose: (o) => o.fit && o.cam45 && o.openLoose,
  cam45_flat: (o) => o.fit && o.cam45 && o.flat,
  cam30_open: (o) => o.fit && o.cam30 && o.open,
  cam60_open: (o) => o.fit && o.cam60 && o.open,
  eye60: (o) => o.fit && o.appEyeFixed,
  eye60_open: (o) => o.fit && o.appEyeFixed && o.open
};
const pass = (rows, g) => rows.length ? rows.filter(GATES[g]).length / rows.length : null;
/* per shape: what the tests measure, and each gate's pass rate over all its orientations */
const byShape = {};
for (const sh of Object.keys(RAW.cfg.sets.reduce((a, s) => (a[s.name] = 1, a), {}))) {
  const R = USE.filter((o) => o.shape === sh), Rf = R.filter((o) => o.fit);
  byShape[sh] = { frames: R.length, found: R.filter((o) => o.found).length, fit: Rf.length,
    trueStraight: r3(median(R.map((o) => o.trueStraight))), straight: r3(median(Rf.map((o) => o.straight))), straightMin: r3(median(Rf.map((o) => o.straightMin))),
    flatDeg: r1(median(Rf.map((o) => o.flatDeg))), open: r3(Rf.filter((o) => o.open).length / (Rf.length || 1)), openLoose: r3(Rf.filter((o) => o.openLoose).length / (Rf.length || 1)), flat: r3(Rf.filter((o) => o.flat).length / (Rf.length || 1)),
    gates: Object.fromEntries(Object.keys(GATES).map((g) => [g, r3(pass(R, g))])) };
}
/* per pose (shape, set, angle, hand): the measured frames, for Part B; and the flat hand's gates by orientation */
const POSES = {};
for (const o of USE) { const key = [o.shape, o.set, o.angle, o.hand].join('|'); (POSES[key] = POSES[key] || []).push(o); }
const byPose = Object.entries(POSES).map(([key, R]) => { const [shape, set, angle, hand] = key.split('|');
  return { shape, set, angle: +angle, hand, frames: R.length, trueCamDeg: r1(R[0].trueCamDeg), camDeg: r1(median(R.filter((o) => o.fit).map((o) => o.camDeg))),
    straight: r3(median(R.filter((o) => o.fit).map((o) => o.straight))), gates: Object.fromEntries(Object.keys(GATES).map((g) => [g, r3(pass(R, g))])) }; });
/* the gate's errors against the truth, every frame: opened when the true palm is more than 15 degrees outside the cone or
   a finger is truly bent (its true straightness under 0.85), missed when truly inside by 15 degrees and every finger truly
   straight (0.95 or more) */
const truthCheck = {};
for (const [g, t] of [['cam30_open', 30], ['cam45_open', 45], ['cam60_open', 60]]) {
  const R = USE.filter((o) => o.found), wrong = R.filter((o) => GATES[g](o) && (o.trueCamDeg > t + 15 || o.trueStraightMin < 0.85)).length;
  const should = R.filter((o) => o.trueCamDeg < t - 15 && o.trueStraightMin >= 0.95), missed = should.filter((o) => !GATES[g](o)).length;
  truthCheck[g] = { frames: R.length, wrongOpen: wrong, shouldOpen: should.length, missed };
}
/* ---- Part B: ordinary use as a stream of held poses ---- */
let seed = 3684;
function rnd() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const pick = (a) => a[Math.floor(rnd() * a.length)], uni = (a, b) => a + (b - a) * rnd();
const FPS = 30, DT = 1 / FPS;
const ALLO = (shape) => Object.keys(POSES).filter((k) => k.startsWith(shape + '|'));
const TOWARD = (shapes) => Object.keys(POSES).filter((k) => { const [sh, set, a] = k.split('|'); return shapes.indexOf(sh) >= 0 && ((set === 'yaw' && +a <= 30) || (set === 'pitchP' && Math.abs(+a) <= 30)); });
/* OPS: the ordinary activities. share: of the bouts (the share of time is computed below as timeShare); dur: a bout's
   length, s; dwell: how long one pose is held before the hand moves to another, s; poses: the measured poses it draws
   from (both hands' poses; a bout keeps one hand). */
const OPS = [
  { name: 'pinch and drag (the grip shape)', share: 0.35, dur: [1, 4], dwell: [0.4, 1.2], poses: ALLO('grip') },
  { name: 'point with the index', share: 0.15, dur: [1, 3], dwell: [0.4, 1.2], poses: ALLO('point') },
  { name: 'rest in view, relaxed', share: 0.20, dur: [2, 6], dwell: [1, 3], poses: ALLO('relaxed') },
  { name: 'release toward the camera', share: 0.10, dur: [0.2, 0.6], dwell: [0.2, 0.6], poses: TOWARD(['flat', 'relaxed']) },
  { name: 'gesture while talking', share: 0.05, dur: [1, 3], dwell: [0.3, 0.8], poses: ALLO('flat').concat(ALLO('relaxed')) },
  { name: 'closed hand', share: 0.10, dur: [1, 4], dwell: [0.5, 2], poses: ALLO('fist').concat(ALLO('half')) },
  { name: 'out of view', share: 0.05, dur: [1, 3], dwell: [1, 3], poses: null }
];
const AWAY = (shapes) => Object.keys(POSES).filter((k) => { const [sh, set, a] = k.split('|'); return shapes.indexOf(sh) >= 0 && ((set === 'yaw' && +a >= 150) || (set === 'pitchB' && Math.abs(+a) <= 30)); });
/* the deliberate gesture: a flat hand, the palm within about 30 degrees of the camera (the eye gates: the back of the hand
   to the camera, the palm toward the user) */
const MEANT = (gate) => gate.indexOf('eye') === 0 ? AWAY(['flat']) : TOWARD(['flat']);
/* transition variants: the gate's run must begin within 0.6 s of a closed hand ('bloom': measured straightness under 0.75)
   or of the back of the hand to the camera ('flip': measured palm normal over 120 degrees from the camera) */
const WIN = Math.round(0.6 * FPS);
const isClosed = (row) => !!row && row.fit && row.straight < 0.75, isBack = (row) => !!row && row.fit && row.camDeg > 120;
function step(st, row, gate, variant, f) {
  if (isClosed(row)) st.lastClosed = f;
  if (isBack(row)) st.lastBack = f;
  let ok = !!row && GATES[gate](row);
  if (ok && st.run === 0 && variant === 'bloom' && f - st.lastClosed > WIN) ok = false;
  if (ok && st.run === 0 && variant === 'flip' && f - st.lastBack > WIN) ok = false;
  st.run = ok ? st.run + 1 : 0;
}
/* a pose's frame result: 'iid' draws one of its measured frames every frame (noise that changes frame to frame); 'held'
   draws one at the start of the dwell and keeps it (noise that stays while the pose stays) */
function stream(minutes, gate, holdS, noise, variant) {
  const total = Math.round(minutes * 60 * FPS), need = Math.max(1, Math.round(holdS * FPS));
  const shares = OPS.map((o) => o.share), cum = shares.map((s, i) => shares.slice(0, i + 1).reduce((a, b) => a + b, 0));
  let f = 0, opens = 0, refractory = 0;
  const st = { run: 0, lastClosed: -1e9, lastBack: -1e9 }, byOp = Object.fromEntries(OPS.map((o) => [o.name, 0]));
  while (f < total) {
    const u = rnd() * cum[cum.length - 1], op = OPS[cum.findIndex((c) => u <= c)];
    const bout = Math.round(uni(op.dur[0], op.dur[1]) * FPS), hand = rnd() < 0.5 ? 'right' : 'left';
    const poses = op.poses ? op.poses.filter((k) => k.endsWith('|' + hand)) : null;
    let b = 0;
    while (b < bout && f < total) {
      const dwell = Math.max(1, Math.round(uni(op.dwell[0], op.dwell[1]) * FPS)), key = poses ? pick(poses) : null, frames = key ? POSES[key] : null;
      const heldRow = frames ? pick(frames) : null;
      for (let d = 0; d < dwell && b < bout && f < total; d++, b++, f++) {
        const row = frames ? (noise === 'held' ? heldRow : pick(frames)) : null;
        step(st, row, gate, variant, f);
        if (refractory > 0) { refractory--; st.run = 0; continue; }
        if (st.run >= need) { opens++; byOp[op.name]++; st.run = 0; refractory = Math.round(1.0 * FPS); }   /* 1 s before it can open again */
      }
    }
  }
  return { opensPerMin: opens / minutes, byOp };
}
/* deliberate: 0.33 s of a starting pose, then the meant pose held up to 1.5 s; caught if the gate opens in that time,
   latency from the meant pose's arrival. The start: a relaxed, half closed or fist hand in any orientation; for 'bloom'
   a fist toward the camera (the gesture is a fist opening); for 'flip' the flat hand's back to the camera (the gesture is
   a turn of the hand) */
function deliberate(trials, gate, holdS, noise, variant) {
  const need = Math.max(1, Math.round(holdS * FPS)), limit = Math.round(1.5 * FPS), pre = 10;
  let caught = 0; const lat = [];
  for (let n = 0; n < trials; n++) {
    const hand = rnd() < 0.5 ? 'right' : 'left', mine = (ks) => ks.filter((k) => k.endsWith('|' + hand));
    const start = variant === 'bloom' ? mine(TOWARD(['fist'])) : variant === 'flip' ? mine(AWAY(['flat'])) : mine(ALLO(pick(['relaxed', 'fist', 'half'])));
    const before = POSES[pick(start)], meant = POSES[pick(mine(MEANT(gate)))], hb = pick(before), hm = pick(meant);
    const st = { run: 0, lastClosed: -1e9, lastBack: -1e9 };
    let got = -1;
    for (let i = 0; i < pre + limit; i++) {
      const row = i < pre ? (noise === 'held' ? hb : pick(before)) : (noise === 'held' ? hm : pick(meant));
      step(st, row, gate, variant, i);
      if (i < pre) { st.run = 0; continue; }
      if (st.run >= need) { got = i - pre + 1; break; }
    }
    if (got > 0) { caught++; lat.push(got * DT); }
  }
  return { caught: caught / trials, latencyMedianS: r3(median(lat)) };
}
const HOLDS = [0.2, 0.3, 0.5, 0.8], MIN = 600, TR = 4000;
const partB = [];
const runCell = (gate, noise, holdS, variant) => { const s = stream(MIN, gate, holdS, noise, variant === 'none' ? null : variant), d = deliberate(TR, gate, holdS, noise, variant === 'none' ? null : variant);
  partB.push({ gate, noise, holdS, variant, opensPerMin: r3(s.opensPerMin), caught: r3(d.caught), latencyMedianS: d.latencyMedianS, byOp: Object.fromEntries(Object.entries(s.byOp).map(([k, v]) => [k, r3(v / MIN)])) }); };
for (const gate of ['cam45', 'cam30_open', 'cam45_open', 'cam45_openLoose', 'cam60_open', 'cam45_flat', 'eye60_open']) for (const noise of ['iid', 'held']) for (const holdS of HOLDS) runCell(gate, noise, holdS, 'none');
for (const variant of ['bloom', 'flip']) for (const noise of ['iid', 'held']) for (const holdS of HOLDS) runCell('cam45_open', noise, holdS, variant);
/* the share of time each activity takes (its share of bouts times its mean length), and bouts a minute */
const meanDur = OPS.reduce((s, o) => s + o.share * (o.dur[0] + o.dur[1]) / 2, 0);
const timeShare = Object.fromEntries(OPS.map((o) => [o.name, r3(o.share * (o.dur[0] + o.dur[1]) / 2 / meanDur)]));
const res = { env: RAW.env, signs: RAW.signs, cfg: { seedRender: RAW.cfg.seed, seedModel: 3684, open: OPEN, openLoose: OPEN_LOOSE, fps: FPS, minutesPerCell: MIN, deliberateTrials: TR },
  frames: { all: ROWS.length, used: USE.length, found: USE.filter((o) => o.found).length, fit: USE.filter((o) => o.fit).length, usualLabel: USE.filter((o) => o.usualLabel).length },
  profiles: Object.fromEntries(Object.entries(prof).map(([k, v]) => [k, v ? { k: r3(v.k), len: r3(v.len), turn: r1(v.turn) } : null])),
  ops: OPS.map((o) => ({ name: o.name, share: o.share, timeShare: timeShare[o.name], dur: o.dur, dwell: o.dwell, poses: o.poses ? o.poses.length : 0 })), boutsPerMin: r3(60 / meanDur), meantPoses: { palmToCamera: TOWARD(['flat']).length, backToCamera: AWAY(['flat']).length },
  byShape, truthCheck, partB, byPose };
fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
console.log('frames', JSON.stringify(res.frames), 'profiles', JSON.stringify(res.profiles));
console.log('shape    found/frames  trueStr  str  strMin  flatDeg  open  flat | ' + Object.keys(GATES).join('  '));
for (const [sh, b] of Object.entries(byShape)) console.log(sh.padEnd(8), `${b.found}/${b.frames}`.padEnd(12), b.trueStraight, b.straight, b.straightMin, String(b.flatDeg).padStart(6), b.open, b.flat, '|', ...Object.values(b.gates));
console.log('truth check', JSON.stringify(truthCheck));
console.log('flat hand by orientation: set angle | true cam deg | measured cam deg (median, both hands) | cam45_open pass | eye60_open pass');
for (const set of ['yaw', 'pitchP', 'pitchB']) for (const a of [...new Set(byPose.filter((p) => p.set === set).map((p) => p.angle))].sort((x, y) => x - y)) {
  const R = USE.filter((o) => o.shape === 'flat' && o.set === set && o.angle === a);
  console.log(set.padEnd(6), String(a).padStart(4), '|', r1(median(R.map((o) => o.trueCamDeg))), '|', r1(median(R.filter((o) => o.fit).map((o) => o.camDeg))), '|', r3(pass(R, 'cam45_open')), '|', r3(pass(R, 'eye60_open')));
}
console.log('gate noise hold variant | opens/min | caught | latency s');
for (const p of partB) console.log(p.gate.padEnd(11), p.noise.padEnd(4), p.holdS, p.variant.padEnd(5), '|', String(p.opensPerMin).padStart(6), '|', p.caught, '|', p.latencyMedianS);
