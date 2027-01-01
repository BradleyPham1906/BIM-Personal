/* SPDX-License-Identifier: Apache-2.0 */
/**
 * cooling.js — cooling channel circuits of the Injection Molding Simulation add-on (lane E2). Own float64 code from published
 * textbook correlations; DOM-free; SI inside (m, kg, s, Pa, K, W).
 *
 *   Coolant: water or a 50/50 glycol mix (typical handbook values, editable), or { rho, mu, k, cp } given outright.
 *   Flow:    Re = rho v D / mu.  Friction: laminar 64/Re; turbulent Haaland (1983) with wall roughness; a linear blend over 2300..4000.
 *   Heat:    laminar fully developed Nu = 3.66 (round, constant wall T; 4.86 in an annulus), turbulent Dittus-Boelter (1930,
 *            Nu = 0.023 Re^0.8 Pr^0.4, fluid heated) or Gnielinski (1976); a linear blend over 2300..4000. h = Nu k / Dh.
 *   Drop:    dp = (f L / Dh + sum K) rho v^2 / 2; bends K = 1.2 per 90 degrees of turn (drilled mitred corners), entrance 0.5, exit 1.0.
 *   Rise:    dT = Q / (m_dot cp).
 *   Kinds:   'channel' (plain bore), 'baffle' (a blade splits the bore: flow goes up one half and down the other, path counted twice),
 *            'bubbler' (inner tube of diameter 0.4 d: up the tube, back down the annulus).
 *   Layout:  a circuit is { id, path | branches: [{ path, d, kind }], d, kind, layout: 'series' | 'parallel', coolant: { type, T [K], flow [m3/s] } }.
 *            Series: one flow through every branch, drops add, the coolant warms along the way. Parallel: the flow splits so every
 *            branch has the same pressure drop; each branch warms by its own heat.
 *
 *   analyzeCircuit(circuit, heat) → { id, layout, flow, branches[], dp, Tin, Tout, warnings[] }   heat: W total or [W per branch]
 *   checkChannels(circuits, shell, opts) → { items[], perTri, coverage, warnings[] } distances channel→cavity wall, pitch, coverage
 *   run(job) → partial result { cool: { circuits[], channelCheck }, warnings } (no heat yet: the thermal solve adds it)
 */
export const NOTE = 'Predictions: your tool maker reviews the cooling layout before steel is cut.';
const PI = Math.PI;

/** Typical handbook coolant values (editable by giving { rho, mu, k, cp } in the job). T in K. */
export function fluidProps(coolant, T) {
  const c = coolant || {};
  if (c.rho && c.mu && c.k && c.cp) return { rho: c.rho, mu: c.mu, k: c.k, cp: c.cp, Pr: c.mu * c.cp / c.k };
  const Tc = T - 273.15, type = c.type || 'water';
  let rho, mu, k, cp;
  if (type === 'glycol50') {
    rho = 1088 - 0.62 * Tc - 0.0008 * Tc * Tc; cp = 3300 + 3.4 * Tc; k = 0.380 + 0.0006 * Tc;
    mu = 1.2e-3 * Math.exp(1930 * (1 / T - 1 / 313.15)) * 1.0;                               // about 3.5 mPa s at 20 C, 1.2 mPa s at 40 C
  } else {
    rho = 1000.6 - 0.0128 * Math.pow(Math.max(Tc, 0), 1.76);
    mu = 2.414e-5 * Math.pow(10, 247.8 / (T - 140));                                            // Vogel form
    k = 0.5636 + 1.946e-3 * Tc - 8.151e-6 * Tc * Tc;
    cp = 4185;
  }
  return { rho, mu, k, cp, Pr: mu * cp / k };
}

