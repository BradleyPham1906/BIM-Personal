/* V356's work-order tests (docs/work-orders/v356/SPEC.md): the pure functions of src/js/engine/bim/layout-redim.js.
   Outside tests/unit/ while the work orders are open. Run them with:
     node --test docs/work-orders/v356/v356.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v356/v356.test.mjs
   A function not built yet fails its own cases and no others. The file is read as text.
   Expected numbers come from the research's worked examples (docs/research/research-physical-world/ and
   docs/research/experiments/physical-world/), not from the implementation. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const NAMES = ['bimLpSimplex', 'bimRectTopology', 'bimRedim'];
function load() {
  let src = fs.readFileSync(path.join(ROOT, 'src/js/engine/bim/layout-redim.js'), 'utf8');
  if (process.env.V356_REF) src += fs.readFileSync(process.env.V356_REF, 'utf8');
  src = src.replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\n?$/, '\n');
  return new Function(src + '\nreturn {' + NAMES.map((n) => n + ':typeof ' + n + "==='function'?" + n + ':undefined').join(',') + '};')();
}
const X = load();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet in src/js/engine/bim/layout-redim.js'); return X[n]; };
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e === undefined ? 1e-9 : e), (m || '') + ' ' + a + ' is not ' + b);

const R4 = [{ id: 'a', x: 0, y: 0, w: 5, h: 4 }, { id: 'b', x: 5, y: 0, w: 5, h: 4 }, { id: 'c', x: 0, y: 4, w: 5, h: 4 }, { id: 'd', x: 5, y: 4, w: 5, h: 4 }];
function holds(rects, topo, W, H, targets, door) {
  const e = 1e-6;
  rects.forEach((r, i) => {
    assert.ok(r.x >= -e && r.y >= -e && r.x + r.w <= W + e && r.y + r.h <= H + e, 'room ' + i + ' inside');
    assert.ok(r.w * r.h >= targets[i] * 0.97, 'room ' + i + ' area ' + r.w * r.h + ' near ' + targets[i]);
  });
  for (const t of topo) {
    const p = rects[t.i], q = rects[t.j];
    const g = { L: q.x - (p.x + p.w), R: p.x - (q.x + q.w), B: q.y - (p.y + p.h), T: p.y - (q.y + q.h) }[t.rel];
    assert.ok(g >= -e, 'pair ' + t.i + '-' + t.j + ' keeps ' + t.rel);
    if (t.touch) {
      assert.ok(Math.abs(g) < e, 'pair ' + t.i + '-' + t.j + ' still touches');
      const ov = t.rel === 'L' || t.rel === 'R' ? Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y) : Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x);
      assert.ok(ov >= door - e, 'pair ' + t.i + '-' + t.j + ' shares a door');
    }
  }
}
test('WO-01 the simplex: a textbook maximum, equalities, unbounded and infeasible', () => {
  const s = fn('bimLpSimplex');
  const a = s([3, 5], [[1, 0], [0, 2], [3, 2]], [4, 12, 18], ['<=', '<=', '<=']);
  assert.equal(a.status, 'optimal'); near(a.value, 36, 1e-9); near(a.x[0], 2, 1e-9); near(a.x[1], 6, 1e-9);
  const b = s([-1, -1], [[1, 1], [1, -1]], [2, 0], ['>=', '=']); near(b.value, -2, 1e-9); near(b.x[0], 1, 1e-9);
  assert.equal(s([1, 1], [[1, -1]], [1], ['<=']).status, 'unbounded');
  assert.equal(s([1], [[1], [1]], [1, 3], ['<=', '>=']).status, 'infeasible');
  const n = s([2, 3], [[-1, -1]], [-4], ['>=']); assert.equal(n.status, 'optimal', 'a negative right-hand side'); assert.equal(s([1], [[1, 2]], [1], ['<=']).status, 'bad input');
  const m = s([1, 1], [[1, 2], [3, 1]], [4, 6], ['<=', '<=']); near(m.value, 2.8, 1e-9);
});
test('WO-02 a layout\'s arrangement: each pair\'s side and whether it touches', () => {
  assert.deepEqual(fn('bimRectTopology')(R4), [
    { i: 0, j: 1, rel: 'L', touch: true }, { i: 0, j: 2, rel: 'B', touch: true }, { i: 0, j: 3, rel: 'L', touch: false },
    { i: 1, j: 2, rel: 'R', touch: false }, { i: 1, j: 3, rel: 'B', touch: true }, { i: 2, j: 3, rel: 'L', touch: true }]);
  assert.deepEqual(fn('bimRectTopology')([{ x: 0, y: 0, w: 1, h: 1 }, { x: 3, y: 5, w: 1, h: 1 }]), [{ i: 0, j: 1, rel: 'B', touch: false }], 'the larger gap decides');
});
test('WO-03 re-sizing in a new boundary keeps the arrangement and the shared doors', () => {
  if (!X.bimRectTopology) return assert.fail('needs WO-02');
  const topo = X.bimRectTopology(R4), T = [18, 18, 18, 18];
  for (const W of [10, 9.5, 11, 12]) {
    const r = fn('bimRedim')(R4, topo, W, 8, T);
    assert.ok(r.rects, 'width ' + W + ': ' + r.error); holds(r.rects, topo, W, 8, T, 1);
    assert.deepEqual(r.rects.map((x) => x.id), ['a', 'b', 'c', 'd']);
  }
});
test('WO-03 a boundary too small for this arrangement is refused, not squeezed', () => {
  if (!X.bimRectTopology) return assert.fail('needs WO-02');
  const topo = X.bimRectTopology(R4);
  assert.deepEqual(fn('bimRedim')(R4, topo, 8, 8, [18, 18, 18, 18]), { error: 'does not fit with this arrangement' });
  assert.deepEqual(fn('bimRedim')(R4, topo, 10, 8, [0, 18, 18, 18]), { error: 'room 0 cannot fit' });
});
test('WO-03 twelve rooms re-sized within a second', () => {
  if (!X.bimRectTopology) return assert.fail('needs WO-02');
  const R = []; for (let i = 0; i < 12; i++) R.push({ id: i, x: (i % 4) * 5, y: Math.floor(i / 4) * 4, w: 5, h: 4 });
  const topo = X.bimRectTopology(R), T = R.map(() => 18), t = Date.now(), r = fn('bimRedim')(R, topo, 19, 12, T);
  assert.ok(Date.now() - t < 1000); assert.ok(r.rects, r.error); holds(r.rects, topo, 19, 12, T, 1);
});
