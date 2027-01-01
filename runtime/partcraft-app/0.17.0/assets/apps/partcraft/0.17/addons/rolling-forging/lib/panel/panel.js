/* SPDX-License-Identifier: Apache-2.0 */
/**
 * panel.js - the Rolling and Forging panel: sub-tabs over the views, one render function, the host-independent logic in app.js.
 *   createForming(host) -> { app, S, mount(pane), render() }
 */
import { createForgeApp, TABS } from './app.js';
import { makeUi, CSS } from './dom.js';
import * as wizard from './wizard.js';
import * as results from './results.js';
import * as schedule from './schedule.js';
import * as sim from './sim.js';
import * as program from './program.js';
import * as traveler from './traveler.js';
import * as advanced from './advanced.js';
import * as output from './output.js';
import { helpBlock } from './help.js';
import { newSetup } from '../forming/setup.js';

const VIEWS = { setup: wizard.view, results: results.view, schedule: schedule.view, simulation: sim.view, program: program.view, traveler: traveler.view, cost: results.costView, advanced: advanced.view, output: output.view };

export function createForming(host) {
  const { app, S } = createForgeApp(host), t = app.t;
  let pane = null;
  S.onRender = () => render();
  // progress moves the bar in place: a full render would lose scroll, open folds and focus
  S.onProgress = () => {
    const bar = pane && pane.querySelector('.rf-progress'); if (!bar || !S.progress) return;
    const v = wizard.progressView(t, S.progress);
    bar.value = v.pct;
    const note = pane.querySelector('.rf-progress-note'); if (note) note.textContent = v.text;
  };
  function render() { if (!pane) return; try { draw(); } catch (e) { pane.textContent = String((e && e.message) || e); } }
  function mount(el) {
    pane = el;
    const d = pane.ownerDocument;
    if (d && d.querySelector && !d.querySelector('style[data-rf-style]')) { const st = d.createElement('style'); st.setAttribute('data-rf-style', ''); st.textContent = CSS; d.head.append(st); }
    render();
    if (!S.engine) app.engine().then(render, () => {});
  }
  function draw() {
    const d = pane.ownerDocument, ui = makeUi(d), s = host.setup.get() || newSetup(), c = { app, S, t, ui, s }, { el, btn } = ui, kids = [];
    if (S.readOnly) kids.push(el('p', { class: 'rf-note', role: 'status', textContent: t('share.readonly') }));
    kids.push(el('div', { class: 'rf-tabs', role: 'tablist' }, ...TABS.map((tb) => el('button', { type: 'button', class: 'btn-line btn-xs-cc pc-btn', role: 'tab', 'aria-pressed': S.tab === tb ? 'true' : 'false', textContent: t('tab.' + tb), data: { rfTab: tb }, onclick: () => app.setTab(tb) }))));
    if (S.msg) kids.push(el('p', { role: 'status', data: { rfMsg: '1' }, textContent: S.msg }));
    if (S.stale && S.tab !== 'setup') kids.push(el('p', { class: 'rf-note', textContent: t('results.stale') }));
    kids.push(...(VIEWS[S.tab] || VIEWS.setup)(c));
    kids.push(helpBlock(c));
    kids.push(el('div', { class: 'rf-foot', data: { rfFoot: '1' } }, el('p', { textContent: t('note.standing') }), el('p', { textContent: t('note.verify') }), host.version ? el('p', { textContent: t('panel.version', { v: host.version }) }) : null));
    pane.replaceChildren(...kids);
    pane.classList.add('rf'); pane.setAttribute('data-rf', '');
  }
  return { app, S, mount, render };
}
