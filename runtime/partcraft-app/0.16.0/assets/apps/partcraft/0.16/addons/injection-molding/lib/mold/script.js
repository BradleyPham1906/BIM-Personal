/* SPDX-License-Identifier: Apache-2.0 */
/**
 * script.js - automation (B9): a JSON job API, command-line verbs and a headless runner usable from node.
 *
 * JSON job:  { "verb": "run" | "report" | "compare" | "window" | "doe" | "set" | "export" | "share" | "status",
 *              "set": { "process.meltT": 235, ... }       settings changed first (paths into the setup, display units)
 *              "shell": { "plate": { "length": 100, "width": 50, "thickness": 2, "nx": 10, "ny": 5 } } | { nodes, tris, thickness, area }   headless only
 *              "material": "<id>", "materials": [...] (compare), "format": "csv"|"vtk"|"stl"|"html"|"pdf" (export, report), "field": "fill.frontTime" }
 * Answer:    { ok, verb, ... } or { ok: false, error }. Command-line verbs (typed in the app's command line or a shell):
 *   MOLDRUN [material=ID] [melt=230] [mold=50] [fill=1.5] [gate=x,y,z]     MOLDREPORT [format=html|pdf]      MOLDCOMPARE materials=a,b,c
 *   MOLDWINDOW      MOLDDOE      MOLDEXPORT format=csv|vtk|stl [field=id]      MOLDSET path=value      MOLDSHARE      MOLDSTATUS
 *   createScript(ctx) -> { run(job), command(line), verbs }       ctx = see the object the panel builds (app.scriptContext()).
 *   runHeadless(job, { importer, write }) -> answer      runs without any page: loads the engine, builds the shell, runs the verb.
 */
import { newSetup, readSetup } from './setup.js';
import { loadEngine, buildJob, createPool, inPlaceRunner, metrics } from './study.js';
import { applyPath, compareMaterials, processWindow, runDoe } from './batch.js';
import { buildReport } from './report.js';
import { toCsv, toVtk, toStl } from './export.js';
import { buildBundle, bundleText } from './share.js';
import { keyRows } from './summary.js';

export const VERBS = ['run', 'report', 'compare', 'window', 'doe', 'set', 'export', 'share', 'status'];
export const COMMANDS = { MOLDRUN: 'run', MOLDREPORT: 'report', MOLDCOMPARE: 'compare', MOLDWINDOW: 'window', MOLDDOE: 'doe', MOLDSET: 'set', MOLDEXPORT: 'export', MOLDSHARE: 'share', MOLDSTATUS: 'status' };
const ALIAS = { melt: 'process.meltT', mold: 'process.moldT', fill: 'process.fillTime', cool: 'process.coolTime', eject: 'process.ejectT', coolant: 'cooling.coolantT', cavities: 'runner.cavities' };

/** 'MOLDRUN material=pp melt=230 gate=10,5,1' -> a JSON job. */
export function parseCommand(line) {
  const parts = String(line || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) throw new Error('empty command');
  const verb = COMMANDS[parts[0].toUpperCase()]; if (!verb) throw new Error('unknown command ' + parts[0]);
  const job = { verb, set: {} };
  for (const a of parts.slice(1)) {
    const i = a.indexOf('='); if (i < 1) throw new Error('expected name=value: ' + a);
    const k = a.slice(0, i), v = a.slice(i + 1), num = Number(v);
    if (k === 'material') job.material = v; else if (k === 'materials') job.materials = v.split(',').filter(Boolean); else if (k === 'format') job.format = v; else if (k === 'field') job.field = v;
    else if (k === 'gate') { const p = v.split(',').map(Number); if (p.length !== 3 || p.some((x) => !Number.isFinite(x))) throw new Error('gate=x,y,z in mm'); job.gate = p; }
    else if (k === 'path' || (verb === 'set' && !ALIAS[k])) job.set[k === 'path' ? v.split('=')[0] : k] = Number.isFinite(num) && v !== '' ? num : v;
    else job.set[ALIAS[k] || k] = Number.isFinite(num) && v !== '' ? num : v;
  }
  return job;
}
/** A flat plate as a shell in meters, nx x ny quads cut in two triangles: used by headless jobs and the tests. */
export function plateShell({ length = 100, width = 50, thickness = 2, nx = 10, ny = 5 } = {}) {
  const mm = 1e-3, nodes = new Float64Array(3 * (nx + 1) * (ny + 1)), tris = new Uint32Array(6 * nx * ny), id = (i, j) => j * (nx + 1) + i;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const n = id(i, j); nodes[3 * n] = length * mm * i / nx; nodes[3 * n + 1] = width * mm * j / ny; nodes[3 * n + 2] = 0; }
  let t = 0;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { tris.set([id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j), id(i + 1, j + 1), id(i, j + 1)], 3 * t); t += 2; }
  const m = tris.length / 3, area = new Float64Array(m).fill(length * width * mm * mm / m);
  return { nodes, tris, thickness: new Float64Array(m).fill(thickness * mm), regionOf: new Uint16Array(m), area };
}
export function materialsApi(engine) {
  const m = engine && engine.mods && engine.mods.materials;
  const list = () => { if (!m) return []; const v = typeof m.listMaterials === 'function' ? m.listMaterials() : typeof m.list === 'function' ? m.list() : m.MATERIALS || m.materials || m.default || []; return Array.isArray(v) ? v : Object.values(v); };
  const get = (id) => { if (!m) return null; try { if (typeof m.getMaterial === 'function') return m.getMaterial(id) || null; if (typeof m.get === 'function') return m.get(id) || null; } catch { return null; } return list().find((x) => x.id === id) || null; };
  return { list, get, available: !!m };
}
const fail = (error) => ({ ok: false, error: String((error && error.message) || error) });