/** Darcy friction factor. rough: absolute roughness [m]. */
export function frictionFactor(Re, Dh, rough = 5e-6) {
  const lam = 64 / Math.max(Re, 1);
  if (Re <= 2300) return lam;
  const turb = (r) => { const a = Math.pow(rough / Dh / 3.7, 1.11) + 6.9 / r; return 1 / Math.pow(-1.8 * Math.log10(a), 2); };
  if (Re >= 4000) return turb(Re);
  const w = (Re - 2300) / 1700;
  return (1 - w) * 64 / 2300 + w * turb(4000);
}
/** Nusselt number. method: 'dittus-boelter' | 'gnielinski'. annulus: laminar value 4.86. */
export function nusselt(Re, Pr, f, { method = 'gnielinski', annulus = false } = {}) {
  const lam = annulus ? 4.86 : 3.66;
  const turb = (r, ff) => {
    if (method === 'dittus-boelter') return 0.023 * Math.pow(r, 0.8) * Math.pow(Pr, 0.4);
    const f8 = ff / 8;
    return f8 * (r - 1000) * Pr / (1 + 12.7 * Math.sqrt(f8) * (Math.pow(Pr, 2 / 3) - 1));
  };
  if (Re <= 2300) return lam;
  if (Re >= 4000) return turb(Re, f);
  const w = (Re - 2300) / 1700;
  return (1 - w) * lam + w * turb(4000, frictionFactor(4000, 1, 0));
}
export const dittusBoelter = (Re, Pr) => 0.023 * Math.pow(Re, 0.8) * Math.pow(Pr, 0.4);

const dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
/** Length of a polyline, and the number of 90-degree-equivalents of turning at its vertices. */
export function pathStats(path) {
  let L = 0, turn = 0;
  for (let i = 1; i < path.length; i++) L += dist(path[i - 1], path[i]);
  for (let i = 1; i + 1 < path.length; i++) {
    const a = path[i - 1], b = path[i], c = path[i + 1];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - b[0], c[1] - b[1], c[2] - b[2]];
    const nu = Math.hypot(...u), nv = Math.hypot(...v);
    if (nu < 1e-12 || nv < 1e-12) continue;
    const cs = Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (nu * nv)));
    turn += Math.acos(cs) / (PI / 2);
  }
  return { L, turn };
}

/** Flow areas, hydraulic diameters and path multiplier of a channel kind (see header). */
export function section(kind, d) {
  if (kind === 'baffle') return { A: PI * d * d / 8, Dh: 4 * (PI * d * d / 8) / (PI * d / 2 + d), legs: 2, annulus: false };
  if (kind === 'bubbler') {
    const di = 0.4 * d, A = PI * (d * d - di * di) / 4;
    return { A, Dh: d - di, Atube: PI * di * di / 4, Dtube: di, legs: 2, annulus: true };
  }
  return { A: PI * d * d / 4, Dh: d, legs: 1, annulus: false };
}

/** One branch at a given flow [m3/s] and coolant temperature [K]. */
export function branchHydraulics(br, Q, T, coolant, opt = {}) {
  const sec = section(br.kind || 'channel', br.d), st = pathStats(br.path), fp = fluidProps(coolant, T);
  const rough = opt.roughness ?? 5e-6, L = st.L * sec.legs;
  const v = Q / sec.A, Re = fp.rho * v * sec.Dh / fp.mu;
  const f = frictionFactor(Re, sec.Dh, rough);
  const Nu = nusselt(Re, fp.Pr, f, { method: opt.method || 'gnielinski', annulus: sec.annulus });
  const h = opt.constH > 0 ? opt.constH : Nu * fp.k / sec.Dh;     // opt.constH [W/m2/K]: a fixed film coefficient replaces the Nusselt correlation
  let K = 0.5 + 1.0 + 1.2 * st.turn;
  let dp = (f * L / sec.Dh + K) * fp.rho * v * v / 2;
  if (sec.annulus) {                                                      // the inner supply tube adds its own friction and the turn at the tip
    const vt = Q / sec.Atube, Ret = fp.rho * vt * sec.Dtube / fp.mu, ft = frictionFactor(Ret, sec.Dtube, rough);
    dp += (ft * st.L / sec.Dtube + 1.0) * fp.rho * vt * vt / 2;
  }
  return { kind: br.kind || 'channel', d: br.d, length: L, A: sec.A, Dh: sec.Dh, v, Re, f, Nu, h, dp, K, turn: st.turn,
    regime: Re < 2300 ? 'laminar' : Re < 4000 ? 'transitional' : 'turbulent', rho: fp.rho, cp: fp.cp, Pr: fp.Pr, mu: fp.mu, k: fp.k };
}

