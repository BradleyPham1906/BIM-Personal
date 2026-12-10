/* V219 WO-05: the match rule and the CPU path of the switch (src/js/engine/analysis/gpu-compute.js). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();

test('the GPU matches only within the tolerance of the largest input', () => {
  const a = [0, 2, 0, 0], ref = [0, 1, 0.5, 0];
  assert.equal(X.bimGcMatches(ref, [0, 1 + 1.9e-6, 0.5, 0], a).match, true);
  assert.equal(X.bimGcMatches(ref, [0, 1 + 2.1e-6, 0.5, 0], a).match, false);
  assert.equal(X.bimGcMatches(ref, [0, NaN, 0.5, 0], a).match, false);
  assert.equal(X.bimGcWorkgroups(18, 'x'), 3);
});

test('with no verdict the switch runs the CPU reference', async () => {
  const a = new Array(18 * 18).fill(0); a[9 * 18 + 9] = 1;
  const r = await X.bimGcDiffuseRun(a, 18, 0.24, 100);
  assert.equal(r.on, 'cpu');
  assert.ok(Math.abs(X.bimGcSum(r.grid) - 0.30728186670470226) < 1e-15);
});

test('the kernel is one WGSL entry with workgroups of 8 by 8 and the reference\'s order of sums', () => {
  assert.match(X.BIM_GC_WGSL, /@workgroup_size\(8, 8\)/);
  assert.match(X.BIM_GC_WGSL, /\(\(src\[i - n\] \+ src\[i \+ n\]\) \+ src\[i - 1u\]\) \+ src\[i \+ 1u\]/);
});
