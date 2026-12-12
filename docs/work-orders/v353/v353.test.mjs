/* V353's work-order tests (docs/work-orders/v353/SPEC.md): the pure functions of src/js/engine/commands/definitions.js.
   Outside tests/unit/ while the work orders are open. Run them with:
     node --test docs/work-orders/v353/v353.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v353/v353.test.mjs
   A function not built yet fails its own cases and no others. The file is read as text.
   Expected numbers come from the research's worked examples (docs/research/research-physical-world/ and
   docs/research/experiments/physical-world/), not from the implementation. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const NAMES = ['bimSchemaCheck', 'bimToolCheck', 'bimToolArgs', 'bimSemverCmp', 'bimDefCheck', 'bimDefFromHeader', 'bimDefForm'];
function load() {
  let src = fs.readFileSync(path.join(ROOT, 'src/js/engine/commands/definitions.js'), 'utf8');
  if (process.env.V353_REF) src += fs.readFileSync(process.env.V353_REF, 'utf8');
  src = src.replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\n?$/, '\n');
  return new Function(src + '\nreturn {' + NAMES.map((n) => n + ':typeof ' + n + "==='function'?" + n + ':undefined').join(',') + '};')();
}
const X = load();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet in src/js/engine/commands/definitions.js'); return X[n]; };
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e === undefined ? 1e-9 : e), (m || '') + ' ' + a + ' is not ' + b);

const TOOL = { name: 'layout_bays', description: 'Lay rooms out on bays', group: 'edit',
  inputSchema: { type: 'object', required: ['bay'], properties: { bay: { type: 'number', minimum: 3, maximum: 12 }, count: { type: 'integer', default: 4 }, mode: { type: 'string', enum: ['spine', 'none'] } } } };
/* BimCraft's own documented header (runtime/bimcraft-app/0.13.0/.../addons/python/scripts.js, lines 8 to 15) */
const HEADER = '# button: Make a plate\n# input width: number(1..500) = 100 | Width in mm\n# input kind: choice(plate, tube) = plate | Kind\n# input name: text = Plate | Name\n# input solid: bool = true | Make it solid\n# input count: integer(1..10) = 3 | Copies\nprint(cadcraft.inputs)';
test('WO-01 the schema check: types, ranges, enums, required, nested paths', () => {
  const c = fn('bimSchemaCheck');
  assert.deepEqual(c({ type: 'number', minimum: 1, maximum: 5 }, 3), []);
  assert.deepEqual(c({ type: 'number', minimum: 1 }, 0), [': at least 1']);
  assert.deepEqual(c({ type: 'integer' }, 2.5), [': a whole number is needed']);
  assert.deepEqual(c({ type: 'number' }, '3'), [': a number is needed']);
  assert.deepEqual(c({ type: 'number' }, NaN), [': a number is needed']);
  assert.deepEqual(c({ type: 'string', enum: ['a', 'b'] }, 'c'), [': not one of a, b']);
  assert.deepEqual(c({ type: 'boolean' }, 1), [': true or false is needed']);
  assert.deepEqual(c(TOOL.inputSchema, { count: 2 }), ['bay: missing']);
  assert.deepEqual(c(TOOL.inputSchema, { bay: 20, count: 1.5 }), ['bay: at most 12', 'count: a whole number is needed']);
  assert.deepEqual(c({ type: 'array', minItems: 2, items: { type: 'number' } }, [1, 'x']), ['[1]: a number is needed']);
  assert.deepEqual(c({ type: 'array', minItems: 2 }, [1]), [': at least 2 items']);
  assert.deepEqual(c({ type: 'object' }, []), [': an object is needed']);
  assert.deepEqual(c({ type: 'object', properties: { a: { type: 'object', properties: { b: { type: 'number' } } } } }, { a: { b: 'x' } }), ['a.b: a number is needed']);
  assert.deepEqual(c(null, 5), [], 'no schema accepts anything');
});
test('WO-02 a tool definition in MCP\'s shape: name, description, read or edit, an object schema', () => {
  const t = fn('bimToolCheck');
  assert.deepEqual(t(TOOL), { ok: true });
  assert.deepEqual(t({ ...TOOL, name: 'Layout' }), { error: 'bad name' });
  assert.deepEqual(t({ ...TOOL, name: '9x' }), { error: 'bad name' });
  assert.deepEqual(t({ ...TOOL, name: 'a'.repeat(65) }), { error: 'bad name' });
  assert.deepEqual(t({ ...TOOL, description: '' }), { error: 'no description' });
  assert.deepEqual(t({ ...TOOL, group: 'write' }), { error: 'group is read or edit' });
  assert.deepEqual(t({ ...TOOL, inputSchema: { type: 'array' } }), { error: 'inputSchema must be an object schema' });
  assert.deepEqual(t(null), { error: 'not a tool' });
});
test('WO-03 a call\'s arguments: defaults filled in, then checked; the caller\'s object not changed', () => {
  const a = fn('bimToolArgs'), given = { bay: 6 };
  assert.deepEqual(a(TOOL, given), { args: { bay: 6, count: 4 } });
  assert.deepEqual(given, { bay: 6 });
  assert.deepEqual(a(TOOL, { bay: 6, count: 2 }), { args: { bay: 6, count: 2 } }, 'a given value wins over the default');
  assert.deepEqual(a(TOOL, {}), { errors: ['bay: missing'] });
  assert.deepEqual(a(TOOL, { bay: 7, mode: 'loop' }), { errors: ['mode: not one of spine, none'] });
  assert.deepEqual(a(TOOL, undefined), { errors: ['bay: missing'] });
});
test('WO-04 versions compared as numbers, not text', () => {
  const v = fn('bimSemverCmp');
  assert.equal(v('1.10.0', '1.9.3'), 1); assert.equal(v('1.0.0', '1.0.0'), 0); assert.equal(v('0.2.1', '0.10.0'), -1); assert.equal(v('2.0.0', '10.0.0'), -1);
  assert.ok(Number.isNaN(v('1.0', '1.0.0'))); assert.ok(Number.isNaN(v('v1.0.0', '1.0.0')));
});
test('WO-05 a design definition: id, version, typed inputs whose defaults fit, outputs, a body of graph, rules or python', () => {
  const d = fn('bimDefCheck');
  const D = { format: 'design-definition', id: 'acme::bays', version: '1.2.0', inputs: { bay: { type: 'number', minimum: 3, maximum: 12, default: 6 } }, outputs: { rooms: { type: 'array' } }, body: { kind: 'python', source: '' } };
  assert.deepEqual(d(D), { ok: true });
  assert.deepEqual(d({ ...D, format: 'other' }), { error: 'not a design definition' });
  assert.deepEqual(d({ ...D, id: 'bays' }), { error: 'bad id' });
  assert.deepEqual(d({ ...D, version: '1.2' }), { error: 'bad version' });
  assert.deepEqual(d({ ...D, inputs: { 'two words': { type: 'number' } } }), { error: 'bad input name two words' });
  assert.deepEqual(d({ ...D, inputs: { bay: { type: 'array' } } }), { error: 'input bay: type is number, integer, string or boolean' });
  assert.deepEqual(d({ ...D, inputs: { bay: { type: 'number', maximum: 12, default: 20 } } }), { error: 'input bay: its default does not fit' });
  assert.deepEqual(d({ ...D, outputs: undefined }), { error: 'no outputs' });
  assert.deepEqual(d({ ...D, body: { kind: 'javascript' } }), { error: 'body kind is graph, rules or python' });
  for (const k of ['graph', 'rules']) assert.deepEqual(d({ ...D, body: { kind: k } }), { ok: true });
});
test('WO-06 inputs read from a Python script\'s header lines, as BimCraft writes them', () => {
  const r = fn('bimDefFromHeader')(HEADER);
  assert.deepEqual(r.order, ['width', 'kind', 'name', 'solid', 'count']);
  assert.deepEqual(r.inputs.width, { type: 'number', minimum: 1, maximum: 500, default: 100, description: 'Width in mm' });
  assert.deepEqual(r.inputs.kind, { type: 'string', enum: ['plate', 'tube'], default: 'plate', description: 'Kind' });
  assert.deepEqual(r.inputs.name, { type: 'string', default: 'Plate', description: 'Name' });
  assert.deepEqual(r.inputs.solid, { type: 'boolean', default: true, description: 'Make it solid' });
  assert.deepEqual(r.inputs.count, { type: 'integer', minimum: 1, maximum: 10, default: 3, description: 'Copies' });
  assert.deepEqual(fn('bimDefFromHeader')('# input n: number\nx = 1'), { inputs: { n: { type: 'number' } }, order: ['n'] });
  assert.deepEqual(fn('bimDefFromHeader')('print(1)'), { inputs: {}, order: [] });
  assert.deepEqual(fn('bimDefFromHeader')('# input n: vector = 1'), { error: 'line 1: unknown type vector' });
  assert.deepEqual(fn('bimDefFromHeader')('\n# input n: number(a..b)'), { error: 'line 2: range is a..b' });
  assert.deepEqual(fn('bimDefFromHeader')('# input k: choice = a'), { error: 'line 1: choice needs its options' });
});
test('WO-07 the form generated from the inputs, in order', () => {
  const h = X.bimDefFromHeader ? X.bimDefFromHeader(HEADER) : null;
  const inputs = h ? h.inputs : { width: { type: 'number', minimum: 1, maximum: 500, default: 100, description: 'Width in mm' } };
  const f = fn('bimDefForm')(inputs, h ? h.order : ['width']);
  assert.deepEqual(f[0], { name: 'width', label: 'Width in mm', control: 'number', step: 'any', min: 1, max: 500, choices: null, value: 100 });
  if (h) {
    assert.deepEqual(f.map((x) => x.control), ['number', 'select', 'text', 'checkbox', 'number']);
    assert.equal(f[4].step, 1); assert.deepEqual(f[1].choices, ['plate', 'tube']);
  }
  assert.deepEqual(fn('bimDefForm')({ b: { type: 'boolean' }, a: { type: 'string' } }).map((x) => x.name), ['b', 'a'], 'no order: the inputs\' own order');
  assert.equal(fn('bimDefForm')({ a: { type: 'string' } })[0].label, 'a', 'no description: the name');
});
