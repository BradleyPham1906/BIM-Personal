/* SPDX-License-Identifier: Apache-2.0 */
/**
 * rolling.js - hot bar rolling in flat and grooved passes (lane B, tier T1). DOM-free, own code.
 * Units SI: m, m2, m3, N, N m, W, s, Pa, K. mill = { rollDia, barrel, rpm (rev/min), maxForce N, maxTorque N m, maxPower W, rollT K, mu, E?, nu?, flatten? }.
 *
 * Formulas and how far each was confirmed (2026-12-25):
 *   spread  w1/w0 = (h1/h0)^-W, W = 10^(-1.269 (w0/h0) (h0/D)^0.556): Wusatowski, Fundamentals of Rolling, 1969, as reproduced in a
 *           University of Durham rolling thesis (etheses.durham.ac.uk/id/eprint/3959, eq. 4.22); correction factors 1. CONFIRMED (secondary).
 *   force   F = (2/sqrt 3) sf w Ld (1 + mu Ld / (2 h)) slab method (Dieter ch. 17); torque per roll M = F lambda Ld, lambda 0.5; P = 2 M omega;
 *   flattening R' = R (1 + 16 (1 - nu^2) F / (pi E w dh)) (Hitchcock); contact Ld = sqrt(R dh - dh^2/4); bite dh <= mu^2 R;
 *   neutral angle a/2 (1 - a/(2 mu)), forward slip phi_n^2 R / h1: standard forms, PARTIAL (printed page not checked).
 *   grooves by the equivalent rectangle (h = A / b, working diameter D - h1) and the elongation limits per sequence: typical, PARTIAL.
 * The drive torque checked against maxTorque is both rolls together (2 M); Step.torque is per roll.
 */
import { meanFlowStress, adiabaticRise, tableAt } from './materials.js';
import { lumpedStep } from './thermal.js';

export const LAMBDA = 0.5;
export const ELONG_LIMITS = { flat: 1.35, box: 1.25, 'diamond-square': 1.3, 'square-oval-square': 1.45, 'round-oval-round': 1.35 };   // typical, editable through job.rolling.maxElong
const PAIRS = { box: ['rect', 'square'], 'diamond-square': ['diamond', 'square'], 'square-oval-square': ['oval', 'square'], 'round-oval-round': ['oval', 'round'] };
const RATIO = { rect: 1.2, diamond: 1.2, oval: 2 };                 // width / height of the groove
const CORNER = 0.1;                                                  // corner radius / side of box and square grooves
const GAP = 0.08;                                                    // roll gap / groove height

export const warning = (code, severity, text, vars = {}) => ({ code, severity, text, vars });

// ----------------------------------------------------------------- sections and shapes

const lens = (w, h) => {                                             // oval of two circular arcs, width w, height h
  const s = h / 2, R = (w * w / 4 + s * s) / (2 * s), half = Math.asin(Math.min(1, w / (2 * R)));
  const t = s > R ? Math.PI - half : half;
  return { area: 2 * (R * R * t - (R - s) * (w / 2)), perim: 4 * R * t, R };
};

/** { area, perim } of a section of kind, a = width or diameter, b = height, r = corner radius. */
export function section(kind, a, b = a, r = 0) {
  switch (kind) {
    case 'round': case 'upset': case 'stepped': case 'final': return { area: Math.PI * a * b / 4, perim: Math.PI * (a + b) / 2 };
    case 'square': case 'rect': return { area: a * b - (4 - Math.PI) * r * r, perim: 2 * (a + b) - (8 - 2 * Math.PI) * r };
    case 'oval': return lens(a, b);
    case 'diamond': return { area: a * b / 2, perim: 2 * Math.hypot(a, b) };
    case 'octagon': return { area: 2 * (Math.SQRT2 - 1) * a * b, perim: 4 * (Math.SQRT2 - 1) * (a + b) };
    default: throw new Error('rolling: unknown section kind ' + kind);
  }
}

/** Shape (spec 5.3) from a section and a volume. */
export function makeShape(kind, a, b, volume, r = 0, areaOverride = null) {
  const s = section(kind, a, b, r), area = areaOverride ?? s.area;
  const out = { kind, a, b, length: volume / area, volume, area, perim: s.perim };
  if (r) out.r = r;
  return out;
}

// ----------------------------------------------------------------- the pass

