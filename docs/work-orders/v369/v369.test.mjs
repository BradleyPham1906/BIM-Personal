/* V369's work-order tests (docs/work-orders/v369/SPEC.md): the pure functions of src/js/engine/history/options.js.
   Outside tests/unit/ while the work orders are open. Run them with:
     node --test docs/work-orders/v369/v369.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v369/v369.test.mjs
   A function not built yet fails its own cases and no others. Expected values are worked by hand from the spec, on the podium and
   tower of docs/research/experiments/v368-path-options/, not taken from an implementation. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const FILE = path.join(ROOT, 'src/js/engine/history/options.js');
const NAMES = ['bimOpCarry', 'bimOpNext', 'bimOpRows'];
function load() {
  let src = fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\n$/, '\n') : '';
  if (process.env.V369_REF) src += fs.readFileSync(process.env.V369_REF, 'utf8');
  return new Function(src + '\nreturn {' + NAMES.map((n) => n + ':typeof ' + n + "==='function'?" + n + ':undefined').join(',') + '};')();
}
const X = load();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet'); return X[n]; };

const site = (o) => o.t === 'property' || !!o.context;
const own = () => ({ objs: [{ id: 'm1', t: 'solid' }, { id: 'lot', t: 'property', d: 50 }, { id: 'old', context: { kind: 'building' } }, { id: 'm2', t: 'solid' }], site: { zoning: { far: 4 }, design: { solar: { roofKwh: 5 } } },
  titleBlock: { project: 'Old' }, views: [{ id: 'v1' }], sheets: [], layers: [{ id: 'l0', name: 'Model' }, { id: 'lb', name: 'Only here' }], levels: [{ id: 'a' }], bimModel: { rev: 3 } });
const live = () => ({ objs: [{ id: 'x', t: 'solid' }, { id: 'lot', t: 'property', d: 60 }, { id: 'new', context: { kind: 'building' } }], site: { zoning: { far: 2 }, name: 'S', design: { solar: { roofKwh: 9 } } },
  titleBlock: { project: 'New' }, views: [{ id: 'v1' }, { id: 'v2' }], sheets: [{ id: 's1' }], layers: [{ id: 'l0', name: 'Renamed' }, { id: 'ls', name: 'Site' }], levels: [{ id: 'z' }], bimModel: null });

test('WO-01 bimOpCarry: the option keeps its design; the site is the one on screen now', () => {
  const r = fn('bimOpCarry')(own(), live(), site);
  assert.deepEqual(r.objs.map((o) => o.id), ['m1', 'm2', 'lot', 'new']); assert.equal(r.objs[2].d, 60); assert.deepEqual(r.levels, [{ id: 'a' }]); assert.deepEqual(r.bimModel, { rev: 3 });
  assert.deepEqual(r.site, { zoning: { far: 2 }, name: 'S', design: { solar: { roofKwh: 5 } } }); assert.equal(r.titleBlock.project, 'New'); assert.equal(r.views.length, 2); assert.equal(r.sheets.length, 1);
});
test('WO-01 bimOpCarry: an option never analyzed does not get the other one\'s results', () => {
  const o = own(); delete o.site.design; const r = fn('bimOpCarry')(o, live(), site); assert.equal('design' in r.site, false); const n = own(); delete n.site; assert.equal('design' in fn('bimOpCarry')(n, live(), site).site, false);
});
test('WO-01 bimOpCarry: every layer an object needs is there, today\'s first, each once', () => {
  assert.deepEqual(fn('bimOpCarry')(own(), live(), site).layers, [{ id: 'l0', name: 'Renamed' }, { id: 'ls', name: 'Site' }, { id: 'lb', name: 'Only here' }]);
});
test('WO-01 bimOpCarry: nothing given to it is changed', () => {
  const a = own(), b = live(); fn('bimOpCarry')(a, b, site); assert.deepEqual(a, own()); assert.deepEqual(b, live()); const r = fn('bimOpCarry')({}, {}, site); assert.deepEqual(r.objs, []); assert.deepEqual(r.layers, []);
});
test('WO-02 bimOpNext: the first free letter from B; the first option is A', () => {
  const f = fn('bimOpNext'); assert.equal(f([]), 'Option B'); assert.equal(f(['main']), 'Option B'); assert.equal(f(['main', 'Option B']), 'Option C'); assert.equal(f(['main', 'Option C']), 'Option B'); assert.equal(f(['main', 'option b', 'Courtyard']), 'Option C', 'a name in other letters is the same name');
  const all = ['main']; for (let i = 66; i <= 90; i++) all.push('Option ' + String.fromCharCode(i)); assert.equal(f(all), 'Option 27'); assert.equal(f(all.concat('Option 27')), 'Option 28');
});
const A = { name: 'Option A', f: { gfa: 4020, gfaMax: 6000, far: 1.34, farMax: 2, units: 30, storeys: 9, height: 29.3, heightMax: 25, cover: 40, solar: 2031, solarOld: false } };
const B = { name: 'Option B', f: { gfa: 6300, gfaMax: 6000, far: 2.1, farMax: 2, units: null, storeys: 9, height: 18.6, heightMax: 25, cover: 20, solar: 1500, solarOld: true } };
test('WO-03 bimOpRows: one row a number, one value an option, over its limit marked', () => {
  const r = fn('bimOpRows')([A, B]), by = Object.fromEntries(r.map((x) => [x.k, x])); assert.deepEqual(r.map((x) => x.k), ['gfa', 'far', 'units', 'storeys', 'height', 'cover', 'solar']);
  assert.deepEqual(by.gfa.vals, [{ v: 4020, over: false, old: false }, { v: 6300, over: true, old: false }]); assert.deepEqual(by.height.vals.map((v) => v.over), [true, false]); assert.deepEqual(by.units.vals.map((v) => v.v), [30, null]);
  assert.deepEqual(by.solar.vals.map((v) => v.old), [false, true]); assert.deepEqual(r.map((x) => x.max), [6000, 2, null, null, 25, null, null]);
});
test('WO-03 bimOpRows: a row says whether the options differ; one nobody has is left out', () => {
  const r = fn('bimOpRows')([A, B]), by = Object.fromEntries(r.map((x) => [x.k, x])); assert.equal(by.storeys.differ, false); assert.equal(by.gfa.differ, true); assert.equal(by.units.differ, true);
  assert.deepEqual(fn('bimOpRows')([{ name: 'a', f: { gfa: 5 } }, { name: 'b', f: null }]).map((x) => [x.k, x.differ, x.vals.map((v) => v.v)]), [['gfa', true, [5, null]]]); assert.deepEqual(fn('bimOpRows')([]), []);
});
