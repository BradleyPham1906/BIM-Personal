/* V404's work-order tests (docs/work-orders/v404/SPEC.md): one home for each thing.
   Outside tests/unit/ while the work orders are open, so `npm test` stays green. Run them with:
     node --test docs/work-orders/v404/v404.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v404/v404.test.mjs
   A function not built yet fails its own cases and no others. Expected values are worked by hand from the spec. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const FROM = {
  'bimPlOf': 'src/js/engine/ui/places.js',
  'bimPlAudit': 'src/js/engine/ui/places.js',
  'bimPlLost': 'src/js/engine/ui/places.js'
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

const PL = { exact: { 'cmd:DIST': 'tools', 'cs:light': 'menu' }, kinds: { view: 'left', rail: 'menu', act: 'tools' } };

test('WO-01 bimPlOf: the id itself first, then its kind, then All tools', () => {
  const f = fn('bimPlOf');
  assert.equal(f('cmd:DIST', PL), 'tools');
  assert.equal(f('view:model3d', PL), 'left');
  assert.equal(f('cmd:DUCT', PL), 'all');
  assert.equal(f('act:m:exportset', PL), 'tools', 'the kind is what stands before the first colon');
  assert.equal(f('toString:x', PL), 'all');
});
test('WO-02 bimPlAudit: nothing to say when each thing is at home once', () => {
  assert.deepEqual(fn('bimPlAudit')({ left: ['view:model3d'], tools: ['cmd:DIST'] }, PL, {}), { away: [], again: [] });
});
test('WO-02 bimPlAudit: 3D model in four places: three away from home, and named once as repeated', () => {
  const r = fn('bimPlAudit')({ card: ['view:model3d'], tools: ['view:model3d', 'cmd:DIST'], menu: ['view:model3d'], left: ['view:model3d'] }, PL, {});
  assert.deepEqual(r.away, [['view:model3d', 'card', 'left'], ['view:model3d', 'tools', 'left'], ['view:model3d', 'menu', 'left']]);
  assert.deepEqual(r.again, [['view:model3d', ['card', 'tools', 'menu', 'left']]]);
});
test('WO-02 bimPlAudit: a second door that is allowed is neither; a thing twice in one place is one place', () => {
  const f = fn('bimPlAudit');
  assert.deepEqual(f({ left: ['view:model3d'], card: ['view:model3d'] }, PL, { 'view:model3d': ['card'] }), { away: [], again: [] });
  assert.deepEqual(f({ tools: ['cmd:DIST', 'cmd:DIST'] }, PL, {}), { away: [], again: [] });
});
test('WO-03 bimPlLost: what was there before and is reached nowhere now, each once, in the old order', () => {
  const f = fn('bimPlLost');
  assert.deepEqual(f(['a:1', 'a:2', 'a:3', 'a:2', 'a:4'], { bar: ['a:1'] }, ['a:4']), ['a:2', 'a:3']);
  assert.deepEqual(f(['a:1'], {}, ['a:1']), []);
  assert.deepEqual(f(['constructor'], {}, []), ['constructor']);
});
