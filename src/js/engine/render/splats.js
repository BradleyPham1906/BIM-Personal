

/* ================= __acad3dV205: LOD-G, Gaussian splats as a backdrop, the pure part =================
     docs/research/research-notion-v192-splats.md and docs/work-orders/v205/SPEC.md. A .splat file read, its bounds,
     placement from two point pairs (a similarity about the vertical, Y up), placed points, back-to-front order. Each
     function is a work order, added below as it is built; none uses another file's names.
*/

function bimSplatParse(buf) {
  if (buf.byteLength % 32 !== 0) {
    return { error: 'not a .splat file (its length is not a multiple of 32)' };
  }
  var n = buf.byteLength / 32;
  var dv = new DataView(buf);
  var pos = new Float32Array(n * 3);
  var scale = new Float32Array(n * 3);
  var rgba = new Uint8Array(n * 4);
  var rot = new Float32Array(n * 4);
  for (var i = 0; i < n; i++) {
    var o = i * 32;
    for (var k = 0; k < 3; k++) {
      pos[i * 3 + k] = dv.getFloat32(o + 4 * k, true);
    }
    for (var k = 0; k < 3; k++) {
      scale[i * 3 + k] = dv.getFloat32(o + 12 + 4 * k, true);
    }
    for (var k = 0; k < 4; k++) {
      rgba[i * 4 + k] = dv.getUint8(o + 24 + k);
    }
    for (var k = 0; k < 4; k++) {
      rot[i * 4 + k] = (dv.getUint8(o + 28 + k) - 128) / 128;
    }
  }
  return { n: n, pos: pos, scale: scale, rgba: rgba, rot: rot };
}

function bimSplatBounds(pos) {
  if (pos === null || pos === undefined || pos.length === 0) {
    return null;
  }
  var n = pos.length / 3;
  var min = new Float32Array(3);
  var max = new Float32Array(3);
  min[0] = pos[0];
  min[1] = pos[1];
  min[2] = pos[2];
  max[0] = pos[0];
  max[1] = pos[1];
  max[2] = pos[2];
  for (var i = 1; i < n; i++) {
    var p = i * 3;
    if (pos[p] < min[0]) min[0] = pos[p];
    if (pos[p + 1] < min[1]) min[1] = pos[p + 1];
    if (pos[p + 2] < min[2]) min[2] = pos[p + 2];
    if (pos[p] > max[0]) max[0] = pos[p];
    if (pos[p + 1] > max[1]) max[1] = pos[p + 1];
    if (pos[p + 2] > max[2]) max[2] = pos[p + 2];
  }
  var centre = new Float32Array(3);
  centre[0] = (min[0] + max[0]) / 2;
  centre[1] = (min[1] + max[1]) / 2;
  centre[2] = (min[2] + max[2]) / 2;
  return { min: [min[0], min[1], min[2]], max: [max[0], max[1], max[2]], centre: [centre[0], centre[1], centre[2]] };
}

function bimSplatFit2(a0, a1, b0, b1) {
  var adx = a1[0] - a0[0];
  var adz = a1[2] - a0[2];
  var bdx = b1[0] - b0[0];
  var bdz = b1[2] - b0[2];
  var alen = Math.sqrt(adx * adx + adz * adz);
  var blen = Math.sqrt(bdx * bdx + bdz * bdz);
  if (alen < 1e-9 || blen < 1e-9) {
    return null;
  }
  var s = blen / alen;
  var rot = Math.atan2(bdz, bdx) - Math.atan2(adz, adx);
  /* audit 2026-12-09: t = b0 - s R a0 (the code had R applied to a1 - a0, which held only for its test) */
  var tx = b0[0] - s * (a0[0] * Math.cos(rot) - a0[2] * Math.sin(rot));
  var ty = b0[1] - s * a0[1];
  var tz = b0[2] - s * (a0[0] * Math.sin(rot) + a0[2] * Math.cos(rot));
  return { s: s, rot: rot, t: [tx, ty, tz] };
}

/* audit 2026-12-09: rewritten to the spec, [s (cos x - sin z) + t0, s y + t1, s (sin x + cos z) + t2]; the shipped one ignored the turn */
function bimSplatApply(T, p) {
  var c = Math.cos(T.rot), sn = Math.sin(T.rot);
  return [T.s * (c * p[0] - sn * p[2]) + T.t[0], T.s * p[1] + T.t[1], T.s * (sn * p[0] + c * p[2]) + T.t[2]];
}

