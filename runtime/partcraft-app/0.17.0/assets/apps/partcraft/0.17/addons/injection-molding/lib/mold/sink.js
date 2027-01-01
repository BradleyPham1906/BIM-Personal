/* SPDX-License-Identifier: Apache-2.0 */
/**
 * sink.js — sink marks and voids from volumetric shrinkage, pack pressure history and local thickness (lane E2). Own code, SI.
 *
 * Model (a screening estimate: calibrate against measured parts before trusting a depth in microns):
 *  At every triangle the part is the 1-D slab of thermal.js with the wall temperatures of the cool solve. Packing stops feeding the section at
 *  tP0, the end of the pack profile (process.packProfile, or the per-triangle time result.pack.pressureLossTime when the pack solver gives it).
 *  Cells still above the solidification temperature at tP0 (the molten core) cannot be fed any more. Their mass is fixed; their volume falls with
 *  temperature until ejection by the zero-pressure specific volume v(T) (the Tait pvT of the Material):
 *       D_core = sum over core cells of  dx ( 1 - rho_a v(T_b) )   [m of volume per m2 of wall]
 *  If the core froze before tP0 the section was packed: D_core = 0. Which way the deficit shows depends on the stiff skin that already formed:
 *  skin fraction sf = solid thickness / wall at tP0; a thin skin (sf < 0.55) is pulled in as a sink, a thick one (sf > 0.85) holds and a void opens
 *  inside; between the two it splits smoothly: phi_void = smoothstep(0.55, 0.85, sf).
 *  Sink depth at a triangle = (1 - phi_void) * max(0, D_core - D_ref), D_ref = the median D_core of the thinner triangles within two rings
 *  (a plain wall shrinks evenly; only the extra of a thick rib, boss or junction pulls the opposite face). Void fraction = phi_void * D_core / h.
 *  Severity (depth): under 5 um none, 5-15 low, 15-40 medium, over 40 high. Void fraction: 0.1 %, 0.5 %, 2 %.
 *
 *   coreDeficit(Ta, Tb, dx, solidT, rhoAt, vAt) → { D, skinFraction, coreCells }   (exported for the tests)
 *   run(job, onProgress, prev) → { sink: { depth[], voidFrac[], summary }, defects[], warnings[] }   prev = results so far (cool, pack)
 */
import { slab1d, density, triGeom } from './thermal.js';

export const NOTE = 'Predictions: depths are screening estimates; confirm on a sampled tool.';
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Specific volume [m3/kg] at zero pressure from the Tait pvT of the Material (2-domain, melt above b5, solid below). */
export function specificVolume(m, T) { return 1 / density(m, T); }

export function coreDeficit(Ta, Tb, dx, solidT, rhoAt, vAt) {
  let D = 0, core = 0;
  for (let i = 0; i < Ta.length; i++) {
    if (Ta[i] > solidT) { core++; D += dx * Math.max(0, 1 - rhoAt(Ta[i]) * vAt(Tb[i])); }
  }
  const n = Ta.length;
  return { D, skinFraction: (n - core) / n, coreCells: core };
}

function neighborsByRing(shell, rings = 2) {
  const m = shell.tris.length / 3, T = shell.tris, nodeTris = new Map();
  for (let t = 0; t < m; t++) for (let k = 0; k < 3; k++) { const n = T[3 * t + k]; (nodeTris.get(n) || nodeTris.set(n, []).get(n)).push(t); }
  const out = [];
  for (let t = 0; t < m; t++) {
    let front = new Set([t]); const seen = new Set([t]);
    for (let r = 0; r < rings; r++) {
      const next = new Set();
      for (const q of front) for (let k = 0; k < 3; k++) for (const o of nodeTris.get(T[3 * q + k])) if (!seen.has(o)) { seen.add(o); next.add(o); }
      front = next;
    }
    seen.delete(t); out.push([...seen]);
  }
  return out;
}

