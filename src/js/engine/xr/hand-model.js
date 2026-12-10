  /* ================= __acad3dV276: the input layer and the simulated hand, the pure part =================
     docs/research/research-xr-interaction.md (E3, E4, H4) and docs/work-orders/v276/SPEC.md. MediaPipe's 21 points
     rebuilt as WebXR's 25-joint skeleton, the One Euro filter, pinch, depth from the hand's span, the palm facing the
     eye, a capsule on every bone, the two-hand handle bar, and the pointer's press, drag and release. Each function is a
     work order, added below as it is built; none uses another file's names. */

function bimHdFrom21(lm) {
  // Returns: the 25 joints (new arrays): the wrist; the thumb's four from MediaPipe 1 to 4;
  // for each finger, its metacarpal at wrist + (knuckle - wrist) * f with f 0.37 (index), 0.32 (middle),
  // 0.33 (ring), 0.5 (pinky), the knuckle being MediaPipe 5, 9, 13, 17; then the finger's four MediaPipe
  // points in order. Null unless lm has 21 points.
  if (!lm || lm.length !== 21) return null;
  var wrist = lm[0].slice();
  var result = [wrist.slice()];
  // Thumb: MediaPipe 1 to 4
  for (var i = 1; i <= 4; i++) result.push(lm[i].slice());
  // Index finger: knuckle MediaPipe 5, fraction 0.37
  var mc5 = [
    wrist[0] + (lm[5][0] - wrist[0]) * 0.37,
    wrist[1] + (lm[5][1] - wrist[1]) * 0.37,
    wrist[2] + (lm[5][2] - wrist[2]) * 0.37
  ];
  result.push(mc5.slice(), lm[5].slice(), lm[6].slice(), lm[7].slice(), lm[8].slice());
  // Middle finger: knuckle MediaPipe 9, fraction 0.32
  var mc9 = [
    wrist[0] + (lm[9][0] - wrist[0]) * 0.32,
    wrist[1] + (lm[9][1] - wrist[1]) * 0.32,
    wrist[2] + (lm[9][2] - wrist[2]) * 0.32
  ];
  result.push(mc9.slice(), lm[9].slice(), lm[10].slice(), lm[11].slice(), lm[12].slice());
  // Ring finger: knuckle MediaPipe 13, fraction 0.33
  var mc13 = [
    wrist[0] + (lm[13][0] - wrist[0]) * 0.33,
    wrist[1] + (lm[13][1] - wrist[1]) * 0.33,
    wrist[2] + (lm[13][2] - wrist[2]) * 0.33
  ];
  result.push(mc13.slice(), lm[13].slice(), lm[14].slice(), lm[15].slice(), lm[16].slice());
  // Pinky finger: knuckle MediaPipe 17, fraction 0.5
  var mc17 = [
    wrist[0] + (lm[17][0] - wrist[0]) * 0.5,
    wrist[1] + (lm[17][1] - wrist[1]) * 0.5,
    wrist[2] + (lm[17][2] - wrist[2]) * 0.5
  ];
  result.push(mc17.slice(), lm[17].slice(), lm[18].slice(), lm[19].slice(), lm[20].slice());
  return result;
}

function bimHdEuro(state, x, t, opts) {
  /* the One Euro filter (Casiez, Roussel and Vogel, CHI 2012) on one number; audit 2026-12-10: the first pass did not
     follow the spec's formula (no derivative, a made-up blend), so it is rewritten to SPEC 4 WO-02 */
  var o = opts || {};
  var minCutoff = typeof o.minCutoff === 'number' ? o.minCutoff : 1;
  var beta = typeof o.beta === 'number' ? o.beta : 0;
  var dCutoff = typeof o.dCutoff === 'number' ? o.dCutoff : 1;
  function alpha(fc, dt) { return 1 / (1 + (1 / (2 * Math.PI * fc)) / dt); }
  if (!state) return {state: {x: x, dx: 0, t: t}, value: x};
  var dt = t - state.t;
  if (!(dt > 0)) return {state: {x: state.x, dx: state.dx, t: state.t}, value: state.x};
  var dx = (x - state.x) / dt;
  var edx = state.dx + alpha(dCutoff, dt) * (dx - state.dx);
  var fc = minCutoff + beta * Math.abs(edx);
  var value = state.x + alpha(fc, dt) * (x - state.x);
  return {state: {x: value, dx: edx, t: t}, value: value};
}

