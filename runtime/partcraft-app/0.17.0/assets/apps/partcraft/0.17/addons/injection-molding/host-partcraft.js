/* SPDX-License-Identifier: Apache-2.0 */
/**
 * host-partcraft.js - the Injection Molding add-on's adapter for World BIM Platform: the part's boundary mesh from World BIM Platform's own mesh kernel (tetfea.js meshJob, the same
 * mesher the Solid FEM add-on uses), faces picked for gates in the 3D view (add-on API 1.3 api.view), the settings in the part file under the add-on's own slot
 * (api.file, one undo step each; a file saved by 0.1 keeps them in part.studies['injection-molding'], still read), studies on a Web Worker per study with an in-place fallback, results and the mold block as display bodies, the
 * host's Problems store. Everything else is the shared panel (lib/panel/) over the engine (lib/mold/).
 */
import { meshJob } from '../../tetfea.js';
import { meshForJob, autoSize } from '../../sim.js';
import { readSetup } from './lib/mold/setup.js';

export const KEY = 'injection-molding';

export function makeHost(api, t) {
  const version = String((api.addon && api.addon.version) || '');   // the add-on's own version from addon.json (api.addon), shown at the foot of the panel so a person can tell whether the newest copy is the one running
  let src = null;
  try { src = api.problems && typeof api.problems.source === 'function' ? api.problems.source({ id: 'injmold', kind: 'check', label: t('name') }) : null; } catch { src = null; }
  const regen = () => api.study.regen();
  const sig = () => { const r = regen(); return r ? [r.stats && r.stats.volume, r.faces.length, r.mesh.positions.length, r.mesh.indices.length].join('|') : ''; };
  let busy = false;
  const importer = (n) => { const spec = 'lib/mold/' + n + '.js'; return import(api.url ? (api.url(spec) || './' + spec) : './' + spec); };   // api.url: a package's files are blob: URLs, a relative address cannot be found from one
  return {
    t, version, importer, poolSize: Math.max(1, Math.min(4, ((typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4) - 1)),
    status: (m) => api.status(m),
    clock: () => new Date().toISOString(),
    reducedMotion: () => { try { return !!(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch { return false; } },
    part: () => { try { const p = api.part.get(); return { name: (p && (p.name || p.title)) || '' }; } catch { return { name: '' }; } },
    // api.file (part.addonData) where the app has it: World BIM Platform's own study reader is the one it was released with and drops newer settings (bio, the
    // 'degrade' sequence) when a file opens. A file's copy is untrusted, so it is read through the add-on's own readSetup.
    setup: {
      get: () => {
        const d = api.file && api.file.get(), raw = (d && d.setup) || api.study.get(KEY);
        if (!raw) return null;
        try { return readSetup(raw); } catch { return null; }
      },
      set: (s, label) => (api.file ? api.file.set({ setup: s }, label) : api.study.set(KEY, s, label)),
    },
    faces: {
      available: () => api.view.faces().length > 0,
      pick: (fn) => api.view.pickFaces((p) => fn(p.ref)),
      mark: (refs) => api.view.mark(refs),
      resolve: (refs) => api.view.resolve(refs),
      label: (ref) => ref.name,
    },
    /**
     * THE one mesh step (lane MESH). The shell only needs the part's boundary, so the add-on remeshes the part's own watertight surface (lib/mold/surfmesh.js:
     * edge length from the thinnest wall, sharp edges kept, the budget is the shell's triangle count). A later exact-solid (B-rep) path replaces ONLY this function:
     * it must return { nodes (mm), tris, info }. A surface that is not watertight falls back to the volume mesher (surfaceTets).
     */
    async surface({ h, onProgress }) {
      const rg = regen();
      if (!rg || !rg.mesh || !rg.faces.length || (!rg.named && !rg.exact)) throw new Error(t('msg.no_part'));
      if (!(rg.stats && rg.stats.volume > 0)) throw new Error(t('msg.no_part'));
      try {
        const [SM, GEO] = await Promise.all([importer('surfmesh'), importer('geometry')]);
        const r = SM.meshSurface({ positions: rg.mesh.positions, indices: rg.mesh.indices }, { h: h || null, geometry: GEO, scale: 1e-3 });
        return { nodes: r.nodes, tris: r.tris, info: r.info };
      } catch (e) {
        if (e && e.code === 'too_big') throw new Error(t(h ? 'msg.mesh_too_big_typed' : 'msg.mesh_too_big', e.vars));
        if (!e || e.code !== 'open') throw e;
      }
      return this.surfaceTets({ h, onProgress });
    },
    async surfaceTets({ h, onProgress }) {
      const rg = regen();
      if (!rg || !rg.mesh || !rg.faces.length || (!rg.named && !rg.exact)) throw new Error(t('msg.no_part'));
      const volume = rg.stats && rg.stats.volume;
      if (!(volume > 0)) throw new Error(t('msg.no_part'));
      const first = h || autoSize(12 * volume, 1200);
      const faces = rg.faces.map((f) => ({ area: f.area, type: f.type, ...(f.n ? { n: f.n.slice(), o: f.o.slice() } : {}), ...(f.axis ? { axis: { o: f.axis.o.slice(), d: f.axis.d.slice() }, r: f.r } : {}), ...(f.surf ? { surf: f.surf } : {}) }));
      const mesh = meshForJob(rg.mesh), edgeSegs = rg.mesh.edgeSegs ? { edgeSegs: Float32Array.from(rg.mesh.edgeSegs) } : {};
      const one = (size) => meshJob({ mesh: { ...mesh, ...edgeSegs }, faces, h: size, refineCurved: true, maxTets: 20000 }, onProgress);
      // An element size typed by the person is used as typed. Automatic: the budget size is often far too coarse for a thin wall (the shell then falls apart into
      // regions and the wall is measured wrongly), and the tet mesher refuses some sizes, so go finer step by step and keep the finest size that is accepted.
      let m = null, size = first, err = null;
      if (h) m = one(h);
      else for (let k = 0, s = first; k < 9; k++, s = first * Math.pow(0.8, k)) {
        try { const q = one(s); if (m && q.t10.btri6.length / 6 > 4000) break; m = q; size = s; if (q.t10.btri6.length / 6 > 1500) break; } catch (e) { err = e; if (m) break; }
      }
      if (!m) throw err || new Error(t('msg.no_part'));
      const B = m.t10.btri6, tris = new Uint32Array(3 * (B.length / 6));
      for (let i = 0; i < B.length / 6; i++) { tris[3 * i] = B[6 * i]; tris[3 * i + 1] = B[6 * i + 1]; tris[3 * i + 2] = B[6 * i + 2]; }
      return { nodes: Float64Array.from(m.t10.nodes), tris, tets10: m.t10.tets10, info: { h: +size.toFixed(2), quality: m.tm.quality, volume: m.tm.stats.volume } };
    },
    /** One study as an api.jobs.run job (a module worker; the page stays alive; Stop ends it). Where the app has no jobs, the app runs the study in place. */
    runner(job, { onProgress, signal }) {
      if (!api.jobs || typeof api.jobs.run !== 'function') return Promise.reject(Object.assign(new Error('no worker'), { code: 'noworker' }));
      return api.jobs.run('lib/mold/job.js', 'runJob', { job }, { onProgress: (f, d) => { if (d) onProgress(d); }, signal })
        .then((r) => r.result)
        .catch((e) => { throw e && e.code === 'cancelled' ? e : e && (e.code === 'worker_failed' || e.code === 'bad_path') ? Object.assign(new Error('no worker'), { code: 'noworker' }) : e; });
    },
    /** The part's own displayed surface (mm): a result is drawn on it, colored from the shell, because the shell mid-surface of a thin curved wall is ragged. */
    display() { const rg = regen(); return rg && rg.mesh ? { positions: rg.mesh.positions, indices: rg.mesh.indices } : null; },
    bodies: {
      show(bodies, name, group = 'moldplot') { busy = true; try { return api.model.addBodies(group, bodies, { name, label: t('undo.show'), fit: !(api.model.bodies() || []).some((g) => g.group === group) }); /* fitted when a picture first appears, not at every frame of the animation */ } finally { busy = false; } },
      clear(group = 'moldplot') { busy = true; try { return api.model.removeBodies(group, { label: t('undo.clear') }); } finally { busy = false; } },
      shown: (group = 'moldplot') => { try { return (api.model.bodies() || []).some((g) => g.group === group); } catch { return false; } },
    },
    files: {
      save(name, data, mime) {
        const blob = new Blob([data], { type: mime || 'application/octet-stream' }), url = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
      },
    },
    problems(list) {
      if (!src) return;
      src.set(list.map((p) => ({ id: p.code, code: p.code, severity: p.severity === 'error' ? 'error' : 'warning', text: p.text, source: { kind: 'engine', name: 'injmold' } })));
    },
    onRefresh(fn) { return api.part.onChange(() => fn()); },
    onChange(fn) {
      let last = sig();
      return api.part.onChange(() => { if (busy) return; const now = sig(); if (now === last) return; last = now; fn(); });
    },
  };
}
