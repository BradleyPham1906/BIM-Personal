/* V355's work-order tests (docs/work-orders/v355/SPEC.md): the pure functions of src/js/engine/bim/layout-alternatives.js.
   Outside tests/unit/ while the work orders are open. Run them with:
     node --test docs/work-orders/v355/v355.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v355/v355.test.mjs
   A function not built yet fails its own cases and no others. The file is read as text.
   Expected numbers come from the research's worked examples (docs/research/research-physical-world/ and
   docs/research/experiments/physical-world/), not from the implementation. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const NAMES = ['bimAltRng', 'bimAltShuffle', 'bimRectShared', 'bimAltMetrics', 'bimAltSignature', 'bimAltDominates', 'bimAltPareto'];
function load() {
  let src = fs.readFileSync(path.join(ROOT, 'src/js/engine/bim/layout-alternatives.js'), 'utf8');
  if (process.env.V355_REF) src += fs.readFileSync(process.env.V355_REF, 'utf8');
  src = src.replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\n?$/, '\n');
  return new Function(src + '\nreturn {' + NAMES.map((n) => n + ':typeof ' + n + "==='function'?" + n + ':undefined').join(',') + '};')();
}
const X = load();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet in src/js/engine/bim/layout-alternatives.js'); return X[n]; };
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e === undefined ? 1e-9 : e), (m || '') + ' ' + a + ' is not ' + b);

const MUTHER = { A: 4, E: 3, I: 2, O: 1, U: 0, X: -1 };
const R4 = [{ x: 0, y: 0, w: 5, h: 4 }, { x: 5, y: 0, w: 5, h: 4 }, { x: 0, y: 4, w: 5, h: 4 }, { x: 5, y: 4, w: 5, h: 4 }];
test('WO-01 a seeded generator (mulberry32): the same seed, the same numbers', () => {
  const r = fn('bimAltRng')(42), a = [r(), r(), r()];
  near(a[0], 0.6011037519201636, 1e-15); near(a[1], 0.44829055899754167, 1e-15); near(a[2], 0.8524657934904099, 1e-15);
  const s = fn('bimAltRng')(42); assert.equal(s(), a[0]);
  const z = fn('bimAltRng')(0)(); assert.ok(z >= 0 && z < 1);
});
test('WO-02 a seeded shuffle that leaves its input alone', () => {
  const src = [0, 1, 2, 3, 4, 5];
  assert.deepEqual(fn('bimAltShuffle')(src, 7), [4, 1, 2, 3, 5, 0]); assert.deepEqual(src, [0, 1, 2, 3, 4, 5]);
  assert.deepEqual(fn('bimAltShuffle')(src, 7), fn('bimAltShuffle')(src, 7));
  assert.deepEqual(fn('bimAltShuffle')([], 3), []);
});
test('WO-03 the wall two rectangles share', () => {
  const s = fn('bimRectShared');
  assert.equal(s(R4[0], R4[1]), 4); assert.equal(s(R4[0], R4[2]), 5); assert.equal(s(R4[0], R4[3]), 0, 'a corner is not a wall');
  assert.equal(s({ x: 0, y: 0, w: 2, h: 2 }, { x: 2, y: 1, w: 2, h: 5 }), 1);
  assert.equal(s({ x: 0, y: 0, w: 2, h: 2 }, { x: 2.5, y: 0, w: 2, h: 2 }), 0, 'a gap is not a wall');
});
test('WO-04 a layout\'s measures: score, required met, forbidden contacts, worst aspect, worst area error', () => {
  const M = [[null, 'A', 'X', 'E'], ['A', null, 'U', 'O'], ['X', 'U', null, 'I'], ['E', 'O', 'I', null]];
  const m = fn('bimAltMetrics')(R4, [20, 25, 20, 20], M, MUTHER, 1);
  near(m.maxAreaError, 0.2, 1e-12); delete m.maxAreaError;
  assert.deepEqual(m, { score: 4 - 1 + 1 + 2, required: 1, met: 1, forbidden: 1, worstAspect: 1.25 });
  const n = fn('bimAltMetrics')(R4, [20, 20, 20, 20], M, MUTHER, 4.5);
  assert.equal(n.met, 0, 'a 4 m wall is shorter than a 4.5 m door rule'); assert.equal(n.score, 0, 'only the 5 m walls count: X (-1) and O (+1)');
  assert.equal(fn('bimAltMetrics')(R4, [20, 20, 20, 20], M, { A: 64 }).score, 64, 'letters missing from the values add nothing');
});
test('WO-05 the arrangement\'s signature: the pairs sharing a door\'s length of wall', () => {
  const g = fn('bimAltSignature');
  assert.equal(g(R4), '0-1,0-2,1-3,2-3');
  assert.equal(g(R4, 4.5), '0-2,1-3', 'only the 5 m walls'); assert.equal(g([]), '');
  const row = [{ x: 0, y: 0, w: 2, h: 2 }, { x: 2, y: 0, w: 2, h: 2 }, { x: 4, y: 0, w: 2, h: 2 }];
  assert.equal(g(row), '0-1,1-2'); assert.equal(g([row[0], row[2], row[1]]), '0-2,1-2', 'a different order of rooms is a different arrangement');
});
test('WO-06 dominance: at least as good on every key, better on one', () => {
  const d = fn('bimAltDominates'), K = ['adj', 'err'], S = ['max', 'min'];
  assert.equal(d({ adj: 5, err: 0.1 }, { adj: 4, err: 0.2 }, K, S), true);
  assert.equal(d({ adj: 5, err: 0.1 }, { adj: 5, err: 0.1 }, K, S), false, 'equal is not dominance');
  assert.equal(d({ adj: 6, err: 0.3 }, { adj: 4, err: 0.2 }, K, S), false);
  assert.equal(d({ adj: 4, err: 0.1 }, { adj: 4, err: 0.2 }, K, S), true);
});
test('WO-07 the Pareto set: indexes of the options nothing dominates', () => {
  const p = fn('bimAltPareto'), items = [{ a: 5, e: 0.3 }, { a: 4, e: 0.1 }, { a: 3, e: 0.2 }, { a: 5, e: 0.3 }, { a: 2, e: 0.05 }];
  assert.deepEqual(p(items, ['a', 'e'], ['max', 'min']), [0, 1, 3, 4], 'ties both stay');
  assert.deepEqual(p([], ['a'], ['max']), []);
});
