// e01-classic.mjs: reproduce published worked examples of the classic adjacency-matrix layout methods.
// docs/research/research-adaptive-layout/layout-algorithms.md, section 4.1. Run: node e01-classic.mjs
// Sources (read 2026-12-10):
//  G17 = Goetschalckx, Logistics Systems Design, ch. 17 "Computer Aided Layout" (Georgia Tech course text),
//        Tables 17.1-17.4 (Spiral), 17.21-17.24 (ALDEP), 17.25-17.29 (CORELAP), 17.30-17.34 (CRAFT).
//  G16 = same, ch. 16 "Layout Methodology", Tables 16.3-16.5 (scoring example).
//  The data are the Tompkins and Moore (1978) seven-department example, as G17 gives it.
//  QAP: nug12 (Nugent, Vollmann, Ruml 1968) as shipped in netlib TOMS 754; optimum 578 (QAPLIB, via papers).
// No library; plain Node. Every check prints expected (published) and computed.

const D = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const idx = (c) => D.indexOf(c);
let fails = 0;
function check(label, got, want) {
  const ok = Math.abs(got - want) < 1e-6;
  if (!ok) fails++;
  console.log((ok ? 'ok  ' : 'FAIL') + '  ' + label + ': computed ' + got + ', published ' + want);
}

// ---- Tompkins-Moore flows (G17 Table 17.1, from-to, trips per day) and symmetric totals (Table 17.2)
const fromTo = { AB: 45, AC: 15, AD: 25, AE: 10, AF: 5, BD: 30, BE: 25, BF: 15, CE: 5, CF: 10, DB: 20, DE: 35, EF: 65, EG: 35, FB: 5, FE: 25, FG: 65 };
const F = [...Array(8)].map(() => Array(8).fill(0));
for (const k in fromTo) { const i = idx(k[0]), j = idx(k[1]); F[i][j] += fromTo[k]; F[j][i] += fromTo[k]; }
let total = 0; for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) total += F[i][j];
check('Spiral: sum of symmetric flows', total, 435);

// ---- Spiral (G17 eq. 17.4-17.5): adjacency score of a hexagonal relationship diagram
// Hex cells as (column, row); neighbours: same row two columns apart, or next row one column apart.
function hexScore(cells) {
  let s = 0; const ks = Object.keys(cells);
  for (let a = 0; a < ks.length; a++) for (let b = a + 1; b < ks.length; b++) {
    const p = cells[ks[a]], q = cells[ks[b]], dc = Math.abs(p[0] - q[0]), dr = Math.abs(p[1] - q[1]);
    if ((dr === 0 && dc === 2) || (dr === 1 && dc === 1)) s += F[idx(ks[a])][idx(ks[b])];
  }
  return s;
}
check('Spiral: Fig. 17.6 adjacency score', hexScore({ A: [1, 0], D: [3, 0], F: [5, 0], C: [0, 1], B: [2, 1], E: [4, 1], G: [6, 1] }), 385);
check('Spiral: Fig. 17.7 adjacency score', hexScore({ A: [1, 0], D: [3, 0], C: [0, 1], B: [2, 1], E: [4, 1], F: [3, 2], G: [5, 2] }), 405);

// ---- REL chart of the same example (G17 Table 17.23)
const REL = { AB: 'E', AC: 'O', AD: 'I', AE: 'O', AF: 'U', AG: 'U', BC: 'U', BD: 'E', BE: 'I', BF: 'I', BG: 'U', CD: 'U', CE: 'U', CF: 'O', CG: 'U', DE: 'I', DF: 'U', DG: 'U', EF: 'A', EG: 'I', FG: 'E' };
const rel = (i, j) => (i === j ? null : REL[D[Math.min(i, j)] + D[Math.max(i, j)]] || 'U');
const ALDEPV = { A: 64, E: 16, I: 4, O: 1, U: 0, X: -1024 };   // G17 Table 17.21; Nanda (VT) Table 2 values
const CORELAPV = { A: 6, E: 5, I: 4, O: 3, U: 2, X: 1 };       // G17 Table 17.25; Lee and Moore's example via Nanda

