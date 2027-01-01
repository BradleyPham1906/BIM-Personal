/* SPDX-License-Identifier: Apache-2.0 */
/**
 * share.js - the shared view of a plan: the settings, the result and comments as one JSON text (kept in the drawing, or written as
 * a .forgeshare.json file). A checksum catches a damaged or edited file; the reader refuses anything that is not this format. DOM-free.
 *   buildBundle({ part, setup, result, job, comments, now }) · bundleText(bundle) · readBundle(text) · checksum(text) · addComment(bundle, c)
 */
import { STANDING } from './program.js';

export const FORMAT = 'cadcraft-forgeshare', VERSION = 1, MAX_BYTES = 40e6;
export function checksum(text) { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); }
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').trim().slice(0, n);
const round = (k, v) => (typeof v === 'number' && !Number.isInteger(v) ? +v.toPrecision(9) : v);
const sealed = (b) => { const { checksum: _, ...body } = b; return { ...body, checksum: checksum(JSON.stringify(body)) }; };

export function buildBundle({ part = {}, setup, result, job = null, comments = [], now = null }) {
  const b = JSON.parse(JSON.stringify({
    format: FORMAT, version: VERSION, readOnly: true, created: now, notice: STANDING, part: { name: clean(part.name, 120) },
    setup: { ...setup, saved: null }, result, job: job ? { material: job.material, heat: job.heat, forging: job.forging, rolling: job.rolling, finish: job.finish } : null,
    comments: comments.slice(0, 200).map((c) => ({ author: clean(c.author, 60), text: clean(c.text, 2000), at: clean(c.at, 40) })),
  }, round));
  return sealed(b);
}
export const bundleText = (b) => JSON.stringify(b);
export function readBundle(text) {
  if (typeof text !== 'string' || text.length > MAX_BYTES) throw new Error('This is not a shared view.');
  let b; try { b = JSON.parse(text); } catch { throw new Error('This is not a shared view.'); }
  if (!b || b.format !== FORMAT) throw new Error('This is not a shared view.');
  if (b.version !== VERSION) throw new Error('This shared view was made by a newer version.');
  const { checksum: want, ...body } = b;
  if (checksum(JSON.stringify(body)) !== want) throw new Error('The shared view was changed or damaged.');
  if (!b.result || !Array.isArray(b.result.timeline)) throw new Error('The shared view has no plan in it.');
  return { ...b, readOnly: true };
}
export function addComment(b, { author, text, at = null }) {
  const t = clean(text, 2000); if (!t) throw new Error('The comment is empty.');
  return sealed({ ...b, comments: (b.comments || []).concat([{ author: clean(author, 60), text: t, at }]).slice(-200) });
}