function branchesOf(c) {
  if (c.branches && c.branches.length) return c.branches.map((b) => ({ path: b.path, d: b.d || c.d, kind: b.kind || c.kind || 'channel' }));
  return [{ path: c.path, d: c.d, kind: c.kind || 'channel' }];
}

/** Flow split of a parallel circuit: equal pressure drop in every branch (bisection on dp, monotone in Q). */
function splitParallel(brs, Qtot, T, coolant, opt) {
  const flowFor = (dp, br) => {
    let lo = 1e-12, hi = Qtot * 1.0001, f;
    for (let i = 0; i < 80; i++) { const m = 0.5 * (lo + hi); f = branchHydraulics(br, m, T, coolant, opt).dp; if (f < dp) lo = m; else hi = m; }
    return 0.5 * (lo + hi);
  };
  let lo = 0, hi = 1;
  while (brs.reduce((s, b) => s + flowFor(hi, b), 0) < Qtot && hi < 1e12) hi *= 2;
  for (let i = 0; i < 60; i++) { const m = 0.5 * (lo + hi); if (brs.reduce((s, b) => s + flowFor(m, b), 0) < Qtot) lo = m; else hi = m; }
  const dp = 0.5 * (lo + hi), q = brs.map((b) => flowFor(dp, b)), s = q.reduce((a, b) => a + b, 0);
  return q.map((x) => x * Qtot / s);
}

/**
 * Hydraulics and temperature rise of a circuit. heat: total watts [W] (split over the branches by length) or one value per branch.
 */
export function analyzeCircuit(c, heat = 0, opt = {}) {
  const brs = branchesOf(c), co = c.coolant || {}, Tin = co.T ?? 293.15, Q = co.flow ?? 0;
  const layout = c.layout || 'series', warnings = [];
  const lens = brs.map((b) => pathStats(b.path).L * section(b.kind, b.d).legs), Lsum = lens.reduce((a, b) => a + b, 0) || 1;
  const hb = Array.isArray(heat) ? heat : lens.map((l) => (heat || 0) * l / Lsum);
  const out = [];
  let dp = 0, Tout = Tin;
  if (layout === 'parallel' && brs.length > 1) {
    const q = splitParallel(brs, Q, Tin, co, opt);
    brs.forEach((b, i) => {
      const r = branchHydraulics(b, q[i], Tin, co, opt), mdot = r.rho * q[i];
      r.flow = q[i]; r.heat = hb[i]; r.rise = hb[i] / (mdot * r.cp); r.Tin = Tin; r.Tout = Tin + r.rise; out.push(r); dp = Math.max(dp, r.dp);
    });
    const mt = out.reduce((s, r) => s + r.rho * r.flow, 0);
    Tout = Tin + out.reduce((s, r) => s + r.rho * r.flow * r.rise, 0) / mt;
  } else {
    let T = Tin;
    brs.forEach((b, i) => {
      const Tm = T + 0.5 * (hb[i] / (fluidProps(co, T).rho * Q * fluidProps(co, T).cp));
      const r = branchHydraulics(b, Q, Tm, co, opt), mdot = r.rho * Q;
      r.flow = Q; r.heat = hb[i]; r.rise = hb[i] / (mdot * r.cp); r.Tin = T; r.Tout = T + r.rise; T = r.Tout; out.push(r); dp += r.dp;
    });
    Tout = T;
  }
  const id = c.id ?? '';
  out.forEach((r, i) => {
    const tag = brs.length > 1 ? `${id}.${i + 1}` : `${id}`;
    if (r.Re < 4000) warnings.push({ code: 'coolant_not_turbulent', severity: 'warn', text: `Circuit ${tag}: Reynolds number ${r.Re.toFixed(0)} is below 4000; flow is ${r.regime}, heat transfer is weak. Raise the flow or use a smaller channel.` });
    else if (r.Re < 10000) warnings.push({ code: 'coolant_marginal', severity: 'info', text: `Circuit ${tag}: Reynolds number ${r.Re.toFixed(0)} is turbulent but below the usual 10000 target.` });
    if (r.rise > 3) warnings.push({ code: 'coolant_rise_high', severity: 'warn', text: `Circuit ${tag}: coolant warms ${r.rise.toFixed(1)} K along the path; above about 3 K the mold shows a hot end.` });
  });
  return { id, layout, flow: Q, Tin, Tout, rise: Tout - Tin, dp, branches: out, warnings };
}