export function spreadWusatowski(h0, h1, w0, D) {
  if (!(h1 < h0)) return w0;
  const W = Math.pow(10, -1.269 * (w0 / h0) * Math.pow(h0 / D, 0.556));
  return w0 * Math.pow(h1 / h0, -W);
}

/** Loads of one pass on the equivalent rectangle (h0, w0) -> (h1, w1) with working diameter D. */
export function passLoads(h0, h1, w0, w1, D, mill, mat, T) {
  const R = D / 2, dh = Math.max(0, h0 - h1), mu = mill.mu, omega = 2 * Math.PI * mill.rpm / 60, v = omega * R;
  if (!(dh > 1e-12 * h0)) return { phi: 0, phiDot: 0, sigma: 0, force: 0, torque: 0, power: 0, contact: 0, Ld: 0, Rflat: R, slip: 0, v, biteOk: true };
  const phi = Math.log(h0 / h1), hm = (h0 + h1) / 2, wm = (w0 + w1) / 2;
  const Ld0 = Math.sqrt(Math.max(0, R * dh - dh * dh / 4)), phiDot = v / Ld0 * phi;
  const sigma = meanFlowStress(mat, 0, phi, phiDot, T);
  const force = (Ld) => 2 / Math.sqrt(3) * sigma * wm * Ld * (1 + mu * Ld / (2 * hm));
  const E = mill.E ?? 210e9, nu = mill.nu ?? 0.3;
  let Rf = R, Ld = Ld0, F = force(Ld0);
  if (mill.flatten !== false) for (let n = 0; n < 50; n++) {
    Rf = R * (1 + 16 * (1 - nu * nu) * F / (Math.PI * E * wm * dh));
    Ld = Math.sqrt(Math.max(0, Rf * dh - dh * dh / 4));
    const next = force(Ld), done = Math.abs(next - F) <= 1e-3 * next;
    F = next;
    if (done) break;
  }
  const torque = F * LAMBDA * Ld, alpha = Math.acos(Math.max(-1, 1 - dh / (2 * R)));
  const phiN = Math.max(0, alpha / 2 * (1 - alpha / (2 * mu))), slip = phiN * phiN * R / h1;
  return { phi, phiDot, sigma, force: F, torque, power: 2 * torque * omega, contact: Ld / v, Ld, Rflat: Rf, slip, v, biteOk: dh <= mu * mu * R * (1 + 1e-9) };
}

const over = (v, max) => (max > 0 ? (v > max ? 'over' : 'ok') : 'na');

function passStep(inShape, shape, L, mill, mat, T, extra) {
  const rise = L.phi > 0 ? adiabaticRise(mat, L.sigma, L.phi, T, mill.beta ?? 0.9) : 0;
  const speed = L.v * (1 + L.slip), dt = speed > 0 ? shape.length / speed : 0;
  const check = { force: over(L.force, mill.maxForce), torque: over(2 * L.torque, mill.maxTorque), power: over(L.power, mill.maxPower), energy: 'na', stroke: 'na' };
  const warnings = [];
  if (!L.biteOk) warnings.push(warning('bite_refused', 'error', 'The rolls will not bite this draft: reduce the draft or use larger or rougher rolls.'));
  if (check.force === 'over') warnings.push(warning('mill_force', 'error', 'The roll force is above the mill limit.', { force: L.force, max: mill.maxForce }));
  if (check.torque === 'over') warnings.push(warning('mill_torque', 'error', 'The rolling torque is above the mill limit.', { torque: 2 * L.torque, max: mill.maxTorque }));
  if (check.power === 'over') warnings.push(warning('mill_power', 'error', 'The rolling power is above the mill limit.', { power: L.power, max: mill.maxPower }));
  return { i: 0, kind: 'pass', station: 'mill', t0: 0, dt, T0: T, T1: T + rise, Tsurf: T + rise, Tcore: T + rise, shape, speed,
    reduction: 1 - shape.area / inShape.area, phi: L.phi, phiDot: L.phiDot, sigma: L.sigma, force: L.force, torque: L.torque, power: L.power, energy: L.power * dt,
    contact: L.contact, Ld: L.Ld, slip: L.slip, check, warnings, model: 't1', ...extra };
}