export function createScript(ctx) {
  const apply = (job) => {
    const s = JSON.parse(JSON.stringify(ctx.getSetup()));
    for (const [k, v] of Object.entries(job.set || {})) if (!applyPath(s, k, v)) throw new Error('unknown setting ' + k);
    if (job.material) s.material = { id: job.material, over: {} };
    if (job.gate) s.gates = [{ id: 'g1', ref: { name: 'script', at: job.gate }, kind: 'open', diameter: 2, openTime: 0, closeTime: null }];
    return readSetup(s);
  };
  const build = (v) => buildJob({ setup: v.setup || ctx.getSetup(), shell: ctx.getShell(), material: ctx.materialOf((v.setup || ctx.getSetup()).material.id) });
  const verbs = {
    async set(job) { const s = apply(job); ctx.setSetup(s, 'script'); return { ok: true, verb: 'set' }; },
    async run(job) { const s = apply(job); ctx.setSetup(s, 'script'); const r = await ctx.runStudy(s); return { ok: true, verb: 'run', metrics: metrics(r), rows: keyRows(r), warnings: (r.warnings || []).map((w) => w.text) }; },
    async compare(job) {
      const s = apply(job), mats = job.materials && job.materials.length ? job.materials : s.compare.materials;
      if (!mats.length) throw new Error('no materials');
      return { ok: true, verb: 'compare', rows: await compareMaterials({ pool: ctx.pool, setup: s, materials: mats, build }) };
    },
    async window(job) { return { ok: true, verb: 'window', ...(await processWindow({ pool: ctx.pool, setup: apply(job), build })) }; },
    async doe(job) { const r = await runDoe({ pool: ctx.pool, setup: apply(job), build }); return { ok: true, verb: 'doe', best: r.best && { point: r.best.point, score: r.best.score, metrics: r.best.metrics }, runs: r.runs.length, feasible: r.feasible }; },
    async report(job) {
      const r = ctx.lastResult(); if (!r) throw new Error('no result yet: run first');
      const rep = buildReport({ t: ctx.t, part: ctx.part(), setup: ctx.getSetup(), material: ctx.materialOf(ctx.getSetup().material.id), shell: ctx.getShell(), result: r });
      const fmt = job.format === 'pdf' ? 'pdf' : 'html', name = 'molding-report.' + fmt;
      await ctx.write(name, fmt === 'pdf' ? rep.pdf : rep.html);
      return { ok: true, verb: 'report', file: name, bytes: fmt === 'pdf' ? rep.pdf.length : rep.html.length };
    },
    async export(job) {
      const r = ctx.lastResult(); if (!r) throw new Error('no result yet: run first');
      const fmt = job.format || 'csv', shell = ctx.getShell(), ids = job.field ? [job.field] : undefined;
      const data = fmt === 'csv' ? toCsv(shell, r, ids) : fmt === 'vtk' ? toVtk(shell, r, ids) : fmt === 'stl' ? toStl(shell, { disp: r.warp && r.warp.disp }) : null;
      if (data === null) throw new Error('unknown format ' + fmt);
      const name = 'molding.' + fmt; await ctx.write(name, data); return { ok: true, verb: 'export', file: name };
    },
    async share() {
      const r = ctx.lastResult(); if (!r) throw new Error('no result yet: run first');
      const b = buildBundle({ part: ctx.part(), setup: ctx.getSetup(), shell: ctx.getShell(), result: r }); const text = bundleText(b);
      await ctx.write('molding.moldshare.json', text); return { ok: true, verb: 'share', file: 'molding.moldshare.json', bytes: text.length };
    },
    async status() { return { ok: true, verb: 'status', queue: ctx.pool.list(), hasResult: !!ctx.lastResult() }; },
  };
  const run = async (job) => { try { const v = job && job.verb; if (!verbs[v]) throw new Error('unknown verb ' + v); return await verbs[v](job); } catch (e) { return { ...fail(e), verb: job && job.verb }; } };
  return { run, verbs: VERBS, command: (line) => { let j; try { j = parseCommand(line); } catch (e) { return Promise.resolve(fail(e)); } return run(j); } };
}

/** Run a job (or a list) without any page. importer(name) -> import of lib/mold/<name>.js; write(name, data) saves files (default: kept in answer.files). */
export async function runHeadless(jobs, { importer, write, size = 2, engine: given } = {}) {
  const list = Array.isArray(jobs) ? jobs : [jobs], files = {}, answers = [];
  const engine = given || await loadEngine(importer || ((n) => { const spec = './' + n + '.js'; return import(spec); }));
  const mats = materialsApi(engine), pool = createPool({ size, runner: inPlaceRunner(engine) });
  let setup = newSetup(), shell = null, last = null;
  const first = list[0] || {};
  if (first.shell) shell = first.shell.plate ? plateShell(first.shell.plate) : first.shell;
  if (first.setup) setup = readSetup(first.setup);
  const ctx = {
    t: (k) => k, getSetup: () => setup, setSetup: (s) => { setup = s; }, getShell: () => shell, materialOf: (id) => mats.get(id), pool, part: () => ({ name: first.part || 'headless' }),
    lastResult: () => last, write: async (n, d) => { files[n] = d; if (write) await write(n, d); },
    runStudy: async (s) => { const h = pool.submit(buildJob({ setup: s, shell, material: mats.get(s.material.id) })); last = await h.promise; return last; },
  };
  const sc = createScript(ctx);
  for (const j of list) { if (!shell) { answers.push({ ok: false, error: 'no shell: give "shell" in the first job' }); continue; } answers.push(await sc.run(j)); }
  return { answers, files, missing: engine.missing };
}
