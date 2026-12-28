/* SPDX-License-Identifier: Apache-2.0 */
/**
 * pack-store.js — imported packs stay: in this browser (api.storage) and, when a drawing uses one, in that drawing (def.pack.data).
 * The packs that ship (ctx.builtin) are neither stored nor removable. ctx.kept = ids stored in this browser.
 */
import { cleanPack } from './packs.js';
const KEY = 'packs';

/** What a definition records of a pack: its name and source, and for a pack of the person's own all of it. */
export const packRef = (ctx, p) => ({ id: p.id, name: p.name, edition: p.edition, source: p.source, ...(ctx.builtin.has(p.id) ? {} : { data: p }) });
const add = (ctx, p) => { ctx.packs = [...ctx.packs.filter((q) => q.id !== p.id), p]; };

export function loadPacks(ctx) {
  ctx.kept = new Set();
  for (const o of ctx.api.storage.get(KEY) || []) { const r = cleanPack(o); if (r.pack && !ctx.builtin.has(r.pack.id)) { add(ctx, r.pack); ctx.kept.add(r.pack.id); } }
}
const write = (ctx) => ctx.api.storage.set(KEY, ctx.packs.filter((p) => ctx.kept.has(p.id)));
/** → false when the browser would not keep it */
export function keepPack(ctx, p) { add(ctx, p); ctx.kept.add(p.id); return write(ctx) !== false; }
export function removePack(ctx, id) {
  if (ctx.builtin.has(id)) return;
  ctx.packs = ctx.packs.filter((p) => p.id !== id); ctx.kept.delete(id); write(ctx);
}
/** The packs the open drawing carries and this browser does not have. */
export function drawingPacks(ctx) {
  for (const x of ctx.civil.corridors()) {
    const d = x.def?.pack?.data, r = d ? cleanPack(d) : null;
    if (r?.pack && !ctx.packs.some((p) => p.id === r.pack.id)) add(ctx, r.pack);
  }
}
