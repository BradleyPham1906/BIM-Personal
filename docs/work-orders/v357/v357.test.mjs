/* V357's work-order tests (docs/work-orders/v357/SPEC.md): the pure functions of src/js/engine/bim/layout-grow.js.
   Outside tests/unit/ while the work orders are open. Run them with:
     node --test docs/work-orders/v357/v357.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v357/v357.test.mjs
   A function not built yet fails its own cases and no others. The file is read as text.
   Expected numbers come from the research's worked examples (docs/research/research-physical-world/ and
   docs/research/experiments/physical-world/), not from the implementation. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const NAMES = ['bimGrowRng', 'bimGrowGrid', 'bimGrowDist', 'bimGrowFit', 'bimGrowSeeds', 'bimGrowRect', 'bimGrowL', 'bimGrowMeasure', 'bimGrowLargestRect'];
function load() {
  let src = fs.readFileSync(path.join(ROOT, 'src/js/engine/bim/layout-grow.js'), 'utf8');
  if (process.env.V357_REF) src += fs.readFileSync(process.env.V357_REF, 'utf8');
  src = src.replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\n?$/, '\n');
  return new Function(src + '\nreturn {' + NAMES.map((n) => n + ':typeof ' + n + "==='function'?" + n + ':undefined').join(',') + '};')();
}
const X = load();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet in src/js/engine/bim/layout-grow.js'); return X[n]; };
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e === undefined ? 1e-9 : e), (m || '') + ' ' + a + ' is not ' + b);

/* The research's L-shaped plate (docs/research/experiments/adaptive-layout/e-b1-growth-boundaries.mjs): a bar 30 x 11 m
   and a wing 18 x 9 m, 1 m cells, a fixed 4 x 5 m core, two columns; 12 rooms (422 m2) and 14 weighted links. Every
   expected number is that experiment's output. Codes: -1 free, -2 core, -3 column, -9 outside. */
function lSite() {
  const X = 30, Y = 20, inside = [];
  for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) inside.push((y < 11 && x < 30) || (y >= 11 && x < 18) ? 1 : 0);
  return { X, Y, inside, columns: [[7, 7], [14, 15]], cores: [{ x: 9, y: 9, w: 4, h: 5 }] };
}
const ROOMS = [['lobby', 50, false], ['open', 140, true], ['meet1', 30, true], ['meet2', 20, true], ['kitchen', 25, false], ['offA', 18, true],
  ['offB', 18, true], ['lounge', 45, true], ['wc', 14, false], ['store', 10, false], ['copy', 12, false], ['training', 40, true]];
const LINKS = [['lobby', 'core', 3], ['lobby', 'meet1', 3], ['lobby', 'training', 3], ['lobby', 'lounge', 2], ['lobby', 'wc', 2], ['open', 'copy', 3],
  ['open', 'kitchen', 2], ['open', 'meet2', 2], ['open', 'offA', 2], ['offA', 'offB', 3], ['kitchen', 'lounge', 3], ['store', 'copy', 2], ['training', 'store', 1], ['wc', 'core', 2]];
