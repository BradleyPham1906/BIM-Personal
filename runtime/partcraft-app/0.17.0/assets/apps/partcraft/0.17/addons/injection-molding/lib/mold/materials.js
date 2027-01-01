/* SPDX-License-Identifier: Apache-2.0 */
/**
 * materials.js - material databases and property laws of the Injection Molding Simulation add-on (lane E1). DOM-free, own code, SI units
 * (m, kg, s, Pa, K, W). Clean-room from published methods: Cross model with the WLF temperature law (Cross 1965; Williams-Landel-Ferry 1955;
 * the "Cross-WLF" form used throughout the molding literature) and the two-domain modified Tait pvT equation (Tait; Sanchez-Lacombe style
 * transition shift Tt = b5 + b6 P; Chiang, Hieber, Wang 1991 for the two-domain use).
 *
 * DATA PROVENANCE (read this): every grade below is a GENERIC, TYPICAL grade built from handbook-level numbers (typical processing windows, room-temperature
 * densities, melt densities, specific heats, conductivities, moduli, expansion coefficients, and a representative zero-shear viscosity at the typical melt
 * temperature). The Cross-WLF constants D1 (and in places A1, D2) are calibrated here so that the viscosity at the typical melt temperature matches that
 * representative value; the Tait constants are calibrated so the room-temperature and melt densities match the listed values. NONE of this is a
 * supplier's certified data and no entry represents a real commercial grade. Every record carries provenance:'typical'. Real predictions need a
 * measured data set: add it with registerMaterial() (user-extensible, editable, stored with the study). Results are predictions; a qualified
 * molder / tool maker reviews before cutting steel.
 *
 * Exports:
 *   listMaterials(), getMaterial(id), registerMaterial(def), cloneMaterial(id, overrides, newId)
 *   viscosity(mat, T, gdot, P, model)  zeroShearViscosity(mat, T, P)  shearRateFromStress(mat, T, P, tau, model)
 *   specificVolume(mat, T, P) density(mat, T, P) transitionTemp(mat, P) expansionVol(mat, T, P) compressibility(mat, T, P)
 *   cpAt(mat, T) kAt(mat, T) modulusAt(mat, T) tableAt(table, T)
 *   MOLD_MATERIALS, MOLD_MATERIAL_ALIASES, canonicalMoldId(id), listMoldMaterials(), getMoldMaterial(id), orthotropicInsert(def), conductivityAlong(insert, dir), effusivity(m), contactTemperature(...)
 *   withViscosityFactor(mat, f)              the degradable grades (biomaterials.js) carry a `bio` block for degrade.js
 * Material extras for tests and users: mat.visc = { type:'newtonian', eta } | { type:'powerlaw', K, n } replaces the Cross-WLF law.
 */

import { BIO_ROWS, BIO } from './biomaterials.js';

export const C2K = 273.15;
const TAIT_C = 0.0894;

/** Piecewise-linear table lookup, clamped at the ends. A plain number is returned as is. */
export function tableAt(tab, T) {
  if (typeof tab === 'number') return tab;
  if (typeof tab === 'function') return tab(T);
  const n = tab.length;
  if (T <= tab[0][0]) return tab[0][1];
  if (T >= tab[n - 1][0]) return tab[n - 1][1];
  let i = 1; while (tab[i][0] < T) i++;
  const a = tab[i - 1], b = tab[i], f = (T - a[0]) / (b[0] - a[0]);
  return a[1] + f * (b[1] - a[1]);
}
export const cpAt = (m, T) => tableAt(m.cp, T);
export const kAt = (m, T) => tableAt(m.k, T);
export function modulusAt(m, T) {
  const t = m.modulus; if (!t || !t.length) return null;
  const n = t.length; let i = 0;
  if (T <= t[0][0]) return { E1: t[0][1], E2: t[0][2], nu: t[0][3] };
  if (T >= t[n - 1][0]) return { E1: t[n - 1][1], E2: t[n - 1][2], nu: t[n - 1][3] };
  i = 1; while (t[i][0] < T) i++;
  const a = t[i - 1], b = t[i], f = (T - a[0]) / (b[0] - a[0]);
  return { E1: a[1] + f * (b[1] - a[1]), E2: a[2] + f * (b[2] - a[2]), nu: a[3] + f * (b[3] - a[3]) };
}

