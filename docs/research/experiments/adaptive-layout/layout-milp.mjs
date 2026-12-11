// layout-milp.mjs: the programmes, the MILP builder and the evaluator shared by e02 and e03.
// docs/research/research-adaptive-layout/layout-algorithms.md, sections 5 and 7.
// The solver is the library under evaluation (highs-js, MIT); it is NOT in the repository. Pass its path:
//   HIGHS=/path/to/node_modules/highs/build/highs.js node e02-solve-times.mjs
// Formulation (section 5.2 of the note): rooms are rectangles (x, y, w, h) inside a W x H rectangle;
// non-overlap by four binaries per pair (Meller et al. 1999 big-M form as Huchette et al. 2016 eq. 8 and
// Wu et al. 2018 eq. 2 state it); area by tangent cuts h >= (a / w_k)(2 - w / w_k), an outer approximation in the
// manner of Sherali et al. 2003; width bounds from the aspect ratio (Castillo et al. 2005 via Huchette, eq. 5);
// adjacency as shared-wall length s_ij rewarded by the REL weight (MATCH's objective, via Goetschalckx ch. 17);
// required pairs must touch with s >= door; forbidden pairs must stay apart by a gap; a small perimeter penalty
// keeps areas near their targets.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

export function loadHighs() {
  const p = process.env.HIGHS;
  if (!p) throw new Error('set HIGHS to the path of highs/build/highs.js');
  return require(p)();
}

// Muther SLP values (RMA capsule summary, 4th ed.): A 4, E 3, I 2, O 1, U 0, X -1. Here A is "required" (hard),
// E, I, O are rewarded per metre of shared wall, X is "forbidden" (hard).
export const W = { A: 4, E: 3, I: 2, O: 1 };

export const PROGRAMMES = {
  house8: {
    rooms: [['living', 28], ['kitchen', 12], ['dining', 12], ['entry', 6], ['bed1', 14], ['bed2', 11], ['bath', 6], ['store', 4]],
    rel: [['living', 'dining', 'A'], ['kitchen', 'dining', 'A'], ['entry', 'living', 'E'], ['bed1', 'bath', 'E'], ['bed2', 'bath', 'I'],
      ['kitchen', 'store', 'E'], ['entry', 'bath', 'O'], ['living', 'bed1', 'O'], ['living', 'bed2', 'O'], ['kitchen', 'bed1', 'X']],
    H: 8.5, fill: 0.9,
  },
  clinic12: {   // the 12-space clinic of research-program-to-plan/layout-methods.md section 4 (areas as there)
    rooms: [['reception', 30], ['waiting', 40], ['consult1', 14], ['consult2', 14], ['consult3', 14], ['consult4', 14], ['treatment', 20],
      ['staff', 18], ['office', 12], ['wc1', 5], ['wc2', 5], ['store', 8]],
    rel: [['waiting', 'reception', 'A'], ['waiting', 'consult1', 'E'], ['waiting', 'consult2', 'E'], ['waiting', 'consult3', 'E'], ['waiting', 'consult4', 'E'],
      ['waiting', 'wc1', 'I'], ['reception', 'office', 'I'], ['treatment', 'consult1', 'I'], ['treatment', 'consult2', 'I'], ['treatment', 'store', 'E'],
      ['staff', 'wc2', 'E'], ['staff', 'office', 'I'], ['reception', 'store', 'O'], ['waiting', 'staff', 'X'], ['wc1', 'treatment', 'X']],
    H: 12, fill: 0.9,
  },
  office20: {
    rooms: [['lobby', 36], ['reception', 12], ['off1', 18], ['off2', 18], ['off3', 18], ['off4', 18], ['off5', 18], ['off6', 18], ['meetL', 30], ['meetS', 15],
      ['kitchen', 14], ['wcm', 8], ['wcf', 8], ['store', 6], ['copy', 6], ['server', 6], ['director', 20], ['assist', 10], ['archive', 12], ['quiet', 8]],
    rel: [['lobby', 'reception', 'A'], ['director', 'assist', 'A'], ['lobby', 'meetL', 'E'], ['lobby', 'wcm', 'I'], ['lobby', 'wcf', 'I'], ['copy', 'store', 'E'],
      ['off1', 'off2', 'I'], ['off2', 'off3', 'I'], ['off3', 'off4', 'I'], ['off4', 'off5', 'I'], ['off5', 'off6', 'I'], ['kitchen', 'meetL', 'I'],
      ['archive', 'copy', 'I'], ['assist', 'reception', 'O'], ['meetS', 'director', 'O'], ['kitchen', 'lobby', 'O'], ['server', 'store', 'O'],
      ['quiet', 'off6', 'O'], ['wcm', 'wcf', 'E'], ['kitchen', 'server', 'X'], ['quiet', 'kitchen', 'X']],
    H: 15, fill: 0.9,
  },
};

