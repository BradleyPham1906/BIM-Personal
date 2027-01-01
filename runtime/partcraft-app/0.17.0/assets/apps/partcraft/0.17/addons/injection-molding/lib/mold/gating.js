/* SPDX-License-Identifier: Apache-2.0 */
/**
 * gating.js - gate location suggestion (A7) and process window sweep (A9) of the Injection Molding Simulation add-on (lane E1). DOM-free, own code, SI units.
 *
 * Gate location: a deterministic search over candidate nodes. Candidates are a farthest-point sample of the shell (all nodes when there are few); every
 * candidate is scored by a fast fill (fill.js with a thin layer count, isothermal, no packing) on the same flow rate. Score (lower is better):
 *     pressureMax / best pressureMax  +  1.0 * balance  +  0.25 * weld lines  +  0.5 * air traps  +  0.5 * clamp / best clamp
 * where balance = standard deviation of the fill time of the last 20 % of the nodes over the fill time (fronts that arrive together overpack less).
 * A short shot adds 10. The best candidate is then improved by hill climbing on its one-ring neighbors. A shell with several regions is searched region by
 * region (one gate each). The weights are the search's own choice, not a published standard; the metrics are reported so a person can choose differently.
 *
 * Process window: full factorial sweep of melt temperature, mold temperature, fill time and/or flow rate, with a fast non-isothermal fill per point; each point
 * is checked against limits (pressure, clamp force, shear rate, shear stress, short shot). The result holds every run, the pass/fail grid, the range of each
 * parameter that passes with the others at their nominal values, and the point with the lowest pressure among the passing ones.
 *
 *   suggestGate(job, opts, onProgress) -> { regions: [{ best, candidates, evaluations }], best, warnings }
 *   processWindow(job, spec, opts, onProgress) -> { axes, runs, window, best, okFraction, limits }
 *   run(job, onProgress) -> { gating: ..., window?: ... }     (job.seqParams.window = spec turns the sweep on)
 */
import { run as runFill } from './fill.js';

const cancelErr = () => Object.assign(new Error('cancelled'), { code: 'cancelled' });
const fastSolver = (extra = {}) => ({ numerics: { thicknessLayers: 4, fillSteps: 20, tolerance: 1e-5 }, physics: { viscousHeating: false, fountainFlow: false }, skipPack: true, ...extra });

/** Sub-shell of one region: { shell, nodeMap } (nodeMap[local] = original node index). */
export function regionShell(shell, region) {
  const tris = [], th = [];
  for (let e = 0; e < shell.tris.length / 3; e++) if ((shell.regionOf ? shell.regionOf[e] : 0) === region) { tris.push(shell.tris[3 * e], shell.tris[3 * e + 1], shell.tris[3 * e + 2]); th.push(shell.thickness[e]); }
  const map = new Map(), nodeMap = []; const nt = tris.map((v) => { if (!map.has(v)) { map.set(v, nodeMap.length); nodeMap.push(v); } return map.get(v); });
  const nodes = new Float64Array(3 * nodeMap.length); nodeMap.forEach((v, i) => { nodes[3 * i] = shell.nodes[3 * v]; nodes[3 * i + 1] = shell.nodes[3 * v + 1]; nodes[3 * i + 2] = shell.nodes[3 * v + 2]; });
  const area = new Float64Array(th.length);
  for (let e = 0; e < th.length; e++) { const a = nt[3 * e], b = nt[3 * e + 1], c = nt[3 * e + 2]; const ux = nodes[3 * b] - nodes[3 * a], uy = nodes[3 * b + 1] - nodes[3 * a + 1], uz = nodes[3 * b + 2] - nodes[3 * a + 2], vx = nodes[3 * c] - nodes[3 * a], vy = nodes[3 * c + 1] - nodes[3 * a + 1], vz = nodes[3 * c + 2] - nodes[3 * a + 2]; area[e] = 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx); }
  return { shell: { nodes, tris: Uint32Array.from(nt), thickness: Float64Array.from(th), regionOf: new Uint16Array(th.length), area }, nodeMap };
}

function farthestSample(X, n, k, start) {
  const pick = [start], d = new Float64Array(n).fill(Infinity);
  while (pick.length < k) {
    const l = pick[pick.length - 1];
    let bi = -1, bd = -1;
    for (let i = 0; i < n; i++) { const dd = (X[3 * i] - X[3 * l]) ** 2 + (X[3 * i + 1] - X[3 * l + 1]) ** 2 + (X[3 * i + 2] - X[3 * l + 2]) ** 2; if (dd < d[i]) d[i] = dd; if (d[i] > bd) { bd = d[i]; bi = i; } }
    pick.push(bi);
  }
  return pick;
}

