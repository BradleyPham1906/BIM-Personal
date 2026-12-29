/* SPDX-License-Identifier: Apache-2.0 */
/**
 * chart-view.js — a notebook cell's table or chart() as a picture (MW.1503): our own SVG made with DOM calls, no library and no markup
 * strings. Every word that comes from a script goes into a text node or an attribute value. The numbers are lib/chart.js.
 *
 *   chartControls({ t, data, spec, as, onChange(view) }) → the Table | Chart row under a result
 *   chartNode({ t, data, spec }) → the chart, its legend, its notes, the values as a list for screen readers, and Save picture
 */
import { CHART_KINDS, MAX_SERIES, resolve, series, slices, ticks, label } from './lib/chart.js';

const NS = 'http://www.w3.org/2000/svg';
// series colors are the app theme's own
const COLORS = ['--bs-primary,#0d6efd', '--bs-success,#198754', '--bs-warning,#b7791f', '--bs-danger,#c0392b', '--bs-info,#0aa2c0', '--bs-purple,#6f42c1', '--bs-orange,#e8590c', '--bs-teal,#12998a', '--bs-pink,#c2255c', '--bs-indigo,#4c3fd1', '--bs-secondary,#6c757d', '--bs-gray-800,#343a40'].map((v) => 'var(' + v + ')');
const INK = 'var(--bs-body-color,#212529)';
const FAINT = 'var(--bs-border-color,#c9ced6)';
const BACK = 'var(--bs-body-bg,#fff)';
const W = 420, H = 260, LIST_MAX = 500;

const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v); }
  for (const c of kids.flat()) if (c !== null && c !== undefined) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
};
const sv = (tag, attrs = {}, ...kids) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) e.setAttribute(k, v);
  for (const c of kids.flat()) if (c !== null && c !== undefined) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
};
const short = (s, n = 14) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const text = (x, y, s, anchor = 'start', extra = {}) => sv('text', { x, y, 'text-anchor': anchor, style: 'fill:' + INK + ';font:11px system-ui,sans-serif', ...extra }, s);
const line = (x1, y1, x2, y2, color = FAINT) => sv('line', { x1, y1, x2, y2, style: 'stroke:' + color + ';stroke-width:1' });

function axesChart(svg, t, data, spec) {
  const s = series(data, spec);
  const n = s.labels.length;
  const bar = spec.kind === 'bar';
  const numeric = !bar && s.xs;
  let lo = bar ? 0 : Infinity, hi = bar ? 0 : -Infinity;
  for (const one of s.series) for (const v of one.values) if (v !== null) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const yt = ticks(lo, hi, 5), y0 = yt[0], y1 = yt[yt.length - 1];
  const left = 12 + Math.max(...yt.map((v) => label(v).length)) * 6, right = W - 10, top = spec.title ? 26 : 10, bottom = H - 34;
  const Y = (v) => bottom - ((v - y0) / (y1 - y0 || 1)) * (bottom - top);
  let x0 = 0, x1 = 1;
  if (numeric) { x0 = Infinity; x1 = -Infinity; for (const v of s.xs) { if (v < x0) x0 = v; if (v > x1) x1 = v; } if (x0 === x1) { x0 -= 1; x1 += 1; } }
  const slot = (right - left) / Math.max(1, n);
  const X = (i) => (numeric ? left + 6 + ((s.xs[i] - x0) / (x1 - x0)) * (right - left - 12) : left + slot * (i + 0.5));
  for (const v of yt) svg.append(line(left, Y(v), right, Y(v)), text(left - 4, Y(v) + 4, label(v), 'end'));
  svg.append(line(left, top, left, bottom, INK), line(left, Math.max(top, Math.min(bottom, Y(0))), right, Math.max(top, Math.min(bottom, Y(0))), INK));
  if (numeric) {
    for (const v of ticks(x0, x1, 5)) if (v >= x0 && v <= x1) { const x = left + 6 + ((v - x0) / (x1 - x0)) * (right - left - 12); svg.append(line(x, bottom, x, bottom + 3, INK), text(x, bottom + 14, label(v), 'middle')); }
  } else {
    const every = Math.max(1, Math.ceil(n / 6));
    for (let i = 0; i < n; i += every) svg.append(text(X(i), bottom + 14, short(s.labels[i], 10), 'middle'));
  }
  if (spec.x) svg.append(text((left + right) / 2, H - 4, short(spec.x, 40), 'middle'));
  s.series.forEach((one, k) => {
    const color = COLORS[k % COLORS.length];
    const g = sv('g', { class: 'pynb-series' });
    svg.append(g);
    if (bar) {
      const w = Math.max(0.5, (slot * 0.8) / s.series.length);
      one.values.forEach((v, i) => {
        if (v === null) return;
        const zero = Y(0), y = Y(v);
        g.append(sv('rect', { class: 'pynb-bar-mark', x: left + slot * i + slot * 0.1 + w * k, y: Math.min(y, zero), width: w, height: Math.abs(zero - y), style: 'fill:' + color }, sv('title', {}, s.labels[i] + ': ' + label(v))));
      });
      return;
    }
    if (spec.kind === 'line') {
      let d = '', pen = false;
      one.values.forEach((v, i) => { if (v === null) { pen = false; return; } d += (pen ? 'L' : 'M') + X(i).toFixed(2) + ' ' + Y(v).toFixed(2); pen = true; });
      if (d) g.append(sv('path', { d, style: 'fill:none;stroke:' + color + ';stroke-width:2' }));
    }
    // dots on a line only while they can be told apart
    if (spec.kind === 'scatter' || n <= 100) one.values.forEach((v, i) => { if (v !== null) g.append(sv('circle', { class: 'pynb-point', cx: X(i), cy: Y(v), r: spec.kind === 'scatter' ? 3 : 2.5, style: 'fill:' + color }, sv('title', {}, s.labels[i] + ': ' + label(v)))); });
  });
  const values = s.labels.slice(0, LIST_MAX).map((x, i) => x + ': ' + s.series.map((one) => one.name + ' ' + (one.values[i] === null ? '-' : label(one.values[i]))).join(', '));
  return { skipped: s.skipped, legend: s.series.map((one, k) => ({ color: COLORS[k % COLORS.length], name: one.name })), values, more: Math.max(0, n - LIST_MAX) };
}

