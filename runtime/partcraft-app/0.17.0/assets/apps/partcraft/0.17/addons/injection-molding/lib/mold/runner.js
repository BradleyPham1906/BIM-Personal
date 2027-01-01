/* SPDX-License-Identifier: Apache-2.0 */
/**
 * runner.js - 1-D runner network of the Injection Molding Simulation add-on (lane E1; capabilities G6 and the runner part of B3). DOM-free, own code, SI units.
 *
 * Method (textbook): each runner is a duct segment. The wall shear rate of a generalized Newtonian fluid in a duct of area A and hydraulic diameter Dh at
 * mean velocity V is gamma_w = ((a + b n') / n') * 8 V / Dh (Kozicki, Chou and Tiu 1966; n' = dln(tau_w)/dln(gamma_a), the Rabinowitsch correction, exact for a
 * circular tube with a = 1/4, b = 3/4). The mean wall stress is tau_w = eta(gamma_w, T) gamma_w and the pressure drop dp = 4 tau_w L / Dh. For a rectangle
 * a + b comes from the exact Newtonian Poiseuille number (Shah and London polynomial); a trapezoid is treated as the rectangle of equal area and perimeter
 * (approximate, a few percent). Cold runners lose cross-section to a frozen layer, estimated from a semi-infinite conduction solution at the residence time
 * (no latent heat); hot runners stay at melt temperature.
 *
 * The network is a tree rooted at the sprue; gates attach to its leaves. Flows are found so every leaf sees the same pressure (cavities at one pressure):
 * damped fixed point on the leaf flows. balanceRunners() resizes the segments that serve one leaf only so all cavities fill in equal time.
 *
 *   sectionOf(seg) -> { A, P, Dh, a, b }      segmentDrop(seg, Q, mat, T, opts) -> { dp, gammaW, tauW, velocity, ... }
 *   buildNetwork(job) -> net                   solveNetwork(net, Q, mat, T, opts) -> { segFlow, leafQ, leafDp, ... }
 *   balanceRunners(net, Q, mat, T, volumes, opts) -> { sizing, before, after }
 *   networkDrop(job, Q) -> Pa  (inlet to gate-node pressure at flow Q, used by fill.js)     run(job, onProgress) -> { runner, warnings }
 */
import { viscosity, shearRateFromStress, density, cpAt, kAt } from './materials.js';

const T_TOL = 1e-6;
const isRound = (s) => s === 'round' || s === 'circular' || s === 'circle';

/** Exact Newtonian Poiseuille number f Re of a rectangle, aspect r = short/long (Shah and London). circle = 64, slit = 96. */
export const poiseuilleRect = (r) => 96 * (1 - 1.3553 * r + 1.9467 * r ** 2 - 1.7012 * r ** 3 + 0.9564 * r ** 4 - 0.2537 * r ** 5);

/** Geometry and Kozicki constants of a segment. d = diameter (round, half-round) or width (rectangular, trapezoid top width); h = depth (default 0.75 d). */
export function sectionOf(seg, shrink = 0) {
  const shape = seg.shape || 'round';
  let A, P, a, b;
  if (isRound(shape)) {
    const r = Math.max(seg.d / 2 - shrink, 1e-6); A = Math.PI * r * r; P = 2 * Math.PI * r; a = 0.25; b = 0.75;
  } else if (shape === 'half-round' || shape === 'halfround') {
    const r = Math.max(seg.d / 2 - shrink, 1e-6); A = Math.PI * r * r / 2; P = Math.PI * r + 2 * r; a = 0.2465; b = 0.7385;   // semicircle: Po = 63.1
  } else {
    let w, h;
    if (shape === 'trapezoid') {
      const depth = seg.h || 0.75 * seg.d, draft = Math.tan((seg.draft === undefined ? 5 : seg.draft) * Math.PI / 180), bot = seg.d - 2 * depth * draft;
      const area = 0.5 * (seg.d + bot) * depth, per = seg.d + bot + 2 * depth / Math.cos(Math.atan(draft));
      // equal-area, equal-perimeter rectangle; shrink removes a frozen layer from the whole boundary
      const A0 = Math.max(area - per * shrink, 1e-12), P0 = Math.max(per - 8 * shrink, 1e-6);
      const disc = P0 * P0 / 4 - 4 * A0;
      if (disc >= 0) { h = (P0 / 2 - Math.sqrt(disc)) / 2; w = A0 / h; } else { h = w = Math.sqrt(A0); }
    } else { w = Math.max(seg.d - 2 * shrink, 1e-6); h = Math.max((seg.h || seg.d) - 2 * shrink, 1e-6); }
    A = w * h; P = 2 * (w + h);
    const r = Math.min(w, h) / Math.max(w, h), ab = poiseuilleRect(r) / 64, af = 0.2385 + (1 / 3 - 0.2385) * (1 - r) ** 3;
    a = ab * af; b = ab * (1 - af);
  }
  return { A, P, Dh: 4 * A / P, a, b };
}