// ------------------------------------------------------------------ viscosity

/** Zero-shear viscosity [Pa s] (WLF law with pressure shift D3). */
export function zeroShearViscosity(m, T, P = 0) {
  if (m.visc) return m.visc.type === 'newtonian' ? m.visc.eta : m.visc.K;
  const c = m.crossWLF, Ts = c.D2 + (c.D3 || 0) * P, A2 = c.A2t + (c.D3 || 0) * P;
  let dT = T - Ts; const den = A2 + dT;
  if (den < 5) dT = 5 - A2;                               // keep the WLF law finite just above the glass-like singularity
  const arg = -c.A1 * dT / (A2 + dT);
  return c.D1 * Math.exp(Math.min(arg, 60));
}

/** Viscosity [Pa s] at shear rate gdot [1/s]. model: 'crossWLF' (default) | 'powerlaw' | 'newtonian'. */
export function viscosity(m, T, gdot, P = 0, model = 'crossWLF') {
  if (m.visc) return m.visc.type === 'newtonian' ? m.visc.eta : m.visc.K * Math.pow(Math.max(gdot, 1e-12), m.visc.n - 1);
  const eta0 = zeroShearViscosity(m, T, P), c = m.crossWLF;
  if (model === 'newtonian') return eta0;
  const x = eta0 * Math.max(gdot, 1e-12) / c.tauStar;
  if (model === 'powerlaw') return eta0 * Math.pow(x, c.n - 1);
  return eta0 / (1 + Math.pow(x, 1 - c.n));
}

/**
 * Shear rate [1/s] that carries shear stress tau [Pa] (inverse of tau = eta(gdot) gdot; the law is monotone). Also writes the log slope s = dln(gdot)/dln(tau) to
 * out[1] when an out array is given (out[0] = gdot). Cross model: with x = eta0 gdot / tauStar and a = 1 - n, tau/tauStar = x / (1 + x^a); solved in u = ln x by Newton
 * (the function u - ln(y) - ln(1 + e^(a u)) is smooth and nearly linear), s = 1 / (1 - a x^a / (1 + x^a)).
 */
export function shearRateFromStress(m, T, P, tau, model = 'crossWLF', out = null) {
  const set = (g, s) => { if (out) { out[0] = g; out[1] = s; } return g; };
  if (!(tau > 0)) return set(0, 1);
  if (m.visc) return m.visc.type === 'newtonian' ? set(tau / m.visc.eta, 1) : set(Math.pow(tau / m.visc.K, 1 / m.visc.n), 1 / m.visc.n);
  const eta0 = zeroShearViscosity(m, T, P), c = m.crossWLF, n = c.n, a = 1 - n;
  if (model === 'newtonian') return set(tau / eta0, 1);
  if (model === 'powerlaw') return set(Math.pow(tau / (Math.pow(eta0, n) * Math.pow(c.tauStar, 1 - n)), 1 / n), 1 / n);
  const y = tau / c.tauStar, ly = Math.log(y);
  if (a < 1e-9) return set(2 * y * c.tauStar / eta0, 1);
  let u = ly, sg = 0;
  for (let it = 0; it < 40; it++) {
    const ea = Math.exp(Math.min(a * u, 600));
    sg = ea / (1 + ea);
    const g = u - ly - Math.log1p(ea), du = g / (1 - a * sg);
    u -= du;
    if (Math.abs(du) < 1e-11) break;
  }
  const ea = Math.exp(Math.min(a * u, 600)); sg = ea / (1 + ea);
  return set(Math.exp(u) * c.tauStar / eta0, 1 / (1 - a * sg));
}

// ------------------------------------------------------------------ pvT (two-domain modified Tait)

