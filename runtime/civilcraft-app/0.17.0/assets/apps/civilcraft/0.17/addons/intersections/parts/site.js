/* SPDX-License-Identifier: Apache-2.0 */
/**
 * parts/site.js — draws a shape that is not made of road edges and curb returns only: paths with a profile of their own, one outline, islands. No DOM.
 *   site(tx, t, def, { k, plan }) → {
 *     u (meters → drawing units), step
 *     path(role, name, pis, z(p, s), { on, member }) → { id, pts [{x,y,z}] }   a path (an ordinary generated line); z null in a plan-only drawing.
 *                                                    Its own profile governs: one changed by hand moves the surface with it
 *     beside(role, pis, o, sec, kind)     gutter, curb and sidewalk lines o = +1 to the right, -1 to the left of a path (drawn in plan)
 *     line(role, name, pts)               a breakline in the surface                    island(role, name, pts, z)  cut out of the surface
 *     member(m)                           any other line of the corridor
 *     finish({ outline, about, uses, clip })  the corridor on that outline, its template, its cuts and the definition }
 */
import { trace, shift } from './path.js';
export function site(tx, t, def, { k, plan }) {
  const u = (v) => v / k, step = u(3), members = [], holes = [], stn = def.show?.stations === true, show = def.show?.offsets !== false, name = def.name;
  const S = {
    u, step, plan,
    path(role, label, pis, z, { on = true, member = 'plan' } = {}) {
      const T = trace(pis, step), vt = [];
      if (T.length < 2) return null;
      if (!plan && z) for (const p of T) { const h = z(p, p.s); if (h === null) break; if (!vt.length || p.s - vt[vt.length - 1].sta > 1e-5) vt.push({ sta: p.s, z: h }); }
      const id = tx.path(role, { name: label, pis, ...(vt.length > 1 ? { vt } : {}), on, stn }), L = vt.length > 1 ? tx.line(id) : null;
      members.push({ kind: 'curve', id, ...(member === 'plan' ? { plan: true } : {}) });
      return { id, pts: T.map((p) => ({ x: p.x, y: p.y, z: L ? L.elevationAt(Math.min(L.end, Math.max(L.start, L.start + p.s))) : 0 })), length: T[T.length - 1].s };
    },
    beside(role, pis, o, sec) {
      let d = 0;
      for (const w of ['gutter', 'curb', 'walk']) {
        if (!(sec[w] > 0)) continue;
        d += sec[w]; const q = shift(pis, o * d);
        if (!q) { tx.note(t('note.tight', { what: t('f.' + w) })); continue; }
        S.path(w + ':' + role, t('n.beside', { name, what: t('f.' + w), part: role }), q, null, { on: show });
      }
    },
    line(role, label, pts) { const id = tx.featureLine(role, { name: label, pts: pts.map((p) => ({ x: p.x, y: p.y, z: plan ? 0 : p.z })) }); members.push({ kind: 'line', id }); return id; },
    member: (m) => members.push(m),
    island(role, label, pts, z = null) { holes.push({ role, label, pts: pts.map((p) => ({ ...p, ...(z && !plan ? { z: z(p) } : {}) })) }); },
    finish({ outline, about = {}, uses = def.roads, clip = def.roads }) {
      const pts = outline.filter((p, i, A) => { const q = A[(i + 1) % A.length]; return Math.hypot(p.x - q.x, p.y - q.y) > 1e-4; }).map((p) => ({ x: p.x, y: p.y, z: plan ? 0 : p.z }));
      const id = tx.featureLine('outline', { name: t('n.outline', { name }), closed: true, pts });
      tx.corridor({ name, boundary: id, members: [{ kind: 'line', id }, ...members], plan, about: { type: def.type, vehicle: def.vehicle || '', ...about } });
      for (const h of holes) if (!tx.island(h.role, { name: h.label, pts: h.pts })) tx.note(t('note.island', { name: h.label }));
      const drawn = drawnIslands(tx, t, def);
      if (!plan && def.template) tx.terrainTemplate({ name, tpl: def.template });
      if (!plan && def.clip) tx.clip({ name, alignments: clip });
      tx.define(def, [...uses, ...drawn]);
    },
  };
  return S;
}
/** Closed lines of the drawing the person chose as islands: a copy is laid on the surface and cut out. → their ids, so a change of one builds again. */
export function drawnIslands(tx, t, def) {
  const out = [];
  for (const id of def.islands || []) {
    const c = tx.closedLine(id);
    if (!c) { tx.note(t('note.island.gone', { id })); continue; }
    out.push(id);
    if (!tx.island('island:' + id, { name: t('n.island', { name: def.name, n: c.name }), pts: c.pts.slice(0, -1) })) tx.note(t('note.island', { name: c.name }));
  }
  return out;
}
/** What the panel, the checks and the labels read of a type with its own drawing. */
export const outValue = (ways, o) => ({ own: true, angle: 0, zones: [], facts: [], traffic: o.traffic, at: o.at, plan: o.plan, main: o.main,
  approaches: ways.map(({ a, W, reach, stop = 0, half = { l: 0, r: 0 }, section }) => { const p = W.at(0); return { key: a.key, name: W.L.name, sta: W.sta(0), bearing: Math.atan2(p.uy, p.ux), ux: p.ux, uy: p.uy, reach, stop, line: W.line, dir: W.dir, lanes: a.lanes, section, half }; }), ...o.more });
export const sectionOf = (a, k) => Object.fromEntries(Object.entries(a.section).map(([q, v]) => [q, q === 'slope' ? v : v / k]));