/** Frozen layer thickness [m] after time t at a cold wall: semi-infinite solid, no latent heat; T(z) = Tw + (T0 - Tw) erf(z / 2 sqrt(alpha t)) = Tfreeze. */
export function frozenLayer(mat, T0, Tw, t) {
  if (!(t > 0) || !(T0 > Tw) || mat.noFlowT >= T0) return 0;
  const alpha = kAt(mat, mat.noFlowT) / (density(mat, mat.noFlowT, 0) * cpAt(mat, mat.noFlowT));
  const x = (mat.noFlowT - Tw) / (T0 - Tw);
  if (x <= 0) return 0;
  return 2 * Math.sqrt(alpha * t) * erfinv(Math.min(x, 0.999999));
}
function erf(x) {                                          // Abramowitz and Stegun 7.1.26, refined by one Newton step of the series for small x is not needed here
  const s = Math.sign(x); x = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * x), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return s * y;
}
function erfinv(y) {
  const w = -Math.log((1 - y) * (1 + y)), p = 2 / (Math.PI * 0.147) - w / 2;
  let x = Math.sqrt(Math.sqrt(p * p + w / 0.147) - p);
  for (let i = 0; i < 4; i++) x -= (erf(x) - y) / (2 / Math.sqrt(Math.PI) * Math.exp(-x * x));
  return x;
}

// 16-point Gauss-Legendre on [0, 1]
const GLX = [0.0052995325, 0.0277124885, 0.0671843988, 0.1222977958, 0.1910618778, 0.2709916112, 0.3591982246, 0.4524937451, 0.5475062549, 0.6408017754, 0.7290083888, 0.8089381222, 0.8777022042, 0.9328156012, 0.9722875115, 0.9947004675];
const GLW = [0.0135762297, 0.0311267619, 0.0475792558, 0.0623144857, 0.0747979944, 0.0845782597, 0.0913017075, 0.0947253052, 0.0947253052, 0.0913017075, 0.0845782597, 0.0747979944, 0.0623144857, 0.0475792558, 0.0311267619, 0.0135762297];

/**
 * Exact wall stress of a circular tube from the apparent shear rate ga = 4Q/(pi R^3) = 8V/D, any generalized Newtonian law (Weissenberg-Rabinowitsch):
 * ga = (4 / tau^3) integral_0^tau s^2 gdot(s) ds, solved for tau by Newton (d ga / d tau = -3 ga / tau + 4 gdot(tau) / tau).
 */
