/* SPDX-License-Identifier: Apache-2.0 */
/**
 * processes.js - process modules beyond plain filling (lane E3): co-injection, gas-assisted, microcellular foam, injection-compression and
 * compression molding, overmolding / insert molding, multi-barrel sequencing. Float64, SI. Own code from published relations.
 *
 * Every module is { id, name, run(job, onProgress) -> { <key>: {...} } } and is deterministic. They build on the fill lane through the job:
 * `job.result.fill` (when present: summary.pressureMax, shear, ...) and the shell (area, thickness) for the part volume. When the fill
 * lane has not run, the modules fall back to the shell geometry and the numbers in `job.process.<module>`.
 *
 * Models and sources:
 *   Co-injection: steady fountain-flow mass balance (the core volume fraction equals the final core thickness fraction); the in-channel
 *     interface sits where the power-law flux fraction F(z) = (z - z^(p+1)/(p+1)) (p+1)/p, p = 1 + 1/n, equals the core flux fraction.
 *   Gas-assisted: wall film from the Taylor / Bretherton law in the Aussillous-Quere form  h/R = 1.34 Ca^(2/3) / (1 + 3.35 Ca^(2/3));
 *     gas volume = cavity volume - melt volume left after secondary-penetration shrinkage compensation.
 *   Microcellular foam: classical homogeneous nucleation (Blander-Katz) dG* = 16 pi s^3/(3 dP^2); single-cell growth in a viscous melt
 *     (Amon-Denson cell model, simplified: thin-shell diffusion, ideal-gas bubble); gas mass balance; closed-form equilibrium porosity.
 *   Compression / injection-compression: power-law squeeze flow between discs (derived here; n = 1 is Stefan's law F = 3 pi mu V R^4/(2 H^3)).
 *   Overmolding: contact temperature of two semi-infinite bodies, Tc = (b1 T1 + b2 T2)/(b1 + b2), b = sqrt(k rho cp); and a 1-D implicit slab model.
 *   Multi-barrel: piecewise-constant flow schedule, cumulative volumes per barrel.
 */

const PI = Math.PI;

/** Part volume [m3] from the shell (area x thickness). */
export function partVolume(sh) { let v = 0; const m = sh.thickness.length; for (let e = 0; e < m; e++) v += sh.area[e] * sh.thickness[e]; return v; }

/* ------------------------------------------------------------------ co-injection */

/** Flux fraction inside |zeta| <= z for a power-law slit profile u ~ 1 - z^(p) with p = 1 + 1/n. */
export function fluxFraction(z, n = 1) { const p = 1 + 1 / n; return (z - Math.pow(z, p + 1) / (p + 1)) * (p + 1) / p; }

/** Interface position z (0 centerline .. 1 wall) in the channel for a core flux fraction phi. */
export function coreInterface(phi, n = 1) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 100; i++) { const mid = 0.5 * (lo + hi); if (fluxFraction(mid, n) < phi) lo = mid; else hi = mid; }
  return 0.5 * (lo + hi);
}

export const coInjection = {
  id: 'coinjection', name: 'Co-injection (skin/core)',
  /** job.process.coinjection = { coreFraction (volume), powerLawN, maxCoreFraction }. */
  run(job, onProgress) {
    const sh = job.shell, m = sh.thickness.length, c = (job.process && job.process.coinjection) || {};
    const phi = c.coreFraction != null ? c.coreFraction : 0.3, n = c.powerLawN || 0.4, nl = c.layers || 200;
    const zi = coreInterface(phi, n);
    const skinFrac = 1 - phi;            // final skin thickness fraction on each side (steady fountain flow)
    const skinT = new Float64Array(m), coreT = new Float64Array(m);
    let vs = 0, vc = 0;
    for (let e = 0; e < m; e++) {
      skinT[e] = sh.thickness[e] * skinFrac / 2; coreT[e] = sh.thickness[e] * phi;
      vc += sh.area[e] * coreT[e]; vs += sh.area[e] * (sh.thickness[e] - coreT[e]);
    }
    // 1-D layers: material by position, volume and flux checks
    const layers = []; let area = 0, flux = 0, fluxCore = 0;
    for (let k = 0; k < nl; k++) {
      const z = (k + 0.5) / nl, core = z < phi, p = 1 + 1 / n, u = 1 - Math.pow(z, p);
      layers.push({ z, core }); area += 1 / nl;
      flux += u / nl; if (z < zi) fluxCore += u / nl;
    }
    const coreArea = layers.filter((l) => l.core).length / nl;
    if (onProgress) onProgress({ stage: 'coinjection', frac: 1 });
    const total = vs + vc;
    return {
      coinjection: {
        interfaceChannel: zi, coreThicknessFraction: phi, skinThicknessFraction: skinFrac, skinThickness: skinT, coreThickness: coreT,
        layers, units: { skinThickness: 'm', coreThickness: 'm' },
        mass: { skinVolume: vs, coreVolume: vc, total, coreFraction: total ? vc / total : 0, layerCoreArea: coreArea, fluxCoreFraction: fluxCore / flux },
        breakthroughRisk: phi > (c.maxCoreFraction || 0.5),
        summary: { model: 'steady fountain flow, 1-D layers', note: 'viscosity-ratio effects on the interface are not modeled' },
      },
    };
  },
};

