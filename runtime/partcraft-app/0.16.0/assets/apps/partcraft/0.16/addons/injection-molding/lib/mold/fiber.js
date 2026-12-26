/* SPDX-License-Identifier: Apache-2.0 */
/**
 * fiber.js - fiber orientation (Folgar-Tucker) and fiber-filled anisotropic stiffness / CTE (lane E3). DOM-free, own code, float64, SI units.
 *
 * Methods (published, written from the papers):
 *   Jeffery (1922) rotation of one ellipsoid; Folgar and Tucker (1984) add isotropic rotary diffusion Ci:
 *     DA/Dt = W.A - A.W + lambda (D.A + A.D - 2 A4:D) + 2 Ci gammaDot (I - 3A),  lambda = (r^2-1)/(r^2+1)
 *     (L_ij = dv_i/dx_j, D = sym L, W = skew L, gammaDot = sqrt(2 D:D)).
 *   Closure for A4: hybrid closure (Advani and Tucker 1990): A4 = (1-f) A4_linear + f A4_quadratic, f = 1 - 27 det(A).
 *     Orthotropic option (seqParams.fiber.closure 'orthotropic'): the Bingham-distribution closure of closure.js. The IBOF / Cintra-Tucker fitted closures are NOT built (their coefficient tables are not reproduced here).
 *   Stiffness: Halpin-Tsai (1969) unidirectional ply, then orientation averaging of the transversely isotropic stiffness by the
 *     Advani-Tucker (1987) invariant form with B1..B5.  CTE: Rosen-Hashin ply values, orientation-averaged as a2 I + (a1-a2) A.
 *   Mori-Tanaka: micromech.js (Eshelby tensor of a prolate spheroid, Benveniste form), chosen with seqParams.fiber.micromechanics.
 *
 * Tensors are flat arrays: A = [a11,a12,a13,a21,...] (9 entries, row-major). Stiffness is 6x6 in Voigt order (11,22,33,23,13,12).
 *
 * Exports: orientation: isotropic, aligned, closureHybrid, a4, ftRhs, stepFT, advance, steadyShear, jeffery, eigen3
 *          stiffness: halpinTsai, plyStiffness, orientedStiffness, engineeringConstants, plyCTE, orientedCTE, weightToVolume
 *          run(job, onProgress)
 */

import { a4Orthotropic } from './closure.js';
import { moriTanakaPly } from './micromech.js';

const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const dl = (i, j) => (i === j ? 1 : 0);

export const isotropic = () => [1 / 3, 0, 0, 0, 1 / 3, 0, 0, 0, 1 / 3];
export const aligned = (p) => { const n = Math.hypot(p[0], p[1], p[2]) || 1, q = [p[0] / n, p[1] / n, p[2] / n]; const A = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) A[i * 3 + j] = q[i] * q[j]; return A; };

const mm = (A, B) => { const C = new Array(9).fill(0); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = 0; for (let k = 0; k < 3; k++) s += A[i * 3 + k] * B[k * 3 + j]; C[i * 3 + j] = s; } return C; };
const tr = (A) => A[0] + A[4] + A[8];
const dd = (A, B) => { let s = 0; for (let i = 0; i < 9; i++) s += A[i] * B[i]; return s; };
export const det3 = (A) => A[0] * (A[4] * A[8] - A[5] * A[7]) - A[1] * (A[3] * A[8] - A[5] * A[6]) + A[2] * (A[3] * A[7] - A[4] * A[6]);

/** Fourth-order orientation tensor component under the hybrid closure. */
export function a4(A, i, j, k, l) {
  const f = Math.min(1, Math.max(0, 1 - 27 * det3(A)));
  const lin = -(dl(i, j) * dl(k, l) + dl(i, k) * dl(j, l) + dl(i, l) * dl(j, k)) / 35
    + (dl(i, j) * A[k * 3 + l] + dl(i, k) * A[j * 3 + l] + dl(i, l) * A[j * 3 + k] + dl(k, l) * A[i * 3 + j] + dl(j, l) * A[i * 3 + k] + dl(j, k) * A[i * 3 + l]) / 7;
  const quad = A[i * 3 + j] * A[k * 3 + l];
  return (1 - f) * lin + f * quad;
}

