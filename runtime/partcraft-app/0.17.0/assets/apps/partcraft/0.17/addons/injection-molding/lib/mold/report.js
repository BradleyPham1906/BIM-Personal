/* SPDX-License-Identifier: Apache-2.0 */
/**
 * report.js - the report wizard (O2): a self-contained HTML report (part, settings, results, warnings, plots as SVG) and the same content as a PDF
 * written by our own small PDF writer (Helvetica, vector contour, no libraries). Both carry the verification note and "your molder reviews before
 * cutting steel". buildReport(ctx) -> { html, pdf: Uint8Array, sections }.   ctx = { t, part, setup, material, shell, result, fields: [ids], now }
 */
import { discover, contour, display, rangeOf, colorAt, fillProgress, curveSvg, curvesOf } from './plotmath.js';
import { keyRows, phaseRows, inputRows, problemRows, word } from './summary.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const REPORT_FIELDS = ['fill.frontTime', 'fill.pressure', 'fill.temp', 'warp.mag', 'cool.wallTop', 'sink.depth'];

/** Project the shell on its two widest axes and draw each triangle in the value's color: a flat picture of a field. */
export function contourSvg(shell, field, { scheme = 'rainbow', w = 320, h = 220, max = 20000 } = {}) {
  const d = display(field), r = rangeOf(d.values); if (!r) return null;
  const X = shell.nodes, mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < X.length; i += 3) for (let c = 0; c < 3; c++) { mn[c] = Math.min(mn[c], X[i + c]); mx[c] = Math.max(mx[c], X[i + c]); }
  const ext = [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]], ax = [0, 1, 2].sort((a, b) => ext[a] - ext[b]).slice(1).sort(), [u, v] = ax;
  const s = Math.min((w - 8) / (ext[u] || 1), (h - 8) / (ext[v] || 1)), nt = shell.tris.length / 3, step = Math.max(1, Math.ceil(nt / max));
  const P = (q) => [4 + (X[3 * q + u] - mn[u]) * s, h - 4 - (X[3 * q + v] - mn[v]) * s];
  const tv = (t) => (field.where === 'tri' ? d.values[t] : (d.values[shell.tris[3 * t]] + d.values[shell.tris[3 * t + 1]] + d.values[shell.tris[3 * t + 2]]) / 3);
  const polys = [];
  for (let t = 0; t < nt; t += step) {
    const p = [0, 1, 2].map((k) => P(shell.tris[3 * t + k]));
    polys.push('<polygon points="' + p.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ') + '" fill="' + colorAt(scheme, (tv(t) - r.lo) / (r.hi - r.lo)) + '" stroke="none"/>');
  }
  return { svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">' + polys.join('') + '</svg>', lo: r.lo, hi: r.hi, unit: d.unit, polys: step === 1 ? nt : Math.ceil(nt / step) };
}
const table = (rows) => '<table>' + rows.map((r) => '<tr><td>' + esc(r.k) + '</td><td>' + esc(r.v) + (r.unit ? ' ' + esc(r.unit) : '') + '</td></tr>').join('') + '</table>';

export function buildReport(ctx) {
  const t = ctx.t || ((k) => k), now = ctx.now || new Date().toISOString(), W = (k, f) => word(t, k, f);
  const { setup, result, shell, material } = ctx, name = (ctx.part && ctx.part.name) || '';
  const sections = [];
  sections.push({ id: 'verify', title: W('rep.verify', 'Verification and review'), text: [t('note.verify'), t('note.molder'), ...(result.degrade ? [t('bio.honest')] : [])] });
  sections.push({ id: 'inputs', title: W('rep.inputs', 'Part and settings'), rows: inputRows(setup, material, t) });
  sections.push({ id: 'key', title: W('rep.key', 'Key results'), rows: keyRows(result, t) });
  for (const p of phaseRows(result, t)) sections.push({ id: 'phase-' + p.phase, title: W('rep.phase.' + p.phase, p.phase), rows: p.rows });
  const probs = problemRows(result);
  sections.push({ id: 'warnings', title: W('rep.warnings', 'Warnings and defects'), text: probs.length ? probs.map((x) => '[' + x.severity + '] ' + x.text + (x.count > 1 ? ' (x' + x.count + ')' : '')) : [W('rep.none', 'None.')] });
  const fields = discover(result, shell), want = (ctx.fields && ctx.fields.length ? ctx.fields : REPORT_FIELDS), pics = [], curves = [];
  if (shell) {
    for (const id of want) { const f = fields.find((q) => q.id === id); if (f) { const c = contourSvg(shell, f, { scheme: (setup.plot && setup.plot.scheme) || 'rainbow' }); if (c) pics.push({ id, ...c, field: f }); } }
    const ft = fields.find((q) => q.id === 'fill.frontTime');
    if (ft && ft.where === 'node' && shell.area) curves.push(fillProgress(shell, ft.values));
  }
  curves.push(...curvesOf(result));
  const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' + esc(W('rep.title', 'Injection molding report') + (name ? ' - ' + name : '')) + '</title>'
    + '<style>body{font:14px/1.45 system-ui,Arial,sans-serif;max-width:860px;margin:2rem auto;padding:0 1rem;color:#1a1a1a}h1{font-size:1.5rem}h2{font-size:1.1rem;margin-top:1.6rem;border-bottom:1px solid #ccc}table{border-collapse:collapse;width:100%}td{padding:.15rem .4rem;border-bottom:1px solid #eee}td:last-child{text-align:right}.fig{display:inline-block;margin:.4rem;vertical-align:top}.note{background:#fff7e0;border:1px solid #e3c36a;padding:.5rem .8rem}</style></head><body>'
    + '<h1>' + esc(W('rep.title', 'Injection molding report')) + (name ? ' - ' + esc(name) : '') + '</h1><p>' + esc(now) + '</p>'
    + sections.map((s) => '<h2>' + esc(s.title) + '</h2>' + (s.rows ? table(s.rows) : '') + (s.text ? s.text.map((x) => '<p' + (s.id === 'verify' ? ' class="note"' : '') + '>' + esc(x) + '</p>').join('') : '')).join('')
    + (pics.length ? '<h2>' + esc(W('rep.plots', 'Result plots')) + '</h2>' + pics.map((p) => '<div class="fig">' + p.svg + '<br>' + esc(W('fld.' + p.id, p.id)) + ': ' + esc(String(+p.lo.toPrecision(4))) + ' to ' + esc(String(+p.hi.toPrecision(4))) + ' ' + esc(p.unit) + '</div>').join('') : '')
    + (curves.length ? '<h2>' + esc(W('rep.curves', 'Curves')) + '</h2>' + curves.map((c) => '<div class="fig">' + curveSvg(c) + '<br>' + esc(c.id) + '</div>').join('') : '')
    + '<p>' + esc(t('note.liability')) + '</p></body></html>';
  const pdf = buildPdf({ title: W('rep.title', 'Injection molding report') + (name ? ' - ' + name : ''), now, sections, pics, shell, scheme: (setup.plot && setup.plot.scheme) || 'rainbow', foot: t('note.liability') });
  return { html, pdf, sections };
}

// ----------------------------------------------------------------------------------------------- the PDF writer (A4, Helvetica)
const winAnsi = (s) => String(s).replace(/[^\x20-\x7e]/g, (c) => ({ '\u00b0': '\\260', '\u00b2': '\\262', '\u00b3': '\\263', '\u00b5': '\\265', '\u00b1': '\\261' }[c] || '?'));
const pdfEsc = (s) => winAnsi(s).replace(/\\(?![0-7]{3})/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
function wrap(s, n) { const out = []; let line = ''; for (const w of String(s).split(/\s+/)) { if ((line + ' ' + w).trim().length > n) { out.push(line); line = w; } else line = (line + ' ' + w).trim(); } if (line) out.push(line); return out.length ? out : ['']; }
export function buildPdf({ title, now, sections, pics = [], shell, scheme = 'rainbow', foot = '' }) {
  const pages = []; let cur = null, y = 0;
  const newPage = () => { cur = []; pages.push(cur); y = 800; };
  const need = (h) => { if (!cur || y - h < 60) newPage(); };
  const text = (s, size, x, bold) => { need(size + 4); cur.push('BT /' + (bold ? 'F2' : 'F1') + ' ' + size + ' Tf ' + x + ' ' + y.toFixed(1) + ' Td (' + pdfEsc(s) + ') Tj ET'); y -= size + 3.5; };
  newPage(); text(title, 16, 50, true); text(String(now), 9, 50); y -= 6;
  for (const s of sections) {
    need(40); y -= 6; text(s.title, 11.5, 50, true);
    for (const r of s.rows || []) for (const [i, l] of wrap(String(r.k) + ': ' + r.v + (r.unit ? ' ' + r.unit : ''), 96).entries()) text((i ? '   ' : '') + l, 9.5, 56);
    for (const x of s.text || []) for (const l of wrap(x, 100)) text(l, 9.5, 56);
  }
  if (pics.length && shell) {
    for (const p of pics.slice(0, 6)) {
      need(250); text(p.id + ': ' + +p.lo.toPrecision(4) + ' to ' + +p.hi.toPrecision(4) + ' ' + p.unit, 9.5, 50, true);
      const f = p.field, d = display(f), r = rangeOf(d.values), X = shell.nodes, mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < X.length; i += 3) for (let c = 0; c < 3; c++) { mn[c] = Math.min(mn[c], X[i + c]); mx[c] = Math.max(mx[c], X[i + c]); }
      const ext = [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]], [u, v] = [0, 1, 2].sort((a, b) => ext[a] - ext[b]).slice(1).sort(), s = Math.min(480 / (ext[u] || 1), 200 / (ext[v] || 1)), nt = shell.tris.length / 3, step = Math.max(1, Math.ceil(nt / 8000));
      const base = y - 205;
      for (let t = 0; t < nt; t += step) {
        const val = f.where === 'tri' ? d.values[t] : (d.values[shell.tris[3 * t]] + d.values[shell.tris[3 * t + 1]] + d.values[shell.tris[3 * t + 2]]) / 3;
        const col = colorAt(scheme, (val - r.lo) / (r.hi - r.lo)).slice(1).match(/../g).map((h) => (parseInt(h, 16) / 255).toFixed(3)).join(' ');
        const q = [0, 1, 2].map((k) => { const n = shell.tris[3 * t + k]; return (50 + (X[3 * n + u] - mn[u]) * s).toFixed(1) + ' ' + (base + (X[3 * n + v] - mn[v]) * s).toFixed(1); });
        cur.push(col + ' rg ' + q[0] + ' m ' + q[1] + ' l ' + q[2] + ' l f');
      }
      cur.push('0 g'); y = base - 14;
    }
  }
  if (foot) { need(30); y -= 8; for (const l of wrap(foot, 100)) text(l, 8.5, 50); }
  // objects: 1 catalog, 2 pages, 3 F1, 4 F2, then per page (page, content)
  const objs = [], add = (s) => { objs.push(s); return objs.length; };
  add('<< /Type /Catalog /Pages 2 0 R >>'); add(''); add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'); add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const kids = [];
  pages.forEach((p, i) => {
    const body = p.join('\n') + '\n' + 'BT /F1 8 Tf 50 30 Td (Page ' + (i + 1) + ' of ' + pages.length + ') Tj ET';
    const c = add('<< /Length ' + body.length + ' >>\nstream\n' + body + '\nendstream'), pg = add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + c + ' 0 R >>');
    kids.push(pg + ' 0 R');
  });
  objs[1] = '<< /Type /Pages /Count ' + kids.length + ' /Kids [' + kids.join(' ') + '] >>';
  let out = '%PDF-1.4\n'; const off = [];
  objs.forEach((o, i) => { off.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
  const xref = out.length; out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + off.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
  const bytes = new Uint8Array(out.length); for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
  return bytes;
}