/* ------------------------------------------------------------------ gas-assisted */

/** Wall film ratio h/R left by a gas bubble at capillary number Ca = eta U / sigma (Aussillous-Quere fit of Taylor's data). */
export function gasFilmRatio(Ca) { const x = Math.pow(Math.max(Ca, 0), 2 / 3); return 1.34 * x / (1 + 3.35 * x); }

/**
 * Gas-assist mass balance for a channel of radius R and length L filled with a melt shot Vs (m3): returns bubble radius, length, hollow fraction.
 * volShrink = volumetric melt shrinkage compensated by secondary gas penetration.
 */
export function gasPenetration(R, L, Vs, Ca, volShrink = 0) {
  const w = gasFilmRatio(Ca), rb = R * (1 - w), Vp = PI * R * R * L, VmeltFinal = Vs * (1 - volShrink), Vgas = Vp - VmeltFinal;
  const Lg = Vgas / (PI * rb * rb);
  return { filmRatio: w, bubbleRadius: rb, gasVolume: Vgas, meltVolume: VmeltFinal, penetrationLength: Lg, blowThrough: Lg > L, hollowFraction: Vgas / Vp, coreAreaFraction: (rb * rb) / (R * R) };
}

export const gasAssisted = {
  id: 'gasassist', name: 'Gas-assisted molding',
  /** job.process.gas = { shotFraction, channelR, channelL, viscosity, gasSpeed, surfaceTension, volShrink }. */
  run(job, onProgress) {
    const g = (job.process && job.process.gas) || {}, R = g.channelR || 0.006, L = g.channelL || 0.3;
    const Vp = PI * R * R * L, sf = g.shotFraction != null ? g.shotFraction : 0.7;
    const Ca = (g.viscosity || 800) * (g.gasSpeed || 0.05) / (g.surfaceTension || 0.03);
    const r = gasPenetration(R, L, sf * Vp, Ca, g.volShrink != null ? g.volShrink : 0.08);
    if (onProgress) onProgress({ stage: 'gasassist', frac: 1 });
    return { gasassist: Object.assign({ Ca, cavityVolume: Vp, shotVolume: sf * Vp, massBalance: Vp - r.meltVolume - r.gasVolume, summary: { model: 'Taylor film + volume balance' } }, r) };
  },
};

/* ------------------------------------------------------------------ microcellular foam */

export const K_B = 1.380649e-23, R_GAS = 8.314462618, N_A = 6.02214076e23;

/** Classical homogeneous nucleation rate [1/(m3 s)]: J = f0 C0 exp(-16 pi s^3 / (3 dP^2 kB T)). */
export function nucleationRate(dP, T, sigma, C0, f0 = 1e10, contactAngle = Math.PI) {
  // heterogeneous factor S(theta) = (2 + cos)(1 - cos)^2 / 4 (1 at theta = 180 deg, i.e. homogeneous)
  const c = Math.cos(contactAngle), S = (2 + c) * (1 - c) * (1 - c) / 4;
  return dP > 0 ? f0 * C0 * Math.exp(-16 * PI * sigma ** 3 * S / (3 * dP * dP * K_B * T)) : 0;
}

/** Equilibrium porosity from gas conservation: (c0 - kH P) rho (1 - phi) = P M phi/(R T)  ->  phi = X/(X+Y). c0 in kg gas per kg polymer. */
export function foamEquilibrium(c0, kH, P, T, M, rhoP) {
  const X = Math.max(c0 - kH * P, 0) * rhoP, Y = P * M / (R_GAS * T);
  const phi = X / (X + Y);
  return { porosity: phi, densityRatio: ((1 - phi) * rhoP + phi * Y) / rhoP, X, Y };
}

