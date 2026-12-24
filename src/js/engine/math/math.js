

  /* ================= __acad3dV277a: The math core, layer 1: vectors, rotations and tensors, the pure part =================
     docs/research/research-tensors-rotations.md and docs/work-orders/v277a/SPEC.md. vec3; 3x3 matrices row-major; unit
     quaternions [x, y, z, w] with Hamilton's algebra; the exponential map; angles about the displayed axes; a column-major 4x4
     placement; symmetric tensors in Mandel's six components; principal values by cyclic Jacobi; isotropic and orthotropic
     elasticity. Units: base SI. Each function is a work order, added below as it is built; none uses another file's names. */



function bimV3Add(a, b) { return [a[0]+b[0], a[1]+b[1], a[2]+b[2]]; }
function bimV3Sub(a, b) { return [a[0]-b[0], a[1]-b[1], a[2]-b[2]]; }
function bimV3Scale(a, s) { return [a[0]*s, a[1]*s, a[2]*s]; }
function bimV3Dot(a, b) { return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]; }
function bimV3Cross(a, b) { return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
function bimV3Len(a) { return Math.sqrt(bimV3Dot(a, a)); }
function bimV3Norm(a) { var l=bimV3Len(a); return l===0? [0,0,0]: bimV3Scale(a, 1/l); }

function bimM3Ident() { return [1,0,0, 0,1,0, 0,0,1]; }

function bimM3Mul(a, b) {
  var out = [], i, j, k, sum;
  for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) {
    sum = 0;
    for (k = 0; k < 3; k++) sum += a[3*i+k] * b[3*k+j];
    out.push(sum);
  }
  return out;
}

function bimM3T(a) { return [a[0],a[3],a[6], a[1],a[4],a[7], a[2],a[5],a[8]]; }

function bimM3MulV(m, v) {
  return [m[0]*v[0] + m[1]*v[1] + m[2]*v[2],
          m[3]*v[0] + m[4]*v[1] + m[5]*v[2],
          m[6]*v[0] + m[7]*v[1] + m[8]*v[2]];
}

function bimM3Det(m) {
  return m[0]*(m[4]*m[8] - m[5]*m[7]) - m[1]*(m[3]*m[8] - m[5]*m[6]) + m[2]*(m[3]*m[7] - m[4]*m[6]);
}

function bimQMul(a, b) {
  var ax = a[0], ay = a[1], az = a[2], aw = a[3];
  var bx = b[0], by = b[1], bz = b[2], bw = b[3];
  return [aw*bx + ax*bw + ay*bz - az*by, aw*by - ax*bz + ay*bw + az*bx,
          aw*bz + ax*by - ay*bx + az*bw, aw*bw - ax*bx - ay*by - az*bz];
}

function bimQConj(q) {
  return [-q[0], -q[1], -q[2], q[3]];
}

function bimQNormalize(q) {
  var l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);
  if (l === 0) return [0, 0, 0, 1];
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
}

function bimQCanon(q) {
  if (q[3] < 0) return [-q[0], -q[1], -q[2], -q[3]];
  return [q[0], q[1], q[2], q[3]];
}

function bimQFromAxisAngle(axis, angle) {
  var len = Math.sqrt(axis[0]*axis[0] + axis[1]*axis[1] + axis[2]*axis[2]);
  if (!len) return [0, 0, 0, 1];
  var s = Math.sin(angle / 2) / len;
  return [axis[0]*s, axis[1]*s, axis[2]*s, Math.cos(angle / 2)];
}

function bimQRotate(q, v) {
  var x = q[0], y = q[1], z = q[2], w = q[3];
  var tx = 2*(y*v[2] - z*v[1]), ty = 2*(z*v[0] - x*v[2]), tz = 2*(x*v[1] - y*v[0]);
  return [v[0] + w*tx + y*tz - z*ty, v[1] + w*ty + z*tx - x*tz, v[2] + w*tz + x*ty - y*tx];
}

function bimQToM3(q) {
  var x = q[0], y = q[1], z = q[2], w = q[3];
  return [1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w),
          2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w),
          2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)];
}

