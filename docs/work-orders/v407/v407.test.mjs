/* V407's work-order tests (docs/work-orders/v407/SPEC.md): the one place on the right.
   Outside tests/unit/ while the work orders are open, so `npm test` stays green. Run them with:
     node --test docs/work-orders/v407/v407.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v407/v407.test.mjs
   A function not built yet fails its own cases and no others. Expected values are worked by hand from the spec. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const FROM = {
  'bimRtTabs': 'src/js/engine/ui/right-tabs.js',
  'bimRtWide': 'src/js/engine/ui/right-tabs.js',
  'bimRtOrder': 'src/js/engine/ui/right-tabs.js'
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

const on = (r) => r.tabs.filter((t) => t.on).map((t) => t.id).join(' ');
const ids = (r) => r.tabs.map((t) => t.id).join(' ');

test('WO-01 bimRtTabs: nothing selected and nothing asked for: shut, Properties ready', () => {
  const r = fn('bimRtTabs')({});
  assert.equal(r.open, false);
  assert.deepEqual(r.tabs, [{ id: 'props', name: 'Properties', on: true }, { id: 'assistant', name: 'Assistant', on: false }]);
});
test('WO-01 bimRtTabs: a selection opens Properties, unless it was shut for this one', () => {
  const f = fn('bimRtTabs');
  assert.equal(f({ sel: 'm1' }).open, true);
  assert.equal(f({ sel: 'm1', shut: 'm1' }).open, false);
  assert.equal(f({ sel: 'm2', shut: 'm1' }).open, true);
  assert.equal(f({ asked: 'props' }).open, true, 'asked for with nothing selected');
  assert.equal(f({ sel: 'm1', shut: 'm1', asked: 'props' }).open, true);
});
test('WO-01 bimRtTabs: a selection does not take the Assistant away', () => {
  const r = fn('bimRtTabs')({ asked: 'assistant', sel: 'm1', building: true, results: true });
  assert.equal(on(r), 'assistant'); assert.equal(r.open, true);
  assert.equal(ids(r), 'props areas results assistant');
});
test('WO-01 bimRtTabs: a tab asked for that is not there: Properties, by its own rule', () => {
  const r = fn('bimRtTabs')({ asked: 'areas' });
  assert.equal(on(r), 'props'); assert.equal(r.open, false); assert.equal(ids(r), 'props assistant');
  assert.equal(fn('bimRtTabs')({ asked: 'areas', sel: 'm1' }).open, true);
});
test('WO-02 bimRtWide: between 280 and 560, and the drawing keeps 480', () => {
  const f = fn('bimRtWide');
  assert.equal(f(0, 1440, 294), 320, 'nothing kept yet');
  assert.equal(f(100, 1440, 294), 280);
  assert.equal(f(900, 1920, 294), 560);
  assert.equal(f(560, 1280, 294), 506, '1280 - 294 - 480');
});
test('WO-02 bimRtWide: no room for it: 0, a sheet from the foot', () => {
  const f = fn('bimRtWide');
  assert.equal(f(320, 390, 0), 0);
  assert.equal(f(320, 719, 0), 0);
  assert.equal(f(320, 760, 0), 280);
  assert.equal(f(320, 1040, 294), 0, '266 is under 280');
});
test('WO-03 bimRtOrder: the named groups first, the rest as they came, empty ones left out', () => {
  const f = fn('bimRtOrder'), g = (title, rows) => ({ title, rows });
  const G = [g('Identity Data', 6), g('Phasing', 0), g('Constraints', 3), g('Dimensions', 5), g('Program', 4)];
  assert.deepEqual(f(G, ['Dimensions', 'Program', 'Phasing', 'Structural']).map((x) => x.title), ['Dimensions', 'Program', 'Identity Data', 'Constraints']);
  assert.equal(G.length, 5, 'the list given is not changed');
  assert.equal(G[0].title, 'Identity Data');
  assert.equal(f(G, ['Program'])[0], G[4], 'the same objects, not copies');
});
