/* V402's work-order tests (docs/work-orders/v402/SPEC.md): the toolbar in the room it has, the tools of the open panel, volume and mass in the project's unit.
   Outside tests/unit/ while the work orders are open, so `npm test` stays green. Run them with:
     node --test docs/work-orders/v402/v402.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v402/v402.test.mjs
   A function not built yet fails its own cases and no others. Expected values are worked by hand from the spec. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const FROM = {
  'bimFbRoom': 'src/js/engine/ui/fit-bar.js',
  'bimFbFit': 'src/js/engine/ui/fit-bar.js',
  'bimCsFor': 'src/js/engine/ui/clean-tools.js',
  'bimUnMatter': 'src/js/engine/properties/units-text.js'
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

test('WO-01 bimFbRoom: the free width between the left panel, the right panel and the view buttons', () => {
  const f = fn('bimFbRoom');
  // 1280 px, left panel to 294, Analyze open 290 wide, view buttons 36, 12 between things: 306 to 930
  assert.deepEqual(f({ w: 1280, left: 294, right: 290, nav: 36, gap: 12 }), { x: 306, w: 624 });
  assert.deepEqual(f({ w: 1280, left: 294, right: 0, nav: 36, gap: 12 }), { x: 306, w: 914 });
});
test('WO-01 bimFbRoom: no view buttons, no gap taken for them; never less than nothing', () => {
  const f = fn('bimFbRoom');
  assert.deepEqual(f({ w: 390, left: 0, right: 0, nav: 0, gap: 8 }), { x: 8, w: 374 });
  assert.deepEqual(f({ w: 600, left: 300, right: 300, nav: 36, gap: 12 }), { x: 312, w: 0 });
});
test('WO-02 bimFbFit: all of them when they fit exactly, and no More', () => {
  assert.deepEqual(fn('bimFbFit')([60, 60, 60], 188, 4, 50), { n: 3, more: false });
  assert.deepEqual(fn('bimFbFit')([], 100, 4, 50), { n: 0, more: false });
});
test('WO-02 bimFbFit: one pixel short, More needs its own room, so two go and not one', () => {
  // 50 + (60+4) + (60+4) = 178 fits 187; a third would be 242
  assert.deepEqual(fn('bimFbFit')([60, 60, 60], 187, 4, 50), { n: 2, more: true });
  // 177: 50+64 = 114 fits, 178 does not
  assert.deepEqual(fn('bimFbFit')([60, 60, 60], 177, 4, 50), { n: 1, more: true });
});
test('WO-02 bimFbFit: the first that does not fit ends it: a later narrow one never jumps the order', () => {
  assert.deepEqual(fn('bimFbFit')([60, 200, 20], 200, 4, 50), { n: 1, more: true });
  assert.deepEqual(fn('bimFbFit')([60, 60], 30, 4, 50), { n: 0, more: true });
});
test('WO-03 bimCsFor: Analyze and Presentation bring their own tools, any other panel leaves the step alone', () => {
  const f = fn('bimCsFor');
  assert.equal(f('mass', 'analyze'), 'analyze');
  assert.equal(f('mass', 'presentation'), 'present');
  ['layers', 'browser', 'assets', '', null, undefined, 'toString'].forEach((p) => assert.equal(f('mass', p), 'mass'));
});
test('WO-04 bimUnMatter: metric and feet, the unit in the label', () => {
  const f = fn('bimUnMatter');
  assert.deepEqual(f('volume', 1, false), ['Volume (m\u00b3)', '1.00']);
  assert.deepEqual(f('volume', 1, true), ['Volume (ft\u00b3)', '35.3']);
  assert.deepEqual(f('mass', 1, true), ['Mass (lb)', '2.20']);
  assert.deepEqual(f('mass', 2400, false), ['Mass (kg)', '2,400']);
});
test('WO-04 bimUnMatter: no more digits than are known, thousands grouped, nothing for no volume', () => {
  const f = fn('bimUnMatter');
  assert.equal(f('volume', 34567.891, false)[1], '34,568');
  assert.equal(f('volume', 1234567, false)[1], '1,234,567');
  assert.equal(f('volume', 0, true)[1], '0.00');
  [null, undefined, NaN, Infinity].forEach((v) => assert.deepEqual(f('volume', v, true), ['Volume (ft\u00b3)', '\u2014']));
});
