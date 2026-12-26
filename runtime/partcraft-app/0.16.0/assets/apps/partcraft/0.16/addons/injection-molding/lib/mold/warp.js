/* SPDX-License-Identifier: Apache-2.0 */
/**
 * warp.js — shrinkage and residual-stress warpage (lane E2). Own float64 code; the finite element is the shared linear-elastic quadratic
 * tetrahedron of the Solid FEM add-on (lib/fem tet10.js stiffness, linalg.js sparse matrix and preconditioned CG): one element library, no second solver.
 *
 * The shell is extruded through its thickness (default 2 layers, every prism split into 3 tets by the lowest-node-index rule so shared faces
 * match) and each tet becomes a ten-node tet. Warpage is an EIGENSTRAIN problem: a free-strain field e0 (what each point would do if free) loads
 * the elastic body with f = integral B^T D e0 dV; with e0 uniform in an element f_e = K_e u0, u0 = e0 (x - x_c), exact for the quadratic tet.
 * Causes (all additive in the linear FE, so the split is exact):
 *   shrinkage    in-plane differential volumetric shrinkage, e0 = -(Sv/3) I per triangle (Sv: fraction from the fill/pack solve, result.fill.volShrink)
 *   orientation  the anisotropic part of the same shrinkage when an orientation tensor a is given (E3 fiber/orientation result): e0 = -(Sv/3)(s_perp I + (s_par - s_perp) a)
 *                with s_par = alpha1/alpha_mean, s_perp = alpha2/alpha_mean from the Material cte; the cause is that minus the isotropic one
 *   cooling      through-thickness thermal gradient: e0(z) = -alpha (T(z) - T_eject) per layer, T(z) the part temperature at ejection of the thermal solve
 *   corner       the same cooling eigenstrain on the triangles at a corner (dihedral angle over 25 degrees to a neighbor, and the ring around), so
 *                the corner effect is separated from the flat-wall cooling
 * Constraint sets: job.warp.constraints [{ id, nodes: [shell node], dofs: [0,1,2] }] held at zero; none = a 3-2-1 set on the mid-surface and the
 * rigid-body motion plus the best uniform scale (the shrink itself) is removed from every cause field by the same linear least-squares fit
 * (job.warp.align 'bestfit' default, 'constraint' leaves the held-node solution as is).
 *
 *   extrudeShell(shell, layers) → solid mesh (mm)        eigenstrainLoads / solve in run()
 *   fitRigid(x, u) → the projection that removes translation, rotation and scale
 *   run(job, onProgress, prev) → { warp: { disp (3n, m), mag (n), summary { maxDeflection, rms, scale, causes {…} } } , warnings }
 */
import { Coo, pcg as pcgIc, solveDense } from '../fem/linalg.js';
// IC(0) can break down on a mesh with very thin or sliver elements ("not positive definite"): the same solve then runs with the Jacobi preconditioner, slower but sure.
const pcg = (A, b, o = {}) => { try { return pcgIc(A, b, o); } catch (e) { if (!/positive definite/.test(String(e && e.message))) throw e; return pcgIc(A, b, { ...o, prec: 'jacobi', factor: null, maxIter: Math.max(o.maxIter || 0, 20 * A.n) }); } };
import { tetK, tetVolume } from '../fem/tet10.js';
import { tetKaniso } from './anisok.js';
import { prop, triGeom } from './thermal.js';

export const NOTE = 'Predictions: warpage is a screening result; compare with a sampled part before cutting steel.';
const EDGE = [[0, 1], [1, 2], [0, 2], [0, 3], [1, 3], [2, 3]];

/** Node normals and thicknesses of a shell (area-weighted from the triangles around each node). */
function nodeFrames(shell, g) {
  const nn = shell.nodes.length / 3, nrm = new Float64Array(3 * nn), th = new Float64Array(nn), wsum = new Float64Array(nn);
  for (let t = 0; t < g.m; t++) for (let k = 0; k < 3; k++) {
    const n = shell.tris[3 * t + k], w = g.area[t];
    for (let c = 0; c < 3; c++) nrm[3 * n + c] += g.nrm[3 * t + c] * w;
    th[n] += shell.thickness[t] * w; wsum[n] += w;
  }
  for (let n = 0; n < nn; n++) {
    const l = Math.hypot(nrm[3 * n], nrm[3 * n + 1], nrm[3 * n + 2]) || 1;
    for (let c = 0; c < 3; c++) nrm[3 * n + c] /= l;
    th[n] = wsum[n] ? th[n] / wsum[n] : 0;
  }
  return { nrm, th };
}

