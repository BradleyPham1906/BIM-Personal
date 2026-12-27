/* V408's work-order tests (docs/work-orders/v408/SPEC.md): the tabs of All tools.
   Outside tests/unit/ while the work orders are open, so `npm test` stays green. Run them with:
     node --test docs/work-orders/v408/v408.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v408/v408.test.mjs
   A function not built yet fails its own cases and no others. Expected values are worked by hand from the spec. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const FROM = {
  'bimAtPanels': 'src/js/engine/ui/all-tools.js',
  'bimAtTabs': 'src/js/engine/ui/all-tools.js'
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

test('WO-01 bimAtPanels: panels of one name become one, and no tool is drawn twice', () => {
  const r = fn('bimAtPanels')([{ t: 'Datum', small: ['bim:level', 'bim:grid'] }, { t: 'Build', big: [{ act: 'bim:wall', label: 'Wall' }], small: ['bim:column'] },
    { t: 'Datum', small: ['bim:grid', 'bim:level'] }, { t: 'Structure', small: ['bim:column', 'bim:beam', 'bim:wall'] }]);
  assert.deepEqual(r, [{ t: 'Datum', big: [], small: ['bim:level', 'bim:grid'] }, { t: 'Build', big: [{ act: 'bim:wall', label: 'Wall' }], small: ['bim:column'] },
    { t: 'Structure', big: [], small: ['bim:beam'] }]);
});
test('WO-01 bimAtPanels: a panel left with nothing goes, and what was given is not changed', () => {
  const P = [{ t: 'A', small: ['x'] }, { t: 'B', small: ['x'] }, { t: 'A', small: ['y'] }];
  assert.deepEqual(fn('bimAtPanels')(P), [{ t: 'A', big: [], small: ['x', 'y'] }]);
  assert.deepEqual(P, [{ t: 'A', small: ['x'] }, { t: 'B', small: ['x'] }, { t: 'A', small: ['y'] }]);
});
const TABS = [{ id: 'arch', name: 'Architecture', panels: [{ t: 'Build', small: ['bim:wall'] }] }, { id: 'struct', name: 'Structure', panels: [{ t: 'Structure', small: ['bim:wall', 'bim:beam'] }] },
  { id: 'a3dview', name: 'View', panels: [{ t: 'Create', small: ['v:top'] }] },
  { id: 'cad', name: '2D drawing', craft: 'drawing', panels: [{ t: 'Draw', small: ['craft:cad:line'] }] }, { id: 'parts', name: 'Parts', craft: 'parts', panels: [{ t: 'Sketch', small: ['craft:parts:sketch'] }] }];
const MAP = [['build', 'Build', ['arch', 'struct']], ['mep', 'Services', ['nothere']], ['view', 'View', ['a3dview']]];
test('WO-02 bimAtTabs: tabs gathered as the map says, in its order; one with nothing in it is not shown', () => {
  const r = fn('bimAtTabs')(TABS, MAP, 'own');
  assert.deepEqual(r.map((t) => t.name), ['Build', 'View']);
  assert.deepEqual(r[0], { id: 'build', name: 'Build', panels: [{ t: 'Build', big: [], small: ['bim:wall'] }, { t: 'Structure', big: [], small: ['bim:beam'] }] });
});
test('WO-02 bimAtTabs: a sister app\'s tab only while its view is open, last, and marked', () => {
  const r = fn('bimAtTabs')(TABS, MAP, 'drawing');
  assert.deepEqual(r.map((t) => t.id), ['build', 'view', 'cad']);
  assert.equal(r[2].now, true); assert.equal(r[0].now, undefined);
  assert.deepEqual(r[2].panels, TABS[3].panels);
});
