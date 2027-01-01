/* SPDX-License-Identifier: Apache-2.0 */
/** advanced.js - every solver setting with its unit, default and range (setup.js SOLVER_PARAMS and FEM_PARAMS). */
import { SOLVER_PARAMS, FEM_PARAMS, getPath } from '../forming/setup.js';
export function view(c) {
  const { app, t, ui, s } = c, { el, btn, num, row, grid } = ui, kids = [el('p', { textContent: t('adv.intro') })];
  const line = (key, label, unit, def, lo, hi, v, on) => row(label + (unit ? ' (' + unit + ')' : '') + (v !== def ? ' *' : ''), num(v, (x) => x !== null && on(x), { min: lo, max: hi, title: t('adv.range', { def, lo, hi }), 'data-rf-solver': key }), el('div', { class: 'rf-note', textContent: t('adv.range', { def, lo, hi }) }));
  kids.push(el('h4', { textContent: t('adv.solver') }), grid(...SOLVER_PARAMS.map(([k, , unit, def, lo, hi, kind]) => line(k, t('solver.' + k), unit, def, lo, hi, getPath(s.solver, k), (x) => app.setSolver(k, kind === 'int' ? Math.round(x) : x)))));
  kids.push(el('h4', { textContent: t('adv.fem') }), grid(...FEM_PARAMS.map(([k, unit, def, lo, hi, kind]) => line(k, t('fem.' + k), unit, def, lo, hi, s.sim.fem[k], (x) => app.set('sim.fem.' + k, kind === 'int' ? Math.round(x) : x)))));
  kids.push(el('div', { class: 'rf-row' }, btn(t('adv.reset'), 'solver-reset', () => app.resetSolver(), { danger: true })));
  return kids;
}