/** Transition temperature [K] at pressure P [Pa]: Tt = b5 + b6 P. */
export const transitionTemp = (m, P = 0) => m.pvT.b5 + m.pvT.b6 * P;

/** Specific volume [m3/kg] at T [K], P [Pa]. */
export function specificVolume(m, T, P = 0) {
  const p = m.pvT;
  if (p.model === 'const') return p.b1m;
  if (p.model === 'ideal') return T > p.b5 ? p.b1m + p.b2m * (T - p.b5) : p.b1s + p.b2s * (T - p.b5);   // thermal expansion only, no pressure dependence
  if (P < 0) P = 0;
  const dT = T - p.b5;
  if (T > p.b5 + p.b6 * P) {
    const v0 = p.b1m + p.b2m * dT, B = p.b3m * Math.exp(-p.b4m * dT);
    return v0 * (1 - TAIT_C * Math.log(1 + P / B));
  }
  const v0 = p.b1s + p.b2s * dT, B = p.b3s * Math.exp(-p.b4s * dT);
  const vt = p.b7 ? p.b7 * Math.exp(p.b8 * dT - p.b9 * P) : 0;
  return v0 * (1 - TAIT_C * Math.log(1 + P / B)) + vt;
}
export const density = (m, T, P = 0) => 1 / specificVolume(m, T, P);
/** The material with its pvT law switched to 'tait' (the full two-domain law, default), 'ideal' (thermal expansion only) or 'const' (constant melt density). */
export const withPvtModel = (m, model) => (!model || model === 'tait' ? m : { ...m, pvT: { ...m.pvT, model } });
/** Volumetric thermal expansion (1/v) dv/dT [1/K] (central difference). */
export function expansionVol(m, T, P = 0) { const h = 0.5; return (specificVolume(m, T + h, P) - specificVolume(m, T - h, P)) / (2 * h * specificVolume(m, T, P)); }
/** Isothermal compressibility -(1/v) dv/dP [1/Pa] (central difference). */
export function compressibility(m, T, P = 0) { const h = Math.max(1e5, 0.01 * P); const p0 = Math.max(P, h); return -(specificVolume(m, T, p0 + h) - specificVolume(m, T, p0 - h)) / (2 * h * specificVolume(m, T, p0)); }

// ------------------------------------------------------------------ the typical grade table

