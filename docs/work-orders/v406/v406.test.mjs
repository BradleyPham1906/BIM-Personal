/* V406's work-order tests (docs/work-orders/v406/SPEC.md): the one project list in the left panel.
   Outside tests/unit/ while the work orders are open, so `npm test` stays green. Run them with:
     node --test docs/work-orders/v406/v406.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v406/v406.test.mjs
   A function not built yet fails its own cases and no others. Expected values are worked by hand from the spec. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const FROM = {
  'bimLlTree': 'src/js/engine/ui/left-list.js',
  'bimLlSeek': 'src/js/engine/ui/left-list.js'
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

const D = { storeys: [{ id: 's2', name: 'Level 2' }, { id: 's1', name: 'Level 1' }], views: [{ id: 'own', name: 'Project model' }, { id: 'model3d', name: '3D model' }, { id: 'own', name: 'Project model' }], sheets: [] };

test('WO-01 bimLlTree: five heads in one order, shut ones with their count', () => {
  const r = fn('bimLlTree')(D, {});
  assert.deepEqual(r.map((x) => x.id), ['storeys', 'views', 'sheets', 'schedules', 'families']);
  assert.deepEqual(r.map((x) => x.name), ['Storeys', 'Views', 'Sheets', 'Schedules', 'Families']);
  assert.deepEqual(r.map((x) => x.count), [2, 2, 0, 0, 0], 'a view named twice counts once');
  assert.deepEqual(r.map((x) => x.add), ['storey', '', 'sheet', '', 'family']);
  assert.ok(r.every((x) => x.depth === 0 && x.open === false));
});
test('WO-01 bimLlTree: an open head shows its things once each, in their order', () => {
  const r = fn('bimLlTree')(D, { views: 1 });
  assert.deepEqual(r.slice(1, 4), [{ id: 'views', name: 'Views', depth: 0, count: 2, add: '', open: true },
    { id: 'own', name: 'Project model', depth: 1, kind: 'views' }, { id: 'model3d', name: '3D model', depth: 1, kind: 'views' }]);
  assert.equal(r.length, 7);
});
test('WO-02 bimLlSeek: the rows that match, under their heads, and no head without one', () => {
  const f = fn('bimLlSeek'), rows = [{ id: 'storeys', name: 'Storeys', depth: 0 }, { id: 's1', name: 'Level 1', depth: 1 }, { id: 's2', name: 'Level 2', depth: 1 },
    { id: 'views', name: 'Views', depth: 0 }, { id: 'own', name: 'Project model', depth: 1 }];
  assert.deepEqual(f(rows, ' LEVEL ').map((r) => r.id), ['storeys', 's1', 's2']);
  assert.deepEqual(f(rows, 'model').map((r) => r.id), ['views', 'own']);
  assert.deepEqual(f(rows, 'views'), [], 'a head is not a thing to find');
  assert.equal(f(rows, '  '), rows);
  assert.equal(f(rows, null), rows);
});
