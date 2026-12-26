/* SPDX-License-Identifier: Apache-2.0 */
/**
 * doe.js - design of experiments, parametric sweeps, response-surface fit, optimizer and Pareto output (lane E3). Float64, deterministic
 * (a seeded generator), DOM-free. Jobs are plain data, so the UI can hand them to Web Workers (`chunk`) and merge the answers.
 *
 *   Designs (coded units -1..+1, decoded to the factor ranges): full factorial (Box, Hunter and Hunter), Latin hypercube (McKay, Beckman,
 *   Conover 1979; optional maximin sweeps), central composite (Box and Wilson 1951: 2^k corners, 2k axial points at +-alpha, center runs;
 *   alpha = rotatable (2^k)^(1/4), face-centered 1, or inscribed).
 *   Response surface: full quadratic least squares (normal equations, partial pivoting) in coded units, R2 / adjusted R2 / RMSE.
 *   Optimizer: bounded Nelder-Mead (1965; bounds by projection) with deterministic multi-start.
 *   Pareto: non-dominated set and ranks for any mix of minimize / maximize objectives.
 *
 * Exports: rng, fullFactorial, latinHypercube, centralComposite, design, decode, setPath, makeJobs, chunk, runJobs, runJobsAsync, sweep,
 *          fitQuadratic, nelderMead, optimizeModel, optimizeFunction, pareto, desirability, run
 */

/** Seeded generator (mulberry32). */
export function rng(seed = 1) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** factors = [{ name, path?, min, max, levels? }]. Coded -> actual. */
export function decode(factors, coded) { return factors.map((f, i) => f.min + (coded[i] + 1) / 2 * (f.max - f.min)); }
export function encode(factors, x) { return factors.map((f, i) => 2 * (x[i] - f.min) / (f.max - f.min) - 1); }

/** Full factorial: levels per factor (>= 2, default 2); coded points evenly spaced in -1..1. */
export function fullFactorial(factors) {
  const lv = factors.map((f) => Math.max(2, f.levels || 2)), pts = []; const idx = new Array(factors.length).fill(0);
  for (;;) {
    pts.push(idx.map((j, i) => -1 + 2 * j / (lv[i] - 1)));
    let d = factors.length - 1;
    while (d >= 0 && ++idx[d] === lv[d]) { idx[d] = 0; d--; }
    if (d < 0) break;
  }
  return pts;
}

/** Latin hypercube of n points in k dimensions: one point per stratum in every dimension; `sweeps` maximin improvement swaps. */
export function latinHypercube(n, k, seed = 1, o = {}) {
  const r = rng(seed), jitter = o.jitter !== false;
  const make = () => {
    const cols = [];
    for (let d = 0; d < k; d++) {
      const perm = Array.from({ length: n }, (_, i) => i);
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
      cols.push(perm.map((p) => (p + (jitter ? r() : 0.5)) / n));
    }
    return Array.from({ length: n }, (_, i) => cols.map((c) => 2 * c[i] - 1));
  };
  const minDist = (P) => { let m = Infinity; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { let s = 0; for (let d = 0; d < k; d++) s += (P[i][d] - P[j][d]) ** 2; if (s < m) m = s; } return m; };
  let best = make(), bd = minDist(best);
  for (let s = 0; s < (o.sweeps || 0); s++) { const c = make(), d = minDist(c); if (d > bd) { best = c; bd = d; } }
  return best;
}

/** Central composite design in coded units. kind = 'rotatable' | 'face' | 'inscribed'. */
export function centralComposite(k, o = {}) {
  const kind = o.kind || 'rotatable', center = o.center != null ? o.center : 3;
  let alpha = kind === 'face' ? 1 : Math.pow(2 ** k, 0.25);
  const pts = [];
  const cube = fullFactorial(Array.from({ length: k }, () => ({ levels: 2 })));
  const scale = kind === 'inscribed' ? 1 / alpha : 1;
  for (const c of cube) pts.push(c.map((v) => v * scale));
  if (kind === 'inscribed') alpha = 1; else alpha = alpha;
  for (let d = 0; d < k; d++) for (const s of [-1, 1]) { const p = new Array(k).fill(0); p[d] = s * alpha; pts.push(p); }
  for (let c = 0; c < center; c++) pts.push(new Array(k).fill(0));
  return pts;
}

