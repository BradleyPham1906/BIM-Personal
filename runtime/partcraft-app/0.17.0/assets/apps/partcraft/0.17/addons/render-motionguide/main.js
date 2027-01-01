/* SPDX-License-Identifier: MIT */
/**
 * render-motionguide — a render engine add-on (docs/ADDONS-SPEC.md § 16): the CPU renderer of cth9191/cpp-motion-guide (MIT, see LICENSE),
 * adapted in engine/guide.cpp, compiled to WebAssembly (engine/guide.wasm; rebuild with engine/build.sh). It draws the Render dialog's
 * picture from the hand-off package (scene.glb + the manifest) in a worker; nothing is installed, started or sent anywhere.
 */
import { renderPackage } from './engine/guide.js';

const VERSION = '0.1.0';

export function activate(api) {
  const select = (key, values, dflt) => ({ key, type: 'select', default: dflt, label: api.t(key), options: values.map((v) => ({ value: v, label: api.t(key + '_' + v) })) });
  const fail = (code) => new Error(api.t(code));

  /** In a worker where one can be started (an installed package may not allow it), else on the page's thread, band by band. */
  async function draw(input, ctl) {
    let w = null;
    try { w = new Worker(api.url('engine/worker.js'), { type: 'module' }); } catch { w = null; }
    if (w) {
      try {
        return await new Promise((resolve, reject) => {
          const stop = () => reject(Object.assign(new Error('cancelled'), { code: 'cancelled' }));
          if (ctl.signal?.aborted) return stop();
          ctl.signal?.addEventListener('abort', stop, { once: true });
          w.onmessage = ({ data }) => {
            if (data.progress !== undefined) ctl.onProgress?.(data.progress);
            else if (data.error) reject(Object.assign(new Error(data.error), { code: data.code }));
            else resolve(data.result);
          };
          w.onerror = (e) => { e.preventDefault?.(); reject(Object.assign(new Error('worker'), { code: 'no_worker' })); };
          w.postMessage(input);
        });
      } catch (e) {
        if (e.code !== 'no_worker') throw e;
      } finally { w.terminate(); }
    }
    return renderPackage(input, ctl);
  }

  api.renderEngines.register({
    id: 'render-motionguide.cpp',
    name: api.t('name'),
    where: ['web', 'studio'],
    needs: ['glb'],
    settings: [select('pass', ['shaded', 'wire', 'depth', 'ids'], 'shaded'), select('quality', ['low', 'medium', 'high', 'extreme'], 'low')],
    async render(job, ctl = {}) {
      if (job.kind === 'frames') throw fail('no_frames');
      const glb = job.pkg?.files?.['scene.glb'];
      if (!glb) throw Object.assign(new Error('no glb'), { code: 'no_glb' });
      const res = await fetch(api.url('engine/guide.wasm'));
      if (!res.ok) throw new Error('guide.wasm: ' + res.status);
      let out;
      try {
        out = await draw({ wasm: await res.arrayBuffer(), glb, manifest: job.pkg.manifest, width: job.w, height: job.h, opts: job.opts || {} }, ctl);
      } catch (e) {
        if (e.code === 'no_camera' || e.code === 'no_scene' || e.code === 'too_big') throw fail(e.code);
        throw e;
      }
      const canvas = new OffscreenCanvas(job.w, job.h);
      canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(out.rgba.buffer), job.w, job.h), 0, 0);
      return { blob: await canvas.convertToBlob({ type: 'image/png' }), w: job.w, h: job.h, ext: 'png', madeBy: { engine: api.t('name'), version: VERSION, addon: 'render-motionguide' } };
    },
  });
}