// [id, name, family, semiCrystalline, Tmelt C, Tmold C, Tejection C, Ttransition C, n, tauStar Pa, eta0 at Tmelt Pa s, D2 K, A1,
//  rho23 kg/m3, rhoMelt (at Tmelt) kg/m3, cp melt J/kgK, k melt W/mK, E MPa, nu, alpha lin 1/K, extras]
const GF = (mass, aspect) => ({ fiber: { massFraction: mass, aspect, ci: 0.01, note: 'typical glass fiber; orientation by the fiber lane' } });
const G = [
  ['pp-homo-12', 'PP homopolymer, MFR 12 (typical)', 'PP', 1, 230, 40, 90, 120, 0.27, 2.5e4, 450, 263.15, 26, 905, 745, 2800, 0.17, 1500, 0.42, 1.0e-4],
  ['pp-homo-3', 'PP homopolymer, MFR 3 (typical)', 'PP', 1, 235, 40, 95, 122, 0.30, 2.0e4, 2200, 263.15, 26, 905, 742, 2800, 0.17, 1600, 0.42, 1.0e-4],
  ['pp-copo-20', 'PP impact copolymer, MFR 20 (typical)', 'PP', 1, 225, 35, 85, 115, 0.26, 2.5e4, 350, 263.15, 26, 900, 745, 2800, 0.17, 1100, 0.42, 1.1e-4],
  ['pp-copo-60', 'PP copolymer, high flow, MFR 60 (typical)', 'PP', 1, 215, 35, 85, 115, 0.22, 2.0e4, 100, 263.15, 26, 900, 750, 2800, 0.17, 1200, 0.42, 1.1e-4],
  ['pp-gf30', 'PP, 30 % glass fiber (typical)', 'PP', 1, 250, 55, 100, 125, 0.20, 1.5e4, 700, 263.15, 26, 1120, 960, 2300, 0.30, 6500, 0.38, 4.0e-5, GF(0.30, 20)],
  ['pp-t20', 'PP, 20 % talc (typical)', 'PP', 1, 235, 45, 95, 122, 0.25, 2.2e4, 500, 263.15, 26, 1040, 870, 2300, 0.22, 3000, 0.40, 7.0e-5],
  ['hdpe-8', 'HDPE injection grade, MI 8 (typical)', 'PE', 1, 220, 30, 75, 117, 0.35, 1.2e5, 700, 263.15, 26, 955, 748, 2700, 0.22, 1000, 0.42, 1.2e-4],
  ['hdpe-20', 'HDPE high flow, MI 20 (typical)', 'PE', 1, 210, 30, 70, 117, 0.40, 1.0e5, 250, 263.15, 26, 955, 755, 2700, 0.22, 1100, 0.42, 1.2e-4],
  ['ldpe-20', 'LDPE, MI 20 (typical)', 'PE', 1, 200, 30, 60, 95, 0.40, 5.0e4, 600, 263.15, 26, 920, 785, 2600, 0.20, 250, 0.45, 2.0e-4],
  ['lldpe-12', 'LLDPE, MI 12 (typical)', 'PE', 1, 210, 30, 65, 100, 0.38, 6.0e4, 700, 263.15, 26, 920, 780, 2600, 0.20, 400, 0.45, 1.8e-4],
  ['ps-gp', 'PS general purpose (typical)', 'PS', 0, 220, 40, 80, 100, 0.26, 1.0e5, 1800, 373.15, 30, 1050, 965, 2100, 0.14, 3200, 0.35, 7.0e-5],
  ['hips', 'HIPS (typical)', 'PS', 0, 215, 40, 75, 95, 0.24, 1.0e5, 1500, 373.15, 30, 1040, 950, 2100, 0.15, 2000, 0.38, 8.0e-5],
  ['abs', 'ABS general purpose (typical)', 'ABS', 0, 235, 60, 85, 105, 0.23, 1.8e5, 2600, 373.15, 30, 1050, 950, 2300, 0.18, 2300, 0.39, 8.5e-5],
  ['asa', 'ASA (typical)', 'ABS', 0, 240, 60, 90, 105, 0.23, 1.8e5, 2400, 373.15, 30, 1070, 960, 2300, 0.18, 2200, 0.39, 9.0e-5],
  ['pc-lf', 'PC high flow, MFR 20 (typical)', 'PC', 0, 290, 80, 125, 145, 0.18, 2.5e5, 600, 417.15, 32, 1200, 1065, 2150, 0.22, 2350, 0.37, 6.5e-5],
  ['pc-m', 'PC medium flow, MFR 10 (typical)', 'PC', 0, 300, 85, 125, 147, 0.19, 2.5e5, 1700, 417.15, 32, 1200, 1060, 2150, 0.22, 2350, 0.37, 6.5e-5],
  ['pc-gf20', 'PC, 20 % glass fiber (typical)', 'PC', 0, 305, 95, 135, 147, 0.17, 2.0e5, 2200, 417.15, 32, 1350, 1210, 1900, 0.28, 5700, 0.36, 3.5e-5, GF(0.20, 20)],
  ['pc-abs', 'PC/ABS blend (typical)', 'PC/ABS', 0, 265, 70, 100, 118, 0.22, 1.5e5, 1400, 395.15, 30, 1130, 1010, 2200, 0.20, 2500, 0.38, 7.0e-5],
  ['pa6', 'PA6, dry as molded (typical)', 'PA', 1, 270, 80, 140, 185, 0.45, 2.0e4, 180, 313.15, 30, 1140, 990, 2900, 0.23, 3000, 0.39, 8.0e-5],
  ['pa66', 'PA66, dry as molded (typical)', 'PA', 1, 290, 80, 160, 225, 0.45, 2.0e4, 130, 323.15, 30, 1140, 980, 3000, 0.23, 3100, 0.39, 8.0e-5],
  ['pa6-gf15', 'PA6, 15 % glass fiber (typical)', 'PA', 1, 275, 80, 150, 187, 0.38, 3.0e4, 260, 313.15, 30, 1230, 1070, 2500, 0.26, 5500, 0.38, 5.0e-5, GF(0.15, 20)],
  ['pa6-gf30', 'PA6, 30 % glass fiber (typical)', 'PA', 1, 280, 85, 160, 188, 0.35, 3.0e4, 350, 313.15, 30, 1360, 1180, 2300, 0.30, 9500, 0.37, 3.0e-5, GF(0.30, 20)],
  ['pa66-gf30', 'PA66, 30 % glass fiber (typical)', 'PA', 1, 295, 85, 170, 228, 0.35, 3.0e4, 280, 323.15, 30, 1370, 1190, 2300, 0.30, 10000, 0.37, 3.0e-5, GF(0.30, 20)],
  ['pa12', 'PA12 (typical)', 'PA', 1, 235, 60, 110, 140, 0.40, 3.0e4, 200, 273.15, 28, 1010, 890, 2800, 0.22, 1400, 0.40, 1.0e-4],
  ['pbt', 'PBT unfilled (typical)', 'PBT', 1, 255, 70, 140, 190, 0.38, 3.0e4, 220, 323.15, 30, 1310, 1130, 2100, 0.21, 2600, 0.38, 8.0e-5],
  ['pbt-gf15', 'PBT, 15 % glass fiber (typical)', 'PBT', 1, 255, 75, 145, 192, 0.34, 3.0e4, 320, 323.15, 30, 1420, 1220, 1900, 0.25, 6000, 0.37, 5.0e-5, GF(0.15, 20)],
  ['pbt-gf30', 'PBT, 30 % glass fiber (typical)', 'PBT', 1, 260, 80, 150, 195, 0.32, 3.0e4, 450, 323.15, 30, 1530, 1330, 1800, 0.28, 9500, 0.36, 3.0e-5, GF(0.30, 20)],
  ['pet', 'PET molding grade (typical)', 'PET', 1, 280, 120, 130, 165, 0.35, 3.0e4, 400, 343.15, 30, 1340, 1150, 2200, 0.22, 2800, 0.38, 7.0e-5],
  ['pom', 'POM copolymer (typical)', 'POM', 1, 200, 90, 140, 145, 0.40, 4.0e4, 400, 263.15, 26, 1410, 1180, 2500, 0.20, 2800, 0.35, 1.1e-4],
  ['pmma', 'PMMA molding grade (typical)', 'PMMA', 0, 235, 70, 90, 105, 0.22, 1.0e5, 2000, 373.15, 30, 1180, 1060, 2200, 0.19, 3100, 0.37, 7.0e-5],
  ['san', 'SAN (typical)', 'SAN', 0, 230, 60, 90, 108, 0.24, 1.2e5, 1800, 373.15, 30, 1080, 970, 2200, 0.17, 3700, 0.37, 7.0e-5],
  ['pps-gf40', 'PPS, 40 % glass fiber (typical)', 'PPS', 1, 320, 140, 200, 235, 0.45, 3.0e4, 250, 343.15, 30, 1650, 1450, 1900, 0.35, 14000, 0.35, 2.0e-5, GF(0.40, 20)],
  ['peek', 'PEEK unfilled (typical)', 'PEEK', 1, 385, 180, 250, 290, 0.35, 5.0e4, 350, 413.15, 30, 1300, 1180, 2300, 0.25, 3600, 0.38, 5.0e-5],
  ['tpu-85a', 'TPU, Shore 85A (typical)', 'TPU', 0, 205, 30, 60, 50, 0.35, 5.0e4, 600, 253.15, 28, 1200, 1080, 2100, 0.20, 25, 0.48, 1.5e-4],
  ['sebs-tpe', 'SEBS-based TPE (typical)', 'TPE', 0, 200, 30, 45, 30, 0.30, 4.0e4, 400, 243.15, 28, 900, 790, 2300, 0.18, 30, 0.48, 1.8e-4],
  ['pvc-rigid', 'PVC rigid (typical)', 'PVC', 0, 185, 40, 70, 80, 0.30, 1.5e5, 5000, 343.15, 30, 1400, 1250, 1800, 0.17, 3000, 0.38, 7.0e-5],
  ['ppe-ps', 'PPE/PS blend (typical)', 'PPE', 0, 270, 80, 110, 130, 0.20, 1.5e5, 2500, 393.15, 32, 1060, 970, 2200, 0.18, 2500, 0.38, 6.0e-5],
  ['pei', 'PEI (typical)', 'PEI', 0, 380, 140, 190, 217, 0.20, 2.0e5, 2500, 483.15, 32, 1270, 1130, 2000, 0.22, 3300, 0.36, 5.6e-5],
  ['psu', 'PSU (typical)', 'PSU', 0, 360, 140, 170, 185, 0.20, 2.0e5, 2500, 453.15, 32, 1240, 1100, 2000, 0.22, 2500, 0.37, 5.6e-5],
  ['pla', 'PLA molding grade (typical)', 'PLA', 0, 205, 25, 55, 60, 0.30, 5.0e4, 800, 323.15, 30, 1240, 1100, 2150, 0.19, 3500, 0.36, 6.8e-5],
];

