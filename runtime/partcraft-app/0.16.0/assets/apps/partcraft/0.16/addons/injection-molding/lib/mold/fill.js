/* SPDX-License-Identifier: Apache-2.0 */
/**
 * fill.js - filling, packing and holding of the Injection Molding Simulation add-on (lane E1; A1, A2, B3 and the fill-side defects of A5). DOM-free, own float64
 * code, SI units (m, kg, s, Pa, K), deterministic. Clean-room from the published methods named below; no code from any other solver.
 *
 * MODEL. Thin-wall (Hele-Shaw) flow on the Shell: per unit width the flux is q = S |grad p|, with the fluidity S = (2/G) sum_k z_k gdot_k dz found
 * layer by layer through the half thickness (shear stress tau = G z, G = |grad p|, then the generalized-Newtonian law tau = eta(T, gdot) gdot is inverted
 * per layer: Hieber and Shen 1980 for the non-isothermal 2.5-D formulation, Kennedy "Flow Analysis of Injection Molds" for the layer method).
 * Pressure: linear triangles, one sparse solve per step (PCG with incomplete Cholesky, lib/fem/linalg.js, copied into this add-on). Front: control volumes
 * (FEM/CV, Wang, Hieber and Wang 1986): a node fills at the rate of the flux into it; a step ends when the first node fills. The non-linear fluidity is
 * relaxed per element with omega = 1/(1 + dlnS/dlnG) (exact for a power law, so shear-thinning melts converge).
 * Temperature: nl layers through the half thickness at every node: upwind advection of each layer (flux shares from the layer flow), 1-D implicit
 * conduction to the wall through a contact conductance, viscous heating tau*gdot, and a fountain-flow approximation (the slow wall layers of a newly wetted
 * node take the temperature of the fast core layers that feed the front). Cells colder than the no-flow temperature are frozen (no shear): the frozen layer.
 * Flow control scales one unit-inlet-pressure solve (the problem is linear in p for a fixed S), or pressure control with a pressure limit.
 * Gates: node sources through a conductance (Hagen-Poiseuille on the gate land, closing as the gate freezes); valve gates with openTime/closeTime or
 * openOnFront (sequential gating).
 * Pack/hold: backward Euler, compressible: V beta dp/dt + K p + Gg (p - Pin) = -V (d rho/dt)|T / rho, with the two-domain Tait pvT of materials.js (the
 * density change at fixed pressure supplies the thermal shrinkage demand, so the hold flow follows from the pvT law). Gate freeze from a 1-D slab of
 * gate size. Volumetric shrinkage inputs from the state at pressure release.
 *
 * run(job, onProgress) -> { fill, pack?, defects, warnings }. job: Job of schema.js (+ optional extras documented below). Cancel: job.cancel.cancelled === true
 * or job.isCancelled() makes it throw an Error with code 'cancelled' (the study driver's convention). onProgress({fraction, text}).
 *
 * Extras read from job.process: flowRate [m3/s] | fillTime [s] | injPressure [Pa] (pressure control), maxPressure [Pa, 180e6], switchover [0..1, 1],
 *   packProfile [{t [s after switchover], p [Pa]}], coolTime, ejectT, clampDir [x,y,z] ([0,0,1]).
 * From job.solver (setup.js groups): numerics.thicknessLayers (8), numerics.fillSteps, physics.viscosityModel / viscousHeating / fountainFlow /
 *   compressibility / interfaceH, fill.shortShotTol / weldAngleMax / airTrapMinVolume / hesitationRatio / jettingRatio / shearRateLimit [1/s] / shearStressLimit [MPa],
 *   pack.gateFreezeFraction / pressureLimit [MPa]; solver.isothermal (bool, E1 extra), solver.contactWall (bool), solver.skipPack.
 */
// linalg.js is a byte-for-byte copy of lib/fem/linalg.js in the World BIM Platform repo (the canonical; tools/fem/sync.mjs keeps it in step). Never edit the copy.
import { Coo, pcg as pcgIc } from '../fem/linalg.js';
// IC(0) can break down on a mesh with very thin or sliver elements ("not positive definite"): the same solve then runs with the Jacobi preconditioner, slower but sure.
const pcg = (A, b, o = {}) => { try { return pcgIc(A, b, o); } catch (e) { if (!/positive definite/.test(String(e && e.message))) throw e; return pcgIc(A, b, { ...o, prec: 'jacobi', factor: null, maxIter: Math.max(o.maxIter || 0, 20 * A.n) }); } };
import { shearRateFromStress, viscosity, zeroShearViscosity, specificVolume, cpAt, kAt, effusivity, contactTemperature, getMoldMaterial, withPvtModel } from './materials.js';
import { networkDrop } from './runner.js';

const cancelErr = () => Object.assign(new Error('cancelled'), { code: 'cancelled' });
const rho = (m, T, P) => 1 / specificVolume(m, T, P);

/**
 * One implicit step of 1-D conduction through the half thickness H of one node column: layers k = 0 (at the wall) .. nl-1 (center), heat source q[k] [W/m3].
 * The wall at Tw is reached through the contact conductance hInt [W/m2K] in series with the half cell. Symmetry at the center. Exported for the tests.
 */
export function conductColumn(T, off, nl, H, dt, Tw, hInt, mat, q, qoff, sc) {
  const dz = H / nl, kk = sc.k, cap = sc.cap, a = sc.a, b = sc.b, c = sc.c, d = sc.d;
  for (let k = 0; k < nl; k++) { const Tk = T[off + k]; kk[k] = kAt(mat, Tk); cap[k] = cpAt(mat, Tk) * rho(mat, Tk, 0) * dz / dt; }
  const cw = 1 / (1 / hInt + 0.5 * dz / kk[0]);
  for (let k = 0; k < nl; k++) {
    const cl = k === 0 ? cw : 2 / (dz / kk[k - 1] + dz / kk[k]), cr = k < nl - 1 ? 2 / (dz / kk[k] + dz / kk[k + 1]) : 0;
    a[k] = k === 0 ? 0 : -cl; c[k] = -cr; b[k] = cap[k] + cl + cr;
    d[k] = cap[k] * T[off + k] + (q ? q[qoff + k] * dz : 0) + (k === 0 ? cw * Tw : 0);
  }
  for (let k = 1; k < nl; k++) { const w = a[k] / b[k - 1]; b[k] -= w * c[k - 1]; d[k] -= w * d[k - 1]; }
  T[off + nl - 1] = d[nl - 1] / b[nl - 1];
  for (let k = nl - 2; k >= 0; k--) T[off + k] = (d[k] - c[k] * T[off + k + 1]) / b[k];
}
const scratch = (nl) => ({ k: new Float64Array(nl), cap: new Float64Array(nl), a: new Float64Array(nl), b: new Float64Array(nl), c: new Float64Array(nl), d: new Float64Array(nl) });

