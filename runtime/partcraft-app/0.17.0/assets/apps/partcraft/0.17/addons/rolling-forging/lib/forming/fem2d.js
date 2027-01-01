/* SPDX-License-Identifier: Apache-2.0 */
/**
 * fem2d.js — tier T2 of Rolling and Forging (spec 4.6): a small 2-D rigid-viscoplastic finite element model of one upset (axisymmetric)
 * or one cogging bite (plane strain) between flat rigid dies. Own code, own banded Cholesky solver, DOM-free, deterministic.
 *
 * Method [Kobayashi, Oh, Altan, Metal Forming and the Finite-Element Method, 1989; friction law Chen, Kobayashi 1978]; equations written
 * from memory and NOT checked against the printed pages. What is checked is in test/c.mjs, against closed forms only.
 *   minimize  ∫σ̄·ε̄̇ dV + (K/2)·∫ε̇v² dV − ∫τf·vs dS
 *   4-node quadrilaterals, deviatoric part 2x2 Gauss, volumetric penalty 1 point, secant iteration with μ = σ̄/(3·ε̄̇),
 *   ε̄̇ floor 1e-3·v/h, τf = −m·(σf/√3)·(2/π)·atan(vs/u0), midpoint Lagrangian update, lumped-capacity heat on the same mesh.
 * No remeshing: the run stops with 'fem_mesh_limit' when an element angle leaves 20°-160° or a Jacobian turns.
 * HOW FAR IT GOES: upset forces and the friction hill are good to a few percent; a deep indentation (h/b above 1) reads high on a coarse
 * mesh (at h/b = 3 about 19 % above the spec's straight line at 24x12, 12 % at 48x24), so plane-strain forces there are upper estimates.
 * A state whose iteration does not converge is NEVER reported: the run stops with 'fem_not_converged' at the last converged state.
 *
 * INPUT (SI, temperatures K)
 *   { kind:'axi'|'plane', w, h, gapEnd, speed, mat, T0, friction:{model,m,mu}, dies:{width,T}, depth, fem:{...} }
 *   axi:   w = billet diameter, h = billet height; the dies are wider than the billet.
 *   plane: w = length of bar modeled (along the bar), h = its height, dies.width = bite (default w), depth = bar width (m, default 1).
 *   gapEnd = die gap at the end; speed = closing speed of the two dies together.
 *   fem: { nr, nz, steps, penalty (times the reference viscosity, default 1e5), u0 (fraction of die speed, default 0.01), tol (1e-5),
 *          maxIter (500), thermal (default true when the material has rho, cp, k), beta (0.9), hc (10000 W/m2K), h (15), Tinf (293.15) }
 * The mesh is the symmetric quarter (r or x from the center, z from the mid height to the die).
 */
import { flowStress, rhoAt, cpAt, kAt } from './materials.js';
import { surfaceFlux } from './thermal.js';
import { upsetPressure, bitePressure } from './forging.js';

const G = 1 / Math.sqrt(3), GP = [[-G, -G], [G, -G], [G, G], [-G, G]];
const XI = [-1, 1, 1, -1], ET = [-1, -1, 1, 1];
const PI = Math.PI, DEG = 180 / Math.PI;

/** Symmetric banded Cholesky in place; A[i*(bw+1) + (i-j)] = K(i,j), j <= i. Returns false when a pivot is not positive. */
function bandSolve(A, b, n, bw) {
  const s = bw + 1;
  for (let j = 0; j < n; j++) {
    let d = A[j * s];
    for (let k = Math.max(0, j - bw); k < j; k++) d -= A[j * s + j - k] ** 2;
    if (!(d > 0)) return false;
    const l = Math.sqrt(d); A[j * s] = l;
    for (let i = j + 1; i <= Math.min(n - 1, j + bw); i++) {
      let v = A[i * s + i - j];
      for (let k = Math.max(0, i - bw); k < j; k++) v -= A[i * s + i - k] * A[j * s + j - k];
      A[i * s + i - j] = v / l;
    }
  }
  for (let i = 0; i < n; i++) { let v = b[i]; for (let k = Math.max(0, i - bw); k < i; k++) v -= A[i * s + i - k] * b[k]; b[i] = v / A[i * s]; }
  for (let i = n - 1; i >= 0; i--) { let v = b[i]; for (let k = i + 1; k <= Math.min(n - 1, i + bw); k++) v -= A[k * s + k - i] * b[k]; b[i] = v / A[i * s]; }
  return true;
}

