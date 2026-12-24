/* V366's work-order tests (docs/work-orders/v366/SPEC.md): the pure functions of src/js/engine/analysis/design-bodies.js.
   Outside tests/unit/ while the work orders are open. Run them with:
     node --test docs/work-orders/v366/v366.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v366/v366.test.mjs
   A function not built yet fails its own cases and no others. Expected numbers are worked by hand, on the podium and tower
   of docs/research/experiments/v366-analyze-present/, not taken from an implementation. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const FILE = path.join(ROOT, 'src/js/engine/analysis/design-bodies.js');
const NAMES = ['bimDbSame', 'bimDbBodies', 'bimDbCut', 'bimDbOpen', 'bimDbRoofs', 'bimDbWindFit'];
function load() {
  let src = fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\n$/, '\n') : '';
  if (process.env.V366_REF) src += fs.readFileSync(process.env.V366_REF, 'utf8');
  return new Function(src + '\nreturn {' + NAMES.map((n) => n + ':typeof ' + n + "==='function'?" + n + ':undefined').join(',') + '};')();
}
const X = load();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet'); return X[n]; };

const box = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]], P = box(0, 0, 40, 30), T = box(5, 5, 20, 20);
const L9 = [{ elev: 0, h: 4.5, rings: [P] }, ...Array.from({ length: 8 }, (_, i) => ({ elev: 4.5 + 3.1 * i, h: 3.1, rings: [T] }))];
const near = (a, b, e) => assert.ok(Math.abs(a - b) <= (e || 1e-6), a + ' is not ' + b);
const prism = (r, y0, y1) => { const n = r.length; return { v: [...r.map((p) => [p[0], y0, p[1]]), ...r.map((p) => [p[0], y1, p[1]])], f: [r.map((_, i) => i), r.map((_, i) => 2 * n - 1 - i), ...r.map((_, i) => [i, n + i, n + (i + 1) % n, (i + 1) % n])] }; };
const triArea = (v, t) => { const [a, b, c] = t.map((i) => v[i]), u = [0, 1, 2].map((k) => b[k] - a[k]), w = [0, 1, 2].map((k) => c[k] - a[k]); return Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2; };

test('WO-01 bimDbSame: one outline from any first corner and either way round', () => {
  const f = fn('bimDbSame'), turned = [T[2], T[3], T[0], T[1]];
  assert.equal(f(T, turned, 0.005), true); assert.equal(f(T, turned.slice().reverse(), 0.005), true);
  assert.equal(f(T, T.map((p) => [p[0] + 0.004, p[1]]), 0.005), true); assert.equal(f(T, T.map((p) => [p[0] + 0.02, p[1]]), 0.005), false);
});
test('WO-01 bimDbSame: same corners in another order, other counts and bad input are not the same', () => {
  const f = fn('bimDbSame');
  assert.equal(f(T, [T[0], T[2], T[1], T[3]], 0.005), false, 'a bow tie has the same corners');
  assert.equal(f(T, T.slice(0, 3), 0.005), false); assert.equal(f(null, T, 0.005), false); assert.equal(f([], [], 0.005), false);
});
test('WO-02 bimDbBodies: the podium and tower are two bodies, not nine', () => {
  const B = fn('bimDbBodies')(L9);
  assert.equal(B.length, 2); assert.deepEqual(B[0].ring, P); assert.deepEqual(B[1].ring, T);
  near(B[0].y0, 0); near(B[0].y1, 4.5); near(B[1].y0, 4.5); near(B[1].y1, 29.3);
});
test('WO-02 bimDbBodies: two towers side by side; one stops lower; a level with no outline does not cut a body', () => {
  const f = fn('bimDbBodies'), U = box(30, 5, 8, 8);
  const B = f([{ elev: 6, h: 3, rings: [T] }, { elev: 0, h: 3, rings: [T, U] }, { elev: 3, h: 3, rings: [U, T] }]);
  assert.deepEqual(B.map((b) => [b.ring[0][0], b.y0, b.y1]), [[5, 0, 9], [30, 0, 6]]);
  assert.deepEqual(f([{ elev: 0, h: 1, rings: [T] }, { elev: 1, h: 2, rings: [] }, { elev: 3, h: 3, rings: [T] }]).map((b) => [b.y0, b.y1]), [[0, 6]]);
});
test('WO-02 bimDbBodies: an outline that goes and comes back is two bodies; nothing bad is a body; the levels are not changed', () => {
  const f = fn('bimDbBodies'), L = [{ elev: 0, h: 3, rings: [T] }, { elev: 3, h: 3, rings: [P] }, { elev: 6, h: 3, rings: [T] }], was = JSON.stringify(L);
  assert.deepEqual(f(L).map((b) => [b.ring.length, b.y0, b.y1]), [[4, 0, 3], [4, 3, 6], [4, 6, 9]]); assert.equal(JSON.stringify(L), was);
  assert.deepEqual(f(null), []); assert.deepEqual(f([{ elev: NaN, h: 3, rings: [T] }, { elev: 0, h: 0, rings: [T] }, { elev: 0, h: 3 }, null]), []);
});
test('WO-03 bimDbCut: the area is kept, no edge is over the size, and each cell knows its face', () => {
  const m = prism(P, 0, 4.5), was = JSON.stringify(m), r = fn('bimDbCut')(m, 3, 20000);
  near(r.f.reduce((s, t) => s + triArea(r.v, t), 0), 2 * 1200 + 140 * 4.5, 1e-6);
  for (const t of r.f) for (let k = 0; k < 3; k++) assert.ok(Math.hypot(...[0, 1, 2].map((i) => r.v[t[k]][i] - r.v[t[(k + 1) % 3]][i])) <= 3 + 1e-9);
  assert.equal(r.from.length, r.f.length); near(r.f.reduce((s, t, i) => s + (r.from[i] === 1 ? triArea(r.v, t) : 0), 0), 1200, 1e-6);
  assert.equal(r.size, 3); assert.equal(JSON.stringify(m), was, 'the mesh it was given is not changed');
});
test('WO-03 bimDbCut: a cell faces the way its face does; the size doubles until it fits; bad input is null', () => {
  const f = fn('bimDbCut'), r = f(prism(P, 0, 4.5), 3, 20000);
  const ny = (t) => { const [a, b, c] = t.map((i) => r.v[i]); return (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); };
  const top = r.f.filter((_, i) => r.from[i] === 1).map(ny), s = Math.sign(top[0]); assert.ok(s !== 0 && top.every((v) => Math.sign(v) === s));
  const q = f(prism(P, 0, 4.5), 1, 500); assert.ok(q.f.length <= 500); assert.ok([2, 4, 8, 16].includes(q.size), 'size ' + q.size);
  assert.equal(f(null, 3, 10), null); assert.equal(f(prism(P, 0, 1), 0, 10), null);
});
test('WO-04 bimDbOpen: the podium\'s roof under the tower is not open; the roof beside it, the walls and the top are', () => {
  const B = [{ ring: P, y0: 0, y1: 4.5 }, { ring: T, y0: 4.5, y1: 29.3 }], up = [0, 1, 0], f = fn('bimDbOpen');
  assert.deepEqual(f([{ c: [15, 4.5, 15], n: up }, { c: [35, 4.5, 15], n: up }, { c: [40, 2, 15], n: [1, 0, 0] }, { c: [20, 2, 30], n: [0, 0, 1] }], B, 0), [false, true, true, true]);
  assert.deepEqual(f([{ c: [15, 29.3, 15], n: up }, { c: [15, 4.5, 15], n: [0, -1, 0] }], B, 1), [true, false]);
});
test('WO-04 bimDbOpen: a wall against the neighbour is not open; a body does not hide itself', () => {
  const f = fn('bimDbOpen'), A = { ring: box(0, 0, 10, 10), y0: 0, y1: 9 }, N = { ring: box(10, 0, 10, 10), y0: 0, y1: 6 };
  assert.deepEqual(f([{ c: [10, 3, 5], n: [1, 0, 0] }, { c: [10, 8, 5], n: [1, 0, 0] }], [A, N], 0), [false, true]);
  assert.deepEqual(f([{ c: [5, 5, 5], n: [0, 1, 0] }], [A], 0), [true]); assert.deepEqual(f(null, [A], 0), []);
});
test('WO-05 bimDbRoofs: the podium and the tower\'s top floor get a roof, no floor between them does', () => {
  const f = fn('bimDbRoofs'), S = L9.map((l) => ({ y: l.elev, h: l.h, parts: l.rings.map((ring) => ({ id: 'm', ring, h: l.h })) }));
  assert.deepEqual(f(S), [{ level: 0, part: 0, h: 4.5 }, { level: 8, part: 0, h: 3.1 }]);
  const U = box(30, 5, 8, 8), two = [{ y: 0, h: 3, parts: [{ ring: T, h: 3 }, { ring: U, h: 2.8 }] }, { y: 3, h: 3, parts: [{ ring: T.slice().reverse(), h: 3 }] }];
  assert.deepEqual(f(two), [{ level: 0, part: 1, h: 2.8 }, { level: 1, part: 0, h: 3 }]); assert.deepEqual(f(null), []);
});
test('WO-06 bimDbWindFit: a 24 m tower on a 39.4 m grid is refused, not blown through', () => {
  const f = fn('bimDbWindFit'), a = f(39.4, 124, 24), b = f(9.3, 29.3, 30), c = f(5, 29.3, 30);
  assert.equal(a.ok, false); assert.equal(a.n, 0.6); assert.match(a.say, /0\.6 cells/); assert.match(a.say, /not run/);
  assert.equal(b.ok, true); assert.equal(b.n, 3.1); assert.match(b.say, /3\.1 cells/);
  assert.deepEqual(c, { ok: true, n: 5.8, say: '' }); assert.equal(f(0, 10, 10).ok, false); assert.equal(f(1, NaN, 10).ok, false);
});