export function run(job, onProgress) {
  const tick = typeof onProgress === 'function' ? onProgress : () => {};
  const cancelled = () => (job.cancel && job.cancel.cancelled) || (typeof job.isCancelled === 'function' && job.isCancelled());
  const check = () => { if (cancelled()) throw cancelErr(); };
  const sh = job.shell, X = sh.nodes, Tr = sh.tris, nN = X.length / 3, m = Tr.length / 3, proc = job.process;
  const SV = job.solver || {}, num = SV.numerics || {}, phy = SV.physics || {}, fl = SV.fill || {}, pk = SV.pack || {};
  const mat = withPvtModel(job.material, phy.pvtModel);
  const pcgTol = num.tolerance || 1e-10, pcgMax = num.maxIterations || 0;
  const nl = Math.max(3, Math.round(num.thicknessLayers || 8)), model = phy.viscosityModel || 'crossWLF';
  const heating = phy.viscousHeating !== false, fountain = phy.fountainFlow !== false, compress = phy.compressibility !== false, hInt = phy.interfaceH || 2500;
  const isothermal = SV.isothermal === true, meltT = proc.meltT, noFlow = mat.noFlowT;
  const warnings = [], defects = [];
  let Tw = proc.moldT;
  if (SV.contactWall && job.mold && job.mold.material) {
    try { const mm = getMoldMaterial(job.mold.material); Tw = contactTemperature(meltT, effusivity({ rho: rho(mat, meltT, 0), cp: cpAt(mat, meltT), k: kAt(mat, meltT) }), proc.moldT, effusivity(mm)); } catch (e) { /* unknown mold material: keep moldT */ }
  }

  // ---------------------------------------------------------------- geometry arrays
  const h = Float64Array.from(sh.thickness), A = new Float64Array(m), gn = new Float64Array(6 * m), gg = new Float64Array(9 * m), ax = new Float64Array(6 * m), nrm = new Float64Array(3 * m);
  const V = new Float64Array(nN), Aw = new Float64Array(nN);
  for (let e = 0; e < m; e++) {
    const i0 = Tr[3 * e], i1 = Tr[3 * e + 1], i2 = Tr[3 * e + 2];
    const p0 = [X[3 * i0], X[3 * i0 + 1], X[3 * i0 + 2]], p1 = [X[3 * i1], X[3 * i1 + 1], X[3 * i1 + 2]], p2 = [X[3 * i2], X[3 * i2 + 1], X[3 * i2 + 2]];
    const u = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], w = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
    const nx = u[1] * w[2] - u[2] * w[1], ny = u[2] * w[0] - u[0] * w[2], nz = u[0] * w[1] - u[1] * w[0], nn = Math.hypot(nx, ny, nz);
    A[e] = 0.5 * nn; nrm[3 * e] = nx / nn; nrm[3 * e + 1] = ny / nn; nrm[3 * e + 2] = nz / nn;
    const l1 = Math.hypot(u[0], u[1], u[2]), e1 = [u[0] / l1, u[1] / l1, u[2] / l1];
    const e2 = [nrm[3 * e + 1] * e1[2] - nrm[3 * e + 2] * e1[1], nrm[3 * e + 2] * e1[0] - nrm[3 * e] * e1[2], nrm[3 * e] * e1[1] - nrm[3 * e + 1] * e1[0]];
    ax.set([e1[0], e1[1], e1[2], e2[0], e2[1], e2[2]], 6 * e);
    const x = [0, l1, w[0] * e1[0] + w[1] * e1[1] + w[2] * e1[2]], y = [0, 0, w[0] * e2[0] + w[1] * e2[1] + w[2] * e2[2]];
    for (let a = 0; a < 3; a++) { const j = (a + 1) % 3, k = (a + 2) % 3; gn[6 * e + 2 * a] = (y[j] - y[k]) / (2 * A[e]); gn[6 * e + 2 * a + 1] = (x[k] - x[j]) / (2 * A[e]); }
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) gg[9 * e + 3 * a + b] = A[e] * (gn[6 * e + 2 * a] * gn[6 * e + 2 * b] + gn[6 * e + 2 * a + 1] * gn[6 * e + 2 * b + 1]);
    for (let a = 0; a < 3; a++) { const i = Tr[3 * e + a]; V[i] += A[e] * h[e] / 3; Aw[i] += A[e] / 3; }
  }
  const Hn = new Float64Array(nN); for (let i = 0; i < nN; i++) Hn[i] = V[i] / Aw[i];
  let Vtot = 0; for (let i = 0; i < nN; i++) Vtot += V[i];
  const cd = proc.clampDir || [0, 0, 1], cdl = Math.hypot(cd[0], cd[1], cd[2]) || 1, proj = new Float64Array(m);
  for (let e = 0; e < m; e++) proj[e] = A[e] * Math.abs((nrm[3 * e] * cd[0] + nrm[3 * e + 1] * cd[1] + nrm[3 * e + 2] * cd[2]) / cdl);
  // sparse pattern
  const coo = new Coo(nN, 12 * m + nN);
  for (let i = 0; i < nN; i++) coo.add(i, i, 0);
  for (let e = 0; e < m; e++) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) coo.add(Tr[3 * e + a], Tr[3 * e + b], 0);
  const Acsr = coo.toCsr(), epos = new Int32Array(9 * m), dpos = new Int32Array(nN);
  const find = (i, j) => { let lo = Acsr.ptr[i], hi = Acsr.ptr[i + 1] - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (Acsr.col[mid] < j) lo = mid + 1; else hi = mid; } return lo; };
  for (let e = 0; e < m; e++) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) epos[9 * e + 3 * a + b] = find(Tr[3 * e + a], Tr[3 * e + b]);
  for (let i = 0; i < nN; i++) dpos[i] = find(i, i);
  const nodeTris = Array.from({ length: nN }, () => []); for (let e = 0; e < m; e++) for (let a = 0; a < 3; a++) nodeTris[Tr[3 * e + a]].push(e);

  // ---------------------------------------------------------------- state
  const full = new Uint8Array(nN), f = new Float64Array(nN), tFill = new Float64Array(nN).fill(-1), tFirst = new Float64Array(nN).fill(-1);
  const Tn = new Float64Array(nN * nl).fill(meltT), p = new Float64Array(nN), pHat = new Float64Array(nN), pMaxNode = new Float64Array(nN);
  const Se = new Float64Array(m), Sfloor = new Float64Array(m), Gm = new Float64Array(m), gd = new Float64Array(m * nl), phi = new Float64Array(m * nl).fill(1 / nl);
  const shearMax = new Float64Array(m), stressMax = new Float64Array(m), act = new Uint8Array(m), Fe = new Float64Array(3 * m);
  const tempAtFill = new Float64Array(nN).fill(NaN), frozenAtFill = new Float64Array(nN).fill(NaN);
  const etaRef = viscosity(mat, meltT, 100, 0, model);
  for (let e = 0; e < m; e++) { Se[e] = h[e] ** 3 / (12 * etaRef); Sfloor[e] = 1e-8 * Se[e]; }
  const sc = scratch(nl), val = Acsr.val, rhs = new Float64Array(nN);
  const nGp = Math.max(1, num.fillSteps || 60);

  const gates = (job.gates || []).map((g, i) => ({ id: i, node: g.nodeIndex, kind: g.kind || 'open', openTime: g.openOnFront ? Infinity : (g.openTime || 0), closeTime: g.kind === 'valve' && g.closeTime !== undefined && g.closeTime !== null ? g.closeTime : Infinity,
    d: g.diameter || 0, land: g.land || (g.diameter ? Math.max(1e-3, g.diameter) : 0), openOnFront: !!g.openOnFront, active: false, done: false, Q: 0, Gg: 0, tOpen: -1, freezeTime: -1, Qlast: 0 }));
  const vTarget = proc.flowRate || (proc.fillTime ? Vtot / proc.fillTime : 0), pressureMode = !(vTarget > 0) && proc.injPressure > 0;
  if (!(vTarget > 0) && !pressureMode) throw new Error('process needs fillTime, flowRate or injPressure');
  const tTarget = vTarget > 0 ? Vtot / vTarget : 1, pMaxInlet = proc.maxPressure || 180e6, switchover = proc.switchover === undefined ? 1 : proc.switchover;
  const hist = { t: [], volume: [], pressure: [], clamp: [], flow: [], tempFront: [] };
  let t = 0, injected = 0, nFull = 0, volFilled = 0, steps = 0, clampPeak = 0, pInletMax = 0, pLimited = false, lastInlet = 0, massErrFlux = 0, pressureLimitedTime = 0;
  const gateSeed = (g) => { const i = g.node; if (!full[i]) { injected += (1 - f[i]) * V[i]; volFilled += (1 - f[i]) * V[i]; f[i] = 1; full[i] = 1; nFull++; tFill[i] = t; if (tFirst[i] < 0) tFirst[i] = t; for (let k = 0; k < nl; k++) Tn[i * nl + k] = meltT; tempAtFill[i] = meltT; frozenAtFill[i] = 0; } };
  const updateGates = () => {
    for (const g of gates) {
      if (!g.active && !g.done && (t >= g.openTime - 1e-14 || (g.openOnFront && full[g.node]))) { g.active = true; g.tOpen = t; gateSeed(g); }
      if (g.active && t >= g.closeTime - 1e-14) { g.active = false; g.done = true; }
    }
  };

  // layered fluidity of an element; the log slope dlnS/dlnG comes out of the same pass (sl[0])
  const sl = [0, 0], so = [0, 0];
  const calcS = (e, G, Pe, store) => {
    const hh = h[e] / 2, dz = hh / nl, a = Tr[3 * e] * nl, b = Tr[3 * e + 1] * nl, c = Tr[3 * e + 2] * nl, base = e * nl;
    let q = 0, qs = 0;
    for (let k = 0; k < nl; k++) {
      const Tk = isothermal ? meltT : (Tn[a + k] + Tn[b + k] + Tn[c + k]) / 3, z = hh - (k + 0.5) * dz;
      let g = 0, s = 1; if (Tk >= noFlow) { g = shearRateFromStress(mat, Tk, Pe, G * z, model, so); s = so[1]; }
      if (store) gd[base + k] = g;
      q += z * g * dz; qs += z * g * dz * s;
    }
    if (store) for (let k = 0; k < nl; k++) { const z = hh - (k + 0.5) * dz; phi[base + k] = q > 0 ? z * gd[base + k] * dz / q : 1 / nl; }
    sl[0] = q > 0 ? qs / q - 1 : 0;
    return Math.max(2 * q / G, Sfloor[e]);
  };
  const gradMag = (e, pv) => { const a = Tr[3 * e], b = Tr[3 * e + 1], c = Tr[3 * e + 2]; return Math.hypot(pv[a] * gn[6 * e] + pv[b] * gn[6 * e + 2] + pv[c] * gn[6 * e + 4], pv[a] * gn[6 * e + 1] + pv[b] * gn[6 * e + 3] + pv[c] * gn[6 * e + 5]); };
  // Picard pass on the fluidities for the pressure field pv; returns the largest |ln S1 - ln S|. An element whose pressure gradient moved by less than 1e-3
  // since its last evaluation (and was evaluated within the last 6 passes) keeps its fluidity: upstream of the front the field is nearly steady.
  const Gprev = new Float64Array(m), age = new Int32Array(m);
  const updateS = (pv, list, forceAll) => {
    let worst = 0;
    for (const e of list) {
      const G = gradMag(e, pv); if (G < 1e-6) continue;
      Gm[e] = G;
      if (!forceAll && Gprev[e] > 0 && age[e] < 6 && Math.abs(G - Gprev[e]) < 1e-3 * Gprev[e]) { age[e]++; continue; }
      const Pe = (pv[Tr[3 * e]] + pv[Tr[3 * e + 1]] + pv[Tr[3 * e + 2]]) / 3;
      const s1 = calcS(e, G, Pe, true), slope = sl[0];
      const om = Math.min(1, Math.max(0.15, 1 / (1 + Math.max(slope, 0)))), d = Math.log(s1 / Se[e]);
      Se[e] = Math.exp(Math.log(Se[e]) + om * d); Gprev[e] = G; age[e] = 0; if (Math.abs(d) > worst) worst = Math.abs(d);
    }
    return worst;
  };
  const elemFlux = (e, pv) => { const a = Tr[3 * e], b = Tr[3 * e + 1], c = Tr[3 * e + 2], s = Se[e]; for (let i = 0; i < 3; i++) Fe[3 * e + i] = s * (gg[9 * e + 3 * i] * pv[a] + gg[9 * e + 3 * i + 1] * pv[b] + gg[9 * e + 3 * i + 2] * pv[c]); };
  const clampOf = (pv) => { let F = 0; for (let e = 0; e < m; e++) F += proj[e] * (pv[Tr[3 * e]] + pv[Tr[3 * e + 1]] + pv[Tr[3 * e + 2]]) / 3; return F; };
  const gateG = (g, Q) => {                                  // gate conductance Q/dp (secant on the Poiseuille drop of the gate land)
    const d = g.d; if (!(d > 0)) return 0;
    const L = g.land, eta = viscosity(mat, meltT, Math.max(1, 32 * Math.max(Q, 1e-12) / (Math.PI * d ** 3)), 0, model);
    return Math.PI * d ** 4 / (128 * eta * L);
  };

  // ================================================================ FILL
  tick({ fraction: 0, text: 'fill' });
  updateGates();
  let stalled = false, tHardMax = Math.max(100 * tTarget, 60);
  const queued = [];
  for (let guard = 0; guard < 4 * nN + 4000; guard++) {
    check();
    updateGates();
    const ag = gates.filter((g) => g.active);
    if (volFilled >= switchover * Vtot - 1e-18 * Vtot || nFull === nN) break;
    if (!ag.length) {
      let nx = Infinity; for (const g of gates) if (!g.active && !g.done && g.openTime > t && g.openTime < nx) nx = g.openTime;
      if (nx < Infinity) { t = nx; continue; }
      stalled = true; break;
    }
    // active elements
    const list = []; act.fill(0);
    for (let e = 0; e < m; e++) if (full[Tr[3 * e]] || full[Tr[3 * e + 1]] || full[Tr[3 * e + 2]]) { act[e] = 1; list.push(e); }
    for (const g of ag) g.Gg = g.d > 0 ? gateG(g, g.Qlast > 0 ? g.Qlast : vTarget / ag.length) : 0;
    let lam = 0, Qhat = 0, picard = 0;
    for (; picard < 10; picard++) {
      val.fill(0); rhs.fill(0);
      for (let i = 0; i < nN; i++) if (!full[i]) val[dpos[i]] = 1;
      for (const e of list) for (let a = 0; a < 3; a++) { if (!full[Tr[3 * e + a]]) continue; for (let b = 0; b < 3; b++) if (full[Tr[3 * e + b]]) val[epos[9 * e + 3 * a + b]] += Se[e] * gg[9 * e + 3 * a + b]; }
      for (const g of ag) { const i = g.node, Gk = g.d > 0 ? g.Gg : 1e4 * val[dpos[i]]; g.Gused = Gk; val[dpos[i]] += Gk; rhs[i] += Gk; }
      const r = pcg(Acsr, rhs, { tol: pcgTol, maxIter: pcgMax, x0: pHat });
      pHat.set(r.x);
      Qhat = 0; for (const g of ag) Qhat += g.Gused * (1 - pHat[g.node]);
      lam = pressureMode ? proc.injPressure : vTarget / Qhat;
      pLimited = false; if (lam > pMaxInlet) { lam = pMaxInlet; pLimited = true; }
      for (let i = 0; i < nN; i++) p[i] = full[i] ? lam * pHat[i] : 0;
      const worst = updateS(p, list);
      if (worst < 1e-3) { picard++; break; }
    }
    const Qtot = lam * Qhat;
    // nodal fluxes
    const Qin = new Float64Array(nN);
    for (const e of list) { elemFlux(e, p); for (let a = 0; a < 3; a++) { const i = Tr[3 * e + a]; if (!full[i]) Qin[i] -= Fe[3 * e + a]; } }
    let sumPos = 0, sumAll = 0; for (let i = 0; i < nN; i++) if (!full[i] && (Qin[i] !== 0)) { sumAll += Qin[i]; if (Qin[i] > 0) sumPos += Qin[i]; }
    if (!(sumPos > 0) || !(Qtot > 0)) { stalled = true; break; }
    massErrFlux = Math.max(massErrFlux, Math.abs(sumAll - Qtot) / Qtot);
    const scl = Qtot / sumPos;
    let dt = Infinity, ev = Infinity;
    for (let i = 0; i < nN; i++) if (!full[i] && Qin[i] > 0) { const d = (1 - f[i]) * V[i] / (Qin[i] * scl); if (d < dt) dt = d; }
    for (const g of gates) { if (!g.active && !g.done && g.openTime > t && g.openTime < ev) ev = g.openTime; if (g.active && g.closeTime > t && g.closeTime < ev) ev = g.closeTime; }
    const dtCap = (tTarget / (2 * nGp)) * (num.timeStepFactor || 1);
    let hitEvent = false;
    if (t + dt >= ev - 1e-15) { dt = ev - t; hitEvent = true; }
    if (dt > dtCap && !hitEvent && !isothermal) dt = dtCap;
    if (!(dt > 0)) dt = 1e-12;
    // new fill fractions
    const fNew = Float64Array.from(f);
    for (let i = 0; i < nN; i++) if (!full[i] && Qin[i] > 0) { fNew[i] = Math.min(1, f[i] + Qin[i] * scl * dt / V[i]); if (fNew[i] > 1 - 1e-9) fNew[i] = 1; }
    // temperature
    if (!isothermal) {
      const accW = new Float64Array(nN * nl), accT = new Float64Array(nN * nl), tin = new Float64Array(nl), tfast = new Float64Array(nl);
      for (const e of list) {
        let Fu = 0; for (let a = 0; a < 3; a++) if (Fe[3 * e + a] > 0) Fu += Fe[3 * e + a];
        if (!(Fu > 0)) continue;
        for (let k = 0; k < nl; k++) { let s = 0; for (let a = 0; a < 3; a++) if (Fe[3 * e + a] > 0) s += Fe[3 * e + a] * Tn[Tr[3 * e + a] * nl + k]; tin[k] = s / Fu; }
        let tfi = null;
        for (let a = 0; a < 3; a++) {
          const F = Fe[3 * e + a]; if (!(F < 0)) continue;
          const i = Tr[3 * e + a]; let src = tin;
          if (fountain && !full[i]) {
            if (!tfi) { let ex = 0, s = 0; for (let k = 0; k < nl; k++) { const x = phi[e * nl + k] - 1 / nl; if (x > 0) { ex += x; s += x * tin[k]; } } tfi = ex > 0 ? s / ex : null; }
            if (tfi !== null) { for (let k = 0; k < nl; k++) tfast[k] = phi[e * nl + k] - 1 / nl < 0 ? tfi : tin[k]; src = tfast; }
          }
          for (let k = 0; k < nl; k++) { const w = -F * dt * phi[e * nl + k]; accW[i * nl + k] += w; accT[i * nl + k] += w * src[k]; }
        }
      }
      for (const g of ag) { const Qg = gateQ(g); for (let k = 0; k < nl; k++) { accW[g.node * nl + k] += Qg * dt / nl; accT[g.node * nl + k] += Qg * dt / nl * meltT; } }
      for (let i = 0; i < nN; i++) for (let k = 0; k < nl; k++) {
        const w = accW[i * nl + k]; if (!(w > 0)) continue;
        const Vn = fNew[i] * V[i] / nl, tinAvg = accT[i * nl + k] / w;
        if (f[i] === 0) Tn[i * nl + k] = tinAvg; else Tn[i * nl + k] += Math.min(1, w / Vn) * (tinAvg - Tn[i * nl + k]);
      }
      // viscous heating and conduction
      let qn = null;
      if (heating) {
        qn = new Float64Array(nN * nl);
        for (const e of list) { if (!(Gm[e] > 0)) continue; const hh = h[e] / 2, dz = hh / nl, w = A[e] * h[e] / 3; for (let k = 0; k < nl; k++) { const q = Gm[e] * (hh - (k + 0.5) * dz) * gd[e * nl + k] * w; for (let a = 0; a < 3; a++) qn[Tr[3 * e + a] * nl + k] += q; } }
        for (let i = 0; i < nN; i++) for (let k = 0; k < nl; k++) qn[i * nl + k] /= V[i];
      }
      for (let i = 0; i < nN; i++) if (fNew[i] > 0) conductColumn(Tn, i * nl, nl, Hn[i] / 2, dt, Tw, hInt, mat, qn, i * nl, sc);
    }
    // commit
    function gateQ(g) { let s = 0; for (const e of nodeTris[g.node]) if (act[e]) { const a = Tr[3 * e] === g.node ? 0 : Tr[3 * e + 1] === g.node ? 1 : 2; s += Fe[3 * e + a]; } return s; }
    for (const g of ag) { g.Qlast = gateQ(g); g.Q = g.Qlast; }
    t += dt; steps++;
    injected += Qtot * dt;
    for (let i = 0; i < nN; i++) {
      if (f[i] === fNew[i]) continue;
      volFilled += (fNew[i] - f[i]) * V[i];
      if (tFirst[i] < 0) tFirst[i] = t - dt;
      f[i] = fNew[i];
      if (f[i] === 1 && !full[i]) {
        full[i] = 1; nFull++; tFill[i] = t; let s = 0, fr = 0; for (let k = 0; k < nl; k++) { s += Tn[i * nl + k]; if (Tn[i * nl + k] < noFlow) fr++; }
        tempAtFill[i] = s / nl; frozenAtFill[i] = fr / nl;
      }
    }
    for (const e of list) { const G = Gm[e]; if (!(G > 0)) continue; let mx = 0; for (let k = 0; k < nl; k++) if (gd[e * nl + k] > mx) mx = gd[e * nl + k]; if (mx > shearMax[e]) shearMax[e] = mx; if (G * h[e] / 2 > stressMax[e]) stressMax[e] = G * h[e] / 2; }
    let pm = 0; for (let i = 0; i < nN; i++) { if (p[i] > pMaxNode[i]) pMaxNode[i] = p[i]; if (p[i] > pm) pm = p[i]; }
    const cl = clampOf(p); if (cl > clampPeak) clampPeak = cl;
    lastInlet = lam; if (lam > pInletMax) pInletMax = lam; if (pLimited) pressureLimitedTime += dt;
    hist.t.push(t); hist.volume.push(volFilled / Vtot); hist.pressure.push(lam); hist.clamp.push(cl); hist.flow.push(Qtot);
    if (steps % 20 === 0) { check(); tick({ fraction: Math.min(0.55, 0.55 * volFilled / Vtot), text: 'fill ' + (100 * volFilled / Vtot).toFixed(0) + ' %' }); }
    if (t > tHardMax) { stalled = true; break; }
  }
  // switchover before 100 %: the remaining nodes are completed in the pack stage
  const fillEndT = t, fillFrac = volFilled / Vtot;
  if (switchover < 1) for (let i = 0; i < nN; i++) if (!full[i]) { f[i] = 1; full[i] = 1; nFull++; tFill[i] = t; tempAtFill[i] = meltT; frozenAtFill[i] = 0; }
  const shortShotTol = fl.shortShotTol || 0.995;
  const shortShot = fillFrac < shortShotTol && switchover >= 1;
  const bulk = (i) => { let s = 0; for (let k = 0; k < nl; k++) s += Tn[i * nl + k]; return s / nl; };
  const fillTempArr = new Float64Array(nN), fillFrozen = new Float64Array(nN);
  for (let i = 0; i < nN; i++) { fillTempArr[i] = bulk(i); let fr = 0; for (let k = 0; k < nl; k++) if (Tn[i * nl + k] < noFlow) fr++; fillFrozen[i] = fr / nl; }
  const pFill = Float64Array.from(p);

  // ---------------------------------------------------------------- fill-side defects
  const anal = analyseFront({ X, Tr, nN, m, gn, ax, nrm, nodeTris, tFill, tFirst, tempAtFill, frozenAtFill, V, full, gates, h, A, fl, noFlow, meltT, shortShot, fillFrac, mat });
  defects.push(...anal.defects);
  const timeNote = tFill.reduce((a, b) => Math.max(a, b), 0);
  // jetting (heuristic): a gate smaller than the wall it feeds, fast
  for (const g of gates) {
    if (!(g.d > 0) || g.tOpen < 0) continue;
    const ratio = g.d / Hn[g.node], vg = Math.abs(g.Qlast) / (Math.PI * g.d * g.d / 4);
    if (ratio < (fl.jettingRatio || 1) && vg > 1) defects.push({ kind: 'jetting_risk', pos: [X[3 * g.node], X[3 * g.node + 1], X[3 * g.node + 2]], severity: 'warn', text: 'Gate ' + (g.d * 1e3).toFixed(1) + ' mm into a ' + (Hn[g.node] * 1e3).toFixed(1) + ' mm wall at ' + vg.toFixed(1) + ' m/s: jetting risk (heuristic).' });
  }
  // burn risk: the melt, heated by shear, leaves the front hotter than the set melt temperature by more than the margin
  { const marg = fl.burnMargin === undefined ? 20 : fl.burnMargin; let bi = -1, bt = -Infinity; for (let i = 0; i < nN; i++) if (tempAtFill[i] > bt) { bt = tempAtFill[i]; bi = i; }
    if (bi >= 0 && bt > meltT + marg) defects.push({ kind: 'burn_risk', pos: [X[3 * bi], X[3 * bi + 1], X[3 * bi + 2]], severity: bt > meltT + 2 * marg ? 'high' : 'warn', text: 'Shear heating brings the melt to ' + (bt - 273.15).toFixed(0) + ' degC at the front, ' + (bt - meltT).toFixed(0) + ' K above the set melt temperature (margin ' + marg + ' K): burn and degradation risk.' }); }
  const shearLim = fl.shearRateLimit || 4e4, stressLim = (fl.shearStressLimit || 0.4) * 1e6;
  let shMax = 0, stMax = 0; for (let e = 0; e < m; e++) { if (shearMax[e] > shMax) shMax = shearMax[e]; if (stressMax[e] > stMax) stMax = stressMax[e]; }
  if (shMax > shearLim) warnings.push({ code: 'shear_rate', severity: 'warn', text: 'Peak shear rate ' + shMax.toFixed(0) + ' 1/s is above the limit ' + shearLim + ' 1/s: material degradation risk.' });
  if (stMax > stressLim) warnings.push({ code: 'shear_stress', severity: 'warn', text: 'Peak wall shear stress ' + (stMax / 1e6).toFixed(2) + ' MPa is above the limit ' + (stressLim / 1e6).toFixed(2) + ' MPa.' });
  if (shortShot) { warnings.push({ code: 'short_shot', severity: 'error', text: 'Short shot: only ' + (100 * fillFrac).toFixed(1) + ' % of the cavity fills' + (pressureLimitedTime > 0 ? ' (pressure limit ' + (pMaxInlet / 1e6).toFixed(0) + ' MPa reached)' : stalled ? ' (flow stops: frozen or no gate)' : '') + '.' }); }
  if (pressureLimitedTime > 0) warnings.push({ code: 'pressure_limited', severity: 'warn', text: 'The machine pressure limit was reached during filling: the flow rate dropped.' });
  { const reg = new Set(); for (let i = 0; i < nN; i++) if (!full[i]) for (const e of nodeTris[i]) reg.add(sh.regionOf ? sh.regionOf[e] : 0); if (reg.size && !shortShot) warnings.push({ code: 'unfilled', severity: 'warn', text: 'Some nodes were not filled at switchover.' }); }

  const fillOut = {
    gates: gates.map((g) => ({ id: g.id, node: g.node, kind: g.kind, openedAt: g.tOpen, closeTime: Number.isFinite(g.closeTime) ? g.closeTime : null, flowAtSwitchover: g.Qlast })),
    frontTime: tFill, pressure: pFill, pressureMax: pMaxNode, temp: fillTempArr, tempAtFill, frozen: fillFrozen, frozenAtFill, shear: shearMax, stress: stressMax,
    history: decimate(hist, 600),
    summary: {
      fillTime: fillEndT, fillFraction: fillFrac, pressureMax: pInletMax, pressureAtSwitchover: lastInlet, clampForce: clampPeak, shortShot, flowRate: vTarget || null, controlMode: pressureMode ? 'pressure' : 'flow',
      shearRateMax: shMax, shearStressMax: stMax, tempMin: Math.min(...fillTempArr), tempMax: Math.max(...fillTempArr), steps, volume: Vtot, injectedVolume: injected, filledVolume: volFilled,
      massConservation: Math.abs(volFilled - injected) / Math.max(injected, 1e-300), fluxBalanceError: massErrFlux, pressureLimited: pressureLimitedTime > 0, layers: nl, units: { frontTime: 's', pressure: 'Pa', temp: 'K', shear: '1/s', stress: 'Pa', clampForce: 'N', fillTime: 's', volume: 'm3' },
    },
  };
  if (job.runners && job.runners.length) { try { const dr = networkDrop(job, vTarget || (hist.flow.length ? hist.flow[0] : 1e-5), mat, meltT); fillOut.summary.runnerDrop = dr; fillOut.summary.pressureWithRunner = pInletMax + dr; } catch (e) { /* no runner info */ } }

  // ================================================================ PACK / HOLD
  const seq = job.sequence || ['fill', 'pack'];
  let packOut;
  const wantPack = (seq.includes('pack') || seq.includes('fill')) && !SV.skipPack && !shortShot;
  tick({ fraction: 0.55, text: 'pack' });
  if (wantPack) {
    packOut = runPack();
  } else {
    // shrinkage input with no packing: the end-of-fill state released to atmosphere at once
    fillOut.volShrink = shrinkFrom(fillTempArr, null);
    fillOut.summary.volShrinkMax = maxOf(fillOut.volShrink);
  }
  tick({ fraction: 1, text: 'done' });
  const out = { fill: fillOut, defects, warnings };
  if (packOut) { out.pack = packOut; fillOut.volShrink = packOut.shrinkVol; fillOut.summary.volShrinkMax = packOut.summary.volShrinkMax; }
  if (packOut) for (const w of packOut.warnings) warnings.push(w);
  delete packOut?.warnings;
  return out;

  function maxOf(a) { let mx = -Infinity; for (let i = 0; i < a.length; i++) if (a[i] > mx) mx = a[i]; return mx; }
  // volumetric shrinkage input per node (fraction): 1 - v(Tej, 0) / v_release; v_release from layer temperatures and the pressure at release
  function shrinkFrom(Tbulk, relOverride) {
    const Tej = proc.ejectT || mat.ejectionT, vej = specificVolume(mat, Tej, 0), out = new Float64Array(nN);
    for (let i = 0; i < nN; i++) {
      let s = 0; const Pi = relOverride ? relOverride.p[i] : 0;
      for (let k = 0; k < nl; k++) s += rho(mat, relOverride ? relOverride.T[i * nl + k] : Tn[i * nl + k], Pi);
      const vrel = 1 / (s / nl); out[i] = 1 - vej / vrel;
    }
    return out;
  }

  function runPack() {
    const pf = (proc.packProfile || []).filter((q) => q && q.t >= 0).sort((a, b) => a.t - b.t);
    const dflt = [{ t: 0, p: 0.8 * Math.max(pInletMax, 1e6) }, { t: Math.max(2, 2 * tTarget), p: 0.8 * Math.max(pInletMax, 1e6) }];
    const prof = pf.length ? pf : dflt;
    const Pin = (tau) => { if (tau <= prof[0].t) return prof[0].p; for (let i = 1; i < prof.length; i++) if (tau <= prof[i].t) { const a = prof[i - 1], b = prof[i]; return b.t === a.t ? b.p : a.p + (b.p - a.p) * (tau - a.t) / (b.t - a.t); } return prof[prof.length - 1].p; };
    const tPackEnd = prof[prof.length - 1].t, tHard = tPackEnd + Math.max(proc.coolTime || 0, 10), t0 = t;
    const pmaxLim = (pk.pressureLimit || 140) * 1e6;
    const warn = [];
    // every node is full: initial pressure from the end of fill (nodes that filled last take the largest neighbor-free value)
    const pp = Float64Array.from(p); for (let i = 0; i < nN; i++) if (!(pp[i] > 0)) { let s = 0, c = 0; for (const e of nodeTris[i]) for (let a = 0; a < 3; a++) { const j = Tr[3 * e + a]; if (pp[j] > 0) { s += pp[j]; c++; } } pp[i] = c ? s / c : 0; }
    const gslab = gates.map((g) => { const Hg = (g.d > 0 ? g.d : Hn[g.node]) / 2; return { H: Hg, T: new Float64Array(nl).fill(meltT), ff: 0, closed: false }; });
    const rel = { p: new Float64Array(nN).fill(-1), T: new Float64Array(nN * nl) }, relDone = new Uint8Array(nN);
    const massT = [], tP = [], pinP = [], pmaxP = [], pmeanP = [], gateQP = [];
    const rhoBar = (Tarr, i, P) => { let s = 0; for (let k = 0; k < nl; k++) s += rho(mat, Tarr[i * nl + k], P); return s / nl; };
    const massNow = () => { let s = 0; for (let i = 0; i < nN; i++) s += V[i] * rhoBar(Tn, i, pp[i]); return s; };
    const m0 = massNow(); let mFlow = 0, tt = 0, dt = Math.min(Math.max(tPackEnd, 1) / 400, 0.005), nsteps = 0;
    const dtMax = tHard / Math.max(5, num.packSteps || 70), listAll = Array.from({ length: m }, (_, e) => e);
    const Told = new Float64Array(nN * nl), beta = new Float64Array(nN), dth = new Float64Array(nN);
    let pmaxSeen = 0, lastGateClosed = -1, anyClip = false, massCheck = null;
    const delta = 2e6;
    for (let e = 0; e < m; e++) act[e] = 1;
    // conductance of every gate this step
    while (tt < tHard - 1e-12) {
      check();
      dt = Math.min(dt, tHard - tt, dtMax);
      Told.set(Tn);
      // thermal: conduction only
      const rho0 = new Float64Array(nN), rho1 = new Float64Array(nN);
      if (!isothermal || true) {
        for (let i = 0; i < nN; i++) rho0[i] = rhoBar(Tn, i, pp[i]);
        for (let i = 0; i < nN; i++) conductColumn(Tn, i * nl, nl, Hn[i] / 2, dt, Tw, hInt, mat, null, 0, sc);
      }
      for (let i = 0; i < nN; i++) {
        const r1 = rhoBar(Tn, i, pp[i]); rho1[i] = r1; dth[i] = (r1 - rho0[i]) / rho0[i];
        beta[i] = compress ? Math.max((rhoBar(Tn, i, pp[i] + delta) - r1) / (r1 * delta), 1e-13) : 1e-13;
      }
      for (let gi = 0; gi < gates.length; gi++) {
        const g = gates[gi], s = gslab[gi]; if (s.closed) continue;
        conductColumn(s.T, 0, nl, s.H, dt, Tw, hInt, mat, null, 0, sc);
        let fr = 0; for (let k = 0; k < nl; k++) if (s.T[k] < noFlow) fr++; s.ff = fr / nl;
      }
      // gates this step
      const agp = [];
      for (let gi = 0; gi < gates.length; gi++) {
        const g = gates[gi], s = gslab[gi];
        const valveShut = g.kind === 'valve' && (t0 + tt) >= g.closeTime;
        if (!s.closed && (valveShut || s.ff >= (pk.gateFreezeFraction || 0.98))) { s.closed = true; g.freezeTime = tt; lastGateClosed = tt; }
        if (!s.closed && g.tOpen >= 0) {
          let Gk; const Tm = s.T.reduce((a, b) => a + b, 0) / nl;
          if (g.d > 0) Gk = Math.PI * g.d ** 4 / (128 * zeroShearViscosity(mat, Math.max(Tm, noFlow), 0) * g.land) * Math.pow(1 - s.ff, 4);
          else Gk = -1;                                     // thickness-limited gate: stiff coupling, scaled by the open fraction below
          agp.push({ g, Gk, s });
        }
      }
      const pin = Pin(tt + dt);
      let pass = 0, worst = 1;
      const pOld = Float64Array.from(pp);
      let clippedNow = false;
      for (; pass < 5 && worst > 0.02; pass++) {
        val.fill(0); rhs.fill(0);
        // mass form: element mass flux = (mean density) S grad p, node mass change V d(rho)/dt, so mass moved between nodes is conserved
        for (let e = 0; e < m; e++) { const re = (rho1[Tr[3 * e]] + rho1[Tr[3 * e + 1]] + rho1[Tr[3 * e + 2]]) / 3, se = Se[e] * re; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) val[epos[9 * e + 3 * a + b]] += se * gg[9 * e + 3 * a + b]; }
        for (let i = 0; i < nN; i++) { const c = V[i] * rho1[i] * beta[i] / dt; val[dpos[i]] += c; rhs[i] += c * pOld[i] - V[i] * (rho1[i] - rho0[i]) / dt; }
        for (const q of agp) { const i = q.g.node; const Gk = (q.Gk >= 0 ? q.Gk * rho1[i] : 1e4 * val[dpos[i]] * Math.pow(1 - q.s.ff, 4)); q.G = Gk / rho1[i]; val[dpos[i]] += Gk; rhs[i] += Gk * Math.min(pin, pmaxLim); }
        const r = pcg(Acsr, rhs, { tol: pcgTol, maxIter: pcgMax, x0: pp });
        let neg = 0;
        for (let i = 0; i < nN; i++) { if (r.x[i] < 0) neg++; pp[i] = r.x[i] > 0 ? r.x[i] : 0; }
        clippedNow = neg > 0;
        worst = updateS(pp, listAll);
        // secant compressibility: the Tait law is far from linear over a 30 MPa step, so re-linearize between the old and the new pressure
        let dbeta = 0;
        for (let i = 0; i < nN; i++) { const dp = pp[i] - pOld[i]; if (Math.abs(dp) > 1e4 && compress) { const bs = Math.max((rhoBar(Tn, i, pp[i]) - rho1[i]) / (rho1[i] * dp), 1e-13); dbeta = Math.max(dbeta, Math.abs(bs - beta[i]) / beta[i]); beta[i] = bs; } }
        if (dbeta > 0.02) worst = Math.max(worst, 1);
      }
      // flows through gates, bookkeeping
      for (const q of agp) { const Q = q.G * (Math.min(pin, pmaxLim) - pp[q.g.node]); mFlow += rho1[q.g.node] * Q * dt; q.g.Qlast = Q; if (q.G > 0 && q.s.ff < 1) q.g.Q = Q; }
      tt += dt; nsteps++;
      if (!anyClip) { if (clippedNow) { anyClip = true; } else { massCheck = { t: tt, state: massNow() - m0, flow: mFlow }; } }
      for (let i = 0; i < nN; i++) {
        if (!relDone[i] && pp[i] <= 0) { relDone[i] = 1; rel.p[i] = 0; for (let k = 0; k < nl; k++) rel.T[i * nl + k] = Tn[i * nl + k]; }
        if (pp[i] > pmaxSeen) pmaxSeen = pp[i];
      }
      let pm = 0, ps = 0; for (let i = 0; i < nN; i++) { if (pp[i] > pm) pm = pp[i]; ps += pp[i] / nN; }
      tP.push(tt); pinP.push(agp.length ? Math.min(pin, pmaxLim) : 0); pmaxP.push(pm); pmeanP.push(ps); massT.push(m0 + 0); gateQP.push(agp.reduce((a, q) => a + (q.g.Qlast || 0), 0));
      massT[massT.length - 1] = massNow();
      const clp = clampOf(pp); if (clp > clampPeak) clampPeak = clp;
      let tmax = 0; for (let i = 0; i < nN; i++) tmax = Math.max(tmax, bulk(i));
      if (nsteps % 10 === 0) { check(); tick({ fraction: 0.55 + 0.4 * Math.min(1, tt / tHard), text: 'pack ' + tt.toFixed(1) + ' s' }); }
      const allClosed = gslab.every((s) => s.closed || false) || agp.length === 0;
      if (allClosed && (pm <= 1e3 || tmax <= (proc.ejectT || mat.ejectionT))) break;
      dt = Math.min(dt * 1.12, dtMax);
    }
    // release state for the nodes that never saw zero pressure: the final state
    for (let i = 0; i < nN; i++) if (!relDone[i]) { rel.p[i] = pp[i]; for (let k = 0; k < nl; k++) rel.T[i * nl + k] = Tn[i * nl + k]; }
    const shrink = shrinkFrom(null, rel);
    const dens = new Float64Array(nN), tempEnd = new Float64Array(nN); for (let i = 0; i < nN; i++) { dens[i] = rhoBar(Tn, i, pp[i]); tempEnd[i] = bulk(i); }
    const mEnd = massNow();
    const gateFreeze = gates.map((g) => (g.freezeTime >= 0 ? g.freezeTime : null));
    const lastFreeze = gateFreeze.every((x) => x !== null) ? Math.max(...gateFreeze) : null;
    if (lastFreeze === null) warn.push({ code: 'gate_not_frozen', severity: 'info', text: 'A gate had not frozen when the hold simulation ended; packing may continue beyond the simulated time.' });
    const mScale = Math.max(mEnd, 1e-300), balErr = massCheck && massCheck.state > 0 ? Math.abs(massCheck.state - massCheck.flow) / massCheck.state : NaN;
    return {
      time: Float64Array.from(tP), inletPressure: Float64Array.from(pinP), pressureMax: Float64Array.from(pmaxP), pressureMean: Float64Array.from(pmeanP), mass: Float64Array.from(massT), gateFlow: Float64Array.from(gateQP),
      pressure: pp, temp: tempEnd, density: dens, shrinkVol: shrink, gateFreezeTime: gateFreeze,
      summary: {
        packTime: tt, gateFreezeTime: lastFreeze, massAtSwitchover: m0, massFinal: mEnd, massGain: mEnd - m0, massGainFromGateFlow: mFlow, massBalanceError: balErr, massCheckTime: massCheck ? massCheck.t : null, pressureMaxPack: pmaxSeen, pressureAtEnd: maxOf(pp),
        volShrinkMax: maxOf(shrink), volShrinkMean: shrink.reduce((a, b) => a + b, 0) / nN, volShrinkMin: Math.min(...shrink), clampForce: clampPeak, steps: nsteps, compressible: compress,
        units: { time: 's', inletPressure: 'Pa', mass: 'kg', volShrink: 'fraction' },
      },
      warnings: warn,
    };
  }
}