/** Shape functions, derivatives and det J at (xi, eta) for the element corner coordinates X, Y. */
function shape(X, Y, xi, eta) {
  const N = [0, 0, 0, 0], dx = [0, 0, 0, 0], dy = [0, 0, 0, 0], a = [0, 0, 0, 0], b = [0, 0, 0, 0];
  let j11 = 0, j12 = 0, j21 = 0, j22 = 0;
  for (let k = 0; k < 4; k++) {
    N[k] = (1 + XI[k] * xi) * (1 + ET[k] * eta) / 4;
    a[k] = XI[k] * (1 + ET[k] * eta) / 4; b[k] = ET[k] * (1 + XI[k] * xi) / 4;
    j11 += a[k] * X[k]; j12 += a[k] * Y[k]; j21 += b[k] * X[k]; j22 += b[k] * Y[k];
  }
  const det = j11 * j22 - j12 * j21;
  for (let k = 0; k < 4; k++) { dx[k] = (j22 * a[k] - j12 * b[k]) / det; dy[k] = (j11 * b[k] - j21 * a[k]) / det; }
  return { N, dx, dy, det };
}

function buildMesh(inp, fem) {
  const axi = inp.kind === 'axi', W = inp.w / 2, H = inp.h / 2;
  const nr = Math.max(2, Math.round(fem.nr ?? (axi ? 12 : 24))), nz = Math.max(2, Math.round(fem.nz ?? (axi ? 8 : 12)));
  const bite = axi ? Infinity : Math.min(inp.dies?.width ?? inp.w, inp.w), half = bite / 2;
  const xs = [];
  if (!axi && half < W * (1 - 1e-9)) {                       // a column of nodes exactly at the die edge
    const n1 = Math.min(nr - 1, Math.max(2, Math.round(nr * Math.max(0.4, half / W)))), n2 = nr - n1;
    for (let i = 0; i <= n1; i++) xs.push(half * i / n1);
    for (let i = 1; i <= n2; i++) xs.push(half + (W - half) * i / n2);
  } else for (let i = 0; i <= nr; i++) xs.push(W * i / nr);
  // number the nodes along the shorter count first: a narrow band
  const alongZ = nz <= nr;
  const id = (i, j) => (alongZ ? i * (nz + 1) + j : j * (nr + 1) + i);
  const nn = (nr + 1) * (nz + 1), x = new Float64Array(nn), y = new Float64Array(nn);
  for (let i = 0; i <= nr; i++) for (let j = 0; j <= nz; j++) { x[id(i, j)] = xs[i]; y[id(i, j)] = H * j / nz; }
  const quads = [];
  for (let i = 0; i < nr; i++) for (let j = 0; j < nz; j++) quads.push([id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)]);
  const path = [];                                            // boundary from the top center to the mid plane: die side then free side
  for (let i = 0; i <= nr; i++) path.push(id(i, nz));
  for (let j = nz - 1; j >= 0; j--) path.push(id(nr, j));
  const contact = new Uint8Array(nn);
  for (let i = 0; i <= nr; i++) if (xs[i] <= half * (1 + 1e-9)) contact[id(i, nz)] = 1;
  const xsym = [], zsym = [];
  for (let j = 0; j <= nz; j++) xsym.push(id(0, j));
  for (let i = 0; i <= nr; i++) zsym.push(id(i, 0));
  const bw = 2 * (Math.min(nr, nz) + 2) + 1;
  return { axi, nn, nr, nz, x, y, quads, path, contact, xsym, zsym, half, W, H, bw, edgeTol: nr ? (W / nr) * 0.5 : 0 };
}