function bimM3ToQ(m) {
  // Pick the largest quaternion component before normalising, including at half turns.
  var t = m[0] + m[4] + m[8], q;
  if (t >= m[0] && t >= m[4] && t >= m[8]) {
    q = [m[7]-m[5], m[2]-m[6], m[3]-m[1], 1+t];
  } else if (m[0] >= m[4] && m[0] >= m[8]) {
    q = [1+m[0]-m[4]-m[8], m[1]+m[3], m[2]+m[6], m[7]-m[5]];
  } else if (m[4] >= m[8]) {
    q = [m[1]+m[3], 1-m[0]+m[4]-m[8], m[5]+m[7], m[2]-m[6]];
  } else {
    q = [m[2]+m[6], m[5]+m[7], 1-m[0]-m[4]+m[8], m[3]-m[1]];
  }
  return bimQCanon(bimQNormalize(q));
}

function bimQExp(phi) {
  var t2 = phi[0]*phi[0] + phi[1]*phi[1] + phi[2]*phi[2], t = Math.sqrt(t2);
  var s = t < 1e-8 ? 0.5 - t2/48 : Math.sin(t/2) / t;
  return [phi[0]*s, phi[1]*s, phi[2]*s, t < 1e-8 ? 1 - t2/8 : Math.cos(t/2)];
}

function bimQLog(q) {
  var a = bimQCanon(bimQNormalize(q)), n = Math.sqrt(a[0]*a[0] + a[1]*a[1] + a[2]*a[2]);
  var k = n < 1e-12 ? 2 : 2 * Math.atan2(n, a[3]) / n;
  return [a[0]*k, a[1]*k, a[2]*k];
}

function bimQSlerp(a, b, t) {
  var dot = a[0]*b[0] + a[1]*b[1] + a[2]*b[2] + a[3]*b[3], sign = dot < 0 ? -1 : 1;
  var u = 1 - t, v = t, angle, sin, i, out = [];
  dot *= sign;
  if (dot < 0.9995) {
    angle = Math.acos(dot); sin = Math.sin(angle);
    u = Math.sin(u * angle) / sin; v = Math.sin(v * angle) / sin;
  }
  for (i = 0; i < 4; i++) out[i] = u*a[i] + sign*v*b[i];
  return dot >= 0.9995 ? bimQNormalize(out) : out;
}

function bimQIntegrate(q, w, dt) {
  var delta = bimQExp([w[0]*dt, w[1]*dt, w[2]*dt]);
  return bimQNormalize(bimQMul(delta, q));
}

function bimEulerToQ(yaw, pitch, roll) {
  var y = bimQFromAxisAngle([0,1,0], yaw), p = bimQFromAxisAngle([0,0,-1], pitch);
  return bimQMul(bimQMul(y, p), bimQFromAxisAngle([1,0,0], roll));
}

function bimQToEuler(q) {
  var C = [1,0,0, 0,0,1, 0,-1,0], d = bimM3Mul(bimM3T(C), bimM3Mul(bimQToM3(q), C));
  var pitch = Math.asin(Math.max(-1, Math.min(1, -d[6])));
  if (Math.abs(d[6]) > 1 - 1e-12) return {yaw: Math.atan2(-d[1], d[4]), pitch: pitch, roll: 0};
  return {yaw: Math.atan2(d[3], d[0]), pitch: pitch, roll: Math.atan2(d[7], d[8])};
}

function bimTrsToM4(t, q, s) {
  var r = bimQToM3(q);
  return [r[0]*s[0], r[3]*s[0], r[6]*s[0], 0,
          r[1]*s[1], r[4]*s[1], r[7]*s[1], 0,
          r[2]*s[2], r[5]*s[2], r[8]*s[2], 0,
          t[0], t[1], t[2], 1];
}

function bimM4MulPoint(M, p) {
  function row(i) { return M[i]*p[0] + M[i+4]*p[1] + M[i+8]*p[2] + M[i+12]; }
  var w = row(3) || 1;
  return [row(0)/w, row(1)/w, row(2)/w];
}

function bimSymToMandel(m) {
  var s = Math.SQRT2;
  return [m[0], m[4], m[8], s*m[5], s*m[2], s*m[1]];
}

