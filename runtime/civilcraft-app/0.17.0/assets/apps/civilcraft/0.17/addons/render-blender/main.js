/* SPDX-License-Identifier: GPL-3.0-or-later */
/**
 * main.js — Blender (Cycles) as a render engine. The Render dialog's hand-off package (USD + manifest) goes to a connector on the
 * person's own computer (connector/cc_blender_bridge.py, run by their Blender); the finished picture comes back into the dialog.
 * No GPL program is in World BIM Platform or in this add-on: Blender is the person's own install.
 */
const ID = 'render-blender.cycles';
const SAMPLES = { low: 32, medium: 128, high: 512, extreme: 2048 };
const KEY = 'cc-render-blender';
const CONNECTOR = ['cc_blender_bridge.py', 'cc_blender_render.py'];
const RUN = 'blender --background --factory-startup --python cc_blender_bridge.py';

const load = () => { try { return { address: 'http://127.0.0.1:8766', token: '', ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { address: 'http://127.0.0.1:8766', token: '' }; } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private window: asked again next time */ } };
const failure = (message, code) => Object.assign(new Error(message), code ? { code } : {});

/** The connector is on this computer and nowhere else. */
const local = (address) => { try { const u = new URL(address); return u.protocol === 'http:' && (u.hostname === '127.0.0.1' || u.hostname === 'localhost') ? u.origin : ''; } catch { return ''; } };

async function call(conn, path, opts = {}) {
  const base = local(conn.address);
  if (!base || !conn.token) throw failure('no connector');
  return fetch(base + path, { ...opts, headers: { 'x-cc-token': conn.token, ...(opts.headers || {}) } });
}
const hello = async (conn) => { try { return (await call(conn, '/hello', { signal: AbortSignal.timeout(4000) })).ok; } catch { return false; } };

/** The package and the job as one body: [header length][header JSON][the files]. */
function body(job, files) {
  const names = Object.keys(files), parts = names.map((n) => (typeof files[n] === 'string' ? new TextEncoder().encode(files[n]) : files[n]));
  const head = new TextEncoder().encode(JSON.stringify({ job, files: names.map((name, i) => ({ name, size: parts[i].length })) }));
  const len = new Uint8Array(4);
  new DataView(len.buffer).setUint32(0, head.length, true);
  return new Blob([len, head, ...parts]);
}

export async function activate(api) {
  const t = (k, v) => api.t(k, v);
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

  /** The one-time setup: → the working connection, or null when the person closes it. */
  function setup() {
    return new Promise((resolve) => {
      const conn = load();
      const address = el('input', { type: 'url', className: 'field-cc', value: conn.address });
      const token = el('input', { type: 'text', className: 'field-cc', value: conn.token, spellcheck: false, autocomplete: 'off' });
      const note = el('p', { role: 'alert' });
      const files = el('button', { type: 'button', className: 'btn-line btn-xs-cc', textContent: t('setup.save') });
      files.addEventListener('click', async () => {
        for (const name of CONNECTOR) {
          const r = await fetch(new URL('./connector/' + name, import.meta.url));
          const url = URL.createObjectURL(await r.blob());
          el('a', { href: url, download: name }).click();
          setTimeout(() => URL.revokeObjectURL(url), 5000);
        }
      });
      const go = el('button', { type: 'submit', className: 'btn-plot btn-xs-cc', textContent: t('setup.connect') });
      const no = el('button', { type: 'button', className: 'btn-line btn-xs-cc', textContent: t('setup.cancel') });
      const form = el('form', {},
        el('div', { className: 'dlg-head-cc' }, el('strong', { textContent: t('setup.title') })),
        el('div', { className: 'dlg-body-cc' },
          el('ol', {},
            el('li', { textContent: t('setup.step1') }),
            el('li', {}, t('setup.step2') + ' ', files),
            el('li', {}, t('setup.step3'), el('pre', { textContent: RUN })),
            el('li', { textContent: t('setup.step4') })),
          el('label', {}, t('setup.token'), token),
          el('label', {}, t('setup.address'), address), note),
        el('div', { className: 'dlg-foot-cc' }, no, go));
      const dlg = el('dialog', {}, form);
      dlg.style.width = 'min(34rem, 92vw)';
      const done = (v) => { dlg.close(); dlg.remove(); resolve(v); };
      no.addEventListener('click', () => done(null));
      dlg.addEventListener('cancel', (e) => { e.preventDefault(); done(null); });
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const next = { address: address.value.trim(), token: token.value.trim() };
        if (await hello(next)) { save(next); done(next); } else note.textContent = t('setup.fail');
      });
      (document.querySelector('dialog[open]') || document.body).append(dlg);
      dlg.showModal();
    });
  }

  async function render(job, { signal, onProgress } = {}) {
    if (!job.pkg) throw failure('no package');
    let conn = load();
    if (!(await hello(conn))) conn = await setup();
    if (!conn) throw failure('cancelled', 'cancelled');
    const q = job.opts && SAMPLES[job.opts.quality] ? job.opts.quality : 'low';
    const spec = { width: Math.round(job.w), height: Math.round(job.h), samples: SAMPLES[q], device: job.opts?.device === 'cpu' ? 'cpu' : 'gpu', denoise: true };
    const files = { ...job.pkg.files, 'cadcraft-render.json': job.pkg.files['cadcraft-render.json'] || JSON.stringify(job.pkg.manifest) };
    const r = await call(conn, '/render', { method: 'POST', body: body(spec, files), signal });
    if (!r.ok) throw failure(r.status === 409 ? t('err.busy') : t('err.failed', { code: String(r.status) }));
    const { job: id } = await r.json();
    const drop = () => call(conn, '/job/' + id, { method: 'DELETE' }).catch(() => {});
    try {
      for (;;) {
        await new Promise((ok) => setTimeout(ok, 700));
        if (signal?.aborted) throw failure('cancelled', 'cancelled');
        const s = await call(conn, '/job/' + id, { signal }).then((x) => (x.ok ? x.json() : null)).catch(() => null);
        if (signal?.aborted) throw failure('cancelled', 'cancelled');
        if (!s) throw failure(t('err.lost'));
        onProgress?.(s.progress);
        if (s.state === 'failed') throw failure(t('err.failed', { code: s.error }));
        if (s.state === 'done') break;
      }
      const pic = await call(conn, '/job/' + id + '/result', { signal });
      if (!pic.ok) throw failure(t('err.lost'));
      return { blob: await pic.blob(), w: spec.width, h: spec.height, ext: 'png', madeBy: { engine: t('name'), version: '', addon: 'render-blender' } };
    } finally { drop(); }
  }

  const opts = (list) => list.map((value) => ({ value, label: t(list[0] === 'low' ? 'quality.' + value : 'device.' + value) }));
  await api.renderEngines.register({
    id: ID, name: t('name'), where: ['web', 'studio'], render,
    settings: [
      { key: 'quality', type: 'select', label: t('quality'), default: 'low', options: opts(['low', 'medium', 'high', 'extreme']) },
      { key: 'device', type: 'select', label: t('device'), default: 'gpu', options: opts(['gpu', 'cpu']) },
    ],
  });
  api.onDeactivate(() => api.renderEngines.remove(ID));
}
