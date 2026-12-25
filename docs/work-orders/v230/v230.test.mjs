/* V230's work-order tests (docs/work-orders/v230/SPEC.md): the pure functions of src/js/engine/commands/model-graph.js.
   Outside tests/unit/ while the work orders are open. Run them with:
     node --test docs/work-orders/v230/v230.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v230/v230.test.mjs
   A function not built yet fails its own cases and no others. The file is read as text.
   Expected values: the graph cases were run through BimCraft's own visual-script runner (runtime/bimcraft-app/0.13.0/
   .../addons/visual-script/graph.js, runGraph) and the expression cases through BimCraft's expr.js (compute), which
   gave the same results (2026-12-25); the cache cases follow from the spec. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const NAMES = ['bimMgOrder', 'bimMgWouldCycle', 'bimMgCheck', 'bimMgDownstream', 'bimMgStamp', 'bimMgDepth', 'bimMgRunNode', 'bimMgRun', 'bimMgExprTokens', 'bimMgExprParse', 'bimMgExprEval'];
function load() {
  let src = fs.readFileSync(path.join(ROOT, 'src/js/engine/commands/model-graph.js'), 'utf8');
  if (process.env.V230_REF) src += fs.readFileSync(process.env.V230_REF, 'utf8');
  src = src.replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\n?$/, '\n');
  return new Function(src + '\nreturn {' + NAMES.map((n) => n + ':typeof ' + n + "==='function'?" + n + ':undefined').join(',') + '};')();
}
const X = load();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet in src/js/engine/commands/model-graph.js'); return X[n]; };
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e === undefined ? 1e-9 : e), (m || '') + ' ' + a + ' is not ' + b);

/* The node types the cases use: plain objects, as the app's registry gives them. */
function types(log) {
  const note = (t) => { if (log) log.push(t); };
  return {
    num: { inputs: [{ key: 'value', kind: 'number', default: 0 }], outputs: [{ key: 'value', kind: 'number' }], run(v) { note('num'); return { value: v.value }; } },
    series: { inputs: [{ key: 'start', kind: 'number', default: 0 }, { key: 'step', kind: 'number', default: 1 }, { key: 'count', kind: 'number', default: 3 }],
      outputs: [{ key: 'list', kind: 'numbers' }],
      run(v) { note('series'); const a = []; for (let i = 0; i < v.count; i++) a.push(v.start + i * v.step); return { list: a }; } },
    add: { inputs: [{ key: 'a', kind: 'number', default: 0 }, { key: 'b', kind: 'number', default: 0 }], outputs: [{ key: 'sum', kind: 'number' }], run(v) { note('add'); return { sum: v.a + v.b }; } },
    pt: { inputs: [{ key: 'x', kind: 'number', default: 0 }, { key: 'y', kind: 'number', default: 0 }], outputs: [{ key: 'p', kind: 'point' }], run(v) { note('pt'); return { p: [v.x, v.y] }; } },
    total: { inputs: [{ key: 'list', kind: 'numbers', default: [] }], outputs: [{ key: 'sum', kind: 'number' }], run(v) { note('total'); let s = 0; for (const x of v.list) s += x; return { sum: s }; } },
    boom: { inputs: [{ key: 'a', kind: 'number', default: 0 }], outputs: [{ key: 'o', kind: 'number' }], run(v) { note('boom'); if (v.a > 5) throw new Error('too big'); return { o: v.a }; } },
  };
}
const G = (nodes, links) => ({ format: 'model-graph', version: 1, nodes, links });
/* The graph BimCraft's runGraph was given: two series laced into add, a point per item, and a node that fails. */
function big(n1) {
  return G([{ id: 's1', type: 'series', v: { start: 1, step: 2, count: 4 } }, { id: 's2', type: 'series', v: { start: 10, step: 10, count: 2 } },
    { id: 'n1', type: 'num', v: { value: n1 === undefined ? 100 : n1 } }, { id: 'a1', type: 'add', v: {} }, { id: 'a2', type: 'add', v: {} },
    { id: 'p1', type: 'pt', v: {} }, { id: 'b1', type: 'boom', v: {} }, { id: 'a3', type: 'add', v: { b: 1 } }],
  [{ from: 's1', out: 'list', to: 'a1', in: 'a' }, { from: 's2', out: 'list', to: 'a1', in: 'b' }, { from: 'a1', out: 'sum', to: 'a2', in: 'a' },
    { from: 'n1', out: 'value', to: 'a2', in: 'b' }, { from: 's1', out: 'list', to: 'p1', in: 'x' }, { from: 'n1', out: 'value', to: 'p1', in: 'y' },
    { from: 's1', out: 'list', to: 'b1', in: 'a' }, { from: 'b1', out: 'o', to: 'a3', in: 'a' }]);
}

