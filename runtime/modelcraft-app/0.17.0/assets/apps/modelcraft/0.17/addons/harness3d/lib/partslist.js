/* SPDX-License-Identifier: Apache-2.0 */
/**
 * partslist.js — the harness as rows of a parts list (0.14 MW.520). DOM-free, mm.
 *
 * partsRows(harness, t) → [{ kind: 'connector' | 'wire' | 'clip' | 'splice' | 'device', key, name, description, qty, unit: 'pcs', length? (mm, total) }]
 *   harness = { connectors, wires, routes, via, inline, lengths: { wire id: routed length with the slack and allowances, mm } }
 *   t(key, vars) words the names ('pl.connector', 'pl.wire_mm2' …). The panel's own list and a host's parts list are both made here.
 *   A wire's length is the whole millimeters the panel's wire table shows, so a row's total is the sum of those figures.
 */
import { cleanKind, isFlat } from './kinds.js';
import { inlineCounts } from './inline.js';
import { OD_BY_MM2 } from './harness.js';

const known = (v) => v !== '' && v !== null && v !== undefined && Number.isFinite(Number(v));
const FACES = ['+x', '-x', '+y', '-y', '+z', '-z'];
const pair = (a, b) => [a, b].sort().join('|');

export function partsRows(harness, t = (k) => k) {
  const h = harness && typeof harness === 'object' ? harness : {};
  const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
  const out = [];
  const conns = list(h.connectors).filter((c) => c.id && [c.x, c.y, c.z].every(known));
  if (conns.length) out.push({ kind: 'connector', key: 'connector', name: t('pl.connector'), description: conns.map((c) => c.id).join(', '), qty: conns.length, unit: 'pcs' });

  const routes = new Map(list(h.routes).filter((r) => typeof r.bundle === 'string').map((r) => [pair(...r.bundle.split('|')), cleanKind(r)]));
  const lengths = h.lengths && typeof h.lengths === 'object' ? h.lengths : {};
  const types = new Map();
  for (const w of list(h.wires)) {
    if (!w.id || !w.from || !w.to) continue;
    const k = routes.get(pair(w.from, w.to));
    const od = Number(w.od) > 0 ? Number(w.od) : OD_BY_MM2[w.mm2] || 0, mm2 = Number(w.mm2) > 0 ? Number(w.mm2) : 0;
    let key, name;
    if (k && isFlat(k.kind)) { key = [k.kind, k.width, k.thickness].join('|'); name = t('pl.' + k.kind, { width: k.width, thickness: k.thickness }); }
    else if (k && k.kind === 'hose') { key = 'hose|' + k.od; name = t('pl.hose', { od: k.od }); }
    else if (mm2) { key = 'wire|' + mm2 + '|' + od; name = t('pl.wire_mm2', { mm2, od }); }
    else { key = 'wire||' + od; name = od ? t('pl.wire_od', { od }) : t('pl.wire'); }
    const row = types.get(key) || types.set(key, { key, name, ids: [], missing: [], length: 0 }).get(key);
    const mm = lengths[w.id];
    if (known(mm)) { row.ids.push(w.id); row.length += Math.round(Number(mm)); } else row.missing.push(w.id);
  }
  for (const r of types.values()) {
    const words = [r.ids.join(', '), r.missing.length ? t('pl.unrouted', { wires: r.missing.join(', ') }) : ''].filter(Boolean).join('; ');
    out.push({ kind: 'wire', key: 'wire:' + r.key, name: r.name, description: words, qty: r.ids.length + r.missing.length, unit: 'pcs', ...(r.ids.length ? { length: r.length } : {}) });
  }

  // fixed sizes are counted by size; a clip of your own by its id, named from the harness's own copy of the definition
  const clips = new Map(), own = new Map(), defs = new Map(list(h.clips).map((c) => [c.id, c]));
  for (const v of list(h.via)) {
    const size = Number(v.size);
    if (!(size > 0) || !String(v.bundle).includes('|') || ![v.x, v.y, v.z].every(known)) continue;
    if (!FACES.includes(v.face) && !([v.nx, v.ny, v.nz].every(known) && Math.hypot(v.nx, v.ny, v.nz) > 1e-9)) continue;
    const def = v.clip ? defs.get(v.clip) : null;
    if (def) (own.get(def.id) || own.set(def.id, { id: def.id, name: String(def.name), size: Number(def.size), n: 0 }).get(def.id)).n++;
    else clips.set(size, (clips.get(size) || 0) + 1);
  }
  for (const [size, n] of [...clips].sort((a, b) => a[0] - b[0])) out.push({ kind: 'clip', key: 'clip:' + size, name: t('parts.clipname', { size }), description: '', qty: n, unit: 'pcs', size });
  for (const c of [...own.values()].sort((a, b) => a.size - b.size || a.name.localeCompare(b.name))) out.push({ kind: 'clip', key: 'clip:own:' + c.id, name: t('pl.clip_own', { name: c.name, size: c.size }), description: '', qty: c.n, unit: 'pcs', size: c.size, own: c.id });
  for (const r of inlineCounts(list(h.inline).filter((i) => Array.isArray(i.wires)), list(h.wires))) out.push({ kind: r.kind, key: r.kind + ':' + r.name, name: r.name, description: '', qty: r.count, unit: 'pcs' });
  return out;
}