function bimMandelToSym(v) {
  var yz = v[3]/Math.SQRT2, xz = v[4]/Math.SQRT2, xy = v[5]/Math.SQRT2;
  return [v[0], xy, xz, xy, v[1], yz, xz, yz, v[2]];
}

function bimMandelToVoigt(v, kind) {
  var s = kind === 'stress' ? Math.SQRT1_2 : Math.SQRT2;
  return [v[0], v[1], v[2], v[3]*s, v[4]*s, v[5]*s];
}

function bimMandelFromVoigt(v, kind) {
  var s = kind === 'stress' ? Math.SQRT2 : Math.SQRT1_2;
  return [v[0], v[1], v[2], v[3]*s, v[4]*s, v[5]*s];
}

function bimSymRotate(R, m) {
  return bimM3Mul(bimM3Mul(R, m), bimM3T(R));
}

function bimMandelRotM(R) {
  var Q = [[],[],[],[],[],[]], i, k, e, col;
  for (k = 0; k < 6; k++) {
    e = [0,0,0,0,0,0]; e[k] = 1;
    col = bimSymToMandel(bimSymRotate(R, bimMandelToSym(e)));
    for (i = 0; i < 6; i++) Q[i][k] = col[i];
  }
  return Q;
}

function bimMandelRotate4(Q, C) {
  var tmp = [[],[],[],[],[],[]], out = [[],[],[],[],[],[]], i, j, k, sum;
  for (i = 0; i < 6; i++) for (j = 0; j < 6; j++) {
    for (k = 0, sum = 0; k < 6; k++) sum += Q[i][k] * C[k][j];
    tmp[i][j] = sum;
  }
  for (i = 0; i < 6; i++) for (j = 0; j < 6; j++) {
    for (k = 0, sum = 0; k < 6; k++) sum += tmp[i][k] * Q[j][k];
    out[i][j] = sum;
  }
  return out;
}

function bimSymInvariants(m) {
  var trace = m[0] + m[4] + m[8], norm = 0, dev = 0, i, x;
  for (i = 0; i < 9; i++) {
    norm += m[i]*m[i];
    x = m[i] - (i % 4 === 0 ? trace / 3 : 0);
    dev += x*x;
  }
  return {I1: trace, I2: (trace*trace - norm)/2, I3: bimM3Det(m), J2: dev/2, vonMises: Math.sqrt(1.5*dev)};
}

function bimSymEig3(m) {
  var invalid = {error: 'not a 3x3 matrix'}, pairs = [[0,1],[1,2],[0,2]], i, scale = 0;
  if (!m || m.length !== 9) return invalid;
  for (i = 0; i < 9; i++) {
    if (typeof m[i] !== 'number' || !isFinite(m[i])) return invalid;
    scale = Math.max(scale, Math.abs(m[i]));
  }
  var a = [], v = [1,0,0, 0,1,0, 0,0,1], sweep, off, x, y, p, q;
  for (i = 0; i < 3; i++) {
    p = pairs[i][0]; q = pairs[i][1]; x = m[3*p+q]; y = m[3*q+p];
    if (Math.abs(x-y) > 1e-9*Math.abs(x) + 1e-9*Math.abs(y)) return {error: 'not symmetric'};
  }
  // Scale before squaring to keep the stopping criterion independent of units.
  for (i = 0; i < 9; i++) a[i] = m[i] / (scale || 1);
  function rotate(pair) {
    var p = pair[0], q = pair[1], apq = a[3*p+q], r, u, w;
    if (!apq) return;
    var h = (a[4*q] - a[4*p]) / (2*apq);
    var t = (h >= 0 ? 1 : -1) / (Math.abs(h) + Math.sqrt(1+h*h));
    var c = 1 / Math.sqrt(1+t*t), s = t*c;
    a[4*p] -= t*apq; a[4*q] += t*apq; a[3*p+q] = a[3*q+p] = 0;
    for (r = 0; r < 3; r++) {
      if (r !== p && r !== q) {
        u = a[3*r+p]; w = a[3*r+q];
        a[3*r+p] = a[3*p+r] = c*u - s*w;
        a[3*r+q] = a[3*q+r] = s*u + c*w;
      }
      u = v[3*r+p]; w = v[3*r+q];
      v[3*r+p] = c*u - s*w; v[3*r+q] = s*u + c*w;
    }
  }
  for (sweep = 0; sweep < 50; sweep++) {
    off = a[1]*a[1] + a[2]*a[2] + a[5]*a[5];
    if (off <= 1e-30 * (a[0]*a[0] + a[4]*a[4] + a[8]*a[8])) break;
    pairs.forEach(rotate);
  }
  var order = [0,1,2].sort(function (i, j) { return a[4*i] - a[4*j]; });
  return {values: order.map(function (k) { return a[4*k]*scale; }),
          vectors: order.map(function (k) { return [v[k], v[k+3], v[k+6]]; })};
}

