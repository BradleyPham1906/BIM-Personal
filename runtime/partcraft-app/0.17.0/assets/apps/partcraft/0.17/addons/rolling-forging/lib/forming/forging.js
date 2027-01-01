/* SPDX-License-Identifier: Apache-2.0 */
/**
 * forging.js - tier T1 of the forging half (spec 4.5): upset, one cogging bite, closed-die load, the operation sequence, the hit schedule,
 * machine checks. DOM-free, own code, SI (m, N, Pa, J, s, K; angles in degrees), deterministic. Never throws on a physical limit: the Step
 * carries the codes in step.warnings.
 *
 * STATUS OF THE FORMULAS: written from memory of the works named in the spec; NONE was checked against a printed page, so the matrix rows
 * that rest on them are "partial". What test/c.mjs checks is the arithmetic, the limits and volume constancy.
 *   Upset, shear friction (slab derivation) p = sf (1 + m d / (3 sqrt3 h)); Coulomb p = sf (1 + mu d / (3 h)) [Siebel]
 *   Plane strain bite: friction hill p = (2/sqrt3) sf (1 + m b / (4 h)); for h/b > 1 the larger of that and the indentation line
 *     0.797 + 0.203 h/b (held at 1 + pi/2 beyond h/b = 8.74) [Hill 1950; Hosford, Caddell]. Taking the larger one keeps the curve
 *     continuous at h/b = 1 (the two formulas alone jump by the friction term there).
 *   Cogging spread s = 0.14 + 0.36 (b/w) - 0.054 (b/w)^2; w1/w0 = (h0/h1)^s; l1/l0 = (h0/h1)^(1-s) [Tomlinson, Stringer 1959]
 * OUR OWN RULES, not from any source: strain is counted per hit (hot work is taken to recrystallize between hits); the work of a hit is
 * the integral of the slab force; the mechanical press load is taken to fall off as gap/(gap + distance) before the bottom; the shape
 * factor range is picked by flash and compactness; the round-up hits (square to octagon to round) and the block load are estimates.
 *
 * SHAPES are in the press frame: a = width, b = height under the dies; a 90 degree turn swaps them. kind fixes area / (a b), so volume is
 * kept exactly. A bar with more than one section is kind 'stepped' with sections [{ x0, x1, kind, a, b }] along its length.
 * Step.i and Step.hit are the ordinal of the forging hit (0, 1, ...); job.forging.hits[].i (locks) is matched against that ordinal.
 */
import { flowStress, meanFlowStress, rhoAt, cpAt, frictionFor } from './materials.js';
import { lumpedStep } from './thermal.js';

const PI = Math.PI, R3 = Math.sqrt(3);
const FILL = { round: PI / 4, oval: PI / 4, upset: PI / 4, final: 1, square: 1, rect: 1, octagon: 2 * (Math.SQRT2 - 1), diamond: 0.5 };
const CONTEXT = new WeakMap();                                 // what a step was computed from, so splitHit can compute it again
const MAX_HITS = 2000;

const warn = (code, severity, text, vars = {}) => ({ code, severity, text, vars });
const addWarn = (step, w) => { if (!step.warnings.some((q) => q.code === w.code)) step.warnings.push(w); };

/* ------------------------------------------------------------------ shapes */

