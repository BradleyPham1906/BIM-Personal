/* SPDX-License-Identifier: Apache-2.0 */
/**
 * report.js - the report as one self-contained HTML page (print to PDF): inputs, volume balance, schedules, machine checks, simulation
 * pictures, cost, warnings and the list of models with what each was checked against. No script; every value escaped. DOM-free.
 *   buildReport({ t, part, setup, job, result, now }) -> html · curveSvg({ x, y }, { title, xLabel, yLabel }) -> svg · meshSvg(sim, field) -> svg
 */
import { metrics } from './study.js';

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fin = (v) => typeof v === 'number' && Number.isFinite(v);
export const n = (v, k = 1, d = 1) => (fin(v) ? String(+(v * k).toFixed(d)) : '-');
export const degC = (v, d = 0) => (fin(v) ? String(+(v - 273.15).toFixed(d)) : '-');
const RAMP = ['#313695', '#4575b4', '#74add1', '#abd9e9', '#fee090', '#fdae61', '#f46d43', '#a50026'];

export function curveSvg(curve, { title = '', xLabel = '', yLabel = '' } = {}) {
  const x = curve.x || [], y = curve.y || [], W = 320, H = 180, L = 46, B = 28, T = 18, R = 8;
  if (x.length < 2) return '';
  const x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(0, ...y), y1 = Math.max(...y);
  const px = (v) => L + (W - L - R) * (x1 > x0 ? (v - x0) / (x1 - x0) : 0), py = (v) => H - B - (H - B - T) * (y1 > y0 ? (v - y0) / (y1 - y0) : 0);
  const pts = x.map((v, i) => px(v).toFixed(1) + ',' + py(y[i]).toFixed(1)).join(' ');
  const tx = (X, Y, s, anchor = 'middle') => '<text x="' + X + '" y="' + Y + '" text-anchor="' + anchor + '" font-size="10" fill="currentColor">' + esc(s) + '</text>';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(title) + '" width="' + W + '">' + tx(W / 2, 11, title) +
    '<path d="M' + L + ' ' + T + 'V' + (H - B) + 'H' + (W - R) + '" fill="none" stroke="currentColor"/><polyline points="' + pts + '" fill="none" stroke="currentColor" stroke-width="2"/>' +
    tx(L - 3, T + 8, +y1.toPrecision(3), 'end') + tx(L - 3, H - B, +y0.toPrecision(3), 'end') + tx(L, H - B + 11, +x0.toPrecision(3)) + tx(W - R, H - B + 11, +x1.toPrecision(3), 'end') +
    tx((L + W - R) / 2, H - 4, xLabel) + tx(L - 3, (T + H - B) / 2, yLabel, 'end') + '</svg>';
}
/** The finite element quarter mesh with one field per element as color bands. */
const GRAY = ['#1a1a1a', '#333333', '#4d4d4d', '#666666', '#808080', '#999999', '#b3b3b3', '#d9d9d9'];
export function meshSvg(sim, field = 'strain', { bands = 8, lo = null, hi = null, scheme = 'heat' } = {}) {
  if (!sim || !sim.mesh || !sim.fields || !sim.fields[field]) return null;
  const P = sim.mesh.nodes, Q = sim.mesh.quads, v = sim.fields[field], perEl = v.length === Q.length;
  const vals = perEl ? v : Q.map((q) => q.reduce((s, i) => s + v[i], 0) / q.length);
  const a = fin(lo) ? lo : Math.min(...vals), b = fin(hi) ? hi : Math.max(...vals);
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const W = 300, sc = (W - 10) / Math.max(x1 - x0, y1 - y0 || 1), H = Math.ceil((y1 - y0) * sc) + 10;
  const pt = (i) => (5 + (P[i][0] - x0) * sc).toFixed(2) + ',' + (H - 5 - (P[i][1] - y0) * sc).toFixed(2);
  const k = Math.max(2, Math.min(bands, RAMP.length)), ramp = scheme === 'gray' ? GRAY : RAMP;
  const polys = Q.map((q, e) => { const band = b > a ? Math.min(k - 1, Math.max(0, Math.floor((vals[e] - a) / (b - a) * k))) : 0; const c = ramp[Math.round(band * (ramp.length - 1) / (k - 1))]; return '<polygon points="' + q.map(pt).join(' ') + '" fill="' + c + '" stroke="' + c + '"/>'; });
  return { svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" role="img" aria-label="' + esc(field) + '">' + polys.join('') + '</svg>', lo: a, hi: b, colors: Array.from({ length: k }, (_, i) => ramp[Math.round(i * (ramp.length - 1) / (k - 1))]) };
}
export const MODEL_ROWS = ['slab', 'thermal', 'fem', 'volume', 'flow', 'machine'];

export function buildReport({ t, part = {}, setup, job, result, now = '' }) {
  const table = (head, rows) => '<table><thead><tr>' + head.map((h) => '<th>' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + rows.map((r) => '<tr>' + r.map((c) => '<td>' + esc(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
  const h2 = (k) => '<h2>' + esc(t(k)) + '</h2>';
  const wording = (w) => { const k = 'w.' + w.code, s = t(k, { text: w.text, ...w.vars }); return s && s !== k ? s : w.text; };
  const st = result.stock || {}, m = metrics(result), tl = result.timeline || [];
  const out = ['<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' + esc(t('report.title') + ': ' + (part.name || '')) + '</title><style>body{font:12px sans-serif;margin:16px}table{border-collapse:collapse;margin:0 0 12px}th,td{border:1px solid;padding:2px 6px;text-align:left}h1{font-size:18px}h2{font-size:14px}thead{display:table-header-group}tr{break-inside:avoid}</style></head><body>'];
  out.push('<h1>' + esc(t('report.title') + ': ' + (part.name || t('report.part'))) + '</h1><p><b>' + esc(t('note.standing')) + '</b></p><p>' + esc(t('note.verify')) + '</p>');
  if (now) out.push('<p>' + esc(t('report.made', { when: now })) + '</p>');
  out.push(h2('report.inputs') + table([t('col.item'), t('col.value')], [
    [t('setup.route'), t('route.' + setup.route.kind)], [t('setup.preform'), t('preform.' + setup.route.preform)], [t('setup.material'), job.material.name + ' (' + t('material.typical') + ')'],
    [t('heat.startT'), degC(job.heat.startT) + ' C'], [t('heat.finishT'), degC(job.heat.finishT) + ' C'], [t('machine.kind'), t('machine.' + job.forging.machine.kind) + ', ' + n(job.forging.machine.force, 1e-3, 0) + ' kN'], [t('heat.furnace'), t('furnace.' + job.heat.furnace.kind)]]));
  out.push(h2('report.balance') + table([t('col.item'), t('col.volume'), t('col.rule')], (st.rows || []).map((r) => [t('stock.row.' + r.id), n(r.volume, 1e6, 2), r.rule])));
  const b = st.billet || {};
  out.push(table([t('col.billet'), t('col.cut_length'), t('col.mass'), t('col.pieces'), t('col.yield')], [[n(b.a, 1e3) + ' x ' + n(b.b, 1e3) + ' mm', n(st.cutLength, 1e3), n(st.mass, 1, 3), st.bar ? st.bar.pieces : '-', st.bar ? n(st.bar.yield, 100) : '-']]));
  const passes = tl.filter((s) => s.kind === 'pass'), hits = tl.filter((s) => s.kind === 'hit');
  const checks = (s) => Object.entries(s.check || {}).filter(([, v]) => v === 'over').map(([k]) => t('check.' + k)).join(', ') || t('check.ok');
  if (passes.length) out.push(h2('report.passes') + table(['#', t('col.gap'), t('col.force'), t('col.torque'), t('col.power'), t('col.temp'), t('col.check')], passes.map((s) => [s.i, n(s.gap, 1e3, 2), n(s.force, 1e-3, 0), n(s.torque, 1e-3, 1), n(s.power, 1e-3, 0), degC(s.T1), checks(s)])));
  if (hits.length) out.push(h2('report.hits') + table(['#', t('col.op'), t('col.gap'), t('col.force'), t('col.energy'), t('col.blows'), t('col.temp'), t('col.check')], hits.map((s) => [s.i, t('op.' + s.op), n(s.gap, 1e3, 2), n(s.force, 1e-3, 0), n(s.energy, 1e-3, 2), s.blows ?? '', degC(s.T1), checks(s)])));
  const cd = result.forging && result.forging.summary && result.forging.summary.closedDie;
  if (cd) out.push('<p>' + esc(t('results.closed_die', { slab: n(cd.slab, 1e-3, 0), lo: n(cd.factorLo, 1e-3, 0), hi: n(cd.factorHi, 1e-3, 0) })) + '</p>');
  if (result.thermal) out.push(h2('report.heat') + curveSvg({ x: result.thermal.t, y: result.thermal.Tmean.map((v) => v - 273.15) }, { title: t('curve.temperature'), xLabel: 's', yLabel: 'C' }) + curveSvg({ x: result.thermal.t, y: result.thermal.Tsurf.map((v) => v - 273.15) }, { title: t('curve.surface'), xLabel: 's', yLabel: 'C' }));
  const sim = result.sim;
  if (sim) {
    out.push(h2('report.sim') + '<p>' + esc(t('sim.badge_t2')) + '</p>');
    if (sim.stopped) out.push('<p><b>' + esc(t('sim.stopped.' + sim.stopped, { percent: n(sim.reduction, 100) })) + '</b></p>');
    if (sim.deep) out.push('<p>' + esc(t('sim.upper')) + '</p>');
    const pic = meshSvg(sim, 'strain');
    if (pic) out.push('<p>' + esc(t('field.strain')) + ' ' + n(pic.lo, 1, 2) + ' - ' + n(pic.hi, 1, 2) + '</p>' + pic.svg);
    if (sim.curve) out.push(curveSvg({ x: sim.curve.stroke.map((v) => v * 1e3), y: sim.curve.force.map((v) => v * 1e-3) }, { title: t('curve.force_stroke'), xLabel: 'mm', yLabel: 'kN' }));
    if (sim.t2Force) out.push('<p>' + esc(t('sim.compare', { t1: n(sim.t1Force, 1e-3, 0), t2: n(sim.t2Force, 1e-3, 0) })) + '</p>');
  }
  if (result.cost) out.push(h2('report.cost') + table([t('col.item'), t('col.value')], result.cost.rows.map((r) => [t('cost.row.' + r.id), n(r.value, 1, 3) + ' ' + r.unit])) + '<p>' + esc(t('cost.note')) + '</p>');
  out.push(h2('report.warnings') + (result.warnings.length ? '<ul>' + result.warnings.map((w) => '<li>' + esc(wording(w) + (w.vars && w.vars.count > 1 ? ' (x' + w.vars.count + ')' : '')) + '</li>').join('') + '</ul>' : '<p>' + esc(t('results.no_warnings')) + '</p>'));
  out.push(h2('report.models') + table([t('col.model'), t('col.checked')], MODEL_ROWS.map((r) => [t('model.' + r + '.name'), t('model.' + r + '.checked')])));
  out.push('<p>' + esc(t('report.totals', { time: n(m.time, 1 / 60, 0) })) + '</p><p><b>' + esc(t('note.standing')) + '</b></p></body></html>');
  return out.join('\n');
}