/**
 * Single-cell growth (cell model) with N cells per m3 of total volume. State: R, bubble gas mass mg, dissolved concentration c [kg/kg].
 *   Pb = mg Rs T / (4/3 pi R^3),  dR/dt = R (Pb - P - 2 s/R)/(4 eta),  dmg/dt = 4 pi R D rho (c - kH Pb)   (thin shell, delta = R)
 *   gas conservation: c rho (1 - phi) + N mg = c0 rho  (phi = 4/3 pi R^3 N)
 * Returns { t[], R[], phi[], Pb[] } and the final state. Explicit steps limited by the viscous relaxation time and the growth rates.
 */
export function growCell(o) {
  const { c0, kH, P, T, M, rho, eta, sigma, D, N, tEnd, R0 = 1e-7 } = o, Rs = R_GAS / M;
  // N = cells per m3 of unexpanded polymer; gas per kg polymer: c + N mg / rho = c0; porosity phi = x/(1+x), x = N Vb
  let R = R0, mg = P * (4 / 3) * PI * R0 ** 3 / (Rs * T), c = c0 - N * mg / rho, t = 0;
  const out = { t: [0], R: [R], phi: [0], Pb: [P] }; let guard = 0;
  const tRelax = 4 * eta / (3 * Math.max(P, 1));
  while (t < tEnd && guard++ < 2e6) {
    const V = (4 / 3) * PI * R ** 3, Pb = mg * Rs * T / V;
    const dR = R * (Pb - P - 2 * sigma / R) / (4 * eta), dm = 4 * PI * R * D * rho * (c - kH * Pb);
    let dt = 0.2 * tRelax;
    if (Math.abs(dR) > 0) dt = Math.min(dt, 0.05 * R / Math.abs(dR));
    if (Math.abs(dm) > 0) dt = Math.min(dt, 0.05 * Math.max(mg, 1e-30) / Math.abs(dm) + 1e-12);
    dt = Math.min(dt, tEnd - t, 0.1 * R * R / D + 1e-12);
    R += dR * dt; mg += dm * dt;
    c = Math.max(0, c0 - N * mg / rho);
    t += dt;
    if (guard % 50 === 0) { const x = N * (4 / 3) * PI * R ** 3; out.t.push(t); out.R.push(R); out.phi.push(x / (1 + x)); out.Pb.push(Pb); }
  }
  const Vb = (4 / 3) * PI * R ** 3, x = N * Vb, phi = x / (1 + x);
  out.t.push(t); out.R.push(R); out.phi.push(phi); out.Pb.push(mg * Rs * T / Vb);
  return Object.assign(out, { R, mg, c, phi, steps: guard, gasBalance: (c + N * mg / rho) / c0 });
}

export const foam = {
  id: 'foam', name: 'Microcellular foam',
  /** job.process.foam = { c0, kH, T, P (back pressure in the cavity), M, rho, eta, sigma, D, dropTime, targetCellDensity }. */
  run(job, onProgress) {
    const f = Object.assign({ c0: 0.004, kH: 1.0e-9, T: 470, P: 1.0e5, M: 0.028, rho: 900, eta: 300, sigma: 0.025, D: 3e-9, dropTime: 0.05 }, (job.process && job.process.foam) || {});
    const Psat = f.c0 / f.kH, dP = Psat - f.P, C0 = f.c0 * f.rho * N_A / f.M;
    const J = nucleationRate(dP, f.T, f.sigma, C0, 1e10, f.contactAngle != null ? f.contactAngle : 20 * PI / 180), N = f.targetCellDensity || Math.min(J * f.dropTime, 1e15);
    const eq = foamEquilibrium(f.c0, f.kH, f.P, f.T, f.M, f.rho);
    const g = N > 0 ? growCell(Object.assign({}, f, { N, tEnd: f.growTime || 2 })) : { phi: 0, R: 0, gasBalance: 1 };
    if (onProgress) onProgress({ stage: 'foam', frac: 1 });
    const phi = g.phi, vol = job.shell ? partVolume(job.shell) : 0;
    return {
      foam: {
        saturationPressure: Psat, supersaturation: dP, nucleationRate: J, cellDensity: N, cellRadius: g.R, porosity: phi, equilibriumPorosity: eq.porosity,
        densityReduction: phi, weightSaving: phi * (f.rho * vol), gasBalance: g.gasBalance,
        pressureBenefit: { meltFillFraction: 1 - phi, pressureRatio: 1 - phi, note: 'scaling for a Newtonian slit: fill pressure follows the melt length that must be pushed' },
        units: { saturationPressure: 'Pa', cellRadius: 'm', cellDensity: '1/m3', porosity: '1' },
        summary: { model: 'Blander-Katz nucleation + thin-shell cell growth' },
      },
    };
  },
};