/** Contraction A4:D (3x3) under the hybrid closure, in closed form (no 81-term loop). */
export function closureHybrid(A, D) {
  const f = Math.min(1, Math.max(0, 1 - 27 * det3(A))), AD = mm(A, D), DA = mm(D, A), AdD = dd(A, D), trD = tr(D), out = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const lin = -(dl(i, j) * trD + 2 * D[i * 3 + j]) / 35 + (dl(i, j) * AdD + 2 * DA[i * 3 + j] + A[i * 3 + j] * trD + 2 * AD[i * 3 + j]) / 7;
    const quad = A[i * 3 + j] * AdD;
    out[i * 3 + j] = (1 - f) * lin + f * quad;
  }
  return out;
}

/** A4:D with the orthotropic (Bingham) closure of closure.js. */
function contractOrtho(A, D) {
  const Q = a4Orthotropic(A), out = new Array(9).fill(0);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let sum = 0; for (let k = 0; k < 3; k++) for (let l = 0; l < 3; l++) sum += Q[((i * 3 + j) * 3 + k) * 3 + l] * D[k * 3 + l]; out[i * 3 + j] = sum; }
  return out;
}

/** Right side of the Folgar-Tucker equation. L = velocity gradient (9), r = aspect ratio, Ci = interaction coefficient. */
export function ftRhs(A, L, r, Ci, closure = 'hybrid') {
  const D = new Array(9), W = new Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { D[i * 3 + j] = 0.5 * (L[i * 3 + j] + L[j * 3 + i]); W[i * 3 + j] = 0.5 * (L[i * 3 + j] - L[j * 3 + i]); }
  const lam = (r * r - 1) / (r * r + 1), gd = Math.sqrt(2 * dd(D, D));
  const WA = mm(W, A), AW = mm(A, W), DA = mm(D, A), AD = mm(A, D), A4D = closure === 'orthotropic' ? contractOrtho(A, D) : closureHybrid(A, D), out = new Array(9);
  for (let k = 0; k < 9; k++) {
    out[k] = WA[k] - AW[k] + lam * (DA[k] + AD[k] - 2 * A4D[k]) + 2 * Ci * gd * (I3[k] - 3 * A[k]);
  }
  return out;
}

/** One RK4 step; keeps A symmetric with trace 1. */
export function stepFT(A, L, r, Ci, dt, closure = 'hybrid') {
  const ax = (X, Y, s) => X.map((v, i) => v + s * Y[i]);
  const k1 = ftRhs(A, L, r, Ci, closure), k2 = ftRhs(ax(A, k1, dt / 2), L, r, Ci, closure), k3 = ftRhs(ax(A, k2, dt / 2), L, r, Ci, closure), k4 = ftRhs(ax(A, k3, dt), L, r, Ci, closure);
  const B = A.map((v, i) => v + dt / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const s = 0.5 * (B[i * 3 + j] + B[j * 3 + i]); B[i * 3 + j] = B[j * 3 + i] = s; }
  const t = tr(B); return B.map((v) => v / t);
}

/** Advance A under constant L for time T in n steps. */
export function advance(A0, L, r, Ci, T, n = 400, closure = 'hybrid') { let A = A0.slice(); const dt = T / n; for (let s = 0; s < n; s++) A = stepFT(A, L, r, Ci, dt, closure); return A; }

/** Steady orientation in simple shear v1 = gammaDot x2 (x1 flow, x2 gradient, x3 vorticity), starting from isotropic. */
export function steadyShear(r, Ci, gammaDot = 1, strain = 400, closure = 'hybrid') {
  const L = [0, gammaDot, 0, 0, 0, 0, 0, 0, 0];
  let A = isotropic(), prev = A;
  const dt = 0.05 / (gammaDot * (1 + 6 * Ci)); let t = 0;
  for (let it = 0; it < 200000 && t * gammaDot < strain * 10; it++) {
    A = stepFT(A, L, r, Ci, dt, closure); t += dt;
    if (it % 200 === 199) { let d = 0; for (let k = 0; k < 9; k++) d = Math.max(d, Math.abs(A[k] - prev[k])); if (d < 1e-10) break; prev = A; }
  }
  return A;
}

/** Jeffery closed form for one fiber in simple shear: angle from x1 after time t, starting at phi0 (radians). tan(r tan phi)... see source. */
export function jeffery(phi0, r, gammaDot, t) {
  const u0 = Math.tan(phi0);
  // d(arctan(r u))/dt = -r gammaDot/(r^2+1), u = tan(phi)
  const ang = Math.atan(r * u0) - r * gammaDot * t / (r * r + 1);
  const u = Math.tan(ang) / r;
  const c2 = 1 / (1 + u * u), s2 = 1 - c2;
  return { a11: c2, a22: s2, a12: Math.sign(Math.cos(ang) * Math.sin(ang) || 1) * Math.sqrt(c2 * s2) };
}

