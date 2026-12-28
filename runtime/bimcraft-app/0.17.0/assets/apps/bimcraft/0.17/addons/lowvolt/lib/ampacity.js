/* SPDX-License-Identifier: Apache-2.0 */
/**
 * ampacity.js — an ESTIMATE of a cable's current-carrying capacity from a heat balance, for a circuit that has no capacity table (DOM-free).
 * It is textbook physics with material constants. It is not the figure of any standard, no standard was read for it and none is copied.
 *
 * Per metre of cable, at the current where the conductor sits at the highest temperature of its insulation:
 *     n · I² · R(θmax)  =  (θmax − θs) / T_inside  =  q_out(θs)
 *   n          loaded cores (3 for a three-pole circuit, else 2, or the number typed)
 *   R(θmax)    resistance per metre of one conductor (cable.js rPerM; AC skin and proximity effect are left out: they matter only on large sizes,
 *              which is one reason for the safety factor)
 *   T_inside   thermal resistance from the conductors to the outer surface (K·m/W): each core's insulation as a cylinder wall ρ/(2π)·ln(dc/d),
 *              the n in parallel, then the sheath as one cylinder wall ρ/(2π)·ln(D/Db)
 *   q_out      free convection of a long horizontal cylinder, Churchill and Chu (1975, Int. J. Heat Mass Transfer 18, 1049-1053), plus radiation
 *              to large surroundings, ε·σ·π·D·(Ts⁴ − Ta⁴)
 *   conduit    a second air gap (conduction across the annulus only, k of still air: convection in the gap is left out, which is on the safe side,
 *              plus radiation between concentric cylinders), the conduit's wall, then the same free convection and radiation from the conduit
 * The answer is found by bisection on the surface temperature, so heat in equals heat out. It is then multiplied by SAFETY.
 *
 * Geometry is our own assumption (trayfill.js: conductor diameter from the area, insulation wall, sheath wall); a maker's outside diameter wins.
 * Thermal resistivities (K·m/W), typical ranges of polymer and engineering handbooks, the HIGH end taken, from memory and not read for this file:
 *   PVC 6.0 (thermal conductivity about 0.16-0.19 W/m·K); XLPE and EPR 3.5 (about 0.29-0.4 W/m·K, filled compounds); sheaths and conduit taken as PVC.
 * Air: Sutherland's law for viscosity and conductivity (F. M. White, Viscous Fluid Flow), ideal gas density.
 * Not covered: a buried cable, a cable in a wall or in insulation, sunlight, wind, other cables close by (that is the grouping factor, still the
 * person's figure).
 */
import { rPerM, INSULATION } from './cable.js';
import { estimateOdMm, packingFactor } from './trayfill.js';

/** The share of the balanced current that is offered. A check against remembered published free-air figures read the bare balance about 8 to 18 % high. */
export const SAFETY = 0.8;
export const THERMAL_RHO = { pvc: 6.0, xlpe: 3.5, sheath: 6.0 };
export const EMISSIVITY = 0.85;
const SIGMA = 5.670374419e-8, G = 9.80665, R_AIR = 287.05, CP = 1006, KELVIN = 273.15, P_AIR = 101325;

/** Dry air at T kelvin. */
function air(T) {
  const mu = 1.716e-5 * Math.pow(T / KELVIN, 1.5) * (KELVIN + 110.4) / (T + 110.4), k = 0.0241 * Math.pow(T / KELVIN, 1.5) * (KELVIN + 194) / (T + 194), rho = P_AIR / (R_AIR * T);
  return { mu, k, rho, nu: mu / rho, alpha: k / (rho * CP), Pr: mu * CP / k, beta: 1 / T };
}
/** Heat leaving 1 m of a horizontal cylinder of diameter D (m) with its surface at Ts, in still air at Ta (kelvin), W/m. */
export function surfaceLoss(D, Ts, Ta, eps = EMISSIVITY) {
  if (!(Ts > Ta)) return 0;
  const a = air((Ts + Ta) / 2), Ra = G * a.beta * (Ts - Ta) * D ** 3 / (a.nu * a.alpha);
  const Nu = (0.60 + 0.387 * Math.pow(Ra, 1 / 6) / Math.pow(1 + Math.pow(0.559 / a.Pr, 9 / 16), 8 / 27)) ** 2;
  return (Nu * a.k / D * (Ts - Ta) + eps * SIGMA * (Ts ** 4 - Ta ** 4)) * Math.PI * D;
}
const cyl = (rho, outer, inner) => rho / (2 * Math.PI) * Math.log(outer / inner);