const A2T = 51.6;
function buildGrade(r) {
  const [id, name, family, semi, Tmc, Tmoc, Tejc, Ttc, n, tauStar, eta0, D2, A1, rho23, rhoM, cpM, kM, EMPa, nu, alpha, extras = {}] = r;
  const Tmelt = Tmc + C2K, b5 = Ttc + C2K, T23 = 296.15;
  const dm = Tmelt - D2, D1 = eta0 / Math.exp(-A1 * dm / (A2T + dm));
  // melt Tait: matches rhoMelt at Tmelt, P = 0. volumetric melt expansion typical 6e-4 (amorphous) / 8e-4 (semi-crystalline) per K
  const am = semi ? 8.0e-4 : 6.0e-4;
  const b1m = 1 / (rhoM * (1 + am * (Tmelt - b5))), b2m = am * b1m;
  const b3m = semi ? 1.1e8 : 1.7e8, b4m = semi ? 6.0e-3 : 4.5e-3;
  const b3s = 1.5 * b3m, b4s = 0.6 * b4m, b8 = 0.14, b9 = 2.0e-8, b6 = 3.0e-7;
  const x23 = T23 - b5, v23 = 1 / rho23;
  let b1s, b2s, b7 = 0;
  if (semi) {
    b2s = 0.35 * b2m;
    // continuity at Tt: b1s + b7 = b1m; room temperature: b1s + b2s x23 + b7 exp(b8 x23) = v23
    b7 = (v23 - b1m - b2s * x23) / (Math.exp(b8 * x23) - 1);
    if (!(b7 > 0)) { b7 = 0.02 * b1m; b2s = (v23 - (b1m - b7) - b7 * Math.exp(b8 * x23)) / x23; }
    b1s = b1m - b7;
  } else {
    b1s = b1m; b2s = (v23 - b1m) / x23;
  }
  const E = EMPa * 1e6, fibre = !!extras.fiber, Ef = E, Et = fibre ? 0.5 * E : E;
  return {
    id, name, family, kind: 'thermoplastic', provenance: 'typical', semiCrystalline: !!semi,
    note: 'Generic typical values from handbook-level data; not supplier-certified; replace with measured data for real work.',
    crossWLF: { n, tauStar, D1, D2, D3: 0, A1, A2t: A2T },
    pvT: { b1m, b2m, b3m, b4m, b1s, b2s, b3s, b4s, b5, b6, b7, b8: semi ? b8 : 0, b9: semi ? b9 : 0 },
    cp: [[T23, cpM * (semi ? 0.62 : 0.68)], [b5 - 15, cpM * (semi ? 0.75 : 0.78)], [b5 + 10, cpM * (semi ? 0.97 : 0.95)], [Tmelt + 60, cpM * 1.03]],
    k: [[T23, kM * (semi ? 1.45 : 1.12)], [b5 - 5, kM * (semi ? 1.25 : 1.08)], [b5 + 20, kM], [Tmelt + 60, kM * 0.97]],
    ejectionT: Tejc + C2K, noFlowT: b5 + 5, transitionT: b5, meltT: Tmelt, moldT: Tmoc + C2K,
    modulus: [[T23, Ef, Et, nu], [b5 - 5, 0.3 * Ef, 0.3 * Et, nu], [b5 + 15, 0.003 * Ef, 0.003 * Et, 0.49]],
    cte: { alpha1: alpha, alpha2: fibre ? 2.2 * alpha : alpha },
    shrinkage: { typicalVolFraction: semi ? 0.12 : 0.05, note: 'order of magnitude only; the pvT model gives the real number' },
    ...extras,
  };
}

