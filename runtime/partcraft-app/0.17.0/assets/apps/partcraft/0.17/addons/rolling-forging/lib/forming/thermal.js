/* SPDX-License-Identifier: Apache-2.0 */
/**
 * thermal.js - heating, cooling, contact chill, deformation heat and scale of the Rolling and Forging add-on (lane A). DOM-free, own code, SI
 * (K, s, m, W). Methods: surface flux q = h (T - Tinf) + eps sigma (T^4 - Tinf^4), or q = hc (T - Ttool) in contact; lumped body; 1-D transient
 * conduction (slab or cylinder) on vertex-centered finite volumes, Crank-Nicolson with the radiation linearized each step and the heat capacity
 * taken from the enthalpy change of each step [Carslaw, Jaeger 1959; Incropera, DeWitt ch. 5]; parabolic scale growth [Kofstad 1988].
 *
 * Modeling choices: a workpiece is one 1-D body: round sections as a cylinder of radius 2 A / P, sections wider than 2.5 : 1 as a slab of half
 * the thickness. Die and roll contact cover a share of the surface (default 0.5: two faces), the rest is in air. Deformation heat is added evenly.
 * Heat transfer coefficients (air 15, die 10000, roll 20000 W/m2/K) and scale constants are typical values from memory (partial).
 */
import { C2K, RGAS, tableAt, rhoAt, cpAt, kAt, adiabaticRise } from './materials.js';

export const SIGMA_SB = 5.670374419e-8;
export const DEFAULTS = { ambient: 293.15, hAir: 15, hcDie: 10000, hcRoll: 20000, contactFraction: 0.5, beta: 0.9, dTol: 20, nodes: 21, inductionOver: 30 };
const PBR = 1.7;                                            // oxide volume / metal volume (FeO, typical)

/** Heat flux leaving the surface [W/m2] at surface temperature T and its slope dq/dT. env: {Tinf,h,eps} | {Ttool,hc}, + qin (W/m2 put in), or {parts:[{w, env}]}. */
function flux(T, env) {
  if (env.parts) {
    let q = 0, s = 0;
    for (const p of env.parts) { const f = flux(T, p.env); q += p.w * f[0]; s += p.w * f[1]; }
    return [q, s];
  }
  if (env.Ttool !== undefined) return [env.hc * (T - env.Ttool), env.hc];
  const h = env.h || 0, e = (env.eps || 0) * SIGMA_SB, Ti = env.Tinf || 0;
  return [h * (T - Ti) + e * (T ** 4 - Ti ** 4) - (env.qin || 0), h + 4 * e * T ** 3];
}
export const surfaceFlux = (T, env) => flux(T, env)[0];

/** Lumped body (Biot < 0.1): rho cp V dT/dt = -A q. Runge-Kutta 4 with its own substeps. o = { rho, cp, V, A } (numbers). */
export function lumpedStep(T, dt, { rho, cp, V, A }, env) {
  const c = A / (rho * cp * V), f = (x) => -c * surfaceFlux(x, env);
  let t = 0, guard = 0;
  while (t < dt && guard++ < 1e6) {
    const rate = c * Math.abs(flux(T, env)[1]);
    const h = Math.min(dt - t, rate > 0 ? 0.05 / rate : dt);
    const k1 = f(T), k2 = f(T + 0.5 * h * k1), k3 = f(T + 0.5 * h * k2), k4 = f(T + h * k3);
    T += h * (k1 + 2 * k2 + 2 * k3 + k4) / 6;
    t += h;
  }
  return T;
}

// ------------------------------------------------------------------ 1-D conduction

/** Enthalpy [J/kg] from the cp table (exact integral of the piecewise-linear table, zero at 0 K with cp held below the first row). */
function enthalpy(cp, T) {
  if (typeof cp === 'number') return cp * T;
  if (T <= cp[0][0]) return cp[0][1] * T;
  let H = cp[0][1] * cp[0][0], i = 1;
  for (; i < cp.length && cp[i][0] <= T; i++) H += 0.5 * (cp[i][1] + cp[i - 1][1]) * (cp[i][0] - cp[i - 1][0]);
  const a = cp[i - 1];
  return H + 0.5 * (a[1] + tableAt(cp, T)) * (T - a[0]);
}
const massDensity = (mat) => rhoAt(mat, 293.15);           // mass is conserved: one density for the fixed 1-D grid

