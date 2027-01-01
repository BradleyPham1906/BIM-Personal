/* SPDX-License-Identifier: Apache-2.0 */
/**
 * export.js - result files (the machine program is written by program.js and post.js, not here). Pure; SI in, shop units out.
 *   schedulesCsv(result) -> CSV of the timeline · timelineJson(result) -> JSON
 *   vtk(sim) -> legacy ASCII VTK of the T2 mesh (mm) with its fields (SI)
 *   groovesDxf(result) -> DXF (R12 style, mm) with the groove outline of every grooved pass, side by side
 * sim.mesh.nodes is [x, y, ...] or [[x, y]] in m; sim.mesh.quads is [a, b, c, d, ...] or [[a, b, c, d]].
 */
import { STANDING } from './program.js';
const num = (v, k = 1) => (Number.isFinite(v) ? String(+(v * k).toPrecision(9)) : '');
const cell = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+([.,]\d+)?([eE][+-]?\d+)?$/.test(s)) s = "'" + s; return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };

const COLS = [
  ['i', (s) => s.i], ['kind', (s) => s.kind], ['station', (s) => s.station], ['op', (s) => s.op || ''], ['t0_s', (s) => num(s.t0)], ['dt_s', (s) => num(s.dt)],
  ['x_mm', (s) => num(s.x, 1e3)], ['a_deg', (s) => num(s.a)], ['gap_mm', (s) => num(s.gap, 1e3)], ['reduction', (s) => num(s.reduction)], ['phi', (s) => num(s.phi)], ['phi_rate_1_s', (s) => num(s.phiDot)],
  ['flow_stress_MPa', (s) => num(s.sigma, 1e-6)], ['force_kN', (s) => num(s.force, 1e-3)], ['torque_kNm', (s) => num(s.torque, 1e-3)], ['power_kW', (s) => num(s.power, 1e-3)],
  ['energy_kJ', (s) => num(s.energy, 1e-3)], ['blows', (s) => s.blows ?? ''], ['T_mean_C', (s) => num(s.T1 - 273.15)], ['T_surface_C', (s) => num(s.Tsurf - 273.15)], ['T_core_C', (s) => num(s.Tcore - 273.15)],
  ['length_mm', (s) => num(s.shape && s.shape.length, 1e3)], ['a_mm', (s) => num(s.shape && s.shape.a, 1e3)], ['b_mm', (s) => num(s.shape && s.shape.b, 1e3)], ['model', (s) => s.model || ''],
];
export function schedulesCsv(result) {
  const rows = [cell('# ' + STANDING), COLS.map((c) => c[0]).join(',')];
  for (const s of result.timeline || []) rows.push(COLS.map((c) => cell(c[1](s))).join(','));
  return rows.join('\n') + '\n';
}

export function timelineJson(result) {
  return JSON.stringify({ format: 'cadcraft-forge-timeline', version: 1, units: 'SI (temperatures in K, angles in degrees)', notice: STANDING,
    timeline: result.timeline || [], totalTime: result.totalTime ?? null, warnings: result.warnings || [] }, null, 1) + '\n';
}

const groups = (a, k) => {
  if (!a || !a.length) return [];
  if (typeof a[0] !== 'number') return Array.from(a, (p) => Array.from(p));
  const out = [];
  for (let i = 0; i < a.length; i += k) out.push(Array.from({ length: k }, (_, j) => a[i + j]));
  return out;
};
export function vtk(sim) {
  if (!sim || !sim.mesh) throw new Error('There is no finite element result to export.');
  const P = groups(sim.mesh.nodes, 2), Q = groups(sim.mesh.quads, 4);
  const L = ['# vtk DataFile Version 3.0', 'World BIM Platform Rolling and Forging T2 result. A prediction.', 'ASCII', 'DATASET UNSTRUCTURED_GRID', 'POINTS ' + P.length + ' double'];
  for (const p of P) L.push(num(p[0], 1e3) + ' ' + num(p[1], 1e3) + ' 0');
  L.push('CELLS ' + Q.length + ' ' + 5 * Q.length);
  for (const q of Q) L.push('4 ' + q.join(' '));
  L.push('CELL_TYPES ' + Q.length, ...Q.map(() => '9'));
  const fields = Object.entries(sim.fields || {}).filter(([, v]) => v && v.length);
  for (const [head, count] of [['POINT_DATA', P.length], ['CELL_DATA', Q.length]]) {
    const mine = fields.filter(([, v]) => v.length === count && (head === 'CELL_DATA' || count !== Q.length));
    if (!mine.length) continue;
    L.push(head + ' ' + count);
    for (const [id, v] of mine) L.push('SCALARS ' + id.replace(/[^A-Za-z0-9_]/g, '_') + ' double 1', 'LOOKUP_TABLE default', ...Array.from(v, (x) => num(x) || '0'));
  }
  return L.join('\n') + '\n';
}

/** Outline of one groove in mm, centred: its own profile if the pass carries one, else drawn from kind, width, height and gap. */
function outline(step) {
  const g = step.groove && typeof step.groove === 'object' ? step.groove : {};
  const profile = step.profile || g.profile;
  if (profile && profile.length > 2) return profile.map(([x, y]) => [x * 1e3, y * 1e3]);
  const kind = g.kind || step.groove, sh = step.shape || {};
  const w = (g.w || sh.a) * 1e3, h = (g.h || sh.b) * 1e3;
  if (!kind || kind === 'flat' || !(w > 0 && h > 0)) return null;
  if (kind === 'round' || kind === 'oval') return Array.from({ length: 64 }, (_, k) => [(w / 2) * Math.cos((2 * Math.PI * k) / 64), (h / 2) * Math.sin((2 * Math.PI * k) / 64)]);
  if (kind === 'diamond') return [[w / 2, 0], [0, h / 2], [-w / 2, 0], [0, -h / 2]];
  return [[w / 2, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2], [w / 2, -h / 2]];
}
export function groovesDxf(result) {
  const passes = [...((result.rolling && result.rolling.passes) || []), ...((result.reducer && result.reducer.passes) || [])];
  const L = ['999', 'World BIM Platform Rolling and Forging groove outlines, mm. ' + STANDING, '0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES'];
  let x = 0;
  passes.forEach((s, n) => {
    const pts = outline(s);
    if (!pts) return;
    const xs = pts.map((p) => p[0]), lo = Math.min(...xs), hi = Math.max(...xs), dx = x - lo, layer = 'PASS_' + (n + 1);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      L.push('0', 'LINE', '8', layer, '10', num(a[0] + dx), '20', num(a[1]), '30', '0', '11', num(b[0] + dx), '21', num(b[1]), '31', '0');
    }
    x += hi - lo + 20;
  });
  L.push('0', 'ENDSEC', '0', 'EOF');
  return L.join('\n') + '\n';
}
