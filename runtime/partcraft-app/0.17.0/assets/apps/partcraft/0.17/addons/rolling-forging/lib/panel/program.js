/* SPDX-License-Identifier: Apache-2.0 */
/** program.js (panel) - station filter, dialect picker and editor (JSON, checked), dry run, preview with line numbers, save G-code / JSON / CSV. */
const STATIONS = ['mill', 'press'];
export function view(c) {
  const { app, S, t, ui, s } = c, { el, btn, sel, chk, row, grid, fold } = ui, kids = [], p = s.program;
  kids.push(el('p', { textContent: t('program.review') }));
  kids.push(el('p', { textContent: t('program.no_control') }));
  const opts = [['generic', t('dialect.generic')], ['linuxcnc', t('dialect.linuxcnc')], ['pause', t('dialect.pause')], ...p.custom.map((x) => ['custom:' + x.id, x.name])];
  kids.push(grid(row(t('program.dialect'), sel(opts, p.dialect, (v) => { S.preview = null; app.set('program.dialect', v); }, { 'data-rf-dialect': '' }))));
  kids.push(el('div', { class: 'rf-row' }, ...STATIONS.map((st) => chk(p.stations.includes(st), t('station.' + st), (on) => { S.preview = null; app.set('program.stations', STATIONS.filter((x) => (x === st ? on : p.stations.includes(x)))); }))));
  kids.push(chk(p.dryRun, t('program.dry'), (on) => { S.preview = null; app.set('program.dryRun', on); }, { 'data-rf-dry': '' }));
  kids.push(el('p', { class: 'rf-note', textContent: p.dryRun ? t('program.dry_on') : t('program.dry_off') }));
  kids.push(el('div', { class: 'rf-row' }, btn(t('program.copy'), 'copy-dialect', () => app.copyDialect(p.dialect), { disabled: !S.engine })));
  const own = p.dialect.startsWith('custom:') && p.custom.find((x) => 'custom:' + x.id === p.dialect);
  if (own) {
    const box = el('textarea', { class: 'field-cc', rows: 12, value: own.json, 'aria-label': t('program.editor'), data: { rfDialectText: '1' } });
    kids.push(fold(t('program.editor'), true, box, el('div', { class: 'rf-row' }, btn(t('program.check'), 'save-dialect', () => app.saveDialect(own.id, box.value)), btn(t('act.remove'), 'remove-dialect', () => app.removeDialect(own.id), { danger: true }))));
  }
  kids.push(el('div', { class: 'rf-row' }, btn(t('program.preview'), 'preview', () => app.preview(), { disabled: !S.result }), btn(t('program.save_gcode'), 'save-gcode', () => app.saveProgram('gcode'), { primary: true, disabled: !S.result }),
    btn(t('program.save_json'), 'save-json', () => app.saveProgram('json'), { disabled: !S.result }), btn(t('program.save_csv'), 'save-csv', () => app.saveProgram('csv'), { disabled: !S.result })));
  if (!S.result) kids.push(el('p', { textContent: t('results.none') }));
  if (S.exportNote) kids.push(el('p', { role: 'status', data: { rfExportNote: '1' }, textContent: S.exportNote }));
  if (S.preview) {
    if (S.preview.error) kids.push(el('p', { role: 'alert', data: { rfRefused: '1' }, textContent: S.preview.error }));
    else kids.push(el('p', { textContent: t('program.lines', { name: S.preview.name, n: S.preview.total }) }), el('pre', { data: { rfPreview: '1' }, textContent: S.preview.lines.map((l, i) => String(i + 1).padStart(4, ' ') + '  ' + l).join('\n') }));
  }
  return kids;
}