export function newState(geom, R, n, T0) { return { geom, R, T: new Float64Array(n).fill(T0), out: 0, gen: 0 }; }

/** Volume and face weights of the nodes (per radian and unit length for a cylinder, per unit area for a slab). */
function grid(geom, R, n) {
  const dr = R / (n - 1), V = new Float64Array(n), G = new Float64Array(n - 1), cyl = geom === 'cyl';
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, (i - 0.5) * dr), b = Math.min(R, (i + 0.5) * dr);
    V[i] = cyl ? 0.5 * (b * b - a * a) : b - a;
    if (i < n - 1) G[i] = (cyl ? (i + 0.5) * dr : 1) / dr;
  }
  return { dr, V, G, As: cyl ? R : 1 };
}
export function meanT(state) {
  const { V } = grid(state.geom, state.R, state.T.length);
  let s = 0, v = 0;
  for (let i = 0; i < V.length; i++) { s += V[i] * state.T[i]; v += V[i]; }
  return s / v;
}
export const surfT = (state) => state.T[state.T.length - 1];
export const coreT = (state) => state.T[0];
/** Volume-average enthalpy [J/m3] of a state (for energy balances). */
export function heatContent(state, mat) {
  const { V } = grid(state.geom, state.R, state.T.length);
  let s = 0, v = 0;
  for (let i = 0; i < V.length; i++) { s += V[i] * enthalpy(mat.cp, state.T[i]); v += V[i]; }
  return massDensity(mat) * s / v;
}

/**
 * Advances a state by dt seconds. state = { geom: 'slab'|'cyl', R (half thickness or radius), T: Float64Array(n) core to surface }.
 * Returns a new state; .out = heat that left through the surface [J/m2] since newState, .gen is carried over.
 */
export function conduct1d(state, dt, mat, env) {
  const n = state.T.length, { dr, V, G, As } = grid(state.geom, state.R, n), rho = massDensity(mat);
  const T = Float64Array.from(state.T);
  let out = state.out || 0;
  const res = () => ({ geom: state.geom, R: state.R, T, out, gen: state.gen || 0 });
  if (!(dt > 0)) return res();
  const alpha = kAt(mat, T[0]) / (rho * cpAt(mat, T[0]));
  // small steps at the start (the surface jumps), larger ones later
  const big = Math.max(4 * dr * dr / alpha, dt / 4000);
  const a = new Float64Array(n), b = new Float64Array(n), c = new Float64Array(n), d = new Float64Array(n), C = new Float64Array(n), Tn = new Float64Array(n), k = new Float64Array(n - 1);
  let t = 0, h = Math.min(big, 0.25 * dr * dr / alpha);
  while (t < dt * (1 - 1e-12)) {
    const step = Math.min(h, dt - t);
    for (let i = 0; i < n - 1; i++) k[i] = G[i] * kAt(mat, 0.5 * (T[i] + T[i + 1]));
    const [q, s] = flux(T[n - 1], env);
    for (let i = 0; i < n; i++) C[i] = cpAt(mat, T[i]);
    for (let it = 0; it < 4; it++) {
      for (let i = 0; i < n; i++) {
        const m = rho * C[i] * V[i] / step, kl = i ? k[i - 1] : 0, kr = i < n - 1 ? k[i] : 0;
        a[i] = -0.5 * kl; c[i] = -0.5 * kr; b[i] = m + 0.5 * (kl + kr);
        d[i] = m * T[i] - 0.5 * (kl + kr) * T[i] + (i ? 0.5 * kl * T[i - 1] : 0) + (i < n - 1 ? 0.5 * kr * T[i + 1] : 0);
      }
      b[n - 1] += 0.5 * s * As;
      d[n - 1] += As * (0.5 * s * T[n - 1] - q);
      for (let i = 1; i < n; i++) { const w = a[i] / b[i - 1]; b[i] -= w * c[i - 1]; d[i] -= w * d[i - 1]; }
      Tn[n - 1] = d[n - 1] / b[n - 1];
      for (let i = n - 2; i >= 0; i--) Tn[i] = (d[i] - c[i] * Tn[i + 1]) / b[i];
      let change = 0;
      for (let i = 0; i < n; i++) {
        const dT = Tn[i] - T[i];
        const cNew = Math.abs(dT) > 1e-3 ? (enthalpy(mat.cp, Tn[i]) - enthalpy(mat.cp, T[i])) / dT : cpAt(mat, T[i]);
        change = Math.max(change, Math.abs(cNew - C[i]) / C[i]);
        if (it < 3) C[i] = 0.5 * (C[i] + cNew);
      }
      if (change < 2e-3) break;
    }
    out += step * (q + 0.5 * s * (Tn[n - 1] - T[n - 1]));
    T.set(Tn);
    t += step;
    h = Math.min(big, h * 1.25);
  }
  return res();
}