/** Eigenvalues of a symmetric 3x3 (Jacobi). */
export function eigen3(A) {
  const a = [A.slice(0, 3), A.slice(3, 6), A.slice(6, 9)];
  for (let sweep = 0; sweep < 50; sweep++) {
    let off = Math.abs(a[0][1]) + Math.abs(a[0][2]) + Math.abs(a[1][2]);
    if (off < 1e-15) break;
    for (let p = 0; p < 2; p++) for (let q = p + 1; q < 3; q++) {
      if (Math.abs(a[p][q]) < 1e-300) continue;
      const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < 3; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < 3; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
    }
  }
  return [a[0][0], a[1][1], a[2][2]].sort((x, y) => y - x);
}

/* ---------------- stiffness ---------------- */

/** Weight fraction -> volume fraction. */
export function weightToVolume(wf, rhoF, rhoM) { return (wf / rhoF) / (wf / rhoF + (1 - wf) / rhoM); }

/** Halpin-Tsai modulus: (1 + zeta eta Vf)/(1 - eta Vf) Em, eta = (Ef/Em - 1)/(Ef/Em + zeta). */
export function halpinTsai(Em, Ef, Vf, zeta) { const eta = (Ef / Em - 1) / (Ef / Em + zeta); return Em * (1 + zeta * eta * Vf) / (1 - eta * Vf); }

/**
 * Transversely isotropic ply (axis 1 = fiber) from matrix {E, nu} and fiber {E, nu, aspect, Vf}.
 * E1: Halpin-Tsai zeta = 2 r; E2: zeta = 2; G12: zeta = 1 (shear moduli from Gm, Gf); nu12 = rule of mixtures; nu23 from E2 and G23 with
 * G23 = E2 / (2 (1 + nu_m)) (a stated simplification).
 */
export function plyStiffness(m, f) {
  const Vf = f.Vf, Gm = m.E / (2 * (1 + m.nu)), Gf = f.E / (2 * (1 + f.nu));
  const E1 = halpinTsai(m.E, f.E, Vf, 2 * f.aspect), E2 = halpinTsai(m.E, f.E, Vf, 2), G12 = halpinTsai(Gm, Gf, Vf, 1);
  const nu12 = f.nu * Vf + m.nu * (1 - Vf), G23 = E2 / (2 * (1 + m.nu)), nu23 = E2 / (2 * G23) - 1, nu21 = nu12 * E2 / E1;
  // transversely isotropic stiffness (Voigt 11,22,33,23,13,12)
  const D = (1 + nu23) * (1 - nu23 - 2 * nu12 * nu21);
  const C11 = E1 * (1 - nu23 * nu23) / D, C22 = E2 * (1 - nu12 * nu21) / D;
  const C12b = E1 * nu21 * (1 + nu23) / D, C23 = E2 * (nu23 + nu12 * nu21) / D, C66 = G12;
  return { E1, E2, G12, G23, nu12, nu23, nu21, C11, C22, C12: C12b, C23, C66, Vf };
}

/** Orientation-averaged 6x6 stiffness (Pa) for second-order tensor A (9) using the hybrid closure for A4 (Advani-Tucker 1987). */
export function orientedStiffness(ply, A, closure = 'hybrid') {
  const { C11, C22, C12, C23, C66 } = ply, Q4 = closure === 'orthotropic' ? a4Orthotropic(A) : null, a4x = (i, j, k, l) => (Q4 ? Q4[((i * 3 + j) * 3 + k) * 3 + l] : a4(A, i, j, k, l));
  const B1 = C11 + C22 - 2 * C12 - 4 * C66, B2 = C12 - C23, B3 = C66 + (C23 - C22) / 2, B4 = C23, B5 = (C22 - C23) / 2;
  const C = (i, j, k, l) => B1 * a4x(i, j, k, l)
    + B2 * (A[i * 3 + j] * dl(k, l) + A[k * 3 + l] * dl(i, j))
    + B3 * (A[i * 3 + k] * dl(j, l) + A[i * 3 + l] * dl(j, k) + A[j * 3 + l] * dl(i, k) + A[j * 3 + k] * dl(i, l))
    + B4 * dl(i, j) * dl(k, l) + B5 * (dl(i, k) * dl(j, l) + dl(i, l) * dl(j, k));
  const idx = [[0, 0], [1, 1], [2, 2], [1, 2], [0, 2], [0, 1]], M = [];
  for (let a = 0; a < 6; a++) { M.push([]); for (let b = 0; b < 6; b++) M[a].push(C(idx[a][0], idx[a][1], idx[b][0], idx[b][1])); }
  return M;
}

