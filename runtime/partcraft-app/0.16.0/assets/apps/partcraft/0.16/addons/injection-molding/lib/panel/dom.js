/* SPDX-License-Identifier: Apache-2.0 */
/** dom.js - the small DOM kit of the panel (Bootstrap 5.3 classes from the app's own CSS, a few rules of our own). makeUi(doc) -> { el, btn, num, sel, row, txt, chk, fold, table }. */
export const CSS = '[data-imold].imold{padding:.5rem .75rem;font-size:.85em;box-sizing:border-box}.imold h4{margin:.9rem 0 .3rem;font-size:1em}.imold .im-grid{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:.25rem .6rem;align-items:center;margin:.3rem 0}'
  + '.imold .im-grid .k{opacity:.75}.imold input,.imold select{max-width:100%;box-sizing:border-box}.imold .im-row{display:flex;flex-wrap:wrap;gap:.3rem;margin:.3rem 0;align-items:center}.imold .im-item{border:1px solid var(--pc-line,#8884);border-radius:3px;padding:.3rem .45rem;margin:.3rem 0}'
  + '.imold .im-tabs{display:flex;flex-wrap:wrap;gap:.2rem;margin:.2rem 0 .5rem}.imold .im-steps{display:flex;gap:.2rem;margin:.3rem 0}.imold .im-step{flex:1;text-align:center;padding:.15rem;border-bottom:3px solid #8884;font-size:.9em}.imold .im-step.is-on{border-color:#2a8bd0;font-weight:600}.imold .im-step.is-done{border-color:#4a9a4a}'
  + '.imold .im-legend{display:flex;height:.8rem;margin:.4rem 0;border-radius:2px;overflow:hidden}.imold .im-sw{flex:1 1 0;min-width:.4rem}.imold table{width:100%;border-collapse:collapse;font-size:.9em;margin:.3rem 0}.imold td,.imold th{text-align:right;padding:.1rem .3rem;border-bottom:1px solid var(--pc-line,#8884)}.imold td:first-child,.imold th:first-child{text-align:left}'
  + '.imold ul.im-warn{margin:.3rem 0;padding-left:1.1rem}.imold li.is-error{color:var(--pc-danger,#c0392b)}.imold li.is-warn{border-left:3px solid #d9a21b;padding-left:.4rem;list-style:none;margin-left:-1rem}.imold .im-note{opacity:.8;margin:.5rem 0}'
  + '.imold .im-help{border:1px solid #2a8bd0;border-radius:3px;padding:.4rem .6rem;margin:.5rem 0;background:#2a8bd011}.imold .im-bar{height:.6rem;border-radius:3px;overflow:hidden;background:linear-gradient(135deg,#2a8bd038 25%,transparent 25% 50%,#2a8bd038 50% 75%,transparent 75%) 0 0/1rem 1rem,#8883;animation:im-pole .7s linear infinite}.imold .im-bar>i{display:block;height:100%;background:linear-gradient(135deg,#ffffff66 25%,transparent 25% 50%,#ffffff66 50% 75%,transparent 75%) 0 0/1rem 1rem,#2a8bd0;animation:im-pole .7s linear infinite}@keyframes im-pole{to{background-position:1rem 0,0 0}}'
  + '.imold .im-version{font-size:.8em;opacity:.65;text-align:right}.imold .im-cell{padding:.15rem .3rem;text-align:center}.imold .im-ok{background:#4a9a4a33}.imold .im-short{background:#d9a21b44}.imold .im-pressure{background:#d32f2f33}.imold .im-failed{background:#8883}.imold details{margin:.4rem 0}.imold summary{cursor:pointer}.imold svg{max-width:100%;height:auto}';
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
  const btn = (label, act, fn, extra = {}) => el('button', { type: 'button', class: (extra.primary ? 'btn-plot' : 'btn-line') + ' btn-xs-cc pc-btn' + (extra.danger ? ' btn-danger' : ''), textContent: label, data: { imAct: act }, disabled: !!extra.disabled, title: extra.title, onclick: fn });
  const num = (value, on, attrs = {}) => { const i = el('input', { type: 'number', value: value === null || value === undefined ? '' : String(value), step: 'any', ...attrs, class: 'field-cc ' + (attrs.class || '') }); i.addEventListener('change', () => on(i.value === '' ? null : Number(i.value))); return i; };
  const txt = (value, on, attrs = {}) => { const i = el('input', { type: 'text', value: value ?? '', ...attrs, class: 'field-cc ' + (attrs.class || '') }); i.addEventListener('change', () => on(i.value)); return i; };
  const sel = (opts, value, on, attrs = {}) => { const x = el('select', { ...attrs, class: 'field-cc ' + (attrs.class || '') }); for (const [v, label] of opts) x.append(el('option', { value: v, textContent: label, selected: v === value })); x.addEventListener('change', () => on(x.value)); return x; };
  const chk = (value, label, on, attrs = {}) => { const i = el('input', { type: 'checkbox', checked: !!value, ...attrs }); i.addEventListener('change', () => on(i.checked)); return el('label', { class: 'im-row' }, i, label); };
  const row = (k, ...v) => [el('span', { class: 'k', textContent: k }), el('span', {}, ...v)];
  const grid = (...rows) => el('div', { class: 'im-grid' }, ...rows.flat());
  const fold = (title, open, ...kids) => el('details', { open: !!open }, el('summary', { textContent: title }), ...kids);
  const table = (head, rows, attrs = {}) => el('table', attrs, head ? el('tr', {}, ...head.map((h) => el('th', { textContent: h }))) : null, ...rows.map((r) => el('tr', {}, ...r.map((c) => (c && c.nodeType ? c : el('td', { textContent: String(c ?? '') }))))));
  return { el, btn, num, txt, sel, chk, row, grid, fold, table };
}
