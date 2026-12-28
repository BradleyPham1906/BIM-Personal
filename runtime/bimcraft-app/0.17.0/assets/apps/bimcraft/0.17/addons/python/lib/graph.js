/* SPDX-License-Identifier: Apache-2.0 */
/**
 * graph.js — the steps of a notebook cell as a graph (MW.1503). DOM-free; prelude.js reads the cell, addon/graph-view.js draws.
 *
 *   buildGraph(info) → { nodes, wires, cols, rows }   info = what session.graph() gave: { boxes: [{ line, end, kind, label, reads, writes }],
 *       earlier: [names an earlier cell writes], builtin: [names Python or the notebook brings], value: the last line is an expression }
 *       node = { id, type: 'box' | 'input' | 'output', label, kind?, origin?: 'earlier' | 'builtin' | 'unset', line?, end?, col, row }
 *       wire = { from, to, names: [..] }   from the box that last wrote a name to each later box that reads it
 *   boxAt(graph, line) → the box whose lines hold `line`, or null
 */
export function buildGraph(info) {
  const boxes = (info && info.boxes) || [];
  const earlier = new Set((info && info.earlier) || []), builtin = new Set((info && info.builtin) || []);
  const nodes = [], wires = [], writer = new Map(), inputs = new Map();
  const wire = (from, to, name) => {
    let w = wires.find((x) => x.from === from && x.to === to);
    if (!w) wires.push(w = { from, to, names: [] });
    if (name && !w.names.includes(name)) w.names.push(name);
  };
  const made = boxes.map((b, i) => ({ id: 'b' + i, type: 'box', label: b.label, kind: b.kind, line: b.line, end: b.end }));
  boxes.forEach((b, i) => {
    for (const name of b.reads) {
      let from = writer.get(name);
      if (!from) {
        from = inputs.get(name);
        if (!from) {
          // a name set in an earlier cell comes from there even when Python has one of that name too
          const node = { id: 'i' + inputs.size, type: 'input', label: name, origin: earlier.has(name) ? 'earlier' : builtin.has(name) ? 'builtin' : 'unset' };
          inputs.set(name, node.id); nodes.push(node); from = node.id;
        }
      }
      wire(from, made[i].id, name);
    }
    for (const name of b.writes) writer.set(name, made[i].id);
  });
  nodes.push(...made);
  if (info && info.value && made.length) {
    const last = made[made.length - 1];
    nodes.push({ id: 'out', type: 'output', label: last.label, line: last.line, end: last.end });
    wire(last.id, 'out', '');
  }
  // columns by depth: every wire goes forward, and the nodes are already in an order in which a source stands before what reads it
  const col = new Map();
  const first = inputs.size ? 1 : 0;
  for (const n of nodes) {
    const from = wires.filter((w) => w.to === n.id).map((w) => col.get(w.from));
    col.set(n.id, n.type === 'input' ? 0 : from.length ? Math.max(...from) + 1 : first);
  }
  const out = nodes.find((n) => n.type === 'output');
  if (out) col.set('out', Math.max(...nodes.filter((n) => n !== out).map((n) => col.get(n.id))) + 1);
  const used = [];
  for (const n of nodes) { n.col = col.get(n.id); n.row = used[n.col] || 0; used[n.col] = n.row + 1; }
  return { nodes, wires, cols: used.length, rows: Math.max(0, ...used.map((x) => x || 0)) };
}

export const boxAt = (graph, line) => (graph && graph.nodes.find((n) => n.type === 'box' && line >= n.line && line <= n.end)) || null;
