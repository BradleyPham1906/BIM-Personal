// V248 WO-04 and WO-05: the shape of the ground on the boards (src/js/engine/site-analysis/land-shape.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const F = loadEngine();

test('curvature classes: convex, straight, concave, none', () => {
  assert.equal(F.bimLsCurvClass(0.5, 0.2), 0);
  assert.equal(F.bimLsCurvClass(0.2, 0.2), 1);
  assert.equal(F.bimLsCurvClass(-0.1, 0.2), 1);
  assert.equal(F.bimLsCurvClass(-0.3, 0.2), 2);
  assert.equal(F.bimLsCurvClass(NaN, 0.2), -1);
  assert.equal(F.bimLsCurvClass(undefined, 0.2), -1);
});

test('quantile breaks split the values into groups of about equal count', () => {
  const v = [];
  for (let i = 0; i < 100; i++) v.push(i);
  v.push(NaN);
  const br = F.bimLsQuantiles(v, 5);
  assert.deepEqual(br, [20, 40, 60, 80]);
  const cnt = [0, 0, 0, 0, 0];
  for (const x of v) { const g = F.bimLsGroup(x, br); if (g >= 0) cnt[g]++; }
  assert.deepEqual(cnt, [20, 20, 20, 20, 20]);
  assert.equal(F.bimLsGroup(NaN, br), -1);
  assert.deepEqual(F.bimLsQuantiles([], 5), []);
  assert.deepEqual(F.bimLsQuantiles([1, 2], 1), []);
});

test('viewshed settings are cleaned', () => {
  assert.deepEqual(F.bimLsVsClean(null), { eye: 1.6, tgt: 0, r: 500, at: null });
  assert.deepEqual(F.bimLsVsClean({ eye: '2', tgt: 1, r: 900, at: [3, 4] }), { eye: 2, tgt: 1, r: 900, at: [3, 4] });
  assert.deepEqual(F.bimLsVsClean({ eye: -1, tgt: 600, r: 5, at: [NaN, 1] }), { eye: 1.6, tgt: 0, r: 500, at: null });
});

test('the cell nearest a plan point, or null off the grid', () => {
  const D = { x0: -10, z0: -10, cell: 5, nx: 5, nz: 5 };
  assert.deepEqual(F.bimLsCellAt(D, 0, 0), [2, 2]);
  assert.deepEqual(F.bimLsCellAt(D, -10, 10), [0, 4]);
  assert.equal(F.bimLsCellAt(D, 20, 0), null);
});
