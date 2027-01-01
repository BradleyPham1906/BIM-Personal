/* SPDX-License-Identifier: Apache-2.0 */
/**
 * batch.js - many studies from one setup: material comparison (A8), process window (A9), DOE and optimizer (B4). Each variant is a changed copy of the
 * settings run through the pool (so several run at once). Only the key numbers are kept per variant (metrics), plus the full result of the best one.
 *   runVariants({ pool, build, variants, onEach }) -> [{ id, label, ok, metrics, error }]       build(variant) -> Job
 *   compareMaterials / processWindow / runDoe  - the three views over runVariants
 */
import { metrics, errorsOf } from './study.js';
import { getPath, setPath } from './setup.js';

const clone = (o) => JSON.parse(JSON.stringify(o));
/** Set a value by path; a numeric part indexes a list ('process.packProfile.0.p'). */
export function applyPath(o, path, v) { const ks = String(path).split('.'); let c = o; for (let i = 0; i < ks.length - 1; i++) { if (c[ks[i]] === undefined) return false; c = c[ks[i]]; } c[ks[ks.length - 1]] = v; return true; }
export const readPath = (o, path) => getPath(o, path);
export async function runVariants({ pool, build, variants, onEach = () => {} }) {
  const hs = variants.map((v, i) => { const job = build(v); return { v, h: pool.submit(job, { label: v.label || v.id, priority: -i }) }; });
  const out = [];
  for (const { v, h } of hs) {
    let row;
    try { const res = await h.promise; const errs = errorsOf(res); row = { id: v.id, label: v.label, ok: errs.length === 0, metrics: metrics(res), error: errs.length ? errs[0].text : null, result: res }; }
    catch (e) { row = { id: v.id, label: v.label, ok: false, metrics: null, error: String((e && e.message) || e), cancelled: !!(e && e.code === 'cancelled') }; }
    out.push(row); onEach(row, out.length, hs.length);
  }
  return out;
}
const lite = (rows) => rows.map((r) => ({ ...r, result: undefined }));
/** A8: the same part with every listed material. */
export async function compareMaterials({ pool, setup, materials, build, onEach }) {
  const variants = materials.map((m) => ({ id: m, label: m, material: m, setup: (() => { const s = clone(setup); s.material = { id: m, over: {} }; return s; })() }));
  return lite(await runVariants({ pool, build, variants, onEach }));
}
export const linspace = (a, b, n) => Array.from({ length: n }, (_, i) => (n === 1 ? a : a + (b - a) * i / (n - 1)));
/** A9: melt temperature x fill time grid; every cell is ok, short (short shot), pressure (over the machine limit) or failed. */
export async function processWindow({ pool, setup, build, onEach }) {
  const w = setup.window, melts = linspace(w.meltT[0], w.meltT[1], w.meltT[2]), fills = linspace(w.fillTime[0], w.fillTime[1], w.fillTime[2]);
  const variants = [];
  for (const mt of melts) for (const ft of fills) { const s = clone(setup); s.process.meltT = mt; s.process.fillTime = ft; s.sequence = ['fill', 'pack'].filter((x) => (s.sequence || []).includes(x)); if (!s.sequence.length) s.sequence = ['fill'];   /* a cell is judged on filling alone (ok, short shot, pressure): the cooling and warpage of every cell would cost minutes */
    variants.push({ id: mt + '|' + ft, label: 'melt ' + mt + ' fill ' + ft, melt: mt, fill: ft, setup: s }); }
  const rows = lite(await runVariants({ pool, build, variants, onEach })), limit = getPath(setup, 'solver.pack.pressureLimit') ?? 140;
  const cells = rows.map((r, i) => {
    const m = r.metrics, v = variants[i];
    let status = 'ok';
    if (!r.metrics) status = 'failed'; else if (m.shortShot) status = 'short'; else if (m.pressure !== null && m.pressure > limit) status = 'pressure'; else if (!r.ok) status = 'failed';
    return { melt: v.melt, fill: v.fill, status, metrics: m };
  });
  return { melts, fills, cells, limit, okCount: cells.filter((c) => c.status === 'ok').length };
}
// -------------------------------------------------------------------------------------------------------------- DOE
function rng(seed) { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** The design points: full factorial on `levels` per factor, or a Latin hypercube of levels^2 points. Values in the factors' own units. */
export function designPlan(factors, { kind = 'full', levels = 3, seed = 1 } = {}) {
  const k = factors.length; if (!k) return [];
  if (kind === 'lhs') {
    const n = Math.max(4, levels * levels), r = rng(seed), cols = factors.map(() => { const p = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } return p; });
    return Array.from({ length: n }, (_, i) => factors.map((f, c) => f.lo + (f.hi - f.lo) * (cols[c][i] + r()) / n));
  }
  let pts = [[]];
  for (const f of factors) { const ls = linspace(f.lo, f.hi, levels); pts = pts.flatMap((p) => ls.map((x) => [...p, x])); }
  return pts;
}
/** Score of one run against the goals: lower is better; infeasible runs (short shot or failed) get +Infinity. Each goal is normalized by the range seen. */
export function scoreRuns(rows, goals) {
  const ok = rows.filter((r) => r.metrics && !r.metrics.shortShot && r.ok), rng2 = {};
  for (const g of goals) { const v = ok.map((r) => r.metrics[g.metric]).filter((x) => typeof x === 'number'); rng2[g.metric] = v.length ? [Math.min(...v), Math.max(...v)] : [0, 1]; }
  return rows.map((r) => {
    if (!r.metrics || r.metrics.shortShot || !r.ok) return Infinity;
    let s = 0;
    for (const g of goals) { const v = r.metrics[g.metric]; if (typeof v !== 'number') continue; const [a, b] = rng2[g.metric], span = b - a || 1; s += g.weight * (g.goal === 'min' ? (v - a) / span : g.goal === 'max' ? (b - v) / span : Math.abs(v - (g.target ?? v)) / span); }
    return s;
  });
}
/** B4: run the plan, find the best, then (rounds > 1) shrink the ranges around the best and run again. */
export async function runDoe({ pool, setup, build, onEach, cancelled = () => false }) {
  const d = setup.doe; let factors = d.factors.map((f) => ({ ...f })); const all = []; let best = null;
  if (!factors.length) throw new Error('no factors');
  for (let round = 0; round < d.rounds; round++) {
    const plan = designPlan(factors, { kind: d.kind, levels: d.levels, seed: d.seed + round }), variants = plan.map((pt, i) => {
      const s = clone(setup); factors.forEach((f, c) => applyPath(s, f.path, pt[c]));
      return { id: 'r' + round + 'p' + i, label: 'round ' + (round + 1) + ' run ' + (i + 1), setup: s, point: pt };
    });
    const rows = lite(await runVariants({ pool, build, variants, onEach }));
    const sc = scoreRuns(rows, d.goals);
    rows.forEach((r, i) => { r.point = variants[i].point; r.score = sc[i]; r.round = round; r.factors = factors.map((f) => f.path); all.push(r); });
    const cand = rows.reduce((b, r) => (r.score < (b ? b.score : Infinity) ? r : b), null);
    if (cand && (!best || cand.score <= best.score)) best = cand;
    if (cancelled()) break;
    if (best) factors = factors.map((f, c) => { const half = (f.hi - f.lo) / 4, mid = best.point[c]; return { ...f, lo: Math.max(d.factors[c].lo, mid - half), hi: Math.min(d.factors[c].hi, mid + half) }; });
  }
  return { runs: all, best, factors: d.factors.map((f) => f.path), feasible: all.filter((r) => Number.isFinite(r.score)).length };
}
export { setPath };
