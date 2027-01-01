/* SPDX-License-Identifier: Apache-2.0 */
/**
 * surfaces.js — the Exact Solids add-on in the Surfaces panel (0.12 KRN.1 phase 3; the same file in every host: World BIM Platform,
 * ModelCraft, and through them SuperCad Studio). The panel (nurbs-ui) runs every command through cc-nurbs' tools.run; a host hands
 * the panel a tools.run that asks this file first while the add-on is on. What goes through the kernel contract (kernel/ = lib/kernel):
 *   Union / Subtract / Intersect      registry.pick({ boolean, exact, surfaces }) → the `nurbs` engine's boolean (exact where cc-nurbs
 *                                     has the curves; a refused pair takes its mesh path and the result says approximate)
 *   Fillet between faces, Fillet several edges (corner blends), Chamfer edges, Shell
 *                                     the solid is handed to the `smlib` engine as exact topology ('krn.nurbs': no triangles), the
 *                                     feature is made there, and the result comes back as exact, named faces with their topology.
 *                                     A result that holds a fitted edge cannot come back exactly: a fillet then falls back to
 *                                     cc-nurbs' own (and says so); a chamfer or a shell is refused in words. Nothing is passed off.
 *   Thicken                           SMLib first: a flat, extruded or revolved surface (untrimmed) is made again as an SMLib sheet and
 *                                     thickened there. Anything else, and whatever SMLib refuses, is cc-nurbs' own thicken.
 * The smlib engine's WebAssembly is fetched when one of those five commands is started (prepare) or run, never before. It is made
 * with a spare instance (spare: true): a WebAssembly trap in one command is a refusal of that command, said in words, and the next
 * command runs on the spare. A fetch that fails is said as that ("could not be loaded"), not as "press Run again" for ever. What
 * comes back from SMLib is shown only when its mesh closes round the measured volume (tessellate's faithful), as in the benchmark runs.
 *
 *   makeSurfaces(X) → { commands(N), run(N, doc, id, args, env, hooks), prepare(N, cmd), loaded(N), groups(), mesh(N, doc, id, tol) }
 *     X = the add-on's { t(key, vars), why(code, vars) }; hooks = { status(text), picks() → the panel session's picks }
 */
import * as KRN from '../../kernel/index.js';
import { createNurbsEngine } from '../../kernel/engine-nurbs.js';
import { createSmlibEngine } from '../../kernel-smlib/index.js';

export const SMLIB_URL = '/assets/vendor/smlib/1.0.2-heal8/smlib.js';   // lab build: the kernel's repair call and the merged lab binding; `current` (1.0.2) stays what releases fetch
/** Relative to this file so a packed edition or Studio loads its own copy (FX.505); a Library-added copy runs from blob: URLs where new URL(.., import.meta.url) throws, so it falls back to the site address. */
const SMLIB_AT = (() => { try { return new URL('../../../../../' + SMLIB_URL.slice('/assets/'.length), import.meta.url).href; } catch { return new URL(SMLIB_URL, globalThis.location.href).href; } })();
const BOOL = { 'solid.union': 'union', 'solid.subtract': 'subtract', 'solid.intersect': 'intersect' };
const FEATURE = { 'solid.fillet': 'fillet', 'solid.fillet_edges': 'fillet', 'solid.chamfer_edges': 'chamfer', 'solid.shell': 'shell' };
/** The two commands the add-on adds (labels are the add-on's own words: a host's t() sends keys that start with xs. here). */
const EXTRA = {
  'solid.chamfer_edges': { label: 'xs.surf.chamfer', needs: [], more: 'surface', options: { distance: 2 } },
  'solid.shell': { label: 'xs.surf.shell', needs: [], more: 'surface', options: { thickness: 2 } },
};
const coded = (code, vars = {}) => Object.assign(new Error(code), { code, vars });

