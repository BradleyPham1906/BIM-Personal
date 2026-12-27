/* SPDX-License-Identifier: Apache-2.0 */
/**
 * export.js - result export (O4): CSV of nodes and fields, a legacy ASCII VTK surface with the fields, a binary STL of the shell (optionally warped).
 * All pure: they return strings or Uint8Arrays; the host saves them. Coordinates are written in mm, field values in display units.
 */
import { discover, display, autoScale } from './plotmath.js';
const num = (v) => (Number.isFinite(v) ? String(+v.toPrecision(9)) : '');
const fieldsOf = (result, shell, ids) => discover(result, shell).filter((f) => !ids || ids.includes(f.id));

export function toCsv(shell, result, ids) {
  const fs = fieldsOf(result, shell, ids).filter((f) => f.where === 'node'), nn = shell.nodes.length / 3;
  const disp = fs.map((f) => display(f));
  const head = ['node', 'x_mm', 'y_mm', 'z_mm', ...fs.map((f, i) => f.id + (disp[i].unit ? ' (' + disp[i].unit + ')' : ''))];
  const rows = [head.join(',')];
  for (let i = 0; i < nn; i++) rows.push([i, num(shell.nodes[3 * i] * 1e3), num(shell.nodes[3 * i + 1] * 1e3), num(shell.nodes[3 * i + 2] * 1e3), ...disp.map((d) => num(d.values[i]))].join(','));
  return rows.join('\n') + '\n';
}
export function toVtk(shell, result, ids, title = 'injection molding result') {
  const nn = shell.nodes.length / 3, nt = shell.tris.length / 3, L = ['# vtk DataFile Version 3.0', String(title).replace(/[\r\n]/g, ' ').slice(0, 200), 'ASCII', 'DATASET POLYDATA', 'POINTS ' + nn + ' double'];
  for (let i = 0; i < nn; i++) L.push([0, 1, 2].map((c) => num(shell.nodes[3 * i + c] * 1e3)).join(' '));
  L.push('POLYGONS ' + nt + ' ' + 4 * nt);
  for (let t = 0; t < nt; t++) L.push('3 ' + shell.tris[3 * t] + ' ' + shell.tris[3 * t + 1] + ' ' + shell.tris[3 * t + 2]);
  const fs = fieldsOf(result, shell, ids), safe = (id) => id.replace(/[^A-Za-z0-9_]/g, '_');
  const pf = fs.filter((f) => f.where === 'node'), cf = fs.filter((f) => f.where === 'tri');
  if (pf.length) { L.push('POINT_DATA ' + nn); for (const f of pf) { L.push('SCALARS ' + safe(f.id) + ' double 1', 'LOOKUP_TABLE default'); const d = display(f).values; for (let i = 0; i < nn; i++) L.push(num(d[i]) || '0'); } }
  if (cf.length) { L.push('CELL_DATA ' + nt); for (const f of cf) { L.push('SCALARS ' + safe(f.id) + ' double 1', 'LOOKUP_TABLE default'); const d = display(f).values; for (let t = 0; t < nt; t++) L.push(num(d[t]) || '0'); } }
  if (shell.thickness) { if (!cf.length) L.push('CELL_DATA ' + nt); L.push('SCALARS thickness_mm double 1', 'LOOKUP_TABLE default'); for (let t = 0; t < nt; t++) L.push(num(shell.thickness[t] * 1e3)); }
  return L.join('\n') + '\n';
}
/** Binary STL (mm). With warp = { disp (m, 3 per node), scale } the shape is drawn warped (scale null = automatic). */
export function toStl(shell, { disp = null, scale = null, name = 'molding' } = {}) {
  const nt = shell.tris.length / 3, buf = new ArrayBuffer(84 + 50 * nt), dv = new DataView(buf), X = shell.nodes;
  const hd = String(name).slice(0, 78); for (let i = 0; i < hd.length; i++) dv.setUint8(i, hd.charCodeAt(i) & 127);
  dv.setUint32(80, nt, true);
  let k = 1;
  if (disp) { let mx = [Infinity, -Infinity]; let size = 0; const mn = [Infinity, Infinity, Infinity], ma = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < X.length; i += 3) for (let c = 0; c < 3; c++) { mn[c] = Math.min(mn[c], X[i + c]); ma[c] = Math.max(ma[c], X[i + c]); } size = Math.hypot(ma[0] - mn[0], ma[1] - mn[1], ma[2] - mn[2]); void mx; k = scale !== null ? scale : autoScale(disp, size); }
  const P = (q, c) => (X[3 * q + c] + (disp ? k * disp[3 * q + c] : 0)) * 1e3;
  let o = 84;
  for (let t = 0; t < nt; t++) {
    const a = shell.tris[3 * t], b = shell.tris[3 * t + 1], c = shell.tris[3 * t + 2], u = [0, 1, 2].map((d) => P(b, d) - P(a, d)), v = [0, 1, 2].map((d) => P(c, d) - P(a, d));
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1;
    for (const x of n) { dv.setFloat32(o, x / l, true); o += 4; }
    for (const q of [a, b, c]) for (let d = 0; d < 3; d++) { dv.setFloat32(o, P(q, d), true); o += 4; }
    dv.setUint16(o, 0, true); o += 2;
  }
  return new Uint8Array(buf);
}