/* ------------------------------------------------------------------ compression / injection-compression */

/** Force [N] to squeeze a power-law fluid (K Pa s^n) between discs of radius R at full gap H and closing speed V (derivation in the header). */
export function squeezeForce(n, K, V, H, R) {
  const b = H / 2, C = (2 * n + 1) * V / (4 * n * Math.pow(b, (2 * n + 1) / n));
  return PI * K * Math.pow(C, n) * Math.pow(R, n + 3) / (n + 3);
}
/** Closing speed V [m/s] at force F (inverse of squeezeForce). */
export function squeezeSpeed(n, K, F, H, R) {
  const b = H / 2;
  return Math.pow(F * (n + 3) * Math.pow(4 * n, n) * Math.pow(b, 2 * n + 1) / (PI * K * Math.pow(R, n + 3) * Math.pow(2 * n + 1, n)), 1 / n);
}
/** Pressure p(r) [Pa] across the disc at radius r. */
export function squeezePressure(n, K, V, H, R, r) {
  const b = H / 2, C = (2 * n + 1) * V / (4 * n * Math.pow(b, (2 * n + 1) / n));
  return K * Math.pow(C, n) * (Math.pow(R, n + 1) - Math.pow(r, n + 1)) / (n + 1);
}

/**
 * Close the platens from H0 to Hf. Options: n, K, V0 (charge volume), speed (m/s max), force (N max), Rfixed (fixed disc radius; else R = sqrt(V0/(pi H))),
 * Rcavity (stop growing once the charge fills the cavity radius). Returns time, peak force, the history and the final radius.
 */
export function closePlatens(o) {
  const { n, K, V0, H0, Hf } = o, speed = o.speed || Infinity, Fmax = o.force || Infinity;
  let H = H0, t = 0, peak = 0, steps = 0; const hist = [];
  while (H > Hf && steps++ < 2e6) {
    let R = o.Rfixed || Math.sqrt(V0 / (PI * H)); if (o.Rcavity) R = Math.min(R, o.Rcavity);
    let V = Math.min(speed, Fmax < Infinity ? squeezeSpeed(n, K, Fmax, H, R) : Infinity);
    if (!isFinite(V)) V = squeezeSpeed(n, K, 1e9, H, R);
    const dt = Math.min(0.002 * H / Math.max(V, 1e-12), 1e-1), dH = Math.min(V * dt, H - Hf);
    const F = squeezeForce(n, K, V, H, R); peak = Math.max(peak, F);
    if (steps % 20 === 0) hist.push({ t, H, F, R });
    H -= dH; t += dH / Math.max(V, 1e-12);
  }
  const Rend = o.Rfixed || Math.sqrt(V0 / (PI * Hf));
  return { time: t, peakForce: peak, finalRadius: o.Rcavity ? Math.min(Rend, o.Rcavity) : Rend, history: hist, steps };
}

function compressionRun(kind) {
  return (job, onProgress) => {
    const c = Object.assign({ n: 0.4, K: 8000, H0: 0.012, Hf: 0.003, charge: null, speed: 0.01, force: null, openGap: 0.006, flowRate: 1e-5 }, (job.process && (job.process[kind] || job.process.compression)) || {});
    const R0 = c.Rcavity || 0.1, V0 = c.charge || PI * R0 * R0 * c.Hf * 0.9;
    const cl = closePlatens({ n: c.n, K: c.K, V0, H0: c.H0, Hf: c.Hf, speed: c.speed, force: c.force || undefined, Rcavity: c.Rcavity });
    if (onProgress) onProgress({ stage: kind, frac: 1 });
    const out = { closingTime: cl.time, peakForce: cl.peakForce, clampTonnes: cl.peakForce / 9806.65 / 1000, finalRadius: cl.finalRadius, chargeVolume: V0, history: cl.history, units: { closingTime: 's', peakForce: 'N', finalRadius: 'm' } };
    if (kind === 'injcomp') {
      const ratio = Math.pow(c.Hf / c.openGap, 2 * c.n + 1);
      out.fillPressureRatio = ratio; out.fillPressureNote = 'filling with the mold open by openGap needs ' + ratio.toFixed(3) + ' of the pressure at the closed gap (Hele-Shaw, p ~ H^-(2n+1))';
    }
    return { [kind === 'injcomp' ? 'injcomp' : 'compression']: out };
  };
}
export const compression = { id: 'compression', name: 'Compression molding', run: compressionRun('compression') };
export const injectionCompression = { id: 'injcomp', name: 'Injection-compression molding', run: compressionRun('injcomp') };