export function boundaryFor(p, scale) {
  const sum = p.rooms.reduce((t, r) => t + r[1], 0);
  return { Wd: (sum / p.fill / p.H) * (scale || 1), Hd: p.H, sum };
}

// Build the model as CPLEX LP text. opts: { Wd, Hd, beta, door, gap, mu, K, fix: {binName: 0|1}, prev: {room: [x, y]}, lambda }
export function buildLP(p, opts) {
  const n = p.rooms.length, id = {}, beta = opts.beta || 3, door = opts.door || 1.0, gap = opts.gap || 0.5, mu = opts.mu === undefined ? 0.1 : opts.mu, K = opts.K || 6;
  const Wd = opts.Wd, Hd = opts.Hd, M = Math.max(Wd, Hd) * 2;
  p.rooms.forEach((r, i) => (id[r[0]] = i));
  const rows = [], bounds = [], bins = [], obj = {};
  const add = (terms, sense, rhs, name) => rows.push({ terms, sense, rhs, name });
  const lb = [], ub = [];
  for (let i = 0; i < n; i++) {
    const a = p.rooms[i][1], u = Math.min(Math.sqrt(a * beta), Math.min(Wd, Hd)), l = a / u;
    lb.push(l); ub.push(u);
    bounds.push([`x${i}`, 0, Wd], [`y${i}`, 0, Hd], [`w${i}`, l, u], [`h${i}`, l, u]);
    add({ [`x${i}`]: 1, [`w${i}`]: 1 }, '<=', Wd); add({ [`y${i}`]: 1, [`h${i}`]: 1 }, '<=', Hd);
    for (let k = 0; k < K; k++) {   // tangent cuts of h = a / w at K points across [l, u]: h + (a / wk^2) w >= 2 a / wk
      const wk = l + (u - l) * (k + 0.5) / K;
      add({ [`h${i}`]: 1, [`w${i}`]: a / (wk * wk) }, '>=', 2 * a / wk);
    }
    obj[`w${i}`] = (obj[`w${i}`] || 0) - mu; obj[`h${i}`] = (obj[`h${i}`] || 0) - mu;
  }
  // symmetry breaking (mirror images of a layout are equivalent): room 0's centre in the lower-left quadrant
  add({ x0: 2, w0: 1 }, '<=', Wd); add({ y0: 2, h0: 1 }, '<=', Hd);
  const relOf = {};
  for (const [a, b, r] of p.rel) { const i = Math.min(id[a], id[b]), j = Math.max(id[a], id[b]); relOf[i + '_' + j] = r; }
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const r = relOf[i + '_' + j], g = r === 'X' ? gap : 0, L = `L${i}_${j}`, R = `R${i}_${j}`, B = `B${i}_${j}`, T = `T${i}_${j}`;
    bins.push(L, R, B, T);
    add({ [`x${i}`]: 1, [`w${i}`]: 1, [`x${j}`]: -1, [L]: M }, '<=', M - g);
    add({ [`x${j}`]: 1, [`w${j}`]: 1, [`x${i}`]: -1, [R]: M }, '<=', M - g);
    add({ [`y${i}`]: 1, [`h${i}`]: 1, [`y${j}`]: -1, [B]: M }, '<=', M - g);
    add({ [`y${j}`]: 1, [`h${j}`]: 1, [`y${i}`]: -1, [T]: M }, '<=', M - g);
    add({ [L]: 1, [R]: 1, [B]: 1, [T]: 1 }, '>=', 1);
    if (!r || r === 'X') continue;
    // contact: c? <= the matching side binary; touching makes the gap zero; s <= the overlap on the other axis
    const s = `s${i}_${j}`, cs = { L: `cL${i}_${j}`, R: `cR${i}_${j}`, B: `cB${i}_${j}`, T: `cT${i}_${j}` };
    bins.push(cs.L, cs.R, cs.B, cs.T);
    bounds.push([s, 0, Math.min(Math.max(ub[i], ub[j]), Math.max(Wd, Hd))]);
    add({ [cs.L]: 1, [cs.R]: 1, [cs.B]: 1, [cs.T]: 1 }, '<=', 1);
    add({ [cs.L]: 1, [L]: -1 }, '<=', 0); add({ [cs.R]: 1, [R]: -1 }, '<=', 0); add({ [cs.B]: 1, [B]: -1 }, '<=', 0); add({ [cs.T]: 1, [T]: -1 }, '<=', 0);
    add({ [`x${i}`]: 1, [`w${i}`]: 1, [`x${j}`]: -1, [cs.L]: -M }, '>=', -M);   // touching when cL
    add({ [`x${j}`]: 1, [`w${j}`]: 1, [`x${i}`]: -1, [cs.R]: -M }, '>=', -M);
    add({ [`y${i}`]: 1, [`h${i}`]: 1, [`y${j}`]: -1, [cs.B]: -M }, '>=', -M);
    add({ [`y${j}`]: 1, [`h${j}`]: 1, [`y${i}`]: -1, [cs.T]: -M }, '>=', -M);
    for (const c of ['L', 'R']) {   // vertical shared wall: overlap of the y intervals
      add({ [s]: 1, [`y${i}`]: -1, [`h${i}`]: -1, [`y${j}`]: 1, [cs[c]]: M }, '<=', M);
      add({ [s]: 1, [`y${j}`]: -1, [`h${j}`]: -1, [`y${i}`]: 1, [cs[c]]: M }, '<=', M);
    }
    for (const c of ['B', 'T']) {
      add({ [s]: 1, [`x${i}`]: -1, [`w${i}`]: -1, [`x${j}`]: 1, [cs[c]]: M }, '<=', M);
      add({ [s]: 1, [`x${j}`]: -1, [`w${j}`]: -1, [`x${i}`]: 1, [cs[c]]: M }, '<=', M);
    }
    add({ [s]: 1, [cs.L]: -M, [cs.R]: -M, [cs.B]: -M, [cs.T]: -M }, '<=', 0);
    if (r === 'A') { add({ [cs.L]: 1, [cs.R]: 1, [cs.B]: 1, [cs.T]: 1 }, '>=', 1); add({ [s]: 1 }, '>=', door); }
    obj[s] = (obj[s] || 0) + W[r];
  }
  if (opts.prev && opts.lambda) {   // move penalty: lambda * (|dx| + |dy|) of each room's centre against the previous layout
    for (let i = 0; i < n; i++) {
      const q = opts.prev[p.rooms[i][0]];
      if (!q) continue;
      for (const [ax, sz, v] of [['x', 'w', q[0]], ['y', 'h', q[1]]]) {
        const d = `d${ax}${i}`;
        bounds.push([d, 0, 1e4]);
        add({ [d]: 1, [`${ax}${i}`]: -1, [`${sz}${i}`]: -0.5 }, '>=', -v);
        add({ [d]: 1, [`${ax}${i}`]: 1, [`${sz}${i}`]: 0.5 }, '>=', v);
        obj[d] = (obj[d] || 0) - opts.lambda;
      }
    }
  }
  const fix = opts.fix || null;
  const term = (c, v) => (c >= 0 ? ' + ' : ' - ') + Math.abs(c).toPrecision(12) + ' ' + v;
  let t = 'Maximize\n obj:';
  for (const v in obj) t += term(obj[v], v);
  t += '\nSubject To\n';
  rows.forEach((r, k) => { t += ` r${k}:`; for (const v in r.terms) t += term(r.terms[v], v); t += ` ${r.sense} ${r.rhs.toPrecision(12)}\n`; });
  t += 'Bounds\n';
  for (const [v, l, u] of bounds) t += ` ${l} <= ${v} <= ${u}\n`;
  const freeBins = [];
  for (const b of bins) { if (fix && b in fix) t += ` ${fix[b]} <= ${b} <= ${fix[b]}\n`; else { t += ` 0 <= ${b} <= 1\n`; freeBins.push(b); } }
  if (freeBins.length) t += 'Binaries\n ' + freeBins.join(' ') + '\n';
  t += 'End\n';
  return { text: t, nBin: freeBins.length, nRows: rows.length, nCols: Object.keys(Object.fromEntries(bounds.map((b) => [b[0], 1]))).length + bins.length, bins, lb, ub };
}

