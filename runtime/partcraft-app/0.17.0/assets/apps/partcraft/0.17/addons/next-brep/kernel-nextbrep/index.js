/* SPDX-License-Identifier: Apache-2.0 */
/* i18n-ignore-file: cc-kernel-nextbrep is a library; its errors are codes (krn.err.*), the host words them. */
/**
 * index.js — cc-kernel-nextbrep: the `nextbrep` engine of the kernel contract (docs/apps/kernel.md, CONTRACT 1). It drives
 * next.BREP (Autodrop3d LLC, its own license, built UNMODIFIED to WebAssembly: public_html/assets/vendor/nextbrep/0.41.0/)
 * through the module's public JSON ABI and nothing else. LAB ONLY, brought by the `next-brep` add-on; no app imports it.
 * DOM-free. It never loads the WebAssembly by itself: the host hands it a loader.
 *
 *   createNextBrepEngine({ load, id? }) → engine
 *     load(generation) → Promise<module>: the module's bindings, initialized. A WebAssembly trap ruins an instance, so the next
 *     ready() asks for generation + 1 and the loader must return a FRESH instance (e.g. import(url + '?g=' + generation)).
 *
 *   feature(name, solid, args):
 *     'fillet'  { edges, radius, radius2?, chain? }      'chamfer' { edges, distance, chain? }   (setback on each face)
 *     'shell'   { open: [face], thickness }              > 0 inward; at least one open face
 *     'extrude' { profile, direction, distance }         'revolve' { profile, base, axis, angle }
 *     'sweep'   { profile, path }                        'loft'    { sections, degree? }
 *     edge selector: an edge row's index · its key · { faces: [a, b] } · { at: [x, y, z] }.  face selector: name · index · { at }
 *   Face names: <name>.xmin … .zmax, .side, .start, .end, .surface; <name>.fillet:A|B, .chamfer:A|B, .corner:A|B|C,
 *   <name>.inner:A, .outer:A, .rim:A; <name>.side:<i> for curve i of a profile (loft: of the first section).
 *
 *     'offset'  { distance, corners? }   the whole solid; corners 'sharp' (default) or 'rounded'
 *   op(name, args, opts): next.BREP's public Rust operations (draft, thicken, delete and move faces, sweeps of a solid, …),
 *     through our binding tools/kernel-nextbrep/ext/; the names and arguments are the arms of its src/lib.rs.
 *
 * Not offered, because next.BREP as it stands does not do it (its source is never changed): a repair (heal), 'krn.nurbs' / 'krn.topo' hand-over (only STEP crosses to the other engines, and STEP
 * loses face names), tolerance and angle control of the mesh beyond one chord tolerance.
 *
 * `method` of a solid is measured: the largest distance between an edge and the faces it joins, over the solid's size. Up to
 * 1e-9 'exact'; up to 1e-6 'surface' (`edgeDev`); beyond that 'approximate' (`why: 'edge_tolerance'`, `tol`).
 */
import { analyse, curveAt } from './rows.js';
import { toNurbs, loops as chainLoops, oriented, startOf, endOf, moved, point, add, sub, mul, dot, cross, len, unit, dist } from './curves.js';

export const CONTRACT = 1;
export const VERSION = '0.41.0';
export const COMMIT = 'd74491eb5b7a332e070b3bdcdfec14b70f92e768';

export class KernelError extends Error {
  constructor(code, vars = {}) { super(code); this.name = 'KernelError'; this.code = code; this.vars = vars; }
}
const bad = (arg) => new KernelError('krn.err.args', { arg });
const unsupported = (cap) => new KernelError('krn.err.unsupported', { cap });
const failed = (cause, vars = {}) => new KernelError('krn.err.failed', { cause, vars });
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const isNum = (x) => typeof x === 'number' && Number.isFinite(x);
const isPos = (x) => isNum(x) && x > 0;
const isVec = (p) => Array.isArray(p) && p.length === 3 && p.every(isNum);
const V = (p) => ({ x: p[0], y: p[1], z: p[2] });

const PRIMS = ['box', 'cylinder', 'cone', 'sphere', 'torus'];
const OPS = { union: 'union', subtract: 'subtract', intersect: 'intersect' };
const FEATURES = ['fillet', 'chamfer', 'shell', 'offset', 'extrude', 'revolve', 'sweep', 'loft'];
/** Argument names whose curve records ({ kind }) are written as next.BREP's own before they cross. */
const CURVE_KEYS = ['profile', 'path', 'loops', 'holes', 'sections', 'section', 'first', 'last', 'guides', 'guide', 'boundaries', 'generatrix', 'curve'];
/** Argument names that hold points or directions (a list of them too). */
const VEC_KEYS = ['pull', 'neutral', 'parting', 'direction', 'translation', 'reference', 'start_at', 'center', 'x_direction', 'y_hint', 'slide',
  'axis_origin', 'axis_direction', 'axis_point', 'point', 'points', 'normal', 'apex', 'vertex', 'vertices', 'axis', 'axes', 'latus_direction',
  'major_axis', 'minor_axis', 'major_direction', 'minor_hint', 'polar_axis', 'seam_direction', 'base', 'origin', 'u', 'v', 'x_axis', 'up',
  'control', 'polygons', 'radial', 'start_direction', 'end_direction', 'slab_origin', 'slab_normal'];
const EXPORTS = ['krn.nextbrep', 'step', 'mesh'];
const IMPORTS = ['krn.nextbrep', 'step'];

function capsOf(loaded) {
  return {
    loaded, async: false,
    primitives: Object.fromEntries(PRIMS.map((k) => [k, 'exact'])),
    surfaces: { plane: 'exact', cylinder: 'exact', cone: 'exact', sphere: 'exact', torus: 'exact', nurbs: 'approximate' },
    boolean: 'exact', measure: 'exact', tessellate: 'approximate', faces: 'exact', edges: 'exact', stepWrite: 'exact', stepRead: 'exact',
    transform: 'exact', heal: 'none', features: FEATURES.slice(), exports: EXPORTS.slice(), imports: IMPORTS.slice(),
  };
}

