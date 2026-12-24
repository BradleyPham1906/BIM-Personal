

  /* ================= __acad3dV192: LOD-E, facade images rectified onto walls, the pure part =================
     docs/research/research-notion-v190-facades.md and docs/work-orders/v192/SPEC.md. A homography from four or more point
     pairs by the normalised DLT (Hartley), its application and its check-point error. Each function is a work order,
     added below as it is built; none uses another file's names. */

function bimFacSolve(A, b) {
  var n = A.length, a = [], x = [], i, j, k, pivot, tmp, factor, sum;
  for (i = 0; i < n; i++) a.push(A[i].slice().concat(b[i]));
  for (k = 0; k < n; k++) {
    pivot = k;
    for (i = k + 1; i < n; i++) {
      if (Math.abs(a[i][k]) > Math.abs(a[pivot][k])) pivot = i;
    }
    if (Math.abs(a[pivot][k]) < 1e-14) return null;
    tmp = a[k]; a[k] = a[pivot]; a[pivot] = tmp;
    for (i = k + 1; i < n; i++) {
      factor = a[i][k] / a[k][k];
      for (j = k + 1; j <= n; j++) a[i][j] -= factor * a[k][j];
    }
  }
  for (i = n - 1; i >= 0; i--) {
    sum = a[i][n];
    for (j = i + 1; j < n; j++) sum -= a[i][j] * x[j];
    x[i] = sum / a[i][i];
  }
  return x;
}

function bimFacNorm(pts) {
  var n = pts.length || 1, x = 0, y = 0, d = 0, i, dx, dy, s;
  for (i = 0; i < pts.length; i++) { x += pts[i][0]; y += pts[i][1]; }
  x /= n; y /= n;
  for (i = 0; i < pts.length; i++) {
    dx = pts[i][0] - x; dy = pts[i][1] - y;
    d += Math.sqrt(dx * dx + dy * dy);
  }
  d /= n;
  s = d < 1e-15 ? 1 : Math.SQRT2 / d;
  return [[s, 0, -s * x], [0, s, -s * y], [0, 0, 1]];
}

function bimFacMul(A, B) {
  var out = [], i, j;
  for (i = 0; i < 3; i++) {
    out[i] = [];
    for (j = 0; j < 3; j++) {
      out[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j];
    }
  }
  return out;
}

function bimFacApply(H, p) {
  var x = p[0], y = p[1], w = H[2][0] * x + H[2][1] * y + H[2][2];
  return [(H[0][0] * x + H[0][1] * y + H[0][2]) / w,
          (H[1][0] * x + H[1][1] * y + H[1][2]) / w];
}

function bimFacHomography(src, dst) {
  if (src.length < 4 || src.length !== dst.length) return null;
  var Ts = bimFacNorm(src), Td = bimFacNorm(dst), A = [], b = [], i, j, p, q, h, H;
  var s = 1 / Td[0][0], inv = [[s, 0, -Td[0][2] * s], [0, s, -Td[1][2] * s], [0, 0, 1]];
  // Accumulate the normal equations without storing all the observation rows.
  function accumulate(row, value) {
    var r, c;
    for (r = 0; r < 8; r++) {
      b[r] += row[r] * value;
      for (c = 0; c < 8; c++) A[r][c] += row[r] * row[c];
    }
  }
  for (i = 0; i < 8; i++) { A[i] = [0,0,0,0,0,0,0,0]; b[i] = 0; }
  for (i = 0; i < src.length; i++) {
    p = bimFacApply(Ts, src[i]); q = bimFacApply(Td, dst[i]);
    accumulate([p[0], p[1], 1, 0, 0, 0, -p[0] * q[0], -p[1] * q[0]], q[0]);
    accumulate([0, 0, 0, p[0], p[1], 1, -p[0] * q[1], -p[1] * q[1]], q[1]);
  }
  h = bimFacSolve(A, b);
  if (!h) return null;
  H = bimFacMul(inv, bimFacMul([h.slice(0, 3), h.slice(3, 6), [h[6], h[7], 1]], Ts));
  s = H[2][2];
  if (!s || !isFinite(s)) return null;
  for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) H[i][j] /= s;
  return H;
}

function bimFacError(H, src, dst) {
  var i, p, dx, dy, d2, sum = 0, largest = 0;
  for (i = 0; i < src.length; i++) {
    p = bimFacApply(H, src[i]);
    dx = p[0] - dst[i][0]; dy = p[1] - dst[i][1];
    d2 = dx * dx + dy * dy;
    sum += d2; largest = Math.max(largest, d2);
  }
  return {rms: Math.sqrt(sum / (src.length || 1)), max: Math.sqrt(largest)};
}