export function makeSurfaces(X) {
  const kits = new WeakMap();   // a host's cc-nurbs namespace → its registry and engines
  let anyLoaded = false;
  function kit(N, manifold = null) {
    let k = kits.get(N);
    if (!k) { k = { reg: KRN.createRegistry(), nurbs: null, smlib: null, loading: null, manifold: null, commands: null }; kits.set(N, k); }
    if (!k.nurbs || (manifold && k.manifold !== manifold)) {
      // the engine is made again once the host's mesh module is there: a Boolean cc-nurbs refuses then takes its mesh path (and says so)
      if (k.nurbs) k.reg.unregister('nurbs');
      k.manifold = manifold || k.manifold;
      k.nurbs = k.reg.register(createNurbsEngine(N, k.manifold ? { manifold: k.manifold } : {}));
    }
    return k;
  }
  function loadSmlib(N) {
    const k = kit(N);
    if (!k.smlib) k.smlib = k.reg.register(createSmlibEngine({ nurbs: N, spare: true, load: () => import(SMLIB_AT).then((m) => m.default()) }));
    // (after a trap ready() puts the spare instance in place at once, before it answers; the next spare loads behind it)
    if (!k.smlib.loaded && !k.loading) { k.loadFailed = false; k.loading = k.smlib.ready().then((e) => { anyLoaded = true; return e; }).catch(() => { k.loadFailed = true; return null; }).finally(() => { k.loading = null; }); }
    return k.loading || Promise.resolve(k.smlib);
  }
  /** The smlib engine when it is loaded. Else it is fetched and the panel says so: "press Run again", or, when the last fetch
   *  failed, that the engine could not be loaded (the next Run tries once more). */
  function needSmlib(N) {
    const k = kit(N);
    if (k.smlib && k.smlib.loaded) return k.smlib;
    const failed = !!k.loadFailed;
    loadSmlib(N);
    if (k.smlib.loaded) return k.smlib;   // a spare instance took over
    throw coded(failed ? 'xs.surf.load_failed' : 'xs.surf.loading', {});
  }
  /** After a WebAssembly trap (cause engine_crash): the spare instance is put in place now, so the next command finds the engine. */
  const afterCrash = (N, e) => { if (e && e.code === 'krn.err.failed' && e.vars && e.vars.cause === 'engine_crash') loadSmlib(N); };
  /** krn.err.* → the code cc-nurbs would have thrown (the panel words those), or the add-on's own line. */
  function recode(e) {
    if (!e || typeof e.code !== 'string' || !e.code.startsWith('krn.err.')) return e;
    const v = e.vars || {};
    if (e.code === 'krn.err.failed' && typeof v.cause === 'string' && v.cause.startsWith('nurbs.err.')) return coded(v.cause, v.vars || {});
    if (e.code === 'krn.err.not_exact' || e.code === 'krn.err.unsupported') return coded('nurbs.err.bool_engine', { why: v.why || '' });
    return coded('xs.surf.refused.line', { why: X.why(e.code === 'krn.err.failed' ? v.cause : e.code.slice(8), v.vars || v) });
  }
  /** The engine's solid back into the panel's patch set as a solid of named faces with its topology (cc-nurbs' own functions). */
  function putBack(N, doc, E, h, remove, name, tol) {
    const d = E.docOf(h), src = N.solid.solid(d.doc, d.id), its = N.solid.facesOf(d.doc, d.id);
    let out = doc;
    for (const sid of remove) out = N.solid.removeSolid(out, sid, { faces: true });
    const r = N.solid.addFaces(out, its.map((it) => ({ surface: it.surface, trim: it.trim || null, name: it.name || '' })), name, tol);
    const topo = N.solid.topologyOf(d.doc, d.id), nits = N.solid.facesOf(r.doc, r.id);
    out = topo ? { ...r.doc, solids: r.doc.solids.map((b) => (b.id === r.id ? { ...b, brep: N.brep.withSig(topo, nits) } : b)) } : r.doc;
    return { doc: out, id: r.id, ids: N.solid.solid(out, r.id).faces, src };
  }
  const classesOf = (N, doc, ids) => [...new Set(ids.flatMap((sid) => N.solid.facesOf(doc, sid).map((it) => { const g = N.analytic.recognise(it.surface).kind; return g === 'other' ? 'nurbs' : g; })))];
  const engineWord = (id) => X.t('surf.engine.' + (id === 'smlib' ? 'smlib' : id === 'mesh' ? 'mesh' : 'nurbs'));
  const num = (v, d = 2) => String(Math.round(v * 10 ** d) / 10 ** d);

  /** SMLib picked in the status bar's engine selector (solid-engines.js). */
  const picked = () => { try { return localStorage.getItem('cc.solid.engine') === 'smlib'; } catch { return false; } };

  /** The Boolean of two cc-nurbs solids made by the smlib engine and brought back: a result, or null when smlib cannot either.
   *  Not loaded yet and cc-nurbs refused (`no`): it is fetched and the panel says to press Run again. */
  function inSmlib(N, E, ha, hb, op, tol, no) {
    const k = kit(N);
    let S = k.smlib;
    if (!S || !S.loaded) { if (no || picked()) S = needSmlib(N); else { loadSmlib(N); return null; } }
    const made = [];
    try {
      for (const h of [ha, hb]) made.push(S.importSolid(E.exportSolid(h, { as: ['krn.nurbs'] }), { measure: false }).solid);
      made.push(S.boolean(made[0], made[1], op, { measure: false, bounds: 'exact' }).solid);
      const data = S.exportSolid(made[2], { as: ['krn.nurbs'], tol });
      if (!data['krn.nurbs']) return null;
      const rb = E.importSolid(data, { require: 'exact', tol });
      let tm;
      try { tm = E.tessellate(rb.solid, { tol, faithful: true }); } catch (e) { E.dispose(rb.solid); throw e; }   // a result whose mesh does not close round its volume is not handed back
      return { ...rb, engine: 'smlib', display: { closed: tm.closed, volume: tm.volume, triangles: tm.triangles } };
    } catch (e) {
      afterCrash(N, e);
      if (e && typeof e.code === 'string' && /^(krn\.err|nurbs\.err)\./.test(e.code)) return null;
      throw e;
    } finally { for (const h of made) { try { S.dispose(h); } catch { /* gone */ } } }
  }

  function boolean(N, doc, id, args, env, hooks) {
    const k = kit(N, env && env.manifold), tol = args.tol || N.solid.TOL, what = X.t('surf.what.' + BOOL[id]);
    if (!N.solid.solid(doc, args.a) || !N.solid.solid(doc, args.b)) return N.tools.run(doc, id, args, env);   // cc-nurbs words a missing solid
    const classes = classesOf(N, doc, [args.a, args.b]);
    const E = k.reg.pick({ boolean: true, exact: true, surfaces: classes, prefer: ['nurbs'] }) || k.reg.pick({ boolean: true, prefer: ['nurbs'] });
    if (!E || typeof E.adopt !== 'function') return N.tools.run(doc, id, args, env);
    let ha = null, hb = null, res = null, no = null;
    try {
      ha = E.adopt(doc, args.a); hb = E.adopt(doc, args.b);
      try { res = E.boolean(ha, hb, BOOL[id], { tol, name: args.name || N.solid.solid(doc, args.a).name || '' }); }
      catch (e) { if (!e || !(e instanceof KRN.KernelError)) throw e; no = e; }
      // what cc-nurbs refuses, or could only do as a mesh, SMLib is asked to do exactly (the solids handed over as exact topology)
      if (!res || res.method !== 'exact' || picked()) {
        const sm = inSmlib(N, E, ha, hb, BOOL[id], tol, no);
        if (sm) { if (res) E.dispose(res.solid); res = sm; }
      }
      if (!res) throw no;
    } catch (e) { throw recode(e); } finally { for (const h of [ha, hb]) if (h) E.dispose(h); }
    const back = putBack(N, doc, E, res.solid, args.keep ? [] : [args.a, args.b], args.name || N.solid.solid(doc, args.a).name || '', tol);
    E.dispose(res.solid);
    const exact = res.method === 'exact';
    hooks && hooks.status && hooks.status(exact
      ? X.t('surf.bool', { what, engine: engineWord(res.engine), method: X.t('surf.method.exact'), faces: res.faces, volume: num(res.volume) })
      : X.t('surf.bool.approx', { what, engine: engineWord(res.engine), why: X.why(res.why), tol, volume: num(res.volume) }));
    const report = { op: BOOL[id], method: exact ? 'exact' : 'mesh', why: res.why, faces: res.faces, volume: res.volume, area: res.area, tol, deviation: res.deviation || 0, residual: res.residual || 0,
      closedAgain: !!(res.display && res.display.closed), openAgain: 0, volumeAgain: res.display ? res.display.volume : res.volume, triangles: res.display ? res.display.triangles : 0, engine: res.engine, contract: KRN.CONTRACT };
    return { doc: back.doc, ids: back.ids, report, problems: [] };
  }

  /** A surface as the arguments of an smlib sheet: flat (its four edges), a straight sweep or a turned profile, each checked on
   *  the surface itself; null when it is none of these. */
  function sheetArgs(N, s) {
    const V = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a);
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const size = N.surface.size(s), eps = 1e-8 * size;
    const curve = (c) => ({ kind: 'nurbs', degree: c.deg, knots: c.knots, cps: c.cvs, ...(c.w ? { w: c.w } : {}) });
    const flat = (c) => c.cvs.every((p) => len(V(p, c.cvs[0])) <= eps);
    const kind = N.analytic.recognise(s).kind;
    // a swept or turned profile is given to SMLib when the surface is an analytic one, or the profile is made of lines and conics
    // (degree 1 or 2) or is one span: on a many-span cubic (a fitted catenary) its hand-back did not end, and a call into the
    // kernel cannot be stopped
    const plain = (c) => kind !== 'other' || c.deg <= 2 || new Set(c.knots).size === 2;
    if (kind === 'plane') {
      const edges = ['u0', 'v1', 'u1', 'v0'].map((e) => N.surface.edgeCurve(s, e)).filter((c) => !flat(c));
      return { kind: 'planar', args: { profile: edges.map(curve) } };
    }
    // a turned profile: along one parameter every point goes round one axis by the same angle
    const [ua, ub] = N.surface.domainU(s), [va, vb] = N.surface.domainV(s);
    for (const [along, edge] of [['u', 'u0'], ['v', 'v0']]) {
      const [a0, a1, b0, b1] = along === 'u' ? [ua, ub, va, vb] : [va, vb, ua, ub];
      const at = (a, b) => (along === 'u' ? N.surface.point(s, a0 + (a1 - a0) * a, b0 + (b1 - b0) * b) : N.surface.point(s, b0 + (b1 - b0) * b, a0 + (a1 - a0) * a));
      let axis = null;
      for (const b of [0.31, 0.5, 0.77, 1, 0]) {
        const p = at(0, b), q = V(at(0.11, b), p), r = V(at(0.23, b), p), n = cross(q, r), nn = dot(n, n);
        if (!(nn > 1e-12 * size ** 4)) continue;
        const m = cross(V(r.map((x) => x * dot(q, q)), q.map((x) => x * dot(r, r))), n), centre = p.map((x, i) => x + m[i] / (2 * nn));
        axis = { base: centre, n: n.map((x) => x / Math.sqrt(nn)) };
        break;
      }
      if (!axis) continue;
      const { base, n } = axis;
      const read = (p) => { const q = V(p, base), h = dot(q, n), radial = q.map((x, i) => x - h * n[i]); return { h, r: len(radial), radial }; };
      const turn = (from, to) => Math.atan2(dot(cross(from.radial, to.radial), n), dot(from.radial, to.radial));
      const M = 48, angles = [];
      let ok = true;
      for (const b of [0, 0.13, 0.31, 0.5, 0.77, 0.89, 1]) {
        const first = read(at(0, b));
        let prev = first, sum = 0;
        for (let i = 1; i <= M && ok; i++) {
          const now = read(at(i / M, b));
          if (Math.abs(now.h - first.h) > eps || Math.abs(now.r - first.r) > eps) ok = false;
          else if (first.r > 1e-6 * size) { sum += turn(prev, now); prev = now; if (angles[i] === undefined) angles[i] = sum; else if (Math.abs(angles[i] - sum) > 1e-7) ok = false; }
        }
        if (!ok) break;
      }
      const sweep = angles[M];
      if (!ok || !(Math.abs(sweep) > 1e-9 && Math.abs(sweep) <= 2 * Math.PI * (1 + 1e-9))) continue;
      const turned = N.surface.edgeCurve(s, edge);
      if (!plain(turned)) continue;
      return { kind: 'revolve', args: { profile: [curve(turned)], base, axis: sweep < 0 ? n.map((x) => -x) : n, angle: Math.min(2 * Math.PI, Math.abs(sweep)) } };
    }
    // a straight sweep: two rows along one direction, each pair the same step apart
    for (const [deg, rows, w, edge] of [[s.degV, s.cvs, s.w, 'v0'], [s.degU, s.cvs[0].map((_, j) => s.cvs.map((r) => r[j])), s.w && s.w[0].map((_, j) => s.w.map((r) => r[j])), 'u0']]) {
      if (deg !== 1 || rows[0].length !== 2) continue;
      const d = V(rows[0][1], rows[0][0]);
      if (len(d) > eps && rows.every((r, i) => len(V(V(r[1], r[0]), d)) <= eps && (!w || Math.abs(w[i][0] - w[i][1]) <= 1e-12))) return plain(N.surface.edgeCurve(s, edge)) && { kind: 'extrude', args: { profile: [curve(N.surface.edgeCurve(s, edge))], direction: d.map((x) => x / len(d)), distance: len(d) } } || null;
    }
    return null;
  }

  /** Which way the sheet's own normal goes against the surface's, read where they touch: 1 or -1. */
  function sheetSide(N, S, h, s) {
    const [ua, ub] = N.surface.domainU(s), [va, vb] = N.surface.domainV(s), u = ua + (ub - ua) * 0.47, v = va + (vb - va) * 0.47;
    const at = N.surface.point(s, u, v), want = N.surface.normal(s, u, v), m = S.tessellate(h, { tol: 1e-3 * N.surface.size(s) }).mesh, P = m.positions, I = m.indices;
    let best = 0, gap = Infinity;
    for (let t = 0; t < I.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map((j) => [0, 1, 2].map((k) => P[3 * I[t + j] + k]));
      const d = Math.hypot(...[0, 1, 2].map((k) => (a[k] + b[k] + c[k]) / 3 - at[k]));
      if (d >= gap) continue;
      const q = [0, 1, 2].map((k) => b[k] - a[k]), r = [0, 1, 2].map((k) => c[k] - a[k]), n = [q[1] * r[2] - q[2] * r[1], q[2] * r[0] - q[0] * r[2], q[0] * r[1] - q[1] * r[0]];
      const k = n[0] * want[0] + n[1] * want[1] + n[2] * want[2];
      if (Math.abs(k) > 0) { gap = d; best = Math.sign(k); }
    }
    return best;
  }

  /** Thicken in the smlib engine; cc-nurbs' own command when the surface is not one SMLib can be given, or SMLib refuses. */
  function thicken(N, doc, id, args, env, hooks) {
    const own = () => N.tools.run(doc, id, args, env), o = { ...N.tools.COMMANDS[id].options, ...args };
    const many = Array.isArray(o.surfaces) && new Set(o.surfaces).size > 1, ids = many ? [...new Set(o.surfaces)] : [o.surface ?? o.surfaces?.[0]];
    const items = ids.map((i) => doc.items.find((x) => x.id === i));
    // a second side of its own size and a trimmed surface are cc-nurbs' alone; so is a wrong input (it words the fault)
    if (items.some((it) => !it || it.kind !== 'surface' || it.trim || N.solid.solidOf(doc, it.id)) || !(o.thickness > 0) || (!o.symmetric && o.second > 0)) return own();
    const sheets = items.map((it) => sheetArgs(N, it.surface));
    if (sheets.some((x) => !x)) return own();
    const k = kit(N, env && env.manifold), E = k.nurbs, S = needSmlib(N);
    const what = X.t('surf.thicken'), tol = o.tol || N.solid.TOL, made = [];
    const name = o.name || items.map((it) => it.name || it.id).join(' + ');
    try {
      for (const x of sheets) made.push(S.sheet(x.kind, { ...x.args, name: 'thicken' }).solid);
      const sheet = made.length > 1 ? S.sheet('sew', { sheets: made.slice(), name: 'thicken' }).solid : made[0];
      if (made.length > 1) made.push(sheet);
      // the side is the FIRST surface's normal, as cc-nurbs counts it
      const way = o.symmetric ? 1 : sheetSide(N, S, made[0], items[0].surface) * (o.flip ? -1 : 1);
      if (!way) return own();
      const res = S.feature('thicken', sheet, { thickness: way * o.thickness, both: !!o.symmetric }, { measure: false });
      made.push(res.solid);
      const data = S.exportSolid(res.solid, { as: ['krn.nurbs'], tol });
      if (!data['krn.nurbs']) return own();
      // a result with fitted edges (an offset of a free-form surface has no exact ones) is kept, and said to be approximate
      let rb, back;
      try { rb = E.importSolid(data, { tol }); back = putBack(N, doc, E, rb.solid, [], name, tol); }
      catch (e) { if (e && typeof e.code === 'string' && e.code.startsWith('nurbs.err.')) return own(); throw e; }
      finally { if (rb) E.dispose(rb.solid); }
      const exact = rb.method === 'exact';
      // the thickened solid replaces the surfaces, as cc-nurbs' own does
      const gone = new Set(ids), out = { ...back.doc, items: back.doc.items.filter((i) => !gone.has(i.id)), links: back.doc.links.filter((l) => !gone.has(l.a) && !gone.has(l.b)) };
      const names = N.solid.facesOf(out, back.id).map((it) => it.name).filter(Boolean);
      hooks && hooks.status && hooks.status(exact
        ? X.t('surf.feature', { what, method: X.t('surf.method.exact'), faces: rb.faces, volume: num(rb.volume), names: names.slice(0, 4).join(', ') + (names.length > 4 ? ' …' : '') })
        : X.t('surf.feature.approx', { what, faces: rb.faces, volume: num(rb.volume) }));
      const report = { op: 'thicken', method: exact ? 'exact' : 'approximate', faces: rb.faces, volume: rb.volume, area: rb.area, tol, deviation: 0, residual: 0, symmetric: !!o.symmetric, closed: true, engine: 'smlib', contract: KRN.CONTRACT, made: names };
      return { doc: out, id: back.id, ids: back.ids, report, problems: [] };
    } catch (e) {
      afterCrash(N, e);
      if (e && typeof e.code === 'string' && e.code.startsWith('krn.err.')) return own();
      throw e;
    } finally { for (const h of made) { try { S.dispose(h); } catch { /* gone */ } } }
  }

  function feature(N, doc, id, args, env, hooks) {
    const kind = FEATURE[id], what = X.t('surf.' + kind), k = kit(N, env && env.manifold), E = k.nurbs, own = N.tools.COMMANDS[id] ? () => N.tools.run(doc, id, args, env) : null;
    // the faces picked: a pair per edge (fillet, chamfer), or the faces to open (shell)
    const picked = id === 'solid.fillet' ? [args.a, args.b] : Array.isArray(args.faces) && args.faces.length ? args.faces : ((hooks && hooks.picks && hooks.picks()) || []).map((p) => p.id);
    if (!picked.length || (kind !== 'shell' && picked.length % 2)) throw coded(own ? 'nurbs.err.fillet_none' : 'xs.surf.pick_faces', { what });
    const sa = N.solid.solidOf(doc, picked[0]);
    if (!sa || picked.some((f) => { const s = N.solid.solidOf(doc, f); return !s || s.id !== sa.id; })) { if (own) return own(); throw coded('xs.surf.pick_solid', { what }); }
    const refuse = (why, vars) => { if (own) { const r = own(); hooks && hooks.status && hooks.status(X.t('surf.own', { what, why: X.why(why, vars) })); return r; } throw coded('xs.surf.refused.line', { what, why: X.why(why, vars) }); };
    if (N.solid.exactWhy(doc, sa.id)) return refuse(N.solid.exactWhy(doc, sa.id));
    const S = needSmlib(N);
    // the names the smlib engine will know the faces by (convert.js fromCcNurbs: a name several faces share gets .f<k>)
    const its = N.solid.facesOf(doc, sa.id), raw = its.map((it, i) => it.name || 'f' + i), count = new Map();
    for (const n of raw) count.set(n, (count.get(n) || 0) + 1);
    const names = raw.map((n, i) => (count.get(n) > 1 ? n + '.f' + i : n)), nameOf = (fid) => names[sa.faces.indexOf(fid)];
    const tol = args.tol || N.solid.TOL, tag = kind === 'fillet' ? 'fillet' : kind === 'chamfer' ? 'chamfer' : 'shell';
    let h = null, hs = null, hr = null, back = null, res;
    try {
      h = E.adopt(doc, sa.id);
      hs = S.importSolid(E.exportSolid(h, { as: ['krn.nurbs'] }), { measure: false }).solid;
      if (kind === 'shell') res = S.feature('shell', hs, { open: picked.map(nameOf), thickness: args.thickness, name: tag });
      else {
        const edges = [];
        for (let i = 0; i < picked.length; i += 2) edges.push({ faces: [nameOf(picked[i]), nameOf(picked[i + 1])] });
        res = S.feature(kind, hs, { edges, ...(kind === 'fillet' ? { radius: args.radius } : { distance: args.distance }), chain: true, name: tag });
      }
      hr = res.solid;
      const data = S.exportSolid(hr, { as: ['krn.nurbs'], tol });
      if (!data['krn.nurbs']) return refuse((data.notes && data.notes['krn.nurbs']) || res.why || 'spline_geometry');
      const rb = E.importSolid(data, { require: 'exact', tol });
      let tm;
      try { tm = E.tessellate(rb.solid, { tol, faithful: true }); } catch (e) { E.dispose(rb.solid); throw e; }   // not put back unless its mesh closes round its volume
      back = putBack(N, doc, E, rb.solid, [sa.id], sa.name || '', tol);
      E.dispose(rb.solid);
      const made = N.solid.facesOf(back.doc, back.id).map((it) => it.name).filter((n) => n && n.startsWith(tag + '.'));
      hooks && hooks.status && hooks.status(X.t('surf.feature', { what, method: X.t('surf.method.exact'), faces: rb.faces, volume: num(rb.volume), names: made.slice(0, 4).join(', ') + (made.length > 4 ? ' …' : '') }));
      const report = { op: kind, method: 'exact', faces: rb.faces, volume: rb.volume, area: rb.area, tol, deviation: 0, residual: 0, closedAgain: !!tm.closed, openAgain: 0, volumeAgain: tm.volume, triangles: tm.triangles, engine: 'smlib', contract: KRN.CONTRACT, made };
      return { doc: back.doc, ids: back.ids, report, problems: [] };
    } catch (e) {
      afterCrash(N, e);
      if (e && typeof e.code === 'string' && e.code.startsWith('krn.err.')) { const v = e.vars || {}; return refuse(e.code === 'krn.err.failed' ? String(v.cause || 'error').replace(/^nurbs\.err\./, '') : e.code === 'krn.err.not_exact' ? (v.why || 'spline_geometry') : e.code.slice(8), v.vars || v); }
      throw e;
    } finally {
      if (h) E.dispose(h);
      for (const x of [hs, hr]) if (x) { try { S.dispose(x); } catch { /* gone */ } }
    }
  }

  return {
    /** The panel's command table while the add-on is on: cc-nurbs' own plus Chamfer edges and Shell. */
    commands(N) { const k = kit(N); return k.commands || (k.commands = Object.freeze({ ...N.tools.COMMANDS, ...EXTRA })); },
    run(N, doc, id, args = {}, env = {}, hooks = null) {
      if (BOOL[id]) return boolean(N, doc, id, args, env, hooks);
      if (FEATURE[id]) return feature(N, doc, id, args, env, hooks);
      if (id === 'solid.thicken') return thicken(N, doc, id, args, env, hooks);
      return N.tools.run(doc, id, args, env);
    },
    /** A command was started: the five that need the smlib engine fetch it now, so it is there when Run is pressed. */
    prepare(N, cmd) { return FEATURE[cmd] || cmd === 'solid.thicken' ? loadSmlib(N) : Promise.resolve(null); },
    loaded(N) { const k = kits.get(N); return !!(k && k.smlib && k.smlib.loaded); },
    /** Is the smlib engine there for any host of this window (a test waits on it; the panel says "press Run again" until it is). */
    smlibLoaded: () => anyLoaded,
    engines(N) { return kit(N).reg.engines(); },
    /** The button groups the add-on adds to the Surfaces panel (nurbs-ui host.groups): its two commands. */
    groups: () => [['xs.surf.group', Object.keys(EXTRA)]],
    /** A solid's display mesh through the kernel contract (a host's Bake): { positions, indices, report } as cc-nurbs' solid.mesh gives. */
    mesh(N, doc, id, tol) {
      const E = kit(N).nurbs, h = E.adopt(doc, id);
      try {
        const r = E.tessellate(h, { tol });
        return { positions: r.mesh.positions, indices: r.mesh.indices, report: { closed: r.closed, triangles: r.triangles, volume: r.volume, area: r.area }, engine: r.engine };
      } catch (e) { throw recode(e); } finally { E.dispose(h); }
    },
  };
}