const areaOf = (s) => (FILL[s.kind] ?? 1) * s.a * s.b;
function perimOf(kind, a, b) {
  if (kind === 'round' || kind === 'oval' || kind === 'upset') return PI * Math.sqrt((a * a + b * b) / 2);
  if (kind === 'octagon') return 8 * (Math.SQRT2 - 1) * (a + b) / 2;
  return 2 * (a + b);
}
/** The bar as a list of pieces { len, kind, a, b }. */
function pieces(shape) {
  if (shape.sections && shape.sections.length) return shape.sections.map((q) => ({ len: q.x1 - q.x0, kind: q.kind, a: q.a, b: q.b }));
  const b = shape.b || shape.a, kind = FILL[shape.kind] ? shape.kind : 'rect';
  // the given volume wins: the piece's area is volume / length
  const k = shape.volume && shape.length ? Math.sqrt(shape.volume / shape.length / areaOf({ kind, a: shape.a, b })) : 1;
  return [{ len: shape.length, kind, a: shape.a * k, b: b * k }];
}
function fromPieces(list) {
  const merged = [];
  for (const p of list) {
    if (!(p.len > 1e-9)) continue;
    const q = merged[merged.length - 1];
    if (q && q.kind === p.kind && Math.abs(q.a - p.a) < 1e-7 && Math.abs(q.b - p.b) < 1e-7) {
      const V = areaOf(q) * q.len + areaOf(p) * p.len; q.len += p.len; const k = Math.sqrt(V / q.len / areaOf(q)); q.a *= k; q.b *= k;
    } else merged.push({ ...p });
  }
  let x = 0, volume = 0, surface = 0, a = 0, b = 0;
  const sections = merged.map((p) => {
    const s = { x0: x, x1: x + p.len, kind: p.kind, a: p.a, b: p.b };
    x += p.len; volume += areaOf(p) * p.len; surface += perimOf(p.kind, p.a, p.b) * p.len; a = Math.max(a, p.a); b = Math.max(b, p.b);
    return s;
  });
  const one = sections.length === 1;
  const out = { kind: one ? sections[0].kind : 'stepped', a, b, length: x, volume, area: volume / x, perim: surface / x };
  if (!one) out.sections = sections;
  return out;
}
/** Cut the piece list at position x. Returns the index of the first piece at or after x. */
function cutAt(list, x) {
  let pos = 0;
  for (let i = 0; i < list.length; i++) {
    const end = pos + list[i].len;
    if (x <= pos + 1e-9) return i;
    if (x < end - 1e-9) { list.splice(i, 1, { ...list[i], len: x - pos }, { ...list[i], len: end - x }); return i + 1; }
    pos = end;
  }
  return list.length;
}
const turned = (shape) => fromPieces(pieces(shape).map((p) => ({ ...p, a: p.b, b: p.a })));
const surfaceOf = (s) => s.perim * s.length + 2 * s.area;

/* ------------------------------------------------------------------ slab formulas */

const frictionOf = (forging) => {
  const f = forging?.friction || {}, table = frictionFor(f.lubricant);
  return { model: f.model === 'coulomb' ? 'coulomb' : 'shear', m: f.m ?? table.m, mu: f.mu ?? table.mu };
};
/** Mean die pressure of a cylinder upset between flat dies. */
export function upsetPressure(sigma, d, h, friction) {
  return friction.model === 'coulomb' ? sigma * (1 + (friction.mu ?? 0) * d / (3 * h)) : sigma * (1 + (friction.m ?? 0) * d / (3 * R3 * h));
}
/** Mean die pressure of a plane strain bite of width b on a height h. */
export function bitePressure(sigma, b, h, friction) {
  const m = friction.model === 'coulomb' ? Math.min(1, R3 * (friction.mu ?? 0)) : (friction.m ?? 0);
  const r = h / b, hill = 1 + m * b / (4 * h);
  const q = r > 1 ? Math.max(hill, Math.min(1 + PI / 2, 0.797 + 0.203 * r)) : hill;
  return 2 / R3 * sigma * q;
}
export function cogSpread(bite, w0) { const r = bite / w0; return Math.min(1, Math.max(0, 0.14 + 0.36 * r - 0.054 * r * r)); }

/* ------------------------------------------------------------------ machines */

