/* SPDX-License-Identifier: Apache-2.0 */
/**
 * schema.js - the contract between the parts of the Rolling and Forging add-on (spec sections 5.2 to 5.5) and the job check. DOM-free, imports nothing.
 *
 * UNITS: SI (m, kg, s, N, Pa, J, W) and KELVIN. Angles in degrees. finish[].minutes in minutes.
 *
 * Geom     { volume, surface?, mass?, bbox:{min,max}, axis:[3], length, x:Float64Array(k), area:Float64Array(k), projArea, perimeter, rasterCell, maxSection:{area,width,height} }
 * Material { id, name, family, provenance, law:'hensel-spittel'|'sellars-tegart', hs?:{A,m1,m2,m3,m4,m5?,m8?}, st?:{A,alpha,n,Q}, rho, cp, k (number or [[T,v]]), eps,
 *            window:{Tmin,Tmax,Toverheat}, scale?, E?, nu? }
 * Job      { geom, material, route:{kind,preform}, part:{machining,draft,cornerR}, stock, losses:{scaleModel,scalePct?,flash,machining?}, rolling, reducer, forging, heat, finish, program, sim, solver, cost }
 *          The machining allowance is read from job.part.machining, else job.losses.machining.
 * Shape    { kind:'round'|'square'|'rect'|'oval'|'diamond'|'octagon'|'stepped'|'upset'|'final', a, b, r?, length, volume, area, perim, sections?, barrel? }
 * Step     { i, kind, station, op?, t0, dt, T0, T1, Tsurf, Tcore, shape, hit?, x?, a?, gap?, bite?, groove?, turn?, speed?, reduction?, phi?, phiDot?, sigma?, force?, torque?,
 *            power?, energy?, blows?, contact?, check?, locked?, model, note?, warnings? }
 *          Step.i is the TIMELINE number (0, 10, 20, ...; reheats take i+1..i+3): heat.reheats[].after and noReheatAfter use it.
 *          Step.hit is the ORDINAL of a forging hit: forging.hits[].i (locks) uses it. A pass lock (rolling.passes[].i) is the pass ordinal.
 * Result   { stock, massdist, rolling:{passes,summary}, reducer:{passes,rolls}|null, forging:{ops,hits,summary}, thermal, timeline, totalTime, sim, cost, warnings, stubs, missing }
 * Warning  { code, severity:'info'|'warn'|'error', text, vars }
 *
 * THERMAL REHEAT RULE (plan.js): the SURFACE temperature is judged just before the work starts, the MEAN temperature just after it. The surface under a die or a roll
 * chills far below the finish temperature while in contact; judging it there would reheat after every hit.
 * FINITE ELEMENT INPUT (fem2d.run): w = billet diameter (axisymmetric) or the length of bar modeled (plane strain); h = height; dies.width = bite; depth = bar width;
 * fem.u0 = fraction of the die speed. Forces for deep indentations (h/b above 1) are UPPER estimates, and every place that shows them says so.
 */
export const WARNING_CODES = ['bite_refused', 'pass_overfill', 'pass_underfill', 'pass_elongation', 'mill_force', 'mill_torque', 'mill_power', 'press_force', 'press_energy', 'press_stroke',
  'hit_split', 'slender', 'below_window', 'overheat', 'long_soak', 'heats_max', 'scale_high', 'no_size', 'fem_mesh_limit', 'fem_not_converged', 't1_t2_differ',
  'closed_die_spread', 'draft_low', 'radius_small', 'thin_flash', 'program_dry_run'];
/** The keys of a Result and what each must be ('object' | 'array' | 'number' | '?' = may be null). */
export const RESULT_KEYS = { stock: 'object', massdist: 'object', rolling: 'object', reducer: '?', forging: 'object', thermal: 'object', timeline: 'array', totalTime: 'number',
  sim: '?', cost: 'object', warnings: 'array', stubs: 'array', missing: 'array' };