// ---- ALDEP selection (G17 17.6): random first pick, then a random pick among unselected with rel >= minimum
// with the "random" picks the worked example reports, injected so the run is the published one.
function aldepOrder(picks, minRel) {
  const order = ['A', 'E', 'I', 'O', 'U', 'X'], rank = (r) => order.indexOf(r), left = new Set([0, 1, 2, 3, 4, 5, 6]), seq = [], sets = [];
  let p = 0, last = null;
  while (left.size) {
    let cand = last === null ? [] : [...left].filter((j) => rank(rel(last, j)) <= rank(minRel));
    sets.push(cand.map((j) => j + 1));
    let pick;
    if (left.size === 1) pick = [...left][0];
    else if (cand.length === 1) pick = cand[0];
    else pick = picks[p++] - 1;            // random choice, from the published trace
    if (cand.length > 1 && cand.indexOf(pick) < 0) throw new Error('trace pick not in candidate set');
    seq.push(pick); left.delete(pick); last = pick;
  }
  return { seq: seq.map((i) => i + 1), sets };
}
const al = aldepOrder([3, 7, 2, 1], 'E');
check('ALDEP: selection order 3,7,6,5,2,1,4', al.seq.join('') === '3765214' ? 1 : 0, 1);

// Serpentine placement, sweep width 1, building 4 columns by 3 rows, unit squares (G17 Table 17.22: 2,1,1,2,1,2,2)
const squares = [2, 1, 1, 2, 1, 2, 2];
function serpentine(seq, cols, rows, extra) {
  const g = [...Array(rows)].map(() => Array(cols).fill(null)), cells = [];
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) cells.push([c % 2 ? rows - 1 - r : r, c]);
  let k = 0;
  for (const d of seq) for (let n = 0; n < squares[d - 1]; n++) { const [r, c] = cells[k++]; g[r][c] = d - 1; }
  while (k < cells.length) { const [r, c] = cells[k++]; g[r][c] = extra; }
  return g;
}
const G = serpentine(al.seq, 4, 3, 7);  // the 12th square: the dummy H (index 7) of the CRAFT example
console.log('      ALDEP layout (rows top to bottom): ' + G.map((r) => r.map((d) => D[d]).join('')).join(' / '));
function adjacency(g, corners) {
  const A = [...Array(8)].map(() => Array(8).fill(0)), R = g.length, C = g[0].length;
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if ((!dr && !dc) || (!corners && dr && dc)) continue;
    const rr = r + dr, cc = c + dc;
    if (rr < 0 || cc < 0 || rr >= R || cc >= C) continue;
    const a = g[r][c], b = g[rr][cc];
    if (a !== b) A[a][b] = A[b][a] = 1;
  }
  return A;
}
const Acorner = adjacency(G, true);
let sA = 0, sPos = 0;
for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) { const v = ALDEPV[rel(i, j)]; if (Acorner[i][j]) sA += v; if (v > 0) sPos += v; }
check('ALDEP: layout score (corner adjacency counts, both triangles)', 2 * sA, 260);
check('ALDEP: maximum possible (all positive pairs, both triangles)', 2 * sPos, 270);

// ---- G16 scoring example: the same 4x2 picture, side adjacency only, flows as relationship values
const Aside = adjacency(G, false);
let adjFlow = 0; for (let i = 0; i < 7; i++) for (let j = i + 1; j < 7; j++) if (Aside[i][j]) adjFlow += F[i][j];
check('G16: adjacency score with flows (side adjacency)', adjFlow, 260);
// rectilinear centroid distances, unit square side 10 (G16: departments 10 by 10 or 20 by 10)
function centroids(g, side) {
  const s = {}, n = {};
  g.forEach((row, r) => row.forEach((d, c) => { s[d] = s[d] || [0, 0]; s[d][0] += (c + 0.5) * side; s[d][1] += (r + 0.5) * side; n[d] = (n[d] || 0) + 1; }));
  const out = {}; for (const d in s) out[d] = [s[d][0] / n[d], s[d][1] / n[d]];
  return out;
}
function distScore(g, side) {
  const c = centroids(g, side); let t = 0;
  for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) if (c[i] && c[j]) t += F[i][j] * (Math.abs(c[i][0] - c[j][0]) + Math.abs(c[i][1] - c[j][1]));
  return t;
}
check('G16: rectilinear centroid distance score (side 10)', distScore(G, 10), 8150);

