/* V182 WO-06: a wall edge with its openings taken out (src/js/engine/bim/interiors-views-model.js). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();

test('an edge with no gap is whole', () => {
  assert.deepEqual(X.bimIsoCutEdge([0, 0], [10, 0], []), [[[0, 0], [10, 0]]]);
});
test('a gap in the middle leaves two pieces; gaps are clamped, sorted and merged', () => {
  assert.deepEqual(X.bimIsoCutEdge([0, 0], [10, 0], [[0.4, 0.6]]), [[[0, 0], [4, 0]], [[6, 0], [10, 0]]]);
  assert.deepEqual(X.bimIsoCutEdge([0, 0], [10, 0], [[0.7, 0.9], [-0.2, 0.1], [0.8, 0.95]]), [[[1, 0], [7, 0]], [[9.5, 0], [10, 0]]]);
  assert.deepEqual(X.bimIsoCutEdge([0, 0], [10, 0], [[0, 1]]), []);
});
