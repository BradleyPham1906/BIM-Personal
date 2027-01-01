/* SPDX-License-Identifier: Apache-2.0 */
/** dom.js - the small DOM kit of the panel: site button and field classes, layout rules only (no colors of our own). */
export const CSS = '[data-rf].rf{padding:.5rem .75rem;font-size:.85em;box-sizing:border-box}.rf h4{margin:.9rem 0 .3rem;font-size:1em}.rf .rf-grid{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:.25rem .6rem;align-items:center;margin:.3rem 0}'
  + '.rf input,.rf select,.rf textarea{max-width:100%;box-sizing:border-box}.rf textarea{width:100%}.rf .rf-row{display:flex;flex-wrap:wrap;gap:.3rem;margin:.3rem 0;align-items:center}.rf .rf-item{margin:.3rem 0;padding:.3rem 0;border-bottom:1px solid}'
  + '.rf .rf-tabs{display:flex;flex-wrap:wrap;gap:.2rem;margin:.2rem 0 .5rem}.rf .rf-scroll{overflow-x:auto;max-height:24rem;overflow-y:auto}.rf table{width:100%;border-collapse:collapse;font-size:.9em;margin:.3rem 0}.rf td,.rf th{text-align:right;padding:.1rem .3rem;border-bottom:1px solid}.rf td:first-child,.rf th:first-child{text-align:left}'
  + '.rf td .field-cc{width:5rem}.rf ul{margin:.3rem 0;padding-left:1.1rem}.rf li.is-error{font-weight:600}.rf .rf-help,.rf .rf-note{margin:.5rem 0}.rf .rf-progress{width:100%;height:.8rem}.rf .rf-legend{display:flex;height:.8rem;margin:.4rem 0}.rf .rf-sw{flex:1 1 0}'
  + '.rf .rf-foot{font-size:.9em;margin:.8rem 0 0}.rf details{margin:.4rem 0}.rf summary{cursor:pointer}.rf svg{max-width:100%;height:auto}.rf pre{max-height:18rem;overflow:auto;font-size:.85em}';
export function makeUi(d) {
  const el = (tag, props = {}, ...kids) => {
    const n = d.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'data') for (const [a, b] of Object.entries(v)) n.dataset[a] = b;
      else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
      else if (k === 'html') n.innerHTML = v;
      else if (k in n && k !== 'list' && k !== 'style') n[k] = v;
      else n.setAttribute(k, v === true ? '' : String(v));
    }
    for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) n.append(c.nodeType ? c : d.createTextNode(String(c)));
    return n;
  };
  const btn = (label, act, fn, extra = {}) => el('button', { type: 'button', class: (extra.primary ? 'btn-plot' : 'btn-line') + ' btn-xs-cc pc-btn' + (extra.danger ? ' btn-danger' : ''), textContent: label, data: { rfAct: act }, disabled: !!extra.disabled, title: extra.title, 'aria-pressed': extra.pressed === undefined ? undefined : String(extra.pressed), onclick: fn });
  const num = (value, on, attrs = {}) => { const i = el('input', { type: 'number', value: value === null || value === undefined ? '' : String(value), step: 'any', ...attrs, class: 'field-cc ' + (attrs.class || '') }); i.addEventListener('change', () => on(i.value === '' ? null : Number(i.value))); return i; };
  const txt = (value, on, attrs = {}) => { const i = el('input', { type: 'text', value: value ?? '', ...attrs, class: 'field-cc ' + (attrs.class || '') }); i.addEventListener('change', () => on(i.value)); return i; };
  const sel = (opts, value, on, attrs = {}) => { const x = el('select', { ...attrs, class: 'field-cc ' + (attrs.class || '') }); for (const [v, label] of opts) x.append(el('option', { value: v, textContent: label, selected: v === value })); x.addEventListener('change', () => on(x.value)); return x; };
  const chk = (value, label, on, attrs = {}) => { const i = el('input', { type: 'checkbox', checked: !!value, ...attrs }); i.addEventListener('change', () => on(i.checked)); return el('label', { class: 'rf-row' }, i, label); };
  const row = (k, ...v) => [el('span', { textContent: k }), el('span', {}, ...v)];
  const grid = (...rows) => el('div', { class: 'rf-grid' }, ...rows.flat());
  const fold = (title, open, ...kids) => el('details', { open: !!open }, el('summary', { textContent: title }), ...kids);
  const table = (head, rows, attrs = {}) => el('div', { class: 'rf-scroll' }, el('table', attrs, head ? el('tr', {}, ...head.map((h) => el('th', { textContent: h }))) : null, ...rows.map((r) => el('tr', {}, ...r.map((c) => (c && c.nodeType === 1 && c.tagName === 'TD' ? c : el('td', {}, c && c.nodeType ? c : String(c ?? ''))))))));
  return { el, btn, num, txt, sel, chk, row, grid, fold, table };
}
