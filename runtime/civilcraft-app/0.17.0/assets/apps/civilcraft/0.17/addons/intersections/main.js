/* SPDX-License-Identifier: Apache-2.0 */
/**
 * main.js — the Intersections add-on for World BIM Platform (add-on API 1.6, api.civil). Off until the person switches it on (Settings, Add-ons).
 * It keeps the intersections it made in step with their roads: a moved road, a changed profile or a curb return dragged on the plan builds the
 * intersection again inside the same undo step. With the add-on off the drawn lines stay ordinary, usable lines.
 */
import { mountPanel, ensureStyle, removeStyle } from './panel.js';
import { cleanPack } from './packs.js';
import { rebuild, absorb } from './control.js';
import { loadPacks, drawingPacks } from './pack-store.js';

const SHIPPED = ['generic', 'us-wa', 'us-fl', 'us-ca', 'uk-dmrb'];

export async function activate(api) {
  ensureStyle();
  const packs = (await Promise.all(SHIPPED.map(async (id) => cleanPack(await (await fetch(api.url('packs/' + id + '.json'))).json()).pack))).filter(Boolean);
  const ctx = { api, civil: api.civil, t: api.t, packs, builtin: new Set(packs.map((p) => p.id)), stale: new Map(), panel: null, wait: 0 };
  loadPacks(ctx); drawingPacks(ctx);
  api.ui.panelTab({ id: 'intersections', title: api.t('name'), render: (body) => { ctx.panel = mountPanel(ctx, body); } });
  let busy = false;
  const off = api.civil.onChange((kind) => {
    if (busy) return;
    if (kind === 'change') {
      busy = true;
      try {
        for (const x of api.civil.corridors()) {
          const ed = api.civil.edits(x.id), curves = Object.entries(ed).some(([r, e]) => /^return:/.test(r) && 'r' in e);
          if (!x.changed && !curves) { ctx.stale.delete(x.id); continue; }
          const r = rebuild(ctx, x, curves ? absorb(ctx, x, ed) : { def: x.def, over: absorb(ctx, x, ed).over }, { join: true });
          if (r.ok) ctx.stale.delete(x.id); else if (ctx.stale.get(x.id) !== r.errors[0]) { ctx.stale.set(x.id, r.errors[0]); api.civil.say(api.t('stale', { name: x.name, why: r.errors[0] })); }
        }
      } finally { busy = false; }
    }
    if (kind === 'display') return;
    drawingPacks(ctx);   // a drawing opened now may carry packs of its own
    clearTimeout(ctx.wait); ctx.wait = setTimeout(() => ctx.panel?.heard(), 60);
  });
  window.ccIntersections = ctx;   // the tests reach the add-on here
  api.onDeactivate(() => { off(); clearTimeout(ctx.wait); ctx.panel?.close(); removeStyle(); if (window.ccIntersections === ctx) delete window.ccIntersections; });
}