function invert(M) {
  const n = M.length, a = M.map((r, i) => r.concat(Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    [a[c], a[p]] = [a[p], a[c]]; const d = a[c][c];
    for (let k = 0; k < 2 * n; k++) a[c][k] /= d;
    for (let r = 0; r < n; r++) if (r !== c) { const f = a[r][c]; if (f) for (let k = 0; k < 2 * n; k++) a[r][k] -= f * a[c][k]; }
  }
  return a.map((r) => r.slice(n));
}

/** Engineering constants from a 6x6 stiffness: E1,E2,E3,G23,G13,G12, nu12 (compliance inverse). */
export function engineeringConstants(C) {
  const S = invert(C);
  return { E1: 1 / S[0][0], E2: 1 / S[1][1], E3: 1 / S[2][2], G23: 1 / S[3][3], G13: 1 / S[4][4], G12: 1 / S[5][5], nu12: -S[1][0] / S[0][0] };
}

/** Ply CTE (Rosen-Hashin / Schapery): a1 = (Ef af Vf + Em am Vm)/(Ef Vf + Em Vm), a2 = (1+nuf) af Vf + (1+num) am Vm - nu12 a1. */
export function plyCTE(m, f, ply) {
  const Vm = 1 - f.Vf, a1 = (f.E * f.alpha * f.Vf + m.E * m.alpha * Vm) / (f.E * f.Vf + m.E * Vm);
  const a2 = (1 + f.nu) * f.alpha * f.Vf + (1 + m.nu) * m.alpha * Vm - ply.nu12 * a1;
  return { a1, a2 };
}
/** Orientation-averaged CTE tensor (9): a2 I + (a1 - a2) A. */
export function orientedCTE(cte, A) { return A.map((v, i) => (cte.a2 * I3[i] + (cte.a1 - cte.a2) * v)); }

/* ---------------- shell-driven run ---------------- */

/** Flow-direction frame of a triangle from nodal arrival times (gradient of time = flow direction). Returns {e1,e3} or null. */
function triFrame(nodes, tris, e, tn) {
  const a = tris[3 * e], b = tris[3 * e + 1], c = tris[3 * e + 2];
  const P = [a, b, c].map((v) => [nodes[3 * v], nodes[3 * v + 1], nodes[3 * v + 2]]);
  const u = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]], v = [P[2][0] - P[0][0], P[2][1] - P[0][1], P[2][2] - P[0][2]];
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const nl = Math.hypot(n[0], n[1], n[2]) || 1; n = n.map((x) => x / nl);
  const e1 = [u[0], u[1], u[2]], l1 = Math.hypot(...e1) || 1; for (let k = 0; k < 3; k++) e1[k] /= l1;
  const e2 = [n[1] * e1[2] - n[2] * e1[1], n[2] * e1[0] - n[0] * e1[2], n[0] * e1[1] - n[1] * e1[0]];
  let flow = e1, gradient = false;
  if (tn && tn[a] > 0 && tn[b] > 0 && tn[c] > 0) {
    const dt1 = tn[b] - tn[a], dt2 = tn[c] - tn[a];
    const x2 = [u[0] * e1[0] + u[1] * e1[1] + u[2] * e1[2], 0], y3 = [v[0] * e1[0] + v[1] * e1[1] + v[2] * e1[2], v[0] * e2[0] + v[1] * e2[1] + v[2] * e2[2]];
    // gradient in (e1,e2) plane: g1 x2[0] = dt1 ; g1 y3[0] + g2 y3[1] = dt2
    const g1 = dt1 / (x2[0] || 1), g2 = (dt2 - g1 * y3[0]) / (y3[1] || 1), gl = Math.hypot(g1, g2);
    if (gl > 1e-12) { flow = [0, 1, 2].map((k) => (g1 * e1[k] + g2 * e2[k]) / gl); gradient = true; }
  }
  const e3 = n, e2n = [e3[1] * flow[2] - e3[2] * flow[1], e3[2] * flow[0] - e3[0] * flow[2], e3[0] * flow[1] - e3[1] * flow[0]];
  return { e1: flow, e2: e2n, e3, gradient };
}

