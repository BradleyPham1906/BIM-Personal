/* SPDX-License-Identifier: Apache-2.0 */
/** results.js - the results summary page (G4: inputs and each phase's outputs on one screen), warnings and defects, the honesty notes. view(c) -> nodes. */
import { keyRows, phaseRows, inputRows, problemRows } from '../mold/summary.js';

export function notes(c) {
  const { t, ui } = c;
  return [ui.el('p', { class: 'im-note', data: { imNote: '1' }, textContent: t('note.verify') + ' ' + t('note.molder') })];
}
export function view(c) {
  const { app, S, t, ui, s } = c, { el, table, fold } = ui, kids = [];
  if (!S.result) { kids.push(el('p', { textContent: t('results.none') })); kids.push(...notes(c)); return kids; }
  if (S.stale) kids.push(el('p', { class: 'im-note', textContent: t('results.stale') }));
  if (S.shared) kids.push(el('p', { class: 'im-note', textContent: t('share.banner', { n: (S.shared.comments || []).length }) }));
  const row2 = (r) => [r.k, String(r.v) + (r.unit ? ' ' + r.unit : '')];
  kids.push(el('h4', { textContent: t('results.key') }), table(null, keyRows(S.result, t).map(row2), { 'data-im-result': '1' }));
  kids.push(fold(t('results.inputs'), false, table(null, inputRows(s, app.materialOf(s.material.id), t).map(row2))));
  for (const p of phaseRows(S.result, t)) kids.push(fold(t('results.phase', { name: t('seq.' + p.phase) === 'seq.' + p.phase ? p.phase : t('seq.' + p.phase) }), false, table(null, p.rows.map(row2))));
  const probs = problemRows(S.result);
  kids.push(el('h4', { textContent: t('results.warnings') }));
  kids.push(probs.length ? el('ul', { class: 'im-warn', data: { imWarnings: '1' } }, ...probs.map((w) => el('li', { class: 'is-' + (w.severity === 'error' ? 'error' : 'warn'), data: { code: w.code }, textContent: app.wording(w) + (w.count > 1 ? ' (x' + w.count + ')' : '') }))) : el('p', { textContent: t('results.no_warnings') }));
  if (S.result.stubs && S.result.stubs.length) kids.push(el('p', { class: 'im-note', textContent: t('results.stubs', { list: S.result.stubs.join(', ') }) }));
  kids.push(...notes(c));
  return kids;
}
/** The cost view (G5): inputs and the per-part breakdown (mold use, material, material usage, mold cost, molding cost, post-molding cost). */
export function costView(c) {
  const { app, S, t, ui, s } = c, { el, num, sel, row, grid, table, chk } = ui, cs = s.cost, kids = [];
  const F = [['materialPrice', 'cost.material_price'], ['machineRate', 'cost.machine_rate'], ['laborRate', 'cost.labor_rate'], ['overhead', 'cost.overhead'], ['moldCost', 'cost.mold_cost'], ['lifeShots', 'cost.life_shots'], ['quantity', 'cost.quantity'], ['scrapRate', 'cost.scrap'],
    ['regrindReuse', 'cost.regrind'], ['setupHours', 'cost.setup_hours'], ['trimSeconds', 'cost.trim'], ['inspectSeconds', 'cost.inspect'], ['packSeconds', 'cost.pack'], ['secondaryPerPart', 'cost.secondary']];
  kids.push(el('p', { class: 'im-note', textContent: t('cost.intro') }));
  kids.push(grid(row(t('cost.currency'), el('input', { class: 'field-cc', value: cs.currency, maxLength: 8, onchange: (e) => app.setCost({ currency: e.target.value || 'USD' }) })), ...F.map(([k, key]) => row(t(key), num(cs[k], (v) => v !== null && app.setCost({ [k]: v }), { min: 0 })))));
  kids.push(chk(cs.hotRunner, t('cost.hot_runner'), (on) => app.setCost({ hotRunner: on })));
  const cost = S.result && S.result.cost;
  if (!cost) { kids.push(el('p', { textContent: t('cost.none') })); return kids; }
  const pp = cost.perPart || {}, f = (v) => (typeof v === 'number' ? +v.toPrecision(4) : v);
  kids.push(el('h4', { textContent: t('cost.per_part') }));
  kids.push(table(null, [['moldUse', 'cost.r.mold_use'], ['material', 'cost.r.material'], ['molding', 'cost.r.molding'], ['mold', 'cost.r.mold'], ['post', 'cost.r.post'], ['total', 'cost.r.total']].filter(([k]) => pp[k] !== undefined).map(([k, key]) => [t(key), f(pp[k]) + ' ' + (cost.currency || cs.currency)]), { 'data-im-cost': '1' }));
  if (cost.usage) kids.push(el('h4', { textContent: t('cost.usage') }), table(null, Object.entries(cost.usage).filter(([, v]) => typeof v === 'number').map(([k, v]) => [t('cost.u.' + k) === 'cost.u.' + k ? k : t('cost.u.' + k), (k === 'goodYield' ? f(v * 100) + ' %' : f(v * 1000) + ' g')])));
  kids.push(el('p', { class: 'im-note', textContent: t('cost.note') }));
  return kids;
}
