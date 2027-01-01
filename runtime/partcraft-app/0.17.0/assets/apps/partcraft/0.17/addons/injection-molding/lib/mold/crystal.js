/* SPDX-License-Identifier: Apache-2.0 */
import { tableAt, density } from './materials.js';
/**
 * crystal.js - non-isothermal crystallization of semi-crystalline thermoplastics (lane E3). DOM-free, own code, float64, SI units.
 *
 * Methods (published, written from the papers):
 *   Nakamura, Watanabe, Katayama, Satoh (1972/73): relative crystallinity alpha = 1 - exp(-phi^n), phi(t) = integral of K(T(s)) ds,
 *     so d alpha/dt = n K (1-alpha) (-ln(1-alpha))^((n-1)/n). Isothermal, it reduces exactly to the Avrami law alpha = 1 - exp(-(K t)^n).
 *   Hoffman and Lauritzen (1960s) growth rate G(T) = exp(-U/(R (T - Tinf))) exp(-Kg/(T dT f)), dT = Tm0 - T, f = 2T/(Tm0+T);
 *     K(T) is scaled from G(T) so that the isothermal half time at Tref equals tHalfRef: K = (ln2)^(1/n)/tHalfRef * G(T)/G(Tref).
 *   Crystalline density gain -> volumetric shrinkage: dV/V = Xinf * alpha * (1 - rhoA/rhoC).
 *
 * Units: T in K, t in s, K in 1/s. Parameters are "typical" and editable; never a supplier's certified data.
 *
 * Exports: R_GAS, defaultParams(), hlGrowth, nakamuraK, halfTime, avrami, stepNakamura, integrateHistory, alphaODE,
 *          crystalShrinkage, midplaneTemperature, run(job, onProgress)
 */

export const R_GAS = 8.314462618;

/** Typical polypropylene-like parameters (editable): Tm0 equilibrium melting, Tg glass, Kg nucleation constant [K^2], U [J/mol]. */
export function defaultParams(over = {}) {
  return Object.assign({
    Tm0: 481, Tg: 263, U: 6270, Kg: 4.1e5, Tinf: null, n: 3, tHalfRef: 60, Tref: 400,
    Xinf: 0.50, rhoA: 855, rhoC: 936,
  }, over);
}

/** Hoffman-Lauritzen growth rate (relative units, 0 outside Tinf < T < Tm0). */
export function hlGrowth(T, p) {
  const Tinf = p.Tinf != null ? p.Tinf : p.Tg - 30;
  if (!(T < p.Tm0) || !(T > Tinf)) return 0;
  const dT = p.Tm0 - T, f = 2 * T / (p.Tm0 + T);
  return Math.exp(-p.U / (R_GAS * (T - Tinf))) * Math.exp(-p.Kg / (T * dT * f));
}

/** Nakamura rate K(T) [1/s], isothermal half time at Tref = tHalfRef. */
export function nakamuraK(T, p) {
  const g0 = hlGrowth(p.Tref, p);
  if (!(g0 > 0)) return 0;
  return Math.pow(Math.LN2, 1 / p.n) / p.tHalfRef * hlGrowth(T, p) / g0;
}

/** Isothermal half crystallization time at T [s] (Infinity when K = 0). */
export function halfTime(T, p) {
  const K = nakamuraK(T, p);
  return K > 0 ? Math.pow(Math.LN2, 1 / p.n) / K : Infinity;
}

/** Closed-form Avrami law for a constant K: alpha(t) = 1 - exp(-(K t)^n). */
export function avrami(K, n, t) { return 1 - Math.exp(-Math.pow(K * t, n)); }

/** One step of the Nakamura integral (Simpson on K along the step). state = { phi } ; returns alpha. T0, T1 = temperatures at step ends. */
export function stepNakamura(state, T0, T1, dt, p) {
  const K0 = nakamuraK(T0, p), K1 = nakamuraK(T1, p), Km = nakamuraK(0.5 * (T0 + T1), p);
  state.phi = (state.phi || 0) + dt * (K0 + 4 * Km + K1) / 6;
  state.alpha = 1 - Math.exp(-Math.pow(state.phi, p.n));
  return state.alpha;
}

/** Integrate over a temperature history: times[] (s, increasing) and T[] (K). Returns { alpha[], phi[] } at each time. */
export function integrateHistory(times, T, p, sub = 4) {
  const n = times.length, alpha = new Float64Array(n), phi = new Float64Array(n), st = { phi: 0, alpha: 0 };
  for (let i = 1; i < n; i++) {
    const dt = (times[i] - times[i - 1]) / sub;
    for (let s = 0; s < sub; s++) {
      const a = T[i - 1] + (T[i] - T[i - 1]) * s / sub, b = T[i - 1] + (T[i] - T[i - 1]) * (s + 1) / sub;
      stepNakamura(st, a, b, dt, p);
    }
    alpha[i] = st.alpha; phi[i] = st.phi;
  }
  return { alpha, phi };
}

/**
 * Independent cross-check integrator: RK4 on y = -ln(1-alpha), dy/dt = n K y^((n-1)/n), started from a tiny y0 (the ODE has y=0 as a
 * fixed point for n > 1, so the start shifts time by about y0^(1/n)/K). Tf(t) gives the temperature at time t.
 */
