/* SPDX-License-Identifier: Apache-2.0 */
/**
 * panel.js - the Injection Molding panel: tabs over the views, one render function, the host-independent logic in app.js.
 *   createMold(host) -> { app, S, mount(pane), render() }       host: see app.js
 */
import { createMoldApp, TABS } from './app.js';
import { makeUi, CSS } from './dom.js';
import * as wizard from './wizard.js';
import * as results from './results.js';
import * as plots from './plots.js';
import * as studies from './studies.js';
import * as advanced from './advanced.js';
import * as output from './output.js';
import * as bio from './bio.js';
import { newSetup } from '../mold/setup.js';

export function createMold(host) {
  const { app, S } = createMoldApp(host), t = app.t;
  let pane = null;
  S.onRender = () => render();
  // A progress report moves the bar and its line IN PLACE (a full render would rebuild the panel: scroll, open folds and focus would jump). Before this the bar changed only
  // when the run ended: it sat at 0 % for the whole study (owner 2026-12-20: "not seeing it progress forward"). A clock keeps the line moving between reports.
  const paint = () => {
    const bar = pane && pane.querySelector('.im-bar'); if (!bar || !S.progress) return;
    const v = wizard.progressView(t, S.progress, S.runStart ? (Date.now() - S.runStart) / 1000 : 0);
    bar.setAttribute('aria-valuenow', String(v.pct));
    const fill = bar.firstElementChild; if (fill) fill.style.width = v.pct + '%';
    const note = pane.querySelector('.im-progress-note'); if (note) note.textContent = v.text;
  };
  S.onProgress = paint;
  setInterval(() => { if (S.progress) paint(); }, 1000);
  const VIEWS = {
    wizard: wizard.view, results: results.view, plots: plots.view, cost: results.costView, compare: studies.compareView, window: studies.windowView, doe: studies.doeView, advanced: advanced.view, output: output.view, bio: bio.view,
  };
  function render() { if (!pane) return; try { draw(); } catch (e) { pane.textContent = String((e && e.message) || e); } }
  function mount(el) {
    pane = el;
    const d = pane.ownerDocument;
    if (d && !d.querySelector('style[data-imold-style]')) { const st = d.createElement('style'); st.setAttribute('data-imold-style', ''); st.textContent = CSS; d.head.append(st); }
    render();
  }
  function draw() {
    const d = pane.ownerDocument, ui = makeUi(d), s = host.setup.get() || newSetup(), c = { app, S, t, ui, s }, { el, btn } = ui, kids = [];
    kids.push(el('p', { class: 'im-note', textContent: t('panel.honest') }));
    if (S.readOnly) kids.push(el('p', { class: 'im-note', role: 'status', textContent: t('share.readonly') }));
    kids.push(el('div', { class: 'im-tabs', role: 'tablist' }, ...TABS.map((tb) => el('button', { type: 'button', class: 'btn-line btn-xs-cc pc-btn', role: 'tab', 'aria-pressed': S.tab === tb ? 'true' : 'false', textContent: t('tab.' + tb), data: { imTab: tb }, onclick: () => app.setTab(tb) }))));
    if (S.msg) kids.push(el('p', { role: 'status', data: { imMsg: '1' }, textContent: S.msg }));
    kids.push(...(VIEWS[S.tab] || VIEWS.wizard)(c));
    if (S.tab !== 'plots') kids.push(plots.helpBlock(c));
    if (S.tab !== 'results') kids.push(...results.notes(c));
    if (host.version) kids.push(el('p', { class: 'im-note im-version', title: t('name'), textContent: t('panel.version', { v: host.version }) }));   // which copy of the add-on is running (addon.json version)
    pane.replaceChildren(...kids);
    pane.classList.add('imold'); pane.setAttribute('data-imold', '');
  }
  return { app, S, mount, render };
}
