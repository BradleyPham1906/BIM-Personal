/* SPDX-License-Identifier: Apache-2.0 */
/**
 * main.js — the next.BREP engine add-on (LAB ONLY; World BIM Platform and ModelCraft). Off by default, except in the lab World BIM Platform, whose add-on list
 * (public_html/app-addons-index.php) names it with Exact Solids, so both start on there. It changes nothing by itself: it
 * works only while Exact Solids is on, by standing in front of the two calls the Surfaces panel makes on it (bridge.js), and puts
 * them back when it is switched off. The part's feature history (World BIM Platform's rebuild) is NOT built by next.BREP.
 * Master: tools/kernel-nextbrep/addon/ (copied into each app by tools/kernel-nextbrep/sync.mjs; never edit a copy).
 */
import { makeBridge } from './bridge.js';

export function activate(api) {
  const bridge = makeBridge((k, v) => api.t(k, v));
  const hook = () => bridge.attach(window.ccExactSolids);
  window.addEventListener('cc-exact-solids', hook);
  hook();
  try { api.status && api.status(api.t('status.on')); } catch { /* no status line */ }
  return () => { window.removeEventListener('cc-exact-solids', hook); bridge.detach(); };
}