/** The extruded tet10 mesh. nodes in mm, tets10 (10 per element), triOf and layerOf per element, mid(n) = solid node of shell node n at the mid-plane. */
export function extrudeShell(shell, layers = 2) {
  if (layers % 2) layers++;
  const g = triGeom(shell), nn = shell.nodes.length / 3, fr = nodeFrames(shell, g), nl1 = layers + 1, m = g.m;
  const corner = new Float64Array(3 * nn * nl1);
  for (let n = 0; n < nn; n++) for (let k = 0; k < nl1; k++) {
    const off = th0(fr.th[n]) * (-0.5 + k / layers);
    for (let c = 0; c < 3; c++) corner[3 * (n * nl1 + k) + c] = 1000 * (shell.nodes[3 * n + c] + fr.nrm[3 * n + c] * off);
  }
  function th0(x) { return x; }
  const tet4 = [], triOf = [], layerOf = [];
  for (let t = 0; t < m; t++) {
    const v = [shell.tris[3 * t], shell.tris[3 * t + 1], shell.tris[3 * t + 2]].sort((a, b) => a - b);
    const [p, q, r] = v;
    for (let k = 0; k < layers; k++) {
      const id = (n, l) => n * nl1 + l;
      tet4.push([id(p, k), id(q, k), id(r, k), id(r, k + 1)], [id(p, k), id(q, k), id(q, k + 1), id(r, k + 1)], [id(p, k), id(p, k + 1), id(q, k + 1), id(r, k + 1)]);
      for (let s = 0; s < 3; s++) { triOf.push(t); layerOf.push(k); }
    }
  }
  const extra = new Map(), xs = Array.from(corner);
  const mid = (a, b) => {
    const key = a < b ? a * 4294967296 + b : b * 4294967296 + a;
    let i = extra.get(key);
    if (i === undefined) { i = xs.length / 3; extra.set(key, i); for (let c = 0; c < 3; c++) xs.push(0.5 * (corner[3 * a + c] + corner[3 * b + c])); }
    return i;
  };
  const tets10 = new Int32Array(10 * tet4.length);
  tet4.forEach((tt, e) => {
    const P = tt.map((n) => [corner[3 * n], corner[3 * n + 1], corner[3 * n + 2]]);
    const d = [0, 1, 2].map((c) => [P[1][c] - P[0][c], P[2][c] - P[0][c], P[3][c] - P[0][c]]);
    const det = d[0][0] * (d[1][1] * d[2][2] - d[1][2] * d[2][1]) - d[0][1] * (d[1][0] * d[2][2] - d[1][2] * d[2][0]) + d[0][2] * (d[1][0] * d[2][1] - d[1][1] * d[2][0]);
    if (det < 0) { const s = tt[1]; tt[1] = tt[2]; tt[2] = s; }
    for (let a = 0; a < 4; a++) tets10[10 * e + a] = tt[a];
    EDGE.forEach(([i, j], k) => { tets10[10 * e + 4 + k] = mid(tt[i], tt[j]); });
  });
  return { nodes: Float64Array.from(xs), tets10, triOf: Int32Array.from(triOf), layerOf: Int32Array.from(layerOf), layers, nl1, nShell: nn, mid: (n) => n * nl1 + layers / 2, nCorner: corner.length / 3 };
}

