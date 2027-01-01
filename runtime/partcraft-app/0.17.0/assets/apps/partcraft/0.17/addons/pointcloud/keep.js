/* SPDX-License-Identifier: Apache-2.0 */
/**
 * keep.js — a scan file kept inside the app's own document by the person's choice (compressed, as text). Canonical in lib/pointcloud-hosts/,
 * copied into the add-on folders of the hosts that offer it (ModelCraft, World BIM Platform) by tools/pointcloud-adapters/sync.mjs. DOM-free, no imports.
 */
/** What a document has room for: the scan compressed and written as text (an add-on's data in a .modelcraft file ends at 8 MB; a host with less passes its own max). */
export const KEEP_MAX = 8 * 1000 * 1000;
const UNPACK_MAX = 200 * 1024 * 1024;   // a model file is untrusted: stop unpacking here

/** Bytes of `blob` through a gzip stream; null when the result passes `max`. */
async function through(blob, stream, max) {
  const reader = blob.stream().pipeThrough(stream).getReader(), parts = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.length;
    if (n > max) { reader.cancel().catch(() => {}); return null; }
    parts.push(value);
  }
  return new Blob(parts);
}
/** A file as the text kept in the model, or null when it does not fit. */
export async function packScan(file, max = KEEP_MAX) {
  const z = await through(file, new CompressionStream('gzip'), Math.floor(max / 4) * 3);
  if (!z) return null;
  const b = new Uint8Array(await z.arrayBuffer());
  let bin = '';
  for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(bin);
}
/** The kept text back as the file, or null when it is not readable. */
export async function unpackScan(data, name) {
  try {
    if (typeof data !== 'string' || data.length > KEEP_MAX) return null;
    const out = await through(new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))]), new DecompressionStream('gzip'), UNPACK_MAX);
    return out ? new File([out], name) : null;
  } catch { return null; }
}
