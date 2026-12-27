/* SPDX-License-Identifier: Apache-2.0 */
/** advanced.js - the Advanced tab: other sequences and their pickers (B6), every solver parameter with its default in folds (B7). view(c) -> nodes. */
import { SEQUENCES, SEQUENCE_PARAMS, SOLVER_PARAMS, getPath, BASE_SEQUENCE } from '../mold/setup.js';

/** Solver settings with a plain-words note under the control, and the ones whose choices have a word each (keys svn.<key>, svo.<key>.<choice>). */
export const SOLVER_NOTED = ['warp.chunkyCheck', 'warp.chunkyRatio', 'warp.crystalMode', 'warp.cureMode'];
export const SOLVER_CHOICE_WORDS = ['warp.crystalMode', 'warp.cureMode'];
export const SOLVER_GROUPS = ['numerics', 'physics', 'fill', 'pack', 'warp', 'machine', 'output'];
export function view(c) {
  const { app, S, t, ui, s } = c, { el, btn, num, sel, row, grid, chk, fold } = ui, kids = [];
  kids.push(el('p', { class: 'im-note', textContent: t('adv.intro') }));
  kids.push(el('h4', { textContent: t('adv.sequence') }));
  kids.push(el('div', {}, ...SEQUENCES.map((q) => chk(s.sequence.includes(q), t('seq.' + q), (on) => app.setSequence(SEQUENCES.filter((x) => (x === q ? on : s.sequence.includes(x)))), { disabled: ['fill', 'pack'].includes(q) }))));
  kids.push(el('div', { class: 'im-row' }, btn(t('adv.base_sequence'), 'seq-base', () => app.setSequence(BASE_SEQUENCE.slice()))));
  for (const q of Object.keys(SEQUENCE_PARAMS)) {
    if (!s.sequence.includes(q)) continue;
    kids.push(fold(t('adv.params_of', { name: t('seq.' + q) }), false, grid(...SEQUENCE_PARAMS[q].map(([k, unit, def, lo, hi]) => {
      const v = (s.seqParams[q] || {})[k] ?? def, label = t('sp.' + q + '.' + k) + (unit && !unit.startsWith('select:') ? ' (' + unit + ')' : '');
      return row(label, unit.startsWith('select:') ? sel(unit.slice(7).split('|').map((o) => [o, o]), v, (x) => app.setSeqParam(q, k, x)) : num(v, (x) => x !== null && app.setSeqParam(q, k, x), { min: lo, max: hi }));
    }))));
  }
  kids.push(el('h4', { textContent: t('adv.solver') }));
  kids.push(el('p', { class: 'im-note', textContent: t('adv.solver_note') }));
  for (const g of SOLVER_GROUPS) {
    const list = SOLVER_PARAMS.filter((p) => p[1] === g);
    kids.push(fold(t('sg.' + g) + ' (' + list.length + ')', false, grid(...list.map(([key, , unit, def, lo, hi, kind]) => {
      const v = getPath(s.solver, key), label = t('sv.' + key) + (unit ? ' (' + unit + ')' : '') + (v !== def ? ' *' : '');
      let w;
      if (kind === 'bool') w = chk(v, '', (on) => app.setSolver(key, on));
      else if (kind.startsWith('select:')) w = sel(kind.slice(7).split('|').map((o) => [o, SOLVER_CHOICE_WORDS.includes(key) ? t('svo.' + key + '.' + o) : o]), v, (x) => app.setSolver(key, x));
      else w = num(v, (x) => x !== null && app.setSolver(key, kind === 'int' ? Math.round(x) : x), { min: lo, max: hi, title: t('adv.default', { v: String(def) }) });
      return SOLVER_NOTED.includes(key) ? row(label, w, el('div', { class: 'im-note', textContent: t('svn.' + key) })) : row(label, w);
    }))));
  }
  kids.push(el('div', { class: 'im-row' }, btn(t('adv.reset'), 'solver-reset', () => app.resetSolver(), { danger: true })));
  return kids;
}
