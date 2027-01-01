/* SPDX-License-Identifier: Apache-2.0 */
/** results.js - the one-page summary (billet, heats, passes, hits, peaks against the machines, time, warnings) and the Cost tab. */
import { metrics } from '../forming/study.js';
import { round } from './wizard.js';

export function view(c) {
  const { app, S, t, ui, s } = c, { el, table } = ui, kids = [];
  if (!S.result) { kids.push(el('p', { textContent: t('results.none') })); return kids; }
  const r = S.result, m = metrics(r), st = r.stock, mc = S.job.forging.machine, mill = S.job.rolling.mill;
  const v = (x, unit, d) => (x === null || x === undefined ? '-' : round(x, d) + (unit ? ' ' + unit : ''));
  const rows = [
    [t('res.billet'), round(st.billet.a * 1e3) + ' x ' + round(st.billet.b * 1e3) + ' x ' + round(st.billet.length * 1e3) + ' mm'],
    [t('res.mass'), v(m.mass, 'kg', 3)], [t('res.yield'), v(m.yield, '%', 1)], [t('res.scale'), v(m.scale, '%', 1)], [t('res.heats'), v(m.heats, '', 0)], [t('res.passes'), v(m.passes, '', 0)], [t('res.hits'), v(m.hits, '', 0)],
  ];
  if (m.forcePeak !== null) rows.push([t('res.press_force'), t('res.against', { v: round(m.forcePeak, 0), max: round(mc.force * 1e-3, 0), unit: 'kN' })]);
  if (m.energyTotal !== null) rows.push([t('res.energy'), v(m.energyTotal, 'kJ', 1)]);
  if (m.rollForce !== null) rows.push([t('res.roll_force'), t('res.against', { v: round(m.rollForce, 0), max: round(mill.maxForce * 1e-3, 0), unit: 'kN' })], [t('res.roll_power'), t('res.against', { v: round(m.rollPower, 0), max: round(mill.maxPower * 1e-3, 0), unit: 'kW' })]);
  rows.push([t('res.time'), v(m.time === null ? null : m.time / 60, 'min', 1)]);
  kids.push(table(null, rows, { 'data-rf-summary': '1' }));
  const cd = r.forging.summary && r.forging.summary.closedDie;
  if (cd) kids.push(el('p', { textContent: t('results.closed_die', { slab: round(cd.slab * 1e-3, 0), lo: round(cd.factorLo * 1e-3, 0), hi: round(cd.factorHi * 1e-3, 0) }) }));
  kids.push(el('h4', { textContent: t('results.warnings') }));
  kids.push(r.warnings.length ? el('ul', { data: { rfWarnings: '1' } }, ...r.warnings.map((w) => el('li', { class: 'is-' + w.severity, data: { code: w.code }, textContent: t('severity.' + w.severity) + ': ' + app.wording(w) + (w.vars && w.vars.count > 1 ? ' (x' + w.vars.count + ')' : '') }))) : el('p', { textContent: t('results.no_warnings') }));
  if (S.draft.length) kids.push(el('h4', { textContent: t('results.draft', { draft: s.part.draft }) }), table([t('col.face'), t('col.angle')], S.draft.slice(0, 60).map((f) => [f.face, f.angle])));
  if (r.stubs.length) kids.push(el('p', { textContent: t('results.stubs', { list: r.stubs.join(', ') }) }));
  if (r.missing.length) kids.push(el('p', { textContent: t('results.missing', { list: r.missing.join(', ') }) }));
  return kids;
}
const RATES = ['materialPrice', 'energyPrice', 'furnaceEff', 'machineRate', 'laborRate', 'overhead', 'dieCost', 'dieLife', 'setupHours', 'quantity'];
export function costView(c) {
  const { app, S, t, ui, s } = c, { el, num, txt, row, grid, table } = ui, kids = [];
  kids.push(el('p', { textContent: t('cost.note') }));
  kids.push(grid(row(t('cost.f.currency'), txt(s.cost.currency, (v) => app.set('cost.currency', v || 'USD'), { maxLength: 8 })), ...RATES.map((k) => row(t('cost.f.' + k), num(s.cost[k], (v) => v !== null && app.set('cost.' + k, v), { min: 0 })))));
  const cost = S.result && S.result.cost;
  if (!cost) { kids.push(el('p', { textContent: t('results.none') })); return kids; }
  kids.push(table([t('col.item'), t('col.value')], cost.rows.map((r) => [t('cost.row.' + r.id), round(r.value, 3) + ' ' + r.unit]), { 'data-rf-cost': '1' }));
  return kids;
}