export function run(job, onProgress, prev = {}) {
  const { shell, material: M, process: P } = job, warnings = [], defects = [];
  const g = triGeom(shell), m = g.m, cool = prev.cool || {}, pack = prev.pack || {};
  const fill = P.fillTime ?? prev.fill?.summary?.fillTime ?? 1;
  let packEnd = 0;
  if (P.packProfile && P.packProfile.length) packEnd = P.packProfile[P.packProfile.length - 1].t;      // the profile ends when packing ends
  else packEnd = P.packTime || 0;
  const gateFreeze = pack.summary && Number.isFinite(pack.summary.gateFreezeTime) ? pack.summary.gateFreezeTime : null;   // pack.js: when the last gate froze (s after switchover); packing stops there at the latest
  const solidT = M.noFlowT ?? M.transitionT ?? 0;
  const ejectT = P.ejectT ?? M.ejectionT ?? 360, hc = job.contactH ?? P.contactH ?? 2500;
  const tIn = cool.summary?.inMoldTime ?? (fill + packEnd + (P.coolTime ?? 20));
  const depth = new Float64Array(m), voidFrac = new Float64Array(m), D = new Float64Array(m), sf = new Float64Array(m);
  const rhoAt = (T) => density(M, T), vAt = (T) => 1 / density(M, T), n = 16;
  for (let t = 0; t < m; t++) {
    const wTop = cool.wallTop ? cool.wallTop[t] : P.moldT, wBot = cool.wallBot ? cool.wallBot[t] : P.moldT;
    const tP0 = Math.min(fill + (pack.pressureLossTime ? pack.pressureLossTime[t] : gateFreeze !== null ? (packEnd > 0 ? Math.min(packEnd, gateFreeze) : gateFreeze) : packEnd), tIn);
    const o = { h: shell.thickness[t], n, T0: P.meltT, k: M.k, cp: M.cp, rho: rhoAt, hc: [hc, hc], Tw: [wTop, wBot], steps: 60 };
    const a = slab1d({ ...o, tEnd: Math.max(tP0, 1e-3) }), b = slab1d({ ...o, tEnd: Math.max(tIn, tP0 + 1e-3) });
    const r = coreDeficit(a.T, b.T, o.h / n, solidT, rhoAt, vAt);
    D[t] = r.D; sf[t] = r.skinFraction;
  }
  const nb = neighborsByRing(shell, 2);
  for (let t = 0; t < m; t++) {
    const thin = nb[t].filter((q) => shell.thickness[q] < 0.8 * shell.thickness[t]).map((q) => D[q]).sort((x, y) => x - y);
    const ref = thin.length ? thin[thin.length >> 1] : D[t];
    const pv = smooth(0.55, 0.85, sf[t]);
    depth[t] = (1 - pv) * Math.max(0, D[t] - ref);
    voidFrac[t] = pv * D[t] / shell.thickness[t];
  }
  const sev = (d) => (d < 5e-6 ? null : d < 15e-6 ? 'low' : d < 40e-6 ? 'medium' : 'high');
  const sevV = (f) => (f < 1e-3 ? null : f < 5e-3 ? 'low' : f < 2e-2 ? 'medium' : 'high');
  let maxD = 0, maxV = 0, nS = 0, nV = 0;
  for (let t = 0; t < m; t++) {
    const pos = [g.cent[3 * t], g.cent[3 * t + 1], g.cent[3 * t + 2]];
    const s1 = sev(depth[t]), s2 = sevV(voidFrac[t]);
    maxD = Math.max(maxD, depth[t]); maxV = Math.max(maxV, voidFrac[t]);
    if (s1) { nS++; defects.push({ kind: 'sink', pos, severity: s1, tri: t, text: `Sink mark, about ${(depth[t] * 1e6).toFixed(0)} micrometers deep, opposite a thicker section (wall ${(shell.thickness[t] * 1000).toFixed(1)} mm).` }); }
    if (s2) { nV++; defects.push({ kind: 'void', pos, severity: s2, tri: t, text: `Void risk, about ${(100 * voidFrac[t]).toFixed(1)} % of the wall volume, in a section whose skin froze thick before packing ended.` }); }
  }
  if (nS) warnings.push({ code: 'sink_marks', severity: maxD >= 40e-6 ? 'warn' : 'info', text: `${nS} triangles show sink-mark risk, worst about ${(maxD * 1e6).toFixed(0)} micrometers. Thin the rib to 60 % of the wall, or pack longer or harder.` });
  if (nV) warnings.push({ code: 'void_risk', severity: 'warn', text: `${nV} triangles show void risk (worst ${(100 * maxV).toFixed(1)} % of the wall volume). Core out the thick section or lengthen the pack time.` });
  if (onProgress) onProgress(1);
  return { sink: { depth, voidFrac, deficit: D, skinFraction: sf, summary: { maxDepth: maxD, maxVoidFraction: maxV, sinkCount: nS, voidCount: nV, units: { depth: 'm', voidFraction: '1' } } }, defects, warnings };
}
