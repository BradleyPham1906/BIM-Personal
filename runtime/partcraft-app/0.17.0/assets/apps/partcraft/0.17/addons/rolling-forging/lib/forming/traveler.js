/* SPDX-License-Identifier: Apache-2.0 */
/**
 * traveler.js - the shop traveler as one self-contained HTML page (print to PDF). No script, every value escaped.
 *   buildTraveler({ part, job, result, program?, now?, t? }) -> html
 * Lang keys `traveler.<name>` are used when t() knows them; otherwise the English text here.
 */
import { STANDING } from './program.js';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const n = (v, k = 1, d = 1) => (Number.isFinite(v) ? String(+(v * k).toFixed(d)) : '');
const C = (v, d = 0) => (Number.isFinite(v) ? String(+(v - 273.15).toFixed(d)) : '');

export function buildTraveler({ part, job = {}, result = {}, program = null, now = '', t = null } = {}) {
  const L = (key, en) => { const v = t ? t('traveler.' + key) : null; return esc(v && v !== 'traveler.' + key ? v : en); };
  const table = (head, rows) => '<table><thead><tr>' + head.map((h) => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' +
    rows.map((r) => '<tr>' + r.map((c) => '<td>' + c + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
  const sign = '<span class="box"></span>';
  const name = typeof part === 'string' ? part : (part && part.name) || (program && program.part) || 'part';
  const tl = result.timeline || [], st = result.stock || {}, b = st.billet || {}, bar = st.bar || {};
  const press = (job.forging && job.forging.machine) || {};
  const over = (s) => (Object.values(s.check || {}).includes('over') ? ' <b>' + L('over', 'OVER LIMIT') + '</b>' : '');
  const out = [];
  out.push('<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' + L('title', 'Traveler') + ': ' + esc(name) + '</title><style>' +
    'body{font:12px sans-serif;margin:16px}table{border-collapse:collapse;width:100%;margin:0 0 12px}th,td{border:1px solid;padding:3px 6px;text-align:left}' +
    'h1{font-size:18px}h2{font-size:14px}.box{display:inline-block;width:70px;height:16px}thead{display:table-header-group}tr{break-inside:avoid}</style></head><body>');
  out.push('<h1>' + L('title', 'Traveler') + ': ' + esc(name) + '</h1>');
  out.push('<p><b>' + esc(STANDING) + '</b></p>');
  out.push('<p>' + L('material', 'Material') + ': ' + esc((job.material && job.material.name) || '') + ' (' + L('typical', 'typical values') + ')' +
    (now ? ' · ' + L('printed', 'Printed') + ': ' + esc(now) : '') + '<br>' + L('press', 'Press') + ': ' + esc(press.kind || '') + ' ' + n(press.force, 1e-3, 0) + ' kN</p>');
  out.push('<h2>' + L('stock', 'Stock and cut list') + '</h2>');
  out.push(table([L('item', 'Item'), L('volume', 'Volume, cm3'), L('rule', 'Rule')], (st.rows || []).map((r) => [esc(r.id), n(r.volume, 1e6, 2), esc([r.rule, r.note].filter(Boolean).join(' '))])));
  out.push(table([L('billet', 'Billet'), L('cutLength', 'Cut length, mm'), L('mass', 'Mass, kg'), L('pieces', 'Pieces per bar'), L('remnant', 'Remnant, mm'), L('sign', 'Cut by')],
    [[esc(b.kind || '') + ' ' + n(b.a, 1e3) + ' x ' + n(b.b, 1e3) + ' mm', n(st.cutLength, 1e3), n(st.mass, 1, 3), esc(bar.pieces ?? ''), n(bar.remnant, 1e3), sign]]));
  out.push('<h2>' + L('heat', 'Heat plan') + '</h2>');
  out.push(table(['#', L('op', 'Step'), L('target', 'Temperature, °C'), L('time', 'Time, s'), L('soak', 'Soak, s'), L('sign', 'Sign')],
    tl.filter((s) => s.kind === 'heat' || s.kind === 'reheat').map((s) => [esc(s.i), L(s.kind, s.kind), C(job.heat && job.heat.startT), n(s.dt, 1, 0), n(s.soak, 1, 0), sign])));
  out.push('<h2>' + L('passes', 'Pass table') + '</h2>');
  out.push(table(['#', L('groove', 'Groove'), L('gap', 'Gap, mm'), L('turn', 'Turn, deg'), L('force', 'Force, kN'), L('temp', 'Temperature, °C'), L('sign', 'Sign')],
    tl.filter((s) => s.kind === 'pass').map((s) => [esc(s.i), esc(s.groove && typeof s.groove === 'object' ? s.groove.kind : s.groove || ''), n(s.gap, 1e3, 2), n(s.turn, 1, 0), n(s.force, 1e-3, 0) + over(s), C(s.T1), sign])));
  out.push('<h2>' + L('hits', 'Hit table') + '</h2>');
  out.push(table(['#', L('op', 'Step'), L('feed', 'Feed, mm'), L('angle', 'Angle, deg'), L('gap', 'Gap, mm'), L('force', 'Force, kN'), L('energy', 'Energy, kJ'), L('blows', 'Blows'), L('temp', 'Temperature, °C'), L('sign', 'Sign')],
    tl.filter((s) => s.kind === 'hit').map((s) => [esc(s.i), esc(s.op || 'hit'), n(s.x, 1e3), n(s.a, 1, 0), n(s.gap, 1e3, 2), n(s.force, 1e-3, 0) + over(s), n(s.energy, 1e-3, 2), esc(s.blows ?? ''), C(s.T1), sign])));
  out.push('<h2>' + L('downstream', 'Downstream steps') + '</h2>');
  out.push(table(['#', L('op', 'Step'), L('text', 'Instruction'), L('minutes', 'Minutes'), L('done', 'Done'), L('sign', 'Sign')],
    (job.finish || []).map((f, i) => [String(i + 1), L('kind.' + f.kind, f.kind), esc(f.text), n(f.minutes, 1, 1), sign, sign])));
  const w = result.warnings || [];
  if (w.length) out.push('<h2>' + L('warnings', 'Warnings') + '</h2><ul>' + w.map((x) => '<li>' + esc(x.text || x.code) + '</li>').join('') + '</ul>');
  out.push('<p>' + esc(STANDING) + '</p></body></html>');
  return out.join('\n');
}