// ------------------------------------------------------------------ shapes, furnace, steps

/** Surface area and volume of a Shape. */
function areaOf(shape) {
  const a = shape.a, b = shape.b || a, round = shape.kind === 'round';
  const sec = shape.area || (round ? Math.PI * a * a / 4 : a * b);
  const perim = shape.perim || (round ? Math.PI * a : 2 * (a + b));
  const length = shape.length || (shape.volume ? shape.volume / sec : 0);
  return { sec, perim, length, A: perim * length + 2 * sec, V: shape.volume || sec * length };
}
/** The 1-D body that stands for a section. */
export function body1d(shape) {
  const a = shape.a, b = shape.b || a, { sec, perim } = areaOf(shape);
  if (Math.max(a, b) >= 2.5 * Math.min(a, b)) return { geom: 'slab', R: Math.min(a, b) / 2 };
  return { geom: 'cyl', R: 2 * sec / perim };
}

/**
 * Time in the furnace until the core reaches target - dTol, starting from T0 (default ambient).
 * furnace = { kind: 'gas'|'electric'|'induction', T [K], eps, h, power [W/m2] }. Induction puts the power into the surface and holds it at target + 30 K.
 * opts = { T0, ambient, n, maxTime }. → { time, state, reached }; time is null when the furnace can never get there.
 */
export function heatUp(shape, mat, furnace, target, dTol = DEFAULTS.dTol, opts = {}) {
  const amb = opts.ambient ?? DEFAULTS.ambient, T0 = opts.T0 ?? amb, max = opts.maxTime ?? 2e5;
  const { geom, R } = body1d(shape), want = target - dTol, ind = furnace.kind === 'induction';
  let state = newState(geom, R, opts.n || DEFAULTS.nodes, T0), t = 0;
  if (coreT(state) >= want) return { time: 0, state, reached: true };
  if (!ind && !(furnace.T > want)) return { time: null, state, reached: false };
  if (ind && !(furnace.power > 0)) return { time: null, state, reached: false };
  const env = ind ? { Tinf: amb, h: DEFAULTS.hAir, eps: mat.eps, qin: furnace.power } : { Tinf: furnace.T, h: furnace.h ?? 25, eps: furnace.eps ?? mat.eps };
  const limit = target + DEFAULTS.inductionOver;
  const tau = R * R * massDensity(mat) * cpAt(mat, T0) / kAt(mat, T0);
  while (t < max) {
    let dt = Math.max(tau / 200, t / 100, 1e-3), e = env;
    if (ind) {
      dt = Math.min(dt, Math.max(tau / 200, 1e-3));
      if (surfT(state) >= limit - 1) e = { Ttool: limit, hc: 5e4 };
    }
    const next = conduct1d(state, dt, mat, e);
    if (coreT(next) >= want) {
      const f = (want - coreT(state)) / (coreT(next) - coreT(state));
      return { time: t + f * dt, state: conduct1d(state, f * dt, mat, e), reached: true };
    }
    state = next; t += dt;
  }
  return { time: null, state, reached: false };
}