/** Force a crank press can give at a distance s above bottom dead center: rated force at the rated distance, limited by crank torque. */
export function crankForce(machine, s) {
  const F = machine.force, c = machine.crank;
  if (!c || !(c.r > 0) || !(c.l > c.r) || !(c.rated > 0)) return F;
  const lever = (dist) => {                                    // ds/d(alpha), alpha from bottom dead center
    let lo = 0, hi = PI;
    for (let i = 0; i < 80; i++) {
      const al = (lo + hi) / 2, v = c.r * (1 - Math.cos(al)) + Math.sqrt(c.l * c.l - (c.r * Math.sin(al)) ** 2) - c.l;
      if (v < dist) lo = al; else hi = al;
    }
    const al = (lo + hi) / 2, sn = Math.sin(al), cs = Math.cos(al);
    return c.r * sn - c.r * c.r * sn * cs / Math.sqrt(c.l * c.l - (c.r * sn) ** 2);
  };
  if (s <= c.rated) return F;
  if (s >= 2 * c.r) return 0;
  const m = lever(s);
  return m > 0 ? Math.min(F, F * lever(c.rated) / m) : F;
}
/** Hammer blows for an energy. machine.blowEff is a number or a list by blow number; n = blows already struck on this shape. */
export function blowsFor(energy, machine, n = 0) {
  const eff = (k) => (Array.isArray(machine.blowEff) ? machine.blowEff[Math.min(k, machine.blowEff.length - 1)] : machine.blowEff ?? 0.6);
  if (!(energy > 0)) return 0;
  if (!(machine.energy > 0)) return 0;
  let got = 0, k = 0;
  while (got < energy * (1 - 1e-12) && k < 1000) { got += eff(n + k) * machine.energy; k++; }
  return k;
}
/** { force, energy, stroke, torque, power }, each 'ok', 'over' or 'na'. */
export function machineCheck(step, machine) {
  const c = { force: 'na', energy: 'na', stroke: 'na', torque: 'na', power: 'na' };
  if (!machine) return c;
  const travel = step.travel ?? step.reductionLength ?? 0, verdict = (ok) => (ok ? 'ok' : 'over');
  if (machine.stroke > 0) c.stroke = verdict(travel <= machine.stroke * (1 + 1e-9));
  if (machine.kind === 'hammer') { if (machine.energy > 0) c.energy = 'ok'; return c; } // more blows, not an overload
  if (machine.force > 0) {
    let ok = step.force <= machine.force * (1 + 1e-9);
    if (ok && machine.kind === 'mechanical') {
      const gap = step.gap > 0 ? step.gap : travel || 1;
      for (let i = 0; i <= 50 && ok; i++) { const s = travel * i / 50; ok = step.force * gap / (gap + s) <= crankForce(machine, s) * (1 + 1e-9); }
    }
    c.force = verdict(ok);
  }
  if ((machine.kind === 'screw' || machine.kind === 'mechanical') && machine.energy > 0) c.energy = verdict(step.energy <= machine.energy * (1 + 1e-9));
  return c;
}
const isOver = (s) => Object.values(s.check).includes('over');
/** After a step's force and energy were changed: blows, verdicts and limit warnings again. */
export function recheck(step, machine) {
  if (machine.kind === 'hammer') step.blows = blowsFor(step.energy, machine);
  step.check = machineCheck(step, machine);
  limitWarnings(step);
  return step;
}
function limitWarnings(step) {
  if (step.check.force === 'over') addWarn(step, warn('press_force', 'error', 'This hit needs more force than the press has.', { force: step.force }));
  if (step.check.energy === 'over') addWarn(step, warn('press_energy', 'error', 'This hit needs more energy than the press has.', { energy: step.energy }));
  if (step.check.stroke === 'over') addWarn(step, warn('press_stroke', 'error', 'This hit needs more stroke than the press has.', { travel: step.travel }));
}

/* ------------------------------------------------------------------ one hit */

const speedOf = (forging) => (forging?.machine?.speed > 0 ? forging.machine.speed : forging?.machine?.kind === 'hammer' ? 5 : 0.05);

function makeStep(forging, mat, T, p) {
  const machine = forging?.machine || {}, dt = p.travel / speedOf(forging);
  const rise = 0.9 * p.energy / (rhoAt(mat, T) * cpAt(mat, T) * p.shape.volume);
  const step = {
    i: 0, hit: 0, kind: 'hit', station: 'press', op: p.op, t0: 0, dt, contact: dt,
    T0: T, T1: T + rise, Tsurf: T + rise, Tcore: T + rise, shape: p.shape, x: p.x ?? 0, a: 0, gap: p.gap, bite: p.bite, travel: p.travel,
    reduction: p.reduction, phi: p.phi, phiDot: p.phiDot, sigma: p.sigma, force: p.force, energy: p.energy,
    contactFraction: Math.min(1, p.contactArea / surfaceOf(p.shape)), model: 't1', warnings: [],
  };
  if (machine.kind === 'hammer') step.blows = blowsFor(p.energy, machine);
  if (p.spread !== undefined) step.spread = p.spread;
  if (p.elong !== undefined) step.elongation = p.elong;
  step.check = machineCheck(step, machine);
  limitWarnings(step);
  if (mat.window) {
    if (T < mat.window.Tmin) addWarn(step, warn('below_window', 'warn', 'The work is below the forging window.', { T }));
    if (mat.window.Toverheat && T > mat.window.Toverheat) addWarn(step, warn('overheat', 'error', 'The work is above the overheat limit of the material.', { T }));
  }
  return step;
}
const nothing = (forging, mat, T, shape, op, gap) => makeStep(forging, mat, T, { op, shape, gap, bite: 0, travel: 0, reduction: 0, phi: 0, phiDot: 0, sigma: 0, force: 0, energy: 0, contactArea: 0 });

