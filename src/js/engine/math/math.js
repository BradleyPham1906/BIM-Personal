

  /* ================= __acad3dV277a: The math core, layer 1: vectors, rotations and tensors, the pure part =================
     docs/research/research-tensors-rotations.md and docs/work-orders/v277a/SPEC.md. vec3; 3x3 matrices row-major; unit
     quaternions [x, y, z, w] with Hamilton's algebra; the exponential map; angles about the displayed axes; a column-major 4x4
     placement; symmetric tensors in Mandel's six components; principal values by cyclic Jacobi; isotropic and orthotropic
     elasticity. Units: base SI. Each function is a work order, added below as it is built; none uses another file's names. */
/* WO-01 vec3 */
function bimV3Add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function bimV3Sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function bimV3Scale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function bimV3Dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function bimV3Cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function bimV3Len(a) { return Math.sqrt(bimV3Dot(a, a)); }
function bimV3Norm(a) { var l = bimV3Len(a); return l === 0 ? [0, 0, 0] : bimV3Scale(a, 1 / l); }
/* WO-02 mat3, row-major */
function bimM3Ident() { return [1, 0, 0, 0, 1, 0, 0, 0, 1]; }
function bimM3Mul(a, b) {
  var r = [], i, j;
  for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) r.push(a[3 * i] * b[j] + a[3 * i + 1] * b[3 + j] + a[3 * i + 2] * b[6 + j]);
  return r;
}
function bimM3T(a) { return [a[0], a[3], a[6], a[1], a[4], a[7], a[2], a[5], a[8]]; }
function bimM3MulV(m, v) { return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]; }
function bimM3Det(m) { return m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]); }
/* WO-03 quaternions [x, y, z, w], Hamilton (i j = k) */
function bimQMul(a, b) {
  return [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
}
function bimQConj(q) { return [-q[0], -q[1], -q[2], q[3]]; }
function bimQNormalize(q) {
  var l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);
  return l === 0 ? [0, 0, 0, 1] : [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
}
function bimQCanon(q) { return q[3] < 0 ? [-q[0], -q[1], -q[2], -q[3]] : [q[0], q[1], q[2], q[3]]; }
/* WO-04 rotate a vector (v' = q v q*); from an axis of any length and an angle */
function bimQRotate(q, v) {
  var x = q[0], y = q[1], z = q[2], w = q[3];
  var tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + (y * tz - z * ty), v[1] + w * ty + (z * tx - x * tz), v[2] + w * tz + (x * ty - y * tx)];
}
function bimQFromAxisAngle(axis, angle) {
  var l = bimV3Len(axis), s;
  if (l === 0) return [0, 0, 0, 1];
  s = Math.sin(angle / 2) / l;
  return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(angle / 2)];
}
/* WO-05 to and from the rotation matrix (Shepperd's pivot) */
function bimQToM3(q) {
  var x = q[0], y = q[1], z = q[2], w = q[3];
  return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w),
    2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w),
    2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
}
function bimM3ToQ(m) {
  var t = m[0] + m[4] + m[8], r, s, q;
  if (t >= m[0] && t >= m[4] && t >= m[8]) { r = Math.sqrt(1 + t); s = 0.5 / r; q = [(m[7] - m[5]) * s, (m[2] - m[6]) * s, (m[3] - m[1]) * s, 0.5 * r]; }
  else if (m[0] >= m[4] && m[0] >= m[8]) { r = Math.sqrt(1 + m[0] - m[4] - m[8]); s = 0.5 / r; q = [0.5 * r, (m[1] + m[3]) * s, (m[2] + m[6]) * s, (m[7] - m[5]) * s]; }
  else if (m[4] >= m[8]) { r = Math.sqrt(1 - m[0] + m[4] - m[8]); s = 0.5 / r; q = [(m[1] + m[3]) * s, 0.5 * r, (m[5] + m[7]) * s, (m[2] - m[6]) * s]; }
  else { r = Math.sqrt(1 - m[0] - m[4] + m[8]); s = 0.5 / r; q = [(m[2] + m[6]) * s, (m[5] + m[7]) * s, 0.5 * r, (m[3] - m[1]) * s]; }
  return bimQCanon(bimQNormalize(q));
}
/* WO-06 the exponential map of a rotation vector (rad), and its inverse */
function bimQExp(phi) {
  var t = bimV3Len(phi), s, c;
  if (t < 1e-8) { s = 0.5 - t * t / 48; c = 1 - t * t / 8; } else { s = Math.sin(t / 2) / t; c = Math.cos(t / 2); }
  return [phi[0] * s, phi[1] * s, phi[2] * s, c];
}
function bimQLog(q) {
  var c = bimQCanon(bimQNormalize(q)), n = Math.sqrt(c[0] * c[0] + c[1] * c[1] + c[2] * c[2]), k;
  if (n < 1e-12) return [2 * c[0], 2 * c[1], 2 * c[2]];
  k = 2 * Math.atan2(n, c[3]) / n;
  return [c[0] * k, c[1] * k, c[2] * k];
}
/* WO-07 Shoemake's slerp, the shorter arc; the renormalised blend when the ends nearly agree */
function bimQSlerp(a, b, t) {
  var d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], c = b, o, so, s0, s1;
  if (d < 0) { d = -d; c = [-b[0], -b[1], -b[2], -b[3]]; }
  if (d >= 0.9995) return bimQNormalize([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t, a[3] + (c[3] - a[3]) * t]);
  o = Math.acos(d); so = Math.sin(o); s0 = Math.sin((1 - t) * o) / so; s1 = Math.sin(t * o) / so;
  return [s0 * a[0] + s1 * c[0], s0 * a[1] + s1 * c[1], s0 * a[2] + s1 * c[2], s0 * a[3] + s1 * c[3]];
}
/* WO-08 one step with the world-frame angular velocity w (rad/s) */
function bimQIntegrate(q, w, dt) { return bimQNormalize(bimQMul(bimQExp([w[0] * dt, w[1] * dt, w[2] * dt]), q)); }
/* WO-09 yaw, pitch, roll about the displayed axes (X east, Y north, Z up); the app's frame is X east, Y up, Z south */
function bimEulerToQ(yaw, pitch, roll) {
  return bimQMul(bimQMul(bimQFromAxisAngle([0, 1, 0], yaw), bimQFromAxisAngle([0, 0, -1], pitch)), bimQFromAxisAngle([1, 0, 0], roll));
}
function bimQToEuler(q) {
  var C = [1, 0, 0, 0, 0, 1, 0, -1, 0], D = bimM3Mul(bimM3Mul(bimM3T(C), bimQToM3(q)), C), s = -D[6];
  if (s > 1) s = 1; if (s < -1) s = -1;
  if (Math.abs(D[6]) > 1 - 1e-12) return { yaw: Math.atan2(-D[1], D[4]), pitch: Math.asin(s), roll: 0 };
  return { yaw: Math.atan2(D[3], D[0]), pitch: Math.asin(s), roll: Math.atan2(D[7], D[8]) };
}
/* WO-10 a placement as a column-major 4x4 (glTF's TRS) and a point through it */
function bimTrsToM4(t, q, s) {
  var R = bimQToM3(q), M = [], j;
  for (j = 0; j < 3; j++) M.push(R[j] * s[j], R[3 + j] * s[j], R[6 + j] * s[j], 0);
  M.push(t[0], t[1], t[2], 1);
  return M;
}
function bimM4MulPoint(M, p) {
  var x = M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], y = M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13];
  var z = M[2] * p[0] + M[6] * p[1] + M[10] * p[2] + M[14], w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15];
  return w !== 0 && w !== 1 ? [x / w, y / w, z / w] : [x, y, z];
}
/* WO-11 Mandel [11, 22, 33, sqrt2 23, sqrt2 13, sqrt2 12] and Voigt forms */
function bimSymToMandel(m) { var r = Math.SQRT2; return [m[0], m[4], m[8], r * m[5], r * m[2], r * m[1]]; }
function bimMandelToSym(v) { var r = Math.SQRT2, a = v[3] / r, b = v[4] / r, c = v[5] / r; return [v[0], c, b, c, v[1], a, b, a, v[2]]; }
function bimMandelToVoigt(v, kind) { var f = kind === 'strain' ? Math.SQRT2 : 1 / Math.SQRT2; return [v[0], v[1], v[2], v[3] * f, v[4] * f, v[5] * f]; }
function bimMandelFromVoigt(v, kind) { var f = kind === 'strain' ? 1 / Math.SQRT2 : Math.SQRT2; return [v[0], v[1], v[2], v[3] * f, v[4] * f, v[5] * f]; }
/* WO-12 R m R^T, and the 6x6 Mandel rotation (rows) */
function bimSymRotate(R, m) { return bimM3Mul(bimM3Mul(R, m), bimM3T(R)); }
function bimMandelRotM(R) {
  var Q = [], i, k, e, c;
  for (i = 0; i < 6; i++) Q.push([0, 0, 0, 0, 0, 0]);
  for (k = 0; k < 6; k++) {
    e = [0, 0, 0, 0, 0, 0]; e[k] = 1;
    c = bimSymToMandel(bimSymRotate(R, bimMandelToSym(e)));
    for (i = 0; i < 6; i++) Q[i][k] = c[i];
  }
  return Q;
}
/* WO-13 Q C Q^T */
function bimMandelRotate4(Q, C) {
  var T = [], R = [], i, j, k, s;
  for (i = 0; i < 6; i++) { T.push([]); for (j = 0; j < 6; j++) { for (s = 0, k = 0; k < 6; k++) s += Q[i][k] * C[k][j]; T[i].push(s); } }
  for (i = 0; i < 6; i++) { R.push([]); for (j = 0; j < 6; j++) { for (s = 0, k = 0; k < 6; k++) s += T[i][k] * Q[j][k]; R[i].push(s); } }
  return R;
}
/* WO-14 invariants */
function bimSymInvariants(m) {
  var I1 = m[0] + m[4] + m[8], tr2 = 0, ss = 0, i, j, d;
  for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) {
    tr2 += m[3 * i + j] * m[3 * j + i];
    d = m[3 * i + j] - (i === j ? I1 / 3 : 0); ss += d * d;
  }
  return { I1: I1, I2: (I1 * I1 - tr2) / 2, I3: bimM3Det(m), J2: ss / 2, vonMises: Math.sqrt(1.5 * ss) };
}
/* WO-15 eigenvalues and unit eigenvectors of a symmetric 3x3 by cyclic Jacobi */
function bimSymEig3(m) {
  var a, v = [1, 0, 0, 0, 1, 0, 0, 0, 1], P = [[0, 1], [1, 2], [0, 2]], sw, k, p, q, r, apq, app, aqq, th, t, c, s, tau, x, y, off, dg, out = [], i;
  if (!m || m.length !== 9) return { error: 'not a 3x3 matrix' };
  for (i = 0; i < 9; i++) if (typeof m[i] !== 'number' || !isFinite(m[i])) return { error: 'not a 3x3 matrix' };
  for (k = 0; k < 3; k++) { p = P[k][0]; q = P[k][1]; if (Math.abs(m[3 * p + q] - m[3 * q + p]) > 1e-9 * (Math.abs(m[3 * p + q]) + Math.abs(m[3 * q + p]))) return { error: 'not symmetric' }; }
  a = m.slice();
  for (sw = 0; sw < 50; sw++) {
    off = a[1] * a[1] + a[5] * a[5] + a[2] * a[2]; dg = a[0] * a[0] + a[4] * a[4] + a[8] * a[8];
    if (off === 0 || off <= 1e-30 * dg) break;
    for (k = 0; k < 3; k++) {
      p = P[k][0]; q = P[k][1]; apq = a[3 * p + q];
      if (apq === 0) continue;
      app = a[4 * p]; aqq = a[4 * q]; th = (aqq - app) / (2 * apq);
      t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1));
      c = 1 / Math.sqrt(t * t + 1); s = t * c; tau = s / (1 + c);
      for (r = 0; r < 3; r++) {
        if (r === p || r === q) continue;
        x = a[3 * r + p]; y = a[3 * r + q];
        a[3 * r + p] = a[3 * p + r] = x - s * (y + tau * x);
        a[3 * r + q] = a[3 * q + r] = y + s * (x - tau * y);
      }
      a[4 * p] = app - t * apq; a[4 * q] = aqq + t * apq; a[3 * p + q] = a[3 * q + p] = 0;
      for (r = 0; r < 3; r++) { x = v[3 * r + p]; y = v[3 * r + q]; v[3 * r + p] = x - s * (y + tau * x); v[3 * r + q] = y + s * (x - tau * y); }
    }
  }
  for (i = 0; i < 3; i++) out.push({ value: a[4 * i], vector: bimV3Norm([v[i], v[3 + i], v[6 + i]]) });
  out.sort(function (u, w) { return u.value - w.value; });
  return { values: out.map(function (o) { return o.value; }), vectors: out.map(function (o) { return o.vector; }) };
}
/* WO-16 isotropic stiffness, Mandel (the shear diagonal 2 mu) */
function bimIsoStiffness(E, nu) {
  var lam, mu, C = [], i, j;
  if (!(E > 0) || !(nu > -1 && nu < 0.5)) return { error: 'E must be positive and nu between -1 and 0.5' };
  lam = E * nu / ((1 + nu) * (1 - 2 * nu)); mu = E / (2 * (1 + nu));
  for (i = 0; i < 6; i++) { C.push([]); for (j = 0; j < 6; j++) C[i].push(i < 3 && j < 3 ? lam + (i === j ? 2 * mu : 0) : (i === j ? 2 * mu : 0)); }
  return C;
}
/* WO-17 orthotropic compliance, Mandel; nu_ij: strain in j over strain in i under stress in i */
function bimOrthoCompliance(c) {
  var names = ['E1', 'E2', 'E3', 'G23', 'G13', 'G12'], S = [], i, j, e;
  for (i = 0; i < names.length; i++) if (!(c && c[names[i]] > 0)) return { error: names[i] + ' must be positive' };
  for (i = 0; i < 6; i++) { S.push([]); for (j = 0; j < 6; j++) S[i].push(0); }
  S[0][0] = 1 / c.E1; S[1][1] = 1 / c.E2; S[2][2] = 1 / c.E3;
  S[0][1] = S[1][0] = -c.nu12 / c.E1; S[0][2] = S[2][0] = -c.nu13 / c.E1; S[1][2] = S[2][1] = -c.nu23 / c.E2;
  S[3][3] = 1 / (2 * c.G23); S[4][4] = 1 / (2 * c.G13); S[5][5] = 1 / (2 * c.G12);
  e = bimSymEig3([S[0][0], S[0][1], S[0][2], S[1][0], S[1][1], S[1][2], S[2][0], S[2][1], S[2][2]]);
  if (e.error || !(e.values[0] > 0)) return { error: 'not positive definite' };
  return S;
}
/* WO-18 timber from the Wood Handbook's ratios (FPL-GTR-282, 2021, Tables 5-1 and 5-2), axes 1 L, 2 R, 3 T */
function bimWoodOrtho(EL, r) {
  if (!(EL > 0)) return { error: 'EL must be positive' };
  if (!r) return { error: 'no ratios' };
  if (!(r.GRT_EL > 0)) return { error: 'missing G_RT' };
  return bimOrthoCompliance({ E1: EL, E2: EL * r.ER_EL, E3: EL * r.ET_EL, G23: EL * r.GRT_EL, G13: EL * r.GLT_EL, G12: EL * r.GLR_EL,
    nu12: r.muLR, nu13: r.muLT, nu23: r.muRT });
}
/* WO-19 the inverse of a 6x6 by Gauss-Jordan with partial pivoting */
function bimInv6(A) {
  var M = [], i, j, k, p, f, t;
  if (!A || A.length !== 6) return { error: 'not 6x6' };
  for (i = 0; i < 6; i++) {
    if (!A[i] || A[i].length !== 6) return { error: 'not 6x6' };
    M.push(A[i].slice().concat([0, 0, 0, 0, 0, 0])); M[i][6 + i] = 1;
  }
  for (k = 0; k < 6; k++) {
    p = k;
    for (i = k + 1; i < 6; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
    if (!(Math.abs(M[p][k]) > 1e-300)) return { error: 'singular' };
    t = M[k]; M[k] = M[p]; M[p] = t;
    f = M[k][k]; for (j = 0; j < 12; j++) M[k][j] /= f;
    for (i = 0; i < 6; i++) if (i !== k && M[i][k] !== 0) { f = M[i][k]; for (j = 0; j < 12; j++) M[i][j] -= f * M[k][j]; }
  }
  return M.map(function (row) { return row.slice(6); });
}
export { bimV3Cross, bimV3Dot, bimV3Len, bimV3Norm, bimV3Sub };