function tubeStress(mat, T, P, model, ga) {
  const gdot = (s) => shearRateFromStress(mat, T, P, s, model);
  const fn = (tau) => { let s = 0; for (let i = 0; i < 16; i++) { const x = GLX[i] * tau; s += GLW[i] * x * x * gdot(x); } return 4 * s * tau / (tau ** 3); };
  let tau = viscosity(mat, T, ga, P, model) * ga;                    // start: apparent viscosity at the apparent rate
  for (let it = 0; it < 60; it++) {
    const F = fn(tau), dF = -3 * F / tau + 4 * gdot(tau) / tau, nt = tau - (F - ga) / dF;
    const nn = nt > 0 ? nt : tau / 2;
    if (Math.abs(nn - tau) < 1e-12 * tau) { tau = nn; break; }
    tau = nn;
  }
  return tau;
}

/** Pressure drop of one segment at volume flow Q [m3/s] and melt temperature T [K]. opts: model, P, frozen {time, Tw} (cold runner). */
export function segmentDrop(seg, Q, mat, T, opts = {}) {
  const L = seg.length !== undefined ? seg.length : Math.hypot(seg.b[0] - seg.a[0], seg.b[1] - seg.a[1], seg.b[2] - seg.a[2]);
  let shrink = 0;
  if (opts.frozen && !seg.hot && seg.type !== 'hot' && Q > 0) {
    const s0 = sectionOf(seg), tres = s0.A * L / Q;
    shrink = Math.min(frozenLayer(mat, T, opts.frozen.Tw, Math.min(tres, opts.frozen.time || tres)), 0.45 * seg.d);
  }
  const sec = sectionOf(seg, shrink), V = Q / sec.A, ga = 8 * V / sec.Dh, model = opts.model || 'crossWLF', P = opts.P || 0;
  // n' = dln(tau_w)/dln(ga) from the exact tube curve; Kozicki and Hsu shape constants carry it to other sections (exact for the circle)
  const tt = tubeStress(mat, T, P, model, ga), t2 = tubeStress(mat, T, P, model, ga * 1.02), np = Math.min(1.2, Math.max(0.05, Math.log(t2 / tt) / Math.log(1.02)));
  const gw = ((sec.a + sec.b * np) / np) * ga, tau = isRound(seg.shape || 'round') ? tt : viscosity(mat, T, gw, P, model) * gw;
  const dp = 4 * tau * L / sec.Dh;
  return { dp, gammaW: isRound(seg.shape || 'round') ? ((0.25 + 0.75 * np) / np) * ga : gw, tauW: tau, velocity: V, length: L, area: sec.A, Dh: sec.Dh, nEff: np, frozen: shrink, volume: sec.A * L, residence: Q > 0 ? sec.A * L / Q : 0, etaW: tau / gw };
}

// ----------------------------------------------------------------- network

const keyOf = (p) => Math.round(p[0] / T_TOL) + ',' + Math.round(p[1] / T_TOL) + ',' + Math.round(p[2] / T_TOL);

