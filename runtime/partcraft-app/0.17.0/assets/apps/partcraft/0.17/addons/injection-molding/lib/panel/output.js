/* SPDX-License-Identifier: Apache-2.0 */
/** output.js - the Output tab: export (O4: CSV, VTK, STL, push), report wizard (O2: HTML and PDF), shared views (O3), results saved in the drawing, and the automation hints (B9). view(c) -> nodes. */
export function view(c) {
  const { app, S, t, ui, s } = c, { el, btn, fold } = ui, kids = [], has = !!S.result;
  kids.push(el('h4', { textContent: t('out.export') }));
  kids.push(el('div', { class: 'im-row' }, ...['csv', 'vtk', 'stl'].map((f) => btn(t('out.' + f), 'export-' + f, () => app.exportData(f), { disabled: !has })), btn(t('out.thickness'), 'export-thickness', () => { const csv = app.thicknessCsv(); if (csv) app.save('wall-thickness.csv', csv, 'text/csv'); }, { disabled: !S.shell }), btn(t('out.push'), 'push', () => app.pushFeatures(), { disabled: !s.gates.length })));
  kids.push(el('h4', { textContent: t('out.report') }));
  kids.push(el('p', { class: 'im-note', textContent: t('out.report_note') }));
  kids.push(el('div', { class: 'im-row' }, btn(t('out.report_html'), 'report-html', () => app.saveReport('html'), { disabled: !has, primary: true }), btn(t('out.report_pdf'), 'report-pdf', () => app.saveReport('pdf'), { disabled: !has })));
  kids.push(el('h4', { textContent: t('out.share') }));
  kids.push(el('p', { class: 'im-note', textContent: t('out.share_note') }));
  kids.push(el('div', { class: 'im-row' }, btn(t('out.save_drawing'), 'save-drawing', () => app.saveInDrawing(), { disabled: !has || S.readOnly }), btn(t('out.load_drawing'), 'load-drawing', () => app.loadFromDrawing(), { disabled: !s.saved }),
    btn(t('out.share_file'), 'share-file', () => app.saveShare(), { disabled: !has }), S.readOnly ? btn(t('out.close_share'), 'close-share', () => app.closeShare()) : null));
  kids.push(el('div', { class: 'im-row' }, el('label', {}, t('out.open_share') + ' ', el('input', { type: 'file', accept: '.json,application/json', onchange: async (e) => { const f = e.target.files && e.target.files[0]; if (f) app.openShare(await f.text()); } }))));
  if (S.shared) {
    kids.push(el('h4', { textContent: t('share.comments') }));
    kids.push(el('ul', { class: 'im-warn' }, ...(S.shared.comments || []).map((q) => el('li', { class: 'is-warn', textContent: q.author + ': ' + q.text }))));
    const box = el('input', { class: 'field-cc', type: 'text', placeholder: t('share.add_comment'), maxLength: 500 });
    kids.push(el('div', { class: 'im-row' }, box, btn(t('share.send'), 'comment', () => { if (box.value.trim()) { app.comment(box.value, s.plot.field); box.value = ''; } })));
  }
  kids.push(fold(t('out.script'), false, el('p', { class: 'im-note', textContent: t('out.script_note') }), el('pre', { textContent: 'MOLDRUN material=<id> melt=230 fill=1.5\nMOLDREPORT format=pdf\nMOLDCOMPARE materials=a,b\nMOLDWINDOW\nMOLDDOE\nMOLDEXPORT format=csv' })));
  const q = app.pool().list();
  if (q.length) kids.push(fold(t('out.queue', { n: q.length }), false, ui.table([t('out.q_id'), t('out.q_label'), t('out.q_status')], q.slice(-12).map((x) => [x.id, x.label, t('out.s.' + x.status)]))));
  return kids;
}
