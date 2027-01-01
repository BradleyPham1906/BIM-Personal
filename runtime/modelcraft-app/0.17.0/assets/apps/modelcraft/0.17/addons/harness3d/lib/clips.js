/* SPDX-License-Identifier: Apache-2.0 */
/**
 * clips.js — clip sizes of your own (0.16 MW.1400). DOM-free, mm.
 *
 * A definition: { id, name, size (inner diameter), width (along the bundle), wall, base (the plate the bundle rests on) }.
 * Two places hold definitions: your list (the panel keeps it in the add-on's storage) and the harness's own `clips` (the definitions its placed
 * clips use, so it reads the same where the list does not have them). The fixed sizes (route.js CLIP_SIZES) have no id.
 * The file: { format, version, clips }.
 */
export const FILE_FORMAT = 'cadcraft-harness-clips';
export const FILE_VERSION = 1;
export const FILE_EXT = '.clips.json';
export const MAX_CLIPS = 200;
export const MAX_NAME = 40;
export const RANGES = { size: [1, 200], width: [1, 200], wall: [0.2, 50], base: [0.2, 100] };
const ID_RE = /^[A-Za-z0-9_-]{1,40}$/;
const low = (s) => s.toLowerCase();

export const newId = () => 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/**
 * Check one definition. `others`: the definitions whose names are taken (the list less this one).
 * → { clip } (cleaned) or { error: 'name' | 'taken' | 'size' | 'width' | 'wall' | 'base' | 'id', vars }
 */
export function checkClip(raw, others = []) {
  const o = raw && typeof raw === 'object' ? raw : {};
  const name = typeof o.name === 'string' ? o.name.trim().replace(/\s+/g, ' ') : '';
  if (!name || name.length > MAX_NAME || /[\u0000-\u001f<>]/.test(name)) return { error: 'name', vars: { max: MAX_NAME } };
  if (others.some((c) => low(c.name) === low(name))) return { error: 'taken', vars: { name } };
  if (typeof o.id !== 'string' || !ID_RE.test(o.id)) return { error: 'id', vars: { name } };
  const clip = { id: o.id, name };
  for (const [k, [min, max]] of Object.entries(RANGES)) {
    const v = o[k];
    if (!(typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max)) return { error: k, vars: { min, max } };
    clip[k] = v;
  }
  return { clip };
}

/** The good definitions of an untrusted array, one for each id. */
export function cleanClips(v) {
  const out = [], seen = new Set();
  for (const raw of Array.isArray(v) ? v.slice(0, MAX_CLIPS) : []) {
    const r = checkClip(raw);
    if (r.clip && !seen.has(r.clip.id)) { seen.add(r.clip.id); out.push(r.clip); }
  }
  return out;
}

/** Your list as kept or read: names are unique too. */
export function cleanList(v) {
  const out = [];
  for (const c of cleanClips(v)) if (!out.some((x) => low(x.name) === low(c.name))) out.push(c);
  return out;
}

export const sameShape = (a, b) => low(a.name) === low(b.name) && Object.keys(RANGES).every((k) => a[k] === b[k]);

/** The harness's definitions that its placed clips (rows with a `clip` id) still use. */
export function usedClips(via, clips) {
  const ids = new Set((Array.isArray(via) ? via : []).map((v) => v && v.clip).filter(Boolean));
  return cleanClips(clips).filter((c) => ids.has(c.id));
}

/** Definitions a harness carries that the list has not (neither the id nor the same clip under another id). */
export const notInList = (clips, list) => cleanClips(clips).filter((c) => !list.some((x) => x.id === c.id || sameShape(x, c)));

/** "Name", or "Name 2", "Name 3" … when the list has that name. */
export function freeName(name, list) {
  let out = name;
  for (let n = 2; list.some((x) => low(x.name) === low(out)); n++) out = name.slice(0, MAX_NAME - String(n).length - 1) + ' ' + n;
  return out;
}

export const listText = (list) => JSON.stringify({ format: FILE_FORMAT, version: FILE_VERSION, unit: 'mm', clips: cleanList(list) }, null, 1);

/** → { clips } or { error: 'json' | 'format' | 'version' | 'clip', vars } */
export function readListText(text) {
  let j;
  try { j = JSON.parse(String(text)); } catch { return { error: 'json' }; }
  if (!j || j.format !== FILE_FORMAT || !Array.isArray(j.clips)) return { error: 'format' };
  if (!(Number(j.version) >= 1) || Number(j.version) > FILE_VERSION) return { error: 'version' };
  if (j.clips.length > MAX_CLIPS) return { error: 'many', vars: { max: MAX_CLIPS } };
  const clips = [];
  for (const raw of j.clips) {
    const r = checkClip(raw, clips);
    if (r.error || clips.some((c) => c.id === r.clip.id)) return { error: 'clip', vars: { name: typeof raw?.name === 'string' ? raw.name.slice(0, MAX_NAME) : '?' } };
    clips.push(r.clip);
  }
  return { clips };
}

/**
 * A file's clips into the list: one with the same id, or else the same name, is replaced (it keeps its id in the list); the rest are added.
 * → { list, added, replaced } or { error: 'many' }
 */
export function mergeList(list, incoming) {
  const next = list.map((c) => ({ ...c }));
  let added = 0, replaced = 0;
  for (const c of incoming) {
    let i = next.findIndex((x) => x.id === c.id);
    if (i < 0) i = next.findIndex((x) => low(x.name) === low(c.name));
    if (i < 0) { next.push({ ...c }); added++; continue; }
    const name = freeName(c.name, next.filter((_, j) => j !== i));
    next[i] = { ...c, id: next[i].id, name };
    replaced++;
  }
  return next.length > MAX_CLIPS ? { error: 'many', vars: { max: MAX_CLIPS } } : { list: next, added, replaced };
}