/** Least-squares removal of translation, rotation and uniform scale about the centroid; returns the projection (u) -> u' (3n arrays). */
export function fitRigid(X, ids, uniform = true) {
  const n = ids.length, c = [0, 0, 0];
  for (const i of ids) for (let k = 0; k < 3; k++) c[k] += X[3 * i + k] / n;
  const basis = (r) => {
    const b = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, -r[2], r[1]], [r[2], 0, -r[0]], [-r[1], r[0], 0]];   // e_k x ... : omega x r columns
    if (uniform) b.push([r[0], r[1], r[2]]);
    return b;
  };
  const nb = uniform ? 7 : 6, G = new Float64Array(nb * nb);
  for (const i of ids) {
    const r = [X[3 * i] - c[0], X[3 * i + 1] - c[1], X[3 * i + 2] - c[2]], B = basis(r);
    for (let a = 0; a < nb; a++) for (let b = 0; b < nb; b++) G[a * nb + b] += B[a][0] * B[b][0] + B[a][1] * B[b][1] + B[a][2] * B[b][2];
  }
  for (let a = 0; a < nb; a++) G[a * nb + a] += 1e-18;
  return (u) => {
    const rhs = new Float64Array(nb);
    for (const i of ids) {
      const r = [X[3 * i] - c[0], X[3 * i + 1] - c[1], X[3 * i + 2] - c[2]], B = basis(r);
      for (let a = 0; a < nb; a++) rhs[a] += B[a][0] * u[3 * i] + B[a][1] * u[3 * i + 1] + B[a][2] * u[3 * i + 2];
    }
    const co = solveDense(G, rhs, nb), out = Float64Array.from(u);
    for (const i of ids) {
      const r = [X[3 * i] - c[0], X[3 * i + 1] - c[1], X[3 * i + 2] - c[2]], B = basis(r);
      for (let a = 0; a < nb; a++) for (let k = 0; k < 3; k++) out[3 * i + k] -= co[a] * B[a][k];
    }
    out.fit = co;
    return out;
  };
}

function modulusAt(table, T) {
  if (typeof table === 'number') return { E: table, nu: 0.38 };
  if (!table || !table.length) return { E: 2.5e9, nu: 0.38 };
  let row = table[table.length - 1];
  for (let i = 0; i < table.length; i++) if (T <= table[i][0]) { if (i === 0) row = table[0]; else { const w = (T - table[i - 1][0]) / (table[i][0] - table[i - 1][0]); row = table[i - 1].map((v, k) => v + w * (table[i][k] - v)); } break; }
  return { E: (row[1] + 2 * row[2]) / 3, nu: row[3] };                        // isotropic stand-in: the mean of the along and across moduli
}

function perTri(src, m, nShellNodes, tris) {
  if (!src) return null;
  if (src.length === m) return Float64Array.from(src);
  if (src.length === nShellNodes) { const o = new Float64Array(m); for (let t = 0; t < m; t++) o[t] = (src[tris[3 * t]] + src[tris[3 * t + 1]] + src[tris[3 * t + 2]]) / 3; return o; }
  return null;
}

/** Tris with a dihedral angle over limit [deg] to an edge neighbor, grown by one ring. */
function cornerTris(shell, g, limit = 25) {
  const m = g.m, edge = new Map(), flag = new Uint8Array(m);
  for (let t = 0; t < m; t++) for (let k = 0; k < 3; k++) {
    const a = shell.tris[3 * t + k], b = shell.tris[3 * t + (k + 1) % 3], key = a < b ? a * 4294967296 + b : b * 4294967296 + a;
    (edge.get(key) || edge.set(key, []).get(key)).push(t);
  }
  const cs = Math.cos(limit * Math.PI / 180);
  for (const L of edge.values()) if (L.length === 2) {
    const [p, q] = L, d = g.nrm[3 * p] * g.nrm[3 * q] + g.nrm[3 * p + 1] * g.nrm[3 * q + 1] + g.nrm[3 * p + 2] * g.nrm[3 * q + 2];
    if (d < cs) { flag[p] = 1; flag[q] = 1; }
  }
  const ring = Uint8Array.from(flag), byNode = new Map();
  for (let t = 0; t < m; t++) for (let k = 0; k < 3; k++) (byNode.get(shell.tris[3 * t + k]) || byNode.set(shell.tris[3 * t + k], []).get(shell.tris[3 * t + k])).push(t);
  for (let t = 0; t < m; t++) if (flag[t]) for (let k = 0; k < 3; k++) for (const o of byNode.get(shell.tris[3 * t + k])) ring[o] = 1;
  return ring;
}

