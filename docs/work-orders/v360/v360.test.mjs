/* V360's work-order tests (docs/work-orders/v360/SPEC.md): the pure functions of src/js/engine/site-tools/site-paths.js.
   Outside tests/unit/ while the work orders are open. Run them with:
     node --test docs/work-orders/v360/v360.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v360/v360.test.mjs
   A function not built yet fails its own cases and no others. The file is read as text.
   Expected numbers come from the research's worked examples (docs/research/research-physical-world/ and
   docs/research/experiments/physical-world/), not from the implementation. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const NAMES = ['bimPathSlope', 'bimPathMst', 'bimPathProfile'];
function load() {
  let src = fs.readFileSync(path.join(ROOT, 'src/js/engine/site-tools/site-paths.js'), 'utf8');
  if (process.env.V360_REF) src += fs.readFileSync(process.env.V360_REF, 'utf8');
  src = src.replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\n?$/, '\n');
  return new Function(src + '\nreturn {' + NAMES.map((n) => n + ':typeof ' + n + "==='function'?" + n + ':undefined').join(',') + '};')();
}
const X = load();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet in src/js/engine/site-tools/site-paths.js'); return X[n]; };
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e === undefined ? 1e-9 : e), (m || '') + ' ' + a + ' is not ' + b);

/* The research's ground (docs/research/experiments/adaptive-layout/landscape_slope_path.py): 120 x 60 cells of 1 m,
   a 2.5 m ridge with a saddle near the north edge; from A (10, 20) to B (109, 20), 99 m apart. */
const NX = 120, NZ = 60, Z = [];
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  const x = i + 0.5, z = j + 0.5, d = Math.abs(x - 60), ridge = d < 25 ? 2.5 * (0.5 + 0.5 * Math.cos(Math.PI * d / 25)) : 0;
  Z.push(ridge * (1 - 0.7 * Math.max(0, 1 - Math.abs(z - 52) / 10)));
}
test('WO-01 the least-cost path within a slope limit (1:20: 126.3 m with 8 neighbours, 120.8 m with 16)', () => {
  const p = fn('bimPathSlope'), go = (o) => p(Z, NX, NZ, 1, [10, 20], [109, 20], o);
  near(go({}).length, 99, 1e-9, 'no limit: the straight line');
  near(go({ maxSlope: 0.05 }).length, 126.338, 1e-3); near(go({ maxSlope: 0.05, neighbours: 16 }).length, 120.762, 1e-3);
  near(go({ maxSlope: 1 / 12 }).length, 123.024, 1e-3); near(go({ maxSlope: 1 / 12, neighbours: 16 }).length, 116.838, 1e-3);
  const r = go({ maxSlope: 0.05 }); assert.deepEqual(r.path[0], [10, 20]); assert.deepEqual(r.path[r.path.length - 1], [109, 20]);
  assert.ok(Math.max(...r.path.map((c) => c[1])) >= 50, 'it goes round by the saddle');
  assert.deepEqual(go({ maxSlope: 0.01 }), { error: 'no route within the slope limit' });
  assert.deepEqual(p([0, 1], 2, 2, 1, [0, 0], [1, 0], {}), { error: 'bad input' });
});
test('WO-02 joining places by a minimum spanning tree', () => {
  const m = fn('bimPathMst');
  assert.deepEqual(m(4, [[0, 1, 4, 3], [1, 0, 2, 5], [4, 2, 0, 1], [3, 5, 1, 0]]), { edges: [[0, 1], [1, 2], [2, 3]], total: 4 });
  assert.deepEqual(m(3, [[0, Infinity, 1], [Infinity, 0, Infinity], [1, Infinity, 0]]), { error: 'not all points can be joined' });
  assert.deepEqual(m(0, []), { edges: [], total: 0 }); assert.deepEqual(m(1, [[0]]), { edges: [], total: 0 });
});
test('WO-03 a path\'s slope profile: steepest move, length over the limit, the longest run over it', () => {
  if (!X.bimPathSlope) return assert.fail('needs WO-01');
  const pr = (o) => fn('bimPathProfile')(X.bimPathSlope(Z, NX, NZ, 1, [10, 20], [109, 20], o).path, Z, NX, 1, 0.05);
  const f = pr({}); near(f.length, 99, 1e-9); near(f.steepest, 0.1567, 1e-4); near(f.over, 40, 1e-9); near(f.longestRunOver, 20, 1e-9);
  const t = pr({ maxSlope: 1 / 12 }); near(t.over, 27.485, 1e-3); near(t.longestRunOver, 14, 1e-9);
  assert.equal(pr({ maxSlope: 0.05 }).over, 0);
});