test('WO-01 bimMgOrder: feeders first, ties in node order; null when the links loop', () => {
  const f = fn('bimMgOrder');
  assert.deepEqual(f(big()), ['s1', 's2', 'n1', 'b1', 'a1', 'p1', 'a3', 'a2']);
  assert.deepEqual(f(G([{ id: 'b' }, { id: 'a' }], [{ from: 'a', to: 'b' }])), ['a', 'b']);
  assert.deepEqual(f(G([], [])), []);
  assert.equal(f(G([{ id: 'a' }, { id: 'b' }], [{ from: 'a', to: 'b' }, { from: 'b', to: 'a' }])), null);
});

test('WO-02 bimMgWouldCycle: a new link from -> to would close a loop', () => {
  const f = fn('bimMgWouldCycle');
  const g = big();
  assert.equal(f(g, 'a2', 's1'), true);
  assert.equal(f(g, 's1', 'a2'), false);
  assert.equal(f(g, 'n1', 'n1'), true);
  assert.equal(f(g, 'a3', 'b1'), true);
  assert.equal(f(g, 'p1', 'a3'), false);
});

test('WO-03 bimMgCheck: the first problem, or ok', () => {
  const f = fn('bimMgCheck'); const T = types();
  assert.deepEqual(f(big(), T), { ok: true });
  assert.deepEqual(f({ format: 'bimcraft-visual-script', version: 1, nodes: [], links: [] }, T), { error: 'not a model graph' });
  assert.deepEqual(f(G({}, []), T), { error: 'nodes and links are lists' });
  assert.deepEqual(f(G([{ id: '1x', type: 'num' }], []), T), { error: 'bad node id at 0' });
  assert.deepEqual(f(G([{ id: 'a', type: 'num' }, { id: 'a', type: 'num' }], []), T), { error: 'duplicate node id a' });
  assert.deepEqual(f(G([{ id: 'a', type: 'wall' }], []), T), { error: 'unknown type wall at a' });
  assert.deepEqual(f(G([{ id: 'a', type: 'num' }], [{ from: 'a', out: 'value', to: 'z', in: 'a' }]), T), { error: 'link 0 joins a missing node' });
  assert.deepEqual(f(G([{ id: 'a', type: 'num' }, { id: 'b', type: 'add' }], [{ from: 'a', out: 'nope', to: 'b', in: 'a' }]), T), { error: 'link 0: num has no output nope' });
  assert.deepEqual(f(G([{ id: 'a', type: 'num' }, { id: 'b', type: 'add' }], [{ from: 'a', out: 'value', to: 'b', in: 'c' }]), T), { error: 'link 0: add has no input c' });
  assert.deepEqual(f(G([{ id: 'a', type: 'num' }, { id: 'c', type: 'num' }, { id: 'b', type: 'add' }],
    [{ from: 'a', out: 'value', to: 'b', in: 'a' }, { from: 'c', out: 'value', to: 'b', in: 'a' }]), T), { error: 'input b.a has two links' });
  assert.deepEqual(f(G([{ id: 'a', type: 'add' }, { id: 'b', type: 'add' }],
    [{ from: 'a', out: 'sum', to: 'b', in: 'a' }, { from: 'b', out: 'sum', to: 'a', in: 'a' }]), T), { error: 'the links loop' });
});

test('WO-04 bimMgDownstream: the nodes a change reaches, itself included, in run order', () => {
  const f = fn('bimMgDownstream');
  assert.deepEqual(f(big(), ['n1']), ['n1', 'p1', 'a2']);
  assert.deepEqual(f(big(), ['s1']), ['s1', 'b1', 'a1', 'p1', 'a3', 'a2']);
  assert.deepEqual(f(big(), ['a2']), ['a2']);
  assert.deepEqual(f(big(), []), []);
});

test('WO-05 bimMgStamp: one text per value, keys sorted, so equal inputs give equal stamps', () => {
  const f = fn('bimMgStamp');
  assert.equal(f({ b: 2, a: [1, 'x', true] }), '{"a":[1,"x",true],"b":2}');
  assert.equal(f({ a: [1, 'x', true], b: 2 }), f({ b: 2, a: [1, 'x', true] }));
  assert.equal(f(-0), '0');
  assert.equal(f(NaN), 'null');
  assert.equal(f(Infinity), 'null');
  assert.equal(f(undefined), 'null');
  assert.equal(f(null), 'null');
  assert.equal(f({ a: undefined, b: 1 }), '{"b":1}');
  assert.equal(f('say "hi"'), '"say \\"hi\\""');
  assert.equal(f([[1, 2], [3, 4]]), '[[1,2],[3,4]]');
  assert.notEqual(f({ a: '1' }), f({ a: 1 }));
});