/** Synthetic layout from the placeholder entry { cavities, layout, d, shape } (zero-length): balanced H tree, natural (in-line manifold), or radial star. */
function synthLayout(spec, pitch, hot) {
  const c = Math.max(1, spec.cavities | 0), segs = [], base = { d: spec.d, shape: spec.shape || 'round', type: hot ? 'hot' : 'cold' };
  const layout = spec.layout === 'naturel' ? 'natural' : spec.layout;
  if (layout === 'natural') {
    // main runner along x, a tap to each cavity alternating sides
    for (let i = 0; i < c; i++) { const x = pitch * (Math.floor(i / 2) + 1); segs.push({ ...base, a: [pitch * Math.floor(i / 2), 0, 0], b: [x, 0, 0] }); }
    const out = [], seen = new Set();
    for (let i = 0; i < c; i++) { const x = pitch * (Math.floor(i / 2) + 1), side = i % 2 ? -1 : 1; out.push({ ...base, a: [x, 0, 0], b: [x, side * pitch * 0.5, 0], tap: true, d: spec.d * 0.8 }); }
    const main = []; for (let k = 0; k < Math.ceil(c / 2); k++) main.push({ ...base, a: [pitch * k, 0, 0], b: [pitch * (k + 1), 0, 0] });
    return [...main, ...out];
  }
  if (layout === 'radial' || layout === 'star') {
    for (let i = 0; i < c; i++) { const ang = 2 * Math.PI * i / c; segs.push({ ...base, a: [0, 0, 0], b: [pitch * Math.cos(ang), pitch * Math.sin(ang), 0] }); }
    return segs;
  }
  // balanced: recursive halving, alternating x and y
  const rec = (n, o, level, scale) => {
    if (n <= 1) return;
    const n1 = Math.ceil(n / 2), n2 = n - n1, ax = level % 2 ? [0, 1, 0] : [1, 0, 0], off = scale;
    for (const [m, sgn] of [[n1, -1], [n2, 1]]) {
      if (m < 1) continue;
      const q = [o[0] + sgn * ax[0] * off, o[1] + sgn * ax[1] * off, o[2]];
      segs.push({ ...base, a: o.slice(), b: q, d: m > 1 ? spec.d : spec.d * 0.8 });
      rec(m, q, level + 1, scale / 2);
    }
  };
  if (c === 1) segs.push({ ...base, a: [0, 0, 0], b: [pitch, 0, 0] }); else rec(c, [0, 0, 0], 0, pitch * Math.pow(2, Math.ceil(Math.log2(c)) - 1) / 2);
  return segs;
}

/** Build the tree. Returns { nodes: [{p, parentSeg, children:[segIndex]}], segs: [{seg, from, to, length}], leaves: [node], root }. */
export function buildNetwork(job) {
  let list = (job.runners || []).slice();
  if (list.length === 1 && list[0].cavities > 1 && Math.hypot(list[0].b[0] - list[0].a[0], list[0].b[1] - list[0].a[1], list[0].b[2] - list[0].a[2]) === 0) {
    let pitch = 0.06;
    if (job.shell && job.shell.nodes) { const X = job.shell.nodes; let lo = [Infinity, Infinity], hi = [-Infinity, -Infinity]; for (let i = 0; i < X.length / 3; i++) for (let d = 0; d < 2; d++) { lo[d] = Math.min(lo[d], X[3 * i + d]); hi[d] = Math.max(hi[d], X[3 * i + d]); } pitch = 1.4 * Math.max(hi[0] - lo[0], hi[1] - lo[1], 0.02); }
    list = synthLayout(list[0], pitch, job.runnerKind === 'hot' || list[0].type === 'hot');
  }
  list = list.filter((s) => Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]) > 0 || s.length > 0);
  if (!list.length) return null;
  const idx = new Map(), nodes = [];
  const nid = (p) => { const k = keyOf(p); if (!idx.has(k)) { idx.set(k, nodes.length); nodes.push({ p: p.slice(), adj: [] }); } return idx.get(k); };
  const raw = list.map((s, i) => { const a = nid(s.a), b = nid(s.b); nodes[a].adj.push({ seg: i, other: b }); nodes[b].adj.push({ seg: i, other: a }); return { seg: s, a, b }; });
  let root = 0;
  const sp = job.sprue || job.runnerRoot;
  if (sp) { let bd = Infinity; nodes.forEach((n, i) => { const d = Math.hypot(n.p[0] - sp[0], n.p[1] - sp[1], n.p[2] - sp[2]); if (d < bd) { bd = d; root = i; } }); }
  const segs = [], seen = new Uint8Array(nodes.length), q = [root]; seen[root] = 1; nodes[root].parentSeg = -1; nodes[root].children = [];
  for (let h = 0; h < q.length; h++) {
    const u = q[h];
    for (const e of nodes[u].adj) {
      if (seen[e.other]) continue;
      seen[e.other] = 1;
      const r = raw[e.seg], s = r.seg, L = s.length !== undefined ? s.length : Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]);
      segs.push({ seg: s, from: u, to: e.other, length: L, source: e.seg }); nodes[e.other].parentSeg = segs.length - 1; nodes[e.other].children = []; nodes[u].children.push(segs.length - 1);
      q.push(e.other);
    }
  }
  const leaves = []; nodes.forEach((n, i) => { if (seen[i] && n.children && n.children.length === 0 && i !== root) leaves.push(i); });
  return { nodes, segs, leaves, root, unreachable: nodes.length - q.length };
}