const finite = (v) => typeof v === 'number' && Number.isFinite(v);
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/** Check a Job. Returns { ok, errors: [string], warnings: [string] }; never throws. */
export function validateJob(job) {
  const errors = [], warnings = [];
  if (!isObj(job)) return { ok: false, errors: ['job missing'], warnings };
  const need = (ok, msg) => { if (!ok) errors.push(msg); return ok; };
  const pos = (v, what) => need(finite(v) && v > 0, what + ': a number above zero');
  const kelvin = (v, what) => need(finite(v) && v > 200 && v < 2500, what + ': a temperature in kelvin');
  for (const k of ['geom', 'material', 'route', 'stock', 'losses', 'forging', 'heat']) need(isObj(job[k]), k + ' missing');
  if (errors.length) return { ok: false, errors, warnings };

  const g = job.geom;
  pos(g.volume, 'part volume'); pos(g.length, 'part length'); pos(g.projArea, 'projected area'); pos(g.perimeter, 'outline perimeter');
  need(g.x && g.area && g.x.length === g.area.length && g.x.length >= 4, 'part sections: two lists of one length');
  need(isObj(g.maxSection) && g.maxSection.area > 0, 'largest section');

  const m = job.material;
  if (m.law === 'hensel-spittel') {
    need(isObj(m.hs) && ['A', 'm1', 'm2', 'm3', 'm4'].every((k) => finite(m.hs[k])), 'material: Hensel-Spittel needs A, m1, m2, m3, m4');
    for (const k of ['m5', 'm8']) need(!m.hs || m.hs[k] === undefined || finite(m.hs[k]), 'material: ' + k + ' is a number');
  } else if (m.law === 'sellars-tegart') need(isObj(m.st) && ['A', 'alpha', 'n', 'Q'].every((k) => finite(m.st[k]) && m.st[k] > 0), 'material: Sellars-Tegart needs A, alpha, n, Q');
  else errors.push('material: the flow stress law is hensel-spittel or sellars-tegart');
  for (const k of ['rho', 'cp', 'k']) need((finite(m[k]) && m[k] > 0) || (Array.isArray(m[k]) && m[k].length > 0), 'material: ' + k);
  need(isObj(m.window) && m.window.Tmin < m.window.Tmax, 'material: forging window');

  need(['closed-die', 'open-die', 'upset', 'roll-only'].includes(job.route.kind), 'route');
  pos(job.stock.barLength, 'bar length');

  const h = job.heat;
  kelvin(h.startT, 'start temperature'); kelvin(h.finishT, 'finish temperature');
  if (isObj(h.furnace) && h.furnace.kind !== 'induction') {
    kelvin(h.furnace.T, 'furnace temperature');
    if (finite(h.furnace.T) && finite(h.startT)) need(h.furnace.T > h.startT - 20, 'furnace temperature: at least the start temperature');
  }
  need(finite(h.startT) && finite(h.finishT) && h.finishT < h.startT, 'finish temperature: below the start temperature');
  if (finite(h.startT) && m.window && h.startT > m.window.Toverheat) warnings.push('the start temperature is above the overheat limit of the material');
  if (finite(h.startT) && m.window && h.startT < m.window.Tmin) warnings.push('the start temperature is below the forging window of the material');

  if (job.route.kind !== 'roll-only') {
    const mc = job.forging.machine;
    if (need(isObj(mc), 'forging machine')) { pos(mc.force, 'press force'); pos(mc.speed, 'ram speed'); }
  }
  if (job.route.kind === 'roll-only' || (job.rolling && job.rolling.on !== false) || job.route.preform === 'reducer-roll') {
    const mill = job.rolling && job.rolling.mill;
    if (need(isObj(mill), 'mill')) { pos(mill.rollDia, 'roll diameter'); pos(mill.rpm, 'roll speed'); pos(mill.mu, 'roll friction'); }
  }
  if (job.route.preform === 'reducer-roll') need(isObj(job.reducer) && job.reducer.rollDia > 0, 'reducer rolls');
  return { ok: errors.length === 0, errors, warnings };
}
