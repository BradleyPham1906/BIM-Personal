/* SPDX-License-Identifier: Apache-2.0 */
/**
 * thermal.js — cycle-averaged mold + part thermal model (lane E2). Own float64 code, clean room from textbook heat conduction; SI (m, s, K, W).
 *
 * Method (cycle-averaged, periodic steady state):
 *  1. PART, through the thickness: at every triangle the part is a 1-D slab (finite volumes, Crank-Nicolson with lagged properties, cp(T) may carry
 *     the latent heat) that starts at the melt temperature and loses heat to the mold wall on both faces through a contact conductance hc. The
 *     heat extracted over the in-mold time is affine in the two wall temperatures: Q_s = a_s - sum_t B_st Tw_t (J/m2), found from three solves.
 *  2. MOLD, in 3-D: a block meshed in linear tetrahedra (a conforming 6-tet split of every grid cell), orthotropic conductivity per tet, inserts of
 *     other materials by box. The cycle-average heat of the part enters as a Robin condition at two sample points per triangle (the cavity and
 *     core faces: the mid-surface moved half a thickness along the normal each way): flux = (a_s - sum_t B_st Tw_t) / t_cycle. Cooling
 *     channels are line sinks along their paths: heat per length = dT / R', R' = 1/(h pi D) + ln(r_eff / r_w) / (2 pi k), r_eff = 0.2 x the cell
 *     size (Peaceman 1978), h from cooling.js. The outside of the block loses heat to the ambient (platen and air) with hOut.
 *  3. Picard loop: wall temperatures -> (a, B) -> mold solve -> wall temperatures; the coolant warms along each circuit by the heat it takes up.
 *     The in-mold time follows the slowest triangle (centerline reaches the ejection temperature) unless process.coolTime is fixed.
 *  4. The air loss of the open mold (hAir over the open and eject time) is a second sink on the part faces.
 *
 *   slab1d(o) → 1-D part solve (exported for the tests)      coolingTime(o) → time for the centerline to reach ejectT
 *   boxMesh · locate · solveConduction → the mold finite element (exported for the tests)
 *   MOLD_MATERIALS   typical handbook values (editable), orthotropic ones give k as [kx, ky, kz]
 *   run(job, onProgress, prev) → { cool: { summary, perTri…, circuits, mold }, warnings }
 */
// linalg.js is a byte-for-byte copy of lib/fem/linalg.js in the World BIM Platform repo (the canonical; tools/fem/sync.mjs keeps it in step). Never edit the copy.
import { Coo, pcg as pcgIc } from '../fem/linalg.js';
// IC(0) can break down on a mesh with very thin or sliver elements ("not positive definite"): the same solve then runs with the Jacobi preconditioner, slower but sure.
const pcg = (A, b, o = {}) => { try { return pcgIc(A, b, o); } catch (e) { if (!/positive definite/.test(String(e && e.message))) throw e; return pcgIc(A, b, { ...o, prec: 'jacobi', factor: null, maxIter: Math.max(o.maxIter || 0, 20 * A.n) }); } };
import { analyzeCircuit, branchHydraulics, checkChannels, samplePath, fluidProps } from './cooling.js';
import { resetTime } from './cycle.js';

export const NOTE = 'Predictions: your tool maker reviews the mold before steel is cut.';

/** Typical handbook values, labelled typical, editable. k [W/m/K] (number or [kx, ky, kz]), rho [kg/m3], cp [J/kg/K]. */
import { MOLD_MATERIALS as CANON, canonicalMoldId } from './materials.js';
// one canonical list lives in materials.js (ids, aliases); this view keeps the shape thermal.js reads: { name, k (number or [kx, ky, kz]), rho, cp }
export const MOLD_MATERIALS = Object.fromEntries(Object.entries(CANON).map(([id, m]) => [id, { name: m.name, k: m.kPrincipal ? m.kPrincipal.slice() : m.k, rho: m.rho, cp: m.cp }]));
export const moldMaterial = (m) => (typeof m === 'string' ? MOLD_MATERIALS[canonicalMoldId(m)] : m) || MOLD_MATERIALS['steel-p20'];
const kvec = (m) => (Array.isArray(m.k) ? m.k : [m.k, m.k, m.k]);

// ------------------------------------------------------------------------------------------------ material property access
/** A property given as a number, a function of T, or a table [[T, v], ...] (linear, held outside). */
export function prop(f, T, dflt = 0) {
  if (f === undefined || f === null) return dflt;
  if (typeof f === 'function') return f(T);
  if (typeof f === 'number') return f;
  if (Array.isArray(f) && f.length && Array.isArray(f[0])) {
    if (T <= f[0][0]) return f[0][1];
    for (let i = 1; i < f.length; i++) if (T <= f[i][0]) { const w = (T - f[i - 1][0]) / (f[i][0] - f[i - 1][0]); return f[i - 1][1] + w * (f[i][1] - f[i - 1][1]); }
    return f[f.length - 1][1];
  }
  return dflt;
}
/** Density [kg/m3]: material.rho, else 1 / the Tait specific volume at zero pressure (pvT of the Material shape). */
export function density(m, T) {
  if (m.rho) return prop(m.rho, T);
  const p = m.pvT;
  if (!p) return 1000;
  const d = T - p.b5, v = T > p.b5 ? p.b1m + p.b2m * d : p.b1s + p.b2s * d + (p.b7 || 0) * Math.exp((p.b8 || 0) * d);
  return 1 / v;
}

// ------------------------------------------------------------------------------------------------ 1-D part solve
function thomas(a, b, c, d, n) {                              // a sub, b diag, c super; solves in place into d
  for (let i = 1; i < n; i++) { const w = a[i] / b[i - 1]; b[i] -= w * c[i - 1]; d[i] -= w * d[i - 1]; }
  d[n - 1] /= b[n - 1];
  for (let i = n - 2; i >= 0; i--) d[i] = (d[i] - c[i] * d[i + 1]) / b[i];
  return d;
}