// ---- CORELAP (G17 17.7): TCR and the selection procedure with its tie-breaks (TCR, then area, then index)
const TCR = [...Array(7)].map((_, i) => { let t = 0; for (let j = 0; j < 7; j++) if (j !== i) t += CORELAPV[rel(i, j)]; return t; });
check('CORELAP: TCR 19,22,14,19,23,22,17', TCR.join(',') === '19,22,14,19,23,22,17' ? 1 : 0, 1);
function corelapOrder() {
  const order = ['A', 'E', 'I', 'O'], sel = [], left = new Set([0, 1, 2, 3, 4, 5, 6]);
  const better = (a, b) => TCR[a] !== TCR[b] ? TCR[a] > TCR[b] : squares[a] !== squares[b] ? squares[a] > squares[b] : a < b;
  const best = (set) => set.reduce((a, b) => (better(a, b) ? a : b));
  let first = best([...left]); sel.push(first); left.delete(first);
  outer: while (left.size > 1) {
    for (const r of order) for (const cd of sel) {
      const cand = [...left].filter((j) => rel(cd, j) === r);
      if (cand.length) { const v = best(cand); sel.push(v); left.delete(v); continue outer; }
    }
    const v = best([...left]); sel.push(v); left.delete(v);   // no A..O link left: by TCR
  }
  sel.push([...left][0]);
  return sel.map((i) => i + 1);
}
check('CORELAP: selection order 5,6,7,2,1,4,3', corelapOrder().join('') === '5672143' ? 1 : 0, 1);
// The published final score: relationship values times the boundary-path distances of Table 17.29
const dist29 = { AE: 1, AG: 1, BC: 2, BE: 1, CD: 2, CE: 2, CG: 3, DE: 2, DF: 1, FG: 1 };
let s42 = 0; for (const k in dist29) s42 += dist29[k] * CORELAPV[rel(idx(k[0]), idx(k[1]))];
check('CORELAP: distance score (unit squares)', s42, 42);

// ---- CRAFT (G17 17.8): start = the ALDEP layout with dummy H; flows as cost; unit side 1
check('CRAFT: initial distance score', distScore(G, 1), 815);
function shareEdge(g, a, b) { return adjacency(g, false)[a][b] === 1; }
function estSavings(g) {
  const c = centroids(g, 1), base = distScore(g, 1), out = [];
  const area = (d) => g.flat().filter((x) => x === d).length;
  for (let j = 1; j < 8; j++) for (let i = 0; i < j; i++) {
    if (!(area(i) === area(j) || shareEdge(g, i, j))) continue;
    const cc = Object.assign({}, c); cc[i] = c[j]; cc[j] = c[i];
    let t = 0; for (let p = 0; p < 8; p++) for (let q = p + 1; q < 8; q++) t += F[p][q] * (Math.abs(cc[p][0] - cc[q][0]) + Math.abs(cc[p][1] - cc[q][1]));
    out.push([i + 1, j + 1, base - t]);
  }
  return out;
}
const it1 = estSavings(G), pub1 = { '1,2': 60, '2,3': -160, '1,4': 10, '2,5': -160, '3,5': -100, '1,6': -190, '4,6': -260, '5,6': 15, '1,7': -110, '3,7': -15, '4,7': -140, '6,7': -70, '2,8': -40, '3,8': 0, '4,8': 90, '5,8': -190 };
let agree = 0; for (const [a, b, s] of it1) if (pub1[a + ',' + b] === s) agree++;
check('CRAFT: iteration 1 candidate pairs (adjacent or equal area)', it1.length, Object.keys(pub1).length);
check('CRAFT: iteration 1 estimated savings equal to Table 17.30', agree, Object.keys(pub1).length);
const after1 = [[2, 4, 1, 3], [6, 5, 0, 3], [6, 5, 0, 7]];   // Fig. 17.46: D moves up to rows 1-2, H to row 3
check('CRAFT: after exchange D-H (estimate 90, actual 60)', distScore(after1, 1), 755);
const pub2 = { '1,2': 10, '2,3': -160, '1,4': -10, '2,4': -5, '2,5': -160, '3,5': -100, '1,6': -190, '4,6': -270, '5,6': -55, '1,7': -110, '3,7': -15, '4,7': -230, '6,7': -70, '1,8': -100, '2,8': -75, '3,8': 15, '4,8': -115, '5,8': -150 };
const it2 = estSavings(after1); let agree2 = 0; for (const [a, b, s] of it2) if (pub2[a + ',' + b] === s) agree2++;
check('CRAFT: iteration 2 candidate pairs', it2.length, Object.keys(pub2).length);
check('CRAFT: iteration 2 estimated savings equal to Table 17.31', agree2, Object.keys(pub2).length);
const after2 = [[7, 4, 1, 3], [6, 5, 0, 3], [6, 5, 0, 2]];   // Fig. 17.47: C and H exchanged
check('CRAFT: after exchange C-H', distScore(after2, 1), 740);
const it3 = estSavings(after2).filter((x) => x[2] > 0);
check('CRAFT: iteration 3 two-way exchanges with positive estimate', it3.length, 0);