function bimHdPinch(prev, d, enter, exit) {
  if (typeof enter !== 'number') enter = 0.015;
  if (typeof exit !== 'number') exit = 0.025;
  /* audit 2026-12-10: isFinite(null) is true, so a lost hand pinched; only a finite number counts */
  if (typeof d !== 'number' || !isFinite(d)) return false;
  return prev ? d < exit : d < enter;
}

function bimHdDepth(spanM, spanPx, fPx) {
  /* audit 2026-12-10: a missing value gave NaN; null unless all three are numbers above 0 */
  if (!(spanM > 0 && spanPx > 0 && fPx > 0)) return null;
  return spanM * fPx / spanPx;
}

function bimHdPalmFacing(j, hand, eye, cosMin) {
  // default cosMin 0.5
  if (typeof cosMin !== 'number') cosMin = 0.5;
  if (!j || j.length < 22 || !eye) return false;
  // the normal n = (j[6] - j[0]) x (j[21] - j[0])
  var wrist = j[0];
  var indexKnuckle = j[6];
  var pinkyKnuckle = j[21];
  var n = [
    (indexKnuckle[1] - wrist[1]) * (pinkyKnuckle[2] - wrist[2]) - (indexKnuckle[2] - wrist[2]) * (pinkyKnuckle[1] - wrist[1]),
    (indexKnuckle[2] - wrist[2]) * (pinkyKnuckle[0] - wrist[0]) - (indexKnuckle[0] - wrist[0]) * (pinkyKnuckle[2] - wrist[2]),
    (indexKnuckle[0] - wrist[0]) * (pinkyKnuckle[1] - wrist[1]) - (indexKnuckle[1] - wrist[1]) * (pinkyKnuckle[0] - wrist[0])
  ];
  // reverse for left hand
  if (hand === 'left') n = [-n[0], -n[1], -n[2]];
  // palm centre = mean of j[0], j[6], j[21]
  var palmCenter = [
    (wrist[0] + indexKnuckle[0] + pinkyKnuckle[0]) / 3,
    (wrist[1] + indexKnuckle[1] + pinkyKnuckle[1]) / 3,
    (wrist[2] + indexKnuckle[2] + pinkyKnuckle[2]) / 3
  ];
  // direction from palm centre to eye
  var dir = [eye[0] - palmCenter[0], eye[1] - palmCenter[1], eye[2] - palmCenter[2]];
  // dot product / (length of n * length of dir)
  var lenN = Math.sqrt(n[0]*n[0] + n[1]*n[1] + n[2]*n[2]);
  var lenD = Math.sqrt(dir[0]*dir[0] + dir[1]*dir[1] + dir[2]*dir[2]);
  // false when either length is under 1e-12
  if (lenN < 1e-12 || lenD < 1e-12) return false;
  var cos = (n[0]*dir[0] + n[1]*dir[1] + n[2]*dir[2]) / (lenN * lenD);
  // true when cosine above cosMin
  return cos > cosMin;
}

function bimHdCapsules(j, radii) {
  if (!j || j.length !== 25) return [];
  /* audit 2026-12-10: the metacarpals are joints 1, 5, 10, 15 and 20 (WebXR's order), not 1, 5, 9, 13 and 17 */
  var result = [], i, parent, r;
  for (i = 1; i <= 24; i++) {
    parent = (i === 1 || i === 5 || i === 10 || i === 15 || i === 20) ? 0 : i - 1;
    r = (radii && typeof radii[i] === 'number' && radii[i] > 0) ? radii[i] : 0.008;
    result.push({from: parent, to: i, a: j[parent].slice(), b: j[i].slice(), r: r});
  }
  return result;
}