/** Build a labeled design: type 'factorial' | 'lhs' | 'ccd'. Returns [{ id, coded, x }]. */
export function design(type, factors, o = {}) {
  const k = factors.length;
  let coded;
  if (type === 'factorial') coded = fullFactorial(factors);
  else if (type === 'lhs') coded = latinHypercube(o.n || 10 * k, k, o.seed || 1, o);
  else if (type === 'ccd') coded = centralComposite(k, o);
  else throw new Error('doe.design: unknown type ' + type);
  return coded.map((c, i) => ({ id: type + '-' + i, coded: c, x: decode(factors, c) }));
}

/** Set a dotted path in a plain object (creates missing levels). */
export function setPath(obj, path, v) { const p = path.split('.'); let o = obj; for (let i = 0; i < p.length - 1; i++) { if (o[p[i]] == null) o[p[i]] = {}; o = o[p[i]]; } o[p[p.length - 1]] = v; return obj; }

/** Parallel-ready job list: [{ id, params {name: value}, job }]. Typed arrays in the base job are copied (structured clone friendly). */
export function makeJobs(baseJob, factors, points) {
  const clone = (x) => (x instanceof Float64Array || x instanceof Uint32Array || x instanceof Uint16Array ? x.slice() : Array.isArray(x) ? x.map(clone) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, clone(v)])) : x);
  return points.map((pt, i) => {
    const job = clone(baseJob), params = {};
    factors.forEach((f, d) => { params[f.name] = pt.x[d]; if (f.path) setPath(job, f.path, pt.x[d]); });
    return { id: pt.id || 'job-' + i, params, coded: pt.coded, job };
  });
}

/** Split a job list into n near-equal chunks for n workers (keeps order). */
export function chunk(jobs, n) { const out = Array.from({ length: Math.max(1, n) }, () => []); jobs.forEach((j, i) => out[i % out.length].push(j)); return out; }

/** Run all jobs with evaluate(job) -> { key: number, ... } (sequential). Returns [{ id, params, coded, response }]. */
export function runJobs(jobs, evaluate, onProgress) {
  return jobs.map((j, i) => { const response = evaluate(j.job, j.params); if (onProgress) onProgress({ stage: 'doe', frac: (i + 1) / jobs.length, id: j.id }); return { id: j.id, params: j.params, coded: j.coded, response }; });
}
/** Same with a concurrency limit; evaluate may return a promise (a worker call). Result order = job order. */
export async function runJobsAsync(jobs, evaluate, o = {}) {
  const res = new Array(jobs.length), lim = o.concurrency || 4; let next = 0, done = 0;
  const lane = async () => { for (;;) { const i = next++; if (i >= jobs.length) return; const j = jobs[i]; res[i] = { id: j.id, params: j.params, coded: j.coded, response: await evaluate(j.job, j.params) }; if (o.onProgress) o.onProgress({ stage: 'doe', frac: ++done / jobs.length, id: j.id }); } };
  await Promise.all(Array.from({ length: Math.min(lim, jobs.length) }, lane));
  return res;
}

/** One-factor parametric sweep: n values from min to max of factor f (index into factors) with the others at `base` actual values. */
export function sweep(factors, fIndex, n, base) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const x = factors.map((f, d) => (base ? base[d] : (f.min + f.max) / 2));
    x[fIndex] = factors[fIndex].min + (factors[fIndex].max - factors[fIndex].min) * (n > 1 ? i / (n - 1) : 0.5);
    pts.push({ id: 'sweep-' + factors[fIndex].name + '-' + i, coded: encode(factors, x), x });
  }
  return pts;
}

/* ---------------- response surface ---------------- */

function solve(A, b) {
  const n = b.length, a = A.map((r, i) => r.concat([b[i]]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r;
    if (Math.abs(a[p][c]) < 1e-14) throw new Error('doe.fitQuadratic: the design cannot fit this model (singular)');
    [a[c], a[p]] = [a[p], a[c]];
    for (let r = c + 1; r < n; r++) { const f = a[r][c] / a[c][c]; for (let k = c; k <= n; k++) a[r][k] -= f * a[c][k]; }
  }
  const x = new Array(n);
  for (let i = n - 1; i >= 0; i--) { let s = a[i][n]; for (let j = i + 1; j < n; j++) s -= a[i][j] * x[j]; x[i] = s / a[i][i]; }
  return x;
}

/** Terms of a full quadratic in k variables: 1, x_i, x_i x_j (i < j), x_i^2. */
export function quadTerms(k) { const t = [{ kind: 'c' }]; for (let i = 0; i < k; i++) t.push({ kind: 'l', i }); for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) t.push({ kind: 'x', i, j }); for (let i = 0; i < k; i++) t.push({ kind: 'q', i }); return t; }
const termVal = (t, x) => (t.kind === 'c' ? 1 : t.kind === 'l' ? x[t.i] : t.kind === 'x' ? x[t.i] * x[t.j] : x[t.i] * x[t.i]);