// Rectangles from a solution's columns
export function rectsOf(p, col) {
  return p.rooms.map((r, i) => ({ id: r[0], x: col[`x${i}`], y: col[`y${i}`], w: col[`w${i}`], h: col[`h${i}`] }));
}

// Evaluation, geometric (independent of the binaries): shared wall per pair, sides, scores
export function evaluate(p, rects, door) {
  door = door || 1.0;
  const e = 1e-6, by = {}; rects.forEach((r) => (by[r.id] = r));
  const shared = (a, b) => {
    let s = 0;
    if (Math.abs(a.x + a.w - b.x) < 1e-4 || Math.abs(b.x + b.w - a.x) < 1e-4) s += Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
    if (Math.abs(a.y + a.h - b.y) < 1e-4 || Math.abs(b.y + b.h - a.y) < 1e-4) s += Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
    return s;
  };
  const nb = {}, side = {};
  rects.forEach((r) => (nb[r.id] = []));
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const a = rects[i], b = rects[j];
    if (shared(a, b) >= door - e) { nb[a.id].push(b.id); nb[b.id].push(a.id); }
    // side: the axis of greatest separation between centres decides left/right/below/above
    const dx = (b.x + b.w / 2) - (a.x + a.w / 2), dy = (b.y + b.h / 2) - (a.y + a.h / 2);
    side[a.id + '|' + b.id] = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'T' : 'B');
  }
  for (const k in nb) nb[k].sort();
  let score = 0, req = 0, reqMet = 0, des = 0, desMet = 0, forb = 0, areaErr = 0, aspect = 0, used = 0;
  for (const [a, b, r] of p.rel) {
    const s = shared(by[a], by[b]);
    if (r === 'X') { if (s >= door - e) forb++; continue; }
    score += W[r] * s;
    if (r === 'A') { req++; if (s >= door - e) reqMet++; } else { des++; if (s >= door - e) desMet++; }
  }
  p.rooms.forEach(([nm, a]) => { const r = by[nm]; used += r.w * r.h; areaErr = Math.max(areaErr, Math.abs(r.w * r.h / a - 1)); aspect = Math.max(aspect, Math.max(r.w / r.h, r.h / r.w)); });
  return { score, req, reqMet, des, desMet, forb, areaErr, aspect, used, nb, side };
}