function bimInTwoHand(a0, b0, a1, b1) {
  // Null when hands started under 2 cm apart or are now on top of each other
  var startDist = Math.sqrt(Math.pow(b0[0] - a0[0], 2) + Math.pow(b0[1] - a0[1], 2) + Math.pow(b0[2] - a0[2], 2));
  var endDist = Math.sqrt(Math.pow(b1[0] - a1[0], 2) + Math.pow(b1[1] - a1[1], 2) + Math.pow(b1[2] - a1[2], 2));
  if (startDist < 0.02 || endDist < 0.02) return null;

  // s = |b1 - a1| / |b0 - a0|
  var startMag = Math.sqrt(Math.pow(b0[0] - a0[0], 2) + Math.pow(b0[1] - a0[1], 2) + Math.pow(b0[2] - a0[2], 2));
  var endMag = Math.sqrt(Math.pow(b1[0] - a1[0], 2) + Math.pow(b1[1] - a1[1], 2) + Math.pow(b1[2] - a1[2], 2));
  var s = endMag / startMag;

  // rot = atan2(dz, dx) of vector from a to b, brought into (-pi, pi]
  var dx1 = b0[0] - a0[0];
  var dz1 = b0[2] - a0[2];
  var rot1 = Math.atan2(dz1, dx1);
  var dx2 = b1[0] - a1[0];
  var dz2 = b1[2] - a1[2];
  var rot2 = Math.atan2(dz2, dx2);
  var rot = rot2 - rot1;
  // Bring into (-pi, pi]
  if (rot > Math.PI) rot -= 2 * Math.PI;
  if (rot <= -Math.PI) rot += 2 * Math.PI;

  // t = move of the midpoint
  var mid0 = [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2, (a0[2] + b0[2]) / 2];
  var mid1 = [(a1[0] + b1[0]) / 2, (a1[1] + b1[1]) / 2, (a1[2] + b1[2]) / 2];
  var t = [mid1[0] - mid0[0], mid1[1] - mid0[1], mid1[2] - mid0[2]];

  return {s: s, rot: rot, t: t};
}

function bimInPointerNext(state, ev, threshold) {
  /* audit 2026-12-10: always a new state (the first pass returned the one given), the distance in 3D whenever both
     points have a third value, an event without a point changes nothing */
  if (typeof threshold !== 'number') threshold = 0.01;
  var s = state || {phase: 'idle', start: null};
  var keep = {state: {phase: s.phase, start: s.start ? s.start.slice() : null}, emit: []};
  if (!ev || !ev.type) return keep;
  function dist(p, q) {
    var dx = p[0] - q[0], dy = p[1] - q[1], dz = (p.length > 2 && q.length > 2) ? p[2] - q[2] : 0;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
  if (s.phase === 'idle') {
    if (ev.type === 'down' && ev.p) return {state: {phase: 'down', start: ev.p.slice()}, emit: ['press']};
    return keep;
  }
  if (ev.type === 'cancel') return {state: {phase: 'idle', start: null}, emit: ['cancel']};
  if (s.phase === 'down') {
    if (ev.type === 'move' && ev.p && s.start && dist(ev.p, s.start) > threshold) return {state: {phase: 'drag', start: s.start.slice()}, emit: ['dragstart', 'drag']};
    if (ev.type === 'up') return {state: {phase: 'idle', start: null}, emit: ['release', 'click']};
    return keep;
  }
  if (s.phase === 'drag') {
    if (ev.type === 'move') return {state: keep.state, emit: ['drag']};
    if (ev.type === 'up') return {state: {phase: 'idle', start: null}, emit: ['release', 'dragend']};
  }
  return keep;
}
export { bimHdCapsules, bimHdEuro, bimHdFrom21, bimHdPalmFacing, bimHdPinch, bimInPointerNext, bimInTwoHand };