/* ------------------------------------------------------------------ overmolding / insert molding */

export const effusivity = (k, rho, cp) => Math.sqrt(k * rho * cp);

/** Interface temperature of two semi-infinite bodies in perfect contact. */
export function contactTemperature(T1, b1, T2, b2) { return (b1 * T1 + b2 * T2) / (b1 + b2); }

/** Substrate temperature after a transfer time (first series term, mid-plane; wall at Tw). */
export function substrateAfterTransfer(T0, Tw, h, a, t) { return Tw + (T0 - Tw) * Math.min(1, (8 / (PI * PI)) * Math.exp(-PI * PI * a * t / (h * h))); }

/**
 * 1-D implicit (backward Euler) two-layer conduction: substrate (thickness h1, T1, props 1) against overmold melt (h2, T2, props 2), outer faces at Tw.
 * Returns { t[], Tint[] } interface temperature history and the time the interface stays above Tbond.
 */
export function overmoldHistory(o) {
  const nx = o.nx || 80, h1 = o.h1, h2 = o.h2, dt = o.dt || o.tEnd / 2000, steps = Math.ceil(o.tEnd / dt);
  const dx1 = h1 / nx, dx2 = h2 / nx, N = 2 * nx + 1;       // nodes 0..nx substrate (interface at nx), nx..2nx overmold
  const a1 = o.k1 / (o.rho1 * o.cp1), a2 = o.k2 / (o.rho2 * o.cp2);
  const T = new Float64Array(N); for (let i = 0; i <= nx; i++) T[i] = o.T1; for (let i = nx + 1; i < N; i++) T[i] = o.T2;
  T[nx] = (o.k1 / dx1 * o.T1 + o.k2 / dx2 * o.T2) / (o.k1 / dx1 + o.k2 / dx2);
  T[0] = o.Tw; T[N - 1] = o.Tw;
  const lo = new Float64Array(N), di = new Float64Array(N), up = new Float64Array(N), rhs = new Float64Array(N), cp_ = new Float64Array(N), dp = new Float64Array(N);
  const ts = [0], Ti = [T[nx]]; let above = 0;
  for (let s = 0; s < steps; s++) {
    for (let i = 1; i < N - 1; i++) {
      if (i < nx) { const r = a1 * dt / (dx1 * dx1); lo[i] = -r; di[i] = 1 + 2 * r; up[i] = -r; }
      else if (i > nx) { const r = a2 * dt / (dx2 * dx2); lo[i] = -r; di[i] = 1 + 2 * r; up[i] = -r; }
      else { // interface: finite-volume with half cells of each material
        const C1 = o.rho1 * o.cp1 * dx1 / 2, C2 = o.rho2 * o.cp2 * dx2 / 2, G1 = o.k1 / dx1, G2 = o.k2 / dx2, Ct = C1 + C2;
        lo[i] = -dt * G1 / Ct; up[i] = -dt * G2 / Ct; di[i] = 1 + dt * (G1 + G2) / Ct;
      }
      rhs[i] = T[i];
    }
    di[0] = 1; up[0] = 0; rhs[0] = o.Tw; di[N - 1] = 1; lo[N - 1] = 0; rhs[N - 1] = o.Tw;
    cp_[0] = up[0] / di[0]; dp[0] = rhs[0] / di[0];
    for (let i = 1; i < N; i++) { const d = di[i] - lo[i] * cp_[i - 1]; cp_[i] = up[i] / d; dp[i] = (rhs[i] - lo[i] * dp[i - 1]) / d; }
    T[N - 1] = dp[N - 1]; for (let i = N - 2; i >= 0; i--) T[i] = dp[i] - cp_[i] * T[i + 1];
    ts.push((s + 1) * dt); Ti.push(T[nx]);
    if (o.Tbond != null && T[nx] > o.Tbond) above += dt;
  }
  return { t: ts, Tint: Ti, timeAboveBond: above, final: T };
}

