// V415 (docs/work-orders/v415/SPEC.md): Properties, short: what a shut group says, what is under More, what a search finds
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const r = (label, value = '', more = {}) => ({ label, value, field: true, box: false, on: 0, of: 0, head: false, changed: false, ...more });
const sum = (name, kind, rows, x) => E.bimPqSum(name, kind, rows, x);

test('a shut group of the model says what it holds', () => {
  assert.equal(sum('Location', 'model', [r('Latitude (deg N)', '39.9526'), r('Longitude (deg E)', '-75.1652')]), '39.95 N, 75.17 W');
  assert.equal(sum('Location', 'model', [r('Latitude (deg N)', '-33.86'), r('Longitude (deg E)', '151.2')]), '33.86 S, 151.20 E');
  assert.equal(sum('Location', 'model', [r('Latitude (deg N)', ''), r('Longitude (deg E)', '')]), 'Not set');
  assert.equal(sum('Location', 'model', [r('Latitude (deg N)', '0'), r('Longitude (deg E)', '0')]), '0.00 N, 0.00 E', 'zero is a place');
  assert.equal(sum('Site Context', 'model', [r('Radius (m)', '150'), r('Get', '', { on: 6, of: 6 })]), '150 m, all kinds');
  assert.equal(sum('Site Context', 'model', [r('Radius (m)', '150'), r('Get', '', { on: 2, of: 6 })]), '150 m, 2 of 6 kinds');
  assert.equal(sum('Data Layers', 'model', [r('None yet', 'parcels')]), 'None');
  assert.equal(sum('Data Layers', 'model', [r('Parcels', '3', { head: true })]), '1 layer');
  assert.equal(sum('Standards', 'model', [r('Place', 'Not set: each standard')]), 'Place not set');
  assert.equal(sum('Statistics', 'model', [r('Objects', '12')]), '12 objects');
  assert.equal(sum('Identity Data', 'model', [r('Project', ''), r('Client', 'City')]), 'Not named');
  assert.equal(sum('View', 'model', [r('Active Level', 'Level 0'), r('View', '3D View')]), 'Level 0, 3D View');
  assert.equal(sum('History', 'model', [], { state: 'No version yet, and nothing to commit' }), 'No version yet, and nothing to commit');
});
test('a shut group of a thing says what it holds', () => {
  assert.equal(sum('Dimensions', 'obj', [r('Width (ft-in)', "2'-0\""), r('Depth (ft-in)', "1'-0\""), r('Height (ft-in)', "9'-0\""), r('Rotation (\u00b0)', '0')]), "2'-0\" x 1'-0\" x 9'-0\"");
  assert.equal(sum('Dimensions', 'obj', [r('Width (m)', '0.5'), r('Height (m)', '3')]), '0.5 x 3 m', 'the unit once');
  assert.equal(sum('Dimensions', 'obj', [r('Area (ha)', '1.2')]), '1.2 ha');
  assert.equal(sum('Constraints', 'obj', [r('Level', 'Level 2'), r('Base Offset (m)', '0')]), 'Level 2');
  assert.equal(sum('Constraints', 'obj', [r('Level', '-'), r('Base Offset (m)', '1.5')]), 'At 1.5 m');
  assert.equal(sum('Materials and Finishes', 'obj', [r('Material', '\u2014 none \u2014')]), 'None');
  assert.equal(sum('Look in drawings', 'obj', [], { changed: 0 }), 'As its type');
  assert.equal(sum('Look in drawings', 'obj', [], { changed: 2 }), '2 changes');
  assert.equal(sum('Dependencies', 'obj', []), 'Not linked');
  assert.equal(sum('Dependencies', 'obj', [r('Level', 'Level 0')]), '1 link');
  assert.equal(sum('Pset_WallCommon', 'obj', [r('IsExternal', 'true')]), 'true', 'a file\'s own set: its first value');
});
test('what is rarely changed is under More, but not what still needs an answer or was changed', () => {
  const less = (n, k, row) => E.bimPqLess(n, k, row);
  assert.equal(less('Location', 'model', r('UTC Offset (h)', '-5')), true);
  assert.equal(less('Location', 'model', r('UTC Offset (h)', '')), false);
  assert.equal(less('Location', 'model', r('Latitude (deg N)', '39')), false);
  assert.equal(less('Look in drawings', 'obj', r('Opacity', '1')), true);
  assert.equal(less('Look in drawings', 'obj', r('Opacity', '.5', { changed: true })), false);
  assert.equal(less('Identity Data', 'obj', r('Pinned', '', { on: 0, of: 1 })), true);
  assert.equal(less('Identity Data', 'obj', r('Pinned', '', { on: 1, of: 1 })), false);
  assert.equal(less('Identity Data', 'model', r('Client', '')), false);
  assert.equal(less('Dimensions', 'obj', r('Leg 3', 'N 10 E')), true);
});
test('what is open at first', () => {
  assert.equal(E.bimPqStart('Location', 'model', false, []), true);
  assert.equal(E.bimPqStart('Map', 'model', false, []), false);
  assert.equal(E.bimPqStart('Use', 'obj', true, []), true, 'a thing\'s first group');
  assert.equal(E.bimPqStart('Dimensions', 'obj', false, []), true);
  assert.equal(E.bimPqStart('Constraints', 'obj', false, []), false);
  assert.equal(E.bimPqStart('Identity Data', 'obj', false, [r('Name', 'a'), r('Text', 'b')]), true, 'the words of a text');
  assert.equal(E.bimPqStart('Arrange', '', false, []), true, 'a board\'s, as it was');
});
test('a search finds a row by its name, and a group by either of its names', () => {
  const rows = [r('Level', 'Level 0'), r('Base Offset (ft-in)', "0'-0\"")];
  assert.deepEqual(E.bimPqFind('offset', 'Constraints', 'obj', rows), { all: false, rows: [1], any: true });
  assert.equal(E.bimPqFind('BASE off', 'Constraints', 'obj', rows).any, true, 'any case, any words');
  assert.equal(E.bimPqFind('position', 'Constraints', 'obj', rows).all, true);
  assert.equal(E.bimPqFind('constraints', 'Constraints', 'obj', rows).all, true, 'the name it had');
  assert.equal(E.bimPqFind('zebra', 'Constraints', 'obj', rows).any, false);
  assert.deepEqual(E.bimPqFind('trees', 'Site Context', 'model', [r('Get', '', { words: 'Buildings Trees' })]).rows, [0], 'a tick\'s name');
});