/** Upset the whole workpiece from its length to the die gap. A square or rectangular section is taken as the circle of equal area. */
export function upsetHit(inShape, gap, forging, mat, T) {
  const h0 = inShape.length, V = inShape.volume, h1 = gap;
  if (!(h1 > 0) || !(h1 < h0)) return nothing(forging, mat, T, inShape, 'upset', h0);
  const friction = frictionOf(forging), phi = Math.log(h0 / h1), v = speedOf(forging), phiDot = v / h1;
  const dOf = (h) => Math.sqrt(4 * V / (PI * h));
  const d1 = dOf(h1), sigma = flowStress(mat, phi, phiDot, T), A = V / h1;
  const force = upsetPressure(sigma, d1, h1, friction) * A;
  let sum = 0;                                                  // work: integral of p/sf * sf over the strain (Simpson, 16 intervals)
  for (let i = 0; i <= 16; i++) {
    const e = phi * i / 16, h = h0 * Math.exp(-e);
    sum += (i === 0 || i === 16 ? 1 : i % 2 ? 4 : 2) * upsetPressure(flowStress(mat, e, v / h, T), dOf(h), h, friction);
  }
  const energy = V * sum * phi / 48;
  const barrel = friction.m > 0 || friction.mu > 0;
  const shape = { kind: 'upset', a: d1, b: d1, length: h1, volume: V, area: A, perim: PI * d1, barrel };
  const step = makeStep(forging, mat, T, { op: 'upset', shape, gap: h1, bite: d1, travel: h0 - h1, reduction: 1 - h1 / h0, phi, phiDot, sigma, force, energy, contactArea: 2 * A });
  const slender = h0 / dOf(h0);
  if (slender > 3) addWarn(step, warn('slender', 'error', 'The piece is too slender to upset without buckling.', { slender }));
  else if (slender > 2.5) addWarn(step, warn('slender', 'warn', 'The piece is near the buckling limit for upsetting.', { slender }));
  CONTEXT.set(step, { kind: 'upset', inShape, gap: h1, forging, mat, T });
  return step;
}

/** One bite of flat dies at x (from the start of the bar) of width bite, pressing the height down to gap. */
export function cogHit(inShape, x, gap, bite, forging, mat, T) {
  const list = pieces(inShape), length = inShape.length;
  const x0 = Math.max(0, Math.min(x, length)), x1 = Math.min(length, x0 + bite);
  const i = cutAt(list, x0), j = cutAt(list, x1);
  const under = [];
  for (let k = i; k < j; k++) if (list[k].b > gap * (1 + 1e-9)) under.push(k);
  if (!under.length || !(gap > 0)) return { ...nothing(forging, mat, T, inShape, 'cog', gap), x: x0 };
  let len = 0, h0 = 0, w0 = 0, V = 0;
  for (const k of under) { const p = list[k]; len += p.len; h0 += p.b * p.len; w0 += p.a * p.len; V += areaOf(p) * p.len; }
  h0 /= len; w0 /= len;
  const die = Math.min(bite, length - x0) || bite, s = cogSpread(bite, w0);
  let newLen = 0;
  for (const k of under) {
    const p = list[k], r = p.b / gap, l = p.len * r ** (1 - s);
    list[k] = { len: l, kind: p.kind === 'square' ? 'rect' : p.kind === 'round' || p.kind === 'upset' ? 'oval' : p.kind, a: p.a * r ** s, b: gap };
    newLen += l;
  }
  const friction = frictionOf(forging), phi = Math.log(h0 / gap), v = speedOf(forging), phiDot = v / gap;
  const sigma = flowStress(mat, phi, phiDot, T), w1 = w0 * (h0 / gap) ** s;
  const q = bitePressure(sigma, die, gap, friction) / sigma;
  const force = q * sigma * w1 * die;
  const energy = V * meanFlowStress(mat, 0, phi, phiDot, T) * phi * q;
  const step = makeStep(forging, mat, T, {
    op: 'cog', shape: fromPieces(list), gap, bite: die, travel: h0 - gap, reduction: 1 - gap / h0, phi, phiDot, sigma, force, energy,
    contactArea: 2 * w1 * die, x: x0, spread: w1 / w0, elong: (h0 / gap) ** (1 - s),
  });
  let end = 0; for (let k = 0; k < j; k++) end += list[k].len;
  step.pressed = { from: x0, to: end, length: newLen };
  CONTEXT.set(step, { kind: 'cog', inShape, x: x0, gap, bite, forging, mat, T });
  return step;
}