export const overmold = {
  id: 'overmold', name: 'Overmolding / insert molding (two-shot)',
  /** job.process.overmold = { substrate {T0,k,rho,cp,h,Tbond}, transferTime, melt {T,k,rho,cp,h}, moldT }. */
  run(job, onProgress) {
    const o = Object.assign({}, (job.process && job.process.overmold) || {});
    const s = Object.assign({ T0: 350, k: 0.22, rho: 1050, cp: 1900, h: 0.002, Tbond: 360 }, o.substrate), mt = Object.assign({ T: 490, k: 0.2, rho: 900, cp: 2300, h: 0.002 }, o.melt), Tw = o.moldT || 320;
    const Tsub = substrateAfterTransfer(s.T0, Tw, s.h, s.k / (s.rho * s.cp), o.transferTime || 0);
    const bc = contactTemperature(Tsub, effusivity(s.k, s.rho, s.cp), mt.T, effusivity(mt.k, mt.rho, mt.cp));
    const hist = overmoldHistory({ h1: s.h, h2: mt.h, k1: s.k, rho1: s.rho, cp1: s.cp, k2: mt.k, rho2: mt.rho, cp2: mt.cp, T1: Tsub, T2: mt.T, Tw, tEnd: o.tEnd || 5, Tbond: s.Tbond, nx: 40 });
    let peak = 0; for (const x of hist.Tint) peak = Math.max(peak, x);
    if (onProgress) onProgress({ stage: 'overmold', frac: 1 });
    return { overmold: { substrateTemperature: Tsub, contactTemperature: bc, interfacePeak: peak, timeAboveBond: hist.timeAboveBond, bondOk: bc >= s.Tbond, t: hist.t, interfaceT: hist.Tint, units: { contactTemperature: 'K', timeAboveBond: 's' }, summary: { model: 'contact temperature + 1-D implicit slab' } } };
  },
};

/* ------------------------------------------------------------------ multi-barrel sequencing */

/**
 * barrels = [{ id, material, volume [m3], rate [m3/s], start [s] }] (each runs from start at its rate until its volume is delivered).
 * Returns the schedule (segments with each barrel's rate), the cumulative delivered volume per barrel, total, and the peak flow rate.
 */
export function sequence(barrels) {
  const ev = new Set([0]);
  const ends = barrels.map((b) => b.start + (b.rate > 0 ? b.volume / b.rate : 0));
  barrels.forEach((b, i) => { ev.add(b.start); ev.add(ends[i]); });
  const T = [...ev].sort((a, b) => a - b), segments = [], cum = barrels.map(() => 0);
  let peak = 0;
  for (let k = 0; k + 1 < T.length; k++) {
    const t0 = T[k], t1 = T[k + 1], mid = 0.5 * (t0 + t1), rates = barrels.map((b, i) => (mid >= b.start && mid < ends[i] ? b.rate : 0)), q = rates.reduce((a, b) => a + b, 0);
    rates.forEach((r, i) => { cum[i] += r * (t1 - t0); });
    peak = Math.max(peak, q); segments.push({ t0, t1, rates, total: q });
  }
  return { segments, delivered: cum, total: cum.reduce((a, b) => a + b, 0), peakRate: peak, endTime: T[T.length - 1] };
}

export const multiBarrel = {
  id: 'multibarrel', name: 'Multi-barrel sequencing',
  run(job, onProgress) {
    const mb = (job.process && job.process.multibarrel) || {}, barrels = mb.barrels || [{ id: 'A', volume: 5e-5, rate: 5e-5, start: 0 }, { id: 'B', volume: 2e-5, rate: 2e-5, start: 0.5 }];
    const sq = sequence(barrels), cav = job.shell ? partVolume(job.shell) : (mb.cavityVolume || sq.total);
    if (onProgress) onProgress({ stage: 'multibarrel', frac: 1 });
    return { multibarrel: Object.assign(sq, { cavityVolume: cav, fillRatio: cav ? sq.total / cav : 0, shortShot: sq.total < cav * 0.995, overfill: sq.total > cav * 1.05, units: { delivered: 'm3', peakRate: 'm3/s' } }) };
  },
};

/* ------------------------------------------------------------------ registry */

export const PROCESSES = { coinjection: coInjection, gasassist: gasAssisted, foam, compression, injcomp: injectionCompression, overmold, multibarrel: multiBarrel };

/** Generic entry: job.process.kind picks the module. */
export function run(job, onProgress) {
  const k = job.process && job.process.kind, mod = PROCESSES[k];
  if (!mod) throw new Error('processes.run: unknown process kind ' + k);
  return mod.run(job, onProgress);
}
