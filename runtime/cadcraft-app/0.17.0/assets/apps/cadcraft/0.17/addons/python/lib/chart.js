/* SPDX-License-Identifier: Apache-2.0 */
/**
 * chart.js — the data side of a notebook cell shown as a chart (MW.1503). DOM-free; the drawing is addon/chart-view.js.
 *
 *   chart data  = { head: [names], rows: [[number | string | null]], total, thinned? }   at most MAX_ROWS rows, taken evenly
 *   a spec      = { kind: 'line' | 'bar' | 'scatter' | 'pie', x: column name ('' = the row number), y: [column names], title? }
 *   cleanData(raw)               → chart data or null
 *   cleanSpec(raw)               → the spec with only known parts
 *   resolve(data, spec)          → { kind, x, y: [names], title } with columns that exist; missing ones fall back to the first number columns
 *   series(data, spec)           → { labels: [text], xs: [number] | null, series: [{ name, values: [number | null] }], skipped, hidden }
 *   slices(data, spec)           → { slices: [{ label, value, other? }], skipped, total }
 *   ticks(min, max, count)       → rounded tick values that cover min..max
 */
export const CHART_KINDS = ['line', 'bar', 'scatter', 'pie'];
export const MAX_ROWS = 5000;
export const MAX_COLS = 31;
export const MAX_SERIES = 8;
export const MAX_SLICES = 12;
const CELL_MAX = 200;          // characters of one text value
const DATA_MAX = 400000;       // characters of one chart's data, so one cell cannot fill the store

/** Positions of `n` items thinned evenly to at most `max`, the first and the last kept. */
export function thin(n, max) {
  if (n <= max) return Array.from({ length: n }, (_, i) => i);
  if (max < 2) return [0].slice(0, max);
  return Array.from({ length: max }, (_, i) => Math.round((i * (n - 1)) / (max - 1)));
}

export function cleanData(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.head) || !Array.isArray(raw.rows)) return null;
  const head = raw.head.slice(0, MAX_COLS).map((h) => String(h ?? '').slice(0, CELL_MAX));
  if (!head.length) return null;
  const value = (v) => (typeof v === 'number' ? (Number.isFinite(v) ? v : null) : typeof v === 'string' ? v.slice(0, CELL_MAX) : typeof v === 'boolean' ? String(v) : null);
  const row = (r) => head.map((_, i) => value(Array.isArray(r) ? r[i] : null));
  let rows = raw.rows.length > MAX_ROWS ? thin(raw.rows.length, MAX_ROWS).map((i) => row(raw.rows[i])) : raw.rows.map(row);
  const size = JSON.stringify(rows).length;
  if (size > DATA_MAX) rows = thin(rows.length, Math.max(2, Math.floor((rows.length * DATA_MAX) / size))).map((i) => rows[i]);
  const total = Number.isSafeInteger(raw.total) && raw.total > rows.length ? raw.total : raw.rows.length;
  return { head, rows, total, ...(total > rows.length ? { thinned: true } : {}) };
}

export function cleanSpec(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const out = { kind: CHART_KINDS.includes(r.kind) ? r.kind : 'line' };
  if (typeof r.x === 'string') out.x = r.x.slice(0, CELL_MAX);
  if (Array.isArray(r.y)) out.y = r.y.filter((n) => typeof n === 'string').slice(0, MAX_COLS).map((n) => n.slice(0, CELL_MAX));
  if (typeof r.title === 'string' && r.title) out.title = r.title.slice(0, CELL_MAX);
  return out;
}

/** A value as a number: a number, or a text that is one (the table form keeps numbers as text). */
export function number(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v !== 'string' || !v.trim()) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** The columns that hold mostly numbers. */
export function numberColumns(data) {
  return data.head.filter((_, i) => {
    let n = 0, all = 0;
    for (const r of data.rows) { if (r[i] === null || r[i] === '' || r[i] === 'None') continue; all++; if (number(r[i]) !== null) n++; }
    return n > 0 && n * 2 >= all;
  });
}

export function resolve(data, spec) {
  const s = cleanSpec(spec);
  const nums = numberColumns(data);
  let x = s.x !== undefined && (s.x === '' || data.head.includes(s.x)) ? s.x : null;
  let y = (s.y || []).filter((n) => data.head.includes(n));
  if (x === null) {
    // the first column labels the rows, unless it is the only one with numbers
    const first = data.head[0];
    x = data.head.length > 1 && !(nums.length === 1 && nums[0] === first) && !y.includes(first) ? first : '';
  }
  if (!y.length) {
    y = nums.filter((n) => n !== x);
    if (!y.length) y = [data.head.find((n) => n !== x) ?? data.head[0]];
  }
  return { kind: s.kind, x, y: y.slice(0, MAX_SERIES), ...(s.title ? { title: s.title } : {}) };
}

export function series(data, spec) {
  const s = resolve(data, spec);
  const xi = s.x === '' ? -1 : data.head.indexOf(s.x);
  const labels = data.rows.map((r, i) => (xi < 0 ? String(i + 1) : String(r[xi] ?? '')));
  const xn = data.rows.map((r, i) => (xi < 0 ? i + 1 : number(r[xi])));
  let skipped = 0;
  const list = s.y.map((name) => {
    const k = data.head.indexOf(name);
    return { name, values: data.rows.map((r) => { const v = number(r[k]); if (v === null) skipped++; return v; }) };
  });
  return { labels, xs: xn.length && xn.every((v) => v !== null) ? xn : null, series: list, skipped };
}

/** Pie: the first value column, rows with the same label summed, the largest slices kept and the rest summed into one (`other`). */
export function slices(data, spec) {
  const { labels, series: list } = series(data, spec);
  const sums = new Map();
  let skipped = 0;
  (list[0] ? list[0].values : []).forEach((v, i) => {
    if (v === null || v < 0) { skipped++; return; }
    sums.set(labels[i], (sums.get(labels[i]) || 0) + v);
  });
  let out = [...sums].map(([label, value]) => ({ label, value })).filter((x) => x.value > 0);
  if (out.length > MAX_SLICES) {
    const keep = new Set([...out].sort((a, b) => b.value - a.value).slice(0, MAX_SLICES - 1));
    const rest = out.filter((x) => !keep.has(x)).reduce((a, x) => a + x.value, 0);
    out = [...out.filter((x) => keep.has(x)), { label: '', value: rest, other: true }];
  }
  return { slices: out, skipped, total: out.reduce((a, x) => a + x.value, 0) };
}

export function ticks(min, max, count = 5) {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1];
  if (min > max) [min, max] = [max, min];
  if (min === max) { const d = Math.abs(min) / 2 || 1; min -= d; max += d; }
  const raw = (max - min) / Math.max(1, count);
  if (!Number.isFinite(raw) || raw <= 0) return [min, max];
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((v) => v >= raw * 0.999) || 10 * mag;
  const out = [];
  const first = Math.floor(min / step), last = Math.ceil(max / step);
  for (let k = first; k <= last && out.length < 50; k++) out.push(Number((k * step).toPrecision(12)));
  return out.length > 1 ? out : [min, max];
}

/** A number as a short axis or list label. */
export function label(v) {
  if (v === null || v === undefined) return '';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e15 || a < 1e-6) return v.toExponential(3);
  return String(Number(v.toPrecision(a >= 1e6 ? 12 : 7)));
}