// An ordered shelf (row) layout: rows of equal height, rooms in the given order, serpentine (odd rows run right
// to left), widths from exact areas. Close to the app's v1 ordered slicing; used as a MILP start and as a baseline.
export function shelfSeed(p, Wd, Hd, rowsOfNames) {
  const area = {}; p.rooms.forEach(([n, a]) => (area[n] = a));
  const out = []; let y = 0;
  rowsOfNames.forEach((row, k) => {
    const A = (u) => (Array.isArray(u) ? u.reduce((t, n) => t + area[n], 0) : area[u]);
    const h = row.reduce((t, u) => t + A(u), 0) / Wd;   // each row exactly Wd long; the rest of Hd stays void on top
    let x = k % 2 ? Wd : 0;
    for (const u of row) {   // a unit is a room, or an array of rooms stacked across the row in one bay
      const w = A(u) / h, list = Array.isArray(u) ? u : [u];
      if (k % 2) x -= w;
      let yy = y;
      for (const n of list) { const hh = area[n] / w; out.push({ id: n, x, y: yy, w, h: hh }); yy += hh; }
      if (!(k % 2)) x += w;
    }
    y += h;
  });
  const order = {}; p.rooms.forEach(([n], i) => (order[n] = i));
  return out.sort((a, b) => order[a.id] - order[b.id]);
}

