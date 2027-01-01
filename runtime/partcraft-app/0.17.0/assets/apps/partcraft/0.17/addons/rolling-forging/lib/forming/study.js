/* SPDX-License-Identifier: Apache-2.0 */
/**
 * study.js - the study orchestrator of Rolling and Forging (UI lane). DOM-free. It is the ONLY converter from panel units (mm, MPa, kN, kNm, kW, kJ, degC, %)
 * to the engines' SI units, and it calls the engine modules in STEP_ORDER, collects their warnings and reports progress and cancel.
 *
 *   loadEngine(importer, names) -> { mods, missing }
 *   buildJob({ setup, geom, material }) -> Job                      material = materials.getMaterial(id); geom = geometry.measure(...)
 *   runStudy(job, { engine, onProgress, isCancelled, yieldFn }) -> Promise<Result>      job.simOnly = { hit } runs only the finite element model
 *   mergeResult(res, part) · metrics(result) · errorsOf(result) · inPlaceRunner(engine) · draftFaces(faces, stroke, draftDeg)
 */
export const STEP_ORDER = ['stock', 'massdist', 'rolling', 'reducer', 'forging', 'timeline', 'sim', 'cost'];
export const ALL_MODULES = ['schema', 'setup', 'materials', 'thermal', 'geometry', 'stock', 'rolling', 'reducer', 'forging', 'fem2d', 'plan', 'program', 'post', 'traveler', 'animate', 'cost', 'export'];
const K = 273.15, mm = 1e-3, PI = Math.PI;
const cancelled = () => Object.assign(new Error('canceled'), { code: 'cancelled' });
const num = (v) => typeof v === 'number' && Number.isFinite(v);

export async function loadEngine(importer, names = ALL_MODULES) {
  const mods = {}, missing = [];
  for (const n of names) { try { mods[n] = await importer(n); } catch { mods[n] = null; missing.push(n); } }
  return { mods, missing };
}
export function mergeResult(res, part) {
  if (!part || typeof part !== 'object') return res;
  for (const [k, v] of Object.entries(part)) {
    if (k === 'warnings') res.warnings = (res.warnings || []).concat(v || []);
    else if (v && typeof v === 'object' && !Array.isArray(v) && !ArrayBuffer.isView(v) && res[k] && typeof res[k] === 'object' && !Array.isArray(res[k])) res[k] = { ...res[k], ...v };
    else res[k] = v;
  }
  return res;
}

/** Material overrides of setup.material.over: keys such as window.Tmax (degC), eps, rho, hs.A (MPa). */
function applyOver(mat, over = {}) {
  const m = JSON.parse(JSON.stringify(mat));
  for (const [path, v] of Object.entries(over)) {
    if (!num(v)) continue;
    const ks = path.split('.'); if (ks.some((k) => k === '__proto__' || k === 'constructor' || k === 'prototype')) continue;
    let o = m; for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]] || (o[ks[i]] = {});
    const last = ks[ks.length - 1];
    o[last] = path.startsWith('window.') ? v + K : path === 'hs.A' ? v * 1e6 : v;
  }
  return m;
}