/**
 * Through-thickness orientation for one shell triangle: layers z/h from the center (0) to the wall (1); power-law shear profile
 * gammaDot(zeta) = gammaWall * zeta^(1/n) for time tRes; initial state isotropic (the fountain-flow skin layer is NOT modeled).
 * Returns { A: 9-entry thickness average in the local frame (1 = flow, 2 = cross-flow, 3 = thickness), layers: [{zeta, A}] }.
 */
export function throughThickness(gammaWall, tRes, p) {
  const closure = p.closure || 'hybrid';
  const nl = p.layers || 9, n = p.powerLawN || 0.4, r = p.aspect, Ci = p.Ci;
  const layers = []; const avg = new Array(9).fill(0);
  for (let k = 0; k < nl; k++) {
    const zeta = (k + 0.5) / nl, gd = gammaWall * Math.pow(zeta, 1 / n);
    const L = [0, 0, 0, 0, 0, 0, 0, 0, 0]; L[2] = gd;   // v1 = gd x3 : flow along 1, gradient along thickness 3
    const steps = Math.max(40, Math.min(600, Math.ceil(gd * tRes / 0.05)));
    const A = gd > 0 && tRes > 0 ? advance(isotropic(), L, r, Ci, tRes, steps, closure) : isotropic();
    layers.push({ zeta, A }); for (let q = 0; q < 9; q++) avg[q] += A[q] / nl;
  }
  return { A: avg, layers };
}

/** Neat-resin matrix properties by family when the material record holds the composite only: { E [Pa], nu, alpha [1/K] } (typical handbook values, labelled typical). */
export const MATRIX_BY_FAMILY = {
  PP: { E: 1.4e9, nu: 0.42, alpha: 1.0e-4 }, PA: { E: 2.8e9, nu: 0.39, alpha: 8.0e-5 }, PBT: { E: 2.5e9, nu: 0.40, alpha: 7.0e-5 }, PC: { E: 2.35e9, nu: 0.37, alpha: 6.8e-5 },
  PPS: { E: 3.5e9, nu: 0.36, alpha: 5.0e-5 }, ABS: { E: 2.2e9, nu: 0.38, alpha: 8.0e-5 }, POM: { E: 2.8e9, nu: 0.40, alpha: 1.1e-4 }, PET: { E: 2.8e9, nu: 0.40, alpha: 7.0e-5 },
};
const GLASS = { E: 72e9, nu: 0.22, alpha: 5e-6, rho: 2540 };

/**
 * The fiber description of a job, or null for an unfilled grade. Contract (schema.js FIBER): job.material.fiber = { massFraction | Vf, aspect, ci, Ef, nuf, alphaf, rhoF,
 * matrix: { E, nu, alpha } }; job.seqParams.fiber = { ci, aspectRatio, closure 'hybrid'|'orthotropic', micromechanics 'halpin-tsai'|'mori-tanaka' } overrides.
 */
export function fiberSpec(job) {
  const mat = job.material || {}, fb = mat.fiber;
  if (!fb) return null;
  const sp = (job.seqParams && job.seqParams.fiber) || {};
  const fam = MATRIX_BY_FAMILY[mat.family] || { E: 2.0e9, nu: 0.38, alpha: 9e-5 }, mx = Object.assign({}, fam, fb.matrix);
  const rhoF = fb.rhoF || GLASS.rho;
  let Vf = fb.Vf;
  if (Vf == null && fb.massFraction != null) {
    let rhoC = 1100; try { rhoC = densityOf(mat); } catch (e) { /* keep the typical value */ }
    const w = fb.massFraction, rhoM = (1 - w) / Math.max(1e-12, 1 / rhoC - w / rhoF);
    Vf = weightToVolume(w, rhoF, rhoM);
  }
  if (!(Vf >= 0)) Vf = 0.15;
  const aspect = sp.aspectRatio || fb.aspect || 20, Ci = sp.ci != null ? sp.ci : fb.Ci != null ? fb.Ci : fb.ci != null ? fb.ci : 0.01;
  const closure = sp.closure === 'orthotropic' ? 'orthotropic' : 'hybrid', micro = sp.micromechanics === 'mori-tanaka' ? 'mori-tanaka' : 'halpin-tsai';
  return { fb, mx, fib: { E: fb.Ef || GLASS.E, nu: fb.nuf || GLASS.nu, aspect, Vf, alpha: fb.alphaf || GLASS.alpha }, Ci, closure, micro, layers: fb.layers || 7, powerLawN: fb.powerLawN || 0.4 };
}
function densityOf(mat) {   // composite density at 23 C from the material's own pvT (when it has one)
  if (!mat.pvT) throw new Error('no pvT');
  const m = mat.pvT, T = 296.15, dT = T - m.b5, v0 = m.b1s + m.b2s * dT, vt = m.b7 ? m.b7 * Math.exp(m.b8 * dT) : 0;
  return 1 / (v0 + vt);
}
const rot9 = (R, A) => { const o = new Array(9).fill(0); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = 0; for (let k = 0; k < 3; k++) for (let l = 0; l < 3; l++) s += R[i][k] * A[k * 3 + l] * R[j][l]; o[i * 3 + j] = s; } return o; };