// Every column value of buildLP's model for a given set of rectangles (binaries read from the geometry).
// Returns { col, bad } where bad lists the pairs the rectangles break (overlap, A not touching, X too close).
export function colsFromRects(p, rects, opts) {
  const gap = opts.gap || 0.5, door = opts.door || 1.0, col = {}, bad = [], e = 1e-7, id = {}, relOf = {};
  p.rooms.forEach((r, i) => (id[r[0]] = i));
  for (const [a, b, r] of p.rel) relOf[Math.min(id[a], id[b]) + '_' + Math.max(id[a], id[b])] = r;
  rects.forEach((r, i) => { col[`x${i}`] = r.x; col[`y${i}`] = r.y; col[`w${i}`] = r.w; col[`h${i}`] = r.h; });
  const n = rects.length;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = rects[i], b = rects[j], r = relOf[i + '_' + j], g = r === 'X' ? gap : 0;
    const sides = { L: a.x + a.w + g <= b.x + e, R: b.x + b.w + g <= a.x + e, B: a.y + a.h + g <= b.y + e, T: b.y + b.h + g <= a.y + e };
    const pick = ['L', 'R', 'B', 'T'].find((k) => sides[k]);
    if (!pick) { bad.push(p.rooms[i][0] + '-' + p.rooms[j][0] + (r === 'X' ? ' (X gap)' : ' (overlap)')); }
    for (const k of ['L', 'R', 'B', 'T']) col[`${k}${i}_${j}`] = k === pick ? 1 : 0;
    if (!r || r === 'X') continue;
    const ov = (lo1, hi1, lo2, hi2) => Math.max(0, Math.min(hi1, hi2) - Math.max(lo1, lo2));
    let c = null, s = 0;
    if (pick === 'L' && Math.abs(a.x + a.w - b.x) < 1e-6) { c = 'L'; s = ov(a.y, a.y + a.h, b.y, b.y + b.h); }
    if (pick === 'R' && Math.abs(b.x + b.w - a.x) < 1e-6) { c = 'R'; s = ov(a.y, a.y + a.h, b.y, b.y + b.h); }
    if (pick === 'B' && Math.abs(a.y + a.h - b.y) < 1e-6) { c = 'B'; s = ov(a.x, a.x + a.w, b.x, b.x + b.w); }
    if (pick === 'T' && Math.abs(b.y + b.h - a.y) < 1e-6) { c = 'T'; s = ov(a.x, a.x + a.w, b.x, b.x + b.w); }
    for (const k of ['L', 'R', 'B', 'T']) col[`c${k}${i}_${j}`] = k === c ? 1 : 0;
    col[`s${i}_${j}`] = s;
    if (r === 'A' && s < door) bad.push(p.rooms[i][0] + '-' + p.rooms[j][0] + ' (A not touching)');
  }
  return { col, bad };
}

// Seed a persistent model with a column map; columns missing from the map get 0.
export function seedModel(model, col) {
  const nc = model.getDimensions().numCols, v = new Float64Array(nc);
  for (let c = 0; c < nc; c++) { const nm = model.getColName(c); v[c] = col[nm] !== undefined ? col[nm] : 0; }
  return model.setSolution({ colValue: v });
}

export function readCols(model) {
  let sol; try { sol = model.getSolution(); } catch (e) { return null; }
  const col = {}; for (let c = 0; c < sol.colValue.length; c++) col[model.getColName(c)] = sol.colValue[c];
  return col;
}

export const SHELVES = {   // hand-ordered rows (stacks in inner arrays), checked: within bounds, A pairs touch, X pairs apart
  house8: [[['entry', 'store'], 'living', 'dining'], ['kitchen', 'bed2', 'bath', 'bed1']],
  clinic12: [[['wc1', 'store'], 'consult1', 'waiting', 'reception', 'consult2'], ['staff', ['office', 'wc2'], 'treatment', 'consult3', 'consult4']],
  office20: [[['wcm', 'wcf'], 'lobby', 'reception', 'assist', 'meetS'], ['director', 'meetL', 'kitchen', ['copy', 'store']],
    ['off1', 'off2', 'off3', 'off4', 'server'], ['quiet', 'off5', 'off6', 'archive']],
};