/** The panel's settings + the part's geometry + a material -> a Job in SI and kelvin. Pure and deterministic. */
export function buildJob({ setup, geom, material }) {
  const s = setup, mat = material ? applyOver(material, s.material.over) : null;
  const h = s.heat, fu = h.furnace;
  const startT = h.startT ?? (mat && mat.window ? mat.window.Tmax - K : 1200);
  const finishT = h.finishT ?? (mat && mat.window ? mat.window.Tmin - K : 900);
  const st = s.stock, f = s.losses.flash, r = s.rolling, fg = s.forging, mc = fg.machine;
  const needsRoll = r.on || s.route.kind === 'roll-only';
  const fr = fg.friction;
  const sizePair = (p) => p.map((x) => x * mm);
  return {
    geom, material: mat,
    route: { ...s.route },
    part: { machining: s.part.machining * mm, draft: s.part.draft, cornerR: s.part.cornerR * mm },
    stock: { form: st.form, size: st.size ? sizePair(st.size) : null, sizes: st.sizes, custom: st.custom.map((x) => x * mm), barLength: st.barLength * mm, kerf: st.kerf * mm, endLoss: st.endLoss * mm,
      cut: st.cut, tong: st.tong * mm, slug: st.slug * 1e-9, slender: st.slender },
    losses: { scaleModel: s.losses.scaleModel, scalePct: s.losses.scalePct ?? undefined, flash: { rule: f.rule, t: f.t * mm, w: f.w * mm, gutter: f.gutter } },
    rolling: {
      on: needsRoll, from: { form: r.from.form, size: sizePair(r.from.size) },
      mill: { rollDia: r.mill.rollDia * mm, barrel: r.mill.barrel * mm, rpm: r.mill.rpm, maxForce: r.mill.maxForce * 1e3, maxTorque: r.mill.maxTorque * 1e3, maxPower: r.mill.maxPower * 1e3, rollT: r.mill.rollT + K, mu: r.mill.mu },
      sequence: r.sequence, maxElong: r.maxElong ?? undefined, interpass: r.interpass,
      passes: r.passes.map((p) => ({ i: p.i, locked: p.locked, gap: p.gap === null ? null : p.gap * mm, turn: p.turn })),
    },
    reducer: { rollDia: s.reducer.rollDia * mm, maxPasses: s.reducer.maxPasses, sections: s.reducer.sections, maxElong: s.reducer.maxElong ?? undefined },
    forging: {
      machine: { kind: mc.kind, force: mc.force * 1e3, energy: mc.energy * 1e3, stroke: mc.stroke * mm, speed: mc.speed * mm, crank: { r: mc.crank.r * mm, l: mc.crank.l * mm, rated: mc.crank.rated * mm }, blowEff: mc.blowEff, perMin: mc.perMin },
      dies: { kind: fg.dies.kind, width: fg.dies.width * mm, T: fg.dies.T + K, material: fg.dies.material },
      friction: { model: fr.model, m: fr.m ?? undefined, mu: fr.mu ?? undefined, lubricant: fr.lubricant },
      manip: { feedMax: fg.manip.feedMax * mm, rotStep: fg.manip.rotStep, biteRatio: fg.manip.biteRatio.slice(), overlap: fg.manip.overlap },
      hits: fg.hits.map((x) => ({ i: x.i, locked: x.locked, x: x.x === null ? undefined : x.x * mm, a: x.a ?? undefined, gap: x.gap === null ? undefined : x.gap * mm })),
    },
    heat: {
      furnace: { kind: fu.kind, T: (fu.T ?? startT + 50) + K, eps: fu.eps, h: fu.h, power: fu.power * 1e3 },
      startT: startT + K, finishT: finishT + K, ambient: h.ambient + K, transfer: h.transfer, soak: h.soak, maxHeats: h.maxHeats,
      reheats: h.reheats.map((x) => ({ after: x.after, locked: x.locked })), noReheatAfter: h.noReheatAfter.slice(),
    },
    finish: s.finish.map((x) => ({ ...x })),
    program: JSON.parse(JSON.stringify(s.program)),
    sim: JSON.parse(JSON.stringify(s.sim)),
    solver: JSON.parse(JSON.stringify(s.solver)),
    cost: { ...s.cost },
  };
}

/** Planar faces whose draft against the die stroke is below the given angle (our own rule of thumb, typical). faces: [{ name?, n:[3] }]. */
export function draftFaces(faces, stroke, draftDeg) {
  if (!stroke || !(draftDeg > 0)) return [];
  const limit = Math.sin(draftDeg * PI / 180);
  return (faces || []).map((f, i) => ({ f, i })).filter(({ f }) => f && f.n && Math.abs(f.n[0] * stroke[0] + f.n[1] * stroke[1] + f.n[2] * stroke[2]) < limit - 1e-9)
    .map(({ f, i }) => ({ face: f.name || 'face ' + (i + 1), angle: +(Math.asin(Math.min(1, Math.abs(f.n[0] * stroke[0] + f.n[1] * stroke[1] + f.n[2] * stroke[2]))) * 180 / PI).toFixed(1) }));
}

/* ------------------------------------------------------------------ finite element */
/** The fem2d input of one scheduled hit (upset: axisymmetric; cogging: one plane-strain bite); null when the hit is another kind. */
export function femInput(job, res, hitNo) {
  const hits = (res.forging && res.forging.hits) || [], h = hits[hitNo];
  if (!h || !(h.gap > 0) || !(h.travel > 0) || (h.op !== 'upset' && h.op !== 'cog')) return null;
  const prev = hitNo ? hits[hitNo - 1].shape : lastMillShape(res) || (res.stock && res.stock.billet);
  const fr = job.forging.friction, friction = { model: fr.model, m: fr.m, mu: fr.mu };
  const h0 = h.gap + h.travel, base = { mat: job.material, T0: h.T0, speed: job.forging.machine.speed, friction, gapEnd: h.gap, h: h0, fem: { ...job.sim.fem, Tinf: job.heat.ambient } };
  if (h.op === 'upset') return { ...base, kind: 'axi', w: Math.sqrt(4 * h.shape.volume / (PI * h0)), dies: { width: job.forging.dies.width, T: job.forging.dies.T } };
  const bite = h.bite, len = (prev && prev.length) || 3 * bite;
  return { ...base, kind: 'plane', w: Math.max(bite, Math.min(len, 3 * bite)), depth: (prev && prev.a) || bite, dies: { width: bite, T: job.forging.dies.T } };
}
export const femHit = (res) => { const hits = (res.forging && res.forging.hits) || []; const k = hits.findIndex((h) => (h.op === 'upset' || h.op === 'cog') && h.travel > 0); return k < 0 ? null : k; };
const lastMillShape = (res) => {
  const list = (res.reducer && res.reducer.passes && res.reducer.passes.length ? res.reducer.passes : res.rolling && res.rolling.passes) || [];
  return list.length ? list[list.length - 1].shape : null;
};

