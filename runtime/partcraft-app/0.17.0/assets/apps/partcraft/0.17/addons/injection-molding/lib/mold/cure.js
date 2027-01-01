/* SPDX-License-Identifier: Apache-2.0 */
/**
 * cure.js - thermoset (reactive) molding: cure kinetics, conversion-dependent viscosity, exotherm, gel point, cure shrinkage (lane E3).
 * Float64, SI (K, s, Pa.s, J/kg).
 *
 *   Kamal and Sourour (1973): d alpha/dt = (k1 + k2 alpha^m) (1 - alpha)^n, ki = Ai exp(-Ei/(R T)).
 *   n-th order Arrhenius: d alpha/dt = k (1 - alpha)^n, k = A exp(-E/(R T)); isothermal closed form
 *     n = 1: alpha = 1 - exp(-k t);  n != 1: alpha = 1 - [1 + (n-1) k t]^(-1/(n-1)).
 *   Castro and Macosko (1982): eta = B exp(Tb/T) (alphaG/(alphaG - alpha))^(C1 + C2 alpha), diverging at the gel conversion alphaG.
 *   Exotherm: rho cp dT/dt = rho H dalpha/dt - hA/V (T - Tmold)  (H = total heat of reaction per kg).
 *   Cure shrinkage: dV/V = betaC alpha (volumetric, total at full cure); the stress-building part is the shrinkage after gel.
 *   Vitrification (optional): DiBenedetto Tg(alpha); below Tg the rate is multiplied by a diffusion factor 1/(1+exp(C(Tg - T + dT))).
 *
 * Exports: R_GAS, rate, rateKamal, isothermalNth, isothermalKamalLogistic, viscosity, gelTime, integrate, tgDiBenedetto, shrinkage, run
 */

export const R_GAS = 8.314462618;

export function defaultCure(over = {}) {
  return Object.assign({
    model: 'kamal',                    // 'kamal' | 'nth'
    A1: 2.0e5, E1: 7.0e4, A2: 5.0e6, E2: 6.0e4, m: 1.0, n: 1.0,     // Kamal-Sourour
    A: 1.0e6, E: 6.5e4,                // nth order (uses n)
    H: 3.5e5, cp: 1800, rho: 1200,     // J/kg, J/(kg K), kg/m3
    B: 1.0e-6, Tb: 5000, alphaG: 0.55, C1: 1.5, C2: 1.0,   // Castro-Macosko
    betaC: 0.06,                       // total volumetric cure shrinkage
    Tg0: 270, TgInf: 420, lambdaTg: 0.5, diffusion: false, Cdiff: 0.5, dTdiff: 10,
  }, over);
}

const arr = (A, E, T) => A * Math.exp(-E / (R_GAS * T));

/** Tg(alpha) by DiBenedetto. */
export function tgDiBenedetto(alpha, p) { return p.Tg0 + (p.TgInf - p.Tg0) * p.lambdaTg * alpha / (1 - (1 - p.lambdaTg) * alpha); }

/** Kamal-Sourour rate [1/s]. */
export function rateKamal(alpha, T, p) {
  const a = Math.min(Math.max(alpha, 0), 1);
  return (arr(p.A1, p.E1, T) + arr(p.A2, p.E2, T) * Math.pow(a, p.m)) * Math.pow(1 - a, p.n);
}
/** Rate for the selected model, with the optional diffusion limitation near vitrification. */
export function rate(alpha, T, p) {
  let r = p.model === 'nth' ? arr(p.A, p.E, T) * Math.pow(Math.max(1 - alpha, 0), p.n) : rateKamal(alpha, T, p);
  if (p.diffusion) r /= 1 + Math.exp(p.Cdiff * (tgDiBenedetto(alpha, p) - T + p.dTdiff));
  return r;
}

/** Closed form isothermal n-th order conversion. */
export function isothermalNth(k, n, t) { return Math.abs(n - 1) < 1e-12 ? 1 - Math.exp(-k * t) : 1 - Math.pow(1 + (n - 1) * k * t, -1 / (n - 1)); }

/** Closed form for k1 = 0, m = n = 1 (autocatalytic logistic): alpha = 1 / (1 + ((1 - a0)/a0) exp(-k2 t)). */
export function isothermalKamalLogistic(k2, a0, t) { return 1 / (1 + ((1 - a0) / a0) * Math.exp(-k2 * t)); }

/** Castro-Macosko viscosity [Pa s]; Infinity at or beyond the gel conversion. */
export function viscosity(alpha, T, p) {
  if (alpha >= p.alphaG) return Infinity;
  return p.B * Math.exp(p.Tb / T) * Math.pow(p.alphaG / (p.alphaG - alpha), p.C1 + p.C2 * alpha);
}

/** Cure shrinkage: total volumetric and the post-gel part; linear = 1 - (1 - vol)^(1/3). */
export function shrinkage(alpha, p) {
  const vol = p.betaC * alpha, post = p.betaC * Math.max(0, alpha - p.alphaG);
  return { volumetric: vol, postGel: post, linear: 1 - Math.pow(1 - vol, 1 / 3), linearPostGel: 1 - Math.pow(1 - post, 1 / 3) };
}

/**
 * Integrate conversion and temperature (RK4) for a lumped element. Tmold(t) may be a number or a function; hAV = heat transfer coefficient
 * times area over volume [W/(m3 K)]; hAV = 0 gives the isothermal-in-place or adiabatic case when isothermal = false.
 * Returns { t[], alpha[], T[], eta[], tGel, tPeak, Tpeak } sampled every step.
 */
