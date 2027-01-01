/* SPDX-License-Identifier: Apache-2.0 */
/**
 * main.js — the Exact Solids add-on for PartCraft (0.12 KRN.1 phase 3; add-on API 1.3). It is a switch and its words: while it is
 * on, PartCraft rebuilds the part through the kernel contract (kernel/ = lib/kernel) in krn-worker.js instead of the mesh kernel,
 * the Surfaces workspace sends its solid Booleans, fillets, chamfers and shells through the same contract, and Export › STEP writes
 * the kernel's own solid. Off (the default), nothing of that is loaded and PartCraft is the app it was.
 *
 * The app reads `window.ccExactSolids` ({ on, t(key, vars), why(code, vars), surfaces, startSurfaces? }) and listens for the
 * `cc-exact-solids` event; this file sets and clears it. `surfaces` is surfaces.js; a host's Surfaces mount sets `startSurfaces(cmd)`
 * (start a panel command by id) when its panel is open. The same file serves PartCraft and World BIM Platform. The engines come with the add-on and are never listed on their own: the World BIM Platform
 * solid engine (cc-nurbs, JavaScript) and SMLib (WebAssembly, fetched from /assets/vendor/smlib/1.0.2/ the first time a fillet,
 * chamfer or shell needs it, never when the page loads).
 */
export const WHY = ['feature_type', 'extrude_to', 'taper', 'regions', 'new_body', 'revolve_angle', 'revolve_circle', 'revolve_arc', 'tapped', 'csink_depth', 'mirror_body',
  'spline_side', 'profile', 'fillet_variable', 'chamfer_mode', 'handover', 'display_open', 'shell_failed', 'fillet_failed', 'half_applied', 'error', 'no_body',
  // 0.12 phase 3c
  'taper_profile', 'taper_collapse', 'taper_to', 'extrude_to_two', 'thread_modelled', 'draft_curved', 'draft_corner', 'draft_edge', 'draft_fold', 'seed_swept', 'point_ref',
  'sweep_scale', 'sweep_orient', 'sweep_oblique', 'sweep_anchor', 'sweep_path', 'sweep_path_edge', 'sweep_path_closed', 'sweep_path_plane', 'sweep_corner', 'sweep_offset', 'sweep_failed',
  'loft_rails', 'loft_point', 'loft_face', 'loft_failed', 'import_trim', 'import_open', 'bool_failed', 'transform_spline', 'depth', 'matrix',
  'tangent', 'sliver', 'seam', 'topology', 'face_shape', 'pair_cone_cone', 'surface_other', 'edge_fitted', 'spline_geometry', 'edge_nurbs', 'no_topology', 'unsupported',
  // the engine did not load or stopped, and the checks a result must pass before it is shown or used (krn-build.js, the smlib engine)
  'load', 'module_shape', 'engine_crash', 'mesh_open', 'mesh_volume', 'bool_open', 'bool_volume', 'bool_box', 'bool_unconfirmed', 'build_unverified', 'shell_unverified', 'fillet_unverified', 'draft_unverified', 'edit_unverified', 'measure_unverified', 'not_solid'];

import { makeSurfaces } from './surfaces.js';

export function activate(api) {
  const t = (k, v) => api.t(k, v);
  const X = {
    on: true, id: 'exact-solids', t,
    /** The words for a refusal code of the kernel (krn-build.js, cc-nurbs, the smlib engine). */
    why(code, vars = {}) { const c = String(code || 'error'); return WHY.includes(c) ? t('why.' + c, vars) : t('why.other', { code: c }); },
  };
  X.surfaces = makeSurfaces(X);   // the Surfaces panel's solid commands through the kernel contract (surfaces.js)
  window.ccExactSolids = X;
  // the engines this add-on brings to the status bar's selector (the app's solid-engines.js)
  const mine = [{ id: 'exact', kind: 'solid', name: 'Exact Solids', icon: 'bi-circle-fill', addon: 'exact-solids' },   // i18n-ignore: product names
    { id: 'smlib', kind: 'solid', name: 'SMLib', icon: 'bi-circle-half', addon: 'exact-solids' }];   // i18n-ignore
  const list = (window.ccSolidEngines ||= []);
  list.push(...mine);
  window.dispatchEvent(new CustomEvent('cc-exact-solids', { detail: { on: true } }));
  // commands where the host has a command list: the two Surfaces commands the panel has no button for (its groups are fixed in nurbs-ui)
  const cmd = (key, fn) => { try { api.commands && api.commands.add && api.commands.add(key, fn, { label: t('cmd.' + key) }); } catch { /* a host without commands */ } };
  cmd('about', () => { try { api.status && api.status(t('status.on')); } catch { /* no status line */ } });
  cmd('chamfer', () => X.startSurfaces && X.startSurfaces('solid.chamfer_edges'));
  cmd('shell', () => X.startSurfaces && X.startSurfaces('solid.shell'));
  return () => {
    X.on = false;
    for (const e of mine) { const i = list.indexOf(e); if (i >= 0) list.splice(i, 1); }
    try { if (localStorage.getItem('cc.solid.engine') === 'mesh') localStorage.removeItem('cc.solid.engine'); } catch { /* no storage */ }   // switched on again, it is used again
    if (window.ccExactSolids === X) delete window.ccExactSolids;
    window.dispatchEvent(new CustomEvent('cc-exact-solids', { detail: { on: false } }));
  };
}