function pieChart(svg, t, data, spec) {
  const s = slices(data, spec);
  const name = (x) => (x.other ? t('nb.chart.other') : x.label);
  const r = (H - (spec.title ? 36 : 16)) / 2, cx = W / 2, cy = (spec.title ? 26 : 8) + r;
  let a = -Math.PI / 2;
  s.slices.forEach((x, k) => {
    const sweep = (x.value / s.total) * Math.PI * 2;
    const style = 'fill:' + COLORS[k % COLORS.length] + ';stroke:' + BACK + ';stroke-width:1';
    const tip = sv('title', {}, name(x) + ': ' + label(x.value));
    if (s.slices.length === 1) svg.append(sv('circle', { class: 'pynb-slice', cx, cy, r, style }, tip));
    else {
      const p = (q) => (cx + r * Math.cos(q)).toFixed(2) + ' ' + (cy + r * Math.sin(q)).toFixed(2);
      svg.append(sv('path', { class: 'pynb-slice', d: 'M' + cx + ' ' + cy + 'L' + p(a) + 'A' + r + ' ' + r + ' 0 ' + (sweep > Math.PI ? 1 : 0) + ' 1 ' + p(a + sweep) + 'Z', style }, tip));
    }
    a += sweep;
  });
  const rows = s.slices.map((x) => name(x) + ': ' + label(x.value) + ' (' + Math.round((x.value / s.total) * 1000) / 10 + '%)');
  return { skipped: s.skipped, legend: s.slices.map((x, k) => ({ color: COLORS[k % COLORS.length], name: rows[k] })), values: rows, more: 0 };
}

