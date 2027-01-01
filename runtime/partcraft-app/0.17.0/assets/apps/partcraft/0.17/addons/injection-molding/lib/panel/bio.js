/* SPDX-License-Identifier: Apache-2.0 */
/** bio.js - the Degradable tab: a degradable grade, drying, barrel and regrind, in-service conditions, the oxo-degradable flag, editable typical values,
 *  and the last run's degradation results. view(c) -> nodes. */
export const BIO_EDIT = [   // [key in the grade's bio block, panel value = SI x factor + offset]
  ['moistureLimit', 1e6, 0], ['MnZero', 1, 0], ['MnCrit', 1, 0], ['meltCeiling', 1, -273.15], ['maxResidence', 1, 0], ['compostThickness', 1e3, 0], ['criticalThickness', 1e3, 0],
  ['kh.A', 1, 0], ['kh.E', 1e-3, 0], ['ks.A', 1, 0], ['ks.E', 1e-3, 0], ['service.kref', 1, 0], ['service.Ea', 1e-3, 0],
];
export function view(c) {
  const { app, S, t, ui, s } = c, { el, btn, num, sel, row, grid, chk, fold, table } = ui, b = s.bio, kids = [];
  if (!S.engine) app.engine().then(() => S.onRender?.());   // the grade list comes from the engine
  const set = (path, v) => { if (v !== null) app.set('bio.' + path, v); };
  kids.push(el('p', { textContent: t('bio.intro') }));
  kids.push(el('p', { class: 'im-note', textContent: t('bio.honest') }));
  kids.push(chk(b.on, t('bio.on'), (on) => app.set('bio.on', on), { 'data-im-bio': '' }));
  kids.push(chk(b.oxo, t('bio.oxo'), (on) => app.set('bio.oxo', on), { 'data-im-oxo': '' }));
  if (b.oxo) kids.push(el('ul', { class: 'im-warn' }, el('li', { class: 'is-warn', data: { code: 'oxo_eu_ban' }, textContent: t('w.oxo_eu_ban') })));
  const grades = app.materials().map((m) => app.materialOf(m.id)).filter((m) => m && m.bio);
  const mat = app.materialOf(s.material.id), bio = mat && mat.bio;
  if (b.on && !b.oxo && grades.length) kids.push(grid(row(t('bio.grade'), sel([['', t('material.choose')], ...grades.map((m) => [m.id, m.name])], bio ? s.material.id : '', (v) => v && app.setMaterial(v), { 'data-im-biograde': '' }))));
  if (b.on && !b.oxo) {
    if (bio) {
      kids.push(el('p', { class: 'im-note', textContent: t('bio.typical', { limit: Math.round(bio.moistureLimit * 1e6), dry: Math.round(bio.dry.T - 273.15), hours: bio.dry.hours, ceil: Math.round(bio.meltCeiling - 273.15) }) }));
      if (bio.notes) kids.push(el('p', { class: 'im-note', textContent: bio.notes }));
    }
    kids.push(el('h4', { textContent: t('bio.drying') }));
    kids.push(grid(row(t('bio.moisture0'), num(b.moisture0, (v) => set('moisture0', v), { min: 0 })), row(t('bio.hopperMin'), num(b.hopperMin, (v) => set('hopperMin', v), { min: 0 })),
      row(t('bio.ambientRH'), num(b.ambientRH, (v) => set('ambientRH', v), { min: 0, max: 100 })), // an empty dryer field is the grade's own drying temperature and time (shown as the placeholder), so the default reaches the grade's moisture limit
      row(t('bio.dryerT'), num(b.dryer.T, (v) => app.set('bio.dryer.T', v), { placeholder: bio ? String(Math.round(bio.dry.T - 273.15)) : '' })), row(t('bio.dryerHours'), num(b.dryer.hours, (v) => app.set('bio.dryer.hours', v), { min: 0, placeholder: bio ? String(bio.dry.hours) : '' }))));
    kids.push(chk(b.dryer.on, t('bio.dryerOn'), (on) => app.set('bio.dryer.on', on)));
    kids.push(el('h4', { textContent: t('bio.machine') }));
    kids.push(grid(row(t('bio.capacity'), num(b.barrel.capacity, (v) => set('barrel.capacity', v), { min: 0.1 })), row(t('bio.hotRunner'), num(b.barrel.hotRunner, (v) => set('barrel.hotRunner', v), { min: 0 })),
      row(t('bio.regrind'), num(b.regrind, (v) => set('regrind', v), { min: 0, max: 95 })), row(t('bio.MnOver'), num(b.MnOver, (v) => app.set('bio.MnOver', v), { min: 1, placeholder: bio ? String(bio.Mn0) : '' }))));
    kids.push(el('h4', { textContent: t('bio.service') }));
    kids.push(grid(row(t('bio.serviceT'), num(b.service.T, (v) => set('service.T', v))), row(t('bio.serviceRH'), num(b.service.RH, (v) => set('service.RH', v), { min: 0, max: 100 })),
      row(t('bio.wall'), num(b.service.wall, (v) => app.set('bio.service.wall', v), { min: 0.01, placeholder: t('bio.wallAuto') }))));
    kids.push(chk(b.service.wet, t('bio.wet'), (on) => app.set('bio.service.wet', on)));
    if (bio) kids.push(fold(t('bio.edit'), false, el('p', { class: 'im-note', textContent: t('bio.editNote') }), grid(...BIO_EDIT.map(([k, f, off]) => {
      const key = 'bio.' + k, si = key in s.material.over ? s.material.over[key] : k.split('.').reduce((o, p) => o[p], bio);
      return row(t('bio.f.' + k) + (key in s.material.over ? ' *' : ''), num(+(si * f + off).toPrecision(6), (v) => app.setMaterialField(key, v === null ? null : (v - off) / f)));
    }))));
  }
  kids.push(el('div', { class: 'im-row' }, btn(t('bio.run'), 'bio-run', () => app.oneClick(), { primary: true, disabled: S.busy || S.readOnly })));
  const d = S.result && S.result.degrade;
  if (d && d.summary && Object.keys(d.summary).length) {
    kids.push(el('h4', { textContent: t('bio.results') }));
    kids.push(table(null, Object.entries(d.summary).map(([k, v]) => [t('sum.degrade.' + k), (typeof v === 'boolean' ? t(v ? 'bio.yes' : 'bio.no') : typeof v === 'string' ? t('bio.erosion.' + v) : String(v)) + (d.units && d.units[k] ? ' ' + d.units[k] : '')]), { 'data-im-degrade': '1' }));
  }
  const warns = S.result ? (S.result.warnings || []).filter((w) => BIO_CODES.includes(w.code)) : [];
  if (warns.length) kids.push(el('ul', { class: 'im-warn' }, ...warns.map((w) => el('li', { class: 'is-warn', data: { code: w.code }, textContent: app.wording(w) }))));
  return kids;
}
export const BIO_CODES = ['moisture_high', 'residence_long', 'barrel_use_low', 'melt_over_ceiling', 'mn_below_crit', 'mn_loss_beyond_data', 'regrind_high', 'mold_cold_for_crystal', 'oxo_eu_ban', 'service_estimate_only', 'compost_not_certified', 'no_bio_data'];