export function alphaODE(Tf, tEnd, p, dt = null, y0 = 1e-12) {
  const n = p.n, e = (n - 1) / n;
  const f = (t, y) => n * nakamuraK(Tf(t), p) * Math.pow(Math.max(y, 0), e);
  const h = dt || tEnd / 20000;
  let y = y0, t = 0;
  while (t < tEnd - 1e-15) {
    const hh = Math.min(h, tEnd - t);
    const k1 = f(t, y), k2 = f(t + hh / 2, y + hh / 2 * k1), k3 = f(t + hh / 2, y + hh / 2 * k2), k4 = f(t + hh, y + hh * k3);
    y += hh / 6 * (k1 + 2 * k2 + 2 * k3 + k4); t += hh;
  }
  return 1 - Math.exp(-y);
}

/** Volumetric shrinkage caused by crystallization at relative crystallinity alpha (0..1). Linear = volumetric / 3 (to first order). */
export function crystalShrinkage(alpha, p) {
  const vol = p.Xinf * alpha * (1 - p.rhoA / p.rhoC);
  return { volumetric: vol, linear: 1 - Math.pow(1 - vol, 1 / 3), degree: p.Xinf * alpha };
}

/** Mid-plane temperature of a slab of full thickness h cooled by walls at Tw (first series term, clamped at the melt temperature). */
export function midplaneTemperature(t, h, Tmelt, Tw, diff) {
  const th = (8 / (Math.PI * Math.PI)) * Math.exp(-Math.PI * Math.PI * diff * t / (h * h));
  return Tw + (Tmelt - Tw) * Math.min(1, th);
}

/**
 * run(job, onProgress) -> { crystal: { alpha Float64Array(m), degree, shrinkVol, shrinkLin, tHalf, summary } }
 * Inputs read from the job (all optional except shell):
 *   job.shell { tris, thickness [m] }, job.process { meltT, moldT, coolTime } in K and s (the panel converts from C),
 *   job.material.crystal (parameter overrides), job.material.cp/k as numbers or functions, job.material.rho,
 *   job.history { times Float64Array(nt), T Float64Array(nt*m) row-major per time step } when the cooling lane supplies real temperatures.
 * Without a history, the mid-plane temperature of each triangle's thickness is taken from the 1-D slab solution (the slowest-cooling plane).
 */
export function run(job, onProgress) {
  const sh = job.shell, m = sh.thickness.length, pr = job.process || {}, sq = (job.seqParams && job.seqParams.crystal) || {};
  const p = defaultParams(job.material && job.material.crystal);
  if (sq.nucleationFactor > 0) p.tHalfRef /= sq.nucleationFactor;      // more nuclei: faster crystallization (the rate constant scales with the nucleation density)
  const coolR = (job.result && job.result.cool) || {};                   // per-triangle wall temperatures from the cooling solve, when it ran
  const Tmelt = pr.meltT || 500, Tw = pr.moldT || 320, tEnd = (pr.coolTime || 20) + (pr.fillTime || 1);
  const val = (v, T) => (typeof v === 'function' ? v(T) : Array.isArray(v) ? tableAt(v, T) : v);
  const mat = job.material || {};
  const rho = val(mat.rho, Tmelt) || (mat.pvT ? density(mat, Tmelt, 0) : 900), cp = val(mat.cp, Tmelt) || 2200, k = val(mat.k, Tmelt) || 0.2, diff = k / (rho * cp);
  const alpha = new Float64Array(m), shrinkVol = new Float64Array(m), shrinkLin = new Float64Array(m), degree = new Float64Array(m);
  const nt = 64, times = new Float64Array(nt), Tcol = new Float64Array(nt);
  for (let i = 0; i < nt; i++) times[i] = tEnd * (i / (nt - 1));
  const hist = job.history;
  let aSum = 0;
  for (let e = 0; e < m; e++) {
    if (hist && hist.times && hist.T) {
      const ht = hist.times, hn = ht.length, Te = new Float64Array(hn);
      for (let i = 0; i < hn; i++) Te[i] = hist.T[i * m + e];
      const r = integrateHistory(ht, Te, p, 4); alpha[e] = r.alpha[hn - 1];
    } else {
      const h = sh.thickness[e];
      const TwE = coolR.wallTop && coolR.wallBot && coolR.wallTop.length === m ? 0.5 * (coolR.wallTop[e] + coolR.wallBot[e]) : Tw;
      for (let i = 0; i < nt; i++) Tcol[i] = sq.model === 'avrami' ? TwE : midplaneTemperature(times[i], h, Tmelt, TwE, diff);   // 'avrami': isothermal at the wall temperature
      alpha[e] = integrateHistory(times, Tcol, p, 4).alpha[nt - 1];
    }
    const s = crystalShrinkage(alpha[e], p);
    shrinkVol[e] = s.volumetric; shrinkLin[e] = s.linear; degree[e] = s.degree; aSum += alpha[e];
    if (onProgress && (e & 255) === 0) onProgress({ stage: 'crystal', frac: e / m });
  }
  if (onProgress) onProgress({ stage: 'crystal', frac: 1 });
  let amin = 1, amax = 0;
  for (let e = 0; e < m; e++) { amin = Math.min(amin, alpha[e]); amax = Math.max(amax, alpha[e]); }
  return {
    crystal: {
      alpha, degree, shrinkVol, shrinkLin,
      units: { alpha: '1', degree: '1', shrinkVol: '1', shrinkLin: '1' },
      summary: { alphaMean: m ? aSum / m : 0, alphaMin: amin, alphaMax: amax, tHalfAtMold: halfTime(Tw, p), model: 'Nakamura + Hoffman-Lauritzen' },
    },
  };
}
