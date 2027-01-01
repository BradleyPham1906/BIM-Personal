/* SPDX-License-Identifier: Apache-2.0 */
/** help.js - the help panel under each tab: what the result measures and what to look for (lang keys help.<name>.what / .watch). */
import { WIZARD } from './app.js';
export function helpKey(tab, step) { return tab === 'setup' ? 'help.step.' + (WIZARD.includes(step) ? step : 'part') : 'help.tab.' + tab; }
export function helpBlock(c) {
  const { S, t, ui, s } = c, base = helpKey(S.tab, s.step);
  return ui.el('div', { class: 'rf-help', data: { rfHelp: base } }, ui.el('p', { textContent: t(base + '.what') }), ui.el('p', { textContent: t(base + '.watch') }));
}
