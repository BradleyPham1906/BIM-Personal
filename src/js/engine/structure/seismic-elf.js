  /* ================= __acad3dV241: Earthquake loads from the place, the pure part =================
     docs/research/research-physical-world.md and docs/work-orders/v241/SPEC.md. ASCE 7-22's design spectra, Ta, Cu, Cs (methods 1 and 2) with its bounds, the vertical distribution, the USGS service's request and answer, storey drift. Each function is a work order,
     added below as it is built; none uses another file's names. */
function bimSeisSa(T, p) {
  var sds = p.sds, sd1 = p.sd1, tl = p.tl;
  if (T < 0 || sds <= 0 || sd1 <= 0 || tl <= 0) return NaN;
  var T0 = 0.2 * sd1 / sds;
  var Ts = sd1 / sds;
  if (T <= T0) {
    return sds * (0.4 + 0.6 * T / T0);
  }
  if (T <= Ts) {
    return sds;
  }
  if (T <= tl) {
    return sd1 / T;
  }
  return sd1 * tl / (T * T);
}
function bimSeisSaMulti(T, periods, sa, tl) {
  if (T < 0 || !periods || periods.length < 2 || !sa || sa.length !== periods.length || sa.some(isNaN)) return NaN;
  var n = periods.length;
  if (T <= periods[0]) return sa[0];
  for (var i = 0; i < n; i++) {
    if (periods[i] === T) return sa[i];
  }
  for (var i = 0; i < n - 1; i++) {
    if (periods[i] < T && T < periods[i+1]) {
      var t0 = periods[i], t1 = periods[i+1];
      var s0 = sa[i], s1 = sa[i+1];
      return s0 + (s1 - s0) * (T - t0) / (t1 - t0);
    }
  }
  var se = sa[n-1];
  var Te = periods[n-1];
  if (tl > 0 && T > tl) return se * Te * tl / (T * T);
  return se * Te / T;
}
function bimSeisTa(system, hn) {
  if (hn <= 0) return NaN;
  var Ct, x;
  switch (system) {
    case 'steel-mrf': Ct = 0.028; x = 0.8; break;
    case 'concrete-mrf': Ct = 0.016; x = 0.9; break;
    case 'steel-ebf':
    case 'steel-brbf': Ct = 0.03; x = 0.75; break;
    default: Ct = 0.02; x = 0.75; break;
  }
  return Ct * Math.pow(hn / 0.3048, x);
}
function bimSeisCu(sd1) {
  if (sd1 < 0) return NaN;
  if (sd1 >= 0.3) return 1.4;
  if (sd1 >= 0.2) return 1.5;
  if (sd1 >= 0.15) return 1.6;
  return 1.7;
}
function bimSeisCs(o) {
  var sds = o.sds, sd1 = o.sd1, s1 = o.s1, tl = o.tl, R = o.R, Ie = o.Ie, T = o.T, sa = o.sa;
  var rIe = R / Ie;
  if (!(rIe > 0) || !(T > 0) || !(sds > 0) || !(sd1 > 0) || !(tl > 0)) return {error: 'bad input'};
  var cs, governs;
  if (o.method === 1) {
    if (!(sa >= 0)) return {error: 'bad input'};
    cs = sa / rIe;
    governs = 'sa';
  } else {
    cs = sds / rIe;
    governs = 'sds';
    var cap = T <= tl ? sd1 / (T * rIe) : sd1 * tl / (T * T * rIe);
    if (cap < cs) { cs = cap; governs = T <= tl ? 'sd1' : 'tl'; }
  }
  var lo = Math.max(0.044 * sds * Ie, 0.01);
  if (cs < lo) { cs = lo; governs = 'min'; }
  if (s1 >= 0.6) {
    var lo1 = 0.5 * s1 / rIe;
    if (cs < lo1) { cs = lo1; governs = 's1'; }
  }
  return {cs: cs, governs: governs};
}
function bimSeisFx(w, h, V, T) {
  var n = w.length;
  if (n !== h.length || n === 0 || V < 0 || T <= 0 || w.some(function(x) { return x < 0; }) || h.some(function(x) { return x <= 0; })) return {error: 'bad input'};
  var sumW = w.reduce(function(a, b) { return a + b; }, 0);
  if (sumW === 0) return {error: 'no weight'};
  var k;
  if (T <= 0.5) k = 1;
  else if (T >= 2.5) k = 2;
  else k = 1 + (T - 0.5) / 2;
  var sumWk = w.reduce(function(a, b, i) { return a + b * Math.pow(h[i], k); }, 0);
  var cvx = [];
  for (var i = 0; i < n; i++) {
    cvx[i] = w[i] * Math.pow(h[i], k) / sumWk;
  }
  var F = [];
  for (var i = 0; i < n; i++) F[i] = cvx[i] * V;
  var shear = [];
  for (var i = 0; i < n; i++) {
    var s = 0;
    for (var j = 0; j < n; j++) {
      if (h[j] >= h[i]) s += F[j];
    }
    shear[i] = s;
  }
  return {k: k, cvx: cvx, F: F, shear: shear};
}
function bimSeisUsgsUrl(lat, lon, rc, site, title) {
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return {error: 'bad location'};
  if (rc !== 'I' && rc !== 'II' && rc !== 'III' && rc !== 'IV') return {error: 'bad risk category'};
  var validSites = ['A', 'B', 'BC', 'C', 'CD', 'D', 'DE', 'E', 'Default'];
  if (validSites.indexOf(site) === -1) return {error: 'bad site class'};
  if (typeof title !== 'string' || title.length === 0) return {error: 'bad title'};
  var url = 'https://earthquake.usgs.gov/ws/building-codes/asce7-22/calculate?latitude=' + lat + '&longitude=' + lon + '&riskCategory=' + rc + '&siteClass=' + site + '&title=' + encodeURIComponent(title);
  return {url: url};
}
function bimSeisUsgsRead(j) {
  if (!j || !j.request || j.request.status !== 'success') {
    var msg = j && j.response && typeof j.response === 'string' ? j.response : 'the service did not answer with values';
    return {error: msg};
  }
  var data = j.response.data;
  if (!data) return {error: 'no data'};
  var required = ['sds', 'sd1', 'ss', 's1', 'tl', 'ts', 't0'];
  for (var i = 0; i < required.length; i++) {
    var name = required[i];
    if (typeof data[name] !== 'number' || !isFinite(data[name])) return {error: 'missing ' + name};
  }
  var ms = data.multiPeriodDesignSpectrum || {};
  var periods = ms && ms.periods ? ms.periods.slice() : [];
  var sa = ms && ms.ordinates ? ms.ordinates.slice() : [];  // copy to avoid modifying original
  if (periods.length !== sa.length) {
    periods = [];
    sa = [];
  }
  var sdc = data.sdc || '';
  return {sds: data.sds, sd1: data.sd1, ss: data.ss, s1: data.s1, tl: data.tl, ts: data.ts, t0: data.t0, sdc: sdc, periods: periods, sa: sa};
}
function bimSeisDrift(dxe, h, Cd, Ie, limit) {
  var n = dxe.length;
  if (n !== h.length || n === 0 || Cd <= 0 || Ie <= 0 || limit <= 0) return {error: 'bad input'};
  var storeyHeights = [];
  for (var i = 0; i < n; i++) {
    var delta = (i === 0) ? h[0] : h[i] - h[i-1];
    if (delta <= 0) return {error: 'levels must rise'};
    storeyHeights.push(delta);
  }
  var result = [];
  for (var i = 0; i < n; i++) {
    var drift = Cd * (dxe[i] - (i > 0 ? dxe[i-1] : 0)) / Ie;
    var ratio = Math.abs(drift) / storeyHeights[i];
    var ok = Math.abs(drift) <= limit * storeyHeights[i];
    result.push({drift: drift, ratio: ratio, ok: ok});
  }
  return result;
}
