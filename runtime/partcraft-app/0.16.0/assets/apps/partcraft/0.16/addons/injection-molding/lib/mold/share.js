/* SPDX-License-Identifier: Apache-2.0 */
/**
 * share.js - shared views (O3): a result bundle another person opens read-only. The same text is kept in the drawing (setup.saved) and written as a
 * share file (.moldshare.json). Typed arrays are packed as base64 (float32 for results: display accuracy, flagged in the bundle), a checksum catches a
 * damaged or edited file, and comments on results ride along. The reader refuses anything that is not a bundle of this format.
 *   packValue(v, mode) / unpackValue(v)   deep codec for typed arrays
 *   buildBundle({ part, setup, shell, result, comments, now }) -> object      readBundle(text) -> object (throws Error with plain words)
 *   addComment(bundle, { author, text, field }) -> new bundle     bundleText(bundle) -> string
 */
export const FORMAT = 'cadcraft-moldshare', VERSION = 1, MAX_BYTES = 80e6;
const KINDS = { f64: Float64Array, f32: Float32Array, u32: Uint32Array, u16: Uint16Array, u8: Uint8Array, i32: Int32Array };
const kindOf = (a) => (a instanceof Float64Array ? 'f64' : a instanceof Float32Array ? 'f32' : a instanceof Uint32Array ? 'u32' : a instanceof Uint16Array ? 'u16' : a instanceof Uint8Array ? 'u8' : a instanceof Int32Array ? 'i32' : null);
function b64(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); }
function unb64(t) { const s = atob(t), o = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return o; }
export function packValue(v, mode = 'f32') {
  if (v === null || typeof v !== 'object') return typeof v === 'number' && !Number.isFinite(v) ? null : v;
  if (ArrayBuffer.isView(v)) {
    let k = kindOf(v); if (!k) return Array.from(v);
    let a = v; if (mode === 'f32' && k === 'f64') { a = Float32Array.from(v); k = 'f32'; }
    return { $t: k, n: a.length, b: b64(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)) };
  }
  if (Array.isArray(v)) return v.map((x) => packValue(x, mode));
  const o = {}; for (const [k, x] of Object.entries(v)) o[k] = packValue(x, mode); return o;
}
export function unpackValue(v) {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(unpackValue);
  if (typeof v.$t === 'string') {
    const C = KINDS[v.$t]; if (!C) throw new Error('unknown array kind');
    const bytes = unb64(String(v.b)), n = Number(v.n);
    if (bytes.length !== n * C.BYTES_PER_ELEMENT) throw new Error('array length does not match');
    return new C(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
  }
  const o = {}; for (const [k, x] of Object.entries(v)) { if (k === '__proto__') continue; o[k] = unpackValue(x); } return o;
}
/** FNV-1a 32-bit of the text, hex: a damage check, not a signature. */
export function checksum(text) { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); }
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').trim().slice(0, n);
const sealed = (b) => { const body = JSON.stringify({ ...b, checksum: undefined }); return { ...b, checksum: checksum(body) }; };
export function buildBundle({ part = {}, setup, shell, result, comments = [], now = new Date().toISOString(), precision = 'f32' }) {
  const b = { format: FORMAT, version: VERSION, readOnly: true, created: now, precision,
    part: { name: clean(part.name, 120), bounds: part.bounds || null }, setup: JSON.parse(JSON.stringify({ ...setup, saved: null })), shell: packValue(shell, precision), result: packValue(result, precision),
    comments: comments.slice(0, 200).map((c) => ({ author: clean(c.author, 60), text: clean(c.text, 2000), field: clean(c.field, 60), at: clean(c.at, 40) })),
    notes: ['Results are predictions; your molder reviews before cutting steel.'] };
  return sealed(b);
}
export const bundleText = (b) => JSON.stringify(b);
export function readBundle(text) {
  if (typeof text !== 'string' || text.length > MAX_BYTES) throw new Error('not a shared view');
  let b; try { b = JSON.parse(text); } catch { throw new Error('not a shared view'); }
  if (!b || b.format !== FORMAT) throw new Error('not a shared view');
  if (b.version !== VERSION) throw new Error('a newer shared view');
  const want = b.checksum; if (checksum(JSON.stringify({ ...b, checksum: undefined })) !== want) throw new Error('the file was changed or damaged');
  return { ...b, shell: unpackValue(b.shell), result: unpackValue(b.result), readOnly: true };
}
export function addComment(b, { author, text, field = '', now = new Date().toISOString() }) {
  const t = clean(text, 2000); if (!t) throw new Error('empty comment');
  const raw = { ...b, shell: packValue(b.shell, 'f64'), result: packValue(b.result, 'f64') };
  return sealed({ ...raw, comments: (b.comments || []).concat([{ author: clean(author, 60), text: t, field: clean(field, 60), at: now }]).slice(-200) });
}