/** Attach a gate segment (round, diameter gate.diameter, land length) to each leaf: gates are matched to leaves by distance, one each. Returns per-leaf gate info. */
function leafGates(net, job) {
  const gates = job.gates || [], used = new Set(), out = [];
  const pos = (g) => g.pos || (job.shell ? [job.shell.nodes[3 * g.nodeIndex], job.shell.nodes[3 * g.nodeIndex + 1], job.shell.nodes[3 * g.nodeIndex + 2]] : [0, 0, 0]);
  for (const lf of net.leaves) {
    let bj = -1, bd = Infinity;
    gates.forEach((g, j) => { if (used.has(j) && gates.length >= net.leaves.length) return; const p = pos(g), d = Math.hypot(p[0] - net.nodes[lf].p[0], p[1] - net.nodes[lf].p[1], p[2] - net.nodes[lf].p[2]); if (d < bd) { bd = d; bj = j; } });
    if (bj >= 0) used.add(bj);
    const g = bj >= 0 ? gates[bj] : null;
    out.push({ node: lf, gateIndex: bj, gate: g, seg: g && g.diameter > 0 ? { d: g.diameter, shape: 'round', length: g.land || Math.max(1e-3, g.diameter), hot: g.kind === 'valve' } : null });
  }
  return out;
}

/** Flows with equal pressure at every leaf. loads[i] = constant extra pressure at leaf i. Returns segment flows, leaf flows and path pressure drops. */
export function solveNetwork(net, Qtot, mat, T, opts = {}, gateSegs = null) {
  const nl = net.leaves.length, segFlow = new Float64Array(net.segs.length), leafQ = new Float64Array(nl).fill(Qtot / nl), leafDp = new Float64Array(nl);
  const leafOf = new Map(net.leaves.map((n, i) => [n, i]));
  // leaves below each segment
  const below = net.segs.map(() => []);
  net.leaves.forEach((n, i) => { for (let s = net.nodes[n].parentSeg; s >= 0; s = net.nodes[net.segs[s].from].parentSeg) below[s].push(i); });
  if (opts.initial) opts.initial.forEach((v, i) => { leafQ[i] = v; });
  const segDp = new Float64Array(net.segs.length), info = new Array(net.segs.length);
  let iters = 0, spread = 0;
  for (; iters < 400; iters++) {
    for (let s = 0; s < net.segs.length; s++) { let f = 0; for (const i of below[s]) f += leafQ[i]; segFlow[s] = f; const r = segmentDrop(net.segs[s].seg, f, mat, T, opts); segDp[s] = r.dp; info[s] = r; }
    let mean = 0;
    for (let i = 0; i < nl; i++) {
      let d = 0; for (let s = net.nodes[net.leaves[i]].parentSeg; s >= 0; s = net.nodes[net.segs[s].from].parentSeg) d += segDp[s];
      const gs = gateSegs && gateSegs[i].seg; if (gs) d += segmentDrop(gs, leafQ[i], mat, T, { ...opts, frozen: null }).dp;
      leafDp[i] = d + (opts.loads ? opts.loads[i] || 0 : 0); mean += leafDp[i] / nl;
    }
    spread = 0; for (let i = 0; i < nl; i++) spread = Math.max(spread, Math.abs(leafDp[i] - mean) / (mean || 1));
    if (spread < 1e-9) break;
    let sum = 0;
    for (let i = 0; i < nl; i++) { leafQ[i] *= Math.pow(mean / leafDp[i], 0.45); sum += leafQ[i]; }
    for (let i = 0; i < nl; i++) leafQ[i] *= Qtot / sum;
  }
  return { segFlow, leafQ, leafDp, segDp, info, iterations: iters, spread, below };
}