/**
 * One slab through its thickness. o = { h [m], T0 [K], k, cp, rho (numbers or functions of T), hc: [top, bottom] [W/m2/K], Tw: [top, bottom] [K],
 *   n (cells, 20), times (ascending, seconds) | { tEnd, steps }, ejectT? (record the time the centerline reaches it), keep? }
 * → { T (Float64Array n, end), Q: [top, bottom] J/m2 taken out, dH J/m2 (enthalpy change by cp), tEject, tEjectMean, times, Tcenter[] }
 */
export function slab1d(o) {
  const n = o.n || 20, dx = o.h / n, hc = o.hc, Tw = o.Tw;
  let times = o.times;
  if (!times) { const N = o.steps || 80, tE = o.tEnd; times = Array.from({ length: N }, (_, j) => tE * ((j + 1) / N) ** 2); }
  const T = new Float64Array(n).fill(o.T0), Tn = new Float64Array(n), a = new Float64Array(n), b = new Float64Array(n), c = new Float64Array(n), d = new Float64Array(n);
  const Gw = [0, 0], G = new Float64Array(n + 1), C = new Float64Array(n), kk = new Float64Array(n);
  let t = 0, Qt = 0, Qb = 0, tEject = Infinity, tEjectMean = Infinity;
  const cen = (X) => (n % 2 ? X[(n - 1) >> 1] : 0.5 * (X[n / 2 - 1] + X[n / 2]));
  const mean = (X) => { let s = 0; for (let i = 0; i < n; i++) s += X[i]; return s / n; };
  const Tc0 = cen(T);
  const hist = o.keep ? [] : null;
  const H0 = (() => { let s = 0; for (let i = 0; i < n; i++) s += prop(o.rho, T[i]) * prop(o.cp, T[i]) * dx * T[i]; return s; })();
  for (let s = 0; s < times.length; s++) {
    const dt = times[s] - t; if (!(dt > 0)) continue;
    const th = s < 2 ? 1 : 0.5;
    for (let i = 0; i < n; i++) { kk[i] = prop(o.k, T[i]); C[i] = prop(o.rho, T[i]) * prop(o.cp, T[i]) * dx; }
    for (let i = 1; i < n; i++) G[i] = 1 / (dx / (2 * kk[i - 1]) + dx / (2 * kk[i]));
    Gw[0] = 1 / (dx / (2 * kk[0]) + 1 / hc[0]); Gw[1] = 1 / (dx / (2 * kk[n - 1]) + 1 / hc[1]);
    for (let i = 0; i < n; i++) {
      const gl = i > 0 ? G[i] : 0, gr = i < n - 1 ? G[i + 1] : 0, gw = (i === 0 ? Gw[0] : 0) + (i === n - 1 ? Gw[1] : 0);
      const wall = (i === 0 ? Gw[0] * Tw[0] : 0) + (i === n - 1 ? Gw[1] * Tw[1] : 0);
      const L = (i > 0 ? gl * T[i - 1] : 0) + (i < n - 1 ? gr * T[i + 1] : 0) - (gl + gr + gw) * T[i] + wall;
      d[i] = C[i] / dt * T[i] + (1 - th) * L + th * wall;
      a[i] = -th * gl; c[i] = -th * gr; b[i] = C[i] / dt + th * (gl + gr + gw);
    }
    Tn.set(thomas(a, b, c, d, n));
    // heat out through the faces (same weights as the update: conservative)
    Qt += dt * (th * Gw[0] * (Tn[0] - Tw[0]) + (1 - th) * Gw[0] * (T[0] - Tw[0]));
    Qb += dt * (th * Gw[1] * (Tn[n - 1] - Tw[1]) + (1 - th) * Gw[1] * (T[n - 1] - Tw[1]));
    const cOld = cen(T), cNew = cen(Tn), mOld = mean(T), mNew = mean(Tn);
    if (o.ejectT !== undefined) {
      if (tEject === Infinity && cNew <= o.ejectT) tEject = t + dt * (cOld - o.ejectT) / (cOld - cNew || 1);
      if (tEjectMean === Infinity && mNew <= o.ejectT) tEjectMean = t + dt * (mOld - o.ejectT) / (mOld - mNew || 1);
    }
    T.set(Tn); t = times[s];
    if (hist) hist.push(cNew);
  }
  let dH = 0;
  if (o.energy) {                                               // enthalpy given up per m2: integral of rho cp dT from the end temperature to the start, per cell (Simpson)
    for (let i = 0; i < n; i++) {
      const a = T[i], b = o.T0, N = 16, hh = (b - a) / N;
      let sum = 0;
      for (let q = 0; q <= N; q++) { const Tq = a + q * hh, w = q === 0 || q === N ? 1 : q % 2 ? 4 : 2; sum += w * prop(o.rho, Tq) * prop(o.cp, Tq); }
      dH += dx * sum * hh / 3;
    }
  } else { let H1 = 0; for (let i = 0; i < n; i++) H1 += prop(o.rho, T[i]) * prop(o.cp, T[i]) * dx * T[i]; dH = H0 - H1; }
  return { T, Q: [Qt, Qb], dH, tEject, tEjectMean, Tcenter0: Tc0, Tcenter: cen(T), Tmean: mean(T), hist, dx };
}

/** Time for the centerline (or the mean) to reach ejectT with the given walls: geometric time steps until it does. */
export function coolingTime(o, which = 'center') {
  let tMax = o.tMax || 1800, t = o.dt0 || Math.max(1e-3, o.h * o.h / 40e-8 / 5000);
  const times = [];
  for (let x = t; x < tMax; x *= 1.12) times.push(x);
  times.push(tMax);
  const r = slab1d({ ...o, times, ejectT: o.ejectT });
  const te = which === 'mean' ? r.tEjectMean : r.tEject;
  return { t: te, result: r };
}