function bimSplatOrder(pos, eye) {
  if (pos === null || pos === undefined || pos.length === 0) {
    return [];
  }
  var n = pos.length / 3;
  var d = [];
  for (var i = 0; i < n; i++) {
    var p = i * 3;
    var ex = eye ? eye[0] - pos[p] : 0;
    var ey = eye ? eye[1] - pos[p + 1] : 0;
    var ez = eye ? eye[2] - pos[p + 2] : 0;
    d[i] = ex * ex + ey * ey + ez * ez;
  }
  var order = [];
  for (var i = 0; i < n; i++) {
    order[i] = i;
  }
  order.sort(function (i, j) {
    return (d[j] - d[i]) || (i - j);   /* audit 2026-12-09: ties by index, as the spec says, not by the sort's own order */
  });
  return order;
}

/* ---------- __acad3dV205 WO-06: what the rendered view and the placement need, still pure ---------- */
/* the most splats kept from one capture (the owner, 2026-11-14: 1,000,000 until it is measured on the owner's phone) */
var BIM_SPLAT_MAX = 1000000;

/* a capture over max, thinned to every k-th splat so it fits; the capture itself when it already fits */
function bimSplatThin(S, max) {
  if (!S || !(S.n > max)) return S;
  var k = Math.ceil(S.n / max), m = Math.ceil(S.n / k), i, j, o;
  var out = { n: m, pos: new Float32Array(m * 3), scale: new Float32Array(m * 3), rgba: new Uint8Array(m * 4), rot: new Float32Array(m * 4), thinned: k };
  for (i = 0; i < m; i++) {
    o = i * k;
    for (j = 0; j < 3; j++) { out.pos[i * 3 + j] = S.pos[o * 3 + j]; out.scale[i * 3 + j] = S.scale[o * 3 + j]; }
    for (j = 0; j < 4; j++) { out.rgba[i * 4 + j] = S.rgba[o * 4 + j]; out.rot[i * 4 + j] = S.rot[o * 4 + j]; }
  }
  return out;
}

/* each splat's spread, R diag(s^2) R^T from its scale and its rotation (w, x, y, z, normalised here), as six numbers:
   xx, xy, xz, yy, yz, zz (antimatter15's splat viewer builds the same matrix, MIT) */
function bimSplatCov(S) {
  var n = S.n, cov = new Float32Array(n * 6), i, w, x, y, z, l, sx, sy, sz, r00, r01, r02, r10, r11, r12, r20, r21, r22, m;
  for (i = 0; i < n; i++) {
    w = S.rot[i * 4]; x = S.rot[i * 4 + 1]; y = S.rot[i * 4 + 2]; z = S.rot[i * 4 + 3];
    l = Math.sqrt(w * w + x * x + y * y + z * z) || 1;
    w /= l; x /= l; y /= l; z /= l;
    r00 = 1 - 2 * (y * y + z * z); r01 = 2 * (x * y - w * z); r02 = 2 * (x * z + w * y);
    r10 = 2 * (x * y + w * z); r11 = 1 - 2 * (x * x + z * z); r12 = 2 * (y * z - w * x);
    r20 = 2 * (x * z - w * y); r21 = 2 * (y * z + w * x); r22 = 1 - 2 * (x * x + y * y);
    sx = S.scale[i * 3] * S.scale[i * 3]; sy = S.scale[i * 3 + 1] * S.scale[i * 3 + 1]; sz = S.scale[i * 3 + 2] * S.scale[i * 3 + 2];
    m = i * 6;
    cov[m] = r00 * r00 * sx + r01 * r01 * sy + r02 * r02 * sz;
    cov[m + 1] = r00 * r10 * sx + r01 * r11 * sy + r02 * r12 * sz;
    cov[m + 2] = r00 * r20 * sx + r01 * r21 * sy + r02 * r22 * sz;
    cov[m + 3] = r10 * r10 * sx + r11 * r11 * sy + r12 * r12 * sz;
    cov[m + 4] = r10 * r20 * sx + r11 * r21 * sy + r12 * r22 * sz;
    cov[m + 5] = r20 * r20 * sx + r21 * r21 * sy + r22 * r22 * sz;
  }
  return cov;
}

/* a point of the capture as placement takes it: turned upside down first when the capture is (y down, as many are) */
function bimSplatUp(T, p) {
  return (T && T.flip) ? [p[0], -p[1], -p[2]] : [p[0], p[1], p[2]];
}