export function suggestGate(job, opts = {}, onProgress) {
  const tick = typeof onProgress === 'function' ? onProgress : () => {};
  const warnings = [], sh = job.shell, nReg = sh.regionOf && sh.regionOf.length ? Math.max(...sh.regionOf) + 1 : 1;
  // each trial fill costs about the square of the shell size (a 1000-node shell: seconds each), so a bigger shell gets fewer trials (deterministic: by node count, never by the clock)
  const nAll = sh.nodes.length / 3, maxEval = opts.maxEval || Math.max(6, Math.min(40, Math.round(40 * Math.min(1, (500 / nAll) ** 2)))), nCand = opts.candidates || 16, regions = [];
  const baseGate = (job.gates && job.gates[0]) || {};
  let doneEval = 0, totalEval = nReg * maxEval;
  for (let reg = 0; reg < nReg; reg++) {
    const { shell, nodeMap } = nReg > 1 ? regionShell(sh, reg) : { shell: sh, nodeMap: null };
    const nN = shell.nodes.length / 3; let vol = 0; for (let e = 0; e < shell.thickness.length; e++) vol += shell.thickness[e] * shell.area[e];
    // the flow rate of the study scaled by this region's share of the volume
    let vAll = 0; for (let e = 0; e < sh.thickness.length; e++) vAll += sh.thickness[e] * sh.area[e];
    const proc = { ...job.process }; if (proc.flowRate) proc.flowRate *= vol / vAll;
    if (proc.fillTime) { /* the fill time stays: the flow rate follows from the region volume */ }
    const cache = new Map();
    const evalNode = (i) => {
      if (cache.has(i)) return cache.get(i);
      if (job.cancel && job.cancel.cancelled) throw cancelErr();
      const sub = { shell, material: job.material, gates: [{ nodeIndex: i, kind: 'open', diameter: baseGate.diameter || 0 }], process: proc, solver: fastSolver(opts.solver), sequence: ['fill'], cancel: job.cancel };
      let r; try { r = runFill(sub, () => {}); } catch (e) { if (e && e.code === 'cancelled') throw e; r = null; }
      const o = { nodeIndex: i, pos: [shell.nodes[3 * i], shell.nodes[3 * i + 1], shell.nodes[3 * i + 2]], failed: !r };
      if (r) {
        const s = r.fill.summary, ft = r.fill.frontTime, tt = Array.from(ft).filter((x) => x >= 0).sort((a, b) => a - b), n = tt.length, tail = tt.slice(Math.floor(0.8 * n));
        const mean = tail.reduce((a, b) => a + b, 0) / (tail.length || 1), sd = Math.sqrt(tail.reduce((a, b) => a + (b - mean) ** 2, 0) / (tail.length || 1));
        o.pressureMax = s.pressureMax; o.clamp = s.clampForce; o.shortShot = s.shortShot; o.balance = s.fillTime > 0 ? sd / s.fillTime : 1;
        o.welds = r.defects.filter((d) => d.kind === 'weld_line').length; o.traps = r.defects.filter((d) => d.kind === 'air_trap').length; o.fillFraction = s.fillFraction;
      } else { o.pressureMax = Infinity; o.clamp = Infinity; o.shortShot = true; o.balance = 1; o.welds = 0; o.traps = 0; }
      cache.set(i, o); doneEval++; tick({ fraction: Math.min(1, doneEval / totalEval), text: 'gate candidates' });
      return o;
    };
    // candidates: the node nearest the centroid, then farthest-point sampling
    let cx = 0, cy = 0, cz = 0; for (let i = 0; i < nN; i++) { cx += shell.nodes[3 * i]; cy += shell.nodes[3 * i + 1]; cz += shell.nodes[3 * i + 2]; } cx /= nN; cy /= nN; cz /= nN;
    let c0 = 0, bd = Infinity; for (let i = 0; i < nN; i++) { const d = (shell.nodes[3 * i] - cx) ** 2 + (shell.nodes[3 * i + 1] - cy) ** 2 + (shell.nodes[3 * i + 2] - cz) ** 2; if (d < bd) { bd = d; c0 = i; } }
    const cands = nN <= nCand ? Array.from({ length: nN }, (_, i) => i) : farthestSample(shell.nodes, nN, nCand, c0);
    for (const i of cands) evalNode(i);
    const score = () => {
      const ok = [...cache.values()].filter((o) => !o.failed && Number.isFinite(o.pressureMax));
      const pmin = Math.min(...ok.map((o) => o.pressureMax)) || 1, cmin = Math.max(Math.min(...ok.map((o) => o.clamp)), 1e-9);
      for (const o of cache.values()) o.score = o.failed ? Infinity : o.pressureMax / pmin + 1.0 * o.balance + 0.25 * o.welds + 0.5 * o.traps + 0.5 * o.clamp / cmin + (o.shortShot ? 10 : 0);
    };
    score();
    // hill climb on one-ring neighbors
    const nbr = Array.from({ length: nN }, () => new Set());
    for (let e = 0; e < shell.tris.length / 3; e++) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== b) nbr[shell.tris[3 * e + a]].add(shell.tris[3 * e + b]);
    let best = [...cache.values()].sort((a, b) => a.score - b.score || a.nodeIndex - b.nodeIndex)[0];
    for (let it = 0; it < 8 && cache.size < maxEval; it++) {
      for (const j of [...nbr[best.nodeIndex]].sort((a, b) => a - b)) { if (cache.size >= maxEval) break; evalNode(j); }
      score();
      const nb = [...cache.values()].sort((a, b) => a.score - b.score || a.nodeIndex - b.nodeIndex)[0];
      if (nb.nodeIndex === best.nodeIndex) break; best = nb;
    }
    const ranking = [...cache.values()].sort((a, b) => a.score - b.score || a.nodeIndex - b.nodeIndex);
    const map = (o) => ({ ...o, nodeIndex: nodeMap ? nodeMap[o.nodeIndex] : o.nodeIndex });
    regions.push({ region: reg, volume: vol, best: map(ranking[0]), candidates: ranking.map(map), evaluations: cache.size });
    if (ranking[0].shortShot) warnings.push({ code: 'gate_short_shot', severity: 'warn', text: 'Region ' + reg + ': even the best gate position short-shoots at this process setting.' });
  }
  if (nReg > 1) warnings.push({ code: 'gate_regions', severity: 'info', text: nReg + ' separate regions: one gate suggested for each.' });
  return { regions, best: regions[0].best, candidates: regions[0].candidates, warnings, method: 'fast isothermal fill screening of ' + (opts.candidates || 16) + ' sampled nodes, then one-ring hill climbing' };
}