export function simulate(job, res, hitNo, { engine, frictionFor, onProgress = () => {}, isCancelled = () => false } = {}) {
  const inp = femInput(job, res, hitNo);
  if (!inp) return null;
  const table = (frictionFor || engine.mods.materials.frictionFor)(job.forging.friction.lubricant);
  inp.friction = { model: inp.friction.model, m: inp.friction.m ?? table.m, mu: inp.friction.mu ?? table.mu };
  const r = engine.mods.fem2d.run(inp, (f) => { if (isCancelled()) throw cancelled(); onProgress(f); }, isCancelled);
  if (r.stopped === 'cancelled') throw cancelled();
  const row = res.timeline.find((s) => s.kind === 'hit' && s.hit === hitNo);
  return { ...r, step: row ? row.i : null, hit: hitNo, hitForce: res.forging.hits[hitNo].force, deep: inp.kind === 'plane' && inp.h / inp.dies.width > 1 };
}

/* ------------------------------------------------------------------ one temperature */
const COLDER_K = 1, TEMP_ROUNDS = 6;
/** The timeline's mean temperature as each hit / pass starts, matched to the engine's own step. */
const timelineRows = (timeline, kind, list) => timeline.filter((s) => s.kind === kind).map((row, n) => ({ row, step: kind === 'hit' ? list[row.hit] : list[n] })).filter((x) => x.step);
/** Force, torque, power and energy scale with the flow stress: take a step (and its timeline row) to the colder temperature and judge it again. */
function rejudge(job, mods, { row, step }, kind) {
  const flow = mods.materials && mods.materials.flowStress;
  if (!flow || !(step.phi > 0) || !(row.T0 < step.T0 - COLDER_K)) return;
  const was = flow(job.material, step.phi, step.phiDot, step.T0), r = was > 0 ? flow(job.material, step.phi, step.phiDot, row.T0) / was : 1;
  step.T1 += row.T0 - step.T0; step.T0 = row.T0;
  if (!(r > 1)) return;
  for (const k of ['sigma', 'force', 'torque', 'power', 'energy']) if (num(step[k])) step[k] *= r;
  if (kind === 'hit') mods.forging.recheck(step, job.forging.machine || {});
  else {
    const mill = job.rolling.mill || {};
    for (const [key, v, lim, code, text] of [['force', step.force, mill.maxForce, 'mill_force', 'The roll force is above the mill limit.'],
      ['torque', 2 * step.torque, mill.maxTorque, 'mill_torque', 'The rolling torque is above the mill limit.'],
      ['power', step.power, mill.maxPower, 'mill_power', 'The rolling power is above the mill limit.']]) {
      if (!(lim > 0) || !(v > lim)) continue;
      step.check[key] = 'over';
      if (!step.warnings.some((w) => w.code === code)) step.warnings.push({ code, severity: 'error', text, vars: { max: lim } });
    }
  }
  for (const k of ['sigma', 'force', 'torque', 'power', 'energy', 'blows']) if (step[k] !== undefined) row[k] = step[k];
  row.check = { ...step.check }; row.warnings = [...step.warnings];
}

/* ------------------------------------------------------------------ the run */
function collect(res, list, step) {
  for (const w of list || []) {
    if (!w || !w.code) continue;
    const seen = res.warnings.find((x) => x.code === w.code);
    if (seen) { seen.vars.count = (seen.vars.count || 1) + ((w.vars && w.vars.count) || 1); if (w.severity === 'error') seen.severity = 'error'; continue; }
    res.warnings.push({ code: w.code, severity: w.severity || 'warn', text: w.text || w.code, vars: { ...(w.vars || {}), count: (w.vars && w.vars.count) || 1, ...(step !== undefined ? { step } : {}) } });
  }
}
const max = (list, k) => list.reduce((m, s) => Math.max(m, num(s[k]) ? s[k] : 0), 0);
const sum = (list, k) => list.reduce((m, s) => m + (num(s[k]) ? s[k] : 0), 0);