/* the capture placed: positions and spreads in the model, by T {s, rot, t, flip} (no T: as it is) */
function bimSplatPlaced(S, cov, T) {
  var n = S.n, pos = new Float32Array(n * 3), out = new Float32Array(n * 6), i, p, q, x, y, z, a, b, c, d, e, f;
  T = T || { s: 1, rot: 0, t: [0, 0, 0] };
  var cs = Math.cos(T.rot), sn = Math.sin(T.rot), s = T.s, s2 = s * s, fl = T.flip ? -1 : 1;
  for (i = 0; i < n; i++) {
    p = i * 3; q = i * 6;
    x = S.pos[p]; y = fl * S.pos[p + 1]; z = fl * S.pos[p + 2];
    pos[p] = s * (cs * x - sn * z) + T.t[0];
    pos[p + 1] = s * y + T.t[1];
    pos[p + 2] = s * (sn * x + cs * z) + T.t[2];
    /* the flip (diag 1, -1, -1) changes the signs of xy and xz; then R about the vertical, both sides */
    a = cov[q]; b = fl * cov[q + 1]; c = fl * cov[q + 2]; d = cov[q + 3]; e = cov[q + 4]; f = cov[q + 5];
    out[q] = s2 * (cs * cs * a - 2 * cs * sn * c + sn * sn * f);
    out[q + 1] = s2 * (cs * b - sn * e);
    out[q + 2] = s2 * (cs * sn * (a - f) + (cs * cs - sn * sn) * c);
    out[q + 3] = s2 * d;
    out[q + 4] = s2 * (sn * b + cs * e);
    out[q + 5] = s2 * (sn * sn * a + 2 * cs * sn * c + cs * cs * f);
  }
  return { pos: pos, cov: out };
}

/* the order drawn each frame: a 16-bit counting sort by squared distance from the eye, farthest first, ties (one
   bucket) by index. bimSplatOrder is its reference; this one takes about 20 ms for a million (SPEC part 6, E2) */
function bimSplatOrderFast(pos, eye) {
  var n = pos ? pos.length / 3 : 0, order = new Uint32Array(n), d = new Float32Array(n), lo = Infinity, hi = -Infinity, i, ex, ey, ez, k;
  if (!n) return order;
  for (i = 0; i < n; i++) {
    ex = eye[0] - pos[i * 3]; ey = eye[1] - pos[i * 3 + 1]; ez = eye[2] - pos[i * 3 + 2];
    d[i] = ex * ex + ey * ey + ez * ez;
    if (d[i] < lo) lo = d[i];
    if (d[i] > hi) hi = d[i];
  }
  var B = 65536, sc = hi > lo ? (B - 1) / (hi - lo) : 0, key = new Uint16Array(n), cnt = new Uint32Array(B), at = new Uint32Array(B), run = 0;
  for (i = 0; i < n; i++) { k = (B - 1) - Math.floor((d[i] - lo) * sc); key[i] = k; cnt[k]++; }
  for (k = 0; k < B; k++) { at[k] = run; run += cnt[k]; }
  for (i = 0; i < n; i++) order[at[key[i]]++] = i;
  return order;
}

/* the splat a ray from o along unit d passes nearest, by the angle it makes at the eye: the index, or -1 when none is
   in front within tol (radians) */
function bimSplatNearRay(pos, o, d, tol) {
  var n = pos ? pos.length / 3 : 0, best = -1, bestA = tol, i, vx, vy, vz, t, l2, px, py, pz, a;
  for (i = 0; i < n; i++) {
    vx = pos[i * 3] - o[0]; vy = pos[i * 3 + 1] - o[1]; vz = pos[i * 3 + 2] - o[2];
    t = vx * d[0] + vy * d[1] + vz * d[2];
    if (!(t > 0)) continue;
    px = vx - t * d[0]; py = vy - t * d[1]; pz = vz - t * d[2];
    l2 = px * px + py * py + pz * pz;
    a = Math.sqrt(l2) / t;
    if (a < bestA) { bestA = a; best = i; }
  }
  return best;
}

/* the placement's error: how far the second capture point lands from its model point, in the model's units */
function bimSplatFitError(T, a1, b1) {
  var p = bimSplatApply(T, a1), dx = p[0] - b1[0], dy = p[1] - b1[1], dz = p[2] - b1[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}
export {
  BIM_SPLAT_MAX, bimSplatBounds, bimSplatCov, bimSplatFit2, bimSplatFitError, bimSplatNearRay,
  bimSplatOrderFast, bimSplatParse, bimSplatPlaced, bimSplatThin, bimSplatUp
};
