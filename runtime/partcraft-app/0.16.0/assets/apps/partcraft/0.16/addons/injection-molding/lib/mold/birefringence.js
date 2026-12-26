/* SPDX-License-Identifier: Apache-2.0 */
import { modulusAt } from './materials.js';
/**
 * birefringence.js - frozen-in flow stress and thermal (quench) stress -> birefringence by the stress-optical law (lane E3). Float64, SI.
 *
 *   Stress-optical law (Brewster / Wineman-Rajagopal): delta n = C (sigma1 - sigma2), C in 1/Pa (1 Brewster = 1e-12 1/Pa).
 *   Flow stress: wall shear stress tau_w, linear in the half-gap tau(zeta) = tau_w zeta; principal stress difference
 *     sqrt(N1^2 + 4 tau^2) (N1 optional). A layer that freezes at time tf(zeta) = tc (1 - zeta)^2 keeps exp(-tf/lambda) of its stress
 *     (one-mode relaxation while it stays molten; the wall layer freezes at once and keeps all of it).
 *   Thermal stress: a layer freezes while the slab temperature profile is parabolic, T(zeta) = Ts + dT (1 - zeta^2); after the whole slab
 *     equilibrates the residual in-plane stress is sigma(zeta) = E alpha/(1-nu) (T(zeta) - Tmean): surface compressive, core tensile
 *     (surface = -2/3, core = +1/3 of E alpha dT/(1-nu); the classic 2:1 tempering ratio). Viewed edge-on that stress gives
 *     delta n = C sigma (in-plane minus thickness stress, thickness stress = 0).
 *   Retardation R = integral of delta n dz over the thickness [m]; fringe order = R / wavelength.
 *
 * Exports: STRESS_OPTICAL, flowStressProfile, thermalStressProfile, retardation, run(job, onProgress)
 */

/** Typical stress-optical coefficients [1/Pa] (editable, "typical"): PC positive, PS negative. */
export const STRESS_OPTICAL = { PC: 5.0e-9, PS: -4.8e-9, PMMA: -4.0e-12, PP: 1.0e-9 };

/** Frozen-in flow stress difference [Pa] at layers zeta (0 centerline .. 1 wall). */
export function flowStressProfile(tauWall, p = {}) {
  const nl = p.layers || 21, tc = p.freezeTime != null ? p.freezeTime : 10, lam = p.relaxTime != null ? p.relaxTime : 1, N1r = p.n1Ratio || 0;
  const zeta = new Float64Array(nl), ds = new Float64Array(nl);
  for (let k = 0; k < nl; k++) {
    const z = (k + 0.5) / nl, tau = tauWall * z, tf = tc * (1 - z) * (1 - z), keep = lam > 0 ? Math.exp(-tf / lam) : 0;
    const N1 = N1r * tau;
    zeta[k] = z; ds[k] = keep * Math.sqrt(N1 * N1 + 4 * tau * tau);
  }
  return { zeta, dSigma: ds };
}

/** Residual thermal in-plane stress [Pa] at layers zeta from a parabolic freeze profile with core-surface difference dT [K]. */
export function thermalStressProfile(E, alpha, nu, dT, nl = 21) {
  const zeta = new Float64Array(nl), sigma = new Float64Array(nl), k0 = E * alpha / (1 - nu);
  // T(zeta) - Tmean for T = Ts + dT (1 - zeta^2): mean over zeta in [0,1] = Ts + 2/3 dT
  for (let k = 0; k < nl; k++) { const z = (k + 0.5) / nl; zeta[k] = z; sigma[k] = k0 * dT * ((1 - z * z) - 2 / 3); }
  return { zeta, sigma };
}

/** Retardation [m] across the full thickness h from principal-stress differences at layers (symmetric): R = 2 * (h/2) * mean(C dSigma). */
export function retardation(C, dSigma, h) { let s = 0; for (let k = 0; k < dSigma.length; k++) s += dSigma[k]; return C * s / dSigma.length * h; }

