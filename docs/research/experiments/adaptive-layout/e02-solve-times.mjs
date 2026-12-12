// e02-solve-times.mjs: H2. Solve the room-layout MILP of layout-milp.mjs for 8, 12 and 20 rooms with HiGHS
// (highs-js, WebAssembly) in Node, with a 5 s limit (Wu et al.'s practice for up to 20 rooms) and a 60 s limit,
// and report status, objective, bound, gap, nodes, time, and the geometric scores of the layout returned.
// Run: HIGHS=/tmp/claude-0/dl-layout/highs/package/build/highs.js node e02-solve-times.mjs [repeats]
import { loadHighs, PROGRAMMES, boundaryFor, buildLP, rectsOf, evaluate, shelfSeed, colsFromRects, seedModel, SHELVES } from './layout-milp.mjs';
const seeded = process.argv[5] === 'seed';   // start from the ordered shelf layout (setSolution)

const highs = await loadHighs();
const repeats = +(process.argv[2] || 1);
const limits = process.argv[4] ? [+process.argv[4]] : [5, 60];
const only = process.argv[3] || null;   // one programme per process: a fresh Wasm instance for each solve
if (!only) console.log('programme | rooms | rows | binaries | limit s | status | time s | objective | dual bound | gap % | nodes | req met | desired met | forbidden | max area err % | worst aspect');
for (const name of (only ? [only] : ['house8', 'clinic12', 'office20'])) {
  const p = PROGRAMMES[name], b = boundaryFor(p, 1);
  const m = buildLP(p, { Wd: b.Wd, Hd: b.Hd });
  for (const lim of limits) for (let rep = 0; rep < repeats; rep++) {
    const model = highs.createModel({ format: 'lp', data: m.text });
    try {
      model.options.set({ output_flag: false, time_limit: lim, mip_rel_gap: 1e-4, random_seed: rep });
      if (seeded) {
        const sr = shelfSeed(p, b.Wd, b.Hd, SHELVES[name]), sc = colsFromRects(p, sr, {});
        if (sc.bad.length) throw new Error('seed breaks ' + sc.bad.join(', '));
        seedModel(model, sc.col);
        const se = evaluate(p, sr);
        console.log(['# seed ' + name, 'score ' + se.score.toFixed(2), 'req ' + se.reqMet + '/' + se.req, 'desired ' + se.desMet + '/' + se.des].join(' | '));
      }
      const t0 = performance.now();
      model.run();
      const t = (performance.now() - t0) / 1000;
      const st = model.getModelStatus(), info = (k) => { try { return model.info.get(k); } catch (e) { return NaN; } };
      let sol = null; const names = [], col = {};
      try { sol = model.getSolution(); } catch (e) { sol = { colValue: [] }; }   // no feasible layout found within the limit
      for (let c = 0; c < sol.colValue.length; c++) names.push(model.getColName(c));
      names.forEach((nm, c) => (col[nm] = sol.colValue[c]));
      const ok = Number.isFinite(col.x0);
      const ev = ok ? evaluate(p, rectsOf(p, col)) : null;
      const gap = info('mip_gap');
      console.log([name + (seeded ? '+seed' : ''), p.rooms.length, m.nRows, m.nBin, lim, st, t.toFixed(2), (+info('objective_function_value')).toFixed(2), (+info('mip_dual_bound')).toFixed(2),
        Number.isFinite(gap) ? (100 * gap).toFixed(1) : 'n/a', String(info('mip_node_count')),
        ev ? ev.reqMet + '/' + ev.req : '-', ev ? ev.desMet + '/' + ev.des : '-', ev ? ev.forb : '-', ev ? (100 * ev.areaErr).toFixed(1) : '-', ev ? ev.aspect.toFixed(2) : '-'].join(' | '));
      if (process.env.DUMP && ok) console.log(JSON.stringify(rectsOf(p, col).map((r) => [r.id, +r.x.toFixed(2), +r.y.toFixed(2), +r.w.toFixed(2), +r.h.toFixed(2)])));
    } finally { model.dispose(); }
  }
}