/** Fit y ~ full quadratic in coded x (arrays of coded points). Returns { coef, terms, predict(codedX), gradient(codedX), r2, adjR2, rmse, n, p }. */
export function fitQuadratic(X, y) {
  const k = X[0].length, terms = quadTerms(k), p = terms.length, n = y.length;
  if (n < p) throw new Error('doe.fitQuadratic: need at least ' + p + ' runs for ' + k + ' factors, got ' + n);
  const F = X.map((x) => terms.map((t) => termVal(t, x)));
  const A = Array.from({ length: p }, () => new Array(p).fill(0)), b = new Array(p).fill(0);
  for (let r = 0; r < n; r++) for (let i = 0; i < p; i++) { b[i] += F[r][i] * y[r]; for (let j = 0; j < p; j++) A[i][j] += F[r][i] * F[r][j]; }
  const coef = solve(A, b), predict = (x) => terms.reduce((s, t, i) => s + coef[i] * termVal(t, x), 0);
  let ym = 0; for (const v of y) ym += v; ym /= n;
  let sse = 0, sst = 0; for (let r = 0; r < n; r++) { sse += (y[r] - predict(X[r])) ** 2; sst += (y[r] - ym) ** 2; }
  const r2 = sst > 0 ? 1 - sse / sst : 1, dof = n - p, adj = dof > 0 && sst > 0 ? 1 - (sse / dof) / (sst / (n - 1)) : r2;
  const gradient = (x) => { const g = new Array(k).fill(0); terms.forEach((t, i) => { if (t.kind === 'l') g[t.i] += coef[i]; else if (t.kind === 'x') { g[t.i] += coef[i] * x[t.j]; g[t.j] += coef[i] * x[t.i]; } else if (t.kind === 'q') g[t.i] += 2 * coef[i] * x[t.i]; }); return g; };
  return { coef, terms, predict, gradient, r2, adjR2: adj, rmse: Math.sqrt(sse / Math.max(1, n)), n, p };
}

/* ---------------- optimizer ---------------- */

/** Bounded Nelder-Mead (projection onto [lower, upper]). Minimizes f. Returns { x, f, iterations, evaluations, converged }. */
export function nelderMead(f, x0, o = {}) {
  const k = x0.length, lo = o.lower || x0.map(() => -Infinity), hi = o.upper || x0.map(() => Infinity), tol = o.tol || 1e-10, maxIter = o.maxIter || 400 * k;
  const clamp = (x) => x.map((v, i) => Math.min(hi[i], Math.max(lo[i], v)));
  let evals = 0; const F = (x) => { evals++; return f(x); };
  const step = o.step || x0.map((v, i) => (isFinite(hi[i] - lo[i]) ? 0.2 * (hi[i] - lo[i]) : Math.max(0.1 * Math.abs(v), 0.1)));
  let S = [clamp(x0)]; for (let i = 0; i < k; i++) { const p = x0.slice(); p[i] += step[i]; if (p[i] > hi[i]) p[i] = x0[i] - step[i]; S.push(clamp(p)); }
  let fv = S.map(F), it = 0, converged = false;
  while (it++ < maxIter) {
    const ord = fv.map((v, i) => i).sort((a, b) => fv[a] - fv[b]); S = ord.map((i) => S[i]); fv = ord.map((i) => fv[i]);
    if (Math.abs(fv[k] - fv[0]) <= tol * (1 + Math.abs(fv[0]))) { let sz = 0; for (let i = 1; i <= k; i++) for (let d = 0; d < k; d++) sz = Math.max(sz, Math.abs(S[i][d] - S[0][d])); if (sz < 1e-8) { converged = true; break; } }
    const cen = new Array(k).fill(0); for (let i = 0; i < k; i++) for (let d = 0; d < k; d++) cen[d] += S[i][d] / k;
    const at = (c) => clamp(cen.map((v, d) => v + c * (S[k][d] - v)));
    const xr = at(-1), fr = F(xr);
    if (fr < fv[0]) { const xe = at(-2), fe = F(xe); if (fe < fr) { S[k] = xe; fv[k] = fe; } else { S[k] = xr; fv[k] = fr; } }
    else if (fr < fv[k - 1]) { S[k] = xr; fv[k] = fr; }
    else {
      const xc = fr < fv[k] ? at(-0.5) : at(0.5), fc = F(xc);
      if (fc < Math.min(fr, fv[k])) { S[k] = xc; fv[k] = fc; }
      else for (let i = 1; i <= k; i++) { S[i] = clamp(S[i].map((v, d) => S[0][d] + 0.5 * (v - S[0][d]))); fv[i] = F(S[i]); }
    }
  }
  let b = 0; for (let i = 1; i <= k; i++) if (fv[i] < fv[b]) b = i;
  return { x: S[b], f: fv[b], iterations: it, evaluations: evals, converged };
}

