/* SPDX-License-Identifier: Apache-2.0 */
/**
 * app.js - every action of the Injection Molding Simulation panel, with no DOM (the Node test drives it through a stand-in host).
 *
 *   host = {
 *     t(key, vars) -> string                      words (lang/en.json through api.t)
 *     setup: { get() -> setup | null, set(setup, label) }          the settings in the part (one undo step per set)
 *     faces: { available(), pick(fn) -> stop(), mark(refs), label(ref) }     faces picked in the 3D view (a ref = { name, at: [x, y, z] mm })
 *     surface({ h, onProgress }) -> Promise<{ nodes (mm, flat xyz), tris (flat), info }>      the part's boundary mesh from the host's mesher
 *     importer(name) -> Promise<module>           loads lib/mold/<name>.js (throws when the file is not there)
 *     runner?(job, { onProgress, signal }) -> Promise<Result>   a Web Worker run; without it the study runs in place
 *     poolSize?                                    studies at once (default 2)
 *     bodies: { show(bodies, name, group), clear(group), shown(group) }   display bodies in the 3D view
 *     files?: { save(name, data, mime) }            save a file (the browser download)
 *     problems?(list) · status?(text) · onChange(fn) · onRefresh?(fn) · part?() -> { name } · reducedMotion?() -> bool · clock?() -> ISO time
 *   }
 *   createMoldApp(host) -> { app, S }
 */
import { newSetup, readSetup, BASE_SEQUENCE, MOLD_MATERIALS, SOLVER_PARAMS, getPath } from '../mold/setup.js';
import { loadEngine, buildJob, createPool, inPlaceRunner, metrics, errorsOf } from '../mold/study.js';
import { compareMaterials, processWindow, runDoe, applyPath } from '../mold/batch.js';
import { boundsOf, autoMold, moldBodies, autoCooling, coolingAdvice } from '../mold/layout.js';
import { discover, contour, fillAnimation, probe as probeField, curvesOf, fillProgress, warpFieldIds } from '../mold/plotmath.js';
import { materialsApi, createScript } from '../mold/script.js';
import { buildReport } from '../mold/report.js';
import { toCsv, toVtk, toStl } from '../mold/export.js';
import { buildBundle, bundleText, readBundle, addComment } from '../mold/share.js';
import { keyRows } from '../mold/summary.js';

const clone = (v) => JSON.parse(JSON.stringify(v));
export const WIZARD = ['part', 'material', 'gates', 'cooling', 'process', 'run'];
export const TABS = ['wizard', 'results', 'plots', 'cost', 'compare', 'window', 'doe', 'bio', 'advanced', 'output'];
const sameRef = (a, b) => Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1], a.at[2] - b.at[2]) < 1e-6;
const MOLD_GROUP = 'moldblock', PLOT_GROUP = 'moldplot';

