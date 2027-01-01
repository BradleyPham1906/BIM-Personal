/* SPDX-License-Identifier: Apache-2.0 */
/**
 * app.js - every action of the Rolling and Forging panel, with no DOM (test/ui.mjs drives it through a stand-in host).
 *
 *   host = { t(key, vars), version, importer(name), status?(text), clock?(), reducedMotion?(), part() -> { name },
 *     setup: { get() -> setup | null, set(setup, label) }          one undo step per set
 *     mesh() -> { positions, indices } (mm) | null,  faces?: { list() -> [{ name, n }] }
 *     runner?(job, { onProgress, signal }) -> Promise<Result>      a Web Worker run; without it the study runs in place
 *     bodies?: { show(bodies, name, group), clear(group), shown(group) },  files?: { save(name, data, mime) },  problems?(list), onRefresh?(fn), onChange?(fn) }
 *   createForgeApp(host) -> { app, S }
 */
import { newSetup, readSetup, getPath, setPath, STEPS, solverDefaults, FINISH_KINDS } from '../forming/setup.js';
import { loadEngine, buildJob, inPlaceRunner, femHit, femInput, draftFaces, metrics, errorsOf } from '../forming/study.js';
import { createScript, safeName, measureMesh, makeProgram, programFile, exportFile, dialectOf } from '../forming/script.js';
import { buildReport } from '../forming/report.js';
import { buildBundle, bundleText, readBundle, addComment } from '../forming/share.js';

const clone = (v) => JSON.parse(JSON.stringify(v));
export const TABS = ['setup', 'results', 'schedule', 'simulation', 'program', 'traveler', 'cost', 'advanced', 'output'];
export const WIZARD = STEPS;
const WORK = 'rf-work', TOOLS = 'rf-tools', FEM_CODES = ['fem_mesh_limit', 'fem_not_converged', 't1_t2_differ'];
/** Whether the route runs the mill at all. */
export const usesMill = (s) => s.rolling.on || s.route.kind === 'roll-only' || s.route.preform === 'reducer-roll';
export const wizardSteps = (s) => WIZARD.filter((w) => (w !== 'rolling' || usesMill(s)) && (w !== 'forging' || s.route.kind !== 'roll-only'));