const DB = new Map();
for (const r of [...G, ...BIO_ROWS]) { const m = buildGrade(r); if (BIO[m.id]) m.bio = BIO[m.id]; DB.set(m.id, m); }

/** The material with its zero-shear viscosity scaled by f (chain scission, degrade.js). f = 1 gives the material itself. */
export function withViscosityFactor(m, f) {
  if (!(f > 0) || f === 1) return m;
  if (m.visc) return { ...m, visc: m.visc.type === 'newtonian' ? { ...m.visc, eta: m.visc.eta * f } : { ...m.visc, K: m.visc.K * f } };
  return { ...m, crossWLF: { ...m.crossWLF, D1: m.crossWLF.D1 * f } };
}

export const listMaterials = () => [...DB.values()].map((m) => ({ id: m.id, name: m.name, family: m.family, provenance: m.provenance }));
export function getMaterial(id) { const m = DB.get(id); if (!m) throw new Error('unknown material ' + id); return JSON.parse(JSON.stringify(m)); }
/** Add or replace a user material (editable data). Needs id, crossWLF (or visc), pvT, cp, k, ejectionT, noFlowT. Marked provenance 'user' unless given. */
export function registerMaterial(def) {
  if (!def || !def.id) throw new Error('material needs an id');
  const m = JSON.parse(JSON.stringify(def)); if (!m.provenance) m.provenance = 'user'; if (!m.kind) m.kind = 'thermoplastic';
  DB.set(m.id, m); return m;
}
/** A deep copy with shallow-merged overrides per section (crossWLF, pvT merged key by key). */
export function cloneMaterial(id, over = {}, newId) {
  const m = getMaterial(id);
  for (const [k, v] of Object.entries(over)) m[k] = (v && typeof v === 'object' && !Array.isArray(v) && m[k] && typeof m[k] === 'object') ? { ...m[k], ...v } : v;
  m.id = newId || id + '-edit'; m.provenance = 'user'; DB.set(m.id, m); return m;
}