/** Pressure drop sprue-to-gate-node at total flow Q [Pa]; 0 when the job has no runner. */
export function networkDrop(job, Q, mat, T, opts = {}) {
  const net = buildNetwork(job); if (!net) return 0;
  const r = solveNetwork(net, Q, mat, T, opts, leafGates(net, job)); let m = 0; for (const v of r.leafDp) m += v / r.leafDp.length; return m;
}

/**
 * Size the segments that serve ONE leaf so every cavity fills in the same time: target leaf flow = Qtot V_i / sum V. Flow at equal pressure scales as
 * d^(3 + 1/n) (circular duct, power law), so d <- d (qTarget over q) to the power 1/(3+1/n). Shared (trunk) segments are not changed.
 */
export function balanceRunners(net, Qtot, mat, T, volumes, opts = {}, gateSegs = null) {
  const nl = net.leaves.length, V = volumes && volumes.length === nl ? volumes : new Array(nl).fill(1), Vs = V.reduce((a, b) => a + b, 0);
  const imb = (r) => { const t = Array.from(r.leafQ, (q, i) => V[i] / q), m = t.reduce((a, b) => a + b, 0) / nl; return { fillTime: (Math.max(...t) - Math.min(...t)) / m, flow: (Math.max(...r.leafQ) - Math.min(...r.leafQ)) / (Qtot / nl) }; };
  let r = solveNetwork(net, Qtot, mat, T, opts, gateSegs);
  const before = { ...imb(r), leafQ: Array.from(r.leafQ) }, orig = net.segs.map((s) => ({ d: s.seg.d, h: s.seg.h }));
  const priv = net.segs.map((s, k) => (r.below[k].length === 1 ? r.below[k][0] : -1));
  if (!priv.some((p) => p >= 0)) return { sizing: [], before, after: before, converged: true, note: 'no segment serves a single cavity' };
  let it = 0;
  for (; it < 60; it++) {
    const m = imb(r); if (m.fillTime < 1e-4) break;
    net.segs.forEach((s, k) => {
      const i = priv[k]; if (i < 0) return;
      const target = Qtot * V[i] / Vs, ratio = target / r.leafQ[i], n = Math.max(0.15, r.info[k].nEff || 0.4), expn = 1 / (3 + 1 / n);
      const f = Math.min(1.25, Math.max(0.8, Math.pow(ratio, expn * 0.8)));
      const lim = [0.4 * orig[k].d, 2.5 * orig[k].d];
      const nd = Math.min(lim[1], Math.max(lim[0], s.seg.d * f)); const g = nd / s.seg.d;
      s.seg = { ...s.seg, d: nd, ...(s.seg.h ? { h: s.seg.h * g } : {}) };
    });
    r = solveNetwork(net, Qtot, mat, T, { ...opts, initial: Array.from(r.leafQ) }, gateSegs);
  }
  const after = { ...imb(r), leafQ: Array.from(r.leafQ) };
  const sizing = []; net.segs.forEach((s, k) => { if (priv[k] >= 0 && Math.abs(s.seg.d - orig[k].d) > 1e-9) sizing.push({ segment: s.source, leaf: priv[k], dOld: orig[k].d, dNew: s.seg.d }); });
  return { sizing, before, after, iterations: it, converged: after.fillTime < 1e-3 };
}

const nodeVolume = (shell) => { let v = 0; for (let i = 0; i < shell.thickness.length; i++) v += shell.thickness[i] * shell.area[i]; return v; };

