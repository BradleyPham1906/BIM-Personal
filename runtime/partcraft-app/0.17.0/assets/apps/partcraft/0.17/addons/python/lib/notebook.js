/* SPDX-License-Identifier: Apache-2.0 */
/**
 * notebook.js — the Python notebook's model (MW.583): text, code and Ask cells (MW.1399) in one list, what each code cell gave, the out-of-date
 * marks, our own file form (.ccnb.json) and a small, safe subset of Markdown for the text cells. DOM-free and app-free; no English
 * (a refusal is an error with a `code` the panel words). The session that runs the cells is notebook-session.js.
 *
 *   createNotebook(data?) → nb.cells · add(kind, at?, source?) · remove(id) · restore() · move(id, ±1) · setKind(id, kind)
 *                           setSource(id, text) · setFolded(id, on) · outdated(cell) · begin(id) · finish(id, result) · codeIds(fromId?)
 *                           clearOutputs() · data() → the saved form
 *   cell = { id, kind: 'text' | 'code' | 'ask', source, folded?, n?, ranAt?, edited?, stale?, output?, view? (table or chart), graph? (shown as graph), withSummary? (ask) }
 *   An Ask cell's output = { result?: { type: 'answer', text }, none?, late?, cutQuestion?, error?, cut? }. A file is version 2 only when it has one,
 *   and version 3 only when a cell is or gives a chart (MW.1503).
 *   output = { text?, result?: { type: 'text', text } | { type: 'table', head: [..] | null, rows: [[..]], total }, error?: { message, line }, cut? }
 *   toFile(nb) → text · fromFile(text) → data (throws { code: 'bad' | 'newer' | 'big' })
 */

import { CHART_KINDS, cleanData, cleanSpec } from './chart.js';

export const FORMAT = 'cadcraft-notebook';
export const VERSION = 3;   // 3: a cell shown as a chart (MW.1503); 2: an Ask cell (MW.1399)
export const KINDS = ['text', 'code', 'ask'];
export const LIMITS = { cells: 200, source: 100000, text: 20000, rows: 200, cols: 30, value: 200, message: 2000, file: 24 * 1024 * 1024 };

const fail = (code) => Object.assign(new Error('notebook: ' + code), { code });   // i18n-ignore: an error code, worded by the panel
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/** Cut a string at `max` characters, never between the two halves of a surrogate pair. */
export function clip(s, max) {
  s = String(s);
  if (s.length <= max) return { s, cut: false };
  let n = max;
  const c = s.charCodeAt(n - 1);
  if (c >= 0xd800 && c <= 0xdbff) n--;
  return { s: s.slice(0, n), cut: true };
}

/** What a run gave → the output kept under the cell, every part capped; `cut` says something was left out. null = nothing to keep. */
export function capOutput(raw) {
  if (!isObj(raw)) return null;
  const out = {};
  let cut = !!raw.cut;
  const take = (s, max) => { const r = clip(s, max); if (r.cut) cut = true; return r.s; };
  if (typeof raw.text === 'string' && raw.text) out.text = take(raw.text, LIMITS.text);
  const v = raw.result;
  if (isObj(v) && v.type === 'text' && typeof v.text === 'string') out.result = { type: 'text', text: take(v.text, LIMITS.text) };
  else if (isObj(v) && v.type === 'answer' && typeof v.text === 'string') {
    out.result = { type: 'answer', text: take(v.text, LIMITS.text) };
    // MW.1503: which model answered, and whether it is on this computer
    if (typeof v.model === 'string' && v.model) out.result.model = clip(v.model, 80).s;
    if (v.local === true) out.result.local = true;
  }
  else if (isObj(v) && v.type === 'table' && Array.isArray(v.rows)) {
    const row = (r) => { const a = Array.isArray(r) ? r : [r]; if (a.length > LIMITS.cols) cut = true; return a.slice(0, LIMITS.cols).map((x) => take(x === null || x === undefined ? '' : x, LIMITS.value)); };
    const rows = v.rows.slice(0, LIMITS.rows).map(row);
    const total = Number.isSafeInteger(v.total) && v.total > rows.length ? v.total : v.rows.length;
    if (total > rows.length) cut = true;
    // the whole table also keeps to the text cap, so one result cannot fill the store
    let used = 0, keep = 0;
    for (const r of rows) { used += r.reduce((s, x) => s + x.length + 1, 0); if (used > LIMITS.text) { cut = true; break; } keep++; }
    out.result = { type: 'table', head: Array.isArray(v.head) ? row(v.head) : null, rows: rows.slice(0, keep), total };
    const data = cleanData(v.data);   // a longer table keeps its values for the chart (MW.1503)
    if (data) out.result.data = data;
  } else if (isObj(v) && v.type === 'chart') {
    const data = cleanData(v.data);
    if (data) out.result = { type: 'chart', ...cleanSpec(v), data };
  }
  if (isObj(raw.error) && typeof raw.error.message === 'string') out.error = { message: take(raw.error.message, LIMITS.message), line: Number.isSafeInteger(raw.error.line) && raw.error.line > 0 ? raw.error.line : null };
  for (const k of ['none', 'late', 'cutQuestion']) if (raw[k] === true) out[k] = true;   // an Ask cell: no assistant, no answer in time, the question was shortened
  if (cut) out.cut = true;
  return Object.keys(out).length ? out : null;
}