test('WO-06 bimMgDepth: how deep a value nests', () => {
  const f = fn('bimMgDepth');
  assert.equal(f(3), 0);
  assert.equal(f('x'), 0);
  assert.equal(f([1, 2]), 1);
  assert.equal(f([[1, 2], [3, 4]]), 2);
  assert.equal(f([]), 1);
  assert.equal(f([[]]), 2);
});

test('WO-07 bimMgRunNode: longest-list lacing, the shorter list repeating its last item', () => {
  const f = fn('bimMgRunNode'); const T = types();
  assert.deepEqual(f(T.add, { a: 1, b: 2 }), { sum: 3 });
  assert.deepEqual(f(T.add, { a: [1, 3, 5, 7], b: [10, 20] }), { sum: [11, 23, 25, 27] });
  assert.deepEqual(f(T.pt, { x: [1, 3], y: 100 }), { p: [[1, 100], [3, 100]] });
  assert.deepEqual(f(T.total, { list: [1, 2, 3] }), { sum: 6 });
  assert.deepEqual(f(T.total, { list: [[1, 2], [3, 4, 5]] }), { sum: [3, 12] });
  assert.deepEqual(f(T.add, { a: [[1, 2], [3]], b: 10 }), { sum: [[11, 12], [13]] });
  assert.deepEqual(f(T.add, { a: [], b: 1 }), { sum: [] });
  assert.throws(() => f(T.add, { a: [1, 2, 3], b: 0 }, { n: 0, max: 2 }), /too many runs/);
});

test('WO-08 bimMgRun: runs in order, laces, stops only what a failure feeds; as BimCraft runGraph', () => {
  const f = fn('bimMgRun');
  const r = f(big(), types(), {}, []);
  assert.deepEqual(r.out.a1, { sum: [11, 23, 25, 27] });
  assert.deepEqual(r.out.a2, { sum: [111, 123, 125, 127] });
  assert.deepEqual(r.out.p1, { p: [[1, 100], [3, 100], [5, 100], [7, 100]] });
  assert.deepEqual(r.errors, { b1: 'too big', a3: 'upstream' });
  assert.deepEqual(r.ran, ['s1', 's2', 'n1', 'b1', 'a1', 'p1', 'a2']);
  assert.deepEqual(r.skipped, []);
  assert.equal(r.out.b1, undefined);
  assert.equal(r.cache.b1, undefined);
  assert.deepEqual(f(G([{ id: 'a', type: 'add' }, { id: 'b', type: 'add' }],
    [{ from: 'a', out: 'sum', to: 'b', in: 'a' }, { from: 'b', out: 'sum', to: 'a', in: 'a' }]), types(), {}, []), { error: 'the links loop' });
});

test('WO-08 bimMgRun: a node whose inputs did not change is not run again', () => {
  const f = fn('bimMgRun');
  const first = f(big(), types(), {}, []);
  const log = [];
  const again = f(big(), types(log), first.cache, []);
  assert.deepEqual(again.ran, ['b1']);
  assert.deepEqual(again.skipped, ['s1', 's2', 'n1', 'a1', 'p1', 'a2']);
  assert.deepEqual(again.out.a2, first.out.a2);
  assert.deepEqual(log, ['boom', 'boom', 'boom', 'boom'], 'a failed node is never cached: it runs again, once per laced item');
  const third = f(big(5), types(), first.cache, []);
  assert.deepEqual(third.ran, ['n1', 'b1', 'p1', 'a2']);
  assert.deepEqual(third.skipped, ['s1', 's2', 'a1']);
  assert.deepEqual(third.out.a2, { sum: [16, 28, 30, 32] });
  const forced = f(big(), types(), first.cache, ['s2']);
  assert.deepEqual(forced.ran, ['s2', 'b1']);
});

test('WO-08 bimMgRun: unwired inputs take the node value, then the type default; the given graph and cache are kept', () => {
  const f = fn('bimMgRun');
  const g = G([{ id: 'a', type: 'add', v: { a: 4 } }], []);
  const before = JSON.stringify(g); const cache = {};
  const r = f(g, types(), cache, []);
  assert.deepEqual(r.out.a, { sum: 4 });
  assert.equal(JSON.stringify(g), before);
  assert.deepEqual(cache, {});
});