/** One flat pass: inShape.b is the height between the rolls, gap the exit height. */
export function flatPass(inShape, gap, mill, mat, T) {
  const h0 = inShape.b, w0 = inShape.area / h0, h1 = Math.min(gap, h0), D = mill.rollDia;
  const w1 = spreadWusatowski(h0, h1, w0, D);
  const L = passLoads(h0, h1, w0, w1, D, mill, mat, T);
  const area = h1 * w1;
  const shape = h1 < h0 ? { kind: Math.abs(w1 - h1) < 1e-9 * h1 ? 'square' : 'rect', a: w1, b: h1, length: inShape.volume / area, volume: inShape.volume, area, perim: 2 * (w1 + h1) } : { ...inShape };
  return passStep(inShape, shape, L, mill, mat, T, { gap: h1, spread: w1 - w0 });
}

// ----------------------------------------------------------------- grooves

function grooveDims(kind, area) {
  if (kind === 'round') { const d = Math.sqrt(4 * area / Math.PI); return { w: d, h: d, r: d / 2 }; }
  if (kind === 'square') { const a = Math.sqrt(area / (1 - (4 - Math.PI) * CORNER * CORNER)); return { w: a, h: a, r: CORNER * a }; }
  if (kind === 'rect') { const q = RATIO.rect, h = Math.sqrt(area / (q - (4 - Math.PI) * CORNER * CORNER)); return { w: q * h, h, r: CORNER * h }; }
  if (kind === 'diamond') { const h = Math.sqrt(2 * area / RATIO.diamond); return { w: RATIO.diamond * h, h, r: 0 }; }
  if (kind === 'oval') { const q = RATIO.oval, k = lens(q, 1).area, h = Math.sqrt(area / k); return { w: q * h, h, r: lens(q * h, h).R }; }
  throw new Error('rolling: unknown groove kind ' + kind);
}

/** Groove that gives inShape.area / elong. kind: round|square|box|diamond|oval. */
export function grooveFor(kind, inShape, elong) {
  const k = kind === 'box' ? 'rect' : kind, area = inShape.area / elong, d = grooveDims(k, area);
  return { kind: k, w: d.w, h: d.h, r: d.r, gap: GAP * d.h, area };
}

/** One grooved pass. The stock is presented on edge (taller side between the rolls). */
export function groovePass(inShape, groove, mill, mat, T) {
  const turned = inShape.a > inShape.b * (1 + 1e-9);
  const w0 = Math.min(inShape.a, inShape.b), h0 = inShape.area / w0;
  let w1 = w0, h1 = groove.area / w0, D = mill.rollDia - h1;
  for (let n = 0; n < 60; n++) {
    D = mill.rollDia - h1;
    if (!(D > 0)) throw new Error('rolling: the rolls are smaller than the section');
    const next = spreadWusatowski(h0, h1, w0, D), h = groove.area / next;
    const done = Math.abs(h - h1) <= 1e-10 * h;
    w1 = next; h1 = h;
    if (done) break;
  }
  const L = passLoads(h0, Math.min(h1, h0), w0, w1, D, mill, mat, T);
  const fill = w1 / groove.w;
  const shape = makeShape(groove.kind, groove.w, groove.h, inShape.volume, groove.kind === 'square' || groove.kind === 'rect' ? groove.r : 0, groove.area);
  const step = passStep(inShape, shape, L, mill, mat, T, { gap: groove.gap, groove: { kind: groove.kind, w: groove.w, h: groove.h, r: groove.r, gap: groove.gap, area: groove.area }, fill, turn: turned ? 90 : 0 });
  if (fill > 0.98) step.warnings.push(warning('pass_overfill', 'warn', 'The spread nearly fills or overfills the groove: a fin is likely.', { fill }));
  else if (fill < 0.85) step.warnings.push(warning('pass_underfill', 'warn', 'The spread leaves the groove under-filled.', { fill }));
  return step;
}

