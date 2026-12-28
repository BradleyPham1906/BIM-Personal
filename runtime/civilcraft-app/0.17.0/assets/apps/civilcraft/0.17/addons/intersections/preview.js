/* SPDX-License-Identifier: Apache-2.0 */
/** preview.js — the small plan of a trial: the real lines the engine drew, never a sketch. picture(result, label) → <svg> | null */
const NS = 'http://www.w3.org/2000/svg';
const sv = (n, a = {}, text = null) => { const e = document.createElementNS(NS, n); for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v)); if (text !== null) e.textContent = text; return e; };
export function picture(r, label) {
  const ring = r?.value?.approaches;
  if (!r?.edge || !ring) return null;
  const all = [...r.edge, ...r.lines.filter((l) => !/^(through|end|outline)/.test(l.role)).flatMap((l) => l.pts)], xs = all.map((p) => p.x), ys = all.map((p) => p.y);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), size = Math.max(x1 - x0, y1 - y0, 1e-6), pad = size * 0.09, w = size / 260;
  const svg = sv('svg', { viewBox: [x0 - pad, -(y1 + pad), x1 - x0 + 2 * pad, y1 - y0 + 2 * pad].join(' '), class: 'ixa-pic', role: 'img', preserveAspectRatio: 'xMidYMid meet' });
  svg.append(sv('title', {}, label));
  const pts = (L) => L.map((p) => p.x.toFixed(2) + ',' + (-p.y).toFixed(2)).join(' ');
  svg.append(sv('polygon', { points: pts(r.edge), class: 'ixa-pave' }));
  for (const l of r.lines) { const k = l.role.split(':')[0]; if (k !== 'through' && k !== 'outline') svg.append(sv('polyline', { points: pts(l.pts), class: 'ixa-l ixa-' + k, 'stroke-width': w * (k === 'return' ? 2.4 : k === 'edge' ? 1.6 : 1) })); }
  for (const l of r.lines) if (/^(middle|island|splitter|gap)/.test(l.role)) svg.append(sv('polygon', { points: pts(l.pts), class: 'ixa-isle' }));
  for (const a of ring) { const d = a.reach + size * 0.045, at = r.value.at; svg.append(sv('text', { x: at.x + a.ux * d, y: -(at.y + a.uy * d), 'font-size': size * 0.065, class: 'ixa-key', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, a.key)); }
  for (const l of r.lines) if (/^return:/.test(l.role)) { const m = l.pts[Math.floor(l.pts.length / 2)], at = r.value.at, d = Math.hypot(m.x - at.x, m.y - at.y) || 1, o = size * 0.05; svg.append(sv('text', { x: m.x + ((m.x - at.x) / d) * o, y: -(m.y + ((m.y - at.y) / d) * o), 'font-size': size * 0.042, class: 'ixa-zone', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, l.role.slice(7))); }
  return svg;
}
