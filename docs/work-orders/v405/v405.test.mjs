/* V405's work-order tests (docs/work-orders/v405/SPEC.md): the toolbar's groups.
   Outside tests/unit/ while the work orders are open, so `npm test` stays green. Run them with:
     node --test docs/work-orders/v405/v405.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v405/v405.test.mjs
   A function not built yet fails its own cases and no others. Expected values are worked by hand from the spec. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const FROM = {
  'bimTgPick': 'src/js/engine/ui/tool-groups.js',
  'bimTgRow': 'src/js/engine/ui/tool-groups.js',
  'bimTgTip': 'src/js/engine/ui/tool-groups.js'
};   // each function and the file it is written in
function load() {
  const out = {};
  const ref = process.env.WO_REF ? fs.readFileSync(process.env.WO_REF, 'utf8') : '';
  for (const file of new Set(Object.values(FROM))) {
    const p = path.join(ROOT, file);
    const src = fs.existsSync(p) ? fs.readFileSync(p, 'utf8').replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\s*$/, '\n') : '';
    const names = Object.keys(FROM).filter((n) => FROM[n] === file);
    Object.assign(out, new Function(src + '\n' + ref + '\nreturn {' + names.map((n) => n + ':typeof ' + n + "==='function'?" + n + ':undefined').join(',') + '};')());
  }
  return out;
}
const X = load();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet'); return X[n]; };

const wall = { name: 'Wall', id: 'cmd:WALL', icon: 'wall' };
const line = { name: 'Line', id: 'cmd:LINE', icon: 'line', more: [{ name: 'Line', id: 'cmd:LINE', icon: 'line' }, { name: 'Arc', id: 'cmd:ARC', icon: 'arc' }] };
const sel = { name: 'Select', id: 'cs:select', icon: 'select' }, dist = { name: 'Measure', id: 'cmd:DIST', icon: 'measure' };
const all = () => true;

test('WO-01 bimTgPick: the variant used last is on the button, and the slot keeps its own name', () => {
  const f = fn('bimTgPick');
  assert.deepEqual(f(line, { 'cmd:LINE': 'cmd:ARC' }), { slot: 'cmd:LINE', name: 'Arc', id: 'cmd:ARC', icon: 'arc', more: 2 });
  assert.deepEqual(f(line, {}), { slot: 'cmd:LINE', name: 'Line', id: 'cmd:LINE', icon: 'line', more: 2 });
});
test('WO-01 bimTgPick: a variant that is gone falls back; a tool with no variants says none', () => {
  const f = fn('bimTgPick');
  assert.equal(f(line, { 'cmd:LINE': 'cmd:SPLINE' }).id, 'cmd:LINE');
  assert.deepEqual(f(wall, { 'cmd:WALL': 'cmd:ARC' }), { slot: 'cmd:WALL', name: 'Wall', id: 'cmd:WALL', icon: 'wall', more: 0 });
});
test('WO-02 bimTgRow: a line between groups, none at the ends', () => {
  const r = fn('bimTgRow')([[sel], [wall, line], [dist]], all, 9);
  assert.deepEqual(r.row, [sel, { line: true }, wall, line, { line: true }, dist]);
  assert.deepEqual(r.more, []);
});
test('WO-02 bimTgRow: a group whose tools are not there leaves no line behind', () => {
  assert.deepEqual(fn('bimTgRow')([[sel], [wall], [dist]], (id) => id !== 'cmd:WALL', 9).row, [sel, { line: true }, dist]);
  assert.deepEqual(fn('bimTgRow')([[wall], [dist]], (id) => id !== 'cmd:WALL', 9).row, [dist]);
});
test('WO-02 bimTgRow: what does not fit goes to More in its order, and a line is not a tool', () => {
  const r = fn('bimTgRow')([[sel], [wall, line], [dist]], all, 2);
  assert.deepEqual(r.row, [sel, { line: true }, wall]);
  assert.deepEqual(r.more, [line, dist]);
  assert.deepEqual(fn('bimTgRow')([[sel]], all, 0), { row: [], more: [sel] });
});
test('WO-03 bimTgTip: name, key, what it does; no empty brackets', () => {
  const f = fn('bimTgTip');
  assert.equal(f('Wall', 'WA', 'draw a wall by its ends'), 'Wall (WA): draw a wall by its ends');
  assert.equal(f('Wall', '', 'draw a wall by its ends'), 'Wall: draw a wall by its ends');
  assert.equal(f('Wall', 'WA', ''), 'Wall (WA)');
  assert.equal(f('Wall', null, undefined), 'Wall');
});