// ------------------------------------------------------------------------------------------------ 3-D mold finite element
const PERMS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
/** Grid of nx x ny x nz cells from x0 (3), size (3) → { nx, ny, nz, x0, d, nodeId(i,j,k), tets: Int32Array(4 per tet) }. */
export function boxMesh(x0, size, div) {
  const [nx, ny, nz] = div, d = [size[0] / nx, size[1] / ny, size[2] / nz];
  const id = (i, j, k) => i + (nx + 1) * (j + (ny + 1) * k);
  const tets = new Int32Array(nx * ny * nz * 6 * 4);
  let q = 0;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (const p of PERMS) {
    const v = [i, j, k];
    tets[q++] = id(v[0], v[1], v[2]);
    v[p[0]]++; tets[q++] = id(v[0], v[1], v[2]);
    v[p[1]]++; tets[q++] = id(v[0], v[1], v[2]);
    v[p[2]]++; tets[q++] = id(v[0], v[1], v[2]);
  }
  return { nx, ny, nz, x0, d, size, id, nNodes: (nx + 1) * (ny + 1) * (nz + 1), tets, xyz: (n) => { const i = n % (nx + 1), j = Math.floor(n / (nx + 1)) % (ny + 1), k = Math.floor(n / ((nx + 1) * (ny + 1))); return [x0[0] + i * d[0], x0[1] + j * d[1], x0[2] + k * d[2]]; } };
}
/** Node indices and barycentric weights of the point p (clamped into the block) in the conforming 6-tet split. */
export function locate(mesh, p) {
  const f = [0, 1, 2].map((a) => Math.min(Math.max((p[a] - mesh.x0[a]) / mesh.d[a], 0), [mesh.nx, mesh.ny, mesh.nz][a]));
  const cell = [Math.min(Math.floor(f[0]), mesh.nx - 1), Math.min(Math.floor(f[1]), mesh.ny - 1), Math.min(Math.floor(f[2]), mesh.nz - 1)];
  const u = [f[0] - cell[0], f[1] - cell[1], f[2] - cell[2]];
  const ord = [0, 1, 2].sort((x, y) => u[y] - u[x] || x - y);
  const v = cell.slice(), nodes = [mesh.id(v[0], v[1], v[2])];
  for (let s = 0; s < 3; s++) { v[ord[s]]++; nodes.push(mesh.id(v[0], v[1], v[2])); }
  const w = [1 - u[ord[0]], u[ord[0]] - u[ord[1]], u[ord[1]] - u[ord[2]], u[ord[2]]];
  const tet = 6 * (cell[0] + mesh.nx * (cell[1] + mesh.ny * cell[2])) + PERMS.findIndex((q) => q[0] === ord[0] && q[1] === ord[1] && q[2] === ord[2]);
  const outside = [0, 1, 2].some((a) => p[a] < mesh.x0[a] - 1e-12 || p[a] > mesh.x0[a] + mesh.size[a] + 1e-12);
  return { nodes, w, outside, tet };
}
function tetGrad(P) {                                       // P: 4 points; returns { V, g: 4x3 gradients of the shape functions }
  const e = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) e[r][c] = P[c + 1][r] - P[0][r];
  const det = e[0][0] * (e[1][1] * e[2][2] - e[1][2] * e[2][1]) - e[0][1] * (e[1][0] * e[2][2] - e[1][2] * e[2][0]) + e[0][2] * (e[1][0] * e[2][1] - e[1][1] * e[2][0]);
  const inv = [
    [(e[1][1] * e[2][2] - e[1][2] * e[2][1]) / det, (e[0][2] * e[2][1] - e[0][1] * e[2][2]) / det, (e[0][1] * e[1][2] - e[0][2] * e[1][1]) / det],
    [(e[1][2] * e[2][0] - e[1][0] * e[2][2]) / det, (e[0][0] * e[2][2] - e[0][2] * e[2][0]) / det, (e[0][2] * e[1][0] - e[0][0] * e[1][2]) / det],
    [(e[1][0] * e[2][1] - e[1][1] * e[2][0]) / det, (e[0][1] * e[2][0] - e[0][0] * e[2][1]) / det, (e[0][0] * e[1][1] - e[0][1] * e[1][0]) / det]];
  const g = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) g[a + 1][c] = inv[a][c];     // grad N_{a+1} = row a of the inverse Jacobian
  for (let c = 0; c < 3; c++) g[0][c] = -(g[1][c] + g[2][c] + g[3][c]);
  return { V: Math.abs(det) / 6, g };
}

/**
 * Steady conduction on the mold mesh. spec = { mesh, kOf(tet) → [kx, ky, kz], robin: [{ nodes[], w[] , coef (W/K), Tinf }] point conductances,
 *   faceH: h (W/m2/K) and faceT on the six outer faces, sources: [{ nodes, w, power (W) }] } → { T, ok, iter }.
 */
