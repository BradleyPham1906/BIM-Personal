/* SPDX-License-Identifier: Apache-2.0 */
/**
 * twin-3d.js — FX.1356: the process twin over the 3D model. Arrows along each pipe run in the direction the simulation moves the flow (a short
 * bar where nothing flows) and one label per line with its flow and its instruments' values. Flat cells for api.model.zoneCells; no DOM.
 *
 *   flowCells(structure, { flows, alarms, values, fields }, runs) → { levels: Map storey → [{ color, pts, label? }], arrows, labels }
 *     runs: [{ guid, storey, points [[x, y, z]] (level plan mm), reverse }]   reverse = the run was drawn from the line's far end
 */
const FLOW = '#1f6fd6', STILL = '#8a9099', ALARM = '#c82828';
const sub = (a, b) => a.map((v, i) => v - b[i]), len = (a) => Math.hypot(...a);
const at = (a, d, s) => a.map((v, i) => v + d[i] * s);

/** The run is drawn from the far end when its last point is nearer the line's `from` nozzle than its first. */
export function drawnReversed(points, fromP, toP) {
  if (!points || points.length < 2) return false;
  const a = points[0], b = points[points.length - 1];
  if (fromP) return len(sub(b, fromP)) < len(sub(a, fromP));
  if (toP) return len(sub(a, toP)) < len(sub(b, toP));
  return false;
}

export function flowCells(S, { flows = {}, alarms = {}, values = {}, fields = {} } = {}, runs = [], { spacing = 1500, size = 500, lift = 200 } = {}) {
  const levels = new Map(), byRun = new Map(runs.map((r) => [r.guid, r]));
  let arrows = 0, labels = 0;
  for (const line of S.lines || []) {
    const run = byRun.get(line.run);
    if (!run || !run.storey || (run.points || []).length < 2) continue;
    const cells = levels.get(run.storey) || [];
    levels.set(run.storey, cells);
    const f = flows[line.number] || { q: 0, dir: 0 }, on = !!f.dir;
    const pts = !!run.reverse !== f.dir < 0 ? run.points.slice().reverse() : run.points;   // tail to head along the flow
    const inst = (S.items || []).filter((i) => i.cls === 'instrument' && i.line === line.id);
    const bad = !!alarms[line.number] || (S.items || []).some((i) => i.line === line.id && alarms[i.tag]);
    const color = bad ? ALARM : on ? FLOW : STILL;
    let total = 0; for (let i = 1; i < pts.length; i++) total += len(sub(pts[i], pts[i - 1]));
    for (let i = 1; i < pts.length; i++) {
      const L = len(sub(pts[i], pts[i - 1])); if (L < size) continue;
      const d = sub(pts[i], pts[i - 1]).map((v) => v / L);
      // across the pipe, level with the floor (a riser takes x)
      const h = Math.hypot(d[0], d[1]), side = h > 1e-6 ? [-d[1] / h, d[0] / h, 0] : [1, 0, 0];
      const n = Math.max(1, Math.floor(L / spacing));
      for (let k = 0; k < n; k++) {
        const c = at(pts[i - 1], d, (L * (k + 0.5)) / n); c[2] += lift;
        const tip = at(c, d, size / 2), back = at(c, d, -size / 2), w = size * 0.4;
        cells.push(on ? { color, pts: [tip, at(back, side, w), c, at(back, side, -w)] }
          : { color, pts: [at(tip, side, size * 0.08), at(back, side, size * 0.08), at(back, side, -size * 0.08), at(tip, side, -size * 0.08)] });
        arrows++;
      }
    }
    // the label at the middle of the run's length
    let left = total / 2, mid = pts[0];
    for (let i = 1; i < pts.length; i++) { const L = len(sub(pts[i], pts[i - 1])); if (left <= L) { mid = at(pts[i - 1], sub(pts[i], pts[i - 1]), L ? left / L : 0); break; } left -= L; }
    const read = inst.map((i) => (values[i.tag] === undefined ? '' : i.tag + ' ' + values[i.tag] + (fields[i.tag]?.unit ? ' ' + fields[i.tag].unit : ''))).filter(Boolean);
    const label = [line.number, (Math.round(f.q * 10) / 10) + ' m3/h', ...read].join('  ');
    cells.push({ color, label, pts: [0, 1, 2, 3].map(() => [mid[0], mid[1], mid[2] + lift]) });
    labels++;
  }
  return { levels, arrows, labels };
}
