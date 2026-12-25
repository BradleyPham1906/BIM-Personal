/* V232's work-order tests (docs/work-orders/v232/SPEC.md): the pure functions of src/js/engine/ui/node-canvas.js.
   Outside tests/unit/ while the work orders are open. Run them with:
     node --test docs/work-orders/v232/v232.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v232/v232.test.mjs
   A function not built yet fails its own cases and no others. The file is read as text.
   Expected values are worked by hand from the spec's sizes (BIM_NC); the import case is a graph in BimCraft's own
   visual-script format (runtime/bimcraft-app/0.13.0/.../addons/visual-script/graph.js, its header). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const NAMES = ['bimNcBox', 'bimNcPort', 'bimNcHit', 'bimNcWire', 'bimNcZoomAt', 'bimNcPinch', 'bimNcFromBimcraft', 'bimNcAutoLayout', 'bimNcSnap'];
function load() {
  let src = fs.readFileSync(path.join(ROOT, 'src/js/engine/ui/node-canvas.js'), 'utf8');
  if (process.env.V232_REF) src += fs.readFileSync(process.env.V232_REF, 'utf8');
  src = src.replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\n?$/, '\n');
  return new Function(src + '\nreturn {' + NAMES.map((n) => n + ':typeof ' + n + "==='function'?" + n + ':undefined').join(',') + '};')();
}
const X = load();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet in src/js/engine/ui/node-canvas.js'); return X[n]; };
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e === undefined ? 1e-9 : e), (m || '') + ' ' + a + ' is not ' + b);
const nearView = (v, w) => { near(v.x, w.x, 1e-9, 'x'); near(v.y, w.y, 1e-9, 'y'); near(v.scale, w.scale, 1e-9, 'scale'); };

const ADD = { inputs: [{ key: 'a' }, { key: 'b' }], outputs: [{ key: 'sum' }] };
const NUM = { inputs: [], outputs: [{ key: 'value' }] };
const T = { add: ADD, num: NUM };

test('WO-01 bimNcBox: 160 wide, a 28 head, 44 a row, 8 below', () => {
  const f = fn('bimNcBox');
  assert.deepEqual(f({ x: 10, y: 20 }, ADD), { x: 10, y: 20, w: 160, h: 124 });
  assert.deepEqual(f({ x: 0, y: 0 }, NUM), { x: 0, y: 0, w: 160, h: 80 });
  assert.deepEqual(f({ x: 0, y: 0 }, { inputs: [], outputs: [] }), { x: 0, y: 0, w: 160, h: 80 });
  assert.deepEqual(f({ x: -5, y: 0 }, { inputs: [{ key: 'a' }, { key: 'b' }, { key: 'c' }], outputs: [{ key: 'o' }] }), { x: -5, y: 0, w: 160, h: 168 });
});

test('WO-02 bimNcPort: inputs on the left edge, outputs on the right, each in the middle of its row', () => {
  const f = fn('bimNcPort');
  assert.deepEqual(f({ x: 10, y: 20 }, ADD, 'a', 'in'), [10, 70]);
  assert.deepEqual(f({ x: 10, y: 20 }, ADD, 'b', 'in'), [10, 114]);
  assert.deepEqual(f({ x: 10, y: 20 }, ADD, 'sum', 'out'), [170, 70]);
  assert.equal(f({ x: 10, y: 20 }, ADD, 'sum', 'in'), null);
  assert.equal(f({ x: 10, y: 20 }, ADD, 'zz', 'out'), null);
});

test('WO-03 bimNcHit: a port before a box, the topmost node first, null on empty canvas', () => {
  const f = fn('bimNcHit');
  const g = { nodes: [{ id: 'n1', type: 'add' }, { id: 'n2', type: 'add' }], links: [] };
  const L = { n1: { x: 0, y: 0 }, n2: { x: 100, y: 30 } };
  const V = { x: 0, y: 0, scale: 1 };
  assert.deepEqual(f(g, T, L, V, 100, 80), { node: 'n2', port: 'a', side: 'in' });
  assert.deepEqual(f(g, T, L, V, 160, 52), { node: 'n2' }, 'n1 output at (160,50) is under n2, drawn later');
  assert.deepEqual(f(g, T, L, V, 50, 10), { node: 'n1' });
  assert.deepEqual(f(g, T, L, V, 265, 85), { node: 'n2', port: 'sum', side: 'out' }, 'within the 22 px reach, outside the box');
  assert.equal(f(g, T, L, V, 500, 500), null);
  assert.deepEqual(f(g, T, L, { x: 50, y: 0, scale: 2 }, 50, 100), { node: 'n1', port: 'a', side: 'in' }, 'screen to canvas: (sx - x) / scale');
  assert.deepEqual(f(g, T, { n1: { x: 0, y: 0 } }, V, 50, 10), { node: 'n1' }, 'a node with no position is skipped');
  assert.equal(f({ nodes: [{ id: 'q', type: 'gone' }], links: [] }, T, { q: { x: 0, y: 0 } }, V, 10, 10), null, 'a node of an unknown type is skipped');
});

test('WO-04 bimNcWire: an SVG cubic from an output to an input, handles at least 40 out', () => {
  const f = fn('bimNcWire');
  assert.equal(f([0, 0], [200, 100]), 'M 0 0 C 100 0, 100 100, 200 100');
  assert.equal(f([0, 0], [20, 0]), 'M 0 0 C 40 0, -20 0, 20 0');
  assert.equal(f([300, 50], [100, 50]), 'M 300 50 C 400 50, 0 50, 100 50');
  assert.equal(f([0.123, 0], [200.06, 0]), 'M 0.1 0 C 100.1 0, 100.1 0, 200.1 0');
});

test('WO-05 bimNcZoomAt: the point under the pointer stays put; scale kept within 0.25 and 4', () => {
  const f = fn('bimNcZoomAt');
  nearView(f({ x: 0, y: 0, scale: 1 }, 2, 100, 100), { x: -100, y: -100, scale: 2 });
  nearView(f({ x: 0, y: 0, scale: 3 }, 2, 0, 0), { x: 0, y: 0, scale: 4 });
  nearView(f({ x: 10, y: 20, scale: 1 }, 0.1, 10, 20), { x: 10, y: 20, scale: 0.25 });
  nearView(f({ x: 5, y: 6, scale: 1.5 }, 0, 100, 100), { x: 5, y: 6, scale: 1.5 });
  nearView(f({ x: 5, y: 6, scale: 1.5 }, -2, 100, 100), { x: 5, y: 6, scale: 1.5 });
  const v = { x: 40, y: -30, scale: 1.2 }, z = f(v, 1.5, 300, 200);
  near((300 - v.x) / v.scale, (300 - z.x) / z.scale, 1e-9, 'the canvas point under the pointer');
});

test('WO-06 bimNcPinch: two fingers zoom about their midpoint and pan with it', () => {
  const f = fn('bimNcPinch');
  nearView(f({ x: 0, y: 0, scale: 1 }, [0, 0], [100, 0], [0, 0], [200, 0]), { x: 0, y: 0, scale: 2 });
  nearView(f({ x: 0, y: 0, scale: 1 }, [0, 0], [100, 0], [10, 5], [110, 5]), { x: 10, y: 5, scale: 1 });
  nearView(f({ x: 0, y: 0, scale: 1 }, [50, 50], [50, 50], [60, 50], [60, 50]), { x: 10, y: 0, scale: 1 });
  nearView(f({ x: 0, y: 0, scale: 1 }, [0, 0], [100, 0], [0, 0], [50, 0]), { x: 0, y: 0, scale: 0.5 }, 'zoom 0.5 about 50 gives 25, then the midpoint moves 50 to 25');
});

test('WO-07 bimNcFromBimcraft: a BimCraft visual script as a model graph and a layout', () => {
  const f = fn('bimNcFromBimcraft');
  const B = { format: 'bimcraft-visual-script', version: 1,
    nodes: [{ id: 'n1', type: 'number', x: 40, y: 60, v: { value: 3000 } }, { id: 'n2', type: 'walls', x: 300, y: 60, v: {} },
      { id: 'n3', type: 'watch', x: 500, y: 60, v: {} }, { id: 'n4', type: 'slider', x: 40, y: 200, v: { value: 2, min: 0, max: 9 } }],
    links: [{ from: 'n1', out: 'value', to: 'n2', in: 'height' }, { from: 'n2', out: 'ids', to: 'n3', in: 'value' }, { from: 'n4', out: 'value', to: 'n3', in: 'value' }] };
  const before = JSON.stringify(B);
  assert.deepEqual(f(B, { number: 'number', watch: 'watch', slider: 'number' }), {
    graph: { format: 'model-graph', version: 1,
      nodes: [{ id: 'n1', type: 'number', v: { value: 3000 } }, { id: 'n3', type: 'watch', v: {} }, { id: 'n4', type: 'number', v: { value: 2, min: 0, max: 9 } }],
      links: [{ from: 'n4', out: 'value', to: 'n3', in: 'value' }] },
    layout: { n1: { x: 40, y: 60 }, n3: { x: 500, y: 60 }, n4: { x: 40, y: 200 } },
    unknown: ['walls'] });
  assert.equal(JSON.stringify(B), before);
  const r = f(B, { number: 'number', watch: 'watch', slider: 'number' });
  r.graph.nodes[0].v.value = 1; assert.equal(B.nodes[0].v.value, 3000, 'values are copied');
  assert.deepEqual(f({ format: 'bimcraft-visual-script', version: 2, nodes: [], links: [] }, {}), { error: 'not a BimCraft visual script, version 1' });
  assert.deepEqual(f({ format: 'model-graph', version: 1 }, {}), { error: 'not a BimCraft visual script, version 1' });
  assert.deepEqual(f({ format: 'bimcraft-visual-script', version: 1, nodes: [{ id: 'a', type: 'number', x: 'q' }] }, { number: 'n' }).layout, { a: { x: 0, y: 0 } });
});

test('WO-08 bimNcAutoLayout: a column per depth (220 apart), a row per node within it (160 apart)', () => {
  const f = fn('bimNcAutoLayout');
  assert.deepEqual(f({ nodes: [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }], links: [{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }, { from: 'a', to: 'c' }] }),
    { a: { x: 0, y: 0 }, b: { x: 220, y: 0 }, c: { x: 440, y: 0 }, d: { x: 0, y: 160 } });
  assert.deepEqual(f({ nodes: [{ id: 'x' }, { id: 'y' }, { id: 'z' }], links: [{ from: 'x', to: 'z' }, { from: 'y', to: 'z' }] }),
    { x: { x: 0, y: 0 }, y: { x: 0, y: 160 }, z: { x: 220, y: 0 } });
  assert.deepEqual(f({ nodes: [], links: [] }), {});
  assert.deepEqual(f({ nodes: [{ id: 'a' }, { id: 'b' }], links: [{ from: 'a', to: 'b' }, { from: 'b', to: 'a' }] }), { error: 'the links loop' });
});

test('WO-09 bimNcSnap: to the nearest step; no step leaves it', () => {
  const f = fn('bimNcSnap');
  assert.equal(f(23, 10), 20);
  assert.equal(f(25, 10), 30);
  assert.equal(f(-26, 10), -30);
  assert.ok(Object.is(f(-2, 10), 0), 'never -0');
  assert.equal(f(23.7, 0), 23.7);
  assert.equal(f(23.7, -5), 23.7);
  assert.equal(f(23.7), 23.7);
});
