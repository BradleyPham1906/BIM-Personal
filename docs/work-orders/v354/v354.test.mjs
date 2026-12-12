/* V354's work-order tests (docs/work-orders/v354/SPEC.md): the pure functions of src/js/engine/bim/adjacency-score.js.
   Outside tests/unit/ while the work orders are open. Run them with:
     node --test docs/work-orders/v354/v354.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v354/v354.test.mjs
   A function not built yet fails its own cases and no others. The file is read as text.
   Expected numbers come from the research's worked examples (docs/research/research-physical-world/ and
   docs/research/experiments/physical-world/), not from the implementation. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const NAMES = ['bimRelValue', 'bimRelLetter', 'bimRelMatrix', 'bimRelTcr', 'bimGridTouch', 'bimGridCentroids', 'bimFlowDistance', 'bimRelLayoutScore', 'bimCorelapOrder', 'bimCraftSavings', 'bimQapCost', 'bimQapPairwise'];
function load() {
  let src = fs.readFileSync(path.join(ROOT, 'src/js/engine/bim/adjacency-score.js'), 'utf8');
  if (process.env.V354_REF) src += fs.readFileSync(process.env.V354_REF, 'utf8');
  src = src.replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\n?$/, '\n');
  return new Function(src + '\nreturn {' + NAMES.map((n) => n + ':typeof ' + n + "==='function'?" + n + ':undefined').join(',') + '};')();
}
const X = load();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet in src/js/engine/bim/adjacency-score.js'); return X[n]; };
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e === undefined ? 1e-9 : e), (m || '') + ' ' + a + ' is not ' + b);

/* Tompkins and Moore's seven-department example as Goetschalckx's course text gives it (ch. 16, 17); every expected
   number below is published there, reproduced in docs/research/experiments/adaptive-layout/e01-classic.mjs. */