test('WO-09 bimMgExprTokens: numbers, names and operators; a number glued to a name is refused', () => {
  const f = fn('bimMgExprTokens');
  assert.deepEqual(f('w*2.5 >= 1e3'), { tokens: [{ t: 'id', v: 'w' }, { t: 'op', v: '*' }, { t: 'n', v: 2.5 }, { t: 'op', v: '>=' }, { t: 'n', v: 1000 }] });
  assert.deepEqual(f(' if(a,.5) '), { tokens: [{ t: 'id', v: 'if' }, { t: 'op', v: '(' }, { t: 'id', v: 'a' }, { t: 'op', v: ',' }, { t: 'n', v: 0.5 }, { t: 'op', v: ')' }] });
  assert.deepEqual(f('a!=b<c%d^e'), { tokens: [{ t: 'id', v: 'a' }, { t: 'op', v: '!=' }, { t: 'id', v: 'b' }, { t: 'op', v: '<' }, { t: 'id', v: 'c' },
    { t: 'op', v: '%' }, { t: 'id', v: 'd' }, { t: 'op', v: '^' }, { t: 'id', v: 'e' }] });
  assert.deepEqual(f(''), { tokens: [] });
  assert.deepEqual(f(null), { tokens: [] });
  assert.deepEqual(f('3ft'), { error: 'a unit or name right after a number at 1' });
  assert.deepEqual(f('2 $ 3'), { error: 'unexpected $ at 2' });
  assert.deepEqual(f('a = b'), { error: 'unexpected = at 2' });
});

test('WO-10 bimMgExprParse: the grammar, its precedence and its errors', () => {
  const f = fn('bimMgExprParse');
  assert.ok(f('1+2*3').ast);
  assert.ok(f('if(w > 3, w*2, h)', ['w', 'h']).ast);
  assert.deepEqual(f(''), { error: 'the expression is empty' });
  assert.deepEqual(f('2*(3'), { error: 'a ) is missing' });
  assert.deepEqual(f('foo(1)'), { error: 'unknown function foo' });
  assert.deepEqual(f('round(1,1,1)'), { error: 'round() takes 1 to 2 values' });
  assert.deepEqual(f('sqrt()'), { error: 'unexpected )' });
  assert.deepEqual(f('1+'), { error: 'the expression ends too soon' });
  assert.deepEqual(f('x+1', ['w']), { error: 'unknown name x' });
  assert.deepEqual(f('3 ft'), { error: 'unexpected ft' });
  assert.deepEqual(f('3ft'), { error: 'a unit or name right after a number at 1' });
  assert.deepEqual(f('2 $ 3'), { error: 'unexpected $ at 2' });
  assert.deepEqual(f('1 2'), { error: 'unexpected 2' });
  assert.ok(f('x+1').ast, 'no names list: any name is read');
  assert.ok(f('1e3+.5').ast);
});

test('WO-11 bimMgExprEval: values as BimCraft expr.js computes them, without units', () => {
  const parse = fn('bimMgExprParse'); const ev = fn('bimMgExprEval');
  const v = (s, vars) => { const p = parse(s); assert.ok(p.ast, s + ': ' + p.error); return ev(p.ast, vars || { w: 4, h: 2.5 }); };
  const cases = [['1+2*3', 7], ['-2^2', -4], ['2^3^2', 512], ['2^-1', 0.5], ['(-2)^2', 4], ['(1+2)*3', 9], ['7%3', 1], ['-7%3', 2],
    ['7.5%2', 1.5], ['10/4', 2.5], ['sin(30)', 0.5], ['cos(90)', 0], ['atan2(1,1)', 45], ['sqrt(16)', 4], ['pow(2,10)', 1024], ['ln(1)', 0],
    ['log(1000)', 3], ['abs(-3)', 3], ['sign(-2)', -1], ['ceil(2.0000000001)', 2], ['floor(2.9999999999)', 3], ['int(-2.7)', -2],
    ['round(2.345,2)', 2.35], ['round(-2.5)', -3], ['min(3,1,2)', 1], ['max(3,1,2)', 3], ['if(w>3,10,20)', 10], ['w*2+h', 10.5],
    ['w>=4', 1], ['w==4', 1], ['w!=4', 0], ['0.1+0.2==0.3', 1], ['pi*2', 2 * Math.PI], ['1e3+1', 1001], ['.5*4', 2]];
  for (const [s, want] of cases) { const r = v(s); assert.ok(r.error === undefined, s + ': ' + r.error); near(r.value, want, 1e-12, s); }
  assert.deepEqual(v('1/0'), { error: 'division by zero' });
  assert.deepEqual(v('10%0'), { error: 'division by zero' });
  assert.deepEqual(v('sqrt(-1)'), { error: 'sqrt() of a negative number has no value' });
  assert.deepEqual(v('asin(2)'), { error: 'asin() takes a value from -1 to 1' });
  assert.deepEqual(v('tan(90)'), { error: 'tan() of 90 degrees has no value' });
  assert.deepEqual(v('x+1'), { error: 'x has no value' });
  assert.deepEqual(v('w+1', { w: '4' }), { error: 'w has no value' });
  assert.deepEqual(v('10^400'), { error: '^ does not give a number' });
  assert.deepEqual(v('if(0, 1/0, 7)'), { value: 7 });
});