/**
 * run(job, onProgress) -> { birefringence: { flowRetardation[m], thermalDeltaN, fringeOrder, summary } } per triangle.
 * Reads job.result.fill.stress (wall shear stress per tri, Pa; fill.shearStress also accepted) and job.material.optical { C [1/Pa], lambda1 [s] relaxation time, N1Ratio },
 * job.material.modulus (E, nu), cte.alpha1, job.result.cool for the core-surface temperature difference if present (else estimated from
 * meltT - moldT), job.process.coolTime for tc.
 */
export function run(job, onProgress, opts = {}) {
  const sh = job.shell, m = sh.thickness.length, mat = job.material || {}, opt = mat.optical || {}, pr = job.process || {};
  const sq = (job.seqParams && job.seqParams.birefringence) || {};
  const C = sq.stressOpticCoeff > 0 ? sq.stressOpticCoeff * 1e-12 : opt.C != null ? opt.C : STRESS_OPTICAL.PC, lam = opt.relaxTime != null ? opt.relaxTime : 1.0, wl = opts.wavelength || (sq.wavelength > 0 ? sq.wavelength * 1e-9 : 589e-9);
  const tabMod = Array.isArray(mat.modulus) ? modulusAt(mat, pr.ejectT || 330) : null;       // materials.js record: [T, E1, E2, nu] rows
  const E = (tabMod && tabMod.E1) || (mat.modulus && (typeof mat.modulus === 'function' ? mat.modulus(pr.ejectT || 330)[0] : mat.modulus.E1 || mat.modulus.E)) || 2.3e9;
  const nu = (tabMod && tabMod.nu) || (mat.modulus && mat.modulus.nu) || 0.37, alpha = (mat.cte && mat.cte.alpha1) || 7e-5;
  const cool = (job.result && job.result.cool) || {};
  const dTprof = (e) => { const pf = cool.ejectProfile, n = cool.profileN; if (!pf || !n) return null; let lo = Infinity, hi = -Infinity; for (let q = 0; q < n; q++) { const v = pf[n * e + q]; lo = Math.min(lo, v); hi = Math.max(hi, v); } return hi - lo; };
  const dT0 = cool.coreSurfaceDT != null ? cool.coreSurfaceDT : 0.25 * Math.max(0, (pr.meltT || 500) - (pr.moldT || 320));
  const fill = (job.result && job.result.fill) || {}, tc = pr.coolTime || 15, nN = sh.nodes.length / 3;
  const flowR = new Float64Array(m), thermDn = new Float64Array(m), fringe = new Float64Array(m), thermR = new Float64Array(m);
  let maxF = 0;
  for (let e = 0; e < m; e++) {
    let tw = 0;
    const s = fill.stress || fill.shearStress;
    if (s) tw = s.length === m ? s[e] : (s.length === nN ? (s[sh.tris[3 * e]] + s[sh.tris[3 * e + 1]] + s[sh.tris[3 * e + 2]]) / 3 : 0);
    const h = sh.thickness[e];
    const fp = flowStressProfile(tw, { layers: 15, freezeTime: tc * (h / 2e-3) * (h / 2e-3), relaxTime: lam, n1Ratio: opt.N1Ratio || 0 });
    flowR[e] = retardation(C, fp.dSigma, h);
    const dTe = dTprof(e), tp = thermalStressProfile(E, alpha, nu, dTe != null ? dTe : dT0, 15);
    let mx = 0; for (let k = 0; k < tp.sigma.length; k++) mx = Math.max(mx, Math.abs(tp.sigma[k]));
    thermDn[e] = C * mx; thermR[e] = retardation(C, tp.sigma.map(Math.abs), h);
    fringe[e] = (Math.abs(flowR[e]) + thermR[e]) / wl; maxF = Math.max(maxF, fringe[e]);
    if (onProgress && (e & 255) === 0) onProgress({ stage: 'birefringence', frac: e / m });
  }
  if (onProgress) onProgress({ stage: 'birefringence', frac: 1 });
  return { birefringence: { flowRetardation: flowR, thermalDeltaN: thermDn, thermalRetardation: thermR, fringeOrder: fringe, units: { flowRetardation: 'm', thermalDeltaN: '1', fringeOrder: '1' }, summary: { maxFringe: maxF, wavelength: wl, C } } };
}
