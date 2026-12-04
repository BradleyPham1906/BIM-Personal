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
  // An inner function `alpha(fc, dt)` that applies the One Euro filter.
  // Defaults when an option is null or missing; never change `state`.
  var fc = opts && opts.fc !== undefined ? opts.fc : 1;
  var dCutoff = opts && opts.dCutoff !== undefined ? opts.dCutoff : 0.5;
  var beta = opts && opts.beta !== undefined ? opts.beta : 0.3;
  var minCutoff = opts && opts.minCutoff !== undefined ? opts.minCutoff : 0;
  var d0 = state && state.d0 !== undefined ? state.d0 : x;
  
  // inner function alpha (One Euro filter)
  function alpha(fc, dt) {
    if (dt <= 0) return fc / (2 * Math.PI);
    return 1 / (1 + (fc / (2 * Math.PI)) / dt);
  }
  
  var dt = t - (state && state.t !== undefined ? state.t : t);
  if (dt <= 0) return {value: state ? state.x : x, state: {t: t, d0: state ? (state.d0 !== undefined ? state.d0 : x) : x}};
  var rc = alpha(fc, dt);
  
  // Beta adjusts the cut-off based on speed to follow fast movements more closely
  var speed = Math.abs((x - d0) / Math.max(Math.abs(dt), 1e-10));
  var ac = rc;
  if (beta > 0 && speed > 0) {
    var bf = Math.min(speed * beta, 1);
    ac = rc * (1 - bf) + (minCutoff * beta);
  }
  
  var d = d0 + ac * (x - d0);
  
  // Update state
  var ns = {};
  if (state) {
    ns.t = t;
    ns.d0 = d;
  } else {
    ns.t = t;
    ns.d0 = d;
  }
  
  return {value: d, state: ns};
}

function bimHdPinch(prev, d, enter, exit) {
  // Default thresholds: enter 0.015, exit 0.025
  if (enter === undefined) enter = 0.015;
  if (exit === undefined) exit = 0.025;
  // false when d is not a finite number
  if (!isFinite(d)) return false;
  // when prev, d < exit; else d < enter
  if (prev) return d < exit;
  return d < enter;
}

function bimHdDepth(spanM, spanPx, fPx) {
  // null unless all three are above 0
  if (spanM <= 0 || spanPx <= 0 || fPx <= 0) return null;
  return spanM * fPx / spanPx;
}

function bimHdPalmFacing(j, hand, eye, cosMin) {
  // default cosMin 0.5
  if (cosMin === undefined) cosMin = 0.5;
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
  if (j.length !== 25) return [];
  if (radii === undefined) radii = null;
  var result = [];
  for (var i = 1; i <= 24; i++) {
    var parent = i === 1 ? 0 : i === 5 ? 0 : i === 9 ? 0 : i === 13 ? 0 : i === 17 ? 0 : i - 1;
    var r = (radii && radii[i] > 0) ? radii[i] : 0.008;
    result.push({from: parent, to: i, a: j[parent], b: j[i], r: r});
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
  // default threshold 0.01
  if (threshold === undefined) threshold = 0.01;
  // From idle: down gives phase 'down' with start a copy of ev.p and ['press']
  // From down: move farther than threshold from start gives 'drag' and ['dragstart', 'drag']
  //           move nearer than threshold gives nothing
  //           up gives idle and ['release', 'click']
  // From drag: move gives ['drag']
  //           up gives idle and ['release', 'dragend']
  // Cancel from down or drag gives idle and ['cancel']
  // A down while not idle, and any other event, change nothing

  var phase = state ? state.phase : 'idle';
  var start = state ? state.start : null;

  // Use 2D distance if points are 2D (no z or z=0), otherwise 3D
  var dist = function(p1, p2) {
    var dx = p1[0] - p2[0];
    var dy = p1[1] - p2[1];
    var dz = (p1.length > 2 && p2.length > 2 && p1[2] !== 0 && p2[2] !== 0) ? p1[2] - p2[2] : 0;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  };

  if (phase === 'idle') {
    if (ev.type === 'down') {
      return {state: {phase: 'down', start: ev.p.slice ? ev.p.slice() : ev.p}, emit: ['press']};
    }
    // move or up gives nothing from idle
    return {state: state, emit: []};
  }

  if (phase === 'down') {
    if (ev.type === 'move') {
      var d = dist(ev.p, start);
      if (d > threshold) {
        return {state: {phase: 'drag', start: start}, emit: ['dragstart', 'drag']};
      }
      // under threshold: still a press, change nothing
      return {state: {phase: 'down', start: start}, emit: []};
    }
    if (ev.type === 'up') {
      return {state: {phase: 'idle'}, emit: ['release', 'click']};
    }
    if (ev.type === 'cancel') {
      return {state: {phase: 'idle'}, emit: ['cancel']};
    }
  }

  if (phase === 'drag') {
    if (ev.type === 'move') {
      var d = dist(ev.p, start);
      return {state: {phase: 'drag', start: start}, emit: ['drag']};
    }
    if (ev.type === 'up') {
      return {state: {phase: 'idle'}, emit: ['release', 'dragend']};
    }
    if (ev.type === 'cancel') {
      return {state: {phase: 'idle'}, emit: ['cancel']};
    }
  }

  // A down while not idle, and any other event, change nothing
  return {state: state, emit: []};
}