// ---- Extra (our construction, not published): the same 8 departments as equal unit cells on a 4x2 grid,
// solved exactly by enumerating 8! assignments, against best-improvement pairwise exchange (CRAFT's rule).
const cells8 = []; for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) cells8.push([c, r]);
const qcost = (p) => { let t = 0; for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) t += F[i][j] * (Math.abs(cells8[p[i]][0] - cells8[p[j]][0]) + Math.abs(cells8[p[i]][1] - cells8[p[j]][1])); return t; };
let best = Infinity, count = 0;
(function perm(p, used) {
  if (p.length === 8) { count++; best = Math.min(best, qcost(p)); return; }
  for (let k = 0; k < 8; k++) if (!used[k]) { used[k] = 1; p.push(k); perm(p, used); p.pop(); used[k] = 0; }
})([], []);
function pairwise(p) {
  p = p.slice();
  for (;;) {
    let bi = -1, bj = -1, bs = 0, c0 = qcost(p);
    for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) { const q = p.slice(); q[i] = p[j]; q[j] = p[i]; const s = c0 - qcost(q); if (s > bs + 1e-9) { bs = s; bi = i; bj = j; } }
    if (bi < 0) return { p, cost: c0 };
    const t = p[bi]; p[bi] = p[bj]; p[bj] = t;
  }
}
const starts = [[0, 1, 2, 3, 4, 5, 6, 7], [7, 6, 5, 4, 3, 2, 1, 0], [2, 4, 1, 7, 6, 5, 0, 3]];
console.log('      equal-area 4x2 QAP: ' + count + ' assignments, exact optimum ' + best + '; pairwise exchange from 3 starts: ' + starts.map((s) => pairwise(s).cost).join(', '));

// ---- QAP nug12 (Koopmans-Beckmann form: sum_i sum_j f_ij d_p(i)p(j)), data from netlib TOMS 754 nug12.dat
const nugD = `0 1 2 3 1 2 3 4 2 3 4 5|1 0 1 2 2 1 2 3 3 2 3 4|2 1 0 1 3 2 1 2 4 3 2 3|3 2 1 0 4 3 2 1 5 4 3 2|1 2 3 4 0 1 2 3 1 2 3 4|2 1 2 3 1 0 1 2 2 1 2 3|3 2 1 2 2 1 0 1 3 2 1 2|4 3 2 1 3 2 1 0 4 3 2 1|2 3 4 5 1 2 3 4 0 1 2 3|3 2 3 4 2 1 2 3 1 0 1 2|4 3 2 3 3 2 1 2 2 1 0 1|5 4 3 2 4 3 2 1 3 2 1 0`.split('|').map((r) => r.split(' ').map(Number));
const nugF = `0 5 2 4 1 0 0 6 2 1 1 1|5 0 3 0 2 2 2 0 4 5 0 0|2 3 0 0 0 0 0 5 5 2 2 2|4 0 0 0 5 2 2 10 0 0 5 5|1 2 0 5 0 10 0 0 0 5 1 1|0 2 0 2 10 0 5 1 1 5 4 0|0 2 0 2 0 5 0 10 5 2 3 3|6 0 5 10 0 1 10 0 0 0 5 0|2 4 5 0 0 1 5 0 0 0 10 10|1 5 2 0 5 5 2 0 0 0 5 0|1 0 2 5 1 4 3 5 10 5 0 2|1 0 2 5 1 0 3 0 10 0 2 0`.split('|').map((r) => r.split(' ').map(Number));
const nugCost = (p) => { let t = 0; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) t += nugF[i][j] * nugD[p[i]][p[j]]; return t; };
const optPerm = [3, 9, 7, 12, 1, 11, 8, 4, 2, 10, 6, 5].map((v) => v - 1);   // QAPLIB solution as reported in a paper (U until checked here)
const c578a = nugCost(optPerm), inv = []; optPerm.forEach((v, i) => (inv[v] = i));
check('QAP nug12: cost of the reported optimal permutation (either reading of p)', Math.min(c578a, nugCost(inv)), 578);
// CRAFT-style best-improvement pairwise exchange from 20 seeded random starts
let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const loc = [];
for (let s = 0; s < 20; s++) {
  let p = [...Array(12).keys()]; for (let i = 11; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = p[i]; p[i] = p[j]; p[j] = t; }
  for (;;) {
    let bi = -1, bj = -1, bs = 0; const c0 = nugCost(p);
    for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) { const q = p.slice(); q[i] = p[j]; q[j] = p[i]; const d = c0 - nugCost(q); if (d > bs) { bs = d; bi = i; bj = j; } }
    if (bi < 0) break;
    const t = p[bi]; p[bi] = p[bj]; p[bj] = t;
  }
  loc.push(nugCost(p));
}
loc.sort((a, b) => a - b);
console.log('      nug12 pairwise exchange, 20 random starts: best ' + loc[0] + ', median ' + loc[10] + ', worst ' + loc[19] + ' (optimum 578); starts reaching 578: ' + loc.filter((v) => v === 578).length);
console.log(fails ? fails + ' check(s) FAILED' : 'all published values reproduced');