/** A hit over a limit is made again as several smaller ones, each inside the limits; if that cannot be done it stays flagged. */
export function splitHit(step, machine) {
  const c = CONTEXT.get(step);
  if (!step.check || !isOver(step) || !c) return [step];
  const forging = { ...c.forging, machine };
  const good = (list) => {
    if (!list || list.some(isOver)) return false;
    list[0].warnings.unshift(warn('hit_split', 'info', 'One hit was split into several to stay inside the press limits.', { n: list.length }));
    return true;
  };
  if (c.kind === 'upset') {
    const h0 = c.inShape.length;
    for (let n = 2; n <= 24; n++) {                             // equal strain steps: less stroke and energy, the end force stays
      const out = [];
      let shape = c.inShape, T = c.T;
      for (let k = 1; k <= n; k++) {
        const h = upsetHit(shape, k === n ? c.gap : h0 * (c.gap / h0) ** (k / n), forging, c.mat, T);
        out.push(h); shape = h.shape;
      }
      if (good(out)) return out;
    }
    return [step];
  }
  const target = step.pressed.to - step.pressed.from;
  if (!(target > 0)) return [step];
  const list = pieces(c.inShape), i = cutAt(list, c.x), j = cutAt(list, Math.min(c.inShape.length, c.x + c.bite));
  let h0 = 0, len = 0; for (let k = i; k < j; k++) { h0 += list[k].b * list[k].len; len += list[k].len; }
  h0 /= len;
  const tries = [];
  for (let bites = 1; bites <= 10; bites++) for (let drafts = 1; drafts <= 8; drafts++) if (bites * drafts > 1) tries.push([bites, drafts]);
  tries.sort((p, q) => p[0] * p[1] - q[0] * q[1] || p[1] - q[1]);
  for (const [bites, drafts] of tries) {
    const out = [], bite = len / bites;
    let shape = c.inShape, x = c.x, T = c.T, bad = false;
    for (let k = 0; k < bites && !bad; k++) {
      let h = null;
      for (let d = 1; d <= drafts; d++) {
        const gap = d === drafts ? c.gap : h0 * (c.gap / h0) ** (d / drafts);
        // after the first draft the piece under the die has grown; cover all of it
        h = cogHit(shape, x, gap, h ? h.pressed.to - h.pressed.from : bite, forging, c.mat, T);
        if (!(h.force > 0) || isOver(h)) { bad = true; break; }
        out.push(h); shape = h.shape;
      }
      if (!bad) x = h.pressed.to;
    }
    if (!bad && good(out)) return out;
  }
  return [step];
}

/* ------------------------------------------------------------------ closed die */

/** Peak load of the finishing blow in the impression: the flash-land slab model plus the cavity, and the shape-factor estimate. */
export function closedDieLoad(job, stock, mat, T) {
  const g = job.geom, Ap = g.projArea, P = g.perimeter, friction = frictionOf(job.forging);
  const m = friction.model === 'coulomb' ? Math.min(1, R3 * friction.mu) : friction.m;
  const H = g.volume / Ap, rc = Math.sqrt(Ap / PI), t = stock?.flash?.t || 0, w = stock?.flash?.w || 0, v = speedOf(job.forging);
  const h0 = stock?.billet ? Math.min(stock.billet.a, stock.billet.length) : 2 * H;
  const strainTo = (h) => Math.min(2, Math.max(0.1, Math.log(h0 / h)));
  const sigma = flowStress(mat, strainTo(H), v / H, T);
  const sigmaFlash = t > 0 ? flowStress(mat, strainTo(t), v / t, T) : sigma;
  const pe = 2 / R3 * sigmaFlash * (1 + (t > 0 ? m * w / t : 0));
  const cavity = Ap * (pe + 2 * m * sigma / (R3 * H) * rc / 3);
  const flash = t > 0 ? 2 / R3 * sigmaFlash * (P * w + PI * w * w + m / t * (P * w * w / 2 + PI * w ** 3 / 3)) : 0;
  const compact = P / (2 * Math.sqrt(PI * Ap));
  const [lo, hi] = !(t > 0) ? [3, 5] : compact > 1.4 || rc / H > 4 ? [8, 12] : [5, 8];
  return { slab: cavity + flash, factorLo: lo * sigma * Ap, factorHi: hi * sigma * Ap, pe, sigma, sigmaFlash, cavity, flash, factors: [lo, hi] };
}

/* ------------------------------------------------------------------ sequence */

/** Runs of the part's section along its axis as at most n pieces { len, area }. */
function partRuns(geom, n = 5) {
  const x = geom.x, A = geom.area;
  if (!x || x.length < 2) return [{ len: geom.length, area: geom.volume / geom.length }];
  const k = x.length, dx = geom.length / k, runs = [];
  for (let i = 0; i < k; i++) {
    const last = runs[runs.length - 1];
    if (last && Math.abs(A[i] - last.area) <= 0.15 * last.area) { last.area = (last.area * last.len + A[i] * dx) / (last.len + dx); last.len += dx; }
    else runs.push({ len: dx, area: A[i] });
  }
  while (runs.length > n) {                                     // join the neighbors that differ least, keeping the volume
    let best = 0, diff = Infinity;
    for (let i = 0; i + 1 < runs.length; i++) { const d = Math.abs(runs[i].area - runs[i + 1].area) * Math.min(runs[i].len, runs[i + 1].len); if (d < diff) { diff = d; best = i; } }
    const a = runs[best], b = runs[best + 1];
    runs.splice(best, 2, { len: a.len + b.len, area: (a.area * a.len + b.area * b.len) / (a.len + b.len) });
  }
  return runs;
}
const isRound = (geom) => { const s = geom.maxSection; return !!s && s.area / (s.width * s.height) < 0.88 && Math.abs(s.width / s.height - 1) < 0.15; };

