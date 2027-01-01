/* SPDX-License-Identifier: Apache-2.0 */
/**
 * study.js - the study orchestrator of the Injection Molding Simulation add-on (UI lane). Runs the engine modules lib/mold/<name>.js in the order of
 * job.sequence, each as run(job, onProgress, {step}) -> partial Result (spec section 5), merges the partials, reports progress, honors cancel, and
 * offers a worker POOL with a queue so several studies run at once. It never edits an engine file; a module that is missing is skipped with a warning
 * (code 'module_missing'), a module that throws becomes an error warning (code 'step_failed'): the other steps still run.
 *
 *   loadEngine(importer) -> { mods, missing }          importer(name) -> a dynamic import of the module file; dynamic so a lane's file can arrive later
 *   buildJob({ setup, shell, material }) -> Job        panel units (mm, MPa, degC) -> SI (m, Pa, K)
 *   runStudy(job, { engine, onProgress, isCancelled }) -> Promise<Result>
 *   createPool({ size, runner }) -> { submit(job, opts) -> handle, list(), cancelAll(), idle() }
 *   metrics(result) -> { fillTime, pressure, clamp, cycle, warp, shrinkage, cost, sink, coolTime, shortShot }   in display units (s, MPa, kN, mm, %, currency)
 */
import { getPath, setPath, SEQUENCES, PROCESS_PARAMS, ENGINE_KEY, DRYER_FALLBACK } from './setup.js';
import { autoCooling, boundsOf } from './layout.js';

/** step -> engine modules that serve it (tried in order; a module already run in this study is not run twice). */
export const STEP_MODULES = {
  process: ['processes'], runner: ['runner'], gating: ['gating'], fill: ['fill'], pack: ['fill'], cool: ['cooling', 'thermal'], warp: ['warp'], stress: ['warp'],
  sink: ['sink'], cycle: ['cycle'], cost: ['cost'], degrade: ['degrade'], degradeService: ['degrade'], crystal: ['crystal'], fiber: ['fiber'], birefringence: ['birefringence'], cure: ['cure'],
};
export const ALL_MODULES = ['schema', 'materials', 'geometry', 'fill', 'runner', 'gating', 'cooling', 'thermal', 'warp', 'sink', 'cycle', 'cost', 'crystal', 'fiber', 'birefringence', 'cure', 'processes', 'doe', 'degrade'];
const T0 = 273.15;
const cancelled = () => Object.assign(new Error('cancelled'), { code: 'cancelled' });

/** Load every engine module that exists. importer(name) must return the module or throw. */
export async function loadEngine(importer, names = ALL_MODULES) {
  const mods = {}, missing = [];
  for (const n of names) { try { mods[n] = await importer(n); } catch (e) { mods[n] = null; missing.push(n); } }
  return { mods, missing };
}
/** Merge one partial result into the whole: warnings and defects add up, objects merge one level, the rest replaces. */
export function mergeResult(res, part) {
  if (!part || typeof part !== 'object') return res;
  for (const [k, v] of Object.entries(part)) {
    if (k === 'warnings' || k === 'defects') res[k] = (res[k] || []).concat(v || []);
    else if (v && typeof v === 'object' && !ArrayBuffer.isView(v) && !Array.isArray(v) && res[k] && typeof res[k] === 'object' && !Array.isArray(res[k])) res[k] = { ...res[k], ...v };
    else res[k] = v;
  }
  return res;
}
const normProgress = (p) => (typeof p === 'number' ? { fraction: p } : p && typeof p === 'object' ? { ...p, fraction: p.fraction ?? p.frac ?? 0 } : { fraction: 0 });

/** Dependency order: a step reads what the steps before it left in the result (the contract is in schema.js RESULT_FLOW). A user's list is sorted into this order. */
export const STEP_ORDER = ['process', 'runner', 'gating', 'degrade', 'fill', 'pack', 'cool', 'crystal', 'cure', 'fiber', 'birefringence', 'sink', 'warp', 'stress', 'cycle', 'degradeService', 'cost'];
const rankOf = (s) => { const i = STEP_ORDER.indexOf(s); return i < 0 ? STEP_ORDER.length : i; };
/** The steps a job runs, in order. Runner balance comes first when there are several cavities; 'process' first for a non-conventional process. */
export function plan(job) {
  const seq = (job.sequence || []).filter((s) => STEP_MODULES[s]);
  const steps = [];
  if (job.process && job.process.kind && job.process.kind !== 'conventional') steps.push('process');
  if (job.runners && job.runners.length && !seq.includes('runner')) steps.push('runner');
  for (const s of seq) if (!steps.includes(s)) steps.push(s);
  if (steps.includes('degrade')) steps.push('degradeService');
  return steps.map((s, i) => [s, i]).sort((a, b) => rankOf(a[0]) - rankOf(b[0]) || a[1] - b[1]).map((x) => x[0]);
}

