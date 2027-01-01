/* SPDX-License-Identifier: Apache-2.0 */
/**
 * ps-sets.js — print settings saved under a name (MW.788). A set holds how a thing is printed and nothing that drives a machine:
 * no start, end or pause G-code, no bed, no printer and no printer link, so a set that travels in a part file carries no commands.
 * Imports nothing, no DOM. World BIM Platform's part file cleans its copy with the same rules (print-lists.js; a test holds the two together).
 *
 *   SET_KEYS                        the settings a set may hold
 *   cleanMore(any) → [[name, value]] the person's own lines for the slicer (MW.1359), also a key of a set (`more`)
 *   cleanSettings(any) → {…} | null only known keys with good values
 *   cleanSet(any) → { name, settings } | null
 *   cleanSets(any) → [set]          one per name (letter case aside), at most MAX_SETS
 *   putSet(list, set) → { list, replaced } | null (no name, no settings, or the list is full)
 *   removeSet(list, name) → list
 *   setState(list, kept) → 'same' | 'differs' | 'missing' | 'none'
 */
export const MAX_SETS = 100;
const oneOf = (...a) => (v) => (a.includes(v) ? v : undefined);
const range = (lo, hi) => (v) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : undefined);
const bool = (v) => (typeof v === 'boolean' ? v : undefined);
const RULES = {
  quality: oneOf('draft', 'normal', 'fine'), infill: range(0, 100), supports: bool, supportStyle: oneOf('columns', 'tree'),
  skirt: bool, brim: range(0, 20), bridges: bool, seam: oneOf('aligned', 'nearest'),
  // MW.1053: the Advanced group; a set holds only the ones the person typed
  layer: range(0.05, 0.8), top: range(0, 20), bottom: range(0, 20), nozzle_temp: range(150, 300), bed_temp: range(0, 120), fan: range(0, 100), retract: range(0, 8), speed: range(5, 300),
  firstSpeed: range(5, 100), outerSpeed: range(5, 300), infillSpeed: range(5, 300), travel: range(20, 500), retractSpeed: range(5, 120), zhop: range(0, 2), lineWidth: range(0.06, 2.4), infillAngle: range(0, 180),
};
export const SET_KEYS = Object.freeze(Object.keys(RULES));
export const cleanName = (v) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 60) : '');

export function cleanMore(raw) {
  const out = [];
  for (const x of Array.isArray(raw) ? raw.slice(0, 200) : []) {
    if (!Array.isArray(x)) continue;
    const name = String(x[0] ?? '').trim().slice(0, 80), value = String(x[1] ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 500);
    if (/^[A-Za-z_][\w.-]*$/.test(name) && !out.some((o) => o[0] === name)) out.push([name, value]);
    if (out.length === 100) break;
  }
  return out;
}

export function cleanSettings(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = {};
  for (const k of SET_KEYS) {
    const v = Object.prototype.hasOwnProperty.call(raw, k) ? RULES[k](raw[k]) : undefined;
    if (v !== undefined) out[k] = v;
  }
  const more = cleanMore(raw.more);
  if (more.length) out.more = more;
  return Object.keys(out).length ? out : null;
}
export function cleanSet(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = cleanName(raw.name), settings = cleanSettings(raw.settings);
  return name && settings ? { name, settings } : null;
}
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
export function cleanSets(raw) {
  const out = [];
  for (const x of Array.isArray(raw) ? raw.slice(0, 1000) : []) {
    const c = cleanSet(x);
    if (c && !out.some((o) => same(o.name, c.name))) out.push(c);
    if (out.length === MAX_SETS) break;
  }
  return out;
}
export function putSet(list, set) {
  const c = cleanSet(set);
  if (!c) return null;
  const replaced = list.some((x) => same(x.name, c.name));
  if (!replaced && list.length >= MAX_SETS) return null;
  return { list: replaced ? list.map((x) => (same(x.name, c.name) ? c : x)) : [...list, c], replaced };
}
export const removeSet = (list, name) => list.filter((x) => !same(x.name, String(name)));
export function setState(list, kept) {
  if (!kept) return 'none';
  const now = list.find((x) => same(x.name, kept.name));
  if (!now) return 'missing';
  return SET_KEYS.every((k) => now.settings[k] === kept.settings[k]) && JSON.stringify(now.settings.more || []) === JSON.stringify(kept.settings.more || []) ? 'same' : 'differs';
}
