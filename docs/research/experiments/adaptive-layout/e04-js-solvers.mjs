// e04-js-solvers.mjs: the same house8 / clinic12 MILPs (layout-milp.mjs) in the two pure-JavaScript solvers,
// javascript-lp-solver (jsLPSolver, Unlicense) and YALPS (MIT), with a time limit, against HiGHS's numbers in e02.
// Both libraries are under evaluation and NOT in the repository. Run:
//   JSLP=/path/javascript-lp-solver/dist/index.cjs YALPS=/path/yalps/dist/index.cjs node e04-js-solvers.mjs [limit_s]
import { createRequire } from 'node:module';
import { PROGRAMMES, boundaryFor, buildLP, rectsOf, evaluate } from './layout-milp.mjs';
const require = createRequire(import.meta.url);
const LIM = +(process.argv[2] || 60);

// Parse the LP text written by buildLP (its own regular layout) into one object-style model.
function parse(text) {
  const obj = {}, cons = {}, coef = {}, bins = [], bnd = {};
  let sec = '';
  const terms = (s) => { const out = {}; const re = /([+-])\s*([0-9.eE+-]+)\s+([A-Za-z_][\w]*)/g; let m; while ((m = re.exec(s))) out[m[3]] = (m[1] === '-' ? -1 : 1) * +m[2]; return out; };
  for (const line of text.split('\n')) {
    const l = line.trim();
    if (/^(Maximize|Subject To|Bounds|Binaries|End)$/.test(l)) { sec = l; continue; }
    if (!l) continue;
    if (sec === 'Maximize') Object.assign(obj, terms(l.replace(/^obj:/, '')));
    else if (sec === 'Subject To') {
      const m = /^(r\d+):(.*)\s(<=|>=)\s(\S+)$/.exec(l);
      cons[m[1]] = m[3] === '<=' ? { max: +m[4] } : { min: +m[4] };
      const t = terms(m[2]); for (const v in t) { coef[v] = coef[v] || {}; coef[v][m[1]] = t[v]; }
    } else if (sec === 'Bounds') { const m = /^(\S+) <= (\S+) <= (\S+)$/.exec(l); bnd[m[2]] = [+m[1], +m[3]]; }
    else if (sec === 'Binaries') bins.push(...l.split(/\s+/));
  }
  const vars = {};
  for (const v of Object.keys(bnd)) {
    vars[v] = Object.assign({}, coef[v] || {}); if (obj[v]) vars[v].obj = obj[v];
    const [lo, hi] = bnd[v];
    if (!bins.includes(v)) { if (lo > 0) { cons['lb_' + v] = { min: lo }; vars[v]['lb_' + v] = 1; } cons['ub_' + v] = { max: hi }; vars[v]['ub_' + v] = 1; }
  }
  return { cons, vars, bins };
}

const jslp = require(process.env.JSLP), yalps = require(process.env.YALPS);
console.log('solver | programme | status | time s | objective (same as HiGHS objective) | req met | desired met | max area err %');
for (const name of ['house8', 'clinic12']) {
  const p = PROGRAMMES[name], b = boundaryFor(p, 1), m = parse(buildLP(p, { Wd: b.Wd, Hd: b.Hd }).text);
  const report = (solver, status, t, values) => {
    const col = {}; for (const v in m.vars) col[v] = values[v] || 0;
    const ok = values && Object.keys(values).length && Number.isFinite(col.w0) && col.w0 > 0;
    const ev = ok ? evaluate(p, rectsOf(p, col)) : null;
    let o = 0; for (const v in m.vars) o += (m.vars[v].obj || 0) * col[v];
    console.log([solver, name, status, t.toFixed(2), ok ? o.toFixed(2) : '-', ev ? ev.reqMet + '/' + ev.req : '-', ev ? ev.desMet + '/' + ev.des : '-', ev ? (100 * ev.areaErr).toFixed(1) : '-'].join(' | '));
  };
  {
    const model = { optimize: 'obj', opType: 'max', constraints: m.cons, variables: m.vars, binaries: Object.fromEntries(m.bins.map((v) => [v, 1])), options: { timeout: LIM * 1000 } };
    const t0 = performance.now(); let r; try { r = (jslp.Solve || jslp.default.Solve).call(jslp.default || jslp, model); } catch (e) { r = { feasible: false, err: String(e).slice(0, 80) }; }
    const t = (performance.now() - t0) / 1000, vals = {}; for (const k in r) if (m.vars[k]) vals[k] = r[k];
    report('javascript-lp-solver 1.2.0', r.err ? 'error ' + r.err : (r.feasible ? 'feasible' : 'no solution') + (r.bounded === false ? ' unbounded' : ''), t, vals);
  }
  {
    const model = { direction: 'maximize', objective: 'obj', constraints: m.cons, variables: m.vars, binaries: m.bins };
    const t0 = performance.now(); let r; try { r = yalps.solve(model, { timeout: LIM * 1000 }); } catch (e) { r = { status: 'error ' + String(e).slice(0, 80), variables: [] }; }
    const t = (performance.now() - t0) / 1000, vals = {}; for (const [k, v] of r.variables || []) vals[k] = v;
    report('yalps 0.6.4', r.status, t, vals);
  }
}
