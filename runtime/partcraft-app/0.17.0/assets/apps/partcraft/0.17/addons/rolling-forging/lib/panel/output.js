/* SPDX-License-Identifier: Apache-2.0 */
/** output.js - report, exports and shared views. */
import { MODEL_ROWS } from '../forming/report.js';
export function view(c) {
  const { app, S, t, ui, s } = c, { el, btn, fold, table } = ui, kids = [], has = !!S.result;
  kids.push(el('h4', { textContent: t('out.report') }), el('div', { class: 'rf-row' }, btn(t('out.report_html'), 'report', () => app.saveReport(), { primary: true, disabled: !has })));
  kids.push(el('h4', { textContent: t('out.export') }), el('div', { class: 'rf-row' }, ...['schedules', 'timeline', 'vtk', 'dxf'].map((f) => btn(t('out.' + f), 'export-' + f, () => app.exportData(f), { disabled: !has || (f === 'vtk' && !(S.result && S.result.sim)) }))));
  kids.push(el('h4', { textContent: t('out.share') }), el('p', { textContent: t('out.share_note') }));
  kids.push(el('div', { class: 'rf-row' }, btn(t('out.save_drawing'), 'save-drawing', () => app.saveInDrawing(), { disabled: !has || S.readOnly }), btn(t('out.load_drawing'), 'load-drawing', () => app.loadFromDrawing(), { disabled: !s.saved }),
    btn(t('out.share_file'), 'share-file', () => app.saveShare(), { disabled: !has }), S.readOnly ? btn(t('out.close_share'), 'close-share', () => app.closeShare()) : null));
  kids.push(el('div', { class: 'rf-row' }, el('label', {}, t('out.open_share') + ' ', el('input', { type: 'file', accept: '.json,application/json', onchange: async (e) => { const f = e.target.files && e.target.files[0]; if (f) app.openShare(await f.text()); } }))));
  if (S.shared) {
    const box = el('input', { class: 'field-cc', type: 'text', placeholder: t('share.add_comment'), maxLength: 500 });
    kids.push(el('h4', { textContent: t('share.comments') }), el('ul', {}, ...(S.shared.comments || []).map((q) => el('li', { textContent: q.author + ': ' + q.text }))), el('div', { class: 'rf-row' }, box, btn(t('share.send'), 'comment', () => { if (box.value.trim()) app.comment(box.value); })));
  }
  kids.push(fold(t('out.models'), false, table([t('col.model'), t('col.checked')], MODEL_ROWS.map((r) => [t('model.' + r + '.name'), t('model.' + r + '.checked')]))));
  kids.push(fold(t('out.script'), false, el('p', { textContent: t('out.script_note') }), el('pre', { textContent: 'FORGERUN material=1045\nFORGESET forging.machine.force=6000\nFORGEPROGRAM format=gcode dialect=generic dry=true\nFORGETRAVELER\nFORGEREPORT\nFORGEEXPORT format=schedules\nFORGESTATUS' })));
  return kids;
}