export async function runStudy(job, { engine, onProgress = () => {}, isCancelled = () => false, yieldFn } = {}) {
  if (!engine) throw new Error('no engine');
  const res = { warnings: [], defects: [], steps: [], stubs: [] };
  const steps = plan(job), ran = new Set(), t0 = Date.now(); let last = 0;
  const yld = yieldFn || (() => new Promise((r) => setTimeout(r, 0)));
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    if (isCancelled()) throw cancelled();
    let any = false;
    for (const name of STEP_MODULES[step]) {
      const mod = engine.mods[name];
      if (!mod || typeof mod.run !== 'function') continue;
      any = true;
      const once = name === 'degrade' ? name + ':' + step : name;
      if (ran.has(once)) { if (step === 'pack' && !res.pack) res.warnings.push({ code: 'pack_missing', severity: 'warn', text: 'pack' }); continue; }
      ran.add(once);
      const tick = (p) => { const q = normProgress(p); if (isCancelled()) throw cancelled(); const o = Math.max(last, (i + Math.min(1, Math.max(0, q.fraction || 0)) * 0.98) / steps.length); last = o; onProgress({ step, module: name, fraction: q.fraction || 0, overall: o, text: q.text }); };
      try {
        // chain scission changes the melt viscosity: every step after 'degrade' reads a scaled copy of the material (the caller's job is not touched)
        const f = res.degrade && res.degrade.viscosityFactor, mats = engine.mods.materials;
        const use = f && f !== 1 && name !== 'degrade' && mats && mats.withViscosityFactor ? { ...job, material: mats.withViscosityFactor(job.material, f) } : job;
        use.result = res;   // the engine reads what ran before from job.result and from the third argument
        const part = await mod.run(use, tick, res, { step });
        mergeResult(res, part);
        if (mod.STUB) res.stubs.push(name);
        res.steps.push({ step, module: name, ms: Date.now() - t0 });
      } catch (e) {
        if (e && e.code === 'cancelled') throw e;
        res.warnings.push({ code: 'step_failed', severity: 'error', step, text: String((e && e.message) || e) });
      }
      await yld();
    }
    if (!any) res.warnings.push({ code: 'module_missing', severity: 'warn', step, text: step });
    last = Math.max(last, (i + 1) / steps.length); onProgress({ step, module: null, fraction: 1, overall: last });
  }
  res.ms = Date.now() - t0;
  return res;
}

