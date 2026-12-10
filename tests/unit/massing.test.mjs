/* V213 WO-06: a storey's ring shrunk to the area left (src/js/engine/site-tools/massing.js). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();
const area = (P) => Math.abs(P.reduce((t, p, i) => { const q = P[(i + 1) % P.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;

test('a ring shrunk about its centre to a smaller area', () => {
  const P = [[0, 0], [10, 0], [10, 10], [0, 10]];
  const Q = X.bimMassShrink(P, 100, 25);
  assert.ok(Math.abs(area(Q) - 25) < 1e-9);
  assert.deepEqual(Q[0], [2.5, 2.5]);
});
test('a ring is kept when the area is not smaller; usage from the residential share', () => {
  const P = [[0, 0], [4, 0], [4, 4]];
  assert.deepEqual(X.bimMassShrink(P, 8, 9), P);
  assert.equal(X.bimMassUsage({ res: 100 }), 'Residential');
  assert.equal(X.bimMassUsage({ res: 0 }), 'Non-residential');
  assert.equal(X.bimMassUsage({ res: 60 }), 'Mixed use');
});
