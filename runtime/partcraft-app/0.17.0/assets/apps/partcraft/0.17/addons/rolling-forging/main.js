/* SPDX-License-Identifier: Apache-2.0 */
/**
 * main.js - the Rolling and Forging add-on for World BIM Platform (add-on API 1.3). Free; off until the person switches it on. A tab "Rolling and forging" in the
 * right panel: setup (part, material, stock, rolling, forging, heating, finish steps), results, the schedule, a simulation, the machine program, the
 * traveler, cost, advanced settings and output. The logic is lib/panel/ over the engine lib/forming/; the host adapter is host-partcraft.js.
 * Commands: rolling-forging:run, :program, :traveler, :report, :animate. Script API: the function returned by activate() has .script (JSON jobs and FORGE* verbs).
 */
import { createForming } from './lib/panel/panel.js';
import { makeHost } from './host-partcraft.js';

export function activate(api) {
  const t = (k, v) => api.t(k, v);
  const host = makeHost(api, t);
  const forming = createForming(host);
  const pane = api.ui.panelTab({ id: 'rolling-forging', title: t('tab'), render: (el) => forming.mount(el) });
  if (pane) forming.mount(pane);
  api.commands.add('run', () => forming.app.oneClick(), { label: t('cmd.run') });
  api.commands.add('program', () => forming.app.saveProgram('gcode'), { label: t('cmd.program') });
  api.commands.add('traveler', () => forming.app.saveTraveler(), { label: t('cmd.traveler') });
  api.commands.add('report', () => forming.app.saveReport(), { label: t('cmd.report') });
  api.commands.add('animate', () => forming.app.startAnim(), { label: t('cmd.animate') });
  return Object.assign(() => { forming.app.dispose(); }, { app: forming.app, forming, host, get script() { return forming.app.script(); } });
}