/** The operations for the route: [{ id, op, target: Shape, from?: Shape (on the first) }]. */
export function sequence(job, billetOrPreform) {
  const route = job.route || {}, geom = job.geom, from = billetOrPreform, ops = [];
  const add = (op, target) => ops.push({ id: `${op}-${ops.length + 1}`, op, target });
  if (route.kind === 'roll-only' || !from) return ops;
  const V = from.volume, Ap = geom.projArea;
  const flat = (h) => { const d = Math.sqrt(4 * V / (PI * h)); return { kind: 'upset', a: d, b: d, length: h, volume: V, area: V / h, perim: PI * d }; };
  if (route.kind === 'upset') add('upset', flat(Math.min(from.length, V / Ap)));
  else if (route.kind === 'open-die') {
    const round = isRound(geom), maxA = geom.maxSection?.area ?? geom.volume / geom.length;
    if (route.preform === 'upset' || areaOf({ kind: from.kind in FILL ? from.kind : 'rect', a: from.a, b: from.b || from.a }) < maxA) add('upset', flat(V / (maxA * 1.2)));
    const sideOf = (area) => Math.sqrt(area * (round ? 1.02 : 1));
    let runs = partRuns(geom);
    const total = runs.reduce((s, r) => s + r.len * r.area, 0);
    runs = runs.map((r) => ({ ...r, side: sideOf(r.area), share: r.len * r.area / total }));
    add('cog', { ...fromPieces(runs.map((r) => ({ len: r.share * V / (r.side * r.side), kind: 'square', a: r.side, b: r.side }))), runs: runs.map((r) => ({ side: r.side, volume: r.share * V })) });
    if (round) add('round', { ...fromPieces(runs.map((r) => { const d = Math.sqrt(4 * r.area / PI); return { len: r.share * V / r.area, kind: 'round', a: d, b: d }; })), runs: runs.map((r) => ({ d: Math.sqrt(4 * r.area / PI), volume: r.share * V })) });
  } else {                                                      // closed die
    const H = geom.volume / Ap, compact = geom.length < 1.6 * Math.sqrt(4 * Ap / PI);
    if (route.preform === 'upset' || (route.preform === 'none' && compact && from.length > from.a)) add('upset', flat(Math.max(1.6 * H, from.length / 2)));
    else if (route.preform === 'cogging') {
      const runs = partRuns(geom), total = runs.reduce((s, r) => s + r.len * r.area, 0);
      const r2 = runs.map((r) => ({ side: Math.sqrt(r.area), volume: r.len * r.area / total * V }));
      add('cog', { ...fromPieces(r2.map((r) => ({ len: r.volume / r.side ** 2, kind: 'square', a: r.side, b: r.side }))), runs: r2 });
    }
    const final = (h) => ({ kind: 'final', a: geom.bbox ? Ap / geom.length : Math.sqrt(Ap), b: h, length: geom.length, volume: V, area: V / geom.length, perim: geom.perimeter });
    add('block', final(1.3 * H));
    add('finish', final(H));
  }
  if (ops.length) ops[0].from = from;
  return ops;
}

/* ------------------------------------------------------------------ the hit schedule */

/** Flash land of the Neuberger-Moeckel rule (spec 4.3), used only when no volume balance was handed to hits(). */
function fallbackFlash(job, mat) {
  const f = job.losses?.flash;
  if (f?.t > 0 && f?.w > 0) return f;
  const W = job.geom.volume * rhoAt(mat, 293.15), t = (1.13 + 0.89 * Math.sqrt(W) - 0.017 * W) / 1000;
  return { t, w: t * (3 + 1.2 * Math.exp(-1.09 * W)), rule: 'neuberger' };
}

