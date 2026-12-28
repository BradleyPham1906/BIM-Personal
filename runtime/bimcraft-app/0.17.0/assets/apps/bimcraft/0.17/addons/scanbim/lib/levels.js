/* SPDX-License-Identifier: Apache-2.0 */
/**
 * levels.js — levels from a scan (MW.1488): the flat, level patch under a click, and the ceiling levels of the storeys found. DOM-free. Millimetres, z up.
 *
 *   pickLevel({ n, x, y, z }, [hx, hy, hz], opts) → { ok: true, z, rms, tilt, radius, n } | { ok: false, why: 'few'|'wall'|'sloped'|'rough', tilt?, rms?, n }
 *        The points within `radius` of the hit (500 mm, grown until there are 500, at most 2000 mm); a least-squares plane, seeded at the hit, with points more than
 *        40 mm off it dropped. Accepted when at least half the points lie on it, it is level within 3 degrees and their spread (rms) is under 15 mm. z = their mean height.
 *   levelPlan(rows, levels) → { want: [{ floor, height, name?, kind?: 'ceiling', of? }], there, skipped }
 *        rows [{ floor, height, name?, ceiling, atCeiling }] (or a ceiling alone { ceiling, atCeiling, of?, name? }); floors first (missingLevels), then each ticked ceiling unless a level (there or about to be made) lies within 150 mm.
 *   freeName(wanted, names) → wanted, or "wanted 2", "wanted 3"…
 *   levelNear(levels, z) → the level within 150 mm of z, the nearest, or null
 */
import { missingLevels } from './engine.js';

export const TOL = 150;
export const PICK = { radius: 500, maxRadius: 2000, want: 500, minPoints: 100, seed: 150, off: 40, tilt: 3, spread: 15, share: 0.5 };

export function levelNear(levels, z) {
  let best = null;
  for (const l of levels) if (Math.abs(l.elevation - z) <= TOL && (!best || Math.abs(l.elevation - z) < Math.abs(best.elevation - z))) best = l;
  return best;
}

export function freeName(wanted, names) {
  const used = new Set(names);
  if (!used.has(wanted)) return wanted;
  let n = 2;
  while (used.has(wanted + ' ' + n)) n++;
  return wanted + ' ' + n;
}

export function levelPlan(rows, levels) {
  const floors = rows.filter((r) => Number.isFinite(r.floor));
  const want = missingLevels(floors, levels).map((w) => { const row = floors.find((r) => r.name && Math.round(r.floor) === w.floor); return row ? { ...w, name: row.name } : w; });
  let there = floors.length - want.length, skipped = 0;
  const have = [...levels.map((l) => l.elevation), ...want.map((w) => w.floor)];
  // a row may be a ceiling alone ({ ceiling, atCeiling }: a ceiling picked in 3D)
  const ticked = rows.filter((r) => r.atCeiling && Number.isFinite(r.ceiling)).sort((a, b) => a.ceiling - b.ceiling);
  const ceilings = [];
  for (const r of ticked) {
    if (have.some((e) => Math.abs(e - r.ceiling) <= TOL)) { there++; skipped++; continue; }
    const z = Math.round(r.ceiling);
    have.push(z);
    ceilings.push({ floor: z, height: null, kind: 'ceiling', of: Number.isFinite(r.floor) ? r.floor : r.of, ...(!Number.isFinite(r.floor) && r.name ? { name: r.name } : {}) });
  }
  return { want: [...want, ...ceilings], there, skipped };
}

/** The eigenvector of the smallest eigenvalue of a symmetric 3 × 3 (cyclic Jacobi). */
function smallest(a) {
  const v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let sweep = 0; sweep < 30; sweep++) {
    if (Math.abs(a[0][1]) + Math.abs(a[0][2]) + Math.abs(a[1][2]) < 1e-12) break;
    for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
      if (Math.abs(a[p][q]) < 1e-30) continue;
      const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.hypot(th, 1)), c = 1 / Math.hypot(t, 1), s = t * c;
      for (let k = 0; k < 3; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < 3; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < 3; k++) { const x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  let i = 0;
  for (let k = 1; k < 3; k++) if (a[k][k] < a[i][i]) i = k;
  return [v[0][i], v[1][i], v[2][i]];
}

/** Least squares plane of the listed points (indices into P): { n: unit normal (pointing up), c: centroid }. */
function planeOf(P, idx) {
  const c = [0, 0, 0], m = idx.length;
  for (const i of idx) { c[0] += P.x[i]; c[1] += P.y[i]; c[2] += P.z[i]; }
  for (let k = 0; k < 3; k++) c[k] /= m;
  let xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0;
  for (const i of idx) { const x = P.x[i] - c[0], y = P.y[i] - c[1], z = P.z[i] - c[2]; xx += x * x; xy += x * y; xz += x * z; yy += y * y; yz += y * z; zz += z * z; }
  let n = smallest([[xx / m, xy / m, xz / m], [xy / m, yy / m, yz / m], [xz / m, yz / m, zz / m]]);
  if (n[2] < 0) n = n.map((v) => -v);
  return { n, c };
}

export function pickLevel(P, hit, opts = {}) {
  const O = { ...PICK, ...opts };
  const d = new Float64Array(P.n), order = [];
  for (let i = 0; i < P.n; i++) { d[i] = Math.hypot(P.x[i] - hit[0], P.y[i] - hit[1], P.z[i] - hit[2]); if (d[i] <= O.maxRadius) order.push(i); }
  order.sort((a, b) => d[a] - d[b]);
  const radius = Math.min(O.maxRadius, Math.max(O.radius, order.length >= O.want ? d[order[O.want - 1]] : O.maxRadius));
  const near = order.filter((i) => d[i] <= radius);
  if (near.length < O.minPoints) return { ok: false, why: 'few', n: near.length };
  // seeded from the points at the hit itself, so that a second surface in the ball (the wall beside the patch) does not tilt the fit
  let seed = near.filter((i) => d[i] <= O.seed);
  if (seed.length < 12) seed = near.slice(0, 30);
  let plane = planeOf(P, seed), inliers = near;
  for (let pass = 0; pass < 6; pass++) {
    const { n, c } = plane;
    const on = near.filter((i) => Math.abs((P.x[i] - c[0]) * n[0] + (P.y[i] - c[1]) * n[1] + (P.z[i] - c[2]) * n[2]) <= O.off);
    if (on.length < 12) return { ok: false, why: 'rough', n: near.length };
    inliers = on; plane = planeOf(P, on);
  }
  const { n, c } = plane;
  const tilt = (Math.acos(Math.min(1, n[2])) * 180) / Math.PI;
  let sq = 0, sum = 0;
  for (const i of inliers) { const e = (P.x[i] - c[0]) * n[0] + (P.y[i] - c[1]) * n[1] + (P.z[i] - c[2]) * n[2]; sq += e * e; sum += P.z[i]; }
  const rms = Math.sqrt(sq / inliers.length), out = { tilt, rms, radius, n: inliers.length };
  if (tilt > 60) return { ok: false, why: 'wall', ...out };
  if (rms > O.spread || inliers.length < O.share * near.length) return { ok: false, why: 'rough', ...out };
  if (tilt > O.tilt) return { ok: false, why: 'sloped', ...out };
  return { ok: true, z: sum / inliers.length, ...out };
}