/** The person's choice of how a cell's table or chart is shown: { as: 'table' | 'chart', kind, x, y, base? }. base = what the code asked for then. */
export function cleanView(v) {
  if (!isObj(v) || (v.as !== 'table' && v.as !== 'chart')) return null;
  const out = { as: v.as, ...cleanSpec(v) };
  if (!CHART_KINDS.includes(v.kind)) delete out.kind;
  delete out.title;
  if (typeof v.base === 'string' && v.base.length <= 4000) out.base = v.base;
  return out;
}

/** What the code asked for in a result, as one string: '' for a table, the spec for chart(). */
export const askedFor = (result) => (result && result.type === 'chart' ? JSON.stringify(cleanSpec(result)) : '');

/** Is this cell shown as a chart? */
export function showsChart(c) {
  const r = c && c.output && c.output.result;
  if (c && c.view) return c.view.as === 'chart';
  return !!r && r.type === 'chart';
}

/** A saved or opened form → clean cells; anything odd is dropped, never run and never trusted. */
function cleanCells(list) {
  if (!Array.isArray(list)) throw fail('bad');
  if (list.length > LIMITS.cells) throw fail('big');
  const ids = new Set();
  return list.map((c) => {
    if (!isObj(c) || !KINDS.includes(c.kind) || typeof c.source !== 'string') throw fail('bad');
    if (c.source.length > LIMITS.source) throw fail('big');
    let id = typeof c.id === 'string' && /^c[0-9a-z]{1,12}$/.test(c.id) ? c.id : '';
    if (!id || ids.has(id)) { let k = 1; while (ids.has('c' + k)) k++; id = 'c' + k; }
    ids.add(id);
    const cell = { id, kind: c.kind, source: c.source };
    if (c.folded === true) cell.folded = true;
    if (c.kind === 'code') {
      if (Number.isSafeInteger(c.n) && c.n > 0) cell.n = c.n;
      if (cell.n && Number.isFinite(c.ranAt)) cell.ranAt = c.ranAt;
      if (cell.n && c.edited === true) cell.edited = true;
      if (cell.n && c.stale === true) cell.stale = true;
      const o = capOutput(c.output);
      if (o) cell.output = o;
      if (c.graph === true) cell.graph = true;
      const view = cleanView(c.view);
      if (view) cell.view = view;
    } else if (c.kind === 'ask') {
      if (c.withSummary === true) cell.withSummary = true;
      if (c.edited === true) cell.edited = true;
      const o = capOutput(c.output);
      if (o) cell.output = o;
    }
    return cell;
  });
}