/** Nearest shell node to a point (m). */
export function nearestNode(shell, p) {
  let best = 0, bd = Infinity; const X = shell.nodes;
  for (let i = 0; i < X.length / 3; i++) { const d = (X[3 * i] - p[0]) ** 2 + (X[3 * i + 1] - p[1]) ** 2 + (X[3 * i + 2] - p[2]) ** 2; if (d < bd) { bd = d; best = i; } }
  return best;
}
/** The panel's settings + a shell + a material -> a Job in SI. Pure; the same input gives the same job. */
export function buildJob({ setup, shell, material }) {
  const s = setup, p = s.process, mm = 1e-3, MPa = 1e6, c = s.cost;
  const gates = s.gates.map((g) => { const pos = g.ref.at.map((x) => x * mm); return { id: g.id, pos, nodeIndex: shell ? nearestNode(shell, pos) : 0, kind: g.kind, openTime: g.openTime, closeTime: g.closeTime ?? 1e4, diameter: g.diameter * mm }; });
  const runners = [];
  if (s.runner.cavities > 1 || s.runner.layout === 'custom') runners.push({ a: [0, 0, 0], b: [0, 0, 0], d: s.runner.d * mm, shape: s.runner.shape, cavities: s.runner.cavities, layout: s.runner.layout });
  let ch = s.cooling.channels;
  if (s.cooling.mode === 'auto' && shell) ch = autoCooling(boundsOf(shell.nodes.map((x) => x * 1e3)), s.cooling);
  const coolant = { type: 'water', T: s.cooling.coolantT + T0, flow: s.cooling.flow / 60000 };
  const cooling = s.cooling.mode === 'none' ? [] : ch.map((q) => ({ id: q.id, path: q.path.map((v) => v.map((x) => x * mm)), d: q.d * mm, kind: 'channel', layout: 'series', coolant: { ...coolant } }));
  const mat = material ? { ...material, ...(s.material.over || {}) } : null;
  // degradable plastics: only when asked for, so that a job without it is exactly what it was before
  const b = s.bio, degrade = !!b && (b.on || b.oxo || s.sequence.includes('degrade'));
  if (degrade && mat && mat.bio) {
    mat.bio = JSON.parse(JSON.stringify(mat.bio));
    for (const [k, v] of Object.entries(s.material.over || {})) if (k.startsWith('bio.') && getPath(mat.bio, k.slice(4)) !== undefined) setPath(mat.bio, k.slice(4), v);
  }
  const process = { kind: p.kind, meltT: p.meltT + T0, moldT: p.moldT + T0, fillTime: p.fillTime, packProfile: p.packProfile.map((q) => ({ t: q.t, p: q.p * MPa })), coolTime: p.coolTime ?? undefined,
    ejectT: p.ejectT + T0, ambient: p.ambient + T0 };
  if (p.kind !== 'conventional') {
    const key = ENGINE_KEY[p.kind], o = {};
    for (const [k, , def, , , ek, f, off] of PROCESS_PARAMS[p.kind]) { if (!ek) continue; const v = (p.extra[k] ?? def) * f + off, parts = ek.split('.'); let t = o; for (let i = 0; i < parts.length - 1; i++) t = t[parts[i]] = t[parts[i]] || {}; t[parts[parts.length - 1]] = v; }
    if (p.kind === 'multibarrel' && shell) {
      let V = 0; for (let t = 0; t < shell.thickness.length; t++) V += shell.area[t] * shell.thickness[t];
      const f = (p.extra.secondFraction ?? 30) / 100, ft = Math.max(1e-3, p.fillTime);
      o.barrels = [{ id: 'A', volume: V * (1 - f), rate: V * (1 - f) / ft, start: 0 }, { id: 'B', volume: V * f, rate: V * f / ft, start: p.extra.shotDelay ?? 0 }];
    }
    process[key] = o;
  }
  const m = s.solver.machine || {}, machine = { clampStroke: m.clampStroke * mm, openSpeed: m.openSpeed * mm, closeSpeed: m.closeSpeed * mm, ejectTime: m.ejectTime, dwell: m.dwell };
  if (m.recoveryTime > 0) machine.recoveryTime = m.recoveryTime;
  // a dryer setting left empty is the grade's own drying (biomaterials.js dry.T, dry.hours), so the default reaches the grade's moisture limit
  const gd = degrade && mat && mat.bio && mat.bio.dry ? { T: mat.bio.dry.T - T0, hours: mat.bio.dry.hours } : DRYER_FALLBACK;
  const bio = degrade ? { oxo: b.oxo, moisture0: b.moisture0 / 100, dryer: { on: b.dryer.on, T: (b.dryer.T ?? gd.T) + T0, time: (b.dryer.hours ?? gd.hours) * 3600 }, hopper: b.hopperMin * 60, ambientRH: b.ambientRH / 100,
    barrel: { capacity: b.barrel.capacity * 1e-3, hotRunner: b.barrel.hotRunner * 1e-6 }, regrind: b.regrind / 100, service: { T: b.service.T + T0, RH: b.service.RH / 100, wet: b.service.wet, wall: b.service.wall === null ? null : b.service.wall * mm }, MnOver: b.MnOver } : null;
  const sequence = s.sequence.slice(); if (degrade && !sequence.includes('degrade')) sequence.push('degrade');
  return {
    shell, material: mat, gates, runners, cooling, process, machine, ...(bio ? { bio } : {}),
    mold: { material: s.mold.material, block: s.mold.size.some((x) => x > 0) ? { size: s.mold.size.map((x) => x * mm), margin: s.mold.margin * mm } : { margin: s.mold.margin * mm } },
    sequence, seqParams: s.seqParams || {}, solver: JSON.parse(JSON.stringify(s.solver)),
    cost: { rates: { materialPrice: c.materialPrice, machineRate: c.machineRate, laborRate: c.laborRate, overhead: c.overhead / 100, currency: c.currency },
      mold: { cost: c.moldCost, cavities: s.runner.cavities, lifeShots: c.lifeShots, hotRunner: c.hotRunner }, runner: { regrindReuse: c.regrindReuse / 100 },
      order: { quantity: c.quantity, scrapRate: c.scrapRate / 100, setupHours: c.setupHours }, post: { trimSeconds: c.trimSeconds, inspectSeconds: c.inspectSeconds, packSeconds: c.packSeconds, secondaryPerPart: c.secondaryPerPart } },
  };
}
/** Key numbers in display units; any that the result does not hold are null. */
const PATHS = {
  fillTime: ['fill.summary.fillTime', 'fill.fillTime', 'cycle.fill', 'cycle.fillTime'], pressure: ['fill.summary.pressureMax', 'fill.summary.peakPressure', 'fill.pressureMax'],
  clamp: ['fill.summary.clampForce', 'fill.clampForce', 'pack.summary.clampForce'], cycle: ['cycle.total', 'cycle.summary.total', 'cycle.summary.cycleTime', 'cycle.cycleTime'],
  warp: ['warp.summary.maxDeflection', 'warp.summary.total', 'warp.maxDeflection'], shrinkage: ['fill.summary.volShrinkMax', 'fill.summary.volumetricShrinkageMax', 'pack.summary.volShrinkMax'],
  cost: ['cost.perPart.total', 'cost.perPart', 'cost.summary.perPart', 'cost.total'], sink: ['sink.summary.maxDepth', 'sink.maxDepth'], coolTime: ['cycle.cool', 'cool.summary.coolTime', 'cool.coolTime', 'cycle.coolTime'],
};
const UNIT = { pressure: 1e-6, clamp: 1e-3, warp: 1e3, sink: 1e3, shrinkage: 1 };
export const metricPaths = PATHS;
export function metrics(res) {
  const out = {};
  for (const [k, list] of Object.entries(PATHS)) {
    out[k] = null;
    for (const p of list) { const v = getPath(res, p); if (typeof v === 'number' && Number.isFinite(v)) { out[k] = v * (UNIT[k] || 1); break; } }
  }
  const ss = getPath(res, 'fill.summary.shortShot');
  out.shortShot = ss === true || (res.defects || []).some((d) => d.kind === 'shortShot' || d.kind === 'short_shot');
  return out;
}
export function errorsOf(res) { return (res.warnings || []).filter((w) => w.severity === 'error'); }

