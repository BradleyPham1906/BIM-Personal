/* SPDX-License-Identifier: Apache-2.0 */
/** schedule.js - the timeline table. An edited gap, feed or rotation locks the row and the rest is planned again around it. */
import { round } from './wizard.js';

export function view(c) {
  const { app, S, t, ui, s } = c, { el, btn, num } = ui, kids = [];
  if (!S.result) return [el('p', { textContent: t('results.none') })];
  const locks = app.lockedCount(), lockedHits = new Set(s.forging.hits.map((h) => h.i)), lockedPass = new Set(s.rolling.passes.map((p) => p.i));
  kids.push(el('div', { class: 'rf-row' }, btn(t('sched.unlock'), 'unlock', () => app.unlockAll(), { disabled: !locks || S.busy || S.readOnly }), el('span', { textContent: t('sched.locked_count', { n: locks }) })));
  const dis = S.busy || S.readOnly;
  const cell = (node) => el('td', {}, node);
  const field = (value, on, name) => num(value, (v) => v !== null && on(v), { disabled: dis, 'aria-label': name });
  const rows = S.result.timeline.map((r) => {
    const hit = r.kind === 'hit', pass = r.kind === 'pass', k = pass ? app.passNo(r) : null;
    const locked = hit ? lockedHits.has(r.hit) : pass && k !== null && lockedPass.has(k);
    const lockMark = locked ? el('i', { class: 'bi bi-lock-fill', title: t('sched.locked'), 'aria-label': t('sched.locked') }) : null;
    const actions = hit || pass ? el('span', { class: 'rf-row' }, btn(t('sched.reheat_after'), 'reheat-after', () => app.lockReheat(r.i), { disabled: dis }), btn(t('sched.no_reheat'), 'no-reheat', () => app.forbidReheat(r.i), { disabled: dis, pressed: s.heat.noReheatAfter.includes(r.i) })) : '';
    const tr = [
      el('td', {}, String(r.i), ' ', lockMark), t('kind.' + r.kind) + (r.op ? ' · ' + t('op.' + r.op) : ''), round(r.t0 / 60, 2), round(r.dt, 1), round(r.T1 - 273.15, 0),
      hit ? cell(field(round(r.gap * 1e3, 2), (v) => app.editHit(r, { gap: v }), t('col.gap'))) : pass && k !== null ? cell(field(round(r.gap * 1e3, 2), (v) => app.editPass(r, { gap: v }), t('col.gap'))) : pass ? round(r.gap * 1e3, 2) : '',
      hit ? cell(field(round(r.x * 1e3, 1), (v) => app.editHit(r, { x: v }), t('col.feed'))) : '',
      hit ? cell(field(round(r.a, 0), (v) => app.editHit(r, { a: v }), t('col.rotation'))) : pass && k !== null && s.rolling.sequence === 'flat' ? cell(field(r.turn ?? 0, (v) => app.editPass(r, { turn: v }), t('col.rotation'))) : pass ? (r.turn ?? '') : '',
      r.force ? round(r.force * 1e-3, 0) : '', hit || pass ? (Object.values(r.check || {}).includes('over') ? t('check.over') : t('check.ok')) : '',
      cell(actions || el('span')),
    ];
    return tr;
  });
  kids.push(ui.table(['#', t('col.op'), t('col.start'), t('col.duration'), t('col.temp'), t('col.gap'), t('col.feed'), t('col.rotation'), t('col.force'), t('col.check'), t('col.reheat')], rows, { 'data-rf-schedule': '1' }));
  return kids;
}