// ------------------------------------------------------------------ mold materials

/** Typical handbook values at room temperature (k W/mK, rho kg/m3, cp J/kgK, E Pa, alpha 1/K). Not supplier-certified. */
export const MOLD_MATERIALS = {
  'steel-p20': { id: 'steel-p20', name: 'Tool steel P20 (typical)', rho: 7850, cp: 460, k: 29, E: 205e9, nu: 0.29, alpha: 12.8e-6 },
  'steel-h13': { id: 'steel-h13', name: 'Tool steel H13 (typical)', rho: 7800, cp: 460, k: 24.5, E: 210e9, nu: 0.28, alpha: 11.5e-6 },
  'stainless-420': { id: 'stainless-420', name: 'Stainless 420 mold steel (typical)', rho: 7800, cp: 460, k: 22, E: 200e9, nu: 0.28, alpha: 10.3e-6 },
  'aluminum-7075': { id: 'aluminum-7075', name: 'Aluminum 7075-T6 (typical)', rho: 2810, cp: 960, k: 130, E: 71.7e9, nu: 0.33, alpha: 23.4e-6 },
  'aluminum-qc7': { id: 'aluminum-qc7', name: 'Aluminum mold plate (typical)', rho: 2800, cp: 960, k: 150, E: 71e9, nu: 0.33, alpha: 23.0e-6 },
  'beryllium-copper': { id: 'beryllium-copper', name: 'Beryllium copper C17200 (typical)', rho: 8250, cp: 400, k: 105, E: 131e9, nu: 0.30, alpha: 17.0e-6 },
  'copper-alloy': { id: 'copper-alloy', name: 'Copper alloy insert (typical)', rho: 8800, cp: 390, k: 240, E: 117e9, nu: 0.34, alpha: 16.5e-6 },
  'laminate-steel-copper': { id: 'laminate-steel-copper', name: 'Laminated steel and copper insert, orthotropic (typical)', rho: 8300, cp: 420, k: 45, kPrincipal: [60, 60, 15], E: 160e9, nu: 0.30, alpha: 14e-6 },
};
/** Other names that were in use (lanes wrote them independently); every reader resolves them to the canonical id above. */
export const MOLD_MATERIAL_ALIASES = { 'steel-420': 'stainless-420', 'aluminum-qc10': 'aluminum-qc7', 'copper': 'copper-alloy' };
export const canonicalMoldId = (id) => (typeof id === 'string' ? (MOLD_MATERIAL_ALIASES[id] || id) : id);
export const listMoldMaterials = () => Object.values(MOLD_MATERIALS).map((m) => ({ id: m.id, name: m.name }));
export function getMoldMaterial(id) {
  const m = typeof id === 'object' && id ? id : MOLD_MATERIALS[canonicalMoldId(id)];
  if (!m) throw new Error('unknown mold material ' + id);
  return JSON.parse(JSON.stringify(m));
}
/**
 * An insert whose conductivity differs by direction (e.g. a layered or graphite-like block): def = { id, base, k: [kx, ky, kz], axes?: [[3],[3],[3]] }
 * axes are the insert's principal directions in the mold frame (default identity, rows unit vectors). Returns a mold material with orthotropic:true and
 * kTensor (3x3 row-major, mold frame) = sum_i k_i a_i a_i^T. Other properties come from base (a MOLD_MATERIALS id or a record), overridable in def.
 */
