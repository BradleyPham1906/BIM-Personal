/* V371's work-order tests (docs/work-orders/v371/SPEC.md): the pure functions of src/js/engine/site-tools/mass-numbers.js.
   Outside tests/unit/ while the work orders are open. Run them with:
     node --test docs/work-orders/v371/v371.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v371/v371.test.mjs
   A function not built yet fails its own cases and no others. Expected values are worked by hand from the spec, on the 3000 m2 lot
   with FAR 3 and 25 m of docs/research/experiments/v370-site-mass/, not taken from an implementation. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const FILE = path.join(ROOT, 'src/js/engine/site-tools/mass-numbers.js');
const NAMES = ['bimMnStacks', 'bimMnStretch', 'bimMnRoom'];
function load() {
  let src = fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\n$/, '\n') : '';
  if (process.env.V371_REF) src += fs.readFileSync(process.env.V371_REF, 'utf8');
  return new Function(src + '\nreturn {' + NAMES.map((n) => n + ':typeof ' + n + "==='function'?" + n + ':undefined').join(',') + '};')();
}
const X = load();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet'); return X[n]; };
const same = (f, ...a) => { const b = JSON.stringify(a), r = f(...a); assert.equal(JSON.stringify(a), b, 'the input was changed'); return r; };

const R = [[0, 0], [60, 0], [60, 30], [0, 30]], S = [[5, 5], [55, 5], [55, 25], [5, 25]];
const st = (n, ring, y, h, area) => ({ n, ring, y, h, area });
const box = (w, d, y, h) => ({ v: [[0, y, 0], [w, y, 0], [w, y, d], [0, y, d], [0, y + h, 0], [w, y + h, 0], [w, y + h, d], [0, y + h, d]], f: [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]] });
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' is not ' + b);

test('WO-01 bimMnStacks: equal storeys are one mass', () => {
  const r = same(fn('bimMnStacks'), [0, 1, 2, 3, 4].map((i) => st(i + 1, R, i * 3.1, 3.1, 1800))); assert.equal(r.length, 1); assert.equal(r[0].n, 5); assert.equal(r[0].y, 0); near(r[0].h, 15.5); near(r[0].area, 9000); assert.deepEqual(r[0].ring, R);
});
test('WO-01 bimMnStacks: a set back or a last, smaller storey starts another', () => {
  const r = fn('bimMnStacks')([st(1, R, 0, 3.1, 1800), st(2, R, 3.1, 3.1, 1800), st(3, S, 6.2, 3.1, 1000), st(4, S, 9.3, 3.1, 1000)]); assert.deepEqual(r.map((s) => s.n), [2, 2]); near(r[1].y, 6.2); near(r[1].h, 6.2); near(r[1].area, 2000); assert.deepEqual(fn('bimMnStacks')([]), []);
});
test('WO-01 bimMnStacks: a millimetre is the same, a centimetre is not; nor is a taller storey', () => {
  const f = fn('bimMnStacks'), m = (e) => R.map((p) => [p[0] + e, p[1]]); assert.equal(f([st(1, R, 0, 3, 1), st(2, m(0.0009), 3, 3, 1)]).length, 1); assert.equal(f([st(1, R, 0, 3, 1), st(2, m(0.01), 3, 3, 1)]).length, 2);
  assert.equal(f([st(1, R, 0, 4.5, 1), st(2, R, 4.5, 3, 1)]).length, 2); assert.equal(f([st(1, R, 0, 3, 1), st(2, R.slice(0, 3), 3, 3, 1)]).length, 2);
});
test('WO-02 bimMnStretch: the top moves, the plan and the base stay', () => {
  const m = box(20, 30, 4.5, 12.4), r = same(fn('bimMnStretch'), m, 18.6); assert.deepEqual(r.v.slice(0, 4), m.v.slice(0, 4)); r.v.slice(4).forEach((p, i) => { near(p[1], 23.1); assert.equal(p[0], m.v[i + 4][0]); assert.equal(p[2], m.v[i + 4][2]); }); assert.deepEqual(r.f, m.f);
});
test('WO-02 bimMnStretch: a shape with anything between its base and its top is refused', () => {
  const f = fn('bimMnStretch'), m = box(10, 10, 0, 9); m.v.push([5, 4, 5]); assert.equal(f(m, 12), null); assert.equal(f(box(10, 10, 0, 9), 0), null); assert.equal(f(box(10, 10, 0, 9), NaN), null); assert.equal(f({ v: [], f: [] }, 3), null); assert.equal(f(box(10, 10, 0, 0), 3), null);
});
test('WO-03 bimMnRoom: the floor area ratio stops it at 5, the height at 8', () => {
  const f = fn('bimMnRoom'), o = { gfa: 1620, ftf: 3.1, base: 0, others: 0, gfaMax: 9000, heightMax: 25 }; assert.deepEqual(same(f, o), { n: 5, by: 'far' }); assert.deepEqual(f({ ...o, gfaMax: null }), { n: 8, by: 'height' }); assert.deepEqual(f({ ...o, gfaMax: 90000 }), { n: 8, by: 'height' });
});
test('WO-03 bimMnRoom: what else stands on the lot, and what it stands on, are taken off', () => {
  const f = fn('bimMnRoom'), o = { gfa: 360, ftf: 3.1, base: 4.5, others: 1140, gfaMax: 4020, heightMax: 40 }; assert.deepEqual(f(o), { n: 8, by: 'far' }); assert.deepEqual(f({ ...o, heightMax: 29.3 }), { n: 8, by: 'far' }); assert.deepEqual(f({ ...o, heightMax: 29.2 }), { n: 7, by: 'height' }); assert.deepEqual(f({ ...o, others: 5000 }), { n: 0, by: 'far' });
});
test('WO-03 bimMnRoom: no limit is no answer, not no storeys', () => {
  const f = fn('bimMnRoom'); assert.deepEqual(f({ gfa: 360, ftf: 3, base: 0, others: 0, gfaMax: null, heightMax: null }), { n: null, by: 'none' }); assert.deepEqual(f({ gfa: 0, ftf: 3, base: 0, others: 0, gfaMax: 900, heightMax: null }), { n: null, by: 'none' });
});