function bimIsoStiffness(E, nu) {
  if (!(E > 0 && isFinite(E) && nu > -1 && nu < 0.5)) {
    return {error: 'E must be positive and nu between -1 and 0.5'};
  }
  var twiceMu = E / (1 + nu), lambda = twiceMu * nu / (1 - 2*nu), C = [], i, j;
  for (i = 0; i < 6; i++) {
    C[i] = [];
    for (j = 0; j < 6; j++) C[i][j] = (i < 3 && j < 3 ? lambda : 0) + (i === j ? twiceMu : 0);
  }
  return C;
}

function bimOrthoCompliance(c) {
  var keys = ['E1','E2','E3','G23','G13','G12'], i, S = [];
  for (i = 0; i < 6; i++) {
    if (!c || !(c[keys[i]] > 0) || !isFinite(c[keys[i]])) return {error: keys[i] + ' must be positive'};
    S[i] = [0,0,0,0,0,0];
    S[i][i] = (i < 3 ? 1 : 0.5) / c[keys[i]];
  }
  S[0][1] = S[1][0] = -c.nu12 / c.E1;
  S[0][2] = S[2][0] = -c.nu13 / c.E1;
  S[1][2] = S[2][1] = -c.nu23 / c.E2;
  var eig = bimSymEig3(S[0].slice(0,3).concat(S[1].slice(0,3), S[2].slice(0,3)));
  if (eig.error || !(eig.values[0] > 0)) return {error: 'not positive definite'};
  return S;
}

function bimWoodOrtho(EL, r) {
  if (!(EL > 0) || !isFinite(EL)) return {error: 'EL must be positive'};
  if (!r) return {error: 'no ratios'};
  if (!(r.GRT_EL > 0)) return {error: 'missing G_RT'};
  return bimOrthoCompliance({E1: EL, E2: EL*r.ER_EL, E3: EL*r.ET_EL,
    G23: EL*r.GRT_EL, G13: EL*r.GLT_EL, G12: EL*r.GLR_EL,
    nu12: r.muLR, nu13: r.muLT, nu23: r.muRT});
}

function bimInv6(A) {
  var invalid = {error: 'not 6x6'}, rows = [], i, j, k, pivot, tmp, factor;
  if (!Array.isArray(A) || A.length !== 6) return invalid;
  for (i = 0; i < 6; i++) {
    if (!Array.isArray(A[i]) || A[i].length !== 6) return invalid;
    rows[i] = A[i].slice();
    for (j = 0; j < 6; j++) {
      if (typeof A[i][j] !== 'number' || !isFinite(A[i][j])) return invalid;
      rows[i].push(i === j ? 1 : 0);
    }
  }
  for (k = 0; k < 6; k++) {
    pivot = k;
    for (i = k + 1; i < 6; i++) {
      if (Math.abs(rows[i][k]) > Math.abs(rows[pivot][k])) pivot = i;
    }
    tmp = rows[k]; rows[k] = rows[pivot]; rows[pivot] = tmp;
    factor = rows[k][k];
    if (!(Math.abs(factor) > 1e-300)) return {error: 'singular'};
    for (j = k; j < 12; j++) rows[k][j] /= factor;
    for (i = 0; i < 6; i++) if (i !== k) {
      factor = rows[i][k];
      for (j = k; j < 12; j++) rows[i][j] -= factor * rows[k][j];
    }
  }
  return rows.map(function (row) { return row.slice(6); });
}
