var BIM_RUN_DR = [-1, -1, 0, 1, 1, 1, 0, -1];
var BIM_RUN_DC = [0, 1, 1, 1, 0, -1, -1, -1];
function bimRunFill(z, nx, ny, eps) {
  if (!z || z.length < nx * ny || nx <= 0 || ny <= 0) return null;
  var res = [];
  for (var i = 0; i < z.length; i++) res[i] = z[i];
  function isMin(r, c) {
    var mn = Infinity, all = true;
    for (var k = 0; k < 8; k++) {
      var nr = r + BIM_RUN_DR[k], nc = c + BIM_RUN_DC[k];
      if (nr < 0 || nr >= ny || nc < 0 || nc >= nx || res[nr * nx + nc] === null || !isFinite(res[nr * nx + nc])) { all = false; break; }
      if (res[nr * nx + nc] < mn) mn = res[nr * nx + nc];
    }
    return all && res[r * nx + c] < mn;
  }
  for (var r = 0; r < ny; r++) for (var c = 0; c < nx; c++) {
    var idx = r * nx + c;
    if (res[idx] === null || !isFinite(res[idx])) continue;
    if (isMin(r, c)) {
      var mn = Infinity;
      for (var k = 0; k < 8; k++) {
        var nr = r + BIM_RUN_DR[k], nc = c + BIM_RUN_DC[k];
        if (nr < 0 || nr >= ny || nc < 0 || nc >= nx || res[nr * nx + nc] === null || !isFinite(res[nr * nx + nc])) continue;
        if (res[nr * nx + nc] < mn) mn = res[nr * nx + nc];
      }
      res[idx] = mn + eps;
    }
  }
  return res;
}
function bimRunD8(z, nx, ny, cell) {
  if (!z || z.length < nx * ny || nx <= 0 || ny <= 0) return null;
  var res = new Array(nx * ny);
  for (var i = 0; i < nx * ny; i++) res[i] = -1;
  for (var r = 0; r < ny; r++) for (var c = 0; c < nx; c++) {
    var idx = r * nx + c;
    if (z[idx] === null || !isFinite(z[idx])) continue;
    var bk = -1, bd = -1e300;
    for (var k = 0; k < 8; k++) {
      var nr = r + BIM_RUN_DR[k], nc = c + BIM_RUN_DC[k];
      if (nr < 0 || nr >= ny || nc < 0 || nc >= nx || z[nr * nx + nc] === null || !isFinite(z[nr * nx + nc])) continue;
      var drop = (z[idx] - z[nr * nx + nc]) / (k % 2 ? cell * Math.sqrt(2) : cell);
      if (drop > 0 && drop > bd) { bd = drop; bk = k; }
    }
    res[idx] = bk;
  }
  return res;
}
function bimRunAccum(dir, nx, ny) {
  if (!dir || dir.length < nx * ny || nx <= 0 || ny <= 0) return null;
  var total = nx * ny;
  function gt(i) {
    var k = dir[i];
    if (k === -1 || k === undefined) return -1;
    var r = (i / nx) | 0, c = i % nx, nr = r + BIM_RUN_DR[k], nc = c + BIM_RUN_DC[k];
    if (nr < 0 || nr >= ny || nc < 0 || nc >= nx) return -1;
    return nr * nx + nc;
  }
  var tg = new Array(total), inf = new Array(total), cnt = new Array(total);
  for (var i = 0; i < total; i++) { tg[i] = gt(i); inf[i] = 0; cnt[i] = 1; }
  for (var i = 0; i < total; i++) { var x = tg[i]; if (x !== -1 && x >= 0 && x < total) inf[x]++; }
  var q = [], qi = 0, pr = [];
  for (var i = 0; i < total; i++) if (inf[i] === 0) q[qi++] = i;
  while (qi > 0) {
    var cur = q[--qi];
    if (pr[cur]) continue;
    pr[cur] = true;
    var x = tg[cur];
    if (x === -1) continue;
    cnt[x] += cnt[cur];
    inf[x]--;
    if (inf[x] === 0) q[qi++] = x;
  }
  for (var i = 0; i < total; i++) if (!pr[i]) return null;
  return cnt;
}
function bimRunC(parts) {
  if (!parts || parts.length === 0) return NaN;
  var sca = 0, sa = 0;
  for (var i = 0; i < parts.length; i++) {
    var p = parts[i];
    if (!p || typeof p.C !== 'number' || typeof p.area !== 'number') return NaN;
    if (p.C < 0 || p.C > 1 || p.area < 0) return NaN;
    sca += p.C * p.area; sa += p.area;
  }
  return sa === 0 ? NaN : sca / sa;
}
function bimRunRational(C, i, A) {
  if (C < 0 || C > 1 || i < 0 || A < 0) return { error: 'bad input' };
  var Q = C * i * A / 360, w = A > 80 ? 'over 80 ha: the rational method does not apply' : '';
  return { Q: Q, warn: w };
}
function bimRunCatchment(dir, nx, ny, k) {
  if (!dir || dir.length < nx * ny || nx <= 0 || ny <= 0) return null;
  var total = nx * ny;
  if (k < 0 || k >= total || k !== Math.floor(k)) return new Array(total).fill(0);
  function gt(i) {
    var kk = dir[i];
    if (kk === -1 || kk === undefined) return -1;
    var r = (i / nx) | 0, c = i % nx, nr = r + BIM_RUN_DR[kk], nc = c + BIM_RUN_DC[kk];
    if (nr < 0 || nr >= ny || nc < 0 || nc >= nx) return -1;
    return nr * nx + nc;
  }
  var cnt = []; for (var i = 0; i < total; i++) cnt[i] = 0; cnt[k] = 1;
  var up = []; for (var i = 0; i < total; i++) up[i] = [];
  for (var i = 0; i < total; i++) { var x = gt(i); if (x >= 0 && x < total) up[x].push(i); }
  var q = [k], qi = 0, vs = [];
  vs[k] = true;
  while (qi < q.length) {
    var cur = q[qi++];
    for (var u = 0; u < up[cur].length; u++) {
      var p = up[cur][u];
      if (!vs[p]) { vs[p] = true; cnt[p] = 1; q.push(p); }
    }
  }
  for (var i = 0; i < total; i++) if (!vs[i] && i !== k) cnt[i] = 0;
  return cnt;
}