// ------------------------------------------------------------------------------------------------ geometry checks
function ptSeg(p, a, b) {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const L2 = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2];
  const t = L2 > 0 ? Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / L2)) : 0;
  return Math.hypot(p[0] - a[0] - t * ab[0], p[1] - a[1] - t * ab[1], p[2] - a[2] - t * ab[2]);
}
export function distToPath(p, path) { let m = Infinity; for (let i = 1; i < path.length; i++) m = Math.min(m, ptSeg(p, path[i - 1], path[i])); return m; }
/** Points every `step` along a polyline. */
export function samplePath(path, step) {
  const out = [];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], n = Math.max(1, Math.ceil(dist(a, b) / step));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) { const t = k / n; out.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])]); }
  }
  return out;
}
const triCentroid = (shell, t) => {
  const N = shell.nodes, T = shell.tris;
  return [0, 1, 2].map((c) => (N[3 * T[3 * t] + c] + N[3 * T[3 * t + 1] + c] + N[3 * T[3 * t + 2] + c]) / 3);
};
/** Distance from a point to the plane-triangle (a, b, c) (exact point-triangle distance, Ericson 2005 ch. 5). */
export function pointTriDist(p, a, b, c) {
  const sub = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a);
  const d1 = dot(ab, ap), d2 = dot(ac, ap);
  const fin = (q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  if (d1 <= 0 && d2 <= 0) return fin(a);
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp);
  if (d3 >= 0 && d4 <= d3) return fin(b);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return fin([a[0] + v * ab[0], a[1] + v * ab[1], a[2] + v * ab[2]]); }
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp);
  if (d6 >= 0 && d5 <= d6) return fin(c);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return fin([a[0] + w * ac[0], a[1] + w * ac[1], a[2] + w * ac[2]]); }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); return fin([b[0] + w * (c[0] - b[0]), b[1] + w * (c[1] - b[1]), b[2] + w * (c[2] - b[2])]); }
  const den = 1 / (va + vb + vc), v = vb * den, w = vc * den;
  return fin([a[0] + ab[0] * v + ac[0] * w, a[1] + ab[1] * v + ac[1] * w, a[2] + ab[2] * v + ac[2] * w]);
}

/**
 * Channel-to-wall distance (center to the cavity surface, surface = shell mid-surface offset by half the local thickness), pitch to the nearest
 * other channel, and per-triangle distance to the nearest channel centerline. Rules of thumb (published): wall distance 1 to 3 D,
 * pitch up to 4 D, channel-to-channel at least 2 D for strength.
 */