/**
 * A pool of workers with a queue. runner(job, { onProgress, signal }) -> Promise<Result> runs ONE study (the host starts a Web Worker, a headless
 * run calls runStudy in place); signal.aborted becomes true on cancel. At most `size` run at once; the rest wait in the order they came
 * (priority first). A cancelled study rejects with code 'cancelled'.
 */
export function createPool({ size = 2, runner }) {
  const queue = [], running = new Set(), all = [];
  let nextId = 1;
  const pump = () => {
    while (running.size < size && queue.length) {
      const h = queue.shift();
      if (h.status !== 'queued') continue;
      h.status = 'running'; running.add(h); h.startedAt = Date.now();
      Promise.resolve().then(() => { if (h.ctl.signal.aborted) throw cancelled(); return runner(h.job, { onProgress: (p) => { h.progress = p; h.onProgress && h.onProgress(p); }, signal: h.ctl.signal }); })
        .then((r) => { if (h.ctl.signal.aborted) { h.status = 'cancelled'; h.reject(cancelled()); return; } h.status = 'done'; h.finishedAt = Date.now(); h.resolve(r); }, (e) => { h.status = h.ctl.signal.aborted ? 'cancelled' : 'failed'; h.error = e; h.reject(h.ctl.signal.aborted ? cancelled() : e); })
        .finally(() => { running.delete(h); pump(); });
    }
  };
  return {
    submit(job, { label = '', priority = 0, onProgress } = {}) {
      const h = { id: nextId++, label, priority, job, status: 'queued', progress: null, ctl: new AbortController(), onProgress };
      h.promise = new Promise((resolve, reject) => { h.resolve = resolve; h.reject = reject; });
      h.promise.catch(() => {});
      h.cancel = () => {
        if (h.status === 'queued') { h.status = 'cancelled'; const k = queue.indexOf(h); if (k >= 0) queue.splice(k, 1); h.reject(cancelled()); } else if (h.status === 'running') h.ctl.abort();
      };
      all.push(h);
      const at = queue.findIndex((q) => q.priority < priority); if (at < 0) queue.push(h); else queue.splice(at, 0, h);
      pump();
      return h;
    },
    list: () => all.map((h) => ({ id: h.id, label: h.label, status: h.status, progress: h.progress })),
    cancelAll() { for (const h of all.slice()) if (h.status === 'queued' || h.status === 'running') h.cancel(); },
    idle: () => queue.length === 0 && running.size === 0,
    size,
  };
}
/** A runner that runs the study in place (headless, tests, and the fallback where a Worker cannot start). */
export const inPlaceRunner = (engine) => (job, { onProgress, signal }) => runStudy(job, { engine, onProgress, isCancelled: () => signal.aborted });
export { SEQUENCES };