function meshOk(m, x, y) {
  for (const q of m.quads) for (let k = 0; k < 4; k++) {
    const o = q[k], p = q[(k + 1) % 4], r = q[(k + 3) % 4];
    const ax = x[p] - x[o], ay = y[p] - y[o], bx = x[r] - x[o], by = y[r] - y[o], cr = ax * by - ay * bx;
    const ang = Math.atan2(cr, ax * bx + ay * by) * DEG;
    if (!(ang >= 20 && ang <= 160)) return false;
  }
  return true;
}
const corners = (q, x, y) => [q.map((n) => x[n]), q.map((n) => y[n])];
function volume(m, x, y) {                                     // quarter model: axi = full ring volume of the half height; plane per unit depth
  let V = 0;
  for (const q of m.quads) { const [X, Y] = corners(q, x, y); for (const [a, b] of GP) { const s = shape(X, Y, a, b); let r = 0; for (let k = 0; k < 4; k++) r += s.N[k] * X[k]; V += s.det * (m.axi ? 2 * PI * r : 1); } }
  return V;
}

/** One converged velocity field on the geometry (x, y); u is the warm start and is replaced. */
function solve(ctx, x, y, u, epsE, TE) {
  const { m, mat, fr, vDie, rateFloor, K, u0, tol, maxIter } = ctx, ndof = 2 * m.nn, s = m.bw + 1, nel = m.quads.length;
  const geo = m.quads.map((q) => {
    const [X, Y] = corners(q, x, y);
    const at = (xi, eta, wt) => {
      const sh = shape(X, Y, xi, eta); let r = 0; for (let k = 0; k < 4; k++) r += sh.N[k] * X[k];
      const B = [new Float64Array(8), new Float64Array(8), new Float64Array(8), new Float64Array(8)];
      for (let k = 0; k < 4; k++) {
        B[0][2 * k] = sh.dx[k]; B[1][2 * k + 1] = sh.dy[k]; if (m.axi) B[2][2 * k] = sh.N[k] / r;
        B[3][2 * k] = sh.dy[k]; B[3][2 * k + 1] = sh.dx[k];
      }
      return { B, w: wt * sh.det * (m.axi ? 2 * PI * r : 1) };
    };
    const g = GP.map(([a, b]) => at(a, b, 1)), c = at(0, 0, 4);
    for (const p of g) {                                        // deviatoric projection of the three normal rows
      for (let i = 0; i < 8; i++) { const tr = (p.B[0][i] + p.B[1][i] + p.B[2][i]) / 3; p.B[0][i] -= tr; p.B[1][i] -= tr; p.B[2][i] -= tr; }
    }
    const bv = new Float64Array(8); for (let i = 0; i < 8; i++) bv[i] = c.B[0][i] + c.B[1][i] + c.B[2][i];
    return { g, bv, V: c.w };
  });
  const rateAt = (p, q, uu) => {
    let e = 0;
    for (let k = 0; k < 4; k++) { let v = 0; for (let i = 0; i < 8; i++) v += p.B[k][i] * uu[2 * q[i >> 1] + (i & 1)]; e += k < 3 ? v * v : v * v / 2; }
    return Math.sqrt(2 / 3 * e);
  };
  const ke = new Float64Array(nel * 64), released = new Uint8Array(m.nn);
  let iter = 0, change = Infinity, fric = [], fint = new Float64Array(ndof), resolves = 0, fixed = null;
  for (;;) {
    for (; iter < maxIter; ) {
      iter++;
      const A = new Float64Array(ndof * s), rhs = new Float64Array(ndof);
      fixed = new Float64Array(ndof).fill(NaN);
      for (const n of m.xsym) fixed[2 * n] = 0;
      for (const n of m.zsym) fixed[2 * n + 1] = 0;
      for (let n = 0; n < m.nn; n++) if (m.contact[n] && !released[n]) fixed[2 * n + 1] = -vDie;
      const add = (i, j, v) => {                                // full symmetric entry (i, j); stores the lower half, moves prescribed columns
        if (!Number.isNaN(fixed[i])) return;
        if (!Number.isNaN(fixed[j])) rhs[i] -= v * fixed[j];
        else if (j <= i) A[i * s + i - j] += v;
      };
      for (let e = 0; e < nel; e++) {
        const q = m.quads[e], gm = geo[e], k = ke.subarray(e * 64, e * 64 + 64); k.fill(0);
        for (const p of gm.g) {
          const rate = Math.max(rateAt(p, q, u), rateFloor);
          const mu = flowStress(mat, epsE[e], rate, TE[e]) / (3 * rate);
          for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
            k[8 * i + j] += p.w * mu * (2 * (p.B[0][i] * p.B[0][j] + p.B[1][i] * p.B[1][j] + p.B[2][i] * p.B[2][j]) + p.B[3][i] * p.B[3][j]);
          }
        }
        for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) k[8 * i + j] += K * gm.V * gm.bv[i] * gm.bv[j];
        for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) add(2 * q[i >> 1] + (i & 1), 2 * q[j >> 1] + (j & 1), k[8 * i + j]);
      }
      // die friction on the boundary segments whose two ends touch the die
      fric = [];
      if (fr > 0) for (let p = 0; p + 1 < m.path.length; p++) {
        const a = m.path[p], b = m.path[p + 1];
        if (!m.contact[a] || !m.contact[b] || released[a] || released[b]) continue;
        const len = Math.hypot(x[b] - x[a], y[b] - y[a]), e = ctx.segEl[p];
        for (const t of [(1 - G) / 2, (1 + G) / 2]) {
          const Na = 1 - t, Nb = t, r = Na * x[a] + Nb * x[b], wt = len / 2 * (m.axi ? 2 * PI * r : 1);
          const vs = Na * u[2 * a] + Nb * u[2 * b];
          const sf = flowStress(mat, epsE[e], Math.max(geo[e].g.reduce((z, g) => z + rateAt(g, m.quads[e], u), 0) / 4, rateFloor), TE[e]);
          const amp = fr * sf / Math.sqrt(3) * 2 / PI;
          const beta = Math.abs(vs) > 1e-9 * u0 ? amp * Math.atan(Math.abs(vs) / u0) / Math.abs(vs) : amp / u0;
          fric.push({ a, b, Na, Nb, wt, beta, e });
          const c = [[a, Na], [b, Nb]];
          for (const [n1, N1] of c) for (const [n2, N2] of c) add(2 * n1, 2 * n2, wt * beta * N1 * N2);
        }
      }
      for (let i = 0; i < ndof; i++) if (!Number.isNaN(fixed[i])) { A[i * s] = 1; rhs[i] = fixed[i]; }
      if (!bandSolve(A, rhs, ndof, m.bw)) return { converged: false, iter, change, reason: 'singular' };
      let dn = 0, nrm = 0;
      for (let i = 0; i < ndof; i++) { dn += (rhs[i] - u[i]) ** 2; nrm += rhs[i] ** 2; u[i] = rhs[i]; }
      change = Math.sqrt(dn / (nrm || 1));
      if (!Number.isFinite(change)) return { converged: false, iter, change, reason: 'not finite' };
      if (change < tol && iter > 1) break;
    }
    if (!(change < tol)) return { converged: false, iter, change, reason: 'iteration limit' };
    // nodal forces of the stresses (the die reactions)
    fint = new Float64Array(ndof);
    for (let e = 0; e < nel; e++) {
      const q = m.quads[e];
      for (let i = 0; i < 8; i++) { let v = 0; for (let j = 0; j < 8; j++) v += ke[e * 64 + 8 * i + j] * u[2 * q[j >> 1] + (j & 1)]; fint[2 * q[i >> 1] + (i & 1)] += v; }
    }
    // a contact node the die would have to pull is released and the state solved again
    let total = 0; for (let n = 0; n < m.nn; n++) if (m.contact[n] && !released[n]) total -= fint[2 * n + 1];
    let pulled = 0;
    for (let n = 0; n < m.nn; n++) if (m.contact[n] && !released[n] && fint[2 * n + 1] > 0.002 * Math.abs(total)) { released[n] = 1; pulled++; }
    if (!pulled || resolves++ >= 3) break;
    change = Infinity;
  }
  // results of the converged state
  let force = 0; for (let n = 0; n < m.nn; n++) if (m.contact[n] && !released[n]) force -= fint[2 * n + 1];
  let internal = 0, penalty = 0;
  const rate = new Float64Array(nel), pres = new Float64Array(nel), heat = new Float64Array(nel);
  for (let e = 0; e < nel; e++) {
    const q = m.quads[e], gm = geo[e]; let V = 0;
    for (const p of gm.g) {
      const r = rateAt(p, q, u), rf = Math.max(r, rateFloor), sg = flowStress(mat, epsE[e], rf, TE[e]);
      const pw = sg * r * r / rf * p.w;
      internal += pw; heat[e] += pw; rate[e] += r * p.w; V += p.w;
    }
    rate[e] /= V;
    let ev = 0; for (let i = 0; i < 8; i++) ev += gm.bv[i] * u[2 * q[i >> 1] + (i & 1)];
    pres[e] = -K * ev; penalty += K * ev * ev * gm.V;
  }
  let friction = 0; for (const f of fric) friction += f.wt * f.beta * (f.Na * u[2 * f.a] + f.Nb * u[2 * f.b]) ** 2;
  const contactP = { r: [], p: [] };
  for (let p = 0; p <= m.nr; p++) {
    const n = m.path[p]; if (!m.contact[n] || released[n]) continue;
    const l = p > 0 ? Math.abs(x[n] - x[m.path[p - 1]]) / 2 : 0, rr = p < m.nr && m.contact[m.path[p + 1]] ? Math.abs(x[m.path[p + 1]] - x[n]) / 2 : 0;
    const area = m.axi ? PI * ((x[n] + rr) ** 2 - (x[n] - l) ** 2) : l + rr;
    if (area > 0) { contactP.r.push(x[n]); contactP.p.push(-fint[2 * n + 1] / area); }
  }
  return { converged: true, iter, change, force, internal: internal + penalty, friction, die: force * vDie, rate, pres, heat, contactP };
}

