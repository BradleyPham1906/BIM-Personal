/* SPDX-License-Identifier: Apache-2.0 */
/**
 * reducer.js - reducer rolling of a stepped preform (lane B, tier T1). DOM-free, own code, SI units (m, K, angles in radians).
 *
 * Each preform section is rolled from the billet section in oval / round pairs with an equal elongation per pass, so its volume is kept:
 * billet length per section = section volume / billet area. Loads are the equivalent-rectangle flat-rolling formulas of rolling.js.
 * Roll segments: arc length rolled s = Rw theta (1 + Sf), Rw = (roll diameter - section height) / 2, so theta = s / (Rw (1 + Sf)).
 * PARTIAL: the elongation limit and groove forms are typical values, the segment rule is kinematic only (no lead-in, fillets or flash).
 */
import { adiabaticRise } from './materials.js';
import { grooveFor, groovePass, makeShape, warning, ELONG_LIMITS } from './rolling.js';

const worst = (a, b) => (a === 'over' || b === 'over' ? 'over' : a === 'ok' || b === 'ok' ? 'ok' : 'na');

/** plan(job, billet, stepped [{x0,x1,d}], T0) -> { passes:[Step], rolls:[{ pass, theta[], depth[], width[] }] } */
export function plan(job, billet, stepped, T0) {
  // a pass the rolls will not bite is planned again with two more passes (a smaller draft each), as far as the pass limit allows
  const limit = job.reducer.maxPasses || 0;
  let res = planWith(job, billet, stepped, T0, 0);
  for (let extra = 2; extra <= 12 && res.passes.some((p) => p.warnings.some((w) => w.code === 'bite_refused')); extra += 2) {
    if (limit && res.passes.length + 2 > limit) break;
    res = planWith(job, billet, stepped, T0, extra);
  }
  return res;
}

function planWith(job, billet, stepped, T0, extra) {
  const mat = job.material, red = job.reducer, mill = { ...job.rolling.mill, rollDia: red.rollDia };
  const lim = red.maxElong || ELONG_LIMITS['round-oval-round'];
  const A0 = billet.area;
  const parts = stepped.map((s) => {
    const area = Math.PI * s.d * s.d / 4, target = Math.min(area, A0), volume = area * (s.x1 - s.x0);
    return { d: s.d, area, target, volume, tooBig: area > A0 * (1 + 1e-6) };
  });
  const need = Math.max(...parts.map((p) => Math.log(A0 / p.target) / Math.log(lim)));
  let n = Math.max(2, Math.ceil(need - 1e-9));
  if (n % 2) n++;
  n += extra;
  const max = Math.max(2, (red.maxPasses || n) - ((red.maxPasses || n) % 2));
  const short = n > max;
  if (short) n = max;
  let cur = parts.map((p) => makeShape(billet.kind === 'rect' ? 'rect' : billet.kind, billet.a, billet.b, p.volume, billet.r || 0, A0));
  const passes = [], rolls = [];
  let t = 0, T = T0;
  for (let k = 1; k <= n; k++) {
    const kind = k % 2 ? 'oval' : 'round';
    const warnings = [], seen = new Set();
    const out = [], slips = [];
    let gap = Infinity, force = 0, torque = 0, power = 0, energy = 0, dt = 0, phi = 0, phiDot = 0, sigma = 0, contact = 0, rise = 0;
    const check = { force: 'na', torque: 'na', power: 'na', energy: 'na', stroke: 'na' };
    parts.forEach((p, j) => {
      const area = k === n ? p.target : A0 * Math.pow(p.target / A0, k / n);
      if (area > cur[j].area * (1 - 1e-6)) { out.push(cur[j]); slips.push(0); return; }
      const step = groovePass(cur[j], grooveFor(kind, cur[j], cur[j].area / area), mill, mat, T);
      out.push(step.shape); slips.push(step.slip);
      gap = Math.min(gap, step.gap);                                  // the tightest roll gap of the segment roll
      force = Math.max(force, step.force); torque = Math.max(torque, step.torque); power = Math.max(power, step.power);
      phi = Math.max(phi, step.phi); phiDot = Math.max(phiDot, step.phiDot); sigma = Math.max(sigma, step.sigma); contact = Math.max(contact, step.contact);
      energy += step.energy; dt += step.dt;
      rise += (step.sigma ? adiabaticRise(mat, step.sigma, step.phi, T, mill.beta ?? 0.9) : 0) * p.volume;
      for (const key of ['force', 'torque', 'power']) check[key] = worst(check[key], step.check[key]);
      for (const w of step.warnings) if (!seen.has(w.code)) { seen.add(w.code); warnings.push({ ...w, vars: { ...w.vars, section: j + 1 } }); }
    });
    if (short && k === 1) warnings.push(warning('pass_elongation', 'error', 'The pass limit forces an elongation above the limit: allow more passes or use a smaller billet.', { needed: Math.ceil(need), allowed: max }));
    if (k === 1 && parts.some((p) => p.tooBig)) warnings.push(warning('no_size', 'error', 'A preform section is larger than the billet: rolling cannot enlarge it.'));
    let x = 0;
    const sections = out.map((s) => { const q = { x0: x, x1: x + s.length, kind: s.kind, a: s.a, b: s.b }; x = q.x1; return q; });
    const volume = out.reduce((a, s) => a + s.volume, 0);
    const shape = { kind: 'stepped', a: Math.max(...out.map((s) => s.a)), b: Math.max(...out.map((s) => s.b)), length: x, volume, area: volume / x,
      perim: out.reduce((a, s) => a + s.perim * s.length, 0) / x, sections };
    const T1 = T + rise / volume;
    const pass = { i: k - 1, kind: 'pass', station: 'mill', t0: t, dt, T0: T, T1, Tsurf: T1, Tcore: T1, shape, turn: k > 1 ? 90 : 0, groove: { kind },
      gap: Number.isFinite(gap) ? gap : 0.08 * shape.b,
      reduction: 1 - shape.area / (volume / cur.reduce((a, s) => a + s.length, 0)), phi, phiDot, sigma, force, torque, power, energy, contact, check, warnings, model: 't1' };
    pass.slips = slips;
    passes.push(pass);
    const seg = rollSegment(pass, mill);
    if (seg.theta[seg.theta.length - 1] > 2 * Math.PI) warnings.push(warning('pass_elongation', 'error', 'The preform is longer than one turn of the roll: use larger rolls or a shorter preform.', { turns: seg.theta[seg.theta.length - 1] / (2 * Math.PI) }));
    rolls.push({ pass: k - 1, ...seg });
    cur = out;
    t += dt + (job.rolling.interpass ?? 0);
    T = T1;                                                         // cooling between passes is applied by the timeline (plan.js)
  }
  return { passes, rolls };
}

/** Groove depth (half the section height) and width against roll angle for one reducer pass. slip: one number for all, else the pass's own. */
export function rollSegment(pass, mill, slip = null) {
  const theta = [], depth = [], width = [];
  let angle = 0;
  pass.shape.sections.forEach((s, j) => {
    const Rw = (mill.rollDia - s.b) / 2, Sf = slip ?? pass.slips?.[j] ?? 0;
    const next = angle + (s.x1 - s.x0) / (Rw * (1 + Sf));
    theta.push(angle, next); depth.push(s.b / 2, s.b / 2); width.push(s.a, s.a);
    angle = next;
  });
  return { theta, depth, width };
}