export function solveConduction(spec) {
  const tolFE = spec.tol || 1e-12;
  const { mesh } = spec, n = mesh.nNodes, K = new Coo(n, 1 << 16), F = new Float64Array(n), nt = mesh.tets.length / 4;
  if (!spec.base) {                                                      // the tet matrices do not change between Picard passes: build once
    const base = new Coo(n, 1 << 16);
    for (let e = 0; e < nt; e++) {
      const ids = [mesh.tets[4 * e], mesh.tets[4 * e + 1], mesh.tets[4 * e + 2], mesh.tets[4 * e + 3]], P = ids.map((i) => mesh.xyz(i));
      const { V, g } = tetGrad(P), kk = spec.kOf(e, P);
      const Kt = kk.length === 6 ? [[kk[0], kk[1], kk[2]], [kk[1], kk[3], kk[4]], [kk[2], kk[4], kk[5]]] : [[kk[0], 0, 0], [0, kk[1], 0], [0, 0, kk[2]]];
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
        let s = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s += g[a][i] * Kt[i][j] * g[b][j];
        base.add(ids[a], ids[b], V * s);
      }
    }
    spec.base = base;
  }
  const bs = spec.base; K.r = bs.r.slice(); K.c = bs.c.slice(); K.v = bs.v.slice(); K.len = bs.len;
  // outer faces: Robin with hOut, triangles along the split diagonal
  const faceArea = [];
  if (spec.hOut) {
    const { nx, ny, nz, id, d } = mesh, N = [nx, ny, nz];
    for (let ax = 0; ax < 3; ax++) {
      const p = (ax + 1) % 3, q = (ax + 2) % 3;
      for (const side of [0, 1]) for (let u = 0; u < N[p]; u++) for (let v = 0; v < N[q]; v++) {
        const at = (du, dv) => { const ij = [0, 0, 0]; ij[ax] = side ? N[ax] : 0; ij[p] = u + du; ij[q] = v + dv; return id(ij[0], ij[1], ij[2]); };
        const A = d[p] * d[q] / 2, h = spec.hOut(ax, side), T = spec.Tout(ax, side);
        for (const tri of [[at(0, 0), at(1, 0), at(1, 1)], [at(0, 0), at(0, 1), at(1, 1)]]) {
          for (let a = 0; a < 3; a++) { F[tri[a]] += h * T * A / 3; for (let b = 0; b < 3; b++) K.add(tri[a], tri[b], h * A / 12 * (a === b ? 2 : 1)); }
          faceArea.push({ nodes: tri, A, h, T });
        }
      }
    }
  }
  for (const r of spec.robin || []) {                                  // r: nodes, w, coef (W/K) conductance to Tinf (point), with load
    for (let a = 0; a < r.nodes.length; a++) { F[r.nodes[a]] += r.coef * r.Tinf * r.w[a]; for (let b = 0; b < r.nodes.length; b++) K.add(r.nodes[a], r.nodes[b], r.coef * r.w[a] * r.w[b]); }
  }
  for (const c of spec.coupled || []) {                                 // two-point couplings: sum over (s,t) of coef_st * N^s_i N^t_j, load a_s N^s_i
    for (const [s, t, coef] of c.pairs) for (let i = 0; i < c.pts[s].nodes.length; i++) for (let j = 0; j < c.pts[t].nodes.length; j++) K.add(c.pts[s].nodes[i], c.pts[t].nodes[j], coef * c.pts[s].w[i] * c.pts[t].w[j]);
    for (let s = 0; s < c.pts.length; s++) for (let i = 0; i < c.pts[s].nodes.length; i++) F[c.pts[s].nodes[i]] += c.load[s] * c.pts[s].w[i];
  }
  const A = K.toCsr(), r = pcg(A, F, { tol: tolFE, prec: 'ic0', maxIter: 4000 });
  return { T: r.x, ok: r.ok, iter: r.iter, rel: r.rel, faceArea };
}

// ------------------------------------------------------------------------------------------------ shell geometry
/** Triangle centroid, unit normal, area (from the node order). */
export function triGeom(shell) {
  const m = shell.tris.length / 3, N = shell.nodes, T = shell.tris;
  const cent = new Float64Array(3 * m), nrm = new Float64Array(3 * m), area = new Float64Array(m);
  for (let t = 0; t < m; t++) {
    const a = T[3 * t], b = T[3 * t + 1], c = T[3 * t + 2];
    const u = [N[3 * b] - N[3 * a], N[3 * b + 1] - N[3 * a + 1], N[3 * b + 2] - N[3 * a + 2]], w = [N[3 * c] - N[3 * a], N[3 * c + 1] - N[3 * a + 1], N[3 * c + 2] - N[3 * a + 2]];
    const x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...x) || 1;
    for (let k = 0; k < 3; k++) { cent[3 * t + k] = (N[3 * a + k] + N[3 * b + k] + N[3 * c + k]) / 3; nrm[3 * t + k] = x[k] / l; }
    area[t] = shell.area ? shell.area[t] : l / 2;
  }
  return { cent, nrm, area, m };
}

// ------------------------------------------------------------------------------------------------ the coupled solve
const clamp01 = (x) => Math.max(0, Math.min(1, x));