function formingOnce(job, mods, heats, emit) {
  const res = { stock: null, massdist: null, rolling: { passes: [], summary: null }, reducer: null, forging: { ops: [], hits: [], summary: null }, thermal: null, timeline: [], totalTime: 0, sim: null, cost: null, warnings: [], stubs: [], missing: [] };
  const stub = (n) => { if (mods[n] && mods[n].STUB && !res.stubs.includes(n)) res.stubs.push(n); };
  const need = (n) => { if (!mods[n]) { res.missing.push(n); return false; } stub(n); return true; };
  const T0 = job.heat.startT;
  emit('stock', 0);
  if (!need('stock')) throw new Error('The stock engine is missing.');
  const stock = mods.stock.volumeBalance(job, heats ? { heats } : {});
  collect(res, stock.warnings); delete stock.warnings; res.stock = stock;
  emit('massdist', 0);
  res.massdist = mods.stock.massDistribution(job, stock);
  emit('rolling', 0);
  let billet = stock.billet;
  if (job.rolling.on && need('rolling')) {
    const passes = mods.rolling.schedule(job, stock.billet, stock.target, T0);
    if (passes.length) billet = passes[passes.length - 1].shape;
    res.rolling = { passes, summary: { n: passes.length, forceMax: max(passes, 'force'), torqueMax: max(passes, 'torque'), powerMax: max(passes, 'power'), exitT: passes.length ? passes[passes.length - 1].T1 : T0, totalElong: stock.billet.area / billet.area } };
  } else res.rolling.summary = { n: 0, forceMax: 0, torqueMax: 0, powerMax: 0, exitT: T0, totalElong: 1 };
  emit('reducer', 0);
  if (job.route.preform === 'reducer-roll' && need('reducer')) {
    const r = mods.reducer.plan(job, billet, res.massdist.stepped, T0);
    res.reducer = r;
    if (r.passes.length) billet = r.passes[r.passes.length - 1].shape;
  }
  emit('forging', 0);
  const forged = job.route.kind !== 'roll-only' && need('forging');
  const ops = forged ? mods.forging.sequence(job, billet) : [];
  const temps = [];                                             // per hit, the coldest temperature the timeline has given it
  let hits = [], t = null;
  if (!need('plan') || !need('thermal')) throw new Error('The timeline or thermal engine is missing.');
  for (let round = 1; ; round++) {
    if (forged) hits = mods.forging.hits(job, ops, T0, stock, { temps });
    if (round === 1) emit('timeline', 0);
    t = mods.plan.buildTimeline(job, { stock, rolling: res.rolling, reducer: res.reducer, forging: { ops, hits } }, { thermal: mods.thermal, materials: mods.materials });
    let colder = false;
    for (const { row, step } of timelineRows(t.timeline, 'hit', hits)) if (row.T0 < step.T0 - COLDER_K && !(temps[row.hit] <= row.T0 + COLDER_K)) { temps[row.hit] = row.T0; colder = true; }
    if (!colder || round >= TEMP_ROUNDS) break;
  }
  // what the rounds left, and every mill pass, is judged at the colder of the two temperatures
  for (const x of timelineRows(t.timeline, 'hit', hits)) rejudge(job, mods, x, 'hit');
  const mill = [...((res.rolling && res.rolling.passes) || []), ...((res.reducer && res.reducer.passes) || [])];
  for (const x of timelineRows(t.timeline, 'pass', mill)) rejudge(job, mods, x, 'pass');
  mill.forEach((p) => collect(res, p.warnings));
  if (res.rolling.passes.length) Object.assign(res.rolling.summary, { forceMax: max(res.rolling.passes, 'force'), torqueMax: max(res.rolling.passes, 'torque'), powerMax: max(res.rolling.passes, 'power') });
  if (forged) {
    let closedDie = null;
    if (job.route.kind === 'closed-die') { const last = hits[hits.length - 1]; closedDie = mods.forging.closedDieLoad(job, stock, job.material, last ? last.T0 : job.heat.finishT); }
    hits.forEach((h) => collect(res, h.warnings));
    res.forging = { ops: ops.map((o) => ({ id: o.id, op: o.op, first: hits.findIndex((h) => h.op === o.op), last: hits.map((h) => h.op).lastIndexOf(o.op) })), hits,
      summary: { n: hits.length, forceMax: max(hits, 'force'), energyTotal: sum(hits, 'energy'), blows: sum(hits, 'blows'), closedDie } };
  } else res.forging.summary = { n: 0, forceMax: 0, energyTotal: 0, blows: 0, closedDie: null };
  res.timeline = t.timeline; res.thermal = t.thermal; res.totalTime = t.totalTime;
  collect(res, t.warnings);
  return res;
}

