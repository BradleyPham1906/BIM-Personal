/* V359's work-order tests (docs/work-orders/v359/SPEC.md): the pure functions of src/js/engine/site-tools/parking-landscape.js.
   Outside tests/unit/ while the work orders are open. Run them with:
     node --test docs/work-orders/v359/v359.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v359/v359.test.mjs
   A function not built yet fails its own cases and no others. The file is read as text.
   Expected numbers come from the research's worked examples (docs/research/research-physical-world/ and
   docs/research/experiments/physical-world/), not from the implementation. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const NAMES = ['bimStallDepth', 'bimStallAlongAisle', 'bimTreesRequired', 'bimRowIslands', 'bimIslandSolve'];
function load() {
  let src = fs.readFileSync(path.join(ROOT, 'src/js/engine/site-tools/parking-landscape.js'), 'utf8');
  if (process.env.V359_REF) src += fs.readFileSync(process.env.V359_REF, 'utf8');
  src = src.replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\n?$/, '\n');
  return new Function(src + '\nreturn {' + NAMES.map((n) => n + ':typeof ' + n + "==='function'?" + n + ':undefined').join(',') + '};')();
}
const X = load();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet in src/js/engine/site-tools/parking-landscape.js'); return X[n]; };
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e === undefined ? 1e-9 : e), (m || '') + ' ' + a + ' is not ' + b);

/* NYC ZR 37-922 (one tree per 8 spaces, a half or more counts as one; islands at both ends of a row of 5 or more
   spaces and at most 15 spaces between islands), read 2026-12-10; Burr Ridge, IL, App. V (9 x 19 ft stalls). */
const NYC = { perSpaces: 8, round: 'half-up', minSpaces: 0 };
const lot = (p) => [0, 1, 2, 3].map(() => ({ positions: p, islands: X.bimRowIslands ? X.bimRowIslands(p, 15, 7).islands : [] }));
test('WO-01 stall depth across the aisle: L sin a + W cos a (Burr Ridge: 19.80, 20.95, 18 ft)', () => {
  const d = fn('bimStallDepth');
  near(d(19, 9, 45), 19.799, 1e-3); near(d(19, 9, 60), 20.954, 1e-3); assert.equal(d(18, 9, 90), 18);
  near(2 * d(19, 9, 45) + 13, 52.6, 0.05, 'a 45 degree module with a 13 ft aisle');
  assert.ok(Number.isNaN(d(19, 9, 0))); assert.ok(Number.isNaN(d(19, 9, 95)));
});
test('WO-02 stall width along the aisle: W / sin a (Burr Ridge 12\'9" and 10\'5")', () => {
  const w = fn('bimStallAlongAisle');
  near(w(9, 45), 12.728, 1e-3); near(w(9, 60), 10.392, 1e-3); assert.equal(w(9, 90), 9); assert.ok(Number.isNaN(w(0, 45)));
});
test('WO-03 trees an ordinance requires, with its rounding', () => {
  const t = fn('bimTreesRequired');
  assert.equal(t(40, NYC), 5); assert.equal(t(84, NYC), 11, '10.5 rounds up'); assert.equal(t(83, NYC), 10, '10.375 rounds down');
  assert.equal(t(144, { perSpaces: 5 }), 29, 'Henderson Co. gives no rounding: up by default'); assert.equal(t(144, { perSpaces: 5, round: 'down' }), 28);
  assert.equal(t(9, { perSpaces: 5, minSpaces: 10 }), 0, 'below the threshold, none'); assert.equal(t(40, { perSpaces: 5 }), 8);
  assert.ok(Number.isNaN(t(40, { perSpaces: 0 })));
});
test('WO-04 islands in a row: both ends of a long row, then at most every 15 stalls', () => {
  const r = fn('bimRowIslands');
  assert.deepEqual(r(12, 15, 7), { stalls: 10, islands: [0, 11] });
  assert.deepEqual(r(24, 15, 7), { stalls: 21, islands: [0, 16, 23] });
  assert.deepEqual(r(40, 15, 7), { stalls: 36, islands: [0, 16, 32, 39] });
  assert.deepEqual(r(6, 15, 7), { stalls: 6, islands: [] }, 'a short row has no end islands');
  assert.deepEqual(r(20, 15, 21), { stalls: 19, islands: [15] });
});
test('WO-05 the island solver adds islands until the trees fit (NYC: 0, 0, then 2 more on the 160-position lot)', () => {
  if (!X.bimRowIslands) return assert.fail('needs WO-04');
  const s = fn('bimIslandSolve');
  assert.deepEqual(s(lot(12), NYC, 1), { stalls: 40, islands: 8, trees: 5, added: 0 });
  assert.deepEqual(s(lot(24), NYC, 1), { stalls: 84, islands: 12, trees: 11, added: 0 });
  assert.deepEqual(s(lot(40), NYC, 1), { stalls: 142, islands: 18, trees: 18, added: 2 });
  assert.deepEqual(s(lot(40), NYC, 2), { stalls: 144, islands: 16, trees: 18, added: 0 }, 'two trees per island');
  const given = lot(40); s(given, NYC, 1); assert.equal(given[0].islands.length, 4, 'the given rows are not changed');
  assert.deepEqual(s([{ positions: 1, islands: [0] }], { perSpaces: 1, minSpaces: 0 }, 1), { stalls: 0, islands: 1, trees: 0, added: 0 });
});
