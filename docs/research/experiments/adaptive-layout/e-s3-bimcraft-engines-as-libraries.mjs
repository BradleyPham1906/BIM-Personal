// e-s3 (scripting-path.md, 2026-12-10): are BimCraft's visual-script engine (graph.js) and its Python bridge (lib/bridge.js)
// usable over the APP's design functions, not only BimCraft's Draw tools? Both are DOM-free (their headers say so).
// 1. bridge.describeTools() on tool definitions an app would offer (MCP shape: name, group, description, inputSchema): what
//    Python signatures would the `cadcraft` module get?
// 2. graph.runGraph() with a node-type list that adds one node calling an app tool through cx: does the engine accept
//    node types other than nodes.js's, and what happens to identity on a re-run (Replace)?
// The app function used is a stand-in with V236's bimPlBayWidth's contract (bay width with the least area error).
// Data, never a suite. Run: node docs/research/experiments/adaptive-layout/e-s3-bimcraft-engines-as-libraries.mjs
import path from 'node:path';
import url from 'node:url';

const ROOT = path.resolve(path.dirname(url.fileURLToPath(import.meta.url)), '../../../..');
const BC = path.join(ROOT, 'runtime/bimcraft-app/0.13.0/assets/apps/bimcraft/0.13/addons/');
const G = await import(url.pathToFileURL(BC + 'visual-script/graph.js').href);
const B = await import(url.pathToFileURL(BC + 'python/lib/bridge.js').href);

// An app-side tool, as the app could register it (the same contract as V236's WO-01, re-stated here; not the app's code).
function bayWidth(areas, depth, bmin = 3, bmax = 9, step = 0.3) {
  let sum = 0, best = null; for (const a of areas) sum += a > 0 ? a : 0;
  for (let n = 0; ; n++) { const b = Math.round((bmin + n * step) * 1e6) / 1e6; if (b > bmax + 1e-9) break;
    let err = 0; const k = areas.map((a) => Math.max(1, Math.round(a / (b * depth)))); k.forEach((x, i) => { err += Math.abs(x * b * depth - areas[i]); });
    err /= sum; if (best === null || err < best.error - 1e-12) best = { bay: b, bays: k, error: err }; }
  return best;
}
const APP_TOOLS = [{
  name: 'layout_bay_width', group: 'read', title: 'Bay width for a programme',
  description: 'The bay width with the least area error for rooms of these areas in a band of this depth.',
  inputSchema: { type: 'object', required: ['areas', 'depth'], properties: {
    areas: { type: 'array', items: { type: 'number', minimum: 0 }, description: 'Room areas, m2' },
    depth: { type: 'number', minimum: 3, maximum: 30, description: 'Band depth, m' },
    bmin: { type: 'number', minimum: 2, description: 'Smallest bay, m' }, bmax: { type: 'number', description: 'Largest bay, m' } } },
  run: (a) => bayWidth(a.areas, a.depth, a.bmin, a.bmax),
}];

const out = {};
// 1. the Python side: the generated signatures
out.pythonModule = B.describeTools(APP_TOOLS).map((t) => ({ py: t.py, args: t.args.map((a) => a.py + (a.required ? '' : '=None') + ': ' + a.type), summary: t.summary }));
const host = B.makeToolHost({ app: 'Design', list: () => APP_TOOLS, call: async (n, a) => APP_TOOLS.find((t) => t.name === n).run(a) });
out.pythonCallOk = await host.handler('tool', ['layout_bay_width', { areas: [30, 18, 12, 45], depth: 6 }]);
try { await host.handler('tool', ['layout_bay_width', { areas: [30], depth: 'six' }]); out.pythonCallBad = 'accepted'; } catch (e) { out.pythonCallBad = 'refused: ' + e.message.slice(0, 120); }

// 2. the node side: nodes.js's number node plus one node that calls the app tool, and one that "makes" keyed rooms
let made = 0;
const types = [
  { type: 'number', cat: 'input', inputs: [{ key: 'value', kind: 'number', default: 6, wire: false }], outputs: [{ key: 'value', kind: 'number' }], run: (i) => ({ value: Number(i.value) }) },
  { type: 'baywidth', cat: 'model', inputs: [{ key: 'depth', kind: 'number', default: 6 }], outputs: [{ key: 'bay', kind: 'number' }, { key: 'bays', kind: 'numbers' }],
    run: async (i, cx) => { const r = await cx.tool('layout_bay_width', { areas: [30, 18, 12, 45], depth: i.depth }); return { bay: r.bay, bays: r.bays }; } },
  { type: 'rooms', cat: 'model', inputs: [{ key: 'bays', kind: 'numbers', default: [] }], outputs: [{ key: 'ids', kind: 'guids' }],
    // as BimCraft's Draw nodes do: every run makes new elements with fresh ids (Replace removes the last run's first)
    run: (i) => ({ ids: i.bays.map(() => 'g' + (++made)) }) },
];
const graph = { format: G.FORMAT, version: G.VERSION, nodes: [{ id: 'n1', type: 'number', x: 0, y: 0, v: { value: 6 } }, { id: 'n2', type: 'baywidth', x: 0, y: 0, v: {} }, { id: 'n3', type: 'rooms', x: 0, y: 0, v: {} }],
  links: [{ from: 'n1', out: 'value', to: 'n2', in: 'depth' }, { from: 'n2', out: 'bays', to: 'n3', in: 'bays' }] };
const clean = G.cleanGraph(graph, types);
out.graphKept = { nodes: clean.nodes.length, links: clean.links.length };
const cx = { tool: (n, a) => host.handler('tool', [n, a]) };
const r1 = await G.runGraph(clean, types, cx); const r2 = await G.runGraph(clean, types, cx);
out.run1 = { bay: r1.out.get('n2').bay, ids: r1.out.get('n3').ids, errors: [...r1.errors] };
out.run2SameInputs = { ids: r2.out.get('n3').ids, note: 'a re-run with the same inputs makes new ids: identity is not kept by the engine' };
out.sameKeysAcrossRuns = JSON.stringify(r1.out.get('n3').ids) === JSON.stringify(r2.out.get('n3').ids);
console.log(JSON.stringify(out, null, 1));