function decimate(hist, nmax) {
  const n = hist.t.length, step = Math.max(1, Math.ceil(n / nmax)), o = {};
  for (const k of Object.keys(hist)) { o[k] = []; for (let i = 0; i < n; i += step) o[k].push(hist[k][i]); if (n && (n - 1) % step) o[k].push(hist[k][n - 1]); }
  return o;
}

// ------------------------------------------------------------------ front analysis: weld lines, air traps, short shot, hesitation
function analyseFront(c) {
  const { X, Tr, nN, m, gn, ax, nodeTris, tFill, tFirst, tempAtFill, frozenAtFill, V, full, gates, h, A, fl, noFlow, meltT, shortShot, fillFrac } = c;
  const defects = [], angMax = fl.weldAngleMax || 135, node = (i) => [X[3 * i], X[3 * i + 1], X[3 * i + 2]];
  // the node-by-node front leaves a saw-tooth in the fill time; two light smoothing passes make the gradient directions meaningful
  const nbr = Array.from({ length: nN }, () => new Set()); for (let e = 0; e < m; e++) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== b) nbr[Tr[3 * e + a]].add(Tr[3 * e + b]);
  let tS = Float64Array.from(tFill);
  for (let pass = 0; pass < 2; pass++) {
    const nx = Float64Array.from(tS);
    for (let i = 0; i < nN; i++) { if (tS[i] < 0) continue; let s = tS[i], c = 1; for (const j of nbr[i]) if (tS[j] >= 0) { s += tS[j]; c++; } nx[i] = s / c; }
    tS = nx;
  }
  // fill-time gradient per triangle in 3-D
  const gt = new Float64Array(3 * m), gok = new Uint8Array(m);
  for (let e = 0; e < m; e++) {
    const a = Tr[3 * e], b = Tr[3 * e + 1], d = Tr[3 * e + 2];
    if (tFill[a] < 0 || tFill[b] < 0 || tFill[d] < 0) continue;
    const gx = tS[a] * gn[6 * e] + tS[b] * gn[6 * e + 2] + tS[d] * gn[6 * e + 4], gy = tS[a] * gn[6 * e + 1] + tS[b] * gn[6 * e + 3] + tS[d] * gn[6 * e + 5];
    for (let k = 0; k < 3; k++) gt[3 * e + k] = gx * ax[6 * e + k] + gy * ax[6 * e + 3 + k];
    gok[e] = 1;
  }
  const emap = new Map();
  for (let e = 0; e < m; e++) for (let k = 0; k < 3; k++) { const i = Tr[3 * e + k], j = Tr[3 * e + (k + 1) % 3], key = i < j ? i * nN + j : j * nN + i, r = emap.get(key); if (r) r.push({ e, k }); else emap.set(key, [{ e, k }]); }
  const tmax = tFill.reduce((a, b) => Math.max(a, b), 0);
  const weldEdges = [];
  for (const [key, r] of emap) {
    if (r.length !== 2 || !gok[r[0].e] || !gok[r[1].e]) continue;
    const i = Math.floor(key / nN), j = key % nN, P = node(i), Q = node(j), ed = [Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]], el = Math.hypot(...ed);
    const into = (rr) => {                                   // unit in-plane vector from the edge into the triangle
      const e = rr.e, o = Tr[3 * e] !== i && Tr[3 * e] !== j ? Tr[3 * e] : Tr[3 * e + 1] !== i && Tr[3 * e + 1] !== j ? Tr[3 * e + 1] : Tr[3 * e + 2], O = node(o);
      const t = [(O[0] - P[0]) * ed[0] + (O[1] - P[1]) * ed[1] + (O[2] - P[2]) * ed[2]]; const s = t[0] / (el * el);
      const v = [O[0] - P[0] - s * ed[0], O[1] - P[1] - s * ed[1], O[2] - P[2] - s * ed[2]], l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l];
    };
    const mA = into(r[0]), mB = into(r[1]), gA = [gt[3 * r[0].e], gt[3 * r[0].e + 1], gt[3 * r[0].e + 2]], gB = [gt[3 * r[1].e], gt[3 * r[1].e + 1], gt[3 * r[1].e + 2]];
    const lA = Math.hypot(...gA), lB = Math.hypot(...gB); if (!(lA > 1e-12 * (tmax + 1)) || !(lB > 1e-12 * (tmax + 1))) continue;
    const cA = (gA[0] * mA[0] + gA[1] * mA[1] + gA[2] * mA[2]) / lA, cB = (gB[0] * mB[0] + gB[1] * mB[1] + gB[2] * mB[2]) / lB;
    if (cA < -0.5 && cB < -0.5) {                         // fill time rises toward the edge from both sides: fronts converge
      const cosv = (gA[0] * gB[0] + gA[1] * gB[1] + gA[2] * gB[2]) / (lA * lB), phi = Math.acos(Math.max(-1, Math.min(1, cosv))) * 180 / Math.PI;
      weldEdges.push({ i, j, angle: 180 - phi, len: el });
    }
  }
  // group edges by shared nodes
  const par = new Map(); const fnd = (x) => { while (par.get(x) !== x) { par.set(x, par.get(par.get(x))); x = par.get(x); } return x; };
  for (const w of weldEdges) { for (const v of [w.i, w.j]) if (!par.has(v)) par.set(v, v); const a = fnd(w.i), b = fnd(w.j); if (a !== b) par.set(Math.max(a, b), Math.min(a, b)); }
  const groups = new Map(); for (const w of weldEdges) { const r = fnd(w.i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(w); }
  const welds = [];
  for (const [, ws] of [...groups.entries()].sort((a, b) => a[0] - b[0])) {
    if (ws.length < 3) continue;                              // a ridge of one or two edges is mesh noise (point gates, corners), not a line
    let L = 0, aw = 0, cx = [0, 0, 0], tn = 0, tc = 0; const nodes = new Set();
    for (const w of ws) { L += w.len; aw += w.angle * w.len; nodes.add(w.i); nodes.add(w.j); }
    for (const v of nodes) { const P = node(v); cx[0] += P[0]; cx[1] += P[1]; cx[2] += P[2]; if (Number.isFinite(tempAtFill[v])) { tn += tempAtFill[v]; tc++; } }
    cx = cx.map((x) => x / nodes.size);
    const ang = aw / L, Tf = tc ? tn / tc : NaN, meld = ang >= angMax;
    const cold = Number.isFinite(Tf) && Tf < meltT - 0.6 * (meltT - noFlow);
    const sev = meld ? 'info' : (ang < 45 || cold ? 'error' : 'warn');
    welds.push({ kind: meld ? 'meld_line' : 'weld_line', pos: cx, severity: sev, meetingAngle: ang, length: L, frontTemperature: Tf, nodes: [...nodes],
      text: (meld ? 'Meld line' : 'Weld line') + ', meeting angle ' + ang.toFixed(0) + ' degrees, ' + (L * 1e3).toFixed(0) + ' mm long' + (Number.isFinite(Tf) ? ', front temperature ' + (Tf - 273.15).toFixed(0) + ' degC' : '') + '.' });
  }
  defects.push(...welds);
  // air traps: fill-time local maxima away from any free edge (a closed ring of triangles around the node)
  const isBoundary = new Uint8Array(nN); for (const r of emap.values()) if (r.length === 1) { const { e, k } = r[0]; isBoundary[Tr[3 * e + k]] = 1; isBoundary[Tr[3 * e + (k + 1) % 3]] = 1; }
  const trapNodes = [];
  const minVol = (fl.airTrapMinVolume === undefined ? 0.5 : fl.airTrapMinVolume) * 1e-9, marg = 1e-3 * tmax, isGate = new Set(gates.map((g) => g.node));
  const cand = [];
  for (let i = 0; i < nN; i++) {
    if (isBoundary[i] || tFill[i] < 0 || isGate.has(i) || V[i] < minVol) continue;
    let mx = true; for (const j of nbr[i]) if (tFill[j] < 0 || tFill[j] > tFill[i]) { mx = false; break; }
    if (mx) cand.push(i);
  }
  // A local maximum is an air trap only if the region that fills within 2 % of the fill time of it never touches a free edge (where a vent can sit) or a gate:
  // a weld line between two gates is a near-flat ridge that runs out to the edge, so it is not.
  const tol = 0.02 * tmax, seen = new Set();
  for (const i of cand.sort((a, b) => tFill[b] - tFill[a] || a - b)) {
    if (seen.has(i)) continue;
    const reg = new Set([i]), q = [i]; let reaches = false;
    for (let h = 0; h < q.length && !reaches; h++) for (const j of nbr[q[h]]) { if (reg.has(j) || tFill[j] < tFill[i] - tol) continue; if (isBoundary[j] || isGate.has(j)) { reaches = true; break; } reg.add(j); q.push(j); }
    for (const j of reg) seen.add(j);
    if (!reaches) trapNodes.push(i);
  }
  for (const i of trapNodes) defects.push({ kind: 'air_trap', pos: node(i), severity: 'warn', node: i, volume: V[i], text: 'Air trap: the flow fronts close at an interior point at ' + tFill[i].toFixed(3) + ' s; add a vent or move the gate.' });
  // short shot
  if (shortShot) {
    let n = 0, cx = [0, 0, 0]; for (let i = 0; i < nN; i++) if (!full[i]) { n++; const P = node(i); cx[0] += P[0]; cx[1] += P[1]; cx[2] += P[2]; }
    if (n) defects.push({ kind: 'short_shot', pos: cx.map((x) => x / n), severity: 'error', nodes: n, text: 'Short shot: ' + n + ' nodes (' + (100 * (1 - fillFrac)).toFixed(1) + ' % of the volume) are not filled.' });
  }
  // hesitation: a node that fills far slower than the median front, with a frozen layer at the front
  const rates = []; for (let i = 0; i < nN; i++) if (tFill[i] > 0 && tFirst[i] >= 0 && tFill[i] > tFirst[i]) rates.push(1 / (tFill[i] - tFirst[i]));
  if (rates.length > 10) {
    rates.sort((a, b) => a - b); const med = rates[rates.length >> 1], ratio = fl.hesitationRatio || 0.3, fz = 0.5 * 0.25; let n = 0, first = -1;
    for (let i = 0; i < nN; i++) if (tFill[i] > 0 && tFirst[i] >= 0 && tFill[i] > tFirst[i] && 1 / (tFill[i] - tFirst[i]) < ratio * med && frozenAtFill[i] >= fz) { n++; if (first < 0) first = i; }
    if (n) defects.push({ kind: 'hesitation', pos: node(first), severity: 'warn', nodes: n, text: 'Hesitation: ' + n + ' nodes filled slowly with a frozen layer at the front (heuristic: rate below ' + ratio + ' of the median, frozen fraction at least ' + fz.toFixed(2) + ').' });
  }
  return { defects, welds, trapNodes };
}
