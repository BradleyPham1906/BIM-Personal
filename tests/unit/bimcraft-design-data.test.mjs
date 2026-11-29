// V314 (B8, B9): Design's wall types and schedules (bim/bimcraft-design-data.js): the form's reading, the table
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();

test('a wall type from the form: layers exterior first, structure as the core, a key from the name', () => {
  const r = E.bimDsnTypeRecipe('Brick cavity', 'brick 100 finish\ncavity insulation 50 insulation\nconcrete block 140 structure\ngypsum 13 mm finish', true);
  assert.equal(r.recipe.key, 'wall-brick-cavity');
  assert.equal(r.recipe.exterior, true);
  assert.deepEqual(r.recipe.layers.map((l) => [l.mat, l.t, l.function, l.core]), [['brick', 100, 'finish', false], ['cavity insulation', 50, 'insulation', false], ['concrete block', 140, 'structure', true], ['gypsum', 13, 'finish', false]]);
});
test('the form says what is wrong', () => {
  assert.match(E.bimDsnTypeRecipe('', 'a 1 structure').error, /name/);
  assert.match(E.bimDsnTypeRecipe('X', 'brick hundred finish').error, /Line 1/);
  assert.match(E.bimDsnTypeRecipe('X', 'brick 100 finish').error, /structure/);
  assert.match(E.bimDsnTypeRecipe('X', '\n\n').error, /at least one layer/);
});
test('a schedule as a table: head, rows, total, its CSV button; text escaped', () => {
  const h = E.bimDsnSchedHtml('Doors', { head: ['Mark', 'Type'], rows: [['D1', '<b>']], total: ['1 door'] }, 'doors', (s) => String(s).replace(/</g, '&lt;'));
  assert.match(h, /<th>Mark<\/th><th>Type<\/th>/);
  assert.match(h, /<td>&lt;b><\/td>/);
  assert.match(h, /data-dsn="csv-doors"/);
  assert.equal(E.bimDsnSchedHtml('X', null, 'x', String), '');
});