/** Explicit lumped-capacity heat step on the same mesh: plastic work, conduction, die chill on contact, air on the free surface. */
function heatStep(ctx, x, y, T, heatW, dt) {
  const { m, mat, th } = ctx, nel = m.quads.length;
  const cond = new Float64Array(nel * 16), vol = new Float64Array(m.nn), q0 = new Float64Array(m.nn);
  let Tm = 0; for (const t of T) Tm += t / m.nn;
  const rho = rhoAt(mat, Tm), cp = cpAt(mat, Tm), k = kAt(mat, Tm), diag = new Float64Array(m.nn);
  for (let e = 0; e < nel; e++) {
    const q = m.quads[e], [X, Y] = corners(q, x, y); let Ve = 0; const share = [0, 0, 0, 0];
    for (const [a, b] of GP) {
      const s = shape(X, Y, a, b); let r = 0; for (let i = 0; i < 4; i++) r += s.N[i] * X[i];
      const w = s.det * (m.axi ? 2 * PI * r : 1); Ve += w;
      for (let i = 0; i < 4; i++) { share[i] += s.N[i] * w; for (let j = 0; j < 4; j++) cond[e * 16 + 4 * i + j] += k * (s.dx[i] * s.dx[j] + s.dy[i] * s.dy[j]) * w; }
    }
    for (let i = 0; i < 4; i++) { vol[q[i]] += share[i]; q0[q[i]] += th.beta * heatW[e] * share[i] / Ve; diag[q[i]] += cond[e * 16 + 5 * i]; }
  }
  const segs = [];                                             // boundary area tributary to each node
  for (let p = 0; p + 1 < m.path.length; p++) {
    const a = m.path[p], b = m.path[p + 1], die = m.contact[a] && m.contact[b], len = Math.hypot(x[b] - x[a], y[b] - y[a]);
    for (const [n, o] of [[a, b], [b, a]]) {
      const r = (3 * x[n] + x[o]) / 4, area = len / 2 * (m.axi ? 2 * PI * r : 1);
      segs.push({ n, area, die }); diag[n] += area * (die ? th.hc : th.h + 4 * (mat.eps ?? 0.8) * 5.67e-8 * T[n] ** 3);
    }
  }
  let lim = dt; for (let n = 0; n < m.nn; n++) if (diag[n] > 0) lim = Math.min(lim, 0.8 * rho * cp * vol[n] / diag[n]);
  const ns = Math.max(1, Math.min(2000, Math.ceil(dt / lim))), h = dt / ns;
  for (let it = 0; it < ns; it++) {
    const Q = Float64Array.from(q0);
    for (let e = 0; e < nel; e++) { const q = m.quads[e]; for (let i = 0; i < 4; i++) { let v = 0; for (let j = 0; j < 4; j++) v += cond[e * 16 + 4 * i + j] * T[q[j]]; Q[q[i]] -= v; } }
    for (const s of segs) Q[s.n] -= s.area * surfaceFlux(T[s.n], s.die ? { Ttool: th.Ttool, hc: th.hc } : { Tinf: th.Tinf, h: th.h, eps: mat.eps ?? 0.8 });
    for (let n = 0; n < m.nn; n++) T[n] += h * Q[n] / (rho * cp * vol[n]);
  }
}

