/* SPDX-License-Identifier: Apache-2.0 */
/**
 * script.js - automation (P7): a JSON job API, command-line verbs and a headless runner for node. DOM-free.
 *
 * JSON job:  { "verb": "run" | "program" | "traveler" | "report" | "set" | "export" | "status",
 *              "set": { "forging.machine.force": 6000, ... }     settings changed first (panel units)
 *              "material": "<id>", "format": "gcode"|"json"|"csv" (program), "schedules"|"timeline"|"vtk"|"dxf" (export),
 *              "dialect": "generic"|"linuxcnc"|"pause"|"custom:<id>", "dryRun": true,
 *              "geom": { "cylinder": { "diameter": 60, "length": 90 } } | { "box": [l, w, h] } | { "mesh": { positions, indices } }   headless only, mm }
 * Answer:    { ok, verb, ... } or { ok: false, error }.  Command-line verbs:
 *   FORGERUN [material=1045]   FORGEPROGRAM [format=gcode|json|csv] [dialect=generic] [dry=true|false]   FORGETRAVELER   FORGEREPORT
 *   FORGESET path=value ...    FORGEEXPORT format=schedules|timeline|vtk|dxf    FORGESTATUS
 */
import { newSetup, readSetup, getPath, setPath } from './setup.js';
import { loadEngine, buildJob, runStudy, metrics } from './study.js';
import { buildReport } from './report.js';

export const VERBS = ['run', 'program', 'traveler', 'report', 'set', 'export', 'status'];
export const COMMANDS = { FORGERUN: 'run', FORGEPROGRAM: 'program', FORGETRAVELER: 'traveler', FORGEREPORT: 'report', FORGESET: 'set', FORGEEXPORT: 'export', FORGESTATUS: 'status' };
export const safeName = (s) => String(s || 'part').replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 60);

export function parseCommand(line) {
  const parts = String(line || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) throw new Error('empty command');
  const verb = COMMANDS[parts[0].toUpperCase()]; if (!verb) throw new Error('unknown command ' + parts[0]);
  const job = { verb, set: {} };
  for (const a of parts.slice(1)) {
    const i = a.indexOf('='); if (i < 1) throw new Error('expected name=value: ' + a);
    const k = a.slice(0, i), v = a.slice(i + 1);
    if (k === 'material' || k === 'format' || k === 'dialect') job[k] = v;
    else if (k === 'dry') job.dryRun = v !== 'false';
    else job.set[k] = v === 'true' ? true : v === 'false' ? false : v !== '' && Number.isFinite(Number(v)) ? Number(v) : v;
  }
  return job;
}

/** A closed triangle surface in mm for headless jobs and tests. */
export function makeMesh(geom) {
  if (geom && geom.mesh) return geom.mesh;
  if (geom && geom.box) {
    const [L, W, H] = geom.box, P = [], I = [];
    for (let k = 0; k < 8; k++) P.push((k & 1 ? L : 0), (k & 2 ? W : 0), (k & 4 ? H : 0));
    for (const [a, b, c, d] of [[0, 2, 3, 1], [4, 5, 7, 6], [0, 1, 5, 4], [2, 6, 7, 3], [0, 4, 6, 2], [1, 3, 7, 5]]) I.push(a, b, c, a, c, d);
    return { positions: P, indices: I };
  }
  if (geom && geom.cylinder) {
    const { diameter, length } = geom.cylinder, N = 64, P = [], I = [];
    for (const x of [0, length]) for (let k = 0; k < N; k++) { const a = 2 * Math.PI * k / N; P.push(x, diameter / 2 * Math.cos(a), diameter / 2 * Math.sin(a)); }
    P.push(0, 0, 0, length, 0, 0);
    for (let k = 0; k < N; k++) { const j = (k + 1) % N; I.push(k, j, N + j, k, N + j, N + k, 2 * N, j, k, 2 * N + 1, N + k, N + j); }
    return { positions: P, indices: I };
  }
  throw new Error('give "geom" as a cylinder, a box or a mesh');
}
export function measureMesh(engine, mesh, setup) {
  const s = setup.solver || {};
  return engine.mods.geometry.measure(mesh, { scale: 1e-3, axis: setup.part.axis, parting: setup.part.parting === null ? undefined : setup.part.parting * 1e-3, slices: s.slices, cell: s.cell > 0 ? s.cell * 1e-3 : undefined });
}

/** The machine program of the last run, as data (program.js refuses anything over the entered capacities, in words). */
export function makeProgram(engine, result, job, meta) {
  if (!result) throw new Error('no result yet: run first');
  return engine.mods.program.toProgram(result, job, meta);
}
export function dialectOf(engine, setup, id) {
  const want = id || setup.program.dialect;
  if (want.startsWith('custom:')) {
    const c = setup.program.custom.find((x) => 'custom:' + x.id === want);
    if (!c) throw new Error('Dialect: there is no dialect called ' + want + '.');
    return engine.mods.post.readDialect(c.json);
  }
  return want;
}
/** { name, text, mime } of the program in one format. */
export function programFile(engine, program, setup, { format = 'gcode', dialect, dryRun, stations, base = 'part' } = {}) {
  const P = engine.mods.program;
  if (format === 'json') return { name: base + '-program.json', text: P.programJson(program), mime: 'application/json' };
  if (format === 'csv') return { name: base + '-program.csv', text: P.programCsv(program), mime: 'text/csv' };
  if (format !== 'gcode') throw new Error('unknown format ' + format);
  const g = engine.mods.post.gcode(program, dialectOf(engine, setup, dialect), { dryRun: dryRun ?? setup.program.dryRun, stations: stations ?? setup.program.stations });
  return { name: base + '.' + g.ext, text: g.text, mime: 'text/plain' };
}
export function exportFile(engine, result, format, base = 'part') {
  const X = engine.mods.export;
  if (!result) throw new Error('no result yet: run first');
  if (format === 'schedules') return { name: base + '-schedules.csv', text: X.schedulesCsv(result), mime: 'text/csv' };
  if (format === 'timeline') return { name: base + '-timeline.json', text: X.timelineJson(result), mime: 'application/json' };
  if (format === 'vtk') return { name: base + '-simulation.vtk', text: X.vtk(result.sim), mime: 'text/plain' };
  if (format === 'dxf') return { name: base + '-grooves.dxf', text: X.groovesDxf(result), mime: 'application/dxf' };
  throw new Error('unknown format ' + format);
}

