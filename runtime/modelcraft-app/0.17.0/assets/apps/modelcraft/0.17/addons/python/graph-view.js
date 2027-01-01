/* SPDX-License-Identifier: Apache-2.0 */
/**
 * graph-view.js — a code cell shown as a graph of its steps (MW.1503): boxes in columns by depth, wires as curves, our own SVG made
 * with DOM calls. The layout is lib/graph.js. Names and labels from the code only ever go into text nodes.
 *
 *   graphNode({ t, graph, errorLine, onPick(node) }) → { node, mark(line) }   mark: the box that holds this line of the code is shown as picked
 */
import { boxAt } from './lib/graph.js';

const NS = 'http://www.w3.org/2000/svg';
const W = 118, H = 36, GAP_X = 28, GAP_Y = 10, PAD = 6;
const sv = (tag, attrs = {}, ...kids) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) e.setAttribute(k, v);
  for (const c of kids.flat()) if (c !== null && c !== undefined) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
};
const short = (s, n = 17) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

export function graphNode({ t, graph, errorLine = null, onPick }) {
  const width = PAD * 2 + graph.cols * W + Math.max(0, graph.cols - 1) * GAP_X;
  const height = PAD * 2 + graph.rows * H + Math.max(0, graph.rows - 1) * GAP_Y;
  const at = new Map(graph.nodes.map((n) => [n.id, { x: PAD + n.col * (W + GAP_X), y: PAD + n.row * (H + GAP_Y), n }]));
  // it shrinks to the panel, but not below what can be read: past that the graph scrolls
  const svg = sv('svg', { class: 'pynb-gsvg', style: 'width:100%;height:auto;max-width:' + width + 'px;min-width:' + Math.round(width * 0.85) + 'px', viewBox: '0 0 ' + width + ' ' + height, role: 'group', 'aria-label': t('nb.graph.label') });
  for (const w of graph.wires) {
    const a = at.get(w.from), b = at.get(w.to);
    const x1 = a.x + W, y1 = a.y + H / 2, x2 = b.x, y2 = b.y + H / 2, bend = Math.max(20, (x2 - x1) / 2);
    svg.append(sv('path', { class: 'pynb-wire', 'data-from': w.from, 'data-to': w.to, 'data-names': w.names.join(' '), d: 'M' + x1 + ' ' + y1 + 'C' + (x1 + bend) + ' ' + y1 + ' ' + (x2 - bend) + ' ' + y2 + ' ' + x2 + ' ' + y2 },
      sv('title', {}, w.names.join(', '))));
  }
  const bad = errorLine ? boxAt(graph, errorLine) : null;
  const groups = new Map();
  for (const { x, y, n } of at.values()) {
    const under = n.type === 'box' ? t('nb.graph.kind.' + n.kind) : n.type === 'output' ? t('nb.graph.output') : t('nb.graph.from.' + n.origin);
    const error = bad && (n === bad);
    const pick = n.line ? () => onPick(n) : null;
    const g = sv('g', { class: 'pynb-node pynb-' + n.type + (error ? ' pynb-bad' : ''), 'data-id': n.id, 'data-line': n.line || null, tabindex: pick ? '0' : null, role: pick ? 'button' : null,
      'aria-label': (n.type === 'box' ? n.label : n.label + ', ' + under) + (error ? ', ' + t('nb.graph.error') : '') },
    sv('rect', { x, y, width: W, height: H, rx: n.type === 'box' ? 5 : 17 }),
    sv('text', { x: x + 8, y: y + 15, class: 'pynb-glabel' }, short(n.label)),
    sv('text', { x: x + 8, y: y + 29, class: 'pynb-gunder' }, short(under, 22)),
    sv('title', {}, n.label));
    if (pick) {
      g.addEventListener('click', pick);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); pick(); } });
      groups.set(n.id, g);
    }
    svg.append(g);
  }
  return {
    node: svg,
    mark(line) {
      const b = line ? boxAt(graph, line) : null;
      for (const [id, g] of groups) g.classList.toggle('pynb-picked', !!b && (id === b.id || (id === 'out' && graph.nodes.some((n) => n.id === 'out' && n.line === b.line))));
    },
  };
}
