/* V406's work-order tests (docs/work-orders/v406/SPEC.md): the one project list in the left panel.
   Expected values are worked by hand from the spec. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet'); return X[n]; };

const D = { storeys: [{ id: 's2', name: 'Level 2' }, { id: 's1', name: 'Level 1' }], views: [{ id: 'own', name: 'Project model' }, { id: 'model3d', name: '3D model' }, { id: 'own', name: 'Project model' }], sheets: [] };

test('WO-01 bimLlTree: five heads in one order, shut ones with their count', () => {
  const r = fn('bimLlTree')(D, {});
  assert.deepEqual(r.map((x) => x.id), ['storeys', 'views', 'sheets', 'schedules', 'families']);
  assert.deepEqual(r.map((x) => x.name), ['Storeys', 'Views', 'Sheets', 'Schedules', 'Families']);
  assert.deepEqual(r.map((x) => x.count), [2, 2, 0, 0, 0], 'a view named twice counts once');
  assert.deepEqual(r.map((x) => x.add), ['storey', 'view', 'sheet', '', 'family']);
  assert.ok(r.every((x) => x.depth === 0 && x.open === false));
});
test('WO-01 bimLlTree: an open head shows its things once each, in their order', () => {
  const r = fn('bimLlTree')(D, { views: 1 });
  assert.deepEqual(r.slice(1, 4), [{ id: 'views', name: 'Views', depth: 0, count: 2, add: 'view', open: true },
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

/* ---- the wiring ---- */
test('a storey stands in the list to the inch, and keeps its whole figure', () => {
  const was = X.A3D_UNITS.key;
  try {
    X.A3D_UNITS.key = 'ft-in';
    assert.equal(X.bimStInch(3.1), '10\'-2"');
    assert.match(X.bimStField(true, 'class="h"', 3.1), /data-unm="3\.1".* value="10&#39;-2&quot;"|data-unm="3\.1".* value="10'-2&quot;"/);
    assert.notEqual(X.bimStField(false, 'class="h"', 3.1), X.bimStField(true, 'class="h"', 3.1), 'the full screen has the whole figure');
    X.A3D_UNITS.key = 'm';
    assert.equal(X.bimStInch(3.1), '3.1 m');
  } finally { X.A3D_UNITS.key = was; }
});
test('the data of the list: Project model once, first; every view of an app after the elevations', () => {
  const V = X.bimLlData().views.map((v) => v.name);
  assert.equal(V[0], 'Project model');
  assert.equal(new Set(V).size, V.length);
  assert.ok(V.indexOf('Civil') > V.indexOf('Right Elevation'));
});