export function createNotebook(data = null, { now = () => Date.now() } = {}) {
  let cells = data ? cleanCells(data.cells) : [];
  let runs = data && Number.isSafeInteger(data.runs) && data.runs > 0 ? data.runs : 0;
  for (const c of cells) if (c.n > runs) runs = c.n;
  let removed = null;
  const index = (id) => cells.findIndex((c) => c.id === id);
  const get = (id) => cells[index(id)] || null;
  const newId = () => { let k = cells.length + 1; while (get('c' + k) || (removed && removed.cell.id === 'c' + k)) k++; return 'c' + k; };
  /** Every code cell from position i on that has run no longer matches what stands above it. */
  const staleFrom = (i) => { for (const c of cells.slice(Math.max(0, i))) if (c.kind === 'code' && c.n) c.stale = true; };
  const forget = (c) => { delete c.n; delete c.ranAt; delete c.edited; delete c.stale; delete c.output; delete c.withSummary; delete c.view; delete c.graph; };

  const nb = {
    get cells() { return cells; },
    get runs() { return runs; },
    get,
    index,
    add(kind, at = cells.length, source = '') {
      if (cells.length >= LIMITS.cells) throw fail('big');
      const cell = { id: newId(), kind: KINDS.includes(kind) ? kind : 'code', source: clip(source, LIMITS.source).s };
      at = Math.max(0, Math.min(cells.length, at));
      cells.splice(at, 0, cell);
      if (cell.kind === 'code' && cell.source.trim()) staleFrom(at + 1);
      return cell;
    },
    setSource(id, text) {
      const i = index(id), c = cells[i];
      text = clip(text, LIMITS.source).s;
      if (!c || c.source === text) return false;
      c.source = text;
      if (c.kind === 'code') { if (c.n) c.edited = true; staleFrom(i + 1); }
      if (c.kind === 'ask' && c.output) c.edited = true;
      return true;
    },
    setKind(id, kind) {
      const i = index(id), c = cells[i];
      if (!c || c.kind === kind || !KINDS.includes(kind)) return false;
      const code = c.kind === 'code' || kind === 'code';   // only a change to or from code can change what later cells see
      c.kind = kind;
      forget(c);
      if (code && c.source.trim()) staleFrom(i + 1);
      return true;
    },
    setSummary(id, on) {
      const c = get(id);
      if (!c || c.kind !== 'ask' || !!c.withSummary === !!on) return false;
      if (on) c.withSummary = true; else delete c.withSummary;
      if (c.output) c.edited = true;
      return true;
    },
    setGraph(id, on) {
      const c = get(id);
      if (!c || c.kind !== 'code' || !!c.graph === !!on) return false;
      if (on) c.graph = true; else delete c.graph;
      return true;
    },
    setView(id, view) {
      const c = get(id);
      if (!c || c.kind !== 'code') return false;
      const v = cleanView(view && { ...view, base: askedFor(c.output && c.output.result) });
      if (v) c.view = v; else delete c.view;
      return true;
    },
    setFolded(id, on) { const c = get(id); if (c) { if (on) c.folded = true; else delete c.folded; } },
    move(id, by) {
      const i = index(id), j = i + (by < 0 ? -1 : 1);
      if (i < 0 || j < 0 || j >= cells.length) return false;
      const codeOrder = cells[i].kind === 'code' && cells[j].kind === 'code';   // a code cell passing a text cell changes no run order
      [cells[i], cells[j]] = [cells[j], cells[i]];
      if (codeOrder) staleFrom(Math.min(i, j));
      return true;
    },
    remove(id) {
      const i = index(id);
      if (i < 0) return null;
      const [cell] = cells.splice(i, 1);
      removed = { cell, at: i };
      if (cell.kind === 'code' && cell.source.trim()) staleFrom(i);
      return cell;
    },
    get canRestore() { return !!removed; },
    restore() {
      if (!removed || cells.length >= LIMITS.cells) return null;
      const { cell, at } = removed;
      removed = null;
      const i = Math.min(at, cells.length);
      cells.splice(i, 0, cell);
      if (cell.kind === 'code' && cell.source.trim()) staleFrom(i + 1);
      return cell;
    },
    /** Out of date: it ran, and then its own text or a code cell above it changed. */
    outdated(c) { return !!c && (c.kind === 'code' ? !!c.n && !!(c.edited || c.stale) : c.kind === 'ask' && !!c.output && !!c.edited); },
    /** The code cells with something to run, from `fromId` (or the top) down. */
    codeIds(fromId = null) {
      const from = fromId ? Math.max(0, index(fromId)) : 0;
      return cells.slice(from).filter((c) => c.kind === 'code' && c.source.trim()).map((c) => c.id);
    },
    /** Run all and Run from here: code and Ask cells with something in them, in their order. */
    runIds(fromId = null) {
      const from = fromId ? Math.max(0, index(fromId)) : 0;
      return cells.slice(from).filter((c) => c.kind !== 'text' && c.source.trim()).map((c) => c.id);
    },
    /** A run starts: the cell gets the next run number and its old output goes. */
    begin(id) {
      const c = get(id);
      if (c && c.kind === 'ask') { delete c.output; delete c.edited; return { source: c.source, withSummary: !!c.withSummary }; }
      if (!c || c.kind !== 'code') return null;
      c.n = ++runs; c.ranAt = now(); delete c.output; delete c.edited; delete c.stale;
      return { source: c.source, n: c.n };
    },
    /** A run ends. A cell above that has changed and not run again means this result may rest on old values. */
    finish(id, result) {
      const c = get(id);
      if (!c || (c.kind !== 'code' && c.kind !== 'ask')) return;
      const o = capOutput(result);
      if (o) c.output = o; else delete c.output;
      // the person's choice stays over a run, unless the code now asks for another chart than it did when the choice was made
      if (c.view && o && o.result && c.view.base !== undefined && c.view.base !== askedFor(o.result)) delete c.view;
      if (c.kind === 'code' && cells.slice(0, index(id)).some((x) => x.kind === 'code' && x.n && (x.edited || x.stale))) c.stale = true;
    },
    clearOutputs() { for (const c of cells) if (c.kind === 'code') forget(c); else if (c.kind === 'ask') { delete c.output; delete c.edited; } runs = 0; },
    // the lowest version that holds what is here, so an older build opens it: 1, with an Ask cell 2, with a chart 3
    data() { return { format: FORMAT, version: cells.some(showsChart) || cells.some((c) => c.output?.result?.type === 'chart') ? VERSION : cells.some((c) => c.kind === 'ask') ? 2 : 1, runs, cells }; },
  };
  return nb;
}

