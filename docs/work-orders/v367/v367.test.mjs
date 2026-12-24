/* V367's work-order tests (docs/work-orders/v367/SPEC.md): the pure functions of src/js/engine/sheets/design-figures.js.
   Outside tests/unit/ while the work orders are open. Run them with:
     node --test docs/work-orders/v367/v367.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v367/v367.test.mjs
   A function not built yet fails its own cases and no others. Expected numbers are worked by hand, on the podium and tower
   of docs/research/experiments/v366-analyze-present/, not taken from an implementation. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const FILE = path.join(ROOT, 'src/js/engine/sheets/design-figures.js');
const NAMES = ['bimDfKpis', 'bimDfRows', 'bimDfStack', 'bimDfViews', 'bimDfNeeds'];
function load() {
  let src = fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8').replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\n$/, '\n') : '';
  if (process.env.V367_REF) src += fs.readFileSync(process.env.V367_REF, 'utf8');
  return new Function(src + '\nreturn {' + NAMES.map((n) => n + ':typeof ' + n + "==='function'?" + n + ':undefined').join(',') + '};')();
}
const X = load();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet'); return X[n]; };

const near = (a, b, e) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) <= (e || 0.005), JSON.stringify(a) + ' is not ' + JSON.stringify(b)));

test('WO-01 bimDfKpis: the podium and tower on 3000 m2: FAR 1.34, coverage 40 %', () => {
  const r = fn('bimDfKpis')({ gfa: 4020, units: 30, storeys: 9, height: 29.3, site: 3000, cover: 1200, farMax: 4, coverMax: 70, heightMax: 25 });
  assert.deepEqual(r.map((x) => [x.k, x.v]), [['gfa', 4020], ['units', 30], ['storeys', 9], ['height', 29.3], ['far', 1.34], ['cover', 40]]);
  assert.deepEqual(r.map((x) => x.over), [false, false, false, true, false, false]); assert.equal(r[4].max, 4); assert.equal(r[1].max, null);
  assert.deepEqual(r.map((x) => x.label), ['Gross floor area', 'Homes', 'Storeys', 'Height', 'Floor area ratio', 'Site coverage']);
});
test('WO-01 bimDfKpis: what is not known is null, never 0', () => {
  const r = fn('bimDfKpis')({ gfa: 4020, cover: 1200, site: 0, units: NaN, farMax: 4 });
  assert.deepEqual(r.map((x) => x.v), [4020, null, null, null, null, null]); assert.ok(r.every((x) => x.over === false)); assert.equal(fn('bimDfKpis')(null).length, 6);
});
test('WO-02 bimDfRows: the shares are whole and add up to 100; the total sums', () => {
  const f = fn('bimDfRows'), a = f([{ name: 'Residential', col: '#e8a33d', GBA: 3200, GFA: 2880, NSA: 2400, units: 30 }, { name: 'Retail', col: '#d6584e', GBA: 1200, GFA: 1140, NSA: 1000 }]);
  assert.deepEqual(a.rows.map((r) => [r.name, r.share, r.units]), [['Residential', 73, 30], ['Retail', 27, null]]);
  assert.deepEqual(a.total, { GBA: 4400, GFA: 4020, NSA: 3400, units: 30 });
  assert.deepEqual(f([1, 1, 1].map((GBA, i) => ({ name: 'u' + i, GBA }))).rows.map((r) => r.share), [34, 33, 33]);
  assert.deepEqual(Object.keys(a.rows[0]).sort(), ['GBA', 'GFA', 'NSA', 'col', 'name', 'share', 'units']);
});
test('WO-02 bimDfRows: a usage with no area is left out; no homes at all is null', () => {
  const a = fn('bimDfRows')([{ name: 'x', GBA: 0 }, { name: 'Office', GBA: 500, GFA: 450, NSA: 400 }, null]);
  assert.deepEqual(a.rows.map((r) => [r.name, r.share]), [['Office', 100]]); assert.equal(a.total.units, null); assert.deepEqual(fn('bimDfRows')(null).rows, []);
});
test('WO-03 bimDfStack: the podium as wide as the drawing, the tower a third of it, both to one height scale', () => {
  const L = [{ name: 'Level 2', elev: 4.5, h: 24.8, gross: 400, col: '#aaa' }, { name: 'Level 1', elev: 0, h: 4.5, gross: 1200, col: '#bbb' }], was = JSON.stringify(L);
  assert.deepEqual(fn('bimDfStack')(L, 300, 293), [{ name: 'Level 1', col: '#bbb', gross: 1200, x: 0, y: 248, w: 300, h: 45 }, { name: 'Level 2', col: '#aaa', gross: 400, x: 100, y: 0, w: 100, h: 248 }]);
  assert.equal(JSON.stringify(L), was);
});
test('WO-03 bimDfStack: a basement is under the ground floor; levels with no area are left out', () => {
  const r = fn('bimDfStack')([{ name: 'B1', elev: -3, h: 3, gross: 100 }, { name: 'G', elev: 0, h: 3, gross: 100 }, { name: 'none', elev: 3, h: 3, gross: 0 }], 10, 60);
  assert.deepEqual(r.map((b) => [b.name, b.y, b.h, b.col]), [['B1', 30, 30, ''], ['G', 0, 30, '']]); assert.deepEqual(fn('bimDfStack')([], 10, 10), []);
});
test('WO-04 bimDfViews: an axonometric from the south-east at 35 degrees, and two views from the street at eye height', () => {
  const r = fn('bimDfViews')({ x0: 0, x1: 40, y0: 0, y1: 29.3, z0: 0, z1: 30 }), [a, e, w] = r;
  assert.deepEqual(r.map((v) => [v.k, v.flat]), [['axo', true], ['street-se', false], ['street-sw', false]]);
  near(a.at, [20, 14.65, 15]); const d = a.eye.map((v, i) => v - a.at[i]); near([Math.atan2(d[1], Math.hypot(d[0], d[2])) * 180 / Math.PI], [35]); assert.ok(d[0] > 0); near([d[0]], [d[2]]);
  near([Math.hypot(...d)], [3 * Math.hypot(25, 14.65)]);
  near(e.eye, [62.54, 1.6, 57.54]); near(w.eye, [-22.54, 1.6, 57.54]); near(e.at, [20, 11.72, 15]);
});
test('WO-04 bimDfViews: a low building is still seen from 10 m off its corner; nothing to see gives no view', () => {
  const f = fn('bimDfViews'), e = f({ x0: 0, x1: 6, y0: 2, y1: 5, z0: 0, z1: 8 })[1];
  near(e.eye, [3 + 15 * Math.SQRT1_2, 3.6, 4 + 15 * Math.SQRT1_2]); assert.deepEqual(f(null), []); assert.deepEqual(f({ x0: 0, x1: 0, y0: 0, y1: 1, z0: 0, z1: 1 }), []);
});
test('WO-05 bimDfNeeds: each missing thing once, with the sheets that wait for it', () => {
  const f = fn('bimDfNeeds');
  assert.deepEqual(f([{ id: 'DA-01', figs: [{ ok: false, say: 'Get climate' }, { ok: false, say: 'Get climate' }] }, { id: 'DA-02', figs: [{ ok: true, say: 'Enter zoning' }] }, { id: 'DA-03', figs: [{ ok: false, say: 'Set the place' }, { ok: false, say: 'Get climate' }, { ok: false }] }]),
    [{ say: 'Get climate', sheets: ['DA-01', 'DA-03'] }, { say: 'Set the place', sheets: ['DA-03'] }]);
  assert.deepEqual(f([{ id: 'x' }]), []); assert.deepEqual(f(null), []); assert.deepEqual(f([{ id: 'a', figs: [{ ok: false, say: 'constructor' }] }]), [{ say: 'constructor', sheets: ['a'] }]);
});
