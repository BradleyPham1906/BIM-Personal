/* SPDX-License-Identifier: Apache-2.0 */
/**
 * plan.js - the timeline: cut, heat, transfer, mill passes, press hits, trim, pierce, cool and the downstream finish steps, with reheats.
 * Pure and deterministic; SI units (angles in degrees, as in the panel). Thermal and material engines are injected.
 *
 *   buildTimeline(job, parts, { thermal, materials }) -> { timeline: [Step], thermal: { t, Tmean, Tsurf, Tcore, heats, scaleLoss }, warnings }
 *     parts = { stock, rolling: { passes }, reducer: { passes } | null, forging: { hits, ops } } (the Result keys made before this step)
 *
 * Step index i: planned steps are numbered 0, 10, 20 ... and do not move when reheats move. A reheat placed after step p takes
 * p+1 (to the furnace), p+2 (reheat) and p+3 (back). heat.reheats[].after and heat.noReheatAfter use these numbers.
 * Step warnings and stock warnings are merged into Result.warnings by study.js (collect), not here.
 * Reheat rule: before a pass or hit (with its handling moves) the state is run ahead; a reheat is placed first if the surface would be
 * below heat.finishT when the work starts, or the mean temperature would end below it. (The surface under a die or roll chills far below
 * the finish temperature for the length of the contact; judging it there would reheat after every hit.) Scale lost in each heat shortens the work (cross-section kept); volume otherwise
 * changes only at trim and pierce. Cycle-time and hold thresholds below are this module's own choices, not handbook values.
 */
const IDX = 10, LONG_SOAK_S = 3600, SCALE_HIGH = 0.05, REHEAT_DT = 15, DEFAULT_MOVE_S = 2;
const clone = (s) => structuredClone(s);
const num = (v, d = 0) => (Number.isFinite(v) ? v : d);