/**
 * One timeline Step: kind 'heat'|'reheat' = furnace; 'pass' = roll contact then air; 'hit' = die contact then air; anything else = air.
 * step = { kind, dt, contact? (s), contactFraction?, phi?, sigma?, shape? }. job = { heat, forging, rolling, solver } (SI), all optional.
 * Deformation heat (beta sigma phi / rho cp) is added evenly before the chill. A new shape keeps the profile on the new radius.
 */
export function stepThermal(state, step, mat, job = {}) {
  const sv = job.solver || {}, heat = job.heat || {};
  const amb = heat.ambient ?? DEFAULTS.ambient;
  const body = step.shape && step.shape.a > 0 ? body1d(step.shape) : state;
  let s = { geom: body.geom, R: body.R, T: Float64Array.from(state.T), out: state.out || 0, gen: state.gen || 0 };
  const dt = step.dt > 0 ? step.dt : 0;
  const air = { Tinf: amb, h: sv.hAir ?? DEFAULTS.hAir, eps: mat.eps };
  if (step.kind === 'heat' || step.kind === 'reheat') {
    const f = heat.furnace || {};
    const env = f.kind === 'induction' ? { ...air, qin: f.power || 0 } : { Tinf: f.T ?? amb, h: f.h ?? 25, eps: f.eps ?? mat.eps };
    return conduct1d(s, dt, mat, env);
  }
  const work = step.kind === 'pass' || step.kind === 'hit';
  if (work && step.sigma > 0 && step.phi) {
    const beta = sv.beta ?? DEFAULTS.beta;
    let gen = 0;
    const before = heatContent(s, mat);
    for (let i = 0; i < s.T.length; i++) s.T[i] += adiabaticRise(mat, step.sigma, Math.abs(step.phi), s.T[i], beta);
    gen = heatContent(s, mat) - before;
    s.gen += gen;
  }
  let tc = 0;
  if (work) tc = Math.min(dt, Math.max(0, step.contact || 0));
  if (tc > 0) {
    const isRoll = step.kind === 'pass';
    const Ttool = (isRoll ? job.rolling?.mill?.rollT : job.forging?.dies?.T) ?? amb;
    const hc = (isRoll ? sv.hcRoll : sv.hcDie) ?? (isRoll ? DEFAULTS.hcRoll : DEFAULTS.hcDie);
    const w = step.contactFraction ?? sv.contactFraction ?? DEFAULTS.contactFraction;
    s = conduct1d(s, tc, mat, { parts: [{ w, env: { Ttool, hc } }, { w: 1 - w, env: air }] });
  }
  return conduct1d(s, dt - tc, mat, air);
}

/**
 * Metal lost to scale in one heat. model: 'percent' | 'parabolic' or { model, pct } (pct overrides the grade's percent).
 * → { fraction (of the mass), thickness (of the oxide, m) }. A grade without scale data (non-ferrous) returns zero.
 */
export function scaleLoss(mat, furnace, T, time, shape, model = 'percent') {
  const o = typeof model === 'string' ? { model } : model || {};
  const sc = mat.scale, own = o.pct !== undefined && o.pct !== null;
  if (!sc && !own) return { fraction: 0, thickness: 0 };
  const g = areaOf(shape);
  if (!own && o.model === 'parabolic' && sc.k0 > 0) {
    const x = Math.sqrt(sc.k0 * Math.exp(-sc.Q / (RGAS * T)) * Math.max(0, time));
    return { fraction: Math.min(1, x / PBR * g.A / g.V), thickness: x };
  }
  const pct = own ? o.pct : sc.pct[furnace?.kind] ?? sc.pct.gas;
  const fraction = Math.max(0, pct) / 100;
  return { fraction, thickness: fraction * g.V / g.A * PBR };
}
export { C2K };
