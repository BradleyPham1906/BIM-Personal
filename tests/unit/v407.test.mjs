/* V407's work-order tests (docs/work-orders/v407/SPEC.md): the one panel on the right.
   Expected values are worked by hand from the spec. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();
const loadSrc = () => ['site-analysis/panel.js', 'assets/scale-assets.js', 'properties/usages.js', 'properties/building-usage.js', 'bim/interiors-clearance-model.js'].map((f) => fs.readFileSync(new URL('../../src/js/engine/' + f, import.meta.url), 'utf8')).join('');
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet'); return X[n]; };

const on = (r) => r.tabs.filter((t) => t.on).map((t) => t.id).join(' ');
const ids = (r) => r.tabs.map((t) => t.id).join(' ');

test('WO-01 bimRpTabs: nothing selected and nothing asked for: shut, Properties ready', () => {
  const r = fn('bimRpTabs')({});
  assert.equal(r.open, false);
  assert.deepEqual(r.tabs, [{ id: 'props', name: 'Properties', on: true }, { id: 'assistant', name: 'Assistant', on: false }]);
});
test('WO-01 bimRpTabs: a selection opens Properties, unless it was shut for this one', () => {
  const f = fn('bimRpTabs');
  assert.equal(f({ sel: 'm1' }).open, true);
  assert.equal(f({ sel: 'm1', shut: 'm1' }).open, false);
  assert.equal(f({ sel: 'm2', shut: 'm1' }).open, true);
  assert.equal(f({ asked: 'props' }).open, true, 'asked for with nothing selected');
  assert.equal(f({ sel: 'm1', shut: 'm1', asked: 'props' }).open, true);
});
test('WO-01 bimRpTabs: a selection does not take the Assistant away', () => {
  const r = fn('bimRpTabs')({ asked: 'assistant', sel: 'm1', building: true, results: true });
  assert.equal(on(r), 'assistant'); assert.equal(r.open, true);
  assert.equal(ids(r), 'props areas results assistant');
});
test('WO-01 bimRpTabs: a tab asked for that is not there: Properties, by its own rule', () => {
  const r = fn('bimRpTabs')({ asked: 'areas' });
  assert.equal(on(r), 'props'); assert.equal(r.open, false); assert.equal(ids(r), 'props assistant');
  assert.equal(fn('bimRpTabs')({ asked: 'areas', sel: 'm1' }).open, true);
});
test('WO-02 bimRpWide: between 280 and 560, and the drawing keeps 480', () => {
  const f = fn('bimRpWide');
  assert.equal(f(0, 1440, 294), 320, 'nothing kept yet');
  assert.equal(f(100, 1440, 294), 280);
  assert.equal(f(900, 1920, 294), 560);
  assert.equal(f(560, 1280, 294), 506, '1280 - 294 - 480');
});
test('WO-02 bimRpWide: no room for it: 0, a sheet from the foot', () => {
  const f = fn('bimRpWide');
  assert.equal(f(320, 390, 0), 0);
  assert.equal(f(320, 719, 0), 0);
  assert.equal(f(320, 760, 0), 280);
  assert.equal(f(320, 1040, 294), 0, '266 is under 280');
});
test('WO-03 bimRpOrder: the named groups first, the rest as they came, empty ones left out', () => {
  const f = fn('bimRpOrder'), g = (title, rows) => ({ title, rows });
  const G = [g('Identity Data', 6), g('Phasing', 0), g('Constraints', 3), g('Dimensions', 5), g('Program', 4)];
  assert.deepEqual(f(G, ['Dimensions', 'Program', 'Phasing', 'Structural']).map((x) => x.title), ['Dimensions', 'Program', 'Identity Data', 'Constraints']);
  assert.equal(G.length, 5, 'the list given is not changed');
  assert.equal(G[0].title, 'Identity Data');
  assert.equal(f(G, ['Program'])[0], G[4], 'the same objects, not copies');
});

/* ---- the wiring ---- */
test('the groups named first and last are real groups of Properties, each in one list', () => {
  assert.equal(X.BIM_RP_FIRST.filter((t) => X.BIM_RP_LAST.includes(t)).length, 0);
  assert.equal(X.BIM_RP_FIRST[0], 'Use');
  const src = loadSrc();
  for (const t of [...X.BIM_RP_FIRST, ...X.BIM_RP_LAST].filter((t) => !t.startsWith('Graphics'))) assert.ok(src.includes("'" + t + "'"), t + ' is a group somewhere');
});
test('a program area is written in the project\'s unit and kept in square metres', () => {
  const was = X.A3D_UNITS.key;
  try {
    X.A3D_UNITS.key = 'ft-in'; assert.equal(X.bimIntArea(9.290304), 100); assert.equal(X.bimIntArea(null), null);
    X.A3D_UNITS.key = 'm'; assert.equal(X.bimIntArea(9.290304), 9.290304);
  } finally { X.A3D_UNITS.key = was; }
});
