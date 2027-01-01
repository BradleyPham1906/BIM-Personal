/* SPDX-License-Identifier: Apache-2.0 */
/**
 * host-partcraft.js - the Rolling and Forging add-on's adapter for World BIM Platform: the part's surface mesh (mm) from the last rebuild, faces for the draft
 * list, the settings in the part file under the add-on's own slot (api.file: one undo step each, checked by the add-on's own reader), a run on a Web Worker, display bodies,
 * file save and the host's Problems store. Everything else is the shared panel (lib/panel/) over the engine (lib/forming/).
 */
import { readSetup } from './lib/forming/setup.js';

export const KEY = 'rolling-forging';

export function makeHost(api, t) {
  const version = String((api.addon && api.addon.version) || '');
  let src = null;
  try { src = api.problems && typeof api.problems.source === 'function' ? api.problems.source({ id: 'rollforge', kind: 'check', label: t('name') }) : null; } catch { src = null; }
  const regen = () => api.study.regen();
  const sig = () => { const r = regen(); return r ? [r.stats && r.stats.volume, r.faces.length, r.mesh.positions.length, r.mesh.indices.length].join('|') : ''; };
  let busy = false;
  const importer = (n) => { const spec = 'lib/forming/' + n + '.js'; return import(api.url ? (api.url(spec) || './' + spec) : './' + spec); };   // a package's files are blob: URLs
  const reduced = () => { try { return !!(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch { return false; } };
  return {
    t, version, importer,
    status: (m) => api.status(m),
    clock: () => new Date().toISOString(),
    reducedMotion: reduced,
    part: () => { try { const p = api.part.get(); return { name: (p && (p.name || p.title)) || '' }; } catch { return { name: '' }; } },
    // api.file (part.addonData), not part.studies: a released World BIM Platform has no study reader for this add-on. A file's copy is untrusted, so it is read through readSetup.
    setup: {
      get: () => { const d = api.file.get(); if (!d || !d.setup) return null; try { return readSetup(d.setup); } catch { return null; } },
      set: (s, label) => api.file.set({ setup: s }, label),
    },
    mesh() { const r = regen(); if (!r || !r.mesh || !r.mesh.indices || !r.mesh.indices.length || !(r.stats && r.stats.volume > 0)) return null; return { positions: r.mesh.positions, indices: r.mesh.indices }; },
    faces: {
      list: () => { const r = regen(); return r ? r.faces.filter((f) => f.n).map((f) => ({ name: f.name, n: f.n })) : []; },
      pick: (fn) => api.view.pickFaces((p) => fn(p.ref)),
      mark: (refs) => api.view.mark(refs),
      resolve: (refs) => api.view.resolve(refs),
    },
    runner(job, { onProgress, signal } = {}) {
      if (!api.jobs || typeof api.jobs.run !== 'function') return Promise.reject(Object.assign(new Error('no worker'), { code: 'noworker' }));
      return api.jobs.run('lib/forming/job.js', 'runJob', { job }, { onProgress: (f, d) => { if (d && onProgress) onProgress(d); }, signal })
        .then((r) => r.result)
        .catch((e) => { throw e && e.code === 'cancelled' ? e : e && (e.code === 'worker_failed' || e.code === 'bad_path') ? Object.assign(new Error('no worker'), { code: 'noworker' }) : e; });
    },
    bodies: {
      show(bodies, name, group) { busy = true; try { return api.model.addBodies(group, bodies, { name, label: t('undo.show'), fit: !(api.model.bodies() || []).some((g) => g.group === group) }); } finally { busy = false; } },
      clear(group) { busy = true; try { return api.model.removeBodies(group, { label: t('undo.clear') }); } finally { busy = false; } },
      shown: (group) => { try { return (api.model.bodies() || []).some((g) => g.group === group); } catch { return false; } },
    },
    files: {
      save(name, data, mime) {
        const blob = new Blob([data], { type: mime || 'application/octet-stream' }), url = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
      },
    },
    problems(list) {
      if (!src) return;
      src.set(list.map((p) => ({ id: p.code, code: p.code, severity: p.severity === 'error' ? 'error' : 'warning', text: p.text, source: { kind: 'engine', name: 'rollforge' } })));
    },
    onRefresh(fn) { return api.part.onChange(() => fn()); },
    onChange(fn) { let last = sig(); return api.part.onChange(() => { if (busy) return; const now = sig(); if (now === last) return; last = now; fn(); }); },
  };
}
