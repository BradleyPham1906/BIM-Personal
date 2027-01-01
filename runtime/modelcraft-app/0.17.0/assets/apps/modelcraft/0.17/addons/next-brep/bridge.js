/* SPDX-License-Identifier: Apache-2.0 */
/**
 * bridge.js — the Surfaces panel's solid commands on the `nextbrep` engine. A solid goes over as STEP (the one format both
 * engines read and write), which keeps the order of the faces, so their names are carried across by place. The engine's result
 * comes back the same way and must arrive exact; anything else (a refusal, a result that is not exact, a crash) leaves the
 * command to Exact Solids' own run, and the status line says so.
 *
 * Sweep a solid (one more command in the panel while this add-on is on): the app's first exact engine (smlib) is asked first; only
 * when it refuses is the sweep made by next.BREP, handed back and checked (kernel-nextbrep/fallback.js) before it is kept. The
 * status line names the engine that built it. The command, its group and its words leave with the add-on.
 */
import { createNurbsEngine } from '../../kernel/engine-nurbs.js';
import { createNextBrepEngine } from './kernel-nextbrep/index.js';
import { createFallback, AGREE } from './kernel-nextbrep/fallback.js';

const BOOL = { 'solid.union': 'union', 'solid.subtract': 'subtract', 'solid.intersect': 'intersect' };
const FEATURE = { 'solid.fillet': 'fillet', 'solid.fillet_edges': 'fillet', 'solid.chamfer_edges': 'chamfer', 'solid.shell': 'shell' };
const DIR = '../../../../../vendor/nextbrep/0.41.0/';
const at = (file) => { try { return new URL(DIR + file, import.meta.url).href; } catch { return new URL('/assets/vendor/nextbrep/0.41.0/' + file, globalThis.location.href).href; } };
const coded = (code, vars = {}) => Object.assign(new Error(code), { code, vars });
/** The sweep of a solid: one face of the solid picked; it is turned `angle` about the axis and moved `length` along it, `times` over. */
const SWEEP = 'solid.sweep_solid';
const SWEEP_DEF = Object.freeze({ label: 'xs.nb.sweep.label', needs: [], more: 'surface', options: { origin: [0, 0, 0], axis: [0, 0, 1], angle: 0, length: 10, times: 1 } });   // (`length`, not `distance`: the panel refuses a distance of 0, and a turn alone has none)
/** The first engine as the app's Exact Solids loads it (the same module address), fetched when the sweep is first started. */
async function firstEngine(N) {
  const [K, XS] = await Promise.all([import('../../kernel-smlib/index.js'), import('../exact-solids/surfaces.js')]);
  const url = XS.SMLIB_URL;
  let href;
  try { href = new URL('../../../../../' + url.slice('/assets/'.length), import.meta.url).href; } catch { href = new URL(url, globalThis.location.href).href; }
  const S = K.createSmlibEngine({ nurbs: N, spare: true, load: () => import(href).then((m) => m.default()) });
  await S.ready();
  return S;
}
/** The panel's numbers as the contract's motion (null: neither an angle nor a distance). */
export function sweepMotion(a) {
  const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d), vec = (v, d) => (Array.isArray(v) && v.length === 3 && v.every((x) => Number.isFinite(Number(x))) ? v.map(Number) : d);
  const times = Math.max(1, Math.round(num(a.times, 1)));
  let axis = vec(a.axis, [0, 0, 1]), l = Math.hypot(...axis);
  if (!(l > 0)) return null;
  axis = axis.map((x) => x / l);
  const base = vec(a.origin, [0, 0, 0]);
  let turn = num(a.angle, 0) * Math.PI / 180 * times, far = num(a.length, 0) * times;
  if (!turn && !far) return null;
  if (!turn) return { kind: 'translate', vector: axis.map((x) => x * far) };
  if (!far) return { kind: 'rotate', base, axis, angle: turn };
  if (far < 0) { axis = axis.map((x) => -x); turn = -turn; far = -far; }
  const turns = Math.abs(turn) / (2 * Math.PI);
  return { kind: 'screw', base, axis, pitch: far / turns, turns, ...(turn < 0 ? { leftHanded: true } : {}) };
}

