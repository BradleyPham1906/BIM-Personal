// V402 (docs/work-orders/v402/SPEC.md): a project in feet writes its volumes, masses and schedules in feet and pounds, and starts with storeys that are round in feet.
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
test('a number typed in a table comes back as it was typed', () => {
  as('m', () => { assert.equal(E.bimUnShow(12, 'm\u00b2'), 12); assert.equal(E.bimUnMean(12, 'm\u00b2'), 12); assert.equal(E.bimUnWord('m'), 'm'); });
  as('ft-in', () => { near(E.bimUnMean(150, 'm\u00b2'), 13.93546); assert.equal(E.bimUnShow(E.bimUnMean(150, 'm\u00b2'), 'm\u00b2'), 150); assert.equal(E.bimUnShow(null, 'm\u00b2'), null); assert.equal(E.bimUnWord('m\u00b2'), 'ft\u00b2'); });
});
test('storeys that are round in feet', () => {
  const D = E.BIM_USAGE_DEFAULTS, U = E.bimUnUses(D, true);
  assert.deepEqual(plain(U.map((u) => Math.round(u.ftf / 0.3048 * 1000) / 1000)), [10, 12, 15, 10.5, 10]);
  assert.deepEqual(plain(E.bimUnUses(D, false)), plain(D)); assert.equal(D[0].ftf, 3.1, 'the app\'s own are not touched');
  near(E.bimUnStd(9), 9.144); assert.equal(E.bimUnStd(E.bimUnStd(3.1)), E.bimUnStd(3.1));
  as('ft-in', () => { assert.equal(E.bimUnStorey(), 3.048); assert.equal(E.bimFmtLen(E.bimUnStd(3.1)), "10'-0\""); }); as('m', () => assert.equal(E.bimUnStorey(), 3));
});
test('choosing the unit of an empty project changes its first storey and uses; not one a person changed, and nothing once something is drawn', () => {
  const A = E.A3D, keep = [A.objs, A.levels, A.types]; try {
    A.objs = []; A.levels = [{ id: 'l', height: 3, elev: 0 }]; A.types = { usage: plain(E.BIM_USAGE_DEFAULTS) }; A.types.usage[1].ftf = 4;
    as('ft-in', E.bimUnStart); assert.equal(A.levels[0].height, 3.048); assert.equal(A.types.usage[0].ftf, 3.048); assert.equal(A.types.usage[1].ftf, 4);
    as('m', E.bimUnStart); assert.equal(A.levels[0].height, 3); assert.equal(A.types.usage[0].ftf, 3.1);
    A.objs = [{ id: 'x', t: 'line' }]; as('ft', E.bimUnStart); assert.equal(A.levels[0].height, 3); assert.equal(A.types.usage[0].ftf, 3.1);
  } finally { [A.objs, A.levels, A.types] = keep; }
});
