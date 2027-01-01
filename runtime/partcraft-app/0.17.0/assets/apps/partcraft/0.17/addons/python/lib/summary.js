/* SPDX-License-Identifier: Apache-2.0 */
/**
 * summary.js — what the notebook knows about the open project, and the question an Ask cell puts to the assistant (MW.1399).
 * DOM-free and app-free. The summary only READS: it calls the app's own describe tool and writes the result out as short plain lines.
 *
 *   await projectSummary(slug, call)   call(name, args) → the tool's result; → up to SUMMARY_LINES lines of text ('' = nothing to say)
 *   summaryLines(value)                the same walk over an already unwrapped value
 *   buildQuestion(text, summary, head, limit) → { question, cut }
 */
import { clip } from './notebook.js';

export const SUMMARY_LINES = 40;
const SHORT = 80, NAMES = 8, LINE = 160;
export const DESCRIBE = { bimcraft: 'model_describe', modelcraft: 'model_describe', detailcraft: 'model_describe', cadcraft: 'drawing_describe', partcraft: 'part_describe', civilcraft: 'site_describe' };
export const describeTool = (slug) => (Object.prototype.hasOwnProperty.call(DESCRIBE, slug) ? DESCRIBE[slug] : 'app_info');

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const oneLine = (s) => String(s).replace(/[\u0000-\u001f\u007f\u2028\u2029‪-‮⁦-⁩]+/g, ' ').trim();
function scalar(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? String(Math.abs(v) < 1e15 ? +v.toFixed(6) : v) : null;
  if (typeof v === 'boolean') return String(v);
  if (typeof v !== 'string') return null;
  const s = oneLine(v);
  return s && s.length <= SHORT ? s : null;
}
const nameOf = (x) => (isObj(x) ? scalar(x.name ?? x.label ?? x.title ?? x.type ?? x.kind) : scalar(x));
const FIRST = ['name', 'title', 'document', 'file', 'units', 'unit'];
const keysOf = (o) => Object.keys(o).sort((a, b) => ((FIRST.indexOf(a) + 1) || 99) - ((FIRST.indexOf(b) + 1) || 99));   // name and units lead; the rest keeps its order

export function summaryLines(value) {
  const lines = [];
  const add = (key, v) => { if (lines.length < SUMMARY_LINES) lines.push(clip(key + ': ' + v, LINE).s); };
  const list = (key, a) => {
    const names = a.map(nameOf).filter((x) => x !== null);
    add(key, a.length + (names.length ? ' (' + names.slice(0, NAMES).join(', ') + (names.length > NAMES ? ', …' : '') + ')' : ''));
  };
  const walk = (o, prefix, depth) => {
    for (const k of keysOf(o)) {
      if (lines.length >= SUMMARY_LINES) return;
      const v = o[k], key = prefix + oneLine(k).slice(0, 40), s = scalar(v);
      if (s !== null) add(key, s);
      else if (Array.isArray(v)) list(key, v);
      else if (isObj(v) && depth < 2) walk(v, key + '.', depth + 1);
    }
  };
  if (isObj(value)) walk(value, '', 1);
  return lines;
}

/** A tool result → the value inside it; a failed call throws with the tool's own message. */
export function unwrap(res) {
  const block = res && Array.isArray(res.content) ? res.content.find((b) => b && b.type === 'text') : null;
  if (res && res.isError) throw new Error(block ? oneLine(block.text).slice(0, 300) : 'error');   // i18n-ignore: the tool's own words
  if (res && isObj(res.structuredContent)) return res.structuredContent;
  if (block) { try { return JSON.parse(block.text); } catch { return null; } }
  return res;
}

export async function projectSummary(slug, call) {
  return summaryLines(unwrap(await call(describeTool(slug), {}))).join('\n');
}

/** The cell's words, and under them the summary when there is one; the whole kept to the Ask box's limit. */
export function buildQuestion(text, summary = '', head = '', limit = 2000) {
  const full = String(text).trim() + (summary ? '\n\n' + (head ? head + '\n' : '') + summary : '');
  const r = clip(full, limit);
  return { question: r.s, cut: r.cut };
}