export async function runStudy(job, { engine, onProgress = () => {}, isCancelled = () => false, yieldFn } = {}) {
  if (!engine) throw new Error('no engine');
  const mods = engine.mods, yld = yieldFn || (() => new Promise((r) => setTimeout(r, 0)));
  let last = 0;
  const report = (step, fraction, overall) => { last = Math.max(last, Math.min(1, overall)); onProgress({ step, fraction, overall: last }); };
  const check = () => { if (isCancelled()) throw cancelled(); };
  if (job.simOnly) {
    check();
    const sim = simulate(job, job.simOnly.result, job.simOnly.hit, { engine, isCancelled, onProgress: (f) => report('sim', f, f) });
    report('sim', 1, 1);
    return { sim, warnings: sim ? sim.warnings : [], stubs: [], missing: [] };
  }
  if (mods.schema) { const v = mods.schema.validateJob(job); if (!v.ok) throw Object.assign(new Error(v.errors.join('; ')), { code: 'bad_job' }); }
  const share = { stock: 0.05, massdist: 0.1, rolling: 0.2, reducer: 0.3, forging: 0.4, timeline: 0.55, sim: 0.75, cost: 0.95 };
  const emit = (step, f) => { check(); report(step, f, share[step] + 0.01 * f); };
  let res = formingOnce(job, mods, null, emit);
  await yld(); check();
  // the volume balance assumed one heat; when the timeline needs more, the scale loss (and so the billet) changes: plan once more
  const assumed = Math.max(1, 1 + job.heat.reheats.length);
  if (res.thermal && res.thermal.heats > assumed) { res = formingOnce(job, mods, res.thermal.heats, emit); await yld(); check(); }
  if (job.route.kind !== 'roll-only' && job.sim.tier === 't2' && mods.fem2d) {
    const k = femHit(res);
    if (k !== null) {
      report('sim', 0, share.sim);
      res.sim = simulate(job, res, k, { engine, isCancelled, onProgress: (f) => report('sim', f, share.sim + 0.19 * f) });
      if (res.sim) collect(res, res.sim.warnings);
    }
    await yld(); check();
  }
  report('cost', 0, share.cost);
  if (mods.cost) res.cost = mods.cost.run(job, res); else res.missing.push('cost');
  if (job.route.kind === 'closed-die') {
    if (job.part.draft < 5) collect(res, [{ code: 'draft_low', severity: 'warn', text: 'The draft angle is low for a closed die.', vars: { draft: job.part.draft } }]);
    if (job.part.cornerR < 0.002) collect(res, [{ code: 'radius_small', severity: 'warn', text: 'The corner radius is small for a closed die.', vars: { radius: +(job.part.cornerR * 1000).toFixed(1) } }]);
  }
  report('cost', 1, 1);
  return res;
}
export const inPlaceRunner = (engine) => (job, { onProgress, signal } = {}) => runStudy(job, { engine, onProgress, isCancelled: () => !!(signal && signal.aborted) });
export function errorsOf(res) { return (res.warnings || []).filter((w) => w.severity === 'error'); }

/** Key numbers in display units (kg, kN, kJ, kW, s, currency); null when the result has none. */
export function metrics(res) {
  const st = res.stock || {}, f = res.forging && res.forging.summary, r = res.rolling && res.rolling.summary;
  const red = (res.reducer && res.reducer.passes) || [];
  const v = (x, k = 1) => (num(x) && x > 0 ? x * k : null);
  return {
    mass: v(st.mass), cutLength: v(st.cutLength, 1e3), yield: st.bar ? v(st.bar.yield, 100) : null, heats: res.thermal ? res.thermal.heats : null,
    passes: (r ? r.n : 0) + red.length, hits: f ? f.n : 0, forcePeak: f ? v(f.forceMax, 1e-3) : null, energyTotal: f ? v(f.energyTotal, 1e-3) : null,
    rollForce: v(Math.max(r ? r.forceMax : 0, max(red, 'force')), 1e-3), rollPower: v(Math.max(r ? r.powerMax : 0, max(red, 'power')), 1e-3),
    time: v(res.totalTime), scale: res.thermal ? res.thermal.scaleLoss * 100 : null, cost: res.cost ? v(res.cost.perPart) : null,
  };
}