/**
 * run(job, onProgress, prev) -> { fiber: { a11, a22, a33 (local frame: 1 flow, 2 cross-flow, 3 thickness; per tri), Eflow, Ecross, Ez, alphaFlow, alphaCross, alphaZ,
 *   orientation { a11 a22 a33 a12 a23 a13 } (GLOBAL frame, per tri; what warp.js reads), flowDir (3 per tri), stiffness (36 per tri, global frame, order xx yy zz xy yz zx),
 *   ply, cte { alpha1, alpha2 }, summary } }, null for an unfilled grade.
 * Reads job.shell, job.result.fill { shear[] per tri or node, frontTime[] per node }, job.material.fiber (see fiberSpec), job.seqParams.fiber.
 * The flow direction of a triangle is the in-plane gradient of the fill front time (the front moves toward later times); with no front time it is the
 * direction from the nearest gate. Residence time per triangle: job.fiber.residence (s) else job.process.fillTime.
 */
export function run(job, onProgress) {
  const sh = job.shell, m = sh.thickness.length, pr = job.process || {};
  const spec = fiberSpec(job);
  if (!spec) return { fiber: null, warnings: [{ code: 'fiber_none', severity: 'info', text: 'This material has no fiber data (an unfilled grade): there is no fiber orientation or anisotropic stiffness to compute, and warpage uses the isotropic stiffness.' }] };
  const { mx, fib, Ci, closure, micro } = spec;
  const fill = (job.result && job.result.fill) || {}, tRes = (job.fiber && job.fiber.residence) || pr.fillTime || 1;
  const nN = sh.nodes.length / 3;
  let ft = fill.frontTime && fill.frontTime.length === nN ? fill.frontTime : null;
  if (ft) { let any = false; for (let i = 0; i < nN; i++) if (ft[i] > 0) { any = true; break; } if (!any) ft = null; }
  const ply = micro === 'mori-tanaka' ? moriTanakaPly(mx, fib) : plyStiffness(mx, fib), cte = plyCTE(mx, fib, ply);
  const out = { a11: new Float64Array(m), a22: new Float64Array(m), a33: new Float64Array(m), Eflow: new Float64Array(m), Ecross: new Float64Array(m), Ez: new Float64Array(m), alphaFlow: new Float64Array(m), alphaCross: new Float64Array(m), alphaZ: new Float64Array(m) };
  const ori = { a11: new Float64Array(m), a22: new Float64Array(m), a33: new Float64Array(m), a12: new Float64Array(m), a23: new Float64Array(m), a13: new Float64Array(m) };
  const flowDir = new Float64Array(3 * m), stiff = new Float64Array(36 * m), W = [0, 1, 2, 5, 3, 4], memo = new Map();
  const gates = (job.gates || []).map((g) => g.pos || (g.nodeIndex != null ? [sh.nodes[3 * g.nodeIndex], sh.nodes[3 * g.nodeIndex + 1], sh.nodes[3 * g.nodeIndex + 2]] : null)).filter(Boolean);
  let s11 = 0, viaFront = 0;
  for (let e = 0; e < m; e++) {
    let gw = 0;
    if (fill.shear) gw = fill.shear.length === m ? fill.shear[e] : (fill.shear[sh.tris[3 * e]] + fill.shear[sh.tris[3 * e + 1]] + fill.shear[sh.tris[3 * e + 2]]) / 3;
    else gw = 6 * (1 / Math.max(tRes, 1e-6)) / 1;
    const key = gw > 0 ? Math.round(Math.log(gw) * 40) : -1e9;
    let tt = memo.get(key);
    if (!tt) { tt = throughThickness(gw, tRes, { layers: spec.layers, powerLawN: spec.powerLawN, aspect: fib.aspect, Ci, closure }); memo.set(key, tt); }
    const A = tt.A, C = orientedStiffness(ply, A, closure), ec = engineeringConstants(C), al = orientedCTE(cte, A);
    out.a11[e] = A[0]; out.a22[e] = A[4]; out.a33[e] = A[8]; s11 += A[0];
    out.Eflow[e] = ec.E1; out.Ecross[e] = ec.E2; out.Ez[e] = ec.E3;
    out.alphaFlow[e] = al[0]; out.alphaCross[e] = al[4]; out.alphaZ[e] = al[8];
    // flow frame of the triangle -> the tensor in the global frame
    let fr = triFrame(sh.nodes, sh.tris, e, ft);
    if (ft && fr.gradient) viaFront++;
    else if (gates.length) {
      const c = [0, 1, 2].map((k) => (sh.nodes[3 * sh.tris[3 * e] + k] + sh.nodes[3 * sh.tris[3 * e + 1] + k] + sh.nodes[3 * sh.tris[3 * e + 2] + k]) / 3);
      let best = Infinity, d = null; for (const g of gates) { const v = [c[0] - g[0], c[1] - g[1], c[2] - g[2]], l = Math.hypot(v[0], v[1], v[2]); if (l < best) { best = l; d = v; } }
      const dn = d[0] * fr.e3[0] + d[1] * fr.e3[1] + d[2] * fr.e3[2], dp = [d[0] - dn * fr.e3[0], d[1] - dn * fr.e3[1], d[2] - dn * fr.e3[2]], l = Math.hypot(dp[0], dp[1], dp[2]);
      if (l > 1e-12) { const f1 = dp.map((x) => x / l); fr = { e1: f1, e2: [fr.e3[1] * f1[2] - fr.e3[2] * f1[1], fr.e3[2] * f1[0] - fr.e3[0] * f1[2], fr.e3[0] * f1[1] - fr.e3[1] * f1[0]], e3: fr.e3 }; }
    }
    const R = [[fr.e1[0], fr.e2[0], fr.e3[0]], [fr.e1[1], fr.e2[1], fr.e3[1]], [fr.e1[2], fr.e2[2], fr.e3[2]]];   // columns = local axes in global coordinates
    const Ag = rot9(R, A);
    ori.a11[e] = Ag[0]; ori.a22[e] = Ag[4]; ori.a33[e] = Ag[8]; ori.a12[e] = Ag[1]; ori.a23[e] = Ag[5]; ori.a13[e] = Ag[2];
    flowDir[3 * e] = fr.e1[0]; flowDir[3 * e + 1] = fr.e1[1]; flowDir[3 * e + 2] = fr.e1[2];
    const Cg = orientedStiffness(ply, Ag, closure);
    for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) stiff[36 * e + 6 * a + b] = Cg[W[a]][W[b]];
    if (onProgress && (e & 63) === 0) onProgress({ stage: 'fiber', frac: e / m });
  }
  if (onProgress) onProgress({ stage: 'fiber', frac: 1 });
  return {
    fiber: Object.assign(out, {
      orientation: ori, flowDir, stiffness: stiff, ply, cte, closure, micromechanics: micro,
      units: { Eflow: 'Pa', Ecross: 'Pa', Ez: 'Pa', alphaFlow: '1/K', alphaCross: '1/K', alphaZ: '1/K', a11: '1', a22: '1', a33: '1', stiffness: 'Pa' },
      summary: { a11Mean: m ? s11 / m : 0, plyE1: ply.E1, plyE2: ply.E2, alpha1: cte.a1, alpha2: cte.a2, Vf: fib.Vf, aspect: fib.aspect, Ci, closure, micromechanics: micro, flowFromFront: viaFront, flowFromGate: m - viaFront,
        stiffness: (micro === 'mori-tanaka' ? 'Mori-Tanaka' : 'Halpin-Tsai') + ' + Advani-Tucker averaging, ' + closure + ' closure' },
    }),
  };
}