/** Upper-roll surface [[x along the barrel, radius]] and the closed groove outline [[x, y]] (for drawing and DXF). */
export function rollGeometry(groove, mill) {
  const R = mill.rollDia / 2, w = groove.w, h = groove.h, g = groove.gap ?? GAP * h;
  const half = (x) => {                                             // half height of the groove section at x
    const u = Math.min(1, Math.abs(x) / (w / 2));
    if (groove.kind === 'round') return h / 2 * Math.sqrt(1 - u * u);
    if (groove.kind === 'diamond') return h / 2 * (1 - u);
    if (groove.kind === 'oval') { const L = lens(w, h); return Math.max(0, Math.sqrt(Math.max(0, L.R * L.R - x * x)) - (L.R - h / 2)); }
    const r = groove.r || 0, flat = w / 2 - r, d = Math.abs(x) - flat;
    return d <= 0 ? h / 2 : h / 2 - r + Math.sqrt(Math.max(0, r * r - d * d));
  };
  const n = 64, profile = [], top = [];
  const end = Math.max(0.75 * w, Math.min(mill.barrel ? mill.barrel / 2 : 0.75 * w, w));
  profile.push([-end, R - g / 2]);
  for (let i = 0; i <= n; i++) {
    const x = -w / 2 + w * i / n, y = half(x);
    profile.push([x, R - Math.max(g / 2, y)]);
    top.push([x, y]);
  }
  profile.push([end, R - g / 2]);
  const outline = top.concat(top.slice().reverse().map(([x, y]) => [x, -y]));
  outline.push(outline[0]);
  return { profile, section: outline };
}

// ----------------------------------------------------------------- schedules

const coolBetween = (T, dt, shape, mat, job) => {
  if (!(dt > 0)) return T;
  const env = { Tinf: job.heat?.ambient ?? 293.15, h: 15, eps: mat.eps ?? 0.8 };     // h: still air, typical
  const A = shape.perim * shape.length + 2 * shape.area;
  let t = T;
  for (let n = 0; n < 10; n++) t = lumpedStep(t, dt / 10, { rho: tableAt(mat.rho, t), cp: tableAt(mat.cp, t), V: shape.volume, A }, env);
  return t;
};

const turnedShape = (s) => ({ ...s, a: s.b, b: s.a });

/** Flat passes from a rectangle to another, turning 90 degrees; the last two are solved so that the target is met exactly. */
function flatSchedule(job, from, to, T0, push) {
  const mill = job.rolling.mill, mat = job.material, lim = job.rolling.maxElong || ELONG_LIMITS.flat;
  const draftMax = mill.mu * mill.mu * mill.rollDia / 2;
  const elong = (s, g) => s.area / (g * spreadWusatowski(s.b, g, s.area / s.b, mill.rollDia));
  const lowest = (s) => {                                            // smallest exit height that keeps the elongation and bite limits
    const floor = Math.max(s.b - draftMax, s.b * 0.2);
    if (elong(s, floor) <= lim) return floor;
    let lo = floor, hi = s.b;
    for (let n = 0; n < 60; n++) { const m = (lo + hi) / 2; if (elong(s, m) > lim) lo = m; else hi = m; }
    return hi;
  };
  const finish = (s) => {                                            // gap of the next-to-last pass, or null
    const lo = lowest(s), hi = s.b;
    const width = (g) => { const w = spreadWusatowski(s.b, g, s.area / s.b, mill.rollDia); return spreadWusatowski(w, to.b, g, mill.rollDia) - to.a; };
    if (width(lo) > 0 || width(hi) < 0) return null;
    let a = lo, b = hi;
    for (let n = 0; n < 60; n++) { const m = (a + b) / 2; if (width(m) > 0) b = m; else a = m; }
    const g = (a + b) / 2, w = spreadWusatowski(s.b, g, s.area / s.b, mill.rollDia);
    if (!(to.b <= w) || w - to.b > draftMax * (1 + 1e-9) || w * g / (to.a * to.b) > lim * (1 + 1e-9)) return null;
    return g;
  };
  let cur = { ...from }, T = T0, turn = 0;
  for (let k = 0; k < 60; k++) {
    const lock = (job.rolling.passes || []).find((p) => p.locked && p.i === k);
    const flip = turnedShape(cur);
    const options = [cur, flip];
    if (!lock) {
      for (const s of options) {
        const g = finish(s);
        if (g == null) continue;
        let step = push(flatPass(s, g, mill, mat, T), s === flip ? 90 : 0);
        push(flatPass(turnedShape(step.shape), to.b, mill, mat, step.Tnext), 90);
        return true;
      }
    }
    // reduce the side that is furthest above the target
    let s = cur.b / to.b >= cur.a / to.a ? cur : flip;
    if (cur.a <= to.a * 1.0001 && cur.b <= to.b * 1.0001) return Math.abs(cur.area / to.area - 1) < 1e-3;
    if (lock && lock.turn != null) s = lock.turn % 180 ? flip : cur;
    let g = lock && lock.gap != null ? lock.gap : Math.max(lowest(s), Math.min(to.b, to.a) * 0.98);
    if (!(g < s.b * (1 - 1e-6))) { s = s === cur ? flip : cur; g = Math.max(lowest(s), Math.min(to.b, to.a) * 0.98); }
    if (!(g < s.b * (1 - 1e-6))) return false;
    turn = s === flip ? 90 : 0;
    const step = push(flatPass(s, g, mill, mat, T), turn);
    cur = step.shape; T = step.Tnext;
    if (cur.area <= to.area * 0.999) return false;
  }
  return false;
}