export function createForgeApp(host) {
  const t = (k, v) => host.t(k, v);
  const S = { busy: false, msg: '', engine: null, geom: null, geomKey: '', result: null, job: null, progress: null, tab: 'setup', readOnly: false, shared: null,
    stale: false, simHit: null, anim: null, preview: null, exportNote: '', draft: [], plotCurve: 'force' };
  let abort = null, timer = null;
  const render = () => S.onRender?.();
  const tell = (m) => { S.msg = m; try { host.status?.(m); } catch { /* no status line */ } render(); };
  const get = () => host.setup.get() || newSetup();
  const guard = (fn) => { try { return fn(); } catch (e) { tell(String((e && e.message) || e)); return null; } };
  const refuseRO = () => { if (S.readOnly) { tell(t('msg.read_only')); return true; } return false; };
  const put = (fn, label, keepResult = false) => {
    if (refuseRO()) return false;
    const s = clone(get()); fn(s);
    host.setup.set(readSetup(s), label || t('undo.settings'));
    if (!keepResult) S.stale = !!S.result;
    render();
    return true;
  };
  const change = (fn, label, keep) => guard(() => put(fn, label, keep));
  /** A schedule edit: one undo step, then the rest is planned again around it. */
  const replan = async (fn, label) => { if (!change(fn, label)) return null; return S.result ? app.run() : null; };
  const passCount = () => ((S.result && S.result.rolling.passes) || []).length;
  /** The ordinal of a pass row among the roll-down passes, or null (reducer passes are not lockable). */
  const passNo = (row) => { if (!S.result || row.kind !== 'pass') return null; const k = S.result.timeline.filter((x) => x.kind === 'pass').findIndex((x) => x.i === row.i); return k >= 0 && k < passCount() ? k : null; };

  const app = {
    t, S, get, guard, tell, passNo,
    async engine() { if (!S.engine) S.engine = await loadEngine((n) => host.importer(n)); return S.engine; },
    materials() { return S.engine ? S.engine.mods.materials.listMaterials() : []; },
    materialOf(id) { try { return S.engine ? S.engine.mods.materials.getMaterial(id) : null; } catch { return null; } },
    // ------------------------------------------------------------------------------------------------ settings
    set(path, value, label) { return change((s) => { if (getPath(s, path) === undefined) throw new Error(t('msg.bad_setting', { path })); setPath(s, path, value); }, label); },
    setRoute(kind, preform) { return change((s) => { s.route = { kind, preform }; if (kind === 'roll-only') s.rolling.on = true; }, t('undo.route')); },
    setMaterial(id) { return change((s) => { s.material = { id, over: {} }; }, t('undo.material')); },
    setMaterialField(key, v) { return change((s) => { if (v === null) delete s.material.over[key]; else s.material.over[key] = v; }, t('undo.material')); },
    setSolver(key, v) { return change((s) => { setPath(s.solver, key, v); }, t('undo.solver')); },
    resetSolver() { return change((s) => { s.solver = solverDefaults(); s.sim.fem = newSetup().sim.fem; }, t('undo.solver')); },
    setStep(step) { return change((s) => { s.step = step; }, t('undo.step'), true); },
    setTab(tab) { S.tab = tab; S.msg = ''; render(); },
    // ------------------------------------------------------------------------------------------------ finish (downstream) steps
    addFinish(kind) { if (!FINISH_KINDS.includes(kind)) return null; return change((s) => { let n = 1; while (s.finish.some((f) => f.id === kind + n)) n++; s.finish.push({ id: kind + n, kind, text: '', minutes: 1 }); }, t('undo.finish')); },
    editFinish(k, patch) { return change((s) => { Object.assign(s.finish[k], patch); }, t('undo.finish')); },
    removeFinish(k) { return change((s) => { s.finish.splice(k, 1); }, t('undo.finish')); },
    moveFinish(k, d) { return change((s) => { const j = k + d; if (j < 0 || j >= s.finish.length) return; [s.finish[k], s.finish[j]] = [s.finish[j], s.finish[k]]; }, t('undo.finish')); },
    // ------------------------------------------------------------------------------------------------ part
    async measure() {
      const eng = await app.engine(), mesh = host.mesh();
      if (!mesh) throw new Error(t('msg.no_part'));
      const s = get(), key = [s.part.axis, s.part.parting, s.solver.slices, s.solver.cell, mesh.positions.length, mesh.indices.length, Array.from(mesh.positions.slice(0, 60)).join()].join('|');
      if (key !== S.geomKey) { S.geom = measureMesh(eng, mesh, s); S.geomKey = key; }
      S.draft = s.route.kind === 'closed-die' ? draftFaces(host.faces && host.faces.list ? host.faces.list() : [], S.geom.normal, s.part.draft) : [];
      return S.geom;
    },
    async measureNow() { try { await app.measure(); tell(t('msg.measured')); } catch (e) { tell(t('msg.failed', { msg: String((e && e.message) || e) })); } return S.geom; },
    buildCurrentJob() { const s = get(), mat = app.materialOf(s.material.id); if (!mat) throw new Error(t('msg.no_material')); return buildJob({ setup: s, geom: S.geom, material: mat }); },
    /** The volume balance alone (the Stock step), or null when the part is not measured yet. */
    stockPreview() { if (!S.geom || !S.engine) return null; try { return S.engine.mods.stock.volumeBalance(app.buildCurrentJob()); } catch { return null; } },
    // ------------------------------------------------------------------------------------------------ run
    async run() {
      if (S.busy) return null;
      if (S.readOnly) { tell(t('msg.read_only')); return null; }
      S.busy = true; S.progress = { overall: 0, step: 'stock' }; S.runStart = Date.now(); app.stopAnim(); tell(t('msg.running'));
      abort = new AbortController(); const signal = abort.signal;
      try {
        await app.measure();
        const job = app.buildCurrentJob();
        const res = await app.runJob(job, signal);
        if (signal.aborted) throw Object.assign(new Error('canceled'), { code: 'cancelled' });
        S.result = res; S.job = job; S.stale = false; S.preview = null; S.exportNote = ''; S.anim = null; S.simHit = res.sim ? res.sim.hit : femHit(res);
        const m = metrics(res), bad = errorsOf(res).length;
        tell(bad ? t('msg.run_errors', { n: bad }) : t('msg.done', { heats: m.heats ?? '-', hits: m.hits, passes: m.passes }));
        app.pushProblems();
        return res;
      } catch (e) { tell(e && e.code === 'cancelled' ? t('msg.cancelled') : t('msg.failed', { msg: String((e && e.message) || e) })); return null; } finally { S.busy = false; S.progress = null; abort = null; render(); }
    },
    async runJob(job, signal) {
      const onProgress = (p) => { if (!S.progress || p.overall >= S.progress.overall) { S.progress = p; S.onProgress?.(p); } };
      if (host.runner) { try { return await host.runner(job, { onProgress, signal }); } catch (e) { if (!(e && e.code === 'noworker')) throw e; } }   // a worker that cannot start: run in place
      return inPlaceRunner(await app.engine())(job, { onProgress, signal });
    },
    oneClick() { return app.run(); },
    cancel() { if (abort) abort.abort(); },
    /** The finite element model on one scheduled hit (an upset or a cogging bite). */
    async runSim(hit = S.simHit) {
      if (!S.result) { const r = await app.run(); if (!r) return null; }
      if (hit === null || hit === undefined) hit = femHit(S.result);
      if (hit === null) { tell(t('sim.none')); return null; }
      if (S.busy || S.readOnly) return null;
      if (!femInput(S.job, S.result, hit)) { tell(t('sim.not_this_step')); return null; }
      S.busy = true; S.progress = { overall: 0, step: 'sim' }; S.runStart = Date.now(); S.simHit = hit; tell(t('msg.simulating'));
      abort = new AbortController();
      try {
        const r = S.result, part = await app.runJob({ ...S.job, simOnly: { hit, result: { stock: r.stock, rolling: r.rolling, reducer: r.reducer, forging: r.forging, timeline: r.timeline } } }, abort.signal);
        r.sim = part.sim;
        r.warnings = r.warnings.filter((w) => !FEM_CODES.includes(w.code)).concat((part.warnings || []).map((w) => ({ ...w, vars: { ...w.vars, count: 1 } })));
        tell(r.sim && r.sim.stopped ? app.simStoppedText(r.sim) : t('msg.sim_done'));
        app.pushProblems();
        return r.sim;
      } catch (e) { tell(e && e.code === 'cancelled' ? t('msg.cancelled') : t('msg.failed', { msg: String((e && e.message) || e) })); return null; } finally { S.busy = false; S.progress = null; abort = null; render(); }
    },
    simStoppedText(sim) { return t('sim.stopped.' + sim.stopped, { percent: +(100 * sim.reduction).toFixed(1) }); },
    wording(w) { const k = 'w.' + w.code, r = t(k, { text: w.text, ...w.vars }); return r && r !== k && !String(r).startsWith('??') ? r : (w.text || w.code); },
    pushProblems() {
      try { host.problems?.(((S.result && S.result.warnings) || []).filter((w) => w.severity !== 'info').map((w) => ({ code: 'rollforge.' + w.code, severity: w.severity === 'error' ? 'error' : 'warning', text: app.wording(w) }))); } catch { /* no store */ }
    },
    // ------------------------------------------------------------------------------------------------ schedule edits (locks)
    editHit(row, patch) {
      const hit = row.hit;
      return replan((s) => {
        const old = s.forging.hits.find((h) => h.i === hit) || { i: hit, locked: true, x: +(row.x * 1000).toFixed(3), a: row.a ?? 0, gap: +(row.gap * 1000).toFixed(3) };
        s.forging.hits = s.forging.hits.filter((h) => h.i !== hit).concat([{ ...old, ...patch, locked: true }]);
      }, t('undo.lock'));
    },
    editPass(row, patch) {
      const k = passNo(row); if (k === null) { tell(t('sched.reducer_fixed')); return Promise.resolve(null); }
      return replan((s) => {
        const old = s.rolling.passes.find((p) => p.i === k) || { i: k, locked: true, gap: +(row.gap * 1000).toFixed(3), turn: row.turn ?? 0 };
        s.rolling.passes = s.rolling.passes.filter((p) => p.i !== k).concat([{ ...old, ...patch, locked: true }]);
      }, t('undo.lock'));
    },
    lockReheat(after) { return replan((s) => { s.heat.noReheatAfter = s.heat.noReheatAfter.filter((x) => x !== after); if (!s.heat.reheats.some((r) => r.after === after)) s.heat.reheats.push({ after, locked: true }); }, t('undo.reheat')); },
    forbidReheat(after) { return replan((s) => { s.heat.reheats = s.heat.reheats.filter((r) => r.after !== after); if (!s.heat.noReheatAfter.includes(after)) s.heat.noReheatAfter.push(after); }, t('undo.reheat')); },
    lockedCount() { const s = get(); return s.forging.hits.length + s.rolling.passes.length + s.heat.reheats.length + s.heat.noReheatAfter.length; },
    unlockAll() { return replan((s) => { s.forging.hits = []; s.rolling.passes = []; s.heat.reheats = []; s.heat.noReheatAfter = []; }, t('undo.unlock')); },
    // ------------------------------------------------------------------------------------------------ program, traveler, report, exports
    base() { return safeName(host.part?.().name) + '-forging'; },
    program() { return makeProgram(S.engine, S.result, S.job, { part: host.part?.().name || '', version: host.version || '' }); },
    /** The program text for the panel: { lines } or { error } (a refusal, in words). */
    preview() {
      if (!S.result) { tell(t('msg.run_first')); return null; }
      try { const s = get(), f = programFile(S.engine, app.program(), s, { base: app.base() }); S.preview = { lines: f.text.split('\n').slice(0, 400), total: f.text.split('\n').length - 1, name: f.name, dry: s.program.dryRun }; }
      catch (e) { S.preview = { error: String((e && e.message) || e) }; }
      render(); return S.preview;
    },
    saveProgram(format = 'gcode') {
      if (!S.result) { tell(t('msg.run_first')); return false; }
      try {
        const s = get(), f = programFile(S.engine, app.program(), s, { format, base: app.base() });
        S.exportNote = t('program.review') + (format === 'gcode' && s.program.dryRun ? ' ' + t('program.dry_on') : format === 'gcode' ? ' ' + t('program.dry_off') : '');
        return app.save(f.name, f.text, f.mime);
      } catch (e) { S.exportNote = String((e && e.message) || e); tell(S.exportNote); return false; }
    },
    copyDialect(from = 'generic') {
      const eng = S.engine; if (!eng) return null;
      return change((s) => {
        const base = from.startsWith('custom:') ? eng.mods.post.readDialect(s.program.custom.find((c) => 'custom:' + c.id === from).json) : eng.mods.post.DIALECTS[from];
        let n = 1; while (s.program.custom.some((c) => c.id === 'own' + n)) n++;
        const d = { ...base, id: 'own' + n, name: t('program.copy_name', { name: base.name }).slice(0, 80) };
        s.program.custom.push({ id: d.id, name: d.name, json: JSON.stringify(d, null, 1) }); s.program.dialect = 'custom:' + d.id;
      }, t('undo.dialect'), true);
    },
    saveDialect(id, json) {
      return change((s) => { const d = S.engine.mods.post.readDialect(json); const c = s.program.custom.find((x) => x.id === id); if (!c) throw new Error(t('msg.bad_setting', { path: id })); c.json = json; c.name = d.name; S.preview = null; }, t('undo.dialect'), true);
    },
    removeDialect(id) { return change((s) => { s.program.custom = s.program.custom.filter((c) => c.id !== id); if (s.program.dialect === 'custom:' + id) s.program.dialect = 'generic'; S.preview = null; }, t('undo.dialect'), true); },
    dialectOf(id) { return S.engine ? dialectOf(S.engine, get(), id) : null; },
    travelerHtml() { if (!S.result) return null; return S.engine.mods.traveler.buildTraveler({ part: host.part?.(), job: S.job, result: S.result, t, now: (host.clock?.() || '').slice(0, 10) }); },
    saveTraveler() { const h = app.travelerHtml(); if (!h) { tell(t('msg.run_first')); return false; } return app.save(app.base() + '-traveler.html', h, 'text/html'); },
    reportHtml() { if (!S.result) return null; return buildReport({ t, part: host.part?.() || {}, setup: get(), job: S.job, result: S.result, now: (host.clock?.() || '').slice(0, 10) }); },
    saveReport() { const h = app.reportHtml(); if (!h) { tell(t('msg.run_first')); return false; } return app.save(app.base() + '-report.html', h, 'text/html'); },
    save(name, data, mime) { if (!host.files) { tell(t('msg.no_files')); return false; } host.files.save(name, data, mime); tell(t('msg.saved', { name }) + (S.exportNote ? ' ' + S.exportNote : '')); return true; },
    exportData(format) {
      if (!S.result) { tell(t('msg.run_first')); return false; }
      S.exportNote = '';
      return guard(() => { const f = exportFile(S.engine, S.result, format, app.base()); return app.save(f.name, f.text, f.mime); }) || false;
    },
    // ------------------------------------------------------------------------------------------------ shared views
    bundle() { return S.result ? buildBundle({ part: host.part?.() || {}, setup: get(), result: S.result, job: S.job, comments: S.shared ? S.shared.comments : [], now: host.clock?.() }) : null; },
    saveShare() { const b = app.bundle(); if (!b) { tell(t('msg.run_first')); return false; } S.exportNote = ''; return app.save(app.base() + '.forgeshare.json', bundleText(b), 'application/json'); },
    saveInDrawing() {
      const b = app.bundle(); if (!b) { tell(t('msg.run_first')); return false; }
      const text = bundleText(b); if (text.length > 6e6) { tell(t('msg.too_big_to_keep')); return false; }
      if (!change((s) => { s.saved = text; }, t('undo.save_results'), true)) return false;
      tell(t('msg.in_drawing')); return true;
    },
    loadFromDrawing() { const s = get(); if (!s.saved) { tell(t('msg.nothing_saved')); return false; } return app.openShare(s.saved, { readOnly: false }); },
    openShare(text, { readOnly = true } = {}) {
      return guard(() => {
        const b = readBundle(text);
        S.result = b.result; S.job = b.job; S.shared = b; S.readOnly = readOnly; S.stale = false; S.preview = null; S.anim = null; S.simHit = b.result.sim ? b.result.sim.hit : null;
        tell(t(readOnly ? 'msg.share_opened' : 'msg.restored', { n: (b.comments || []).length })); return true;
      }) || false;
    },
    closeShare() { S.readOnly = false; S.shared = null; S.result = null; S.job = null; render(); },
    comment(text) { if (!S.shared) return null; return guard(() => { S.shared = addComment(S.shared, { author: host.user?.() || t('share.you'), text, at: host.clock?.() || null }); render(); return S.shared; }); },
    // ------------------------------------------------------------------------------------------------ animation
    startAnim({ play = true } = {}) {
      if (!S.result || !S.engine) { tell(t('msg.run_first')); return null; }
      app.stopAnim();
      const p = get().plot, list = S.engine.mods.animate.frames(S.result, S.job || {}, { n: p.frames, bands: p.bands, scheme: p.scheme === 'gray' ? 'gray' : 'heat' });
      if (!list.length) { tell(t('anim.none')); return null; }
      S.anim = { list, i: 0, n: list.length, playing: false, speed: p.speed };
      app.animStep(0);
      if (host.reducedMotion && host.reducedMotion()) tell(t('anim.reduced'));
      else if (play) app.playAnim();
      return S.anim;
    },
    playAnim() {
      if (!S.anim) return null;
      if (host.reducedMotion && host.reducedMotion()) { tell(t('anim.reduced')); return null; }
      if (timer) clearInterval(timer);
      if (S.anim.i + 1 >= S.anim.n) app.animStep(0);
      S.anim.playing = true;
      timer = setInterval(() => { if (!S.anim || S.anim.i + 1 >= S.anim.n) { app.stopAnim(); return; } app.animStep(S.anim.i + 1); }, 500 / (S.anim.speed || 1));
      render(); return S.anim;
    },
    animStep(i) {
      if (!S.anim) return null;
      const k = Math.min(S.anim.n - 1, Math.max(0, i)), f = S.anim.list[k]; S.anim.i = k;
      if (host.bodies) {
        host.bodies.show(f.bodies.slice(0, 1), t('anim.work'), WORK);
        if (f.bodies.length > 1) host.bodies.show(f.bodies.slice(1), t('anim.tools'), TOOLS); else host.bodies.clear(TOOLS);
      }
      render(); return k;
    },
    stopAnim() { if (timer) { clearInterval(timer); timer = null; } if (S.anim && S.anim.playing) { S.anim.playing = false; render(); } },
    clearAnim() { app.stopAnim(); S.anim = null; if (host.bodies) { host.bodies.clear(WORK); host.bodies.clear(TOOLS); } tell(t('anim.removed')); },
    // ------------------------------------------------------------------------------------------------ script
    scriptContext() {
      return { t, version: host.version || '', engine: () => app.engine(), getSetup: get, setSetup: (s) => { if (!S.readOnly) { host.setup.set(s, t('undo.script')); S.stale = !!S.result; } }, part: () => host.part?.() || {},
        lastResult: () => S.result, lastJob: () => S.job, write: async (n, d) => { app.save(n, d, 'text/plain'); }, runStudy: async () => { const r = await app.run(); if (!r) throw new Error(S.msg); return r; } };
    },
    script() { if (!S.script) S.script = createScript(app.scriptContext()); return S.script; },
    dispose() { app.stopAnim(); app.cancel(); },
  };
  host.onRefresh?.(() => render());
  host.onChange?.(() => { if (!S.readOnly) { S.geomKey = ''; if (S.result) { S.stale = true; S.msg = t('msg.stale'); } render(); } });
  return { app, S };
}