function tensor(e) { return [[e[0], e[3] / 2, e[5] / 2], [e[3] / 2, e[1], e[4] / 2], [e[5] / 2, e[4] / 2, e[2]]]; }   // Voigt (xx yy zz gxy gyz gzx)

export function run(job, onProgress, prev = {}) {
  const { shell, material: M, process: P } = job, warnings = [], W = job.warp || {};
  const g = triGeom(shell), m = g.m, layers = W.layers || 2;
  const SVw = job.solver || {}, wset = SVw.warp || {}, nset = SVw.numerics || {}, pcgTol = nset.tolerance || 1e-11, pcgMax = nset.maxIterations || 6000;
  // a solid (chunky) part has no shell to extrude: refuse in words rather than return a number that means nothing
  { let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], vol = 0, ar = 0;
    for (let i = 0; i < shell.nodes.length; i += 3) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], shell.nodes[i + c]); hi[c] = Math.max(hi[c], shell.nodes[i + c]); }
    for (let t = 0; t < m; t++) { vol += shell.area[t] * shell.thickness[t]; ar += shell.area[t]; }
    const ext = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]), tm = vol / (ar || 1), lim = wset.chunkyRatio ?? W.maxThicknessRatio ?? 0.2, chunky = ext > 0 && tm / ext > lim;
    if (chunky && wset.chunkyCheck === false) warnings.push({ code: 'warp_solid_part_forced', severity: 'warn', text: `The part is chunky (the mean wall is ${(tm * 1e3).toFixed(1)} mm and the part is ${(ext * 1e3).toFixed(0)} mm across, ratio ${(tm / ext).toFixed(2)}, over the limit of ${lim}). The chunky-part check is off, so the warpage step ran anyway; a shell mid-surface model is unreliable for a part this thick, so treat the warpage numbers as a rough guide at best.` });
    else if (chunky) return { warp: null, warnings: [{ code: 'warp_solid_part', severity: 'error', text: `Warpage needs a thin-walled part: the mean wall is ${(tm * 1e3).toFixed(1)} mm and the part is ${(ext * 1e3).toFixed(0)} mm across (ratio ${(tm / ext).toFixed(2)}, the limit is ${lim}). A chunky or solid part does not warp as a shell; the warpage step was not run.` }] }; }
  const ms = extrudeShell(shell, layers);
  const nElem = ms.tets10.length / 10, maxEl = job.solver?.warpMaxElements ?? 20000;
  if (nElem > maxEl) return { warp: null, warnings: [{ code: 'warp_too_big', severity: 'error', text: `Warpage needs ${nElem} solid elements; the limit here is ${maxEl}. Coarsen the shell mesh or run on a workstation.` }] };
  const amb = P.ambient ?? 296.15, mod = modulusAt(M.modulus, amb), E = (W.E ?? mod.E) / 1e6, nu = W.nu ?? mod.nu;   // MPa
  const fibR = prev.fiber && prev.fiber.cte ? prev.fiber : null, alphas = fibR ? { alpha1: fibR.cte.a1, alpha2: fibR.cte.a2 } : (M.cte || { alpha1: 6e-5, alpha2: 6e-5 }), alphaMean = (alphas.alpha1 + 2 * alphas.alpha2) / 3;
  const nShell = shell.nodes.length / 3;
  const fillR = prev.fill || {}, coolR = prev.cool || {};
  let Sv = perTri(W.volShrink || fillR.volShrink, m, nShell, shell.tris);
  // thermoset: the cure shrinkage replaces the pvT shrinkage (volumetric = 3 x linear); semicrystalline: the pvT law already holds the mean crystallization
  // shrinkage, so only the spread of the crystal result about its area-weighted mean is added (local cooling rate changes the crystallinity)
  const cureR = prev.cure, xtalR = prev.crystal;
  const cureMode = wset.cureMode || 'replace', crystalMode = wset.crystalMode || 'spread';
  if (cureR && cureR.shrinkLin && M.kind === 'thermoset') {
    if (cureMode === 'replace') { Sv = Float64Array.from(cureR.shrinkLin, (v) => 3 * v); warnings.push({ code: 'warp_cure_shrinkage', severity: 'info', text: 'Thermoset: the shrinkage field is the cure shrinkage (three times the linear value).' }); }
    else if (cureMode === 'add') { Sv = Sv ? Float64Array.from(Sv, (v, t) => v + 3 * cureR.shrinkLin[t]) : Float64Array.from(cureR.shrinkLin, (v) => 3 * v); warnings.push({ code: 'warp_cure_added', severity: 'warn', text: 'Thermoset: the cure shrinkage was added on top of the pvT shrinkage (cure mode: add). The pvT value may already include part of it, so the shrinkage can be counted twice.' }); }
  }
  else if (xtalR && xtalR.shrinkVol && xtalR.shrinkVol.length === m && crystalMode !== 'off') {
    if (crystalMode === 'absolute') {
      Sv = Sv ? Float64Array.from(Sv, (v, t) => v + xtalR.shrinkVol[t]) : Float64Array.from(xtalR.shrinkVol);
      warnings.push({ code: 'warp_crystal_double_count', severity: 'warn', text: 'The full crystallinity shrinkage was added on top of the pvT shrinkage (crystal mode: absolute). The pvT law already holds the mean crystallization shrinkage, so the shrinkage is probably counted twice.' });
    } else {
      let sa = 0, sw = 0; for (let t = 0; t < m; t++) { sa += xtalR.shrinkVol[t] * shell.area[t]; sw += shell.area[t]; }
      const mean = sa / (sw || 1), add = Float64Array.from(xtalR.shrinkVol, (v) => v - mean);
      Sv = Sv ? Float64Array.from(Sv, (v, t) => v + add[t]) : add;
    }
  }
  if (!Sv) warnings.push({ code: 'warp_no_shrinkage', severity: 'warn', text: 'No volumetric shrinkage field came from the fill and pack solve; the shrinkage cause is zero.' });
  const ori = wset.orientation === false ? null : (W.orientation || (prev.fiber && prev.fiber.orientation) || null);       // { a11, a22, a33, a12, a13, a23 } per triangle or node
  const a6 = ori ? ['a11', 'a22', 'a33', 'a12', 'a23', 'a13'].map((k) => perTri(ori[k], m, nShell, shell.tris)) : null;
  const useOri = !!(a6 && a6.every(Boolean));
  const nProf = coolR.profileN || 16, prof = coolR.ejectProfile;
  const ejectT = coolR.ejectT ?? P.ejectT ?? M.ejectionT ?? 360;
  if (!prof) warnings.push({ code: 'warp_no_cooling', severity: 'warn', text: 'No cool result: the through-thickness cooling cause is zero.' });
  const cornerSet = wset.cornerEffect === false ? new Uint8Array(m) : cornerTris(shell, g, W.cornerAngle ?? 25);
  // eigenstrain per element for the causes
  const dTpost = wset.postMoldingT !== undefined ? Math.max(0, ejectT - (wset.postMoldingT + 273.15)) : 0;
  const sPar = alphas.alpha1 / alphaMean, sPerp = alphas.alpha2 / alphaMean;
  const E0 = { shrinkage: [], orientation: [], cooling: [], corner: [] };
  for (let e = 0; e < nElem; e++) {
    const t = ms.triOf[e], k = ms.layerOf[e];
    const s = Sv ? Sv[t] : 0, iso = [-s / 3, -s / 3, -s / 3, 0, 0, 0];
    let ori6 = [0, 0, 0, 0, 0, 0];
    if (useOri) {
      const a = [a6[0][t], a6[1][t], a6[2][t], a6[3][t], a6[4][t], a6[5][t]];          // a11 a22 a33 a12 a23 a13
      const f = -s / 3, d = sPar - sPerp;
      const full = [f * (sPerp + d * a[0]), f * (sPerp + d * a[1]), f * (sPerp + d * a[2]), 2 * f * d * a[3], 2 * f * d * a[4], 2 * f * d * a[5]];
      ori6 = full.map((v, i) => v - iso[i]);
      if (dTpost > 0) {   // contraction from ejection to the post-molding temperature: the fiber-direction CTE differs, so the part bends as it cools
        const al1 = alphas.alpha1, al2 = alphas.alpha2, dl = al1 - al2, mean = al2 + dl / 3, c = -dTpost;
        const post = [c * (al2 + dl * a[0] - mean), c * (al2 + dl * a[1] - mean), c * (al2 + dl * a[2] - mean), 2 * c * dl * a[3], 2 * c * dl * a[4], 2 * c * dl * a[5]];
        for (let q = 0; q < 6; q++) ori6[q] += post[q];
      }
    }
    let cool = [0, 0, 0, 0, 0, 0];
    if (prof) {
      const lo = (k) / ms.layers, hi = (k + 1) / ms.layers, c0 = Math.floor((1 - hi) * nProf + 1e-9), c1 = Math.max(c0 + 1, Math.ceil((1 - lo) * nProf - 1e-9));
      let sum = 0, cnt = 0; for (let c = c0; c < Math.min(c1, nProf); c++) { sum += prof[nProf * t + c]; cnt++; }
      const Tl = sum / cnt, ea = -alphaMean * (Tl - ejectT);
      cool = [ea, ea, ea, 0, 0, 0];
    }
    E0.shrinkage.push(iso); E0.orientation.push(ori6);
    E0.cooling.push(cornerSet[t] ? [0, 0, 0, 0, 0, 0] : cool); E0.corner.push(cornerSet[t] ? cool : [0, 0, 0, 0, 0, 0]);
  }
  // constraints
  const nn = ms.nodes.length / 3, fixed = new Uint8Array(3 * nn), midIds = Array.from({ length: nShell }, (_, n) => ms.mid(n));
  const userC = W.constraints && W.constraints.length;
  if (userC) for (const c of W.constraints) for (const sn of c.nodes) for (const d of c.dofs || [0, 1, 2]) fixed[3 * ms.mid(sn) + d] = 1;
  else {
    const X = ms.nodes, cen = [0, 0, 0]; for (const i of midIds) for (let k = 0; k < 3; k++) cen[k] += X[3 * i + k] / nShell;
    const dist = (i, p) => Math.hypot(X[3 * i] - p[0], X[3 * i + 1] - p[1], X[3 * i + 2] - p[2]);
    let A = midIds[0]; for (const i of midIds) if (dist(i, cen) < dist(A, cen)) A = i;
    let B = midIds[0]; for (const i of midIds) if (dist(i, [X[3 * A], X[3 * A + 1], X[3 * A + 2]]) > dist(B, [X[3 * A], X[3 * A + 1], X[3 * A + 2]])) B = i;
    const ab = [0, 1, 2].map((k) => X[3 * B + k] - X[3 * A + k]), la = Math.hypot(...ab), u = ab.map((v) => v / la);
    for (let k = 0; k < 3; k++) fixed[3 * A + k] = 1;
    const big = u.map(Math.abs).indexOf(Math.max(...u.map(Math.abs)));
    for (let k = 0; k < 3; k++) if (k !== big) fixed[3 * B + k] = 1;
    let C = midIds[0], best = -1;
    for (const i of midIds) { const r = [0, 1, 2].map((k) => X[3 * i + k] - X[3 * A + k]), pr = r.map((v, k) => v - u[k] * (r[0] * u[0] + r[1] * u[1] + r[2] * u[2])), l = Math.hypot(...pr); if (l > best) { best = l; C = i; } }
    const r = [0, 1, 2].map((k) => X[3 * C + k] - X[3 * A + k]), tg = [u[1] * r[2] - u[2] * r[1], u[2] * r[0] - u[0] * r[2], u[0] * r[1] - u[1] * r[0]];
    const kk = tg.map(Math.abs).indexOf(Math.max(...tg.map(Math.abs)));
    fixed[3 * C + kk] = 1;
  }
  const red = new Int32Array(3 * nn).fill(-1); let nr = 0;
  for (let d = 0; d < 3 * nn; d++) if (!fixed[d]) red[d] = nr++;
  const Dfib = useOri && prev.fiber && prev.fiber.stiffness && prev.fiber.stiffness.length === 36 * m ? ((t) => { const o = new Float64Array(36), S = prev.fiber.stiffness; for (let q = 0; q < 36; q++) o[q] = S[36 * t + q] / 1e6; return o; }) : null;   // anisotropic D (MPa) from fiber.js
  if (Dfib) warnings.push({ code: 'warp_anisotropic', severity: 'info', text: 'Warpage uses the anisotropic stiffness of the fiber-filled grade (' + (prev.fiber.summary && prev.fiber.summary.stiffness || 'fiber lane') + ').' });
  const Kc = new Coo(nr), Ke = [], X30 = new Float64Array(30), dofs = new Int32Array(30);
  const loads = { shrinkage: new Float64Array(nr), orientation: new Float64Array(nr), cooling: new Float64Array(nr), corner: new Float64Array(nr) };
  let bad = 0; const diagAcc = new Float64Array(nr);
  // an element whose volume is a tiny part of a typical one (a thick wall on a tight curve folds the extrusion almost flat) makes the stiffness matrix hopelessly ill-conditioned: it is left out like an inverted one
  const vols = new Float64Array(nElem);
  for (let e = 0; e < nElem; e++) { for (let a = 0; a < 4; a++) { const nd = ms.tets10[10 * e + a]; for (let c = 0; c < 3; c++) X30[3 * a + c] = ms.nodes[3 * nd + c]; } vols[e] = tetVolume(X30); }
  const medVol = Array.from(vols).sort((a, b) => a - b)[nElem >> 1] || 0;
  for (let e = 0; e < nElem; e++) {
    for (let a = 0; a < 10; a++) { const nd = ms.tets10[10 * e + a]; for (let c = 0; c < 3; c++) { X30[3 * a + c] = ms.nodes[3 * nd + c]; dofs[3 * a + c] = 3 * nd + c; } }
    if (!(vols[e] > 1e-4 * medVol)) { bad++; continue; }   // an inverted element (a boss side or a hook root where the wall is thicker than the local radius) is left out of the stiffness and the loads; see the check after the loop
    const K = Dfib ? tetKaniso(X30, Dfib(ms.triOf[e])) : tetK(X30, E, nu);
    for (let i = 0; i < 30; i++) { const ri = red[dofs[i]]; if (ri < 0) continue; diagAcc[ri] += K[i * 30 + i]; for (let j = 0; j < 30; j++) { const rj = red[dofs[j]]; if (rj >= 0) Kc.add(ri, rj, K[i * 30 + j]); } }
    const xc = [0, 0, 0]; for (let a = 0; a < 4; a++) for (let c = 0; c < 3; c++) xc[c] += X30[3 * a + c] / 4;
    for (const key of Object.keys(loads)) {
      const e0 = E0[key][e]; if (!(e0[0] || e0[1] || e0[2] || e0[3] || e0[4] || e0[5])) continue;
      const T = tensor(e0), u0 = new Float64Array(30);
      for (let a = 0; a < 10; a++) for (let c = 0; c < 3; c++) { let s = 0; for (let d = 0; d < 3; d++) s += T[c][d] * (X30[3 * a + d] - xc[d]); u0[3 * a + c] = s; }
      for (let i = 0; i < 30; i++) { const ri = red[dofs[i]]; if (ri < 0) continue; let s = 0; for (let j = 0; j < 30; j++) s += K[i * 30 + j] * u0[j]; loads[key][ri] += s; }
    }
    if (onProgress && e % 500 === 0) onProgress(0.5 * e / nElem);
  }
  // A few inverted elements are skipped with a warning; more than 2 % of them means the shell is folded or too thick for its curvature, and the warp is refused in words.
  if (bad > Math.max(0, Math.floor(0.02 * nElem))) return { warp: null, warnings: [{ code: 'warp_bad_mesh', severity: 'error', text: `${bad} extruded elements have no volume (the shell is folded or the thickness is too large for its curvature).` }] };
  if (bad) { warnings.push({ code: 'warp_bad_elements_skipped', severity: 'warning', text: `${bad} of ${nElem} extruded elements have no volume (a wall thicker than the local radius, as at a boss side or a hook root) and were left out of the warpage: read the deflection near them with care.` }); let mean = 0, cnt = 0; for (let r = 0; r < nr; r++) if (diagAcc[r] > 0) { mean += diagAcc[r]; cnt++; } mean /= cnt || 1; for (let r = 0; r < nr; r++) Kc.add(r, r, 1e-6 * (diagAcc[r] > 0 ? diagAcc[r] : mean)); }   // a weak spring on every row: a piece held only by a skipped element cannot float
  const A = Kc.toCsr();
  let factor = null;
  const sols = {};
  for (const key of Object.keys(loads)) {
    const any = loads[key].some((v) => v !== 0);
    if (!any) { sols[key] = new Float64Array(3 * nn); continue; }
    const r = pcg(A, loads[key], { tol: pcgTol, prec: 'ic0', factor, maxIter: pcgMax });
    factor = r.factor || factor;
    if (!r.ok) warnings.push({ code: 'warp_not_converged', severity: 'warn', text: `Warpage solve for the ${key} cause stopped at relative residual ${r.rel.toExponential(1)}.` });
    const u = new Float64Array(3 * nn); for (let d = 0; d < 3 * nn; d++) if (red[d] >= 0) u[d] = r.x[red[d]];
    sols[key] = u;
  }
  // shell-node fields, alignment
  const Xs = ms.nodes, fit = (W.align || (userC ? 'constraint' : 'bestfit')) === 'bestfit' ? fitRigid(Xs, midIds, true) : null;
  const field = {};
  for (const key of Object.keys(sols)) { const u = fit ? fit(sols[key]) : sols[key]; const f = new Float64Array(3 * nShell); midIds.forEach((i, n) => { for (let c = 0; c < 3; c++) f[3 * n + c] = u[3 * i + c] / 1000; }); field[key] = f; }
  const total = new Float64Array(3 * nShell);
  for (const key of Object.keys(field)) for (let i = 0; i < total.length; i++) total[i] += field[key][i];
  const mag = (f) => { const o = new Float64Array(nShell); for (let n = 0; n < nShell; n++) o[n] = Math.hypot(f[3 * n], f[3 * n + 1], f[3 * n + 2]); return o; };
  const magT = mag(total);
  let maxD = 0, ssq = 0; for (let n = 0; n < nShell; n++) { maxD = Math.max(maxD, magT[n]); ssq += magT[n] ** 2; }
  const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  const tt = dot(total, total) || 1, causes = {};
  for (const key of Object.keys(field)) { const mg = mag(field[key]); causes[key] = { max: Math.max(...mg), rms: Math.sqrt(dot(field[key], field[key]) / nShell), share: dot(field[key], total) / tt, active: loads[key].some((v) => v !== 0) }; }
  const size = (() => { let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let n = 0; n < nShell; n++) for (let c = 0; c < 3; c++) { lo[c] = Math.min(lo[c], shell.nodes[3 * n + c]); hi[c] = Math.max(hi[c], shell.nodes[3 * n + c]); } return Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]); })();
  const scale = maxD > 0 ? Math.max(1, +(0.05 * size / maxD).toPrecision(2)) : 1;
  if (maxD > 0.02 * size) warnings.push({ code: 'warp_large', severity: 'warn', text: `Deflection reaches ${(maxD * 1000).toFixed(2)} mm, ${(100 * maxD / size).toFixed(1)} % of the part size; the small-strain model is optimistic here.` });
  if (maxD > 0 && M.shrinkage === undefined && !Sv) warnings.push({ code: 'warp_unverified', severity: 'info', text: 'Warpage rests on the cooling gradient only.' });
  if (onProgress) onProgress(1);
  return { warp: { disp: total, mag: magT, causeDisp: field, summary: { maxDeflection: maxD, rms: Math.sqrt(ssq / nShell), scale, size, causes, layers: ms.layers, elements: nElem, dofs: nr,
    shrinkScale: fit ? fit(sols.shrinkage).fit?.[6] ?? 0 : 0, align: fit ? 'bestfit' : 'constraint', units: { deflection: 'm' } } }, warnings };
}
