/* V193 WO-06: a distance along a wall and a plan point, both ways (src/js/engine/bim/facade-openings-ui.js). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();
const L = { bim: { centerline: [[0, 0], [4, 0], [4, 3]], closed: false } };

test('a wall of two pieces: its length and each distance as a point', () => {
  const P = X.bimFopPath(L);
  assert.equal(P.len, 7);
  assert.deepEqual(X.bimFopAlongToXZ(P, 2), [2, 0]);
  assert.deepEqual(X.bimFopAlongToXZ(P, 5.5), [4, 1.5]);
  assert.equal(X.bimFopXZToAlong(P, [4.2, 1.5]), 5.5);
  assert.equal(X.bimFopXZToAlong(P, [1, -0.3]), 1);
});
test('the opening code keeps 8% of a piece clear', () => {
  const P = X.bimFopPath(L);
  assert.equal(X.bimFopClear(P, 2), true);
  assert.equal(X.bimFopClear(P, 0.2), false);
  assert.equal(X.bimFopClear(P, 3.9), false);
  assert.equal(X.bimFopClear(P, 5.5), true);
});