/** The picture as a file: the theme's colors are written out, since a file has no theme. */
function saveSvg(svg, legend) {
  const copy = svg.cloneNode(true);
  const from = [svg, ...svg.querySelectorAll('*')], to = [copy, ...copy.querySelectorAll('*')];
  from.forEach((n, i) => {
    if (n.tagName === 'title' || n === svg) return;
    const c = window.getComputedStyle(n);
    let style = 'fill:' + c.fill + ';stroke:' + c.stroke + ';stroke-width:' + c.strokeWidth;
    if (n.tagName === 'text') style += ';font:' + c.fontSize + ' sans-serif;stroke:none';
    to[i].setAttribute('style', style);
  });
  // the legend goes into the file too, under the picture
  const own = window.getComputedStyle(svg.parentNode);
  const ink = own.color, lines = legend.length > 1 || svg.querySelector('.pynb-slice') ? legend : [];
  const height = H + lines.length * 16;
  const probe = el('span', {});
  svg.parentNode.append(probe);
  lines.forEach((item, i) => {
    probe.style.color = item.color;
    copy.append(sv('rect', { x: 10, y: H + i * 16 + 3, width: 10, height: 10, style: 'fill:' + window.getComputedStyle(probe).color }), sv('text', { x: 26, y: H + i * 16 + 12, style: 'fill:' + ink + ';font:11px sans-serif' }, item.name));
  });
  probe.style.color = BACK;
  copy.insertBefore(sv('rect', { x: 0, y: 0, width: W, height, style: 'fill:' + window.getComputedStyle(probe).color }), copy.firstChild);
  probe.remove();
  copy.setAttribute('viewBox', '0 0 ' + W + ' ' + height); copy.setAttribute('width', W); copy.setAttribute('height', height); copy.removeAttribute('class');
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }));
  const a = el('a', { href: url, download: 'chart.svg' });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function chartNode({ t, data, spec: asked }) {
  const spec = resolve(data, asked);
  const kindName = t('nb.chart.kind.' + spec.kind);
  const title = spec.title || t('nb.chart.of', { kind: kindName, y: spec.y.join(', ') });
  const svg = sv('svg', { class: 'pynb-svg', viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': title, 'data-kind': spec.kind });
  if (spec.title) svg.append(text(W / 2, 15, short(spec.title, 60), 'middle', { style: 'fill:' + INK + ';font:bold 12px system-ui,sans-serif' }));
  const box = el('div', { class: 'pynb-chart' }, svg);
  const made = (spec.kind === 'pie' ? pieChart : axesChart)(svg, t, data, spec);
  if (!made.values.length || !svg.querySelector('.pynb-point, .pynb-bar-mark, .pynb-slice, path')) box.append(el('div', { class: 'pynb-note' }, t('nb.chart.empty')));
  if (made.legend.length > 1 || spec.kind === 'pie') box.append(el('div', { class: 'pynb-legend' }, made.legend.map((x) => el('span', {}, el('i', { style: 'background:' + x.color, 'aria-hidden': 'true' }), x.name))));
  if (made.skipped) box.append(el('div', { class: 'pynb-note pynb-skipped' }, t('nb.chart.skipped', { n: made.skipped })));
  if (data.thinned) box.append(el('div', { class: 'pynb-note pynb-thinned' }, t('nb.chart.thinned', { shown: data.rows.length, total: data.total })));
  box.append(el('ul', { class: 'pynb-sr', 'aria-label': t('nb.chart.values') }, made.values.map((v) => el('li', {}, v)), made.more ? el('li', {}, t('nb.chart.more', { n: made.more })) : null));
  box.append(el('button', { type: 'button', class: 'btn-line btn-xs-cc pynb-picture', onclick: () => saveSvg(svg, made.legend) }, el('i', { class: 'bi bi-download', 'aria-hidden': 'true' }), t('nb.chart.save')));
  return box;
}

export function chartControls({ t, data, spec: asked, as, onChange }) {
  const spec = resolve(data, asked);
  const view = () => ({ as, kind: spec.kind, x: spec.x, y: spec.y });
  const tab = (name) => el('button', { type: 'button', class: 'btn-line btn-xs-cc pynb-as' + (as === name ? ' active' : ''), 'data-as': name, 'aria-pressed': String(as === name), onclick: () => onChange({ ...view(), as: name }) }, t('nb.chart.as.' + name));
  const row = el('div', { class: 'pynb-show' }, el('span', { class: 'pynb-note' }, t('nb.chart.show')), tab('table'), tab('chart'));
  if (as !== 'chart') return row;
  const kind = el('select', { class: 'field-cc pynb-ckind', 'aria-label': t('nb.chart.kind'), onchange: () => onChange({ ...view(), kind: kind.value }) }, CHART_KINDS.map((k) => el('option', { value: k }, t('nb.chart.kind.' + k))));
  kind.value = spec.kind;
  const x = el('select', { class: 'field-cc pynb-cx', 'aria-label': t('nb.chart.x'), title: t('nb.chart.x'), onchange: () => onChange({ ...view(), x: x.value, y: spec.y.filter((n) => n !== x.value) }) },
    el('option', { value: '' }, t('nb.chart.rownumber')), data.head.map((h) => el('option', { value: h }, h)));
  x.value = spec.x;
  const ys = el('span', { class: 'pynb-cy', role: 'group', 'aria-label': t('nb.chart.y') }, el('span', { class: 'pynb-note' }, t('nb.chart.y')), data.head.filter((h) => h !== spec.x || spec.y.includes(h)).map((h) => {
    const on = spec.y.includes(h);
    const c = el('input', { type: 'checkbox', value: h, disabled: !on && spec.y.length >= MAX_SERIES, onchange: () => {
      const next = data.head.filter((n) => (n === h ? c.checked : spec.y.includes(n)));
      onChange({ ...view(), y: next });
    } });
    c.checked = on;
    return el('label', {}, c, h);
  }));
  row.append(kind, el('label', { class: 'pynb-note' }, t('nb.chart.x'), ' ', x), ys);
  return row;
}