/** The cable's cross-section as assumed: conductor, core and outside diameters (mm) and the loaded cores. */
export function geometry({ mm2, cores, loaded, odMm = null }) {
  const n = Math.max(1, Math.round(loaded)), total = Math.max(n, Math.round(cores || n));
  const d = 2 * Math.sqrt(mm2 / Math.PI), dc = d + 2 * (0.7 + 0.04 * d);
  const est = estimateOdMm(mm2, total), od = odMm > 0 ? odMm : est;
  const bundle = total === 1 ? dc : dc * packingFactor(total);
  return { d, dc, bundle: Math.min(bundle, od), od: Math.max(od, dc), n };
}

/** Why a cable of this installation cannot be estimated, or null. `method` is the free text a file may carry. */
export function notEstimated(method) {
  return /bur|ground|soil|earth|wall|insulat|duct.?bank|^d[12]?$|^a[12]$/i.test(String(method || '').trim()) ? 'buried' : null;
}

/**
 * The balance itself for one cable. → { ok, amps (bare balance, before SAFETY), surfaceC, heatW, outW, odMm } | { ok: false, why }
 * conduitMm: the inner diameter of the conduit the cable runs in, or null for free air / a tray. rho: thermal resistivities (tests).
 */
export function balance({ material = 'cu', insulation = 'pvc', mm2, loaded = 2, cores = null, odMm = null, ambientC = 30, conduitMm = null }) {
  if (!(mm2 > 0)) return { ok: false, why: 'nosize' };
  const max = (INSULATION[insulation] || INSULATION.pvc).maxC;
  if (!(ambientC < max)) return { ok: true, amps: 0, surfaceC: ambientC, heatW: 0, outW: 0, odMm: null };
  const g = geometry({ mm2, cores, loaded, odMm }), r = rPerM(material, mm2, max);
  const inside = cyl(THERMAL_RHO[insulation] || THERMAL_RHO.pvc, g.dc, g.d) / g.n + (g.od > g.bundle ? cyl(THERMAL_RHO.sheath, g.od, g.bundle) : 0);
  const Ta = ambientC + KELVIN, Tc = max + KELVIN, D = g.od / 1000;
  let out;   // W/m leaving the cable's surface at Ts
  if (conduitMm > 0) {
    const Di = Math.max(conduitMm, g.od * 1.05) / 1000, Do = Di + 0.004, wall = cyl(THERMAL_RHO.sheath, Do, Di);
    // the conduit's inner surface for a given heat q: its outer temperature from the air outside, then the wall
    const inner = (q) => { let lo = Ta, hi = Tc + 200; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (surfaceLoss(Do, m, Ta) > q) hi = m; else lo = m; } return lo + q * wall; };
    const gap = (Ts, Tw) => (Ts > Tw ? 2 * Math.PI * air((Ts + Tw) / 2).k * (Ts - Tw) / Math.log(Di / D) + SIGMA * Math.PI * D * (Ts ** 4 - Tw ** 4) / (1 / EMISSIVITY + (1 - EMISSIVITY) / EMISSIVITY * D / Di) : 0);
    out = (Ts) => { let lo = 0, hi = gap(Ts, Ta); for (let i = 0; i < 60; i++) { const q = (lo + hi) / 2; if (gap(Ts, inner(q)) > q) lo = q; else hi = q; } return lo; };
  } else out = (Ts) => surfaceLoss(D, Ts, Ta);
  // surface temperature: heat through the inside (falls with Ts) meets heat leaving (rises with Ts)
  let lo = Ta, hi = Tc;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if ((Tc - m) / inside > out(m)) lo = m; else hi = m; }
  const Ts = (lo + hi) / 2, heatW = (Tc - Ts) / inside, amps = Math.sqrt(heatW / (g.n * r));
  return { ok: true, amps, surfaceC: Ts - KELVIN, heatW, outW: out(Ts), odMm: g.od };
}

/**
 * The estimated capacity of a circuit's cable, in use for one cable: bare balance × SAFETY. The surrounding temperature is inside the balance, so no
 * temperature factor goes on top; grouping, other factors and cables in parallel are applied by the caller.
 * → { amps, surfaceC, why: null } | { amps: null, why }
 */
export function estimateAmps({ material, insulation, mm2, loaded, cores, odMm, ambientC, conduitMm, method }) {
  const why = notEstimated(method);
  if (why) return { amps: null, why };
  const b = balance({ material, insulation, mm2, loaded, cores, odMm, ambientC, conduitMm });
  return b.ok ? { amps: b.amps * SAFETY, surfaceC: b.surfaceC, why: null } : { amps: null, why: b.why };
}