/** Every hit of the operations, in order. Pass Result.stock as the 4th argument (closed die: the flash). Temperatures are an estimate (plan.js runs the thermal model); below finishT it assumes a reheat. */
export function hits(job, ops, T0, stockResult, { temps = [] } = {}) {
  const forging = job.forging || {}, machine = forging.machine || {}, manip = forging.manip || {}, dies = forging.dies || {}, mat = job.material;
  const out = [];
  if (!ops || !ops.length) return out;
  const locks = new Map((forging.hits || []).filter((h) => h.locked !== false).map((h) => [h.i, h]));
  const finishT = job.heat?.finishT ?? mat.window?.Tmin ?? 0, startT = job.heat?.startT ?? T0;
  const [lo, hi] = manip.biteRatio || [0.4, 0.8];
  const overlap = (manip.overlap ?? 10) > 1 ? (manip.overlap ?? 10) / 100 : manip.overlap;
  const dieW = dies.width > 0 ? dies.width : Infinity;
  let shape = ops[0].from, T = T0;
  if (!shape) return out;

  const cool = (step) => {                                      // die chill and the air until the next hit, lumped
    const V = step.shape.volume, body = { rho: rhoAt(mat, step.T1), cp: cpAt(mat, step.T1), V };
    let t = step.T1;
    if (step.contact > 0 && step.contactFraction > 0) t = lumpedStep(t, step.contact, { ...body, A: step.contactFraction * surfaceOf(step.shape) }, { Ttool: dies.T ?? 500, hc: job.solver?.hcDie ?? 10000 });
    const wait = machine.perMin > 0 ? 60 / machine.perMin : 2;
    return lumpedStep(t, wait, { ...body, A: surfaceOf(step.shape) }, { Tinf: job.heat?.ambient ?? 293.15, h: job.solver?.hAir ?? 15, eps: mat.eps ?? 0.8 });
  };
  const take = (made, a, op) => {
    for (const step of splitHit(made, machine)) {
      step.i = step.hit = out.length; step.a = a; step.op = op;
      if (locks.has(step.i)) step.locked = true;
      out.push(step); shape = step.shape;
      T = cool(step);
      if (T < finishT) T = startT;
    }
  };
  const lockOf = () => locks.get(out.length);
  /** The hit about to be made is judged at the timeline's temperature for it when that is colder than the lumped one here. */
  const chill = () => { if (temps[out.length] < T) T = temps[out.length]; };
  let angle = 0;

  for (const op of ops) {
    if (out.length >= MAX_HITS) break;
    if (op.op === 'upset') {
      // an upset after drawing out works on the mean section
      if (shape.sections) shape = fromPieces([{ len: shape.length, kind: 'rect', a: Math.sqrt(shape.area), b: Math.sqrt(shape.area) }]);
      const L = lockOf();
      chill();
      take(upsetHit(shape, L?.gap ?? op.target.length, forging, mat, T), L?.a ?? 0, 'upset');
    } else if (op.op === 'cog') {
      const runs = op.target.runs, sides = runs.map((r) => r.side);
      const targetAt = (volumeBefore) => { let v = 0; for (let i = 0; i < runs.length; i++) { v += runs[i].volume; if (volumeBefore < v - 1e-12) return i; } return runs.length - 1; };
      for (let pass = 0; pass < 60 && out.length < MAX_HITS; pass++) {
        if (pass) { shape = turned(shape); angle = angle ? 0 : 90; }
        let x = 0, any = false, guard = 0;
        while (x < shape.length - 1e-6 && guard++ < 400 && out.length < MAX_HITS) {
          const list = pieces(shape);
          const i = cutAt(list, x);
          let before = 0; for (let k = 0; k < i; k++) before += areaOf(list[k]) * list[k].len;
          const p = list[i], r = targetAt(before + areaOf(p) * Math.min(p.len, 1e-6)), side = sides[r], L = lockOf();
          const h = p.b;
          const bite = Math.max(Math.min(dieW, manip.feedMax > 0 ? manip.feedMax : Infinity, hi * h), Math.min(dieW, lo * h));
          // never below the area of the target section: the width this pass leaves must still be at least the target side
          const floor = h * Math.min(1, side * side / (p.a * h)) ** (1 / (1 - cogSpread(bite, p.a)));
          const gap = L?.gap ?? Math.max(side, h * 0.8, floor);
          if ((h <= side * 1.01 || gap > h * 0.995) && !L) { x += p.len; continue; }
          chill();
          const made = cogHit(shape, L?.x ?? x, gap, bite, forging, mat, T);
          if (!(made.force > 0)) { x += Math.min(p.len, bite); continue; }
          any = true;
          const to = made.pressed.to;
          take(made, L?.a ?? angle, 'cog');
          x = Math.max(x + 1e-4, to - (to < shape.length - 1e-6 ? overlap * made.bite : 0));
          // what is left under the overlap is already at the gap
          if (to >= shape.length - 1e-6) break;
        }
        const done = pieces(shape);
        let v = 0;
        const ok = done.every((p) => { const side = sides[targetAt(v + areaOf(p) * p.len / 2)]; v += areaOf(p) * p.len; return (p.a <= side * 1.04 && p.b <= side * 1.04) || p.a * p.b <= side * side * 1.02; });
        if (ok || (!any && pass > 1)) break;
      }
    } else if (op.op === 'round') {
      // square to octagon to round: each bite lengthens the piece it covers
      for (const stage of ['octagon', 'round']) {
        const list = pieces(shape);
        let before = 0, x = 0, idx = 0;
        const runs = op.target.runs;
        const todo = list.map((p) => ({ ...p }));
        for (const p of todo) {
          const V = areaOf(p) * p.len;
          let v = 0, r = runs.length - 1; for (let i = 0; i < runs.length; i++) { v += runs[i].volume; if (before + V / 2 < v) { r = i; break; } }
          before += V;
          const d = runs[r].d;                                  // the octagon keeps 1 % more section than the round
          const area1 = Math.min(areaOf(p), PI / 4 * d * d * (stage === 'octagon' ? 1.01 : 1));
          const side = Math.sqrt(area1 / FILL[stage]), bite = Math.min(dieW, hi * d);
          const n = Math.max(1, Math.ceil(p.len / (bite * (1 - overlap)) - 1e-9));
          for (let k = 0; k < n && out.length < MAX_HITS; k++) {
            const li = p.len / n, l1 = li * areaOf(p) / area1, cur = pieces(shape);
            const i = cutAt(cur, x); cutAt(cur, x + li);
            cur[i] = { len: l1, kind: stage, a: side, b: side };
            const next = fromPieces(cur);
            chill();
            const phi = Math.max(Math.log(areaOf(p) / area1), Math.log(Math.max(p.a, p.b) / side), 0.02), v0 = speedOf(forging);
            const sigma = flowStress(mat, phi, v0 / side, T), flatW = (Math.SQRT2 - 1) * side;
            const q = bitePressure(sigma, flatW, side, frictionOf(forging)) / sigma;
            const travel = Math.max(0, Math.max(p.a, p.b) - side);
            const step = makeStep(forging, mat, T, {
              op: 'round', shape: next, gap: side, bite: Math.min(bite, l1), travel, reduction: 1 - side / Math.max(side, p.a, p.b), phi, phiDot: v0 / side, sigma,
              force: q * sigma * flatW * bite, energy: sigma * areaOf(p) * li * Math.max(Math.log(areaOf(p) / area1), 0) * q + sigma * flatW * bite * travel,
              contactArea: 2 * flatW * bite, x,
            });
            take(step, stage === 'octagon' ? 45 : 22.5, 'round');
            x += l1; idx++;
          }
        }
      }
    } else if (op.op === 'block' || op.op === 'finish') {
      const given = stockResult || job.stockResult;
      const stock = given?.flash?.t > 0 ? given : { billet: ops[0].from, flash: fallbackFlash(job, mat) };
      const g = job.geom, Ap = g.projArea, H = g.volume / Ap, t = stock.flash?.t || 0;
      const h0 = shape.kind === 'final' ? shape.b : shape.kind === 'upset' ? shape.length : Math.max(shape.a, shape.b);
      const h1 = Math.min(h0, op.target.b), phi = Math.max(0.05, Math.log(h0 / h1)), v = speedOf(forging);
      chill();
      const sigma = flowStress(mat, phi, v / h1, T);
      let force, extra = null;
      if (op.op === 'block') force = upsetPressure(sigma, Math.sqrt(4 * Ap / PI), h1, frictionOf(forging)) * Ap;
      else { extra = closedDieLoad(job, stock, mat, T); force = extra.slab; }
      const L = lockOf();
      const travel = Math.max(h0 - h1, t);
      const step = makeStep(forging, mat, T, {
        op: op.op, shape: { ...op.target }, gap: op.op === 'finish' ? t || h1 : h1, bite: g.length, travel, reduction: 1 - h1 / h0, phi, phiDot: v / h1, sigma,
        force, energy: op.target.volume * meanFlowStress(mat, 0, phi, v / h1, T) * phi * Math.max(1, force / (sigma * Ap)), contactArea: 2 * Ap, x: 0,
      });
      if (extra && (extra.slab < extra.factorLo || extra.slab > extra.factorHi)) addWarn(step, warn('closed_die_spread', 'warn', 'The two closed-die load estimates differ; plan for the larger one.', { slab: extra.slab, lo: extra.factorLo, hi: extra.factorHi }));
      if (H > 0 && t > 0 && t < 0.0008) addWarn(step, warn('thin_flash', 'warn', 'The flash land is very thin.', { t }));
      take(step, L?.a ?? 0, op.op);
    }
  }
  return out;
}