const D = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const REL = { AB: 'E', AC: 'O', AD: 'I', AE: 'O', AF: 'U', AG: 'U', BC: 'U', BD: 'E', BE: 'I', BF: 'I', BG: 'U', CD: 'U', CE: 'U', CF: 'O', CG: 'U', DE: 'I', DF: 'U', DG: 'U', EF: 'A', EG: 'I', FG: 'E' };
const M = [...Array(7)].map((_, i) => [...Array(7)].map((_, j) => (i === j ? null : REL[D[Math.min(i, j)] + D[Math.max(i, j)]] || 'U')));
const fromTo = { AB: 45, AC: 15, AD: 25, AE: 10, AF: 5, BD: 30, BE: 25, BF: 15, CE: 5, CF: 10, DB: 20, DE: 35, EF: 65, EG: 35, FB: 5, FE: 25, FG: 65 };
const F = [...Array(8)].map(() => Array(8).fill(0));
for (const k in fromTo) { const i = D.indexOf(k[0]), j = D.indexOf(k[1]); F[i][j] += fromTo[k]; F[j][i] += fromTo[k]; }
const ALDEP_G = [[2, 4, 1, 7], [6, 5, 0, 3], [6, 5, 0, 3]];   /* ALDEP's layout (CEBH / GFAD / GFAD); H (7) the dummy */
test('WO-01 the letters\' values by method', () => {
  const v = fn('bimRelValue');
  assert.deepEqual('AEIOUX'.split('').map((l) => v(l)), [4, 3, 2, 1, 0, -1], 'Muther by default');
  assert.deepEqual('AEIOUX'.split('').map((l) => v(l, 'aldep')), [64, 16, 4, 1, 0, -1024]);
  assert.deepEqual('AEIOUX'.split('').map((l) => v(l, 'corelap')), [6, 5, 4, 3, 2, 1]);
  assert.ok(Number.isNaN(v('Z'))); assert.ok(Number.isNaN(v('A', 'craft'))); assert.ok(Number.isNaN(v('toString')));
});
test('WO-02 the programme\'s relation as a letter: required A, forbidden X, strength 1/2/3 E/I/O', () => {
  const l = fn('bimRelLetter');
  assert.equal(l({ kind: 'required' }), 'A'); assert.equal(l({ kind: 'forbidden' }), 'X');
  assert.deepEqual([1, 2, 3, 4].map((s) => l({ kind: 'desired', strength: s })), ['E', 'I', 'O', 'U']);
  assert.equal(l({ kind: 'required', status: 'rejected' }), 'U'); assert.equal(l(null), 'U'); assert.equal(l({ kind: 'other' }), 'U');
});
test('WO-03 the matrix from relations: the strongest letter wins, X over all, unknown ids skipped', () => {
  const m = fn('bimRelMatrix')(['a', 'b', 'c'], [{ a: 'a', b: 'b', kind: 'desired', strength: 3 }, { a: 'b', b: 'a', kind: 'desired', strength: 1 },
    { a: 'a', b: 'c', kind: 'required' }, { a: 'c', b: 'a', kind: 'forbidden' }, { a: 'a', b: 'z', kind: 'required' }, { a: 'b', b: 'b', kind: 'required' }]);
  assert.deepEqual(m, [[null, 'E', 'X'], ['E', null, 'U'], ['X', 'U', null]]);
});
test('WO-04 the total closeness rating (CORELAP: 19, 22, 14, 19, 23, 22, 17)', () => {
  assert.deepEqual(fn('bimRelTcr')(M, 'corelap'), [19, 22, 14, 19, 23, 22, 17]);
  assert.deepEqual(fn('bimRelTcr')([[null, 'A'], ['A', null]]), [4, 4]);
});
test('WO-05 who touches whom on a cell grid, by sides or with corners', () => {
  const t = fn('bimGridTouch'), side = t(ALDEP_G, 7, false), corner = t(ALDEP_G, 7, true);
  assert.equal(side[2][4], 1); assert.equal(side[2][6], 1); assert.equal(side[2][5], 0); assert.equal(corner[2][5], 1, 'C and F touch at a corner');
  assert.equal(side[0][7], undefined, 'the dummy (7) is outside n = 7');
  assert.deepEqual(t([[0, null], [-1, 1]], 2, true), [[0, 1], [1, 0]]); assert.deepEqual(t([[0, null], [-1, 1]], 2, false), [[0, 0], [0, 0]]);
});
test('WO-06 centroids of each department\'s cells', () => {
  const c = fn('bimGridCentroids')(ALDEP_G, 8, 10);
  assert.deepEqual(c[2], [5, 5]); assert.deepEqual(c[6], [5, 20]); assert.deepEqual(c[3], [35, 20]);
  assert.equal(fn('bimGridCentroids')([[0]], 2, 1)[1], null, 'a department with no cell');
});
test('WO-07 flow times rectilinear centroid distance (8150 with side 10; CRAFT\'s 815, 755, 740)', () => {
  const d = (g, s) => fn('bimFlowDistance')(X.bimGridCentroids ? X.bimGridCentroids(g, 8, s) : null, F);
  if (!X.bimGridCentroids) return assert.fail('needs WO-06');
  assert.equal(d(ALDEP_G, 10), 8150); assert.equal(d(ALDEP_G, 1), 815);
  assert.equal(d([[2, 4, 1, 3], [6, 5, 0, 3], [6, 5, 0, 7]], 1), 755); assert.equal(d([[7, 4, 1, 3], [6, 5, 0, 3], [6, 5, 0, 2]], 1), 740);
  assert.equal(fn('bimFlowDistance')([[0, 0], null, [3, 4]], [[0, 5, 2], [5, 0, 1], [2, 1, 0]]), 14, 'a missing centroid is skipped');
});
test('WO-08 a layout\'s score: the value of every touching pair (ALDEP 130 per triangle, 260 both)', () => {
  if (!X.bimGridTouch) return assert.fail('needs WO-05');
  assert.equal(fn('bimRelLayoutScore')(X.bimGridTouch(ALDEP_G, 7, true), M, 'aldep'), 130);
  assert.equal(fn('bimRelLayoutScore')([[0, 1], [1, 0]], [[null, 'X'], ['X', null]]), -1);
});
test('WO-09 CORELAP\'s order: by TCR, then A, E, I, O links to those placed (5, 6, 7, 2, 1, 4, 3)', () => {
  assert.deepEqual(fn('bimCorelapOrder')(M, [2, 1, 1, 2, 1, 2, 2]).map((i) => i + 1), [5, 6, 7, 2, 1, 4, 3]);
  assert.deepEqual(fn('bimCorelapOrder')([[null, 'U'], ['U', null]], [1, 2]), [1, 0], 'a TCR tie goes to the larger area');
  assert.deepEqual(fn('bimCorelapOrder')([[null, 'U'], ['U', null]], [1, 1]), [0, 1], 'then to the lower index');
});
test('WO-10 CRAFT\'s estimated savings for every pair that touches or has the same area (Table 17.30)', () => {
  const s = fn('bimCraftSavings')(ALDEP_G, 8, F, 1);
  const pub = { '1,2': 60, '2,3': -160, '1,4': 10, '2,5': -160, '3,5': -100, '1,6': -190, '4,6': -260, '5,6': 15, '1,7': -110, '3,7': -15, '4,7': -140, '6,7': -70, '2,8': -40, '3,8': 0, '4,8': 90, '5,8': -190 };
  assert.equal(s.length, 16);
  for (const r of s) assert.equal(r.saving, pub[(r.a + 1) + ',' + (r.b + 1)], (r.a + 1) + ',' + (r.b + 1));
  assert.deepEqual([s[0].a, s[0].b], [0, 1], 'pairs in order of the higher index, then the lower');
});
const nugD = '0 1 2 3 1 2 3 4 2 3 4 5|1 0 1 2 2 1 2 3 3 2 3 4|2 1 0 1 3 2 1 2 4 3 2 3|3 2 1 0 4 3 2 1 5 4 3 2|1 2 3 4 0 1 2 3 1 2 3 4|2 1 2 3 1 0 1 2 2 1 2 3|3 2 1 2 2 1 0 1 3 2 1 2|4 3 2 1 3 2 1 0 4 3 2 1|2 3 4 5 1 2 3 4 0 1 2 3|3 2 3 4 2 1 2 3 1 0 1 2|4 3 2 3 3 2 1 2 2 1 0 1|5 4 3 2 4 3 2 1 3 2 1 0'.split('|').map((r) => r.split(' ').map(Number));
const nugF = '0 5 2 4 1 0 0 6 2 1 1 1|5 0 3 0 2 2 2 0 4 5 0 0|2 3 0 0 0 0 0 5 5 2 2 2|4 0 0 0 5 2 2 10 0 0 5 5|1 2 0 5 0 10 0 0 0 5 1 1|0 2 0 2 10 0 5 1 1 5 4 0|0 2 0 2 0 5 0 10 5 2 3 3|6 0 5 10 0 1 10 0 0 0 5 0|2 4 5 0 0 1 5 0 0 0 10 10|1 5 2 0 5 5 2 0 0 0 5 0|1 0 2 5 1 4 3 5 10 5 0 2|1 0 2 5 1 0 3 0 10 0 2 0'.split('|').map((r) => r.split(' ').map(Number));
test('WO-11 the QAP cost (nug12\'s optimum, 578)', () => {
  const c = fn('bimQapCost'), p = [11, 6, 8, 2, 3, 7, 10, 0, 4, 5, 9, 1], inv = [];
  p.forEach((v, i) => { inv[v] = i; });
  assert.equal(Math.min(c(nugF, nugD, p), c(nugF, nugD, inv)), 578);
  assert.equal(c([[0, 2], [2, 0]], [[0, 3], [3, 0]], [0, 1]), 12);
});
test('WO-12 pairwise exchange stops at a local optimum (580 here, where the exact optimum is 570)', () => {
  const cells = []; for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) cells.push([c, r]);
  const D8 = cells.map((a) => cells.map((b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])));
  const F8 = F.map((r, i) => r.map((v, j) => (j > i ? v : 0)));
  for (const s of [[0, 1, 2, 3, 4, 5, 6, 7], [7, 6, 5, 4, 3, 2, 1, 0], [2, 4, 1, 7, 6, 5, 0, 3]]) {
    const r = fn('bimQapPairwise')(F8, D8, s); assert.equal(r.cost, 580); assert.equal(r.p.length, 8);
  }
  const start = [0, 1, 2, 3, 4, 5, 6, 7]; fn('bimQapPairwise')(F8, D8, start); assert.deepEqual(start, [0, 1, 2, 3, 4, 5, 6, 7], 'the start is not changed');
});