export function buildTimeline(job, parts = {}, { thermal } = {}) {
  if (!thermal) throw new Error('buildTimeline: the thermal engine is required');
  const heat = job.heat || {}, mat = job.material || {}, furnace = heat.furnace || {};
  const ambient = num(heat.ambientT ?? heat.ambient, 293.15), startT = num(heat.startT, 1473.15), finishT = num(heat.finishT, 1173.15);
  const soak = num(heat.soak), transferS = num(heat.transfer), maxHeats = Number.isFinite(heat.maxHeats) ? heat.maxHeats : Infinity;
  const locked = new Set((heat.reheats || []).filter((r) => r.locked !== false).map((r) => r.after));
  const forbidden = new Set(heat.noReheatAfter || []);
  const warn = new Map(), warnings = [];
  const warning = (code, severity, text, vars = {}) => {
    const w = warn.get(code);
    if (w) { w.vars.count++; return; }
    const n = { code, severity, text, vars: { ...vars, count: 1 } };
    warn.set(code, n); warnings.push(n);
  };

  const timeline = [], hist = { t: [], Tmean: [], Tsurf: [], Tcore: [] };
  let t = 0, factor = 1, removed = 0, heats = 0, scale = 0, state = null;
  const temps = () => state ? { m: thermal.meanT(state), s: thermal.surfT(state), c: thermal.coreT(state) } : { m: ambient, s: ambient, c: ambient };
  const record = () => { const x = temps(); hist.t.push(t); hist.Tmean.push(x.m); hist.Tsurf.push(x.s); hist.Tcore.push(x.c); };
  /** Scale shortens the work; trim and pierce take their volume off the end result. */
  const adjust = (shape) => {
    if (!shape) return shape;
    const v0 = shape.volume, v = Math.max(0, v0 * factor - removed), r = v0 > 0 ? v / v0 : 1;
    if (r === 1) return { ...shape };
    const out = { ...shape, volume: v, length: shape.length * r };
    if (shape.sections) out.sections = shape.sections.map((q) => ({ ...q, x0: q.x0 * r, x1: q.x1 * r }));
    return out;
  };
  let shape = firstShape(job, parts);
  record();

  /** Add a step whose dt is known; runs the thermal model over it unless the temperatures are set by the caller. */
  function push(step, { thermalRun = true } = {}) {
    const T0 = temps().m;
    step.t0 = t; step.dt = num(step.dt);
    if (thermalRun && state && step.dt > 0) state = thermal.stepThermal(state, step, mat, job);
    t += step.dt;
    const x = temps();
    step.T0 = T0; step.T1 = x.m; step.Tsurf = x.s; step.Tcore = x.c; step.model = step.model || 't1';
    timeline.push(step); record();
    if (mat.window && mat.window.Toverheat && x.s > mat.window.Toverheat) warning('overheat', 'error', 'The work is above the overheat limit of the material.', { step: step.i, T: x.s });
    return step;
  }

  function heating(i, kind) {
    let time = 0, reached = true;
    const T0 = temps().m;
    if (state && furnace.kind !== 'induction' && thermal.conduct1d) {
      const env = { Tinf: furnace.T, h: furnace.h, eps: furnace.eps };
      let n = 0;
      while (thermal.coreT(state) < startT - 20 && n < 4000) { state = thermal.conduct1d(state, REHEAT_DT, mat, env); time += REHEAT_DT; n++; }
      reached = thermal.coreT(state) >= startT - 20;
      if (soak > 0) { for (let k = 0; k < 8; k++) state = thermal.conduct1d(state, soak / 8, mat, env); }
    } else {
      const h = thermal.heatUp(shape, mat, furnace, startT, 20, { ...(state ? { T0: thermal.meanT(state) } : {}), n: job.sim && job.sim.thermalNodes });
      time = h.time; state = h.state;
      reached = Number.isFinite(time) && thermal.coreT(state) >= startT - 20.5;
      if (!Number.isFinite(time)) time = 0;
      if (soak > 0 && thermal.conduct1d && furnace.kind !== 'induction') for (let k = 0; k < 8; k++) state = thermal.conduct1d(state, soak / 8, mat, { Tinf: furnace.T, h: furnace.h, eps: furnace.eps });
    }
    heats++;
    if (!reached) warning('below_window', 'error', 'The furnace settings do not bring the core to the start temperature.', { step: i });
    if (soak > LONG_SOAK_S) warning('long_soak', 'warn', 'The work is held at temperature for more than an hour.', { step: i, soak });
    const step = push({ i, kind, station: 'furnace', dt: time + soak, soak, shape: adjust(shape) }, { thermalRun: false });
    step.T0 = T0;
    const loss = thermal.scaleLoss ? thermal.scaleLoss(mat, furnace, startT, step.dt, shape, { model: (job.losses && job.losses.scaleModel) || 'percent', pct: job.losses ? job.losses.scalePct : undefined }) : null;
    const f = loss ? num(loss.fraction) : 0;
    if (f > 0 && f < 1) { factor *= 1 - f; scale = 1 - (1 - scale) * (1 - f); step.shape = adjust(shape); step.scale = f; }
    if (scale > SCALE_HIGH) warning('scale_high', 'warn', 'Scale loss is more than 5 % of the mass.', { fraction: scale });
  }

  function reheat(after, station) {
    push({ i: after + 1, kind: 'transfer', station: 'furnace', dt: transferS, shape: adjust(shape) });
    heating(after + 2, 'reheat');
    push({ i: after + 3, kind: 'transfer', station, dt: transferS, shape: adjust(shape) });
  }

  /* ---- the planned units: handling moves followed by one work step ---- */
  const units = plannedUnits(job, parts);
  let k = 0;
  const next = () => IDX * k++;
  push({ i: next(), kind: 'cut', station: 'saw', dt: 0, shape: adjust(shape) }, { thermalRun: false });
  heating(next(), 'heat');
  let lastBase = timeline[timeline.length - 1].i, station = 'furnace', freshHeat = true;

  for (const u of units) {
    const moves = u.moves.slice();
    if (u.work.station !== station) { moves.unshift({ kind: 'transfer', station: u.work.station, dt: transferS }); station = u.work.station; }
    const planned = [...moves, u.work].map((s) => ({ ...s, i: next() }));
    const work = planned[planned.length - 1];
    const gap = [lastBase, ...planned.slice(0, -1).map((s) => s.i)];
    const isForbidden = gap.some((i) => forbidden.has(i));
    const isLocked = gap.some((i) => locked.has(i));
    const runAhead = () => {
      let st = clone(state), surface = Infinity;
      for (const p of planned) {
        if (p === work) surface = thermal.surfT(st);
        if (num(p.dt) > 0) st = thermal.stepThermal(st, { ...p, shape: adjust(p.shape || shape) }, mat, job);
      }
      return Math.min(surface, thermal.meanT(st));
    };
    if (isLocked && !freshHeat) {
      reheat(lastBase, station); freshHeat = true;
      if (heats > maxHeats) warning('heats_max', 'error', 'A locked reheat goes over the maximum number of heats.', { heats });
    }
    let low = runAhead();
    if (low < finishT && !freshHeat && !isForbidden) {
      if (heats >= maxHeats) warning('heats_max', 'error', 'Another heat is needed but the maximum number of heats is used.', { step: work.i, heats });
      else { reheat(lastBase, station); freshHeat = true; low = runAhead(); }
    }
    if (low < finishT) warning('below_window', 'warn', 'The work falls below the finish temperature.', { step: work.i, T: low });
    for (const p of planned) {
      if (p === work) { if (p.shape) shape = p.shape; }
      push({ ...p, shape: adjust(p.shape || shape) });
    }
    lastBase = work.i; freshHeat = false;
  }

  /* ---- after forming: trim and pierce hot, cool, then the downstream list ---- */
  const finish = job.finish || [];
  const flashV = num(parts.stock && parts.stock.flash && parts.stock.flash.volume), slugV = num(job.stock && job.stock.slug);
  let trimmed = false, pierced = false;
  for (const f of finish.filter((x) => x.kind === 'trim' || x.kind === 'pierce')) {
    if (f.kind === 'trim' && !trimmed) { removed += flashV; trimmed = true; }
    if (f.kind === 'pierce' && !pierced) { removed += slugV; pierced = true; }
    push({ i: next(), kind: f.kind, station: 'press', dt: 60 * num(f.minutes), shape: adjust(shape), note: f.text || '', finishId: f.id });
  }
  {
    let s = state, dt = 0;
    for (let n = 0; n < 720 && thermal.meanT(s) > ambient + 50; n++) { s = thermal.stepThermal(s, { kind: 'cool', station: 'bench', dt: 60, shape: adjust(shape) }, mat, job); dt += 60; }
    state = s;
    push({ i: next(), kind: 'cool', station: 'bench', dt, shape: adjust(shape) }, { thermalRun: false });
  }
  for (const f of finish.filter((x) => x.kind !== 'trim' && x.kind !== 'pierce')) {
    push({ i: next(), kind: 'finish', station: 'bench', dt: 60 * num(f.minutes), shape: adjust(shape), note: f.text || f.kind, finishKind: f.kind, finishId: f.id }, { thermalRun: false });
  }

  return { timeline, thermal: { ...hist, heats, scaleLoss: scale }, warnings, totalTime: t };
}