export function run(input, onProgress, isCancelled) {
  const inp = input, fem = inp.fem || {}, mat = inp.mat;
  const base = { step: null, tier: 't2', kind: inp.kind, mesh: null, fields: null, curve: { stroke: [], force: [] }, t1Force: null, t2Force: null,
    converged: false, reduction: 0, iterations: 0, message: '', warnings: [] };
  const bad = !(inp.w > 0) || !(inp.h > 0) || !(inp.gapEnd > 0) || !(inp.gapEnd < inp.h) || !(inp.speed > 0) || !mat || !(inp.T0 > 0) || (inp.kind !== 'axi' && inp.kind !== 'plane');
  if (bad) return { ...base, stopped: 'bad_input', message: 'The finite element run needs a workpiece, a die gap smaller than the height, a die speed, a material and a temperature.' };
  const m = buildMesh(inp, fem);
  let fr = inp.friction ? (inp.friction.model === 'coulomb' ? Math.min(1, Math.sqrt(3) * (inp.friction.mu ?? 0)) : (inp.friction.m ?? 0)) : 0;
  const vDie = inp.speed / 2, rate0 = inp.speed / inp.h, steps = Math.max(1, Math.round(fem.steps ?? 40));
  const Tref = inp.T0, s0 = flowStress(mat, 0.1, rate0, Tref), mu0 = s0 / (3 * rate0);
  const segEl = [];                                             // element under each boundary segment
  for (let p = 0; p + 1 < m.path.length; p++) segEl.push(m.quads.findIndex((q) => q.includes(m.path[p]) && q.includes(m.path[p + 1])));
  const ctx = { m, mat, fr, vDie, segEl, rateFloor: 1e-3 * rate0, K: (fem.penalty ?? 1e5) * mu0, u0: (fem.u0 ?? 0.01) * inp.speed,
    tol: fem.tol ?? 1e-5, maxIter: fem.maxIter ?? 500,
    th: { beta: fem.beta ?? 0.9, hc: fem.hc ?? 10000, h: fem.h ?? 15, Tinf: fem.Tinf ?? 293.15, Ttool: inp.dies?.T ?? inp.T0 } };
  const thermal = fem.thermal ?? !!(mat.rho && mat.cp && mat.k);
  const nel = m.quads.length;
  let x = Float64Array.from(m.x), y = Float64Array.from(m.y), u = new Float64Array(2 * m.nn);
  const eps = new Float64Array(nel).fill(0.02), strain = new Float64Array(nel), T = new Float64Array(m.nn).fill(inp.T0);
  const elT = (TT) => Float64Array.from(m.quads, (q) => (TT[q[0]] + TT[q[1]] + TT[q[2]] + TT[q[3]]) / 4);
  for (let n = 0; n < m.nn; n++) { u[2 * n] = vDie * m.x[n] / (m.H * (m.axi ? 2 : 1)); u[2 * n + 1] = -vDie * m.y[n] / m.H; }
  const V0 = volume(m, x, y), H0 = m.H, H1 = inp.gapEnd / 2;
  const forceScale = m.axi ? 1 : 2 * (inp.depth ?? 1), volScale = m.axi ? 2 : 4 * (inp.depth ?? 1);
  const out = { ...base, curve: { stroke: [], force: [] }, warnings: [] };
  let H = H0, last = null, stopped = null, powerErr = 0, iterations = 0;
  const logStep = Math.log(H0 / H1) / steps;                    // equal strain steps
  for (let k = 0; k <= steps; k++) {
    if (isCancelled && isCancelled()) { stopped = 'cancelled'; out.message = 'Canceled.'; break; }
    const a = solve(ctx, x, y, u, eps, elT(T)); iterations += a.iter;
    if (!a.converged) {
      stopped = 'fem_not_converged';
      out.message = `The finite element iteration did not converge (${a.reason}, ${a.iter} iterations, last change ${Number(a.change).toExponential(1)}). No result is given beyond the last converged state.`;
      break;
    }
    powerErr = Math.max(powerErr, Math.abs(a.die - a.internal - a.friction) / a.die);
    last = { a, x: Float64Array.from(x), y: Float64Array.from(y), strain: Float64Array.from(strain), T: Float64Array.from(T), H };
    out.curve.stroke.push(2 * (H0 - H)); out.curve.force.push(a.force * forceScale);
    if (onProgress) onProgress(k / steps);
    if (k === steps) break;
    const Hn = k === steps - 1 ? H1 : H0 * Math.exp(-logStep * (k + 1)), dt = (H - Hn) / vDie;
    // midpoint update
    const xm = Float64Array.from(x), ym = Float64Array.from(y);
    for (let n = 0; n < m.nn; n++) { xm[n] += u[2 * n] * dt / 2; ym[n] += u[2 * n + 1] * dt / 2; }
    const um = Float64Array.from(u), b = solve(ctx, xm, ym, um, eps, elT(T)); iterations += b.iter;
    if (!b.converged) {
      stopped = 'fem_not_converged';
      out.message = `The finite element iteration did not converge (${b.reason}, ${b.iter} iterations). No result is given beyond the last converged state.`;
      break;
    }
    const xn = Float64Array.from(x), yn = Float64Array.from(y);
    for (let n = 0; n < m.nn; n++) { xn[n] += um[2 * n] * dt; yn[n] += um[2 * n + 1] * dt; }
    const freed = [], joined = [];
    for (const n of m.path) {                                   // contact: leaving past the die edge, or reaching the die
      const under = xn[n] <= m.half + m.edgeTol;
      if (m.contact[n] && !under) { m.contact[n] = 0; freed.push(n); }
      else if (under && (m.contact[n] || yn[n] >= Hn * (1 - 1e-9))) { if (!m.contact[n]) { m.contact[n] = 1; joined.push(n); } yn[n] = Hn; }
    }
    if (!meshOk(m, xn, yn)) {
      for (const n of freed) m.contact[n] = 1; for (const n of joined) m.contact[n] = 0;
      stopped = 'fem_mesh_limit';
      out.message = `The mesh became too distorted to go on (there is no remeshing). Results stop at ${(100 * (1 - H / H0)).toFixed(1)} % reduction of height.`;
      break;
    }
    for (let e = 0; e < nel; e++) { strain[e] += b.rate[e] * dt; eps[e] = Math.max(strain[e], 0.02); }
    if (thermal) heatStep(ctx, xm, ym, T, b.heat, dt);
    x = xn; y = yn; H = Hn; u = um;
  }
  out.iterations = iterations;
  if (stopped) out.stopped = stopped;
  if (stopped === 'fem_not_converged' || stopped === 'fem_mesh_limit') out.warnings.push({ code: stopped, severity: stopped === 'fem_not_converged' ? 'error' : 'warn', text: out.message, vars: { percent: last ? +(100 * (1 - last.H / H0)).toFixed(1) : 0 } });
  out.converged = stopped !== 'fem_not_converged' && !!last;
  if (!last) return out;
  const reach = 2 * last.H;
  out.reduction = 1 - last.H / H0;
  out.gap = reach;
  out.complete = !stopped;
  out.t2Force = out.curve.force[out.curve.force.length - 1];
  out.mesh = { nodes: Array.from(last.x, (v, i) => [v, last.y[i]]), quads: m.quads.map((q) => q.slice()), symmetry: m.axi ? 'axis and mid height' : 'bite center and mid height' };
  out.fields = { strain: Array.from(last.strain), rate: Array.from(last.a.rate), temp: Array.from(elT(last.T)), pressure: Array.from(last.a.pres) };
  out.contact = last.a.contactP;
  out.volume0 = V0 * volScale;
  out.volume = volume(m, last.x, last.y) * volScale;
  out.volumeDrift = out.volume / out.volume0 - 1;
  out.power = { die: last.a.die * volScale, internal: last.a.internal * volScale, friction: last.a.friction * volScale, maxError: powerErr };
  if (m.axi) {                                                  // barrel shape: radius at mid height and at the die
    const side = m.path.slice(m.nr);
    out.midRadius = last.x[side[side.length - 1]];
    out.contactRadius = Math.max(...out.contact.r);
  }
  out.t1Force = t1Force(inp, last, s0, reach);
  const differ = out.t2Force / out.t1Force - 1;
  if (Math.abs(differ) > 0.15) out.warnings.push({ code: 't1_t2_differ', severity: 'warn', text: 'The slab formula and the finite element model differ by more than 15 %.', vars: { percent: Math.round(100 * differ) } });
  return out;
}

/** Slab-method force at the same gap, for the comparison in the panel (same formulas as forging.js). */
function t1Force(inp, last, s0, gap) {
  const H0 = inp.h, phi = Math.log(H0 / gap), rate = inp.speed / gap;
  const sf = flowStress(inp.mat, Math.max(phi, 0.02), rate, inp.T0);
  const f = inp.friction || { model: 'shear', m: 0 };
  if (inp.kind === 'axi') {
    const d = inp.w * Math.sqrt(H0 / gap);
    return upsetPressure(sf, d, gap, f) * PI * d * d / 4;
  }
  const b = Math.min(inp.dies?.width ?? inp.w, inp.w);
  return bitePressure(sf, b, gap, f) * b * (inp.depth ?? 1);
}