export function run(job, onProgress, prev = {}) {
  const { shell, material: M, process: P } = job, mold = job.mold || {}, warnings = [];
  const g = triGeom(shell), m = g.m, hAirTop = 10, amb = P.ambient ?? 296.15;
  const mm = moldMaterial(mold.material), hc = job.contactH ?? P.contactH ?? 2500;     // part-to-wall conductance [W/m2/K]: typical 1000..5000
  const kP = M.k, cpP = M.cp, rhoOf = { rho: (T) => density(M, T) };
  const rhoF = (T) => density(M, T);
  const fill = P.fillTime ?? prev.fill?.summary?.fillTime ?? 1, pack = (P.packProfile && P.packProfile.length) ? P.packProfile[P.packProfile.length - 1].t : (P.packTime || 0);
  const reset = resetTime(job.machine || {});
  const ejectT = P.ejectT ?? M.ejectionT ?? 360;
  const T0 = P.meltT;
  const slabIn = (i, tw, tIn, steps = 60, extra = {}) => ({ h: shell.thickness[i], n: 16, T0, k: kP, cp: cpP, rho: rhoF, hc: [hc, hc], Tw: tw, tEnd: tIn, steps, ...extra });

  // block of the mold
  const bb = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < shell.nodes.length / 3; i++) for (let k = 0; k < 3; k++) { bb[2 * k] = Math.min(bb[2 * k], shell.nodes[3 * i + k]); bb[2 * k + 1] = Math.max(bb[2 * k + 1], shell.nodes[3 * i + k]); }
  const ext = [bb[1] - bb[0], bb[3] - bb[2], bb[5] - bb[4]], dmax = Math.max(...ext, 1e-3);
  let size = mold.block?.size, x0;
  const pad = mold.block?.margin ?? 0.4 * dmax;
  if (!size) size = ext.map((e) => e + 2 * pad);
  x0 = mold.block?.origin || [bb[0] - (size[0] - ext[0]) / 2, bb[2] - (size[1] - ext[1]) / 2, bb[4] - (size[2] - ext[2]) / 2];
  let div = mold.block?.divisions;
  if (!div) {                                                         // cells about 2.5 wall thicknesses, at most 40 along the long side and 30000 cells
    const hmax = Math.max(...shell.thickness);
    let cs = mold.block?.cells ? Math.max(...size) / mold.block.cells : Math.max(mold.block?.cellSize ?? 2.5 * hmax, Math.max(...size) / 40);
    div = size.map((sz) => Math.max(2, Math.round(sz / cs)));
    while (div[0] * div[1] * div[2] > 30000) { cs *= 1.15; div = size.map((sz) => Math.max(2, Math.round(sz / cs))); }
  }
  const mesh = boxMesh(x0, size, div), cellSize = Math.cbrt(mesh.d[0] * mesh.d[1] * mesh.d[2]);
  const ins = (mold.inserts || []).map((s) => ({ min: s.min, max: s.max, m: moldMaterial(s.material) }));
  const kBase = (c) => { for (const s of ins) if ([0, 1, 2].every((a) => c[a] >= s.min[a] && c[a] <= s.max[a])) return kvec(s.m); return kvec(mm); };
  // the part is a low-conductivity sheet inside the block: elements it crosses get a normal conductivity in series with the steel and a
  // tangential one in parallel (volume fraction f = part volume in the tet / tet volume, tensor T = area-weighted n n^T of the sheet)
  const partFrac = new Float64Array(mesh.tets.length / 4), partT = new Float64Array(6 * (mesh.tets.length / 4));
  const kPart = prop(kP, 0.5 * (P.meltT + (P.moldT ?? 320)), 0.2);
  for (let t = 0; t < m; t++) {
    const A = g.area[t], nv = [g.nrm[3 * t], g.nrm[3 * t + 1], g.nrm[3 * t + 2]], tr = [shell.tris[3 * t], shell.tris[3 * t + 1], shell.tris[3 * t + 2]];
    const V3 = tr.map((q) => [shell.nodes[3 * q], shell.nodes[3 * q + 1], shell.nodes[3 * q + 2]]);
    const NS = 3;                                                     // 9 sub-triangle centroids
    for (let i = 0; i < NS; i++) for (let j = 0; j < NS - i; j++) for (const up of (j < NS - i - 1 ? [0, 1] : [0])) {
      const u = (i + (up ? 2 / 3 : 1 / 3)) / NS, v = (j + (up ? 2 / 3 : 1 / 3)) / NS, w = 1 - u - v;
      const pt = [0, 1, 2].map((k) => u * V3[1][k] + v * V3[2][k] + w * V3[0][k]);
      const L = locate(mesh, pt), wgt = A / (NS * NS);
      partFrac[L.tet] += wgt * shell.thickness[t];
      const T6 = [nv[0] * nv[0], nv[0] * nv[1], nv[0] * nv[2], nv[1] * nv[1], nv[1] * nv[2], nv[2] * nv[2]];
      for (let q = 0; q < 6; q++) partT[6 * L.tet + q] += wgt * T6[q];
    }
  }
  const kOf = (e, P4) => {
    const c = [0, 1, 2].map((a) => (P4[0][a] + P4[1][a] + P4[2][a] + P4[3][a]) / 4), kb = kBase(c);
    const Ve = tetGrad(P4).V, vp = partFrac[e];
    if (!(vp > 0)) return kb;
    const f = Math.min(0.95, vp / Ve);
    let tw = 0; for (let q = 0; q < 6; q++) tw += 0; void tw;
    const W = partT[6 * e] + partT[6 * e + 3] + partT[6 * e + 5], T = [0, 1, 2, 3, 4, 5].map((q) => partT[6 * e + q] / W);
    const Kv = [(1 - f) * kb[0] + f * kPart, 0, 0, (1 - f) * kb[1] + f * kPart, 0, (1 - f) * kb[2] + f * kPart];
    const knm = T[0] * kb[0] + T[3] * kb[1] + T[5] * kb[2];
    const kn = 1 / (f / (1e-3 * kPart) + (1 - f) / knm);          // the sheet blocks the normal path: the heat crosses the part through B (the 1-D part model)
    const tK = T[0] * Kv[0] + T[3] * Kv[3] + T[5] * Kv[5];
    const d = kn - tK;
    return [Kv[0] + d * T[0], d * T[1], d * T[2], Kv[3] + d * T[3], d * T[4], Kv[5] + d * T[5]];
  };

  // sample points of the cavity and core faces and the sink points of the channels
  // The heat enters the block at two points a gap beyond each face (the gap is about a cell, so the two points sit in different elements and the
  // mold temperature on the two sides can differ); the steel between wall and point is a series resistance r = gap / k, folded into (a, B) below.
  const gap = mold.block?.sampleGap ?? 0.75 * cellSize, rW = gap / (kvec(mm).reduce((a, b) => a * b, 1) ** (1 / 3));
  const pts = [];
  let outside = 0;
  for (let t = 0; t < m; t++) {
    const h2 = shell.thickness[t] / 2 + gap, c = [g.cent[3 * t], g.cent[3 * t + 1], g.cent[3 * t + 2]], nv = [g.nrm[3 * t], g.nrm[3 * t + 1], g.nrm[3 * t + 2]];
    const a = locate(mesh, [c[0] + nv[0] * h2, c[1] + nv[1] * h2, c[2] + nv[2] * h2]), b = locate(mesh, [c[0] - nv[0] * h2, c[1] - nv[1] * h2, c[2] - nv[2] * h2]);
    if (a.outside || b.outside) outside++;
    pts.push([a, b]);
  }
  if (outside) warnings.push({ code: 'part_outside_block', severity: 'warn', text: `${outside} part triangles lie outside the mold block; their heat enters at the block's edge. Enlarge the block.` });
  const circuits = job.cooling || [];
  const sinks = [];                                                   // one per path sample: { loc, dl, circuit index, branch index, s along the flow }
  const branchList = [];
  circuits.forEach((c, ci) => {
    const brs = (c.branches && c.branches.length) ? c.branches : [{ path: c.path, d: c.d, kind: c.kind }];
    brs.forEach((b, bi) => {
      const bk = { ci, bi, path: b.path, d: b.d || c.d, kind: b.kind || c.kind || 'channel', samples: [] };
      const sp = samplePath(b.path, Math.min(cellSize / 2, Math.max(b.d || c.d, 1e-3) * 3));
      for (let i = 0; i < sp.length; i++) {
        const dl = i === 0 ? 0 : Math.hypot(sp[i][0] - sp[i - 1][0], sp[i][1] - sp[i - 1][1], sp[i][2] - sp[i - 1][2]);
        bk.samples.push({ p: sp[i], dl });
      }
      // trapezoid weights
      bk.samples.forEach((s, i) => { s.len = 0.5 * ((i > 0 ? s.dl : 0) + (i + 1 < bk.samples.length ? bk.samples[i + 1].dl : 0)); s.loc = locate(mesh, s.p); });
      branchList.push(bk);
    });
  });
  const hasCool = branchList.length > 0;
  if (!hasCool) warnings.push({ code: 'no_cooling', severity: 'warn', text: 'No cooling channels: the mold is held at the mold temperature by an idealized controller on its outer faces.' });

  // the heat of the part is needed to size the coolant rise: start with the guess of a uniform load, then iterate
  let tIn = P.coolTime !== undefined ? fill + pack + P.coolTime : null;
  const Tw = new Float64Array(2 * m).fill(P.moldT ?? 320);
  const coolIn = branchList.map((bk) => { const c = circuits[bk.ci]; return { Tin: (c.coolant && c.coolant.T) ?? 293.15 }; });
  const coolT = branchList.map((bk, i) => new Float64Array(bk.samples.length).fill(coolIn[i].Tin));
  const hPerBranch = branchList.map(() => 1000);
  const phy = job.solver?.physics || {}, num = job.solver?.numerics || {};
  const copt = phy.coolantModel === 'constantH' ? { constH: phy.coolantH } : { method: phy.coolantModel === 'gnielinski' ? 'gnielinski' : phy.coolantModel === 'dittus' ? 'dittus-boelter' : undefined };
  const coolSteps = Math.max(10, Math.round(num.coolSteps || 70)), relax = num.relaxation || 0.7;
  const hydr = circuits.map((c) => analyzeCircuit(c, 0, copt));
  const refreshH = () => {
    circuits.forEach((c, ci) => {
      const res = hydr[ci];
      branchList.forEach((bk, i) => { if (bk.ci === ci) hPerBranch[i] = res.branches[bk.bi].h; });
    });
  };
  refreshH();
  const condSpec = {}, Ts = new Float64Array(2 * m);
  let sol = null, iter = 0, dTw = 1, ab = null, tEj = new Float64Array(m), tEjMean = new Float64Array(m), profile = null, qPart = new Float64Array(2 * m);
  const maxIter = Math.max(1, Math.min(job.solver?.thermalIterations ?? 14, num.maxIterations || 14));
  for (; iter < maxIter; iter++) {
    // in-mold time
    if (P.coolTime === undefined) {
      let tmax = 0;
      for (let t = 0; t < m; t++) {
        const r = coolingTime({ ...slabIn(t, [Tw[2 * t], Tw[2 * t + 1]], 0), ejectT, tMax: 3600, dt0: 1e-3 });
        tEj[t] = r.t; tEjMean[t] = r.result.tEjectMean; if (Number.isFinite(r.t)) tmax = Math.max(tmax, r.t);
      }
      const newT = Math.max(tmax, fill + pack + 0.5);
      tIn = tIn === null ? newT : tIn + relax * (newT - tIn);
    }
    const tCycle = tIn + reset.total;
    const tOpen = reset.open + reset.eject + reset.close * 0.5;
    // (a, B) per triangle by three solves
    const da = 10, aT = new Float64Array(2 * m), BT = new Float64Array(4 * m), partQ = new Float64Array(2 * m), dHs = new Float64Array(m);
    for (let t = 0; t < m; t++) {
      const w0 = [Tw[2 * t], Tw[2 * t + 1]], base = slab1d(slabIn(t, w0, tIn, coolSteps, { energy: true }));
      const sT = slab1d(slabIn(t, [w0[0] + da, w0[1]], tIn, coolSteps)), sB = slab1d(slabIn(t, [w0[0], w0[1] + da], tIn, coolSteps));
      const B = [[(base.Q[0] - sT.Q[0]) / da, (base.Q[0] - sB.Q[0]) / da], [(base.Q[1] - sT.Q[1]) / da, (base.Q[1] - sB.Q[1]) / da]];
      for (let s = 0; s < 2; s++) { aT[2 * t + s] = base.Q[s] + B[s][0] * w0[0] + B[s][1] * w0[1]; for (let u = 0; u < 2; u++) BT[4 * t + 2 * s + u] = B[s][u]; partQ[2 * t + s] = base.Q[s]; }
      dHs[t] = base.dH;
      if (iter === 0 || P.coolTime !== undefined) { tEj[t] = tEj[t] || Infinity; }
    }
    for (let t = 0; t < m; t++) {                                     // series resistance of the steel between wall and sample point: q = (I + r B / tc)^-1 (a - B T) / tc
      const B00 = BT[4 * t], B11 = BT[4 * t + 3], B01 = 0.5 * (BT[4 * t + 1] + BT[4 * t + 2]), r = rW / tCycle;
      const p = 1 + r * B00, q = r * B01, w = 1 + r * B11, det = p * w - q * q, a0 = aT[2 * t], a1 = aT[2 * t + 1];
      const M00 = w / det, M01 = -q / det, M11 = p / det;
      aT[2 * t] = M00 * a0 + M01 * a1; aT[2 * t + 1] = M01 * a0 + M11 * a1;
      const nb00 = M00 * B00 + M01 * B01, nb01 = M00 * B01 + M01 * B11, nb10 = M01 * B00 + M11 * B01, nb11 = M01 * B01 + M11 * B11;
      BT[4 * t] = nb00; BT[4 * t + 1] = 0.5 * (nb01 + nb10); BT[4 * t + 2] = 0.5 * (nb01 + nb10); BT[4 * t + 3] = nb11;
    }
    // assemble the pair couplings: flux_s = ( a_s - sum_u B_su Tw_u ) / tCycle - hAir * (tOpen / tCycle) * (Tw_s - amb)
    const airK = hAirTop * tOpen / tCycle;
    const coupled = [];
    for (let t = 0; t < m; t++) {
      const A = g.area[t], pr = pts[t];
      const pairs = [], load = [];
      for (let s = 0; s < 2; s++) {
        load.push(A * (aT[2 * t + s] / tCycle + airK * amb));
        for (let u = 0; u < 2; u++) pairs.push([s, u, A * (BT[4 * t + 2 * s + u] / tCycle + (s === u ? airK : 0))]);
      }
      coupled.push({ pts: pr, pairs, load });
    }
    // the channels
    const robin = [];
    const keff = (kvec(mm).reduce((a, b) => a * b, 1)) ** (1 / 3);
    branchList.forEach((bk, i) => {
      const rw = bk.d / 2, reff = Math.max(0.2 * cellSize, rw), h = hPerBranch[i];
      const Rp = 1 / (h * Math.PI * bk.d) + Math.log(reff / rw) / (2 * Math.PI * keff);
      bk.samples.forEach((s, si) => { if (s.len > 0) robin.push({ nodes: s.loc.nodes, w: s.loc.w, coef: s.len / Rp, Tinf: coolT[i][si], branch: i, sample: si }); });
    });
    const outT = hasCool ? amb : (P.moldT ?? 320), outH = hasCool ? (mold.hOut ?? 15) : 500;
    sol = solveConduction(Object.assign(condSpec, { mesh, kOf, hOut: () => outH, Tout: () => outT, robin, coupled, tol: num.tolerance }));
    // wall temperatures
    let mx = 0;
    const ab0 = { aT, BT };
    for (let t = 0; t < m; t++) for (let s = 0; s < 2; s++) {
      const L = pts[t][s]; let v = 0; for (let k = 0; k < 4; k++) v += L.w[k] * sol.T[L.nodes[k]];
      Ts[2 * t + s] = v;
    }
    for (let t = 0; t < m; t++) for (let s = 0; s < 2; s++) {          // wall temperature = point temperature + steel resistance x flux into the mold
      const q = (ab0.aT[2 * t + s] - ab0.BT[4 * t + 2 * s] * Ts[2 * t] - ab0.BT[4 * t + 2 * s + 1] * Ts[2 * t + 1]) / tCycle, wv = Ts[2 * t + s] + rW * q;
      mx = Math.max(mx, Math.abs(wv - Tw[2 * t + s])); Tw[2 * t + s] = wv;
    }
    dTw = mx;
    // coolant: heat per branch and temperature along each path
    const heatBranch = branchList.map(() => 0);
    robin.forEach((r) => { let T = 0; for (let k = 0; k < r.nodes.length; k++) T += r.w[k] * sol.T[r.nodes[k]]; const q = r.coef * (T - r.Tinf); heatBranch[r.branch] += q; r.q = q; });
    circuits.forEach((c, ci) => {
      const idx = branchList.map((b, i) => (b.ci === ci ? i : -1)).filter((i) => i >= 0);
      const res = analyzeCircuit(c, idx.map((i) => heatBranch[i]), copt);
      hydr[ci] = res;
      idx.forEach((i) => {
        const bk = branchList[i], br = res.branches[bk.bi], mdot = br.rho * br.flow;
        let cum = 0; const Tin0 = br.Tin;
        const q = new Float64Array(bk.samples.length);
        robin.forEach((r) => { if (r.branch === i) q[r.sample] = r.q; });
        for (let s = 0; s < bk.samples.length; s++) { cum += q[s]; coolT[i][s] = Tin0 + (cum - 0.5 * q[s]) / (mdot * br.cp); }
        hPerBranch[i] = br.h;
      });
    });
    ab = { tCycle, tIn, partQ, dHs, heatBranch, robin, airK, aT, BT };
    onProgress && onProgress((iter + 1) / maxIter);
    const dt = P.coolTime === undefined ? Math.abs(tIn - (ab.prevTin ?? tIn)) / tIn : 0;
    ab.prevTin = tIn;
    if (iter >= 2 && mx < 0.02 && dt < 2e-3) { iter++; break; }
  }
  // ---- results
  const tCycle = ab.tCycle;
  let Qpart = 0, Qenthalpy = 0;
  for (let t = 0; t < m; t++) { Qpart += g.area[t] * (ab.partQ[2 * t] + ab.partQ[2 * t + 1]); Qenthalpy += g.area[t] * ab.dHs[t]; }
  let Qcool = 0; for (const h of ab.heatBranch) Qcool += h;
  let Qout = 0, Qair = 0;
  for (const f of sol.faceArea) { let T = 0; for (const n of f.nodes) T += sol.T[n] / 3; Qout += f.h * f.A * (T - f.T); }
  for (let t = 0; t < m; t++) for (let s = 0; s < 2; s++) { const L = pts[t][s]; let v = 0; for (let k = 0; k < 4; k++) v += L.w[k] * sol.T[L.nodes[k]]; Qair += g.area[t] * ab.airK * (v - amb); }
  let QpartFE = 0;                                                       // [W] heat entering the mold from the part faces, from the final mold temperatures
  for (let t = 0; t < m; t++) for (let s = 0; s < 2; s++) {
    let f = ab.aT[2 * t + s];
    for (let uu = 0; uu < 2; uu++) { const L = pts[t][uu]; let v = 0; for (let k = 0; k < 4; k++) v += L.w[k] * sol.T[L.nodes[k]]; f -= ab.BT[4 * t + 2 * s + uu] * v; }
    QpartFE += g.area[t] * f / tCycle;
  }
  const QpartW = QpartFE;
  const out = Qcool + Qout + Qair;
  const balance = QpartW > 0 ? (QpartW - out) / QpartW : 0;
  // per-triangle outputs
  const wTop = new Float64Array(m), wBot = new Float64Array(m), tEject = new Float64Array(m), profile16 = new Float64Array(16 * m), dWall = new Float64Array(m);
  let tmaxEj = 0;
  for (let t = 0; t < m; t++) {
    wTop[t] = Tw[2 * t]; wBot[t] = Tw[2 * t + 1]; dWall[t] = wTop[t] - wBot[t];
    const r = coolingTime({ ...slabIn(t, [wTop[t], wBot[t]], 0), ejectT, tMax: 3600, dt0: 1e-3 });
    tEject[t] = r.t;
    if (Number.isFinite(r.t)) tmaxEj = Math.max(tmaxEj, r.t);
    const e = slab1d(slabIn(t, [wTop[t], wBot[t]], Math.min(tIn, 3600), coolSteps));       // profile at the end of the in-mold time (ejection)
    profile16.set(e.T, 16 * t);
  }
  const unreached = tEject.filter((x) => !Number.isFinite(x)).length;
  if (unreached) warnings.push({ code: 'not_ejection_cool', severity: 'warn', text: `${unreached} triangles never reach the ejection temperature within an hour; the mold is too warm there.` });
  const coolTime = Math.max(tIn - fill - pack, 0);
  const fixedCool = P.coolTime !== undefined;
  if (fixedCool && Number.isFinite(tmaxEj) && fill + pack + coolTime < tmaxEj * 0.98) warnings.push({ code: 'cool_too_short', severity: 'warn', text: `The set cooling time ends before the thickest region reaches the ejection temperature (needs about ${(tmaxEj - fill - pack).toFixed(1)} s).` });
  // coolant summary + checks
  const check = circuits.length ? checkChannels(circuits, shell) : { items: [], warnings: [], coverage: 0, perTri: new Float64Array(m) };
  warnings.push(...hydr.flatMap((r) => r.warnings), ...check.warnings);
  // efficiency score
  const mean = (X) => X.reduce((s, v) => s + v, 0) / (X.length || 1);
  const allW = Array.from(Tw), mu = mean(allW), sd = Math.sqrt(mean(allW.map((v) => (v - mu) ** 2)));
  const dd = mean(Array.from(dWall).map(Math.abs));
  const fin = Array.from(tEject).filter(Number.isFinite), tMean = mean(fin), tMax = fin.length ? Math.max(...fin) : 1;
  const allBr = hydr.flatMap((r) => r.branches), turb = allBr.length ? allBr.filter((b) => b.Re >= 4000).length / allBr.length : 1;
  const rise = hydr.length ? Math.max(...hydr.map((r) => Math.max(r.rise, ...r.branches.map((b) => b.rise)))) : 0;
  const u = { uniform: clamp01(1 - sd / 10), symmetry: clamp01(1 - dd / 10), time: tMax > 0 ? clamp01(tMean / tMax) : 0, turbulent: turb, rise: clamp01(1 - rise / 6) };
  const score = 100 * (0.25 * u.uniform + 0.20 * u.symmetry + 0.25 * u.time + 0.15 * u.turbulent + 0.15 * u.rise);
  const summary = {
    coolTime, inMoldTime: tIn, cycleTime: tCycle, fillTime: fill, packTime: pack,
    moldTempMean: mu, moldTempStd: sd, wallTopBottomMean: dd, ejectTimeMax: tmaxEj, ejectTimeMean: tMean,
    heatPartW: QpartW, heatCoolantW: Qcool, heatOuterW: Qout, heatAirW: Qair, heatPartEnthalpyW: Qenthalpy / tCycle, energyBalance: balance,
    partEnergyCheck: Qpart > 0 ? (Qpart - Qenthalpy) / Qpart : 0,
    coolantRiseMax: rise, coverage: check.coverage, efficiency: score, efficiencyTerms: u, iterations: iter, wallResidual: dTw, solverOk: sol.ok,
    units: { time: 's', temperature: 'K', heat: 'W', pressure: 'Pa' },
  };
  return { cool: { summary, wallTop: wTop, wallBot: wBot, wallDelta: dWall, tEject, ejectProfile: profile16, profileN: 16, ejectT,
    circuits: hydr, channelCheck: { items: check.items, coverage: check.coverage }, mold: { divisions: div, origin: x0, size, nodes: mesh.nNodes, T: sol.T, material: mm.name } }, warnings };
}
