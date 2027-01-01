/* SPDX-License-Identifier: Apache-2.0 */
/** traveler.js (panel) - the downstream step editor, the preview of the shop sheet and Save HTML. */
import { finishEditor } from './wizard.js';
export function view(c) {
  const { app, S, t, ui } = c, { el, btn } = ui, kids = [el('h4', { textContent: t('traveler.downstream') }), ...finishEditor(c)];
  kids.push(el('div', { class: 'rf-row' }, btn(t('traveler.save'), 'save-traveler', () => app.saveTraveler(), { primary: true, disabled: !S.result })));
  if (!S.result) kids.push(el('p', { textContent: t('results.none') }));
  else {
    if (S.stale) kids.push(el('p', { textContent: t('results.stale') }));
    kids.push(el('iframe', { title: t('traveler.preview'), sandbox: '', srcdoc: app.travelerHtml(), style: 'width:100%;height:28rem;border:1px solid', data: { rfTraveler: '1' } }));
  }
  return kids;
}
