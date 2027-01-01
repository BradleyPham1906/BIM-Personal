/* SPDX-License-Identifier: Apache-2.0 */
/**
 * have-ready.js — MW.1557: what to print of an assembly and what to have at hand (screws, nuts, washers, bought parts, rows of your own).
 * DOM-free, so Node and the page run the same code. The counts come from the parts list (bom.js) with its marks ignored, so parts inside
 * sub-assemblies are counted one by one; copies a configurations row leaves out are not counted.
 *
 *   heldOff(asm) → Set of instance ids that are bought or a screw, nut or washer (left off the bed)
 *   haveReady(asm, builds) → { print: [{ name, qty }], ready: [{ name, qty, unit, kind: 'screw'|'nut'|'washer'|'bought'|'own' }] }
 *       one line for each name and size: fasteners, then bought parts, then rows of your own
 *   listText(lists) → plain text, one line each: "3 x name" ("0.5 ml x name" for a row of your own with a unit)
 */
import { bomRows, extraRows, FASTENER_KINDS } from '../../bom.js';
import { outSet } from '../../asm-out.js';

export function heldOff(asm) {
  const out = outSet(asm), held = new Set();
  for (const i of asm?.instances || []) {
    const p = asm.parts?.[i.part];
    if (!out.has(i.id) && (p?.bought || p?.fastener?.kind)) held.add(i.id);
  }
  return held;
}

/** Parts that are the same thing get one line: the same name, part number, description and built size. */
const same = (r, kind) => JSON.stringify([kind, r.name.trim().toLowerCase(), r.number, r.description, Number.isFinite(r.volume) ? r.volume.toPrecision(5) : '']);

export function haveReady(asm, builds) {
  const print = new Map(), ready = new Map();
  const add = (map, key, row) => { const have = map.get(key); if (have) have.qty += row.qty; else map.set(key, row); };
  for (const r of bomRows(asm, builds, { raw: true })) {
    const kind = r.fastener || (r.bought ? 'bought' : '');
    if (kind) add(ready, same(r, kind), { name: r.name, qty: r.qty, unit: '', kind });
    else add(print, same(r, ''), { name: r.name, qty: r.qty });
  }
  for (const r of extraRows(asm)) {
    const name = r.name || r.description || r.number;
    if (name && r.qty > 0) ready.set(r.pid, { name, qty: r.qty, unit: r.unit || '', kind: 'own' });
  }
  const rank = (k) => (FASTENER_KINDS.includes(k) ? 0 : k === 'bought' ? 1 : 2);
  return { print: [...print.values()], ready: [...ready.values()].sort((a, b) => rank(a.kind) - rank(b.kind)) };
}

export const listText = ({ print, ready }) => [...print, ...ready].map((r) => `${r.qty}${r.unit ? ' ' + r.unit : ''} x ${r.name}`).join('\n');   // i18n-ignore: counts and names the person typed