// ------------------------------------------------------------------ process window

const linspace = (lo, hi, n) => (n <= 1 ? [lo] : Array.from({ length: n }, (_, i) => lo + (hi - lo) * i / (n - 1)));
/** spec: each of meltT, moldT, fillTime, flowRate is a number, a list of values, or { from, to, n } (temperatures in K, times in s, flow in m3/s). */
export function processWindow(job, spec, opts = {}, onProgress) {
  const tick = typeof onProgress === 'function' ? onProgress : () => {};
  const names = ['meltT', 'moldT', 'fillTime', 'flowRate'].filter((k) => spec[k] !== undefined);
  const axes = {};
  for (const k of names) { const v = spec[k]; axes[k] = Array.isArray(v) ? v.slice() : v && typeof v === 'object' ? linspace(v.from, v.to, v.n || 3) : [v]; }
  const nominal = { meltT: job.process.meltT, moldT: job.process.moldT, fillTime: job.process.fillTime, flowRate: job.process.flowRate };
  const S = job.solver || {}, fl = S.fill || {}, pk = S.pack || {};
  const lim = { maxPressure: (job.limits && job.limits.maxPressure) || (pk.pressureLimit ? pk.pressureLimit * 1e6 : 140e6), maxClamp: (job.limits && job.limits.maxClamp) || (pk.clampTonnageLimit ? pk.clampTonnageLimit * 1e3 : Infinity),
    maxShearRate: (job.limits && job.limits.maxShearRate) || fl.shearRateLimit || 4e4, maxShearStress: (job.limits && job.limits.maxShearStress) || (fl.shearStressLimit || 0.4) * 1e6, minFillFraction: fl.shortShotTol || 0.995 };
  const combos = [[]]; for (const k of names) { const nx = []; for (const c of combos) for (const v of axes[k]) nx.push([...c, [k, v]]); combos.length = 0; combos.push(...nx); }
  const maxRuns = opts.maxRuns || 60; if (combos.length > maxRuns) throw new Error('the sweep has ' + combos.length + ' points, above the limit ' + maxRuns);
  const runs = [];
  combos.forEach((c, idx) => {
    if (job.cancel && job.cancel.cancelled) throw cancelErr();
    const proc = { ...job.process }; if (c.some(([k]) => k === 'fillTime')) delete proc.flowRate; if (c.some(([k]) => k === 'flowRate')) delete proc.fillTime;
    const pt = {}; for (const [k, v] of c) { proc[k] = v; pt[k] = v; }
    const sub = { ...job, process: proc, solver: { ...fastSolver({ isothermal: false }), ...(opts.solver || {}), fill: S.fill, physics: { ...(S.physics || {}), ...fastSolver().physics } }, sequence: ['fill'] };
    sub.solver.numerics = { ...(S.numerics || {}), thicknessLayers: opts.layers || 4, fillSteps: 20, tolerance: Math.max((S.numerics && S.numerics.tolerance) || 0, 1e-5) };
    let r; try { r = runFill(sub, () => {}); } catch (e) { if (e && e.code === 'cancelled') throw e; r = null; }
    const o = { ...pt, failed: !r };
    if (r) {
      const s = r.fill.summary; Object.assign(o, { pressureMax: s.pressureMax, clamp: s.clampForce, shearRateMax: s.shearRateMax, shearStressMax: s.shearStressMax, tempMin: s.tempMin, fillFraction: s.fillFraction, shortShot: s.shortShot, fillTimeActual: s.fillTime });
      o.reasons = []; if (s.shortShot) o.reasons.push('short shot'); if (s.pressureMax > lim.maxPressure) o.reasons.push('pressure'); if (s.clampForce > lim.maxClamp) o.reasons.push('clamp'); if (s.shearRateMax > lim.maxShearRate) o.reasons.push('shear rate'); if (s.shearStressMax > lim.maxShearStress) o.reasons.push('shear stress');
      o.ok = o.reasons.length === 0;
    } else { o.ok = false; o.reasons = ['failed']; }
    runs.push(o); tick({ fraction: (idx + 1) / combos.length, text: 'window ' + (idx + 1) + '/' + combos.length });
  });
  // range of each parameter that passes with the others at their nominal value (the sweep point nearest the nominal)
  const window = {};
  for (const k of names) {
    const others = names.filter((n) => n !== k), near = {};
    for (const n of others) { const vals = axes[n], nv = nominal[n]; near[n] = vals.reduce((b, v) => (Math.abs(v - nv) < Math.abs(b - nv) ? v : b), vals[0]); }
    const line = runs.filter((r) => others.every((n) => r[n] === near[n])).sort((a, b) => a[k] - b[k]), okv = line.filter((r) => r.ok).map((r) => r[k]);
    window[k] = { values: line.map((r) => r[k]), ok: line.map((r) => r.ok), min: okv.length ? Math.min(...okv) : null, max: okv.length ? Math.max(...okv) : null, others: near };
  }
  const okRuns = runs.filter((r) => r.ok), best = okRuns.length ? okRuns.reduce((b, r) => (r.pressureMax < b.pressureMax ? r : b), okRuns[0]) : null;
  return { axes, runs, window, best, okFraction: okRuns.length / runs.length, limits: lim, method: 'fast non-isothermal fill (' + (opts.layers || 4) + ' layers, no packing) per sweep point' };
}

export function run(job, onProgress) {
  const tick = typeof onProgress === 'function' ? onProgress : () => {};
  const out = {}, warnings = [];
  const want = job.seqParams && job.seqParams.window;
  if (!want || (job.sequence || []).includes('gating')) { const g = suggestGate(job, (job.seqParams && job.seqParams.gating) || {}, (p) => tick({ fraction: want ? 0.5 * p.fraction : p.fraction, text: p.text })); out.gating = g; warnings.push(...g.warnings); }
  if (want) { out.window = processWindow(job, want, {}, (p) => tick({ fraction: 0.5 + 0.5 * p.fraction, text: p.text })); if (out.window.okFraction === 0) warnings.push({ code: 'window_empty', severity: 'warn', text: 'No point of the sweep passes all limits.' }); }
  return { ...out, warnings };
}