export const toFile = (nb) => JSON.stringify(nb.data(), null, 1) + '\n';

export function fromFile(text) {
  if (typeof text !== 'string') throw fail('bad');
  if (text.length > LIMITS.file) throw fail('big');
  let d;
  try { d = JSON.parse(text); } catch { throw fail('bad'); }
  if (!isObj(d) || d.format !== FORMAT || !Number.isSafeInteger(d.version) || d.version < 1) throw fail('bad');
  if (d.version > VERSION) throw fail('newer');
  return { runs: d.runs, cells: cleanCells(d.cells) };
}

// ---------------------------------------------------------------- Markdown, a safe subset
// The text is never read as HTML: the result is a tree of plain strings, which the panel puts into text nodes. A link is kept only for
// http, https and mailto addresses.
const INLINE = /`([^`\n]+)`|\*\*(?=\S)([\s\S]*?\S)\*\*|(?<![A-Za-z0-9_])__(?=\S)([\s\S]*?\S)__(?![A-Za-z0-9_])|\*(?=[^\s*])([^*]*?[^\s*])\*|(?<![A-Za-z0-9_])_(?=[^\s_])([^_]*?[^\s_])_(?![A-Za-z0-9_])|\[([^\]\n]*)\]\(([^()\s]*(?:\([^()\s]*\)[^()\s]*)*)\)/;
export const safeLink = (href) => /^(https?:\/\/|mailto:)[^\s]+$/i.test(href);

export function inline(text, depth = 0) {
  const out = [];
  const plain = (s) => { if (!s) return; const last = out[out.length - 1]; if (last && last.t === 'text') last.v += s; else out.push({ t: 'text', v: s }); };
  let rest = String(text);
  while (rest) {
    const m = depth < 4 ? INLINE.exec(rest) : null;
    if (!m) { plain(rest); break; }
    plain(rest.slice(0, m.index));
    if (m[1] !== undefined) out.push({ t: 'code', v: m[1] });
    else if (m[2] !== undefined || m[3] !== undefined) out.push({ t: 'b', inl: inline(m[2] ?? m[3], depth + 1) });
    else if (m[4] !== undefined || m[5] !== undefined) out.push({ t: 'i', inl: inline(m[4] ?? m[5], depth + 1) });
    else if (safeLink(m[7])) out.push({ t: 'a', href: m[7], inl: inline(m[6] || m[7], depth + 1) });
    else plain(m[0]);
    rest = rest.slice(m.index + m[0].length);
  }
  return out;
}

export function markdown(source) {
  const lines = String(source).replace(/\r\n?/g, '\n').split('\n');
  const blocks = [];
  let i = 0;
  const isStart = (l) => /^\s*```/.test(l) || /^#{1,6}\s+/.test(l) || /^\s*([-*+]|\d{1,9}[.)])\s+/.test(l);
  while (i < lines.length) {
    const l = lines[i];
    let m;
    if (!l.trim()) { i++; continue; }
    if (/^\s*```/.test(l)) {
      const code = [];
      for (i++; i < lines.length && !/^\s*```/.test(lines[i]); i++) code.push(lines[i]);
      i++;
      blocks.push({ t: 'pre', v: code.join('\n') });
    } else if ((m = /^(#{1,6})\s+(.*)$/.exec(l))) {
      blocks.push({ t: 'h', level: m[1].length, inl: inline(m[2].trim()) }); i++;
    } else if ((m = /^\s*([-*+]|\d{1,9}[.)])\s+(.*)$/.exec(l))) {
      const ordered = /\d/.test(m[1]), items = [];
      const re = ordered ? /^\s*\d{1,9}[.)]\s+(.*)$/ : /^\s*[-*+]\s+(.*)$/;
      let x;
      while (i < lines.length && (x = re.exec(lines[i]))) { items.push(inline(x[1])); i++; }
      blocks.push({ t: ordered ? 'ol' : 'ul', ...(ordered ? { start: parseInt(m[1], 10) } : {}), items });
    } else {
      const para = [l];
      for (i++; i < lines.length && lines[i].trim() && !isStart(lines[i]); i++) para.push(lines[i]);
      blocks.push({ t: 'p', inl: inline(para.join('\n')) });
    }
  }
  return blocks;
}