/** load(generation) → the engine's initialized module; a Node test passes its own. */
export function makeBridge(t, fetchModule = null, opts = {}) {
  const engine = createNextBrepEngine({
    load: fetchModule || ((generation) => import(at('brep_ext.js') + (generation ? '?g=' + generation : '')).then((m) => m.default({ module_or_path: at('brep_ext_bg.wasm') }).then(() => m))),
  });
  const nurbsOf = new WeakMap();   // a host's cc-nurbs namespace → its engine
  let host = null, original = null, loading = null, broken = false;
  const firstOf = new WeakMap();   // a host's cc-nurbs namespace → { engine | null, loading | null, failed }
  const makeFirst = opts.first || firstEngine;
  function loadFirst(N) {
    let k = firstOf.get(N);
    if (!k) { k = { engine: null, loading: null, failed: false }; firstOf.set(N, k); }
    if (!k.engine && !k.loading) { k.failed = false; k.loading = Promise.resolve().then(() => makeFirst(N)).then((S) => { k.engine = S; }, () => { k.failed = true; }).finally(() => { k.loading = null; }); }
    return k.loading || Promise.resolve();
  }
  const load = () => loading || (loading = engine.ready().then(() => { broken = false; }, () => { broken = true; }).finally(() => { loading = null; }));
  const nurbs = (N) => { let E = nurbsOf.get(N); if (!E) { E = createNurbsEngine(N); nurbsOf.set(N, E); } return E; };

  /** The solid `sid` as a solid of `engine`, its faces named as they are here (a face with no name: `~` and its id). */
  function over(N, E, doc, sid, made) {
    const h = E.adopt(doc, sid);
    try {
      const names = N.solid.facesOf(doc, sid).map((it) => it.name || '~' + it.id);
      const first = engine.importSolid(E.exportSolid(h, { as: ['step'] }), { measure: false }).solid;
      made.push(first);
      const data = engine.exportSolid(first, { as: ['krn.nextbrep'] });
      if (data['krn.nextbrep'].names.length !== names.length) throw coded('krn.err.failed', { cause: 'handover' });
      data['krn.nextbrep'].names = names;
      const solid = engine.importSolid(data, { measure: false }).solid;
      made.push(solid);
      return solid;
    } finally { E.dispose(h); }
  }
  /** The same solid laid out again from its exact topology: the faces in the same order, joined by that topology. */
  function layOut(N, d, tol) {
    const topo = N.solid.topologyOf(d.doc, d.id);
    if (!topo) throw coded('krn.err.failed', { cause: 'display' });
    try {
      const laid = N.brep.toFaces(topo, { tol });
      const list = laid.items.map((it) => ({ surface: it.surface, trim: it.trim, name: '' }));
      const r = N.solid.addFaces(N.doc.newDoc(), list, '', tol, { brep: laid.brep });
      const its = N.solid.facesOf(r.doc, r.id);
      return { id: r.id, doc: { ...r.doc, solids: r.doc.solids.map((x) => (x.id === r.id ? { ...x, brep: { ...N.brep.withSig(laid.brep, its), tol } } : x)) } };
    } catch (e) {
      if (!e || (typeof e.code !== 'string' && typeof e.why !== 'string')) throw e;
      throw coded('krn.err.failed', { cause: 'display' });
    }
  }
  /** The engine's solid back into the panel's document, in place of `remove`. */
  function back(N, E, doc, solid, remove, name, tol) {
    const data = engine.exportSolid(solid, { as: ['step', 'krn.nextbrep'] });
    const names = data['krn.nextbrep'].names.map((n) => (n.startsWith('~') ? '' : n.replace(/~/g, '')));
    const got = E.importSolid(data, { require: 'exact', tol });
    try {
      // What cc-nurbs cannot close in triangles from the file as read (a corner blend: its faces are not joined by the topology),
      // it lays out again from the exact topology the file gave; what still does not close is not handed over.
      let d = E.docOf(got.solid), relaid = false, mesh = null;
      try { const m = E.tessellate(got.solid, { tol }); mesh = { closed: m.closed, volume: m.volume, triangles: m.triangles }; }
      catch (e) { if (!e || typeof e.code !== 'string') throw e; d = layOut(N, d, tol); relaid = true; }
      const its = N.solid.facesOf(d.doc, d.id);
      if (its.length !== names.length) throw coded('krn.err.failed', { cause: 'handover' });
      let out = doc;
      for (const sid of remove) out = N.solid.removeSolid(out, sid, { faces: true });
      // The solid as the file was read is moved in whole (faces, trims, topology), under new ids: sewing its faces again from
      // their outlines alone cannot join a corner blend's tangent faces.
      const made = N.solid.solid(d.doc, d.id), topo = N.solid.topologyOf(d.doc, d.id);
      const used = new Set([...out.items.map((i) => i.id), ...(out.solids || []).map((b) => b.id)]);
      const fresh = (letter, from) => { let n = from; while (used.has(letter + n)) n++; used.add(letter + n); return letter + n; };
      const items = its.map((it, i) => ({ ...it, id: fresh('s', out.items.length + 1), name: names[i] }));
      const id = fresh('b', (out.solids || []).length + 1);
      const rec = { ...made, id, name: String(name || '').slice(0, 80), faces: items.map((i) => i.id), ...(topo ? { brep: { ...N.brep.withSig(topo, items), tol: (made.brep && made.brep.tol) || tol } } : {}) };
      out = { ...out, items: [...out.items, ...items], solids: [...(out.solids || []), rec] };
      if (topo && N.solid.exactWhy(out, id)) throw coded('krn.err.failed', { cause: 'handover' });
      if (relaid) {
        try { const m = N.solid.mesh(out, id, { tol }); mesh = { closed: m.report.closed, volume: m.report.volume, triangles: m.indices.length / 3 }; }
        catch (e) { if (!e || typeof e.code !== 'string') throw e; throw coded('krn.err.failed', { cause: 'display' }); }
      }
      return { doc: out, id, ids: rec.faces, faces: got.faces, volume: got.volume, area: got.area, mesh, names };
    } finally { E.dispose(got.solid); }
  }

  function command(N, doc, id, args, hooks) {
    const E = nurbs(N), tol = args.tol || N.solid.TOL, made = [];
    try {
      let res, remove, name, op;
      if (BOOL[id]) {
        op = BOOL[id];
        const a = N.solid.solid(doc, args.a), b = N.solid.solid(doc, args.b);
        if (!a || !b) return null;
        res = engine.boolean(over(N, E, doc, args.a, made), over(N, E, doc, args.b, made), op, { require: 'exact' });
        remove = args.keep ? [] : [args.a, args.b]; name = args.name || a.name || '';
      } else {
        op = FEATURE[id];
        const picked = id === 'solid.fillet' ? [args.a, args.b] : Array.isArray(args.faces) && args.faces.length ? args.faces : ((hooks && hooks.picks && hooks.picks()) || []).map((p) => p.id);
        if (!picked.length || (op !== 'shell' && picked.length % 2)) return null;
        const sa = N.solid.solidOf(doc, picked[0]);
        if (!sa || picked.some((f) => { const s = N.solid.solidOf(doc, f); return !s || s.id !== sa.id; }) || N.solid.exactWhy(doc, sa.id)) return null;
        const h = over(N, E, doc, sa.id, made), rows = engine.faces(h).faces, nameOf = (fid) => rows[sa.faces.indexOf(fid)].name;
        if (op === 'shell') res = engine.feature('shell', h, { open: picked.map(nameOf), thickness: args.thickness, name: 'shell' }, { require: 'exact' });
        else {
          const edges = [];
          for (let i = 0; i < picked.length; i += 2) edges.push({ faces: [nameOf(picked[i]), nameOf(picked[i + 1])] });
          res = engine.feature(op, h, { edges, ...(op === 'fillet' ? { radius: args.radius } : { distance: args.distance }), chain: true, name: op }, { require: 'exact' });
        }
        remove = [sa.id]; name = sa.name || '';
      }
      made.push(res.solid);
      const out = back(N, E, doc, res.solid, remove, name, tol);
      const num = (v) => String(Math.round(v * 100) / 100);
      hooks && hooks.status && hooks.status(t('status.done', { what: t('what.' + op), faces: out.faces, volume: num(out.volume) }));
      const report = { op, method: 'exact', faces: out.faces, volume: out.volume, area: out.area, tol, deviation: 0, residual: 0, closedAgain: !!out.mesh.closed, openAgain: 0,
        volumeAgain: out.mesh.volume, triangles: out.mesh.triangles, engine: 'nextbrep', contract: 1, made: out.names.filter((n) => n.startsWith(op + '.')) };
      return { doc: out.doc, ids: out.ids, report, problems: [] };
    } finally {
      for (const s of made) { try { engine.dispose(s); } catch { /* gone, or the engine crashed */ } }
    }
  }

  /** A solid of the cc-nurbs engine into the panel's document as a new solid (faces, trims and topology whole, under new ids). */
  function place(N, E, doc, h, name, tol) {
    let d = E.docOf(h), mesh = null;
    try { const m = E.tessellate(h, { tol }); mesh = { closed: m.closed, volume: m.volume, triangles: m.triangles }; }
    catch (e) { if (!e || typeof e.code !== 'string') throw e; d = layOut(N, d, tol); }
    const its = N.solid.facesOf(d.doc, d.id), made = N.solid.solid(d.doc, d.id), topo = N.solid.topologyOf(d.doc, d.id);
    const used = new Set([...doc.items.map((i) => i.id), ...(doc.solids || []).map((b) => b.id)]);
    const fresh = (letter, from) => { let n = from; while (used.has(letter + n)) n++; used.add(letter + n); return letter + n; };
    const items = its.map((it) => ({ ...it, id: fresh('s', doc.items.length + 1) }));
    const id = fresh('b', (doc.solids || []).length + 1);
    const rec = { ...made, id, name: String(name || '').slice(0, 80), faces: items.map((i) => i.id), ...(topo ? { brep: { ...N.brep.withSig(topo, items), tol: (made.brep && made.brep.tol) || tol } } : {}) };
    const out = { ...doc, items: [...doc.items, ...items], solids: [...(doc.solids || []), rec] };
    if (!mesh || !mesh.closed) {
      try { const m = N.solid.mesh(out, id, { tol }); mesh = { closed: m.report.closed, volume: m.report.volume, triangles: m.indices.length / 3 }; }
      catch (e) { if (!e || typeof e.code !== 'string') throw e; throw coded('krn.err.failed', { cause: 'display' }); }
      if (!mesh.closed) throw coded('krn.err.failed', { cause: 'display' });
    }
    return { doc: out, id, ids: rec.faces, mesh, names: items.map((i) => i.name || '') };
  }

  /** Sweep a solid: the first engine, then next.BREP checked (fallback.js). Throws the add-on's own line; changes nothing then. */
  function sweep(N, doc, args, hooks) {
    const k = firstOf.get(N), S = k && k.engine;
    if (!S || !S.loaded) { const failed = !!(k && k.failed); loadFirst(N); throw coded(failed ? 'xs.surf.load_failed' : 'xs.surf.loading', {}); }
    const E = nurbs(N), tol = args.tol || N.solid.TOL;
    const picked = Array.isArray(args.faces) && args.faces.length ? args.faces : ((hooks && hooks.picks && hooks.picks()) || []).map((p) => p.id);
    const sa = picked.length ? N.solid.solidOf(doc, picked[0]) : null;
    if (!sa || picked.some((f) => { const s = N.solid.solidOf(doc, f); return !s || s.id !== sa.id; }) || N.solid.exactWhy(doc, sa.id)) throw coded('xs.nb.sweep.pick', {});
    const motion = sweepMotion(args);
    if (!motion) throw coded('xs.nb.sweep.motion', {});
    const F = createFallback({ primary: S, secondary: engine, courier: E, nurbs: N });
    const first = (host && original && original.t) ? original.t('surf.engine.smlib') : 'smlib', num = (v) => String(Math.round(v * 100) / 100);
    let h = null, tool = null, r = null, rb = null;
    try {
      h = E.adopt(doc, sa.id);
      tool = S.importSolid(E.exportSolid(h, { as: ['krn.nurbs'] }), { measure: false }).solid;
      try { r = F.feature('sweepSolid', tool, { motion, name: 'sweep' }, {}); } catch (e) {
        // the first engine stopped on it: its spare instance takes over, the tool is brought in again, and next.BREP is asked
        if (!e || e.code !== 'krn.err.failed' || !e.vars || e.vars.cause !== 'engine_crash') throw e;
        tool = null;
        try { const again = S.ready(); if (again && again.catch) again.catch(() => { /* the next Make says so */ }); } catch { /* the next Make says so */ }
        if (!S.loaded) throw e;
        tool = S.importSolid(E.exportSolid(h, { as: ['krn.nurbs'] }), { measure: false }).solid;
        r = F.second(tool, { motion, name: 'sweep' }, {}, e);
      }
      const data = S.exportSolid(r.solid, { as: ['krn.nurbs'], tol });
      if (!data['krn.nurbs']) throw coded('krn.err.failed', { cause: 'display' });
      rb = E.importSolid(data, { tol });
      const out = place(N, E, doc, rb.solid, (sa.name ? sa.name + ' ' : '') + t('sweep.name'), tol);
      const fb = r.fallback || null, why = !fb ? '' : fb.refused.cause === 'engine_crash' ? t('sweep.why.stopped') : String(fb.refused.cause || fb.refused.code.replace(/^\w+\.err\./, ''));
      const lost = fb ? [fb.lost.faceNames ? t('sweep.lost.names') : '', fb.lost.splineFaces ? t('sweep.lost.splines', { n: fb.lost.splineFaces }) : ''].filter(Boolean).join(' ') : '';
      hooks && hooks.status && hooks.status(fb
        ? t('sweep.by_second', { first, why, faces: r.faces, volume: num(r.volume), agree: String(AGREE), points: fb.verified.swept.inside + fb.verified.swept.cover }) + (lost ? ' ' + lost : '')
        : t('sweep.by_first', { first, faces: r.faces, volume: num(r.volume) }));
      const fit = r.method === 'exact' ? 0 : (fb && fb.lost.trimTol) || r.trimTol || 0;   // how near the fitted edges of a spline-faced result lie (0: all analytic)
      const report = { op: 'sweepSolid', method: r.method, faces: r.faces, volume: r.volume, area: r.area, tol, deviation: fit, residual: fit, closedAgain: !!out.mesh.closed, openAgain: 0, volumeAgain: out.mesh.volume,
        triangles: out.mesh.triangles, engine: r.builtBy || S.id, heldBy: S.id, contract: 1, made: out.names.filter((n) => n.startsWith('sweep.')), ...(fb ? { fallback: fb } : {}) };
      return { doc: out.doc, ids: out.ids, report, problems: [] };
    } catch (e) {
      if (!e || typeof e.code !== 'string' || !/^(krn|nurbs)\.err\./.test(e.code)) throw e;
      const v = e.vars || {};
      if (v.cause === 'engine_crash' && !S.loaded) { firstOf.delete(N); loadFirst(N); }
      if (v.cause === 'fallback_unverified') throw coded('xs.nb.sweep.unverified', { check: String((v.vars && v.vars.check) || '') });
      if (v.cause === 'display') throw coded('xs.nb.sweep.display', {});
      const fbw = v.fallback, second = !fbw ? '' : typeof fbw === 'string' ? t('sweep.why.' + (fbw.startsWith('tool_') ? 'tool' : fbw === 'motion' ? 'motion' : 'other')) : fbw.refused ? t('sweep.why.refused') : t('sweep.why.handover');
      throw coded('xs.nb.sweep.refused', { first, why: v.cause === 'engine_crash' ? t('sweep.why.stopped') : String(v.cause || v.why || v.cap || e.code.replace(/^\w+\.err\./, '')), second });
    } finally {
      if (rb) { try { E.dispose(rb.solid); } catch { /* gone */ } }
      if (h) { try { E.dispose(h); } catch { /* gone */ } }
      for (const x of [tool, r && r.solid]) if (x) { try { S.dispose(x); } catch { /* gone, or the engine crashed */ } }
    }
  }

  let started = '', left = null;   // the command a host started last; what stays behind when the add-on leaves in the middle of a sweep
  function detach() {
    if (left) { Object.assign(left.host.surfaces, { run: left.run, commands: left.commands }); left.host.t = left.t; left = null; }
    if (host && original) {
      const { t: words, ...calls } = original, S = host.surfaces;
      if (started === SWEEP) {
        // The panel may still have Sweep a solid open, and it reads the command's table entry at every draw: the entry and its
        // words stay until the page is loaded again (no button leads to it), and Make says there is no such command.
        left = { host, run: calls.run, commands: calls.commands, t: words };
        const run = calls.run;
        Object.assign(S, { prepare: calls.prepare, groups: calls.groups, run: (N, doc, id, ...rest) => { if (id === SWEEP) throw coded('nurbs.ui.err.no_command', {}); return run(N, doc, id, ...rest); } });
      } else { Object.assign(S, calls); host.t = words; }
    }
    host = original = null; started = '';
  }
  return {
    engine,
    attach(X) {
      if (!X || !X.on || !X.surfaces) { if (host) detach(); return; }
      if (host === X) return;
      detach();
      host = X;
      const S = X.surfaces;
      original = { run: S.run, prepare: S.prepare, commands: S.commands, groups: S.groups, t: X.t };
      const own = original, tables = new WeakMap();
      // one more command, its group and its words (keys that start with nb. are this add-on's)
      S.commands = (N) => { const base = own.commands(N); let c = tables.get(base); if (!c) { c = Object.freeze({ ...base, [SWEEP]: SWEEP_DEF }); tables.set(base, c); } return c; };
      S.groups = () => [...own.groups(), ['xs.nb.sweep.group', [SWEEP]]];
      X.t = (key, vars) => (typeof key === 'string' && key.startsWith('nb.') ? t(key.slice(3), vars) : own.t(key, vars));
      S.prepare = (N, cmd) => ((started = cmd) === SWEEP ? Promise.all([load(), loadFirst(N)]) : BOOL[cmd] || FEATURE[cmd] ? Promise.all([load(), own.prepare(N, cmd)]) : own.prepare(N, cmd));
      S.run = (N, doc, id, args = {}, env = {}, hooks = null) => {
        if (id === SWEEP) { if (!engine.loaded && !broken) load(); return sweep(N, doc, args, hooks); }
        const rest = () => own.run(N, doc, id, args, env, hooks);
        if (!BOOL[id] && !FEATURE[id]) return rest();
        if (!engine.loaded) {
          if (broken) { load(); const r = rest(); hooks && hooks.status && hooks.status(t('status.back', { why: t('why.load') })); return r; }
          load(); throw coded('xs.surf.loading', {});
        }
        let out = null, why = '';
        try { out = command(N, doc, id, args, hooks); } catch (e) {
          if (!e || typeof e.code !== 'string' || !/^(krn|nurbs)\.err\./.test(e.code)) throw e;
          const v = e.vars || {};
          why = v.cause === 'engine_crash' ? t('why.crash') : v.cause === 'display' ? t('why.display') : String(v.cause || v.why || v.cap || e.code.replace(/^\w+\.err\./, ''));
        }
        if (out) return out;
        const r = rest();
        if (why && hooks && hooks.status) hooks.status(t('status.back', { why }));
        return r;
      };
    },
    detach,
  };
}