export function createMoldApp(host) {
  const t = (k, v) => host.t(k, v);
  const S = { busy: false, msg: '', engine: null, shell: null, bounds: null, surfaceInfo: null, result: null, resultFrom: null, progress: null, tab: 'wizard', readOnly: false, shared: null,
    compare: null, window: null, doe: null, gating: null, runnerRes: null, legend: null, anim: null, probeOut: null, curve: null, queue: [], warnings: [], stale: false, picking: null, pool: null, handles: [] };
  let stopPick = null, animTimer = null;
  const tell = (m) => { S.msg = m; try { host.status?.(m); } catch { /* no status line */ } S.onRender?.(); };
  const get = () => host.setup.get() || newSetup();
  const guard = (fn) => { try { return fn(); } catch (e) { tell(String((e && e.message) || e)); return null; } };
  const refuseRO = () => { if (S.readOnly) { tell(t('msg.read_only')); return true; } return false; };
  /** Change the settings through a function on a copy: checked by the reader, then one undo step. */
  const put = (fn, label, keepResult = false) => {
    if (refuseRO()) return;
    const s = clone(get()); fn(s);
    host.setup.set(readSetup(s), label);
    if (!keepResult) { S.stale = !!S.result; }
    S.onRender?.();   // the host's part-change event does not fire for a setting alone (found in the lab browser check): draw the panel again here
  };
  const nextId = (list, p) => { let n = 1; while (list.some((x) => x.id === p + n)) n++; return p + n; };

  const app = {
    t, S, get, guard, tell,
    // ------------------------------------------------------------------------------------------------ engine and materials
    async engine() {
      if (S.engine) return S.engine;
      S.engine = await loadEngine((n) => host.importer(n));
      S.mats = materialsApi(S.engine);
      return S.engine;
    },
    materials() { return S.mats ? S.mats.list() : []; },
    materialOf(id) { return S.mats ? S.mats.get(id) : null; },
    pool() {
      if (S.pool) return S.pool;
      S.pool = createPool({ size: host.poolSize || 2, runner: async (job, o) => {
        if (host.runner) { try { return await host.runner(job, o); } catch (e) { if (!(e && e.code === 'noworker')) throw e; } }   // a worker that cannot start: run in place
        return inPlaceRunner(await app.engine())(job, o);
      } });
      return S.pool;
    },
    // ------------------------------------------------------------------------------------------------ settings
    set(path, value, label) { return guard(() => put((s) => { if (!applyPath(s, path, value)) throw new Error(t('msg.bad_setting', { path })); }, label || t('undo.settings'))); },
    setMaterial(id) { return guard(() => { put((s) => { s.material = { id, over: {} }; }, t('undo.material')); }); },
    setMaterialField(key, v) { return guard(() => put((s) => { if (v === null) delete s.material.over[key]; else s.material.over[key] = v; }, t('undo.material'))); },
    setProcess(patch) { return guard(() => put((s) => { const { extra, ...rest } = patch; Object.assign(s.process, rest); if (extra) s.process.extra = { ...s.process.extra, ...extra }; if (rest.kind) s.process.extra = {}; }, t('undo.process'))); },
    setPack(list) { return guard(() => put((s) => { s.process.packProfile = list; }, t('undo.process'))); },
    setSequence(list) { return guard(() => put((s) => { s.sequence = list; }, t('undo.sequence'))); },
    setSolver(key, v) { return guard(() => put((s) => { const ks = key.split('.'); let o = s.solver; for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]]; o[ks[ks.length - 1]] = v; }, t('undo.solver'))); },
    resetSolver() { return guard(() => put((s) => { s.solver = newSetup().solver; }, t('undo.solver'))); },
    setSeqParam(seq, key, v) { return guard(() => put((s) => { s.seqParams[seq] = { ...(s.seqParams[seq] || {}), [key]: v }; }, t('undo.sequence'))); },
    setCost(patch) { return guard(() => put((s) => { Object.assign(s.cost, patch); }, t('undo.cost'))); },
    setStep(step) { return guard(() => put((s) => { s.step = step; }, t('undo.step'), true)); },
    setTab(tab) { S.tab = tab; S.msg = ''; S.onRender?.(); },
    // ------------------------------------------------------------------------------------------------ gates and faces
    addGate() {
      if (refuseRO()) return null;
      app.stopPick();
      if (!host.faces.available()) { tell(t('msg.no_faces')); return null; }
      S.picking = 'gate';
      stopPick = host.faces.pick((ref) => { app.addGateAt(ref); app.stopPick(); });
      tell(t('msg.pick_gate')); return true;
    },
    addGateAt(ref, extra = {}) {
      let id;
      guard(() => put((s) => { id = nextId(s.gates, 'g'); s.gates.push({ id, ref: { name: ref.name || 'point', at: ref.at.slice() }, kind: 'open', diameter: 2, openTime: 0, closeTime: null, ...extra }); }, t('undo.gate_add')));
      try { host.faces.mark(get().gates.map((g) => g.ref)); } catch { /* no marks */ }
      return id;
    },
    editGate(id, patch) { return guard(() => put((s) => { Object.assign(s.gates.find((g) => g.id === id), patch); }, t('undo.gate_edit'))); },
    removeGate(id) { return guard(() => { put((s) => { s.gates = s.gates.filter((g) => g.id !== id); }, t('undo.gate_remove')); try { host.faces.mark(get().gates.map((g) => g.ref)); } catch { /* none */ } S.onRender?.(); }); },
    stopPick() { if (stopPick) { try { stopPick(); } catch { /* gone */ } } stopPick = null; S.picking = null; S.onRender?.(); },
    // ------------------------------------------------------------------------------------------------ mold creator (G3) and cooling
    boundsMm() { return S.bounds; },
    autoMold() {
      if (!S.bounds) { tell(t('msg.mesh_first')); return null; }
      const m = autoMold(S.bounds, { margin: get().mold.margin });
      guard(() => put((s) => { s.mold.auto = true; s.mold.size = m.size.map((x) => +x.toFixed(1)); }, t('undo.mold')));
      return m;
    },
    setMold(patch) { return guard(() => put((s) => { Object.assign(s.mold, patch); if (patch.size) s.mold.auto = false; }, t('undo.mold'))); },
    showMold() {
      if (!S.bounds) { tell(t('msg.mesh_first')); return 0; }
      const m = get().mold, bodies = moldBodies(S.bounds, m.auto ? { ...autoMold(S.bounds, { margin: m.margin }) } : m);
      const n = host.bodies.show(bodies, t('mold.body'), MOLD_GROUP); tell(t('mold.shown', { n })); return n;
    },
    clearMold() { return host.bodies.clear(MOLD_GROUP); },
    suggestCooling() { const th = S.shell ? Math.max(...Array.from(S.shell.thickness)) * 1e3 : 2; return coolingAdvice(th); },
    applyCoolingAdvice() { const a = app.suggestCooling(); return guard(() => put((s) => { Object.assign(s.cooling, a, { mode: 'auto' }); }, t('undo.cooling'))); },
    coolingChannels() { return S.bounds ? autoCooling(S.bounds, get().cooling) : []; },
    // ------------------------------------------------------------------------------------------------ mesh
    async mesh({ h = get().mesh.h } = {}) {
      if (S.busy) return null;
      S.busy = true; tell(t('msg.meshing'));
      try {
        const eng = await app.engine();
        const sf = await host.surface({ h, onProgress: () => {} });
        let shell = null, warnings = [];
        const g = eng.mods.geometry;
        let via = 'surface';
        if (g && typeof g.buildShell === 'function') {
          try {
            const mm = Float64Array.from(sf.nodes, (x) => x * 1e-3), r = g.buildShell(sf.tets10 ? { nodes: mm, tets10: sf.tets10 } : { nodes: mm, tris: sf.tris }, {});
            shell = r.shell; via = 'geometry';
            warnings = ((r.report && r.report.warnings) || []).map((w) => (typeof w === 'string' ? { code: 'geometry', severity: 'warn', text: w } : { code: w.code || 'geometry', severity: w.severity || 'warn', text: w.text || w.message || String(w.code) }));
          } catch (e) { warnings = [{ code: 'geometry_failed', severity: 'warn', text: String((e && e.message) || e) }]; shell = null; }
        }
        if (!shell) throw new Error(warnings.length ? warnings[0].text : t('w.module_missing', { module: 'geometry' }));   // no second, cruder shell builder: say why
        S.shell = shell; S.bounds = boundsOf(sf.nodes); S.surfaceInfo = sf.info || {}; S.shellWarnings = warnings; S.result = null; S.legend = null; S.stale = false; S.meshStale = false;
        tell(t('msg.meshed', { tris: shell.tris.length / 3, nodes: shell.nodes.length / 3, via })); return shell;
      } catch (e) { tell(t('msg.failed', { msg: String((e && e.message) || e) })); return null; } finally { S.busy = false; S.onRender?.(); }
    },
    /** Use a shell that is already made (a test, a script, a shared view). */
    useShell(shell) { S.shell = shell; S.bounds = boundsOf(shell.nodes.map((x) => x * 1e3)); S.result = null; S.legend = null; },
    // ------------------------------------------------------------------------------------------------ run
    job(over = {}) {
      const s = over.setup || get(), mat = app.materialOf(s.material.id);
      return buildJob({ setup: s, shell: S.shell, material: mat });
    },
    problemsOfSetup() {
      const s = get(), out = [];
      if (!S.shell) out.push('mesh_first');
      if (!s.material.id || (S.mats && S.mats.available && !app.materialOf(s.material.id))) out.push('no_material');
      if (!s.gates.length) out.push('no_gate');
      if (s.cooling.mode === 'custom' && !s.cooling.channels.length) out.push('no_channels');
      return out;
    },
    async run({ sequence } = {}) {
      if (S.busy) return null;
      if (S.readOnly) { tell(t('msg.read_only')); return null; }
      if (!S.shell || S.meshStale) { const m = await app.mesh(); if (!m) return null; }
      await app.engine();
      const bad = app.problemsOfSetup().filter((c) => c !== 'mesh_first');
      if (bad.length) { tell(t('msg.cannot_run', { why: bad.map((c) => t('w.' + c)).join(' ') })); return null; }
      S.busy = true; S.progress = { overall: 0 }; S.runStart = Date.now(); tell(t('msg.running'));
      try {
        const job = app.job(); if (sequence) job.sequence = sequence;
        const h = app.pool().submit(job, { label: 'study', onProgress: (p) => { S.progress = p; S.onProgress?.(p); } });
        S.handles = [h];
        const res = await h.promise;
        S.result = res; S.resultFrom = sequence ? null : 'run'; S.legend = null; S.stale = false;
        S.warnings = (res.warnings || []).slice();
        const m = metrics(res), bad2 = errorsOf(res);
        tell(bad2.length ? t('msg.run_errors', { n: bad2.length }) : t('msg.done', { cycle: m.cycle === null ? '-' : +m.cycle.toPrecision(4) }));
        app.pushProblems();
        return res;
      } catch (e) { tell(e && e.code === 'cancelled' ? t('msg.cancelled') : t('msg.failed', { msg: String((e && e.message) || e) })); return null; } finally { S.busy = false; S.progress = null; S.onRender?.(); }
    },
    cancel() { app.pool().cancelAll(); },
    /** One click: mesh the part, then run the whole study. */
    async oneClick() { const sh = (S.shell && !S.meshStale) ? S.shell : await app.mesh(); if (!sh) return null; return app.run(); },
    pushProblems() {
      try {
        host.problems?.([...(S.warnings || []), ...((S.result && S.result.defects) || []).map((d) => ({ code: d.kind, severity: d.severity, text: d.text }))].filter((w) => w.severity !== 'info')
          .map((w) => ({ code: 'injmold.' + w.code, severity: w.severity === 'error' ? 'error' : 'warning', text: app.wording(w) })));
      } catch { /* no store */ }
    },
    wording(w) { const k = 'w.' + (w.code || ''); const r = t(k, w.vars || {}); const out = r && r !== k && !String(r).startsWith('??') ? r : (w.text || w.code); return w.code === 'step_failed' && w.text ? out + ' ' + (w.step ? w.step + ': ' : '') + w.text : out; },
    // ------------------------------------------------------------------------------------------------ analyses on the same setup
    async gateSuggest() {
      if (!S.shell || S.meshStale) { const m = await app.mesh(); if (!m) return null; }
      await app.engine();
      const job = app.job(); job.sequence = ['gating'];
      return guard(async () => { const r = await app.pool().submit(job, { label: 'gating' }).promise; const g = r.gating; S.gating = g ? { ...g, candidates: (g.candidates || (g.regions || []).flatMap((q) => q.candidates.slice(0, 5))).map((c) => ({ ...c, pos: c.pos || [0, 1, 2].map((d) => S.shell.nodes[3 * c.nodeIndex + d]) })) } : null; tell(S.gating ? t('gate.found', { n: (S.gating.candidates || []).length }) : t('gate.none')); S.onRender?.(); return S.gating; });
    },
    useCandidate(i) { const c = S.gating && S.gating.candidates && S.gating.candidates[i]; if (!c) return null; return app.addGateAt({ name: 'suggested', at: c.pos.map((x) => x * 1e3) }); },
    async runnerBalance() {
      if (!S.shell || S.meshStale) { const m = await app.mesh(); if (!m) return null; }
      await app.engine();
      const job = app.job(); job.sequence = ['runner'];
      return guard(async () => { const r = await app.pool().submit(job, { label: 'runner' }).promise; S.runnerRes = r.runner || null; tell(S.runnerRes ? t('runner.done') : t('runner.none')); S.onRender?.(); return S.runnerRes; });
    },
    async compareMaterials() {
      if (!S.shell || S.meshStale) { const m = await app.mesh(); if (!m) return null; }
      await app.engine(); const s = get();
      return guard(async () => {
        S.busy = true; S.progress = { overall: 0 }; S.runStart = Date.now(); tell(t('msg.comparing')); S.onRender?.();
        try { S.compare = await compareMaterials({ pool: app.pool(), setup: s, materials: s.compare.materials, build: (v) => app.job({ setup: v.setup }), onEach: (r, i, n) => { S.progress = { overall: i / n }; S.onRender?.(); } }); tell(t('msg.compared', { n: S.compare.length })); }
        finally { S.busy = false; S.progress = null; S.onRender?.(); }
        return S.compare;
      });
    },
    setCompare(list) { return guard(() => put((s) => { s.compare.materials = list; }, t('undo.compare'))); },
    async processWindow() {
      if (!S.shell || S.meshStale) { const m = await app.mesh(); if (!m) return null; }
      await app.engine(); const s = get();
      return guard(async () => {
        S.busy = true; S.progress = { overall: 0 }; S.runStart = Date.now(); tell(t('msg.sweeping')); S.onRender?.();
        try { S.window = await processWindow({ pool: app.pool(), setup: s, build: (v) => app.job({ setup: v.setup }), onEach: (r, i, n) => { S.progress = { overall: i / n }; S.onRender?.(); } }); tell(t('msg.window_done', { ok: S.window.okCount, n: S.window.cells.length })); }
        finally { S.busy = false; S.progress = null; S.onRender?.(); }
        return S.window;
      });
    },
    async runDoe() {
      if (!S.shell || S.meshStale) { const m = await app.mesh(); if (!m) return null; }
      await app.engine(); const s = get();
      return guard(async () => {
        S.busy = true; S.progress = { overall: 0 }; S.runStart = Date.now(); tell(t('msg.doe_running')); S.onRender?.();
        try { S.doe = await runDoe({ pool: app.pool(), setup: s, build: (v) => app.job({ setup: v.setup }), onEach: (r, i, n) => { S.progress = { overall: i / n }; S.onRender?.(); } }); tell(t('msg.doe_done', { n: S.doe.runs.length, ok: S.doe.feasible })); }
        finally { S.busy = false; S.progress = null; S.onRender?.(); }
        return S.doe;
      });
    },
    /** Put the best DOE point into the settings (one undo step). */
    applyBest() { const b = S.doe && S.doe.best; if (!b) return null; return guard(() => put((s) => { S.doe.factors.forEach((p, i) => applyPath(s, p, +b.point[i].toPrecision(6))); }, t('undo.doe'))); },
    // ------------------------------------------------------------------------------------------------ plots (O1)
    fields() { return S.result && S.shell ? discover(S.result, S.shell) : []; },
    setPlot(patch) { return guard(() => { put((s) => { Object.assign(s.plot, patch); }, t('undo.plot'), true); S.onRender?.(); }); },
    plotField() { const id = get().plot.field; return app.fields().find((f) => f.id === id) || null; },
    showPlot() {
      return guard(() => {
        const f = app.plotField(), p = get().plot;
        if (!f) { tell(t('plot.none')); return 0; }
        const disp = warpFieldIds.includes(f.id) && S.result.warp ? S.result.warp.disp : null;
        const c = contour(S.shell, f, { scheme: p.scheme, bands: p.bands, lo: p.lo, hi: p.hi, beside: p.beside, disp, scale: p.scale, surface: host.display ? host.display() : null });
        if (!c || !c.bodies.length) { tell(t('plot.none')); return 0; }
        if (c.triangles > 60000) { tell(t('plot.too_big', { n: c.triangles })); return 0; }
        const n = host.bodies.show(c.bodies, f.id, PLOT_GROUP); S.legend = { ...c, id: f.id }; S.anim = null; app.stopAnim();
        tell(t('plot.shown', { n })); return n;
      });
    },
    clearPlot() { app.stopAnim(); const ok = host.bodies.clear(PLOT_GROUP); S.legend = null; S.anim = null; tell(ok ? t('plot.removed') : t('plot.none_shown')); return ok; },
    /** Fill animation: frames drawn as display bodies. Reduced motion: no timer, the person steps through with Next/Previous. */
    startAnim() {
      const f = app.fields().find((q) => q.id === 'fill.frontTime'); if (!f) { tell(t('anim.none')); return null; }
      const p = get().plot, a = fillAnimation(S.shell, f, { scheme: p.scheme, bands: p.bands, frames: p.frames, beside: p.beside, surface: host.display ? host.display() : null });
      if (!a) { tell(t('anim.none')); return null; }
      S.anim = { a, i: 0, n: a.times.length, playing: false }; app.animStep(0);
      const reduce = !!(host.reducedMotion && host.reducedMotion());
      if (!reduce) { S.anim.playing = true; animTimer = setInterval(() => { if (S.anim.i + 1 >= S.anim.n) { app.stopAnim(); return; } app.animStep(S.anim.i + 1); }, 450); } else tell(t('anim.reduced'));
      return S.anim;
    },
    animStep(i) {
      if (!S.anim) return null;
      const k = Math.min(S.anim.n - 1, Math.max(0, i)), c = S.anim.a.frame(k); S.anim.i = k;
      if (c && c.bodies.length) { host.bodies.show(c.bodies, 'fill ' + (k + 1) + '/' + S.anim.n, PLOT_GROUP); S.legend = { ...c, id: 'fill.frontTime' }; }
      S.onRender?.(); return k;
    },
    stopAnim() { if (animTimer) { clearInterval(animTimer); animTimer = null; } if (S.anim) { S.anim.playing = false; S.onRender?.(); } },   // redraw: the Stop button must go when the fill has played to its end
    probe(p) { const f = app.plotField(); if (!f) return null; S.probeOut = probeField(S.shell, f, p); S.onRender?.(); return S.probeOut; },
    curves() { const out = curvesOf(S.result || {}); const ft = app.fields().find((f) => f.id === 'fill.frontTime'); if (ft && ft.where === 'node' && S.shell.area) out.unshift(fillProgress(S.shell, ft.values)); return out; },
    // ------------------------------------------------------------------------------------------------ output: export, report, share, drawing
    save(name, data, mime) { if (!host.files) { tell(t('msg.no_files')); return false; } host.files.save(name, data, mime); tell(t('msg.saved', { name })); return true; },
    exportData(fmt, ids) {
      if (!S.result) { tell(t('msg.run_first')); return false; }
      const base = (host.part?.().name || 'part').replace(/[^A-Za-z0-9_-]/g, '_') + '-molding';
      if (fmt === 'csv') return app.save(base + '.csv', toCsv(S.shell, S.result, ids), 'text/csv');
      if (fmt === 'vtk') return app.save(base + '.vtk', toVtk(S.shell, S.result, ids, base), 'text/plain');
      if (fmt === 'stl') return app.save(base + '.stl', toStl(S.shell, { disp: S.result.warp && S.result.warp.disp, name: base }), 'model/stl');
      return false;
    },
    makeReport(fields) {
      if (!S.result) { tell(t('msg.run_first')); return null; }
      return buildReport({ t, part: host.part?.() || {}, setup: get(), material: app.materialOf(get().material.id), shell: S.shell, result: S.result, fields, now: host.clock?.() });
    },
    saveReport(fmt, fields) {
      const r = app.makeReport(fields); if (!r) return false;
      const base = (host.part?.().name || 'part').replace(/[^A-Za-z0-9_-]/g, '_') + '-molding-report';
      return fmt === 'pdf' ? app.save(base + '.pdf', r.pdf, 'application/pdf') : app.save(base + '.html', r.html, 'text/html');
    },
    bundle() { if (!S.result) return null; return buildBundle({ part: { name: host.part?.().name || '', bounds: S.bounds }, setup: get(), shell: S.shell, result: S.result, comments: S.shared ? S.shared.comments : [], now: host.clock?.() }); },
    saveShare() { const b = app.bundle(); if (!b) { tell(t('msg.run_first')); return false; } return app.save(((host.part?.().name || 'part').replace(/[^A-Za-z0-9_-]/g, '_')) + '.moldshare.json', bundleText(b), 'application/json'); },
    /** Keep the results in the drawing (setup.saved): one undo step. */
    saveInDrawing() { const b = app.bundle(); if (!b) { tell(t('msg.run_first')); return false; } return guard(() => { put((s) => { s.saved = bundleText(b); }, t('undo.save_results'), true); tell(t('msg.in_drawing')); return true; }); },
    loadFromDrawing() { const s = get(); if (!s.saved) { tell(t('msg.nothing_saved')); return false; } return app.openShare(s.saved, { readOnly: false }); },
    /** Open a shared view (file text): read only; the shell, result and comments are shown, nothing in the part changes. */
    openShare(text, { readOnly = true } = {}) {
      return guard(() => {
        const b = readBundle(text);
        S.shell = b.shell; S.bounds = b.part && b.part.bounds ? b.part.bounds : boundsOf(b.shell.nodes.map((x) => x * 1e3)); S.result = b.result; S.shared = b; S.readOnly = readOnly; S.legend = null; S.warnings = (b.result.warnings || []).slice();
        tell(t(readOnly ? 'msg.share_opened' : 'msg.restored', { n: (b.comments || []).length })); S.onRender?.(); return true;
      });
    },
    closeShare() { S.readOnly = false; S.shared = null; S.result = null; S.shell = null; S.onRender?.(); },
    comment(text, field) {
      if (!S.shared) { tell(t('msg.no_share')); return null; }
      return guard(() => { const b = addComment({ ...S.shared, shell: S.shell, result: S.result }, { author: host.user?.() || t('share.you'), text, field, now: host.clock?.() }); S.shared = { ...b, shell: S.shell, result: S.result }; S.onRender?.(); return b; });
    },
    /** O4 push: gate and runner as display features, a wall-thickness list as a file; the part's own solid is never changed from here. */
    pushFeatures() {
      const s = get(), bodies = s.gates.map((g) => ({ name: 'gate ' + g.id, color: '#d32f2f', box: [g.ref.at[0] - g.diameter / 2, g.ref.at[1] - g.diameter / 2, g.ref.at[2] - g.diameter / 2, g.ref.at[0] + g.diameter / 2, g.ref.at[1] + g.diameter / 2, g.ref.at[2] + g.diameter / 2] }));
      if (!bodies.length) { tell(t('msg.no_gate')); return 0; }
      const n = host.bodies.show(bodies, t('push.gates'), 'moldfeat'); tell(t('push.done', { n })); return n;
    },
    thicknessCsv() { if (!S.shell) return null; const T = S.shell.thickness, rows = ['triangle,thickness_mm']; for (let i = 0; i < T.length; i++) rows.push(i + ',' + +(T[i] * 1e3).toPrecision(5)); return rows.join('\n') + '\n'; },
    // ------------------------------------------------------------------------------------------------ script
    scriptContext() {
      const files = {};
      return { t, getSetup: get, setSetup: (s, label) => { if (!S.readOnly) host.setup.set(s, t('undo.script')); }, getShell: () => S.shell, materialOf: (id) => app.materialOf(id), pool: app.pool(), part: () => host.part?.() || {},
        lastResult: () => S.result, write: async (n, d) => { files[n] = d; app.save(n, d, typeof d === 'string' ? 'text/plain' : 'application/octet-stream'); }, runStudy: async (s) => { const r = await app.run(); if (!r) throw new Error(S.msg); return r; }, files };
    },
    script() { if (!S.script) S.script = createScript(app.scriptContext()); return S.script; },
    keyRows() { return S.result ? keyRows(S.result, t) : []; },
    dispose() { app.stopAnim(); app.stopPick(); app.cancel?.(); },
  };
  host.onRefresh?.(() => S.onRender?.());
  host.onChange?.(() => { if (S.shell && !S.readOnly) { S.meshStale = true; S.stale = !!S.result; S.msg = t('msg.stale'); S.onRender?.(); } });
  return { app, S };
}
export { BASE_SEQUENCE, MOLD_MATERIALS, SOLVER_PARAMS, getPath };