export function run(job, onProgress) {
  const tick = typeof onProgress === 'function' ? onProgress : () => {};
  const warnings = [], mat = job.material;
  const net = buildNetwork(job);
  if (!net) return { runner: { segments: [], leaves: [], summary: { noRunner: true } }, warnings };
  const proc = job.process, T = proc.meltT, nl = net.leaves.length, vPart = job.shell ? nodeVolume(job.shell) : 1e-6;
  const solver = (job.solver && job.solver.runner) || {};
  const Q = (proc.flowRate || (proc.fillTime ? vPart / proc.fillTime : 1e-5)) * nl;            // one cavity per leaf
  const model = (job.solver && job.solver.physics && job.solver.physics.viscosityModel) || 'crossWLF';
  const cold = solver.cold !== false, opts = { model, frozen: cold ? { Tw: proc.moldT, time: proc.fillTime || vPart * nl / Q } : null };
  const gates = leafGates(net, job);
  tick({ fraction: 0.1, text: 'runner flows' });
  const volumes = new Array(nl).fill(vPart);
  const r = solveNetwork(net, Q, mat, T, opts, gates);
  const segments = net.segs.map((s, k) => { const i = r.info[k]; return { id: s.source, shape: s.seg.shape || 'round', d: s.seg.d, length: s.length, hot: !!(s.seg.hot || s.seg.type === 'hot'), flow: r.segFlow[k], velocity: i.velocity, shearRateWall: i.gammaW, shearStressWall: i.tauW, dp: i.dp, frozenLayer: i.frozen, volume: i.volume, residence: i.residence, adiabaticRise: i.dp / (density(mat, T, 0) * cpAt(mat, T)), leaves: r.below[k].length }; });
  const leaves = net.leaves.map((n, i) => ({ node: n, gateIndex: gates[i].gateIndex, flow: r.leafQ[i], share: r.leafQ[i] / Q, dp: r.leafDp[i], fillTime: volumes[i] / r.leafQ[i] }));
  const mean = leaves.reduce((a, l) => a + l.fillTime, 0) / nl;
  const imbalance = { fillTime: (Math.max(...leaves.map((l) => l.fillTime)) - Math.min(...leaves.map((l) => l.fillTime))) / mean, flow: (Math.max(...r.leafQ) - Math.min(...r.leafQ)) * nl / Q, pressure: r.spread };
  const rv = segments.reduce((a, s) => a + s.volume, 0), trunk = r.leafDp.reduce((a, b) => a + b, 0) / nl;
  // the shape the panel's balance table reads: one row per cavity branch, and one number for the imbalance (fill-time spread over the mean)
  const branches = net.leaves.map((n, i) => ({ id: i + 1, d: net.segs[net.nodes[n].parentSeg].seg.d, dp: r.leafDp[i], fillTime: leaves[i].fillTime, flow: r.leafQ[i] }));
  const out = { segments, leaves, branches, imbalance: imbalance.fillTime, summary: { totalFlow: Q, inletDrop: trunk, runnerVolume: rv, cavities: nl, imbalance, scrapFraction: rv / (rv + nl * vPart), converged: r.spread < 1e-6, iterations: r.iterations, frozenModel: cold } };
  if (imbalance.fillTime > 0.05) warnings.push({ code: 'runner_imbalance', severity: 'warn', text: 'Cavities fill ' + (100 * imbalance.fillTime).toFixed(0) + ' % apart in time (max-min over mean); balance the runner.' });
  if (segments.some((s) => s.shearRateWall > 5e4)) warnings.push({ code: 'runner_shear', severity: 'warn', text: 'Runner wall shear rate above 50 000 1/s: enlarge the runner.' });
  if (solver.balance || job.balance) {
    tick({ fraction: 0.5, text: 'balancing' });
    const net2 = buildNetwork(job), b = balanceRunners(net2, Q, mat, T, volumes, opts, leafGates(net2, job));
    out.balance = { ...b, advice: b.sizing.map((s) => 'Runner segment ' + s.segment + ': ' + (s.dOld * 1e3).toFixed(2) + ' mm -> ' + (s.dNew * 1e3).toFixed(2) + ' mm') };
  }
  tick({ fraction: 1, text: 'runner' });
  return { runner: out, warnings };
}