export function orthotropicInsert(def) {
  const base = getMoldMaterial(def.base || 'steel-p20'), ax = def.axes || [[1, 0, 0], [0, 1, 0], [0, 0, 1]], kk = def.k;
  const nrm = ax.map((a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; });
  const T = new Array(9).fill(0);
  for (let i = 0; i < 3; i++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) T[3 * r + c] += kk[i] * nrm[i][r] * nrm[i][c];
  const { base: _b, k: _k, axes: _a, id, name, ...rest } = def;
  return { ...base, ...rest, id: id || base.id + '-orthotropic', name: name || base.name + ' insert (orthotropic)', orthotropic: true, kPrincipal: kk.slice(), axes: nrm, kTensor: T, k: (kk[0] + kk[1] + kk[2]) / 3 };
}
/** Conductivity of a mold material along unit direction d (isotropic: k; orthotropic: d^T K d). */
export function conductivityAlong(m, d) {
  if (!m.kTensor) return m.k;
  const l = Math.hypot(d[0], d[1], d[2]) || 1, u = [d[0] / l, d[1] / l, d[2] / l], K = m.kTensor; let s = 0;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) s += u[r] * K[3 * r + c] * u[c];
  return s;
}
/** Thermal effusivity sqrt(k rho cp) [W s^0.5 / (m2 K)]. */
export const effusivity = (m, k = m.k) => Math.sqrt(k * m.rho * m.cp);
/** Contact temperature of two semi-infinite bodies (melt at T1, mold at T2): (e1 T1 + e2 T2)/(e1 + e2). */
export function contactTemperature(T1, e1, T2, e2) { return (e1 * T1 + e2 * T2) / (e1 + e2); }