const IDX = {}; ROOMS.forEach((r, i) => { IDX[r[0]] = i; });
const W = ROOMS.map(() => new Array(13).fill(0));
for (const l of LINKS) { const a = l[0] === 'core' ? 12 : IDX[l[0]], b = l[1] === 'core' ? 12 : IDX[l[1]]; if (a < 12) W[a][b] = l[2]; if (b < 12) W[b][a] = l[2]; }
const ROOMDEF = ROOMS.map((r) => ({ target: r[1], window: r[2] })), T = ROOMS.map((r) => r[1]), WIN = ROOMS.map((r) => r[2]);
const SEEDS = [338, 116, 130, 525, 123, 232, 229, 244, 458, 107, 110, 424];
test('WO-01 a seeded generator of its own (the same as V355\'s mulberry32)', () => {
  const r = fn('bimGrowRng')(42); near(r(), 0.6011037519201636, 1e-15); near(r(), 0.44829055899754167, 1e-15);
});
test('WO-02 the cell grid: free, core, columns, outside', () => {
  const g = fn('bimGrowGrid')(lSite());
  assert.equal(g.X, 30); assert.equal(g.g.length, 600);
  assert.equal(g.g.filter((v) => v === -1).length, 470); assert.equal(g.g.filter((v) => v === -2).length, 20);
  assert.equal(g.g.filter((v) => v === -3).length, 2); assert.equal(g.g.filter((v) => v === -9).length, 108);
  assert.equal(g.g[7 * 30 + 7], -3); assert.equal(g.g[9 * 30 + 9], -2); assert.equal(g.g[15 * 30 + 25], -9);
  assert.deepEqual(fn('bimGrowGrid')({ X: 2, Y: 2, inside: [1, 1, 1] }), { error: 'bad site' });
  const c = fn('bimGrowGrid')({ X: 2, Y: 1, inside: [1, 1], columns: [[0, 0]], cores: [{ x: 0, y: 0, w: 1, h: 1 }] });
  assert.deepEqual(c.g, [-2, -1], 'a column inside a core stays core');
});
test('WO-03 distances: to the facade through any floor, to a wall through free floor only', () => {
  if (!X.bimGrowGrid) return assert.fail('needs WO-02');
  const g = X.bimGrowGrid({ X: 5, Y: 1, inside: [1, 1, 1, 1, 1], columns: [[2, 0]] });
  assert.deepEqual(fn('bimGrowDist')(g, 'facade'), [0.5, 0.5, 0.5, 0.5, 0.5], 'every cell of a one-cell strip is on the facade');
  const h = X.bimGrowGrid({ X: 5, Y: 5, inside: Array(25).fill(1), columns: [[2, 2]] });
  const f = fn('bimGrowDist')(h, 'facade'), w = fn('bimGrowDist')(h, 'wall');
  assert.equal(f[12], 2.5, 'the column cell is 2 steps in'); assert.equal(f[6], 1.5);
  assert.equal(w[12], 1e9, 'a column is no free floor'); assert.equal(w[7], 0.5, 'next to the column is next to a wall'); assert.equal(w[6], 1.5, 'a diagonal neighbour is not next to it');
});
test('WO-04 the fit check before any layout', () => {
  if (!X.bimGrowGrid) return assert.fail('needs WO-02');
  assert.deepEqual(fn('bimGrowFit')(X.bimGrowGrid(lSite()), T), { free: 470, needed: 422, fits: true, short: 0 });
  assert.deepEqual(fn('bimGrowFit')(X.bimGrowGrid(lSite()), T.concat([60])), { free: 470, needed: 482, fits: false, short: 12 });
});
test('WO-05 seeds: placed by links, size, the facade for window rooms; the research\'s cells', () => {
  if (!X.bimGrowGrid) return assert.fail('needs WO-02');
  const grid = X.bimGrowGrid(lSite()), s = fn('bimGrowSeeds')(grid, ROOMDEF, W, { core: { x: 9, y: 9, w: 4, h: 5 } });
  assert.deepEqual(s, { seeds: SEEDS });
  assert.equal(grid.g[SEEDS[0]], -1, 'the grid is not changed');
  const a = fn('bimGrowSeeds')(grid, ROOMDEF, W, { core: { x: 9, y: 9, w: 4, h: 5 }, seed: 5 }), b = fn('bimGrowSeeds')(grid, ROOMDEF, W, { core: { x: 9, y: 9, w: 4, h: 5 }, seed: 5 });
  assert.deepEqual(a, b, 'a seed gives the same alternative every time'); assert.notDeepEqual(a.seeds, SEEDS);
  assert.ok(fn('bimGrowSeeds')(X.bimGrowGrid({ X: 1, Y: 1, inside: [1] }), [{ target: 1 }, { target: 1 }], [[0, 0, 0], [0, 0, 0]], {}).error);
});
test('WO-06 and WO-07 rectangular then L-shaped growth: the research\'s result (cap mode)', () => {
  if (!X.bimGrowGrid) return assert.fail('needs WO-02');
  const grid = X.bimGrowGrid(lSite()), st = fn('bimGrowRect')(grid, SEEDS, T);
  assert.equal(st.area.length, 12); assert.ok(st.area.every((a, i) => a <= T[i] * 1.5 && a >= 1));
  const st2 = fn('bimGrowL')(grid, st, T, false);
  assert.equal(st2.g.filter((v) => v === -1).length, 45, '45 m2 left spare');
  assert.ok(st2.area.every((a, i) => Math.abs(a - T[i]) / T[i] <= 0.0715), 'worst area error 7 %');
  assert.equal(grid.g[SEEDS[0]], -1); assert.notEqual(st.g, st2.g, 'each phase returns a new grid');
});
test('WO-07 fill mode gives every cell to a room', () => {
  if (!X.bimGrowGrid || !X.bimGrowRect) return assert.fail('needs WO-02 and WO-06');
  const grid = X.bimGrowGrid(lSite()), st = fn('bimGrowL')(grid, X.bimGrowRect(grid, SEEDS, T), T, true);
  assert.equal(st.g.filter((v) => v === -1).length, 0);
});
test('WO-08 the measures: links met by a shared wall, area error, spare, rooms without a window', () => {
  if (!X.bimGrowGrid || !X.bimGrowRect || !X.bimGrowL) return assert.fail('needs WO-02, WO-06, WO-07');
  const grid = X.bimGrowGrid(lSite()), g = X.bimGrowL(grid, X.bimGrowRect(grid, SEEDS, T), T, false).g;
  const m = fn('bimGrowMeasure')(grid, g, W, T, WIN);
  assert.equal(m.required, 14); assert.equal(m.met, 10); near(m.weighted, 25 / 33, 1e-9); near(m.maxAreaError, 1 / 14, 1e-9);
  assert.equal(m.spare, 45); assert.deepEqual(m.noWindow, [2]); assert.equal(m.area.reduce((a, b) => a + b, 0), 470 - 45, 'the rooms hold every cell but the spare');
  const f = fn('bimGrowMeasure')(grid, X.bimGrowL(grid, X.bimGrowRect(grid, SEEDS, T), T, true).g, W, T, WIN);
  assert.equal(f.met, 11); assert.equal(f.spare, 0);
});
test('WO-09 the largest free rectangle (210 of 470 m2: why v1\'s rectangle alone wastes this site)', () => {
  if (!X.bimGrowGrid) return assert.fail('needs WO-02');
  assert.deepEqual(fn('bimGrowLargestRect')(X.bimGrowGrid(lSite())), { area: 210, usable: 470 });
  assert.deepEqual(fn('bimGrowLargestRect')(X.bimGrowGrid({ X: 3, Y: 2, inside: [1, 1, 1, 1, 1, 1] })), { area: 6, usable: 6 });
});
