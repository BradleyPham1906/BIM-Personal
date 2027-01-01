/* SPDX-License-Identifier: Apache-2.0 */
/**
 * main.js - the Injection Molding Simulation add-on for World BIM Platform (add-on API 1.3). Free with a SuperCad license. A tab "Injection molding" in the right panel:
 * a guided wizard (part, material, gates, cooling, process, run), result plots with a help panel that explains them, cost, runner balance, material comparison,
 * process window, DOE, reports, shared views, export and a script API. The logic is lib/panel/ over the engine lib/mold/; the host adapter is host-partcraft.js.
 * Commands: injection-molding:run, :report, :compare, :window, :doe. Script API: the function returned by activate() has .script (JSON jobs and MOLD* verbs).
 */
import { createMold } from './lib/panel/panel.js';
import { makeHost } from './host-partcraft.js';

export function activate(api) {
  const t = (k, v) => api.t(k, v);
  const host = makeHost(api, t);
  const mold = createMold(host);
  const pane = api.ui.panelTab({ id: 'injection-molding', title: t('tab'), render: (el) => mold.mount(el) });
  if (pane) mold.mount(pane);
  const sc = () => mold.app.script();
  api.commands.add('run', () => mold.app.oneClick(), { label: t('cmd.run') });
  api.commands.add('report', () => mold.app.saveReport('html'), { label: t('cmd.report') });
  api.commands.add('compare', () => mold.app.compareMaterials(), { label: t('cmd.compare') });
  api.commands.add('window', () => mold.app.processWindow(), { label: t('cmd.window') });
  api.commands.add('doe', () => mold.app.runDoe(), { label: t('cmd.doe') });
  return Object.assign(() => { mold.app.dispose(); }, { app: mold.app, mold, host, get script() { return sc(); } });
}
