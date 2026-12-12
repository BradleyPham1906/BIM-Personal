/* V358's work-order tests (docs/work-orders/v358/SPEC.md): the pure functions of src/js/engine/bim/layout-reuse.js.
   Outside tests/unit/ while the work orders are open. Run them with:
     node --test docs/work-orders/v358/v358.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v358/v358.test.mjs
   A function not built yet fails its own cases and no others. The file is read as text.
   Expected numbers come from the research's worked examples (docs/research/research-physical-world/ and
   docs/research/experiments/physical-world/), not from the implementation. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const NAMES = ['bimReuseDepth', 'bimReuseScreen', 'bimUnitWidthOk', 'bimStackCost', 'bimStackAssign'];
function load() {
  let src = fs.readFileSync(path.join(ROOT, 'src/js/engine/bim/layout-reuse.js'), 'utf8');
  if (process.env.V358_REF) src += fs.readFileSync(process.env.V358_REF, 'utf8');
  src = src.replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\n?$/, '\n');
  return new Function(src + '\nreturn {' + NAMES.map((n) => n + ':typeof ' + n + "==='function'?" + n + ':undefined').join(',') + '};')();
}
const X = load();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet in src/js/engine/bim/layout-reuse.js'); return X[n]; };
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e === undefined ? 1e-9 : e), (m || '') + ' ' + a + ' is not ' + b);

test('WO-01 depth from the exterior walls: the deepest usable floor and the share beyond a limit', () => {
  const d = fn('bimReuseDepth');
  const sq = (n) => d(n, n, Array(n * n).fill(1), 1, 9);
  assert.deepEqual(sq(18), { maxDepth: 8.5, deepShare: 0 }, 'an 18 m plate: nothing beyond 9 m');
  const s36 = sq(36); near(s36.maxDepth, 17.5, 1e-12); near(s36.deepShare, 324 / 1296, 1e-12);
  const u = Array(25).fill(1); u[12] = 0;
  assert.equal(d(5, 5, u, 2, 0).maxDepth, 3, 'a hole is a wall too: cell size 2 m');
  assert.deepEqual(d(2, 2, [1, 1, 1], 1, 9), { error: 'bad input' });
});
test('WO-02 the screen before laying out an existing building', () => {
  const s = fn('bimReuseScreen');
  assert.deepEqual(s({ storeyHeight: 3.6, depth: 9, slab: 'post-tensioned', zoningEligible: true }, { minStoreyHeight: 2.9, maxDepth: 10.7 }), [
    { check: 'storey height', ok: true, value: 3.6, limit: 2.9 },
    { check: 'depth from core to exterior wall', ok: true, value: 9, limit: 10.7 },
    { check: 'post-tensioned slab: openings need scanning', ok: false, value: 'post-tensioned', limit: null }]);
  const t = s({ storeyHeight: 2.6, depth: 14, zoningEligible: false }, { minStoreyHeight: 2.9, maxDepth: 10.7 });
  assert.deepEqual(t.map((x) => x.ok), [false, false, false]);
  assert.deepEqual(s({}, {}), [], 'nothing known, nothing claimed');
});
test('WO-03 a unit\'s width against its depth (NYC ZR 15-112(c): at least a quarter)', () => {
  const u = fn('bimUnitWidthOk');
  assert.equal(u(5, 20, 0.25), true); assert.equal(u(4.9, 20, 0.25), false); assert.equal(u(5, 0, 0.25), false); assert.equal(u(5, 20, 0), false);
});
test('WO-04 the stacking cost: weight times floors apart, each pair once', () => {
  const V = [[0, 3, 0, 1], [3, 0, 2, 0], [0, 2, 0, 3], [1, 0, 3, 0]];
  assert.equal(fn('bimStackCost')([0, 1, 1, 0], V), 3 + 2 * 0 + 1 * 0 + 0 + 3 * 1 + 0);
  assert.equal(fn('bimStackCost')([0, 0, 0, 0], V), 0); assert.equal(fn('bimStackCost')([0, 2, 0, 0], V), 3 * 2 + 2 * 2);
});
test('WO-05 departments to floors: the largest first to the cheapest floor with room, then swaps', () => {
  const V = [[0, 3, 0, 1], [3, 0, 2, 0], [0, 2, 0, 3], [1, 0, 3, 0]];
  assert.deepEqual(fn('bimStackAssign')([400, 300, 300, 200], [600, 600], V), { floors: [0, 1, 1, 0], cost: 6 });
  assert.deepEqual(fn('bimStackAssign')([400, 300], [600, 600], [[0, 5], [5, 0]]), { floors: [0, 1], cost: 5 }, 'they cannot share a floor');
  assert.deepEqual(fn('bimStackAssign')([400, 300], [1000], [[0, 5], [5, 0]]), { floors: [0, 0], cost: 0 });
  assert.deepEqual(fn('bimStackAssign')([700], [600, 600], [[0]]), { error: 'does not fit: department 0' });
});