export function createNextBrepEngine({ load, id = 'nextbrep' } = {}) {
  if (typeof load !== 'function') throw bad('load');
  let M = null, loading = null, generation = 0, nextN = 1, nextToken = 1;
  const solids = new Map();   // n → { handle, j (BrepSolid), pub: Map(token → public name), name, info, mass, dev }
  const seen = new Map();     // what rows.analyse has worked out per surface

  const engine = {
    id, kernel: 'exact', contract: CONTRACT, loaded: false, caps: capsOf(false),
    ready, primitive, boolean, tessellate, measure, faces, edges, toStep, fromStep, exportSolid, importSolid, feature, transform, heal, dispose,
    /** Not in the contract: next.BREP's public operations that the contract has no name for (see ext below). */
    op,
    /** Not in the contract: how many solids the engine holds (the leak check of the gate). */
    live: () => solids.size,
  };

  function ready() {
    if (M) return Promise.resolve(engine);
    if (!loading) {
      loading = Promise.resolve().then(() => load(generation)).then((mod) => {
        if (!mod || typeof mod.box_brep_json !== 'function' || typeof mod.WasmBrepSolid !== 'function') throw failed('module_shape');
        M = mod; engine.loaded = true; engine.caps = capsOf(true); loading = null;
        return engine;
      }, (e) => { loading = null; throw e instanceof KernelError ? e : failed('load', { message: String((e && e.message) || e) }); });
    }
    return loading;
  }

  // ---------------------------------------------------------------------------------------------- the module boundary

  /** Runs the module. A refusal comes back as a string (JSON for a classified one); a trap (a panic aborts) as an Error, and then
   *  the instance is gone with everything it held. */
  function run(f) {
    if (!M) throw new KernelError('krn.err.not_ready', {});
    try { return f(M); } catch (e) {
      if (e instanceof KernelError) throw e;
      if (typeof e === 'string') {
        let r = null; try { r = JSON.parse(e); } catch (_) { /* plain words */ }
        throw failed((r && r.class) || 'kernel', { what: (r && r.what) || '', stage: (r && r.stage) || '', message: (r && r.message) || e });
      }
      M = null; solids.clear(); generation++; engine.loaded = false; engine.caps = capsOf(false);
      throw failed('engine_crash', { message: String((e && e.message) || e) });
    }
  }
  const request = (fn, data) => run((m) => JSON.parse(m[fn](JSON.stringify(data))));
  /** A WasmBrepSolid for one call, freed after it. */
  const withSolid = (j, f) => run((m) => { const w = new m.WasmBrepSolid(JSON.stringify(j)); try { return f(w); } finally { if (M) w.free(); } });
  const allFaces = (j) => j.shells.flatMap((s) => s.faces);

  function entry(solid) {
    if (!M) throw new KernelError('krn.err.not_ready', {});
    const s = solid && solid.engine === id ? solids.get(solid.n) : null;
    if (!s || s.handle !== solid) throw new KernelError('krn.err.handle', {});
    return s;
  }

  /** Faces are named in the module by a token of ours, so that a piece of a split face (`k7_1`) and the offset copy a shell makes
   *  (`k7_Offset`) still say which face they came from. */
  function tokened(j, nameOf) {
    const pub = new Map();
    allFaces(j).forEach((f, i) => { const name = nameOf(f, i), t = 'k' + nextToken++; pub.set(t, name); f.name = t; });
    return pub;
  }
  const source = (f) => /^(k\d+)(?:_\d+)*(_Offset)?/.exec(f.name || '') || [];
  const publicName = (pub, f, i) => pub.get(source(f)[1]) || 'f' + i;

  function rowsOf(s) { if (!s.info) s.info = run((m) => analyse(m, s.j, (f, i) => publicName(s.pub, f, i), { seen })); return s.info; }
  function massOf(s) {
    if (!s.mass) { const p = withSolid(s.j, (w) => JSON.parse(w.full_mass_properties_json())); s.mass = { volume: p.volume, area: p.surface_area, centroid: [p.centroid.x, p.centroid.y, p.centroid.z] }; }
    return s.mass;
  }
  function methodOf(s) {
    // a solid holding surfaces the module fitted (a sweep along a free or cornered path) is 'approximate' from then on: its edges
    // can lie on those faces while the faces only approximate the sweep
    if (s.fit) return { method: 'approximate', why: 'sweep_fit' };
    if (!s.dev) s.dev = s.info || run((m) => analyse(m, s.j, () => '', { seen, devOnly: true }));
    const i = s.dev, scale = Math.max(1, i.size);
    if (i.dev <= 1e-9 * scale) return { method: 'exact' };
    if (i.dev <= 1e-6 * scale) return { method: 'surface', edgeDev: i.dev };
    return { method: 'approximate', why: 'edge_tolerance', tol: i.dev };
  }

  /** The Result of an operation that made `j` (already tokened, `pub` its names). */
  function finish(t0, j, pub, name, opts = {}, extra = {}, fit = false) {
    if (!allFaces(j).length) throw failed('empty');
    const s = { j, pub, name: name || '', info: null, mass: null, dev: null, fit };
    const how = methodOf(s);
    if (opts.require === 'exact' && how.method !== 'exact') throw new KernelError('krn.err.not_exact', { why: how.why || 'edge_tolerance' });
    if (opts.require === 'surface' && how.method === 'approximate') throw new KernelError('krn.err.not_exact', { why: how.why });
    const out = { ok: true, engine: id, ...how, ms: 0, ...extra };
    if (opts.measure !== false) { const m = massOf(s); out.volume = m.volume; out.area = m.area; out.centroid = m.centroid.slice(); out.measured = { by: 'kernel', method: how.method }; }
    const users = new Map();
    allFaces(j).forEach((f, i) => f.loops.forEach((l) => l.coedges.forEach((c) => { if (!users.has(c.edge_id)) users.set(c.edge_id, new Set()); users.get(c.edge_id).add(i); })));
    out.faces = allFaces(j).length; out.edges = j.edges.filter((e) => !e.degenerate && (users.get(e.id)?.size || 0) > 1).length; out.vertices = j.vertices.length; out.shells = j.shells.length; out.genus = j.genus;
    const n = nextN++;
    s.handle = Object.freeze({ engine: id, n });
    solids.set(n, s);
    out.solid = s.handle; out.ms = now() - t0;
    return out;
  }

  // ---------------------------------------------------------------------------------------------- primitives

  /** Row by row 4 × 4: the rotation that takes +Y (the module's own axis) to `axis`, then the move to `at`. */
  function frameFromY(axis, at) {
    const y = unit(axis), x = unit(cross(y, Math.abs(y[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), z = cross(x, y);
    return [x[0], y[0], z[0], at[0], x[1], y[1], z[1], at[1], x[2], y[2], z[2], at[2], 0, 0, 0, 1];
  }
  const placed = (json, matrix) => run(() => { const j = JSON.parse(json); return withSolid(j, (w) => JSON.parse(w.transform_json(matrix, false))); });
  /** `.start` / `.end` / `.side` of a solid about an axis from `base`. */
  const axial = (name, base, axis, height) => (f) => {
    const s = f.surface, cps = s.control_points.flat().map(point), d = unit(axis);
    const h = cps.map((p) => dot(sub(p, base), d));
    if (Math.max(...h) - Math.min(...h) > 1e-9 * Math.max(1, height)) return name + '.side';
    return name + (h[0] < height / 2 ? '.start' : '.end');
  };

  function primitive(kind, args = {}, opts = {}) {
    if (!M) throw new KernelError('krn.err.not_ready', {});
    if (!PRIMS.includes(kind)) throw unsupported('primitives.' + kind);
    const t0 = now(), name = typeof args.name === 'string' && args.name ? args.name : kind;
    const need = (k, ok) => { if (!ok(args[k])) throw bad(k); return args[k]; };
    let j, nameOf;
    if (kind === 'box') {
      const size = need('size', (s) => isVec(s) && s.every(isPos)), corner = need('corner', isVec);
      j = run((m) => JSON.parse(m.box_brep_json(...corner, ...size)));
      nameOf = (f) => {
        const p = f.surface.control_points.flat().map(point);
        for (let k = 0; k < 3; k++) if (p.every((q) => Math.abs(q[k] - p[0][k]) < 1e-9 * size[k])) return name + '.' + 'xyz'[k] + (p[0][k] < corner[k] + size[k] / 2 ? 'min' : 'max');
        return name;
      };
    } else if (kind === 'cylinder') {
      const base = need('base', isVec), axis = need('axis', (a) => isVec(a) && len(a) > 0), r = need('radius', isPos), h = need('height', isPos);
      j = run((m) => JSON.parse(m.cylinder_brep_json(...base, ...unit(axis), r, h)));
      nameOf = axial(name, base, axis, h);
    } else if (kind === 'cone') {
      const base = need('base', isVec), axis = need('axis', (a) => isVec(a) && len(a) > 0), h = need('height', isPos);
      const r2 = args.radius2 === undefined ? 0 : args.radius2;
      if (!(isNum(r2) && r2 >= 0)) throw bad('radius2');
      const r = need('radius', (x) => isNum(x) && x >= 0 && x + r2 > 0 && x !== r2);
      j = placed(run((m) => m.cone_brep_json(r, r2, h)), frameFromY(axis, base));
      // the module's cone stands about +Y centred on the origin or on its base: read which, and seat its base on `base`
      const d = unit(axis), low = Math.min(...j.vertices.map((v) => dot(sub(point({ ...v.point, w: 1 }), base), d)));
      if (Math.abs(low) > 1e-9 * h) j = withSolid(j, (w) => JSON.parse(w.transform_json([1, 0, 0, -low * d[0], 0, 1, 0, -low * d[1], 0, 0, 1, -low * d[2], 0, 0, 0, 1], false)));
      nameOf = axial(name, base, axis, h);
    } else if (kind === 'sphere') {
      const c = need('center', isVec), r = need('radius', isPos);
      j = placed(run((m) => m.sphere_brep_json(r)), [1, 0, 0, c[0], 0, 1, 0, c[1], 0, 0, 1, c[2], 0, 0, 0, 1]);
      nameOf = () => name + '.surface';
    } else {
      const c = need('center', isVec), axis = need('axis', (a) => isVec(a) && len(a) > 0), minor = need('minor', isPos), major = need('major', (x) => isPos(x) && x > minor);
      j = placed(run((m) => m.torus_brep_json(major, minor)), frameFromY(axis, c));
      nameOf = () => name + '.surface';
    }
    return finish(t0, j, tokened(j, nameOf), name, opts);
  }

  // ---------------------------------------------------------------------------------------------- Booleans

  const combine = (a, b, op) => withSolid(a, (wa) => withSolid(b, (wb) => JSON.parse(wa.boolean_json(wb, op, 0, true))));

  function boolean(a, b, op, opts = {}) {
    const t0 = now(), sa = entry(a), sb = entry(b);
    if (!Object.hasOwn(OPS, op)) throw bad('op');
    if (sa === sb) throw bad('b');
    const j = combine(sa.j, sb.j, OPS[op]);
    const names = new Map([...sa.pub, ...sb.pub]);
    const pub = tokened(j, (f, i) => publicName(names, f, i));
    const res = finish(t0, j, pub, sa.name, opts, {}, sa.fit || sb.fit);
    // a result that cannot be the answer is refused: a union between the larger operand and both, a difference within A − B … A,
    // an intersection no larger than the smaller one (measured Results only)
    if (opts.measure !== false) {
      const va = massOf(sa).volume, vb = massOf(sb).volume, v = res.volume, slack = 1e-6 * (Math.abs(va) + Math.abs(vb));
      const lo = op === 'union' ? Math.max(va, vb) : op === 'subtract' ? va - vb : 0;
      const hi = op === 'union' ? va + vb : op === 'subtract' ? va : Math.min(va, vb);
      if (!(v >= lo - slack && v <= hi + slack)) { solids.delete(res.solid.n); throw failed('bool_volume'); }
    }
    if (opts.consume) { solids.delete(a.n); solids.delete(b.n); }
    res.ms = now() - t0;
    return res;
  }

  // ---------------------------------------------------------------------------------------------- mesh, measure, rows

  function meshOf(s, tol) {
    return withSolid(s.j, (w) => {
      const m = w.tessellate_watertight_buffers(tol), P = m.take_positions(), I = m.take_indices(), F = m.take_face_ids();
      m.free();
      // corners at one place are one corner
      let size = 0;
      for (let i = 0; i < P.length; i++) size = Math.max(size, Math.abs(P[i] - P[i % 3]));
      // 1e-7, finer on a body so small that this would join corners that are apart
      const at = new Map(), remap = new Uint32Array(P.length / 3), positions = [], q = Math.min(1e-7, Math.max(1e-12, size * 1e-10));
      for (let i = 0; i < P.length / 3; i++) {
        const key = Math.round(P[3 * i] / q) + ',' + Math.round(P[3 * i + 1] / q) + ',' + Math.round(P[3 * i + 2] / q);
        let k = at.get(key);
        if (k === undefined) { k = positions.length / 3; at.set(key, k); positions.push(P[3 * i], P[3 * i + 1], P[3 * i + 2]); }
        remap[i] = k;
      }
      const indices = [], triFace = [];
      for (let t = 0; t < F.length; t++) {
        const a = remap[I[3 * t]], b = remap[I[3 * t + 1]], c = remap[I[3 * t + 2]];
        if (a === b || b === c || a === c) continue;
        indices.push(a, b, c); triFace.push(F[t]);
      }
      return { positions: Float64Array.from(positions), indices: Uint32Array.from(indices), triFace: Uint32Array.from(triFace) };
    });
  }

  function tessellate(solid, opts = {}) {
    const t0 = now(), s = entry(solid), tol = opts.tol === undefined ? 0.05 : opts.tol;
    if (!isPos(tol)) throw bad('tol');
    const mesh = meshOf(s, tol), c = meshCheck(mesh);
    return { ok: true, engine: id, method: 'approximate', ms: now() - t0, mesh, closed: c.closed, triangles: mesh.indices.length / 3, volume: c.volume, tol, openEdges: c.openEdges, flippedEdges: c.flippedEdges };
  }
  function measure(solid) {
    const t0 = now(), s = entry(solid), m = massOf(s), how = methodOf(s);
    return { ok: true, engine: id, method: how.method, ms: now() - t0, volume: m.volume, area: m.area, centroid: m.centroid.slice(), by: 'kernel' };
  }
  function faces(solid) { const t0 = now(), s = entry(solid), r = rowsOf(s); return { ok: true, engine: id, method: 'exact', ms: now() - t0, faces: r.faces.map(({ edges: _, ...f }) => ({ ...f })) }; }
  function edges(solid) { const t0 = now(), r = rowsOf(entry(solid)); return { ok: true, engine: id, method: 'exact', ms: now() - t0, edges: r.edges.map((e) => ({ ...e })) }; }

  // ---------------------------------------------------------------------------------------------- STEP and hand-over

  const stepText = (list, opts = {}) => run((m) => m.export_step_json(JSON.stringify({ solids: list, name: opts.name || 'part', unit: opts.unit || 'millimeter', timestamp: opts.timestamp || '' })));

  function toStep(list, opts = {}) {
    if (!M) throw new KernelError('krn.err.not_ready', {});
    const t0 = now(), arr = (Array.isArray(list) ? list : [list]).map(entry);
    if (!arr.length) throw bad('solids');
    const text = stepText(arr.map((s) => s.j), { ...opts, name: opts.name || arr[0].name });
    return { ok: true, engine: id, method: 'exact', ms: now() - t0, text, solids: arr.map((s) => s.name) };
  }
  const stepSolids = (text) => run((m) => JSON.parse(m.import_step_json(text)));
  /** STEP read here carries no face names: faces come in as f0, f1, … */
  const readIn = (t0, j, name, opts, extra) => finish(t0, j, tokened(j, (f, i) => 'f' + i), name, opts, extra);

  function fromStep(text, opts = {}) {
    if (!M) throw new KernelError('krn.err.not_ready', {});
    if (typeof text !== 'string' || !text) throw bad('text');
    const t0 = now(), list = stepSolids(text);
    if (!list.length) throw failed('empty');
    const made = list.map((j, i) => readIn(now(), j, 'step' + i, opts));
    const worst = made.some((r) => r.method === 'approximate') ? 'approximate' : made.some((r) => r.method === 'surface') ? 'surface' : 'exact';
    return { ok: true, engine: id, method: worst, ms: now() - t0, solids: made.map((r) => r.solid), results: made };
  }

  function exportSolid(solid, opts = {}) {
    const s = entry(solid), as = Array.isArray(opts.as) ? opts.as : EXPORTS;
    let m = null;
    try { m = massOf(s); } catch (e) { if (!(e instanceof KernelError)) throw e; }   // an open sheet has no volume: it goes out without numbers
    const out = { format: 'krn-solid', v: 1, engine: id, name: s.name, ...(m ? { measured: { volume: m.volume, area: m.area, method: methodOf(s).method, by: 'kernel' } } : {}) };
    if (as.includes('krn.nextbrep')) out['krn.nextbrep'] = { v: 1, solid: JSON.parse(JSON.stringify(s.j)), names: allFaces(s.j).map((f, i) => publicName(s.pub, f, i)) };
    if (as.includes('step')) out.step = stepText([s.j], { name: s.name });
    if (as.includes('mesh')) { const t = tessellate(solid, { tol: opts.tol === undefined ? 0.05 : opts.tol }); if (t.closed) out.mesh = { positions: t.mesh.positions, indices: t.mesh.indices, tol: t.tol }; }
    return out;
  }

  function importSolid(data, opts = {}) {
    if (!M) throw new KernelError('krn.err.not_ready', {});
    const t0 = now();
    if (!data || data.format !== 'krn-solid') throw bad('data');
    const order = (Array.isArray(opts.prefer) ? opts.prefer : []).concat(IMPORTS).filter((f, i, a) => a.indexOf(f) === i && IMPORTS.includes(f));
    const via = order.find((f) => data[f]);
    if (!via) throw new KernelError('krn.err.no_format', {});
    let res;
    if (via === 'krn.nextbrep') {
      const d = data[via], j = JSON.parse(JSON.stringify(d.solid));
      res = finish(t0, j, tokened(j, (f, i) => String(d.names[i] || 'f' + i)), data.name || '', opts, { via });
    } else {
      const list = stepSolids(data.step);
      if (list.length !== 1) throw failed(list.length ? 'several_solids' : 'empty', { count: list.length });
      res = readIn(t0, list[0], data.name || '', opts, { via });
    }
    if (data.measured && isNum(data.measured.volume) && isNum(res.volume)) res.relDiff = Math.abs(res.volume - data.measured.volume) / Math.max(Math.abs(data.measured.volume), 1e-300);
    return res;
  }

  // ---------------------------------------------------------------------------------------------- transform, heal

  function transform(solid, matrix, opts = {}) {
    const t0 = now(), s = entry(solid), suffix = typeof opts.suffix === 'string' ? opts.suffix : '';
    const X = matrix && matrix.length === 16 && Array.from(matrix);
    if (!X || !X.every(isNum)) throw bad('matrix');
    const col = [0, 1, 2].map((c) => [X[c], X[4 + c], X[8 + c]]);
    for (let a = 0; a < 3; a++) for (let b = a; b < 3; b++) if (Math.abs(dot(col[a], col[b]) - (a === b ? 1 : 0)) > 1e-9) throw bad('matrix');
    const det = dot(col[0], cross(col[1], col[2]));
    const j = withSolid(s.j, (w) => JSON.parse(w.transform_json(X, det < 0)));
    return finish(t0, j, tokened(j, (f, i) => publicName(s.pub, f, i) + suffix), s.name, opts, {}, s.fit);
  }

  function heal() { if (!M) throw new KernelError('krn.err.not_ready', {}); throw unsupported('heal'); }

  // ---------------------------------------------------------------------------------------------- features

  function pickEdges(s, list, chain) {
    if (!Array.isArray(list) || !list.length) throw bad('edges');
    const info = rowsOf(s), out = new Set();
    for (const sel of list) {
      let hit = [];
      if (Number.isInteger(sel)) hit = info.edges.filter((e) => e.index === sel);
      else if (typeof sel === 'string') hit = info.edges.filter((e) => e.key === sel);
      else if (sel && Array.isArray(sel.faces) && sel.faces.length === 2) { const want = sel.faces.slice().sort().join('|'); hit = info.edges.filter((e) => e.faces.join('|') === want); }
      else if (sel && isVec(sel.at)) {
        let best = null, bd = Infinity;
        for (const e of info.edges) {
          const c = s.j.edges[e.index];
          const off = (t) => dist(curveAt(c.curve, t), sel.at), step = (c.t1 - c.t0) / 200;
          let t = c.t0, d = off(t);
          for (let k = 1; k <= 200; k++) { const u = c.t0 + step * k, du = off(u); if (du < d) { d = du; t = u; } }
          // a point on the edge between two samples: narrow the interval round the nearest one
          for (let h = step, i = 0; i < 60; i++, h /= 2) for (const u of [t - h / 2, t + h / 2]) { if (u < c.t0 || u > c.t1) continue; const du = off(u); if (du < d) { d = du; t = u; } }
          if (d < bd) { bd = d; best = e; }
        }
        if (best && bd <= 1e-6 * Math.max(1, info.size)) hit = [best];
      }
      if (!hit.length) throw bad('edges');
      hit.forEach((e) => out.add(e));
    }
    if (chain) tangentChain(s, info, out);
    return [...out];
  }
  /** Adds the edges that run on tangentially from the picked ones. */
  function tangentChain(s, info, out) {
    const tangent = (e, p) => {
      const c = s.j.edges[e.index], h = (c.t1 - c.t0) * 1e-6, atStart = dist(e.a, p) <= dist(e.b, p), t = atStart ? c.t0 : c.t1;
      return unit(sub(curveAt(c.curve, atStart ? t + h : t), curveAt(c.curve, atStart ? t : t - h)));
    };
    const near = 1e-7 * Math.max(1, info.size), todo = [...out];
    while (todo.length) {
      const e = todo.pop();
      if (dist(e.a, e.b) <= near) continue;
      for (const p of [e.a, e.b]) for (const o of info.edges) {
        if (out.has(o) || (dist(o.a, p) > near && dist(o.b, p) > near)) continue;
        const u = tangent(e, p), v = tangent(o, p);
        if (u && v && Math.abs(Math.abs(dot(u, v)) - 1) < 1e-8) { out.add(o); todo.push(o); }
      }
    }
  }
  function pickFace(s, sel) {
    const info = rowsOf(s);
    let f = null;
    if (Number.isInteger(sel)) f = info.faces[sel];
    else if (typeof sel === 'string') f = info.faces.find((x) => x.name === sel);
    else if (sel && isVec(sel.at)) f = info.faces.map((x) => ({ x, d: run((m) => JSON.parse(m.project_surface_json(JSON.stringify({ surface: allFaces(s.j)[x.index].surface, point: V(sel.at) }))).distance) + 1e-9 * dist(x.at, sel.at) })).sort((a, b) => a.d - b.d)[0]?.x;
    if (!f) throw bad('open');
    return f;
  }

  /** The faces a fillet or chamfer added, named after the faces of the edge it replaced (a corner: after all of them). */
  function blended(j, names, kind, tag, picked) {
    const list = allFaces(j), old = list.map((f) => names.get(source(f)[1]));
    const users = new Map();
    list.forEach((f, i) => f.loops.forEach((l) => l.coedges.forEach((c) => { if (!users.has(c.edge_id)) users.set(c.edge_id, []); users.get(c.edge_id).push(i); })));
    const around = list.map((f, i) => [...new Set(f.loops.flatMap((l) => l.coedges.flatMap((c) => users.get(c.edge_id))).filter((k) => k !== i))]);
    const own = list.map((f, i) => {
      if (old[i] !== undefined) return null;
      const touching = new Set(around[i].map((k) => old[k]).filter((x) => x !== undefined));
      const pair = picked.find((e) => e.faces.every((n) => touching.has(n.replace(/#\d+$/, ''))));
      return pair ? pair.faces : null;
    });
    return tokened(j, (f, i) => {
      if (old[i] !== undefined) return old[i];
      if (own[i]) return `${tag}.${kind}:${own[i].join('|')}`;
      const all = new Set(around[i].flatMap((k) => own[k] || (old[k] !== undefined ? [old[k]] : [])));
      return `${tag}.corner:${[...all].sort().join('|')}`;
    });
  }

  function blend(t0, name, solid, args, opts, tag) {
    const s = entry(solid), size = name === 'fillet' ? args.radius : args.distance;
    if (!isPos(size)) throw bad(name === 'fillet' ? 'radius' : 'distance');
    const picked = pickEdges(s, args.edges, !!args.chain), points = picked.map((e) => V(e.at));
    let j;
    if (args.radius2 !== undefined && args.radius2 !== null) {
      if (name !== 'fillet' || !isPos(args.radius2)) throw bad('radius2');
      j = request('fillet_edges_variable_json', { solid: s.j, edge_points: points, radii: [[0, size], [1, args.radius2]], chamfer: false });
    } else if (name === 'fillet') j = request('fillet_edges_json', { solid: s.j, edge_points: points, radius: size, chamfer: false });
    else j = request('chamfer_edges_asymmetric_json', { solid: s.j, edge_points: points, d1: size, d2: size });
    return finish(t0, j, blended(j, s.pub, name, tag, picked), s.name, opts, { picked: picked.length }, s.fit);
  }

  function shell(t0, solid, args, opts, tag) {
    const s = entry(solid), d = args.thickness;
    if (!(isNum(d) && d !== 0)) throw bad('thickness');
    const open = (Array.isArray(args.open) ? args.open : []).map((f) => pickFace(s, f));
    // no opened face: the closed hollow, which the JSON ABI does not export (ext/)
    if (!open.length) return ext(t0, 'offset_shell_closed', { solid, distance: d, name: tag }, opts);
    const r = withSolid(s.j, (w) => JSON.parse(w.offset_shell_json(Float64Array.from(open.map((f) => f.id)), d)));
    const j = r.solid, opened = new Set(open.map((f) => source(allFaces(s.j)[f.index])[1]));
    const pub = tokened(j, (f, i) => {
      // the faces of the rim carry an opened face's token (with or without the offset mark) or no name at all
      const [, token, offset] = source(f), base = s.pub.get(token);
      if (base === undefined) return tag + '.rim';
      if (opened.has(token)) return `${tag}.rim:${base}`;
      return offset ? `${tag}.${d > 0 ? 'inner' : 'outer'}:${base}` : base;
    });
    return finish(t0, j, pub, s.name, opts, {}, s.fit);
  }

  /** The profile's curves as the module's records, in loops. split: a single closed curve is cut in two (its sweep and loft ask two
   *  curves or more; extrude and revolve take a circle as it is). */
  function profileOf(list, arg = 'profile', split = false) {
    if (!Array.isArray(list) || !list.length) throw bad(arg);
    const out = [];
    for (const c of list) {
      const full = split && c && (c.kind === 'circle' || ((c.kind === 'ellipse' || c.kind === 'arc') && c.t1 - c.t0 > 2 * Math.PI - 1e-9));
      const parts = full ? [[0, Math.PI], [Math.PI, 2 * Math.PI]].map(([a, b]) => ({ ...c, kind: c.kind === 'ellipse' ? 'ellipse' : 'arc', t0: (c.t0 || 0) + a, t1: (c.t0 || 0) + b })) : [c];
      for (const p of parts) { const r = toNurbs(p); if (!r) throw bad(arg); out.push({ rec: r, i: list.indexOf(c) }); }
    }
    let loops = chainLoops(out.map((x) => x.rec), 1e-7);
    if (!loops) {
      // curves given end to end, some drawn the other way round (an arc is always written counter-clockwise in its frame): turned
      const turned = oriented(out.map((x) => x.rec), 1e-7);
      if (turned) { turned.forEach((r, k) => { out[k].rec = r; }); loops = chainLoops(turned, 1e-7); }
    }
    if (!loops) throw bad(arg);
    return loops.map((l) => l.map((i) => out[i]));
  }
  const middle = (r) => curveAt(r, (r.knots[0] + r.knots[r.knots.length - 1]) / 2);

  /** Which face of a swept solid came from which curve: a side face holds that curve's middle on one of its edges; a cap has
   *  every one of its edges on the profile (or its copy at the other end). */
  function swept(j, tag, curves, ends) {
    const edgeById = new Map(j.edges.map((e) => [e.id, e])), size = Math.max(1, ...curves.map((c) => len(startOf(c.rec))));
    const tol = 1e-7 * size;
    const onEdges = (f) => f.loops.flatMap((l) => l.coedges.map((c) => edgeById.get(c.edge_id))).filter((e) => !e.degenerate);
    const near = (e, p) => { for (let k = 0; k <= 64; k++) if (dist(curveAt(e.curve, e.t0 + ((e.t1 - e.t0) * k) / 64), p) <= tol) return true; return false; };
    const mid = (e) => curveAt(e.curve, (e.t0 + e.t1) / 2);
    return tokened(j, (f, i) => {
      const es = onEdges(f);
      for (const [label, at] of ends) if (es.every((e) => at.some((c) => onCurve(c, mid(e), tol)))) return `${tag}.${label}`;
      const hit = curves.find((c) => es.some((e) => near(e, middle(c.rec))));
      return hit ? `${tag}.side:${hit.i}` : `${tag}.side#${i}`;
    });
  }
  function onCurve(rec, p, tol) {
    const a = rec.knots[0], b = rec.knots[rec.knots.length - 1];
    let best = a, bd = Infinity;
    for (let k = 0; k <= 64; k++) { const t = a + ((b - a) * k) / 64, d = dist(curveAt(rec, t), p); if (d < bd) { bd = d; best = t; } }
    let h = (b - a) / 64;
    for (let it = 0; it < 60 && bd > tol; it++) {
      h /= 2;
      for (const t of [best - h, best + h]) if (t >= a && t <= b) { const d = dist(curveAt(rec, t), p); if (d < bd) { bd = d; best = t; } }
    }
    return bd <= tol;
  }

  const vectorArea = (loop) => {
    let n = [0, 0, 0];
    const pts = loop.flatMap((c) => Array.from({ length: 16 }, (_, k) => curveAt(c.rec, c.rec.knots[0] + ((c.rec.knots[c.rec.knots.length - 1] - c.rec.knots[0]) * k) / 16)));
    pts.forEach((p, i) => { n = add(n, cross(sub(p, pts[0]), sub(pts[(i + 1) % pts.length], pts[0]))); });
    return len(n) / 2;
  };
  /** A profile with holes: the outer loop's solid less the solid of every other loop. */
  function holed(loops, build) {
    const sorted = loops.map((l) => ({ l, a: vectorArea(l) })).sort((p, q) => q.a - p.a).map((x) => x.l);
    let j = null, names = new Map();
    for (const loop of sorted) {
      const part = build(loop);
      names = new Map([...names, ...part.pub]);
      j = j ? combine(j, part.j, 'subtract') : part.j;
    }
    const all = names;
    return { j, pub: tokened(j, (f, i) => publicName(all, f, i)) };
  }

  function extrude(t0, args, opts, tag) {
    if (!isVec(args.direction) || !(len(args.direction) > 0)) throw bad('direction');
    if (!isPos(args.distance)) throw bad('distance');
    const d = unit(args.direction), step = mul(d, args.distance);
    const made = holed(profileOf(args.profile), (loop) => {
      const j = request('extrude_brep_json', { profile: loop.map((c) => c.rec), direction: V(d), distance: args.distance });
      return { j, pub: swept(j, tag, loop, [['start', loop.map((c) => c.rec)], ['end', loop.map((c) => moved(c.rec, (p) => add(p, step)))]]) };
    });
    return finish(t0, made.j, made.pub, tag, opts);
  }

  function revolve(t0, args, opts, tag) {
    if (!isVec(args.base)) throw bad('base');
    if (!isVec(args.axis) || !(len(args.axis) > 0)) throw bad('axis');
    const angle = args.angle === undefined ? 2 * Math.PI : args.angle;
    if (!(isPos(angle) && angle <= 2 * Math.PI + 1e-9)) throw bad('angle');
    const made = holed(profileOf(args.profile), (loop) => {
      const j = request('revolve_brep_json', { profile: loop.map((c) => c.rec), axis_point: V(args.base), axis_direction: V(unit(args.axis)), angle: Math.min(angle, 2 * Math.PI),
        side_names: loop.map((c) => 's' + c.i), cap_names: ['cs', 'ce'] });
      return { j, pub: tokened(j, (f, i) => {
        const n = f.name || '';
        const m = /^s(\d+)/.exec(n);
        return m ? `${tag}.side:${m[1]}` : /^cs/.test(n) ? tag + '.start' : /^ce/.test(n) ? tag + '.end' : `${tag}.side#${i}`;
      }) };
    });
    return finish(t0, made.j, made.pub, tag, opts);
  }

  /** Lines and arcs head to tail, as one quadratic curve. A single free curve goes as it is. */
  function pathOf(list) {
    if (!Array.isArray(list) || !list.length) throw bad('path');
    const recs = list.map((c) => { const r = toNurbs(c); if (!r) throw bad('path'); return r; });
    if (recs.length === 1) return recs[0];
    const cps = [], knots = [0, 0, 0];
    let span = 0;
    recs.forEach((r, i) => {
      if (i && dist(endOf(recs[i - 1]), startOf(r)) > 1e-7) throw bad('path');
      let pts = r.control_points, inner;
      if (r.degree === 1 && pts.length === 2) { pts = [pts[0], { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2, z: (pts[0].z + pts[1].z) / 2, w: 1 }, pts[1]]; inner = []; }
      else if (r.degree === 2) { const k = r.knots, a = k[0], b = k[k.length - 1]; inner = k.slice(3, -3).map((x) => (x - a) / (b - a)); }
      else throw unsupported('features.sweep.path');
      const pieces = inner.length / 2 + 1;
      cps.push(...(cps.length ? pts.slice(1) : pts));
      for (const x of inner) knots.push(span + x * pieces);
      span += pieces;
      knots.push(span, span);
    });
    knots.push(span);
    return { degree: 2, knots, control_points: cps };
  }

  /** Lines and arcs that run on tangentially, the profile square or not: each piece is exactly an extrusion (a line) or a turn
   *  about the arc's axis, the profile carried along by the same motion; the pieces are joined. null for any other path. */
  function pieces(path) {
    if (!Array.isArray(path) || !path.length) return null;
    const out = [];
    let at = null, heading = null;
    for (const c of path) {
      if (!toNurbs(c)) throw bad('path');
      let a, b, u, v, piece;
      if (c.kind === 'line') {
        a = c.a; b = c.b; u = v = unit(sub(b, a));
        piece = { line: sub(b, a) };
      } else if (c.kind === 'arc' && c.t1 - c.t0 < 2 * Math.PI - 1e-9) {
        const on = (t) => add(c.c, add(mul(c.x, c.r * Math.cos(t)), mul(c.y, c.r * Math.sin(t))));
        const way = (t) => add(mul(c.x, -Math.sin(t)), mul(c.y, Math.cos(t)));
        a = on(c.t0); b = on(c.t1); u = unit(way(c.t0)); v = unit(way(c.t1));
        piece = { center: c.c, axis: unit(cross(c.x, c.y)), angle: c.t1 - c.t0 };
      } else return null;
      if (at && (dist(at, a) > 1e-7 || dist(heading, u) > 1e-9)) return null;
      at = b; heading = v;
      out.push(piece);
    }
    return out;
  }
  const turned = (p, center, k, angle) => { const q = sub(p, center), c = Math.cos(angle), s = Math.sin(angle); return add(center, add(add(mul(q, c), mul(cross(k, q), s)), mul(k, dot(k, q) * (1 - c)))); };

  function sweep(t0, args, opts, tag) {
    const route = pieces(args.path);
    if (route) {
      const made = holed(profileOf(args.profile), (loop) => {
        let recs = loop.map((c) => c.rec), j = null, names = new Map();
        route.forEach((p, k) => {
          const move = p.line ? (q) => add(q, p.line) : (q) => turned(q, p.center, p.axis, p.angle);
          const part = p.line
            ? request('extrude_brep_json', { profile: recs, direction: V(unit(p.line)), distance: len(p.line) })
            : request('revolve_brep_json', { profile: recs, axis_point: V(p.center), axis_direction: V(p.axis), angle: p.angle });
          const next = recs.map((r) => moved(r, move));
          const here = loop.map((c, i) => ({ rec: recs[i], i: c.i }));
          const ends = [];
          if (k === 0) ends.push(['start', recs]); else ends.push(['joint', recs]);
          ends.push([k === route.length - 1 ? 'end' : 'joint', next]);
          names = new Map([...names, ...swept(part, tag, here, ends)]);
          j = j ? combine(j, part, 'union') : part;
          recs = next;
        });
        return { j, pub: tokened(j, (f, i) => publicName(names, f, i)) };
      });
      return finish(t0, made.j, made.pub, tag, opts);
    }
    // any other path (a corner, a free curve): the module's own sweep, which fits its surfaces
    const path = pathOf(args.path);
    const made = holed(profileOf(args.profile, 'profile', true), (loop) => {
      const j = request('sweep_profile_along_path_json', { profile: loop.map((c) => c.rec), path });
      return { j, pub: swept(j, tag, loop, [['start', loop.map((c) => c.rec)]]) };
    });
    // the far cap is the flat face at the path's end that has no other name
    const pub = made.pub;
    const info = run((m) => analyse(m, made.j, (f, i) => publicName(pub, f, i), { seen }));
    const last = endOf(path);
    const far = info.faces.filter((f) => f.type === 'plane' && /\.side#\d+$/.test(f.base)).sort((a, b) => dist(a.at, last) - dist(b.at, last))[0];
    if (far) pub.set(source(allFaces(made.j)[far.index])[1], tag + '.end');
    return finish(t0, made.j, pub, tag, opts, {}, true);
  }

  function loft(t0, args, opts, tag) {
    if (!Array.isArray(args.sections) || args.sections.length < 2) throw bad('sections');
    const degree = args.degree === undefined ? 1 : args.degree;
    if (![1, 2, 3].includes(degree)) throw bad('degree');
    const secs = args.sections.map((sec) => { const l = profileOf(sec, 'sections', true); if (l.length !== 1) throw unsupported('features.loft.holes'); return l[0]; });
    const build = (list) => {
      const j = request('loft_brep_json', { sections: list.map((l) => l.map((c) => c.rec)) });
      return { j, pub: swept(j, tag, list[0], [['start', list[0].map((c) => c.rec)], ['end', list[list.length - 1].map((c) => c.rec)]]) };
    };
    let made;
    if (degree > 1 || secs.length === 2) made = build(secs);
    else {
      // straight from section to section: one loft per pair, joined
      let j = null, names = new Map();
      for (let i = 0; i + 1 < secs.length; i++) {
        const part = build([secs[i], secs[i + 1]]);
        names = new Map([...names, ...part.pub]);
        j = j ? combine(j, part.j, 'union') : part.j;
      }
      made = { j, pub: tokened(j, (f, i) => publicName(names, f, i)) };
    }
    return finish(t0, made.j, made.pub, tag, opts);
  }

  // ---------------------------------------------------------------------------------------------- the public Rust API (ext/)

  /** A contract surface ({ degU, …, cvs, w }) as next.BREP's record (homogeneous control points). */
  const surfaceOf = (f) => (!f || f.degU === undefined ? f : {
    degree_u: f.degU, degree_v: f.degV, knots_u: f.knotsU, knots_v: f.knotsV,
    control_points: f.cvs.map((row, i) => row.map((p, k) => { const w = f.w ? f.w[i][k] : 1; return { x: p[0] * w, y: p[1] * w, z: p[2] * w, w }; })),
  });
  /** A value as it crosses: contract points [x, y, z] under a point's name → { x, y, z }, contract curves under a curve's name →
   *  next.BREP's records; everything else (numbers, 2D outline points, index lists) as it is. */
  function walk(x, key, curves) {
    const inCurves = curves || CURVE_KEYS.includes(key);
    if (Array.isArray(x)) {
      if (x.length === 3 && x.every(isNum) && VEC_KEYS.includes(key)) return V(x);
      return x.map((y) => walk(y, key, inCurves));
    }
    if (!x || typeof x !== 'object' || x.control_points) return x;
    if (inCurves && x.kind !== undefined) { const r = toNurbs(x); if (!r) throw bad(key); return r; }
    return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, walk(v, k, inCurves)]));
  }
  /** Arguments as they cross: solids handles → their JSON (their face names are kept for the answer), curves and surfaces
   *  rewritten, faces named by the contract's selectors turned into the module's ids. */
  function crossing(args, names) {
    const take = (solid) => { const s = entry(solid); for (const [k, v] of s.pub) names.set(k, v); return s; };
    const out = {};
    let main = null, fit = false;
    for (const [key, v] of Object.entries(args)) {
      if (key === 'name' || v === undefined) continue;
      if (key === 'solid' || key === 'sweep') { const s = take(v); if (key === 'solid') main = s; fit ||= s.fit; out[key] = s.j; }
      else if (key === 'sheets' || key === 'operands') out[key] = v.map((x) => { const s = take(x); fit ||= s.fit; return s.j; });
      else if (key === 'surface') out[key] = surfaceOf(v);
      else out[key] = walk(v, key, false);
    }
    // the module's sweeps and lofts take a loop of two curves or more: a full circle or ellipse goes in two halves
    if (/^(sweep|loft|screw)/.test(args.__op) && Array.isArray(out.profile)) out.profile = profileOf(args.profile, 'profile', true).flat().map((c) => c.rec);
    delete out.__op;
    if (main && Array.isArray(out.faces) && !(out.faces.length && Array.isArray(out.faces[0]))) out.faces = out.faces.map((f) => (typeof f === 'string' || typeof f === 'object' ? pickFace(main, f).id : f));
    if (main && out.face !== undefined && typeof out.face !== 'number') out.face = pickFace(main, out.face).id;
    return { out, fit };
  }
  /** One operation of next.BREP's public API (the arms of ext/src/lib.rs). Answers { ok, curve } · { ok, surface } · a Result
   *  (the first solid) with `results` for every solid. */
  function ext(t0, name, args, opts = {}) {
    const names = new Map(), { out, fit } = crossing({ ...args, __op: name }, names), tag = typeof args.name === 'string' && args.name ? args.name : name;
    if (!M.ext) throw unsupported('ext');
    const r = run((m) => JSON.parse(m.ext(name, JSON.stringify(out))));
    if (r.curve) {
      const c = r.curve;
      return { ok: true, engine: id, curve: { kind: 'nurbs', degree: c.degree, knots: c.knots, cps: c.control_points.map((p) => [p.x / p.w, p.y / p.w, p.z / p.w]), w: c.control_points.map((p) => p.w) } };
    }
    if (r.surface) return { ok: true, engine: id, surface: r.surface };
    if (!r.solids.length) throw failed('empty');
    const results = r.solids.map((j) => {
      // a face the operation kept still carries the token it had; a new one is named after the operation
      let n = 0;
      const pub = tokened(j, (f) => names.get(source(f)[1]) || `${tag}.face#${n++}`);
      return finish(t0, j, pub, tag, opts, {}, fit);
    });
    return { ...results[0], results };
  }
  /** Public: engine.op(name, args, opts). */
  function op(name, args = {}, opts = {}) {
    if (!M) throw new KernelError('krn.err.not_ready', {});
    return ext(now(), name, args, opts);
  }

  function feature(name, solid, args = {}, opts = {}) {
    if (!M) throw new KernelError('krn.err.not_ready', {});
    if (!FEATURES.includes(name)) throw unsupported('features.' + name);
    const t0 = now(), tag = typeof args.name === 'string' && args.name ? args.name : name;
    if (name === 'fillet' || name === 'chamfer') return blend(t0, name, solid, args, opts, tag);
    if (name === 'shell') return shell(t0, solid, args, opts, tag);
    if (name === 'offset') {
      if (!(isNum(args.distance) && args.distance !== 0)) throw bad('distance');
      return ext(t0, 'offset_solid', { solid, distance: args.distance, corners: args.corners || 'sharp', name: tag }, opts);
    }
    if (name === 'extrude') return extrude(t0, args, opts, tag);
    if (name === 'revolve') return revolve(t0, args, opts, tag);
    if (name === 'sweep') return sweep(t0, args, opts, tag);
    return loft(t0, args, opts, tag);
  }

  function dispose(solid) {
    if (solid === undefined) { solids.clear(); return; }
    entry(solid);
    solids.delete(solid.n);
  }

  return engine;
}

export const create = createNextBrepEngine;

/** Is the mesh a closed, consistently wound surface, and what volume does it hold? */
export function meshCheck({ positions: P, indices: I }) {
  const use = new Map(), n = P.length / 3;
  let volume = 0;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2];
    volume += (P[a * 3] * (P[b * 3 + 1] * P[c * 3 + 2] - P[b * 3 + 2] * P[c * 3 + 1])
      - P[a * 3 + 1] * (P[b * 3] * P[c * 3 + 2] - P[b * 3 + 2] * P[c * 3])
      + P[a * 3 + 2] * (P[b * 3] * P[c * 3 + 1] - P[b * 3 + 1] * P[c * 3])) / 6;
    for (const [u, v] of [[a, b], [b, c], [c, a]]) { const k = u * n + v; use.set(k, (use.get(k) || 0) + 1); }
  }
  let open = 0, flipped = 0;
  for (const [k, cnt] of use) {
    const u = Math.floor(k / n), v = k - u * n, back = use.get(v * n + u) || 0;
    if (back && u > v) continue;
    if (cnt + back !== 2) open++; else if (cnt !== 1) flipped++;
  }
  return { closed: open === 0 && flipped === 0 && I.length > 0, volume, openEdges: open, flippedEdges: flipped };
}
