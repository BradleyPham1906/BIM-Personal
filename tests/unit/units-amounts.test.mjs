// V410 (docs/work-orders/v410/SPEC.md): a project in feet writes its schedules, areas, densities and earth in feet, pounds and yards.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine(), plain = (x) => JSON.parse(JSON.stringify(x)), near = (a, b, e = 1e-4) => assert.ok(Math.abs(a - b) < e, a + ' is not ' + b);
const as = (key, f) => { const was = E.A3D_UNITS.key; E.A3D_UNITS.key = key; try { return f(); } finally { E.A3D_UNITS.key = was; } };

test('a label with a metric unit becomes one in feet, and says what its value is multiplied by', () => {
  const f = E.bimUnLabelled;
  assert.deepEqual(plain(f('Volume (m\u00b3)', false)), { label: 'Volume (m\u00b3)', k: 1 });
  assert.equal(f('Volume (m\u00b3)', true).label, 'Volume (ft\u00b3)'); near(f('Volume (m\u00b3)', true).k, 35.31467);
  assert.equal(f('Cut (m\u00b3)', true).label, 'Cut (yd\u00b3)'); near(f('Cut (m\u00b3)', true).k, 1.30795);
  assert.equal(f('Mass (kg)', true).label, 'Mass (lb)'); near(f('Mass (kg)', true).k, 2.20462);
  assert.equal(f('Density (kg/m\u00b3)', true).label, 'Density (lb/ft\u00b3)'); near(2400 * f('Density (kg/m\u00b3)', true).k, 149.8268, 1e-3);
  near(f('GBA (m\u00b2)', true).k, 10.76391); near(f('Radius (m)', true).k, 3.28084);
  for (const s of ['Efficiency (%)', 'Station', 'Poisson\u2019s Ratio', 'Grade in (%)']) assert.deepEqual(plain(f(s, true)), { label: s, k: 1 });
});
test('a row and a sentence: as before in metres, converted in feet, a missing value stays missing', () => {
  as('m', () => { assert.match(E.bimUnQtyRow('Volume (m\u00b3)', 12.5, 3), /Volume \(m\u00b3\).*12\.5</); assert.equal(E.bimUnQty(2, 'm\u00b3', 2), '2.00 m\u00b3'); });
  for (const k of ['ft', 'ft-in']) as(k, () => {
    assert.match(E.bimUnQtyRow('Volume (m\u00b3)', 1, 3), /Volume \(ft\u00b3\).*35\.315</); assert.match(E.bimUnQtyRow('Mass (kg)', null, 1), /Mass \(lb\).*\u2014/);
    assert.equal(E.bimUnQty(2, 'm\u00b3', 2), '2.62 yd\u00b3');
  });
});
test('a schedule: its numbers and its headings change together, words and stations do not, and the rows it was given stay', () => {
  const C = [{ key: 'pad', label: 'Pad' }, { key: 'area', label: 'Pad Area (m\u00b2)', fmt: 2 }, { key: 'eff', label: 'Efficiency (%)', fmt: 1 }], R = [{ pad: 'A', area: 100, eff: 80 }, { pad: 'B', area: null, eff: 70 }];
  as('mm', () => { const s = E.bimUnSched(C, R); assert.equal(s.cols, C); assert.equal(s.rows, R); });
  as('ft', () => { const s = E.bimUnSched(C, R); assert.equal(s.cols[1].label, 'Pad Area (ft\u00b2)'); near(s.rows[0].area, 1076.391, 1e-2); assert.equal(s.rows[1].area, null); assert.equal(s.rows[0].pad, 'A'); assert.equal(s.rows[0].eff, 80); });
  assert.equal(R[0].area, 100);
});
test('an area kept in square metres, as it is shown', () => {
  as('m', () => { assert.equal(E.bimUnShow(12, 'm\u00b2'), 12); assert.equal(E.bimUnWord('m\u00b2'), 'm\u00b2'); });
  as('ft-in', () => { assert.equal(E.bimUnShow(13.93546, 'm\u00b2'), 150); assert.equal(E.bimUnShow(null, 'm\u00b2'), null); assert.equal(E.bimUnWord('m\u00b2'), 'ft\u00b2'); });
});