/** The work as cut: the rolling start section when the mill is used, else the billet of the volume balance. */
function firstShape(job, parts) {
  const billet = parts.stock && parts.stock.billet;
  const passes = (parts.rolling && parts.rolling.passes) || [];
  const from = job.rolling && job.rolling.on !== false && passes.length ? job.rolling.from : null;
  if (from && from.size) {
    const a = from.size[0], b = from.size[1] ?? a, round = from.form === 'round';
    const area = round ? Math.PI * a * a / 4 : a * b, volume = num(passes[0].shape && passes[0].shape.volume, billet ? billet.volume : 0);
    return { kind: from.form, a, b: round ? a : b, length: volume / area, volume, area, perim: round ? Math.PI * a : 2 * (a + b) };
  }
  if (billet) return { ...billet };
  const first = passes[0] || (parts.forging && parts.forging.hits && parts.forging.hits[0]);
  if (first && first.shape) return { ...first.shape };
  throw new Error('buildTimeline: there is no billet');
}

function plannedUnits(job, parts) {
  const units = [];
  const interpass = num(job.rolling && job.rolling.interpass);
  const mill = [...((job.rolling && job.rolling.on === false ? [] : parts.rolling && parts.rolling.passes) || []), ...((parts.reducer && parts.reducer.passes) || [])];
  mill.forEach((p, n) => {
    const dt = num(p.dt) || (p.speed > 0 && p.shape ? p.shape.length / p.speed : 0);
    units.push({ moves: n && interpass > 0 ? [{ kind: 'move', station: 'mill', dt: interpass }] : [], work: { ...p, kind: 'pass', station: 'mill', dt } });
  });
  const perMin = num(job.forging && job.forging.machine && job.forging.machine.perMin);
  let prev = null;
  for (const h of (parts.forging && parts.forging.hits) || []) {
    const dt = num(h.dt) || num(h.contact);
    const moves = [];
    const turned = prev && h.a !== undefined && h.a !== prev.a, fed = prev && h.x !== undefined && h.x !== prev.x;
    if (prev) {
      const mdt = perMin > 0 ? Math.max(60 / perMin - dt, 0.5) : DEFAULT_MOVE_S;
      moves.push({ kind: turned && !fed ? 'turn' : 'move', station: 'press', dt: mdt, x: h.x, a: h.a });
    }
    units.push({ moves, work: { ...h, kind: 'hit', station: 'press', dt } });
    prev = h;
  }
  return units;
}