export function checkChannels(circuits, shell, opts = {}) {
  const all = [];
  for (const c of circuits || []) branchesOf(c).forEach((b, i) => all.push({ id: `${c.id ?? ''}${(c.branches || []).length > 1 ? '.' + (i + 1) : ''}`, ...b }));
  const items = [], warnings = [], m = shell.tris.length / 3;
  const perTri = new Float64Array(m).fill(Infinity), cent = Array.from({ length: m }, (_, t) => triCentroid(shell, t));
  all.forEach((b, bi) => {
    const pts = samplePath(b.path, Math.max(b.d, 1e-4) * 2);
    let dwall = Infinity;
    for (const p of pts) {
      for (let t = 0; t < m; t++) {
        const T = shell.tris, N = shell.nodes, A = [0, 1, 2].map((c) => N[3 * T[3 * t] + c]), B = [0, 1, 2].map((c) => N[3 * T[3 * t + 1] + c]), C = [0, 1, 2].map((c) => N[3 * T[3 * t + 2] + c]);
        const half = (shell.thickness ? shell.thickness[t] : 0) / 2;
        const d = pointTriDist(p, A, B, C) - half;
        if (d < dwall) dwall = d;
      }
    }
    let pitch = Infinity;
    all.forEach((o, oi) => { if (oi === bi) return; for (const p of pts) pitch = Math.min(pitch, distToPath(p, o.path)); });
    // spacing along the channel itself (two legs of the same drilled path) is not a pitch: skip self
    items.push({ id: b.id, d: b.d, wallDistance: dwall, wallRatio: dwall / b.d, pitch, pitchRatio: pitch / b.d });
    if (dwall < 0.5 * b.d) warnings.push({ code: 'channel_too_close', severity: 'warn', text: `Channel ${b.id}: ${(dwall * 1000).toFixed(1)} mm to the cavity wall is under half a diameter; the mold wall may crack.` });
    else if (dwall < 1.0 * b.d) warnings.push({ code: 'channel_close', severity: 'info', text: `Channel ${b.id}: ${(dwall * 1000).toFixed(1)} mm to the cavity wall is under one diameter; surface temperature will vary along the channel.` });
    else if (dwall > 3.5 * b.d) warnings.push({ code: 'channel_far', severity: 'warn', text: `Channel ${b.id}: ${(dwall * 1000).toFixed(1)} mm to the cavity wall is over 3.5 diameters; cooling will be slow and uneven.` });
    if (pitch < 2 * b.d) warnings.push({ code: 'channel_pitch_tight', severity: 'warn', text: `Channel ${b.id}: only ${(pitch * 1000).toFixed(1)} mm to the next channel; under two diameters weakens the steel.` });
    for (let t = 0; t < m; t++) { const d = distToPath(cent[t], b.path); if (d < perTri[t]) perTri[t] = d; }
  });
  const reach = opts.reach ?? (all.length ? 4 * Math.max(...all.map((b) => b.d)) : 0) + (opts.reachExtra ?? 0.02);
  let ar = 0, ac = 0;
  for (let t = 0; t < m; t++) { const T = shell.tris, N = shell.nodes;
    const a = [0, 1, 2].map((c) => N[3 * T[3 * t] + c]), b = [0, 1, 2].map((c) => N[3 * T[3 * t + 1] + c]), cc = [0, 1, 2].map((c) => N[3 * T[3 * t + 2] + c]);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [cc[0] - a[0], cc[1] - a[1], cc[2] - a[2]];
    const ar1 = shell.area ? shell.area[t] : 0.5 * Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
    ar += ar1; if (perTri[t] <= reach) ac += ar1; }
  const coverage = ar > 0 ? ac / ar : 0;
  if (all.length && coverage < 0.9) warnings.push({ code: 'cooling_coverage', severity: 'warn', text: `Cooling channels come within ${(reach * 1000).toFixed(0)} mm of only ${(100 * coverage).toFixed(0)} % of the part area; add channels near the uncovered regions.` });
  if (!all.length) warnings.push({ code: 'no_cooling', severity: 'warn', text: 'No cooling channels: the model assumes the mold stays at the set mold temperature.' });
  return { items, perTri, coverage, reach, warnings };
}

/** Solver entry (deterministic): hydraulics without heat, plus the channel checks. The thermal solve adds heat, rise and the final report. */
export function run(job, onProgress) {
  const circuits = (job.cooling || []).map((c) => analyzeCircuit(c, 0));
  const check = job.shell ? checkChannels(job.cooling || [], job.shell) : null;
  if (onProgress) onProgress(1);
  const warnings = circuits.flatMap((c) => c.warnings).concat(check ? check.warnings : []);
  return { cool: { circuits, channelCheck: check ? { items: check.items, coverage: check.coverage, perTri: check.perTri } : null }, warnings };
}