export function integrate(p, T0, tEnd, o = {}) {
  const Tm = typeof o.Tmold === 'function' ? o.Tmold : () => (o.Tmold != null ? o.Tmold : T0), hAV = o.hAV || 0, iso = !!o.isothermal, a0 = o.alpha0 || 0;
  const dt = o.dt || tEnd / 4000, N = Math.ceil(tEnd / dt);
  const t = new Float64Array(N + 1), al = new Float64Array(N + 1), Ts = new Float64Array(N + 1), eta = new Float64Array(N + 1);
  let a = a0, T = T0, tGel = Infinity, tPeak = 0, Tpeak = T0;
  const f = (tt, aa, TT) => {
    const r = rate(aa, TT, p);
    return [r, iso ? 0 : (p.H * r - hAV * (TT - Tm(tt)) / p.rho) / p.cp];
  };
  al[0] = a; Ts[0] = T; eta[0] = viscosity(a, T, p);
  for (let i = 0; i < N; i++) {
    const tt = i * dt, k1 = f(tt, a, T), k2 = f(tt + dt / 2, a + dt / 2 * k1[0], T + dt / 2 * k1[1]), k3 = f(tt + dt / 2, a + dt / 2 * k2[0], T + dt / 2 * k2[1]), k4 = f(tt + dt, a + dt * k3[0], T + dt * k3[1]);
    a += dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); T += dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    a = Math.min(a, 1);
    t[i + 1] = (i + 1) * dt; al[i + 1] = a; Ts[i + 1] = T; eta[i + 1] = viscosity(a, T, p);
    if (tGel === Infinity && a >= p.alphaG) tGel = t[i + 1] - dt * (a - p.alphaG) / Math.max(a - al[i], 1e-30);
    if (T > Tpeak) { Tpeak = T; tPeak = t[i + 1]; }
  }
  return { t, alpha: al, T: Ts, eta, tGel, tPeak, Tpeak };
}

/** Time to reach the gel conversion at constant T (numerical, bisection on the isothermal solution). */
export function gelTime(p, T, tMax = 1e5) {
  const r = integrate(p, T, tMax, { isothermal: true, dt: tMax / 200000, alpha0: p.model === 'nth' ? 0 : 1e-6 });
  return r.tGel;
}

/**
 * run(job, onProgress) -> { cure: { alpha[m], tGel[m], Tpeak[m], etaFill[m], shrinkLin[m], summary } }
 * Per triangle lumped element: initial temperature job.process.meltT (the barrel/pot temperature), mold wall job.process.moldT, time = fillTime + coolTime
 * (the cure time). hA/V of a slab of thickness h cooled from both faces: 2 hc / h with hc = job.process.contactH or 1500 W/(m2 K).
 */
export function run(job, onProgress) {
  const sh = job.shell, m = sh.thickness.length, pr = job.process || {}, p = defaultCure(job.material && job.material.cure), sq = (job.seqParams && job.seqParams.cure) || {};
  if (job.material && job.material.kind === 'thermoplastic' && !job.material.cure) return { cure: null, warnings: [{ code: 'cure_none', severity: 'info', text: 'This material is a thermoplastic: there is no cure to compute.' }] };
  if (sq.model) p.model = sq.model === 'nth-order' ? 'nth' : sq.model;
  if (sq.gelConversion > 0) p.alphaG = sq.gelConversion;
  const T0 = pr.meltT || 350, Tw = pr.moldT || 440, tEnd = (pr.coolTime || 60) + (pr.fillTime || 2), hc = pr.contactH || 1500;
  const alpha = new Float64Array(m), tGel = new Float64Array(m), Tpeak = new Float64Array(m), eta0 = new Float64Array(m), shrLin = new Float64Array(m), shrPost = new Float64Array(m);
  const cache = new Map();
  for (let e = 0; e < m; e++) {
    const h = sh.thickness[e], key = Math.round(h * 1e5);
    let r = cache.get(key);
    if (!r) {
      r = integrate(p, T0, tEnd, { Tmold: Tw, hAV: 2 * hc / h, dt: tEnd / 2000 });
      const af = r.alpha[r.alpha.length - 1], s = shrinkage(af, p);
      r = { af, tGel: r.tGel, Tpeak: r.Tpeak, eta0: r.eta[0], lin: s.linear, post: s.linearPostGel }; cache.set(key, r);
    }
    alpha[e] = r.af; tGel[e] = r.tGel; Tpeak[e] = r.Tpeak; eta0[e] = r.eta0; shrLin[e] = r.lin; shrPost[e] = r.post;
    if (onProgress && (e & 255) === 0) onProgress({ stage: 'cure', frac: e / m });
  }
  if (onProgress) onProgress({ stage: 'cure', frac: 1 });
  let amin = 1, nLow = 0; const aEj = sq.ejectConversion > 0 ? sq.ejectConversion : 0.9;
  for (let e = 0; e < m; e++) { amin = Math.min(amin, alpha[e]); if (alpha[e] < aEj) nLow++; }
  const warnings = nLow ? [{ code: 'cure_incomplete', severity: 'warn', text: nLow + ' triangles have cured less than ' + (100 * aEj).toFixed(0) + ' % at the end of the cure time (lowest ' + (100 * amin).toFixed(0) + ' %): the part may not be rigid enough to eject.' }] : [];
  return { warnings, cure: { alpha, tGel, Tpeak, etaFill: eta0, shrinkLin: shrLin, shrinkLinPostGel: shrPost, units: { alpha: '1', tGel: 's', Tpeak: 'K', etaFill: 'Pa s', shrinkLin: '1' }, summary: { alphaMin: amin, tEnd, model: p.model, ejectConversion: aEj, belowEject: nLow } } };
}