/** Multi-start Nelder-Mead on f over a box; starts: center, corners-ish, then seeded random points. */
export function optimizeFunction(f, lower, upper, o = {}) {
  const k = lower.length, r = rng(o.seed || 7), starts = [lower.map((l, i) => (l + upper[i]) / 2)];
  for (let s = 0; s < (o.starts || 8); s++) starts.push(lower.map((l, i) => l + r() * (upper[i] - l)));
  let best = null, evals = 0;
  for (const s of starts) { const res = nelderMead(f, s, { lower, upper, tol: o.tol, maxIter: o.maxIter }); evals += res.evaluations; if (!best || res.f < best.f) best = res; }
  return Object.assign(best, { evaluations: evals });
}

/** Optimize a fitted quadratic over the coded box; returns the best coded point and actual values. goal 'min' | 'max'. */
export function optimizeModel(model, factors, goal = 'min', o = {}) {
  const k = factors.length, sgn = goal === 'max' ? -1 : 1;
  const res = optimizeFunction((x) => sgn * model.predict(x), new Array(k).fill(-1), new Array(k).fill(1), o);
  return { coded: res.x, x: decode(factors, res.x), value: sgn * res.f, evaluations: res.evaluations };
}

/* ---------------- multi-objective ---------------- */

/** Non-dominated set. rows = [{ id, response }], objectives = [{ key, dir: 'min' | 'max' }]. Returns { front: [rows], ranks: [rank per row] } (rank 0 = Pareto front). */
export function pareto(rows, objectives) {
  const v = rows.map((r) => objectives.map((o) => (o.dir === 'max' ? -1 : 1) * r.response[o.key]));
  const dom = (a, b) => { let strict = false; for (let i = 0; i < a.length; i++) { if (a[i] > b[i]) return false; if (a[i] < b[i]) strict = true; } return strict; };
  const rank = new Array(rows.length).fill(-1); let left = rows.length, level = 0;
  while (left > 0) {
    const cur = [];
    for (let i = 0; i < rows.length; i++) { if (rank[i] >= 0) continue; let d = false; for (let j = 0; j < rows.length; j++) if (rank[j] < 0 && j !== i && dom(v[j], v[i])) { d = true; break; } if (!d) cur.push(i); }
    cur.forEach((i) => { rank[i] = level; left--; }); level++;
  }
  return { front: rows.filter((_, i) => rank[i] === 0), ranks: rank };
}

/** Derringer-Suich desirability for one response: 'min' (low is good), 'max', or 'target'. */
export function desirability(y, lo, hi, goal = 'min', target = null, s = 1) {
  if (goal === 'min') return y <= lo ? 1 : y >= hi ? 0 : Math.pow((hi - y) / (hi - lo), s);
  if (goal === 'max') return y <= lo ? 0 : y >= hi ? 1 : Math.pow((y - lo) / (hi - lo), s);
  return y <= lo || y >= hi ? 0 : y <= target ? Math.pow((y - lo) / (target - lo), s) : Math.pow((hi - y) / (hi - target), s);
}

/**
 * run(job, onProgress): job.doe = { type, factors [{name, path, min, max, levels}], n, seed, objectives [{key, dir}], goal: {key, dir}, evaluate? }.
 * `evaluate(job, params) -> response {key: number}` is supplied by the host (the study runner executes the sequence); without it the call only
 * returns the planned job list (so a UI can send them to workers) and the design.
 */
export function run(job, onProgress) {
  const d = job.doe || {}, factors = d.factors || [], pts = design(d.type || 'ccd', factors, d), jobs = makeJobs(job, factors, pts);
  if (!d.evaluate) return { doe: { design: pts, jobs: jobs.map((j) => ({ id: j.id, params: j.params })), planned: jobs.length } };
  const rows = runJobs(jobs, d.evaluate, onProgress), out = { design: pts, rows, planned: jobs.length };
  if (d.goal) {
    const model = fitQuadratic(rows.map((r) => r.coded), rows.map((r) => r.response[d.goal.key]));
    out.model = { r2: model.r2, adjR2: model.adjR2, rmse: model.rmse, coef: model.coef };
    out.best = optimizeModel(model, factors, d.goal.dir || 'min');
  }
  if (d.objectives) out.pareto = pareto(rows, d.objectives);
  return { doe: out };
}