export function createScript(ctx) {
  const apply = (job) => {
    const s = JSON.parse(JSON.stringify(ctx.getSetup()));
    for (const [k, v] of Object.entries(job.set || {})) { if (getPath(s, k) === undefined) throw new Error('unknown setting ' + k); setPath(s, k, v); }
    if (job.material) s.material = { id: job.material, over: {} };
    return readSetup(s);
  };
  const meta = () => ({ part: ctx.part().name, version: ctx.version || '' });
  const need = () => { const r = ctx.lastResult(), j = ctx.lastJob(); if (!r || !j) throw new Error('no result yet: run first'); return [r, j]; };
  const base = () => safeName(ctx.part().name) + '-forging';
  const verbs = {
    async set(job) { ctx.setSetup(apply(job), 'script'); return { ok: true, verb: 'set' }; },
    async run(job) { const s = apply(job); ctx.setSetup(s, 'script'); const r = await ctx.runStudy(s); return { ok: true, verb: 'run', metrics: metrics(r), warnings: r.warnings.map((w) => ({ code: w.code, severity: w.severity, text: w.text })) }; },
    async program(job) {
      const [r, j] = need(), s = ctx.getSetup(), eng = await ctx.engine();
      const p = makeProgram(eng, r, j, meta());
      const f = programFile(eng, p, s, { format: job.format || 'gcode', dialect: job.dialect, dryRun: job.dryRun, base: base() });
      await ctx.write(f.name, f.text); return { ok: true, verb: 'program', file: f.name, steps: p.steps.length, dryRun: (job.format || 'gcode') === 'gcode' ? job.dryRun ?? s.program.dryRun : false, review: ctx.t('program.review') };
    },
    async traveler() {
      const [r, j] = need(), eng = await ctx.engine();
      const html = eng.mods.traveler.buildTraveler({ part: ctx.part(), job: j, result: r, t: ctx.t }); const name = base() + '-traveler.html';
      await ctx.write(name, html); return { ok: true, verb: 'traveler', file: name };
    },
    async report() {
      const [r, j] = need(), name = base() + '-report.html';
      await ctx.write(name, buildReport({ t: ctx.t, part: ctx.part(), setup: ctx.getSetup(), job: j, result: r })); return { ok: true, verb: 'report', file: name };
    },
    async export(job) { const [r] = need(), f = exportFile(await ctx.engine(), r, job.format || 'schedules', base()); await ctx.write(f.name, f.text); return { ok: true, verb: 'export', file: f.name }; },
    async status() { const r = ctx.lastResult(); return { ok: true, verb: 'status', hasResult: !!r, warnings: r ? r.warnings.length : 0 }; },
  };
  const fail = (e) => ({ ok: false, error: String((e && e.message) || e) });
  const run = async (job) => { try { const v = job && job.verb; if (!Object.hasOwn(verbs, v)) throw new Error('unknown verb ' + v); return await verbs[v](job); } catch (e) { return { ...fail(e), verb: job && job.verb }; } };
  return { run, verbs: VERBS, command: (line) => { let j; try { j = parseCommand(line); } catch (e) { return Promise.resolve(fail(e)); } return run(j); } };
}

/** Run a job or a list without any page. importer(name) -> import of lib/forming/<name>.js; write(name, text) saves files. */
export async function runHeadless(jobs, { importer, write, engine: given, t = (k) => k } = {}) {
  const list = Array.isArray(jobs) ? jobs : [jobs], files = {}, answers = [];
  const engine = given || await loadEngine(importer || ((name) => { const spec = './' + name + '.js'; return import(spec); }));
  let setup = newSetup(), mesh = null, last = null, lastJob = null;
  const first = list[0] || {};
  if (first.setup) setup = readSetup(first.setup);
  if (first.geom) mesh = makeMesh(first.geom);
  const ctx = {
    t, engine: async () => engine, getSetup: () => setup, setSetup: (s) => { setup = s; }, part: () => ({ name: first.part || 'headless' }),
    lastResult: () => last, lastJob: () => lastJob, write: async (name, d) => { files[name] = d; if (write) await write(name, d); },
    runStudy: async (s) => {
      if (!mesh) throw new Error('no part: give "geom" in the first job');
      lastJob = buildJob({ setup: s, geom: measureMesh(engine, mesh, s), material: engine.mods.materials.getMaterial(s.material.id) });
      last = await runStudy(lastJob, { engine }); return last;
    },
  };
  const sc = createScript(ctx);
  for (const j of list) answers.push(await sc.run(j));
  return { answers, files, missing: engine.missing };
}