function grooveSchedule(job, from, to, T0, seq, push) {
  const mill = job.rolling.mill, mat = job.material, pair = PAIRS[seq];
  const lim = job.rolling.maxElong || ELONG_LIMITS[seq];
  const target = to.kind === 'rect' && Math.abs(to.a - to.b) < 1e-9 * to.a ? 'square' : to.kind;
  const total = from.area / to.area;
  let n = Math.max(1, Math.ceil(Math.log(total) / Math.log(lim) - 1e-9));
  if (target === pair[1] && n % 2) n++;                              // end on the second groove of the pair
  if (target !== pair[1] && n % 2 === 0) n++;                        // pairs, then a finishing pass of the target form
  let cur = { ...from }, T = T0;
  for (let k = 0; k < n; k++) {
    const lock = (job.rolling.passes || []).find((p) => p.locked && p.i === k);
    const last = k === n - 1;
    const elong = Math.pow(cur.area / to.area, 1 / (n - k));
    let groove;
    if (last) {
      groove = { kind: target, w: to.a, h: to.b, r: to.r ?? (target === 'round' ? to.a / 2 : 0), gap: GAP * to.b, area: to.area };
    } else groove = grooveFor(pair[k % 2], cur, elong);
    if (lock && lock.gap > 0 && !last) {                             // a locked roll setting fixes the groove height
      const f = lock.gap / groove.h;
      groove = { ...groove, h: lock.gap, w: groove.w * f, r: groove.r * f, gap: GAP * lock.gap, area: groove.area * f * f };
    }
    const step = push(groovePass(cur, groove, mill, mat, T), null);
    cur = step.shape; T = step.Tnext;
  }
  return true;
}

export const sequenceFor = (seq, to) => (seq && seq !== 'auto' ? seq : to.kind === 'round' ? 'round-oval-round' : Math.abs(to.a - to.b) < 1e-9 * to.a ? 'box' : 'flat');

/** Passes from one section to another -> [Step]. Warnings are on each step; the first step carries no_size when the target cannot be met. */
export function schedule(job, fromShape, toShape, T0) {
  const mat = job.material, interpass = job.rolling.interpass ?? 0;
  const steps = [];
  let t = 0;
  const push = (step, turn) => {
    step.i = steps.length;
    if (turn != null) step.turn = turn;
    step.t0 = t;
    t += step.dt + interpass;
    step.Tnext = coolBetween(step.T1, interpass, step.shape, mat, job);
    steps.push(step);
    return step;
  };
  if (!(toShape.area < fromShape.area * (1 - 1e-6))) return steps;
  const from = { ...fromShape };
  const seq = sequenceFor(job.rolling.sequence, toShape);
  let ok = seq === 'flat' ? flatSchedule(job, from, toShape, T0, push) : grooveSchedule(job, from, toShape, T0, seq, push);
  // a grooved schedule counts its passes by elongation only: where the rolls would not bite, plan again with more, lighter passes
  if (seq !== 'flat' && !job.rolling.maxElong && !(job.rolling.passes || []).some((p) => p.locked)) {
    for (let n = 1; n <= 5 && steps.some((p) => p.warnings.some((w) => w.code === 'bite_refused')); n++) {
      steps.length = 0; t = 0;
      const maxElong = 1 + (ELONG_LIMITS[seq] - 1) * 0.75 ** n;
      ok = grooveSchedule({ ...job, rolling: { ...job.rolling, maxElong } }, from, toShape, T0, seq, push);
    }
  }
  if (!ok) {
    const w = warning('no_size', 'error', 'The mill settings do not reach the target section.', { a: toShape.a, b: toShape.b });
    if (steps.length) steps[steps.length - 1].warnings.push(w);
    else steps.push({ i: 0, kind: 'pass', station: 'mill', t0: 0, dt: 0, T0, T1: T0, Tsurf: T0, Tcore: T0, Tnext: T0, shape: { ...fromShape }, force: 0, torque: 0, power: 0, warnings: [w], model: 't1' });
  }
  return steps;
}
