// e03-stability.mjs: H3. Drag the clinic12 boundary's width in 10 steps (0.95 to 1.40 of its reference width,
// height fixed) and compare three ways of re-solving:
//   fresh  - the MILP solved from nothing at each width (10 s limit; step 0 is the shared base layout)
//   warm   - the MILP started from the previous layout (setSolution) with a move penalty lambda * |centre shift|
//   fixed  - the base layout's binaries (sides and contacts) fixed: the MILP becomes an LP that only re-dimensions
// Between consecutive steps: rooms whose wall neighbours changed (shared wall >= 1 m), pairs whose relative side
// (left/right/below/above of centres) changed, mean centre shift as a share of the rectangle, the score, the time.
// Then the drag back (1.40 to 0.80) for the fixed LP only, to find where it becomes infeasible.
// Run: HIGHS=/tmp/claude-0/dl-layout/highs/package/build/highs.js node e03-stability.mjs [limit_s] [base_limit_s] [lambda] [mu]
import { loadHighs, PROGRAMMES, boundaryFor, buildLP, rectsOf, evaluate, seedModel, readCols } from './layout-milp.mjs';

const highs = await loadHighs();
const LIM = +(process.argv[2] || 10), BASE = +(process.argv[3] || 60), LAMBDA = +(process.argv[4] || 1), MU = process.argv[5] === undefined ? 0.1 : +process.argv[5];
const p = PROGRAMMES.clinic12, ref = boundaryFor(p, 1);
const scales = [...Array(10)].map((_, k) => 0.95 + 0.05 * k);

function solve(opts, limit, seedCol) {
  const m = buildLP(p, Object.assign({ mu: MU }, opts)), model = highs.createModel({ format: 'lp', data: m.text });
  try {
    model.options.set({ output_flag: false, time_limit: limit, mip_rel_gap: 1e-4 });
    if (seedCol) seedModel(model, seedCol);
    const t0 = performance.now(); model.run(); const t = (performance.now() - t0) / 1000;
    return { status: model.getModelStatus(), t, col: readCols(model), bins: m.bins };
  } finally { model.dispose(); }
}
function centres(col) { const c = {}; p.rooms.forEach(([n], i) => (c[n] = [col[`x${i}`] + col[`w${i}`] / 2, col[`y${i}`] + col[`h${i}`] / 2])); return c; }
function compare(a, b, Wd) {   // a, b: evaluate() results and centres
  let rooms = 0, sides = 0, shift = 0;
  for (const k in a.ev.nb) if (a.ev.nb[k].join() !== b.ev.nb[k].join()) rooms++;
  for (const k in a.ev.side) if (a.ev.side[k] !== b.ev.side[k]) sides++;
  for (const n in a.c) shift += Math.hypot((a.c[n][0] - b.c[n][0]) / Wd, (a.c[n][1] - b.c[n][1]) / ref.Hd);
  return { rooms, sides, shift: shift / p.rooms.length };
}
const pairs = (p.rooms.length * (p.rooms.length - 1)) / 2;
console.log(`clinic12: ${p.rooms.length} rooms, ${pairs} pairs; reference ${ref.Wd.toFixed(2)} x ${ref.Hd} m; step limit ${LIM} s, base limit ${BASE} s, lambda ${LAMBDA}, mu (perimeter penalty) ${MU}`);

const base = solve({ Wd: ref.Wd * scales[0], Hd: ref.Hd }, BASE);
if (!base.col) throw new Error('no base layout');
const fix = {}; for (const b of base.bins) fix[b] = Math.round(base.col[b]);
const rec = (col, Wd) => ({ ev: evaluate(p, rectsOf(p, col)), c: centres(col), Wd });
const runs = { fresh: [rec(base.col, ref.Wd * scales[0])], warm: [rec(base.col, ref.Wd * scales[0])], fixed: [rec(base.col, ref.Wd * scales[0])] };
const log = { fresh: [], warm: [], fixed: [] };
let prevWarm = base.col;
for (let k = 1; k < scales.length; k++) {
  const Wd = ref.Wd * scales[k], o = { Wd, Hd: ref.Hd };
  const f = solve(o, LIM);
  const pc = centres(prevWarm), prev = {}; for (const n in pc) prev[n] = pc[n];
  const wcol = Object.assign({}, prevWarm); p.rooms.forEach(([n], i) => { wcol[`dx${i}`] = 0; wcol[`dy${i}`] = 0; });
  const w = solve(Object.assign({ prev, lambda: LAMBDA }, o), LIM, wcol);
  const x = solve(Object.assign({ fix }, o), LIM);
  for (const [name, r] of [['fresh', f], ['warm', w], ['fixed', x]]) {
    if (!r.col) { log[name].push({ k, status: r.status, t: r.t }); runs[name].push(null); continue; }
    const cur = rec(r.col, Wd), last = runs[name][runs[name].length - 1];
    const d = last ? compare(cur, last, Wd) : null;
    runs[name].push(cur);
    log[name].push({ k, status: r.status, t: r.t, score: cur.ev.score, req: cur.ev.reqMet, des: cur.ev.desMet, areaErr: cur.ev.areaErr, d });
  }
  if (w.col) prevWarm = w.col;
}
for (const name of ['fresh', 'warm', 'fixed']) {
  console.log(`\n${name}: step | width m | status | time s | score | desired met /12 | max area err % | rooms changing neighbours /12 | pairs changing side /${pairs} | mean centre shift %`);
  console.log(`  0 | ${(ref.Wd * scales[0]).toFixed(2)} | base | - | ${runs[name][0].ev.score.toFixed(1)} | ${runs[name][0].ev.desMet} | ${(100 * runs[name][0].ev.areaErr).toFixed(1)} | - | - | -`);
  let R = 0, S = 0, Sh = 0, n = 0;
  for (const e of log[name]) {
    if (e.score === undefined) { console.log(`  ${e.k} | ${(ref.Wd * scales[e.k]).toFixed(2)} | ${e.status} | ${e.t.toFixed(2)} | no layout`); continue; }
    if (e.d) { R += e.d.rooms; S += e.d.sides; Sh += e.d.shift; n++; }
    console.log(`  ${e.k} | ${(ref.Wd * scales[e.k]).toFixed(2)} | ${e.status} | ${e.t.toFixed(3)} | ${e.score.toFixed(1)} | ${e.des} | ${(100 * e.areaErr).toFixed(1)} | ${e.d ? e.d.rooms : '-'} | ${e.d ? e.d.sides : '-'} | ${e.d ? (100 * e.d.shift).toFixed(1) : '-'}`);
  }
  console.log(`  total over ${n} steps: rooms changing neighbours ${R}, pairs changing side ${S}, mean centre shift per step ${(100 * Sh / Math.max(1, n)).toFixed(1)} %`);
}
// The drag back, fixed topology only: where does the LP become infeasible?
console.log('\nfixed topology, drag back: scale | width | status | time s | score');
for (const s of [1.40, 1.20, 1.00, 0.95, 0.90, 0.85, 0.80]) {
  const r = solve({ Wd: ref.Wd * s, Hd: ref.Hd, fix }, LIM);
  console.log(`  ${s.toFixed(2)} | ${(ref.Wd * s).toFixed(2)} | ${r.status} | ${r.t.toFixed(3)} | ${r.col ? evaluate(p, rectsOf(p, r.col)).score.toFixed(1) : 'infeasible or none'}`);
}
console.log('# status 7 optimal, 8 infeasible, 13 time limit. Node ' + process.version + ', highs-js 1.16.0.');
