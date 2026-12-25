/* deal.test.mjs -- V375 part C (docs/work-orders/v375/SPEC.md): what a design costs, earns and yields, worked by hand. Written by Claude
   before the code; do not change it to make it pass. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();
/* the names these tests need, for the unit tests' list of them (npm run modules) */
void [X.bimDlCosts, X.bimDlDeal, X.bimDlRate, X.bimDlRead, X.bimDlWrite, X.bimPfmClean, X.bimPfmWork, X.bimPfmData, X.bimPfmSet, X.bimPfmAdd, X.bimPfmRateIn, X.bimPfmRateOut, X.bimDcSet, X.bimDcUseLast, X.bimDcHtml, X.bimDcLast, X.bimDcChip, X.bimDcResults, X.bimOpRows, X.bimOcFacts, X.bimOcVal, X.bimPbFacts, X.bimPbHtml, X.bimPaChips, X.A3D, X.UNDO_STACK, X.A3D_UNITS, X.bimNewProperty, X.bimLegsFromRing, X.padMesh, X.setA3D_REV];
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not there yet'); return X[n]; };
const plain = (v) => JSON.parse(JSON.stringify(v));
const same = (f, ...a) => { const b = JSON.stringify(a), r = f(...a); assert.equal(JSON.stringify(a), b, 'the input was changed'); return plain(r); };
const near = (a, b, t) => assert.ok(typeof a === 'number' && Math.abs(a - b) <= (t || 1e-6), a + ' is not ' + b);
const SF = 0.09290304;

/* ---- WO-09 ---- */
const D = { lot: 2000, gba: 8000, gfa: 7200, nsa: 5760, homes: 60, bays: 0 };
test('WO-09 bimDlCosts: each by its own measure, and a share of the building work', () => {
  const r = same(fn('bimDlCosts'), [{ name: 'Land', kind: 'land', basis: 'sum', rate: 3e6 }, { name: 'Building', kind: 'hard', basis: 'gba', rate: 2500 }, { name: 'Soft', kind: 'soft', basis: 'pct', rate: 20 }], D);
  assert.deepEqual(r, { rows: [{ name: 'Land', amount: 3e6 }, { name: 'Building', amount: 2e7 }, { name: 'Soft', amount: 4e6 }], total: 2.7e7, missing: [] });
});
test('WO-09 bimDlCosts: the share does not depend on the order, nor count itself', () => {
  const f = fn('bimDlCosts'), r = f([{ name: 'Fee', kind: 'hard', basis: 'pct', rate: 10 }, { name: 'B', kind: 'hard', basis: 'home', rate: 1e5 }, { name: 'L', kind: 'land', basis: 'lot', rate: 500 }], D); near(r.rows[0].amount, 6e5); near(r.total, 6e5 + 6e6 + 1e6);
});
test('WO-09 bimDlCosts: a line of an older project is the sum it was', () => { const r = fn('bimDlCosts')([{ name: 'Construction', amount: 3e6 }, { name: '', amount: null }], D); near(r.total, 3e6); assert.equal(r.rows[1].amount, null); assert.deepEqual(plain(r.missing), ['']); });
test('WO-09 bimDlCosts: no rate, or nothing measured, is missing and never nothing; 0 is a price', () => {
  const f = fn('bimDlCosts'), r = f([{ name: 'B', kind: 'hard', basis: 'gba', rate: null }, { name: 'S', kind: 'soft', basis: 'pct', rate: 20 }, { name: 'L', kind: 'land', basis: 'sum', rate: 0 }], D);
  assert.deepEqual(plain(r.missing), ['B', 'S']); assert.equal(r.rows[2].amount, 0); assert.equal(r.rows[1].amount, null);
  assert.deepEqual(plain(f([{ name: 'H', kind: 'hard', basis: 'home', rate: 5 }], { homes: null }).missing), ['H']);
});

/* ---- WO-10 ---- */
test('WO-10 bimDlDeal: worked by hand', () => {
  const r = same(fn('bimDlDeal'), { income: 1504800, opex: 0, opexPct: 35, cost: 2.7e7, cap: 0.055, missing: [] });
  near(r.noi, 978120, 1e-3); near(r.yield, 978120 / 2.7e7, 1e-12); near(r.value, 978120 / 0.055, 1e-3); near(r.profit, 978120 / 0.055 - 2.7e7, 1e-3); near(r.margin, (978120 / 0.055 - 2.7e7) / 2.7e7, 1e-12); assert.deepEqual(r.needs, []);
});
test('WO-10 bimDlDeal: the running costs as a sum, a share, or both', () => { const f = fn('bimDlDeal'); near(f({ income: 1000, opex: 100, opexPct: null, cost: 1, cap: null, missing: [] }).noi, 900); near(f({ income: 1000, opex: 100, opexPct: 10, cost: 1, cap: null, missing: [] }).noi, 800); });
test('WO-10 bimDlDeal: what is missing is named, and no result is made without it', () => {
  const f = fn('bimDlDeal'), a = f({ income: null, opex: 0, opexPct: 35, cost: 2.7e7, cap: 0.05, missing: [] }); assert.deepEqual(plain(a), { noi: null, yield: null, value: null, profit: null, margin: null, needs: ['rent'] });
  const b = f({ income: 1000, opex: 0, opexPct: 0, cost: 500, cap: null, missing: ['Building'] }); assert.equal(b.yield, null); assert.equal(b.noi, 1000); assert.deepEqual(plain(b.needs), ['cost', 'cap']);
  const c = f({ income: 1000, opex: 0, opexPct: 0, cost: 0, cap: 0.05, missing: [] }); assert.equal(c.yield, null); near(c.value, 20000); assert.equal(c.profit, null); assert.deepEqual(plain(c.needs), ['cost']);
});

/* ---- WO-11 ---- */
test('WO-11 bimDlRate: a price a square metre and a square foot, there and back; other prices stay', () => {
  const f = fn('bimDlRate'); near(f(2500, 'gba', 'm2', 'ft2'), 232.2576, 1e-9); near(f(232.2576, 'gba', 'ft2', 'm2'), 2500, 1e-9); near(f(25, 'nsa', 'm2', 'm2'), 25); near(f(f(3.1, 'lot', 'ft2', 'm2'), 'lot', 'm2', 'ft2'), 3.1, 1e-12);
  ['sum', 'home', 'bay', 'pct'].forEach((b) => assert.equal(f(77, b, 'm2', 'ft2'), 77)); assert.equal(f(null, 'gba', 'm2', 'ft2'), null);
});

/* ---- WO-12 ---- */
const E0 = { use: '', by: 'area', rent: null, vacancy: null, opex: null, land: null, build: null, soft: null, cap: null };
test('WO-12 bimDlRead: the entries of the card from the Pro forma; its own lines are left alone', () => {
  const f = fn('bimDlRead'); assert.deepEqual(same(f, { lines: [], costs: [], opex: null, cap: null }), E0);
  assert.deepEqual(same(f, { lines: [{ name: 'Parking', usage: '', rate: 9 }, { id: 'rent', name: 'Rent', usage: 'use-res', basis: 'HOME', rate: 1500, periods: 12, vacancy: 0.07 }], costs: [{ name: 'Fee', amount: 5 }, { id: 'land', kind: 'land', basis: 'sum', rate: 3e6 }, { id: 'soft', kind: 'soft', basis: 'pct', rate: 20 }], opex: 100, opexPct: 35, cap: 0.055 }),
    { use: 'use-res', by: 'home', rent: 1500, vacancy: 7, opex: 35, land: 3e6, build: null, soft: 20, cap: 5.5 });
  assert.equal(f({ lines: [], costs: [{ id: 'toString', rate: 1 }], cap: null }).toString, Object.prototype.toString, 'no other line gets in');
});

/* ---- WO-13 ---- */
test('WO-13 bimDlWrite: one entry at a time into a copy, as an ordinary line; reading gives it back', () => {
  const w = fn('bimDlWrite'), r = fn('bimDlRead'); let P = { lines: [{ name: 'Parking', usage: '', basis: 'NSA', qty: 5, rate: 9, periods: 12, vacancy: 0 }], costs: [{ name: 'Fee', amount: 5 }], opex: 100, cap: null };
  const put = (k, v) => { P = same(w, P, k, v, 'use-res'); };
  put('rent', 25); put('vacancy', 7); put('opex', 35); put('land', 3e6); put('build', 2500); put('soft', 20); put('cap', 5.5);
  assert.deepEqual(plain(r(P)), { use: 'use-res', by: 'area', rent: 25, vacancy: 7, opex: 35, land: 3e6, build: 2500, soft: 20, cap: 5.5 });
  assert.equal(P.lines.length, 2); assert.equal(P.costs.length, 4); assert.equal(P.opex, 100); assert.equal(P.lines.find((l) => l.name === 'Parking').rate, 9);
  assert.deepEqual(P.lines.find((l) => l.id === 'rent'), { id: 'rent', name: 'Rent', usage: 'use-res', basis: 'NSA', qty: null, rate: 25, periods: 12, vacancy: 0.07 });
  assert.deepEqual(P.costs.find((c) => c.id === 'build'), { id: 'build', name: 'Building', kind: 'hard', basis: 'gba', rate: 2500 });
  put('rent', null); assert.equal(r(P).rent, null); assert.equal(P.lines.length, 2); put('by', 'home'); assert.equal(r(P).by, 'home'); put('use', 'use-off'); assert.equal(r(P).use, 'use-off'); const b = JSON.stringify(P); put('nonsense', 1); assert.equal(JSON.stringify(P), b);
});

/* ---- in the app ---- */
document.getElementById = () => null; document.querySelector = () => null; document.querySelectorAll = () => [];   /* an empty page */
let rev = 1000;
const fresh = () => X.setA3D_REV(rev += 1);   /* the project has changed */
const start = (n = 10, unit = 'm') => {
  localStorage.clear(); X.A3D.bimModel = null; X.A3D_UNITS.key = unit; X.A3D.site = { zoning: {} }; X.A3D.proforma = null; const R = [[0, 0], [50, 0], [50, 40], [0, 40]];
  X.A3D.objs = [X.bimNewProperty(R[0], X.bimLegsFromRing(R)), { id: 'm1', t: 'solid', name: 'Mass 1', pos: [0, 0, 0], usage: 'use-res', layer: X.A3D.activeLayer, mesh: X.padMesh([[0, 0], [40, 0], [40, 20], [0, 20]], 0, n * 3.1) }]; fresh();
};
const PRICES = { rent: '25', vacancy: '5', opex: '35', land: '3,000,000', build: '$2,500', soft: '20 %', cap: '5.5' };
test('T-12 an older project\'s pro forma is what it was, to the cent, and saves as it did', () => {
  start(); const old = { lines: [{ name: 'Rent', usage: 'use-res', basis: 'NSA', qty: null, rate: 25, periods: 12, vacancy: 0.05 }, { name: 'Parking', usage: '', basis: 'NSA', qty: 10, rate: 100, periods: 12, vacancy: null }], opex: 50000, cap: 0.06, costs: [{ name: 'Construction', amount: 2e7 }, { name: '', amount: null }] };
  assert.deepEqual(plain(fn('bimPfmClean')(old)), old); X.A3D.proforma = X.bimPfmClean(old); const W = X.bimPfmWork();
  const inc = 8000 * 0.9 * 0.8 * 25 * 12 * 0.95 + 12000; near(W.totals.effective, inc, 1e-3); near(W.totals.noi, inc - 50000, 1e-3); assert.equal(W.cost, 2e7); near(W.metrics.yieldOnCost, (inc - 50000) / 2e7, 1e-9); near(W.metrics.value, (inc - 50000) / 0.06, 1e-2); near(W.metrics.profit, (inc - 50000) / 0.06 - 2e7, 1e-2); near(W.deal.yield, W.metrics.yieldOnCost, 1e-12);
});
test('T-12 a cost line\'s measure and kind are kept, and nothing that is not one', () => {
  const c = plain(fn('bimPfmClean')({ lines: [{ id: 'rent', usage: 'use-res', basis: 'HOME', rate: 1500 }, { id: 'x', basis: 'odd' }], costs: [{ id: 'build', name: 'B', kind: 'hard', basis: 'gba', rate: '2500' }, { name: 'Q', kind: 'odd', basis: 'pct', rate: 10 }, { name: 'R', basis: 'toString', amount: 7 }], opexPct: 35 }));
  assert.equal(c.lines[0].id, 'rent'); assert.equal(c.lines[0].basis, 'HOME'); assert.equal(c.lines[1].id, undefined); assert.equal(c.lines[1].basis, 'NSA'); assert.deepEqual(c.costs, [{ name: 'B', kind: 'hard', basis: 'gba', rate: 2500, id: 'build' }, { name: 'Q', kind: 'hard', basis: 'pct', rate: 10 }, { name: 'R', amount: 7 }].map((q) => c.costs.find((x) => x.name === q.name) && q)); assert.equal(c.opexPct, 35);
  assert.equal('opexPct' in X.bimPfmClean({ lines: [] }), false, 'an older project does not get the new field');
});
test('T-12 the costs follow the design, and a price that is missing leaves no yield', () => {
  start(); X.bimPfmAdd('cost'); X.bimPfmSet('costs.0.name', 'Building'); X.bimPfmSet('costs.0.basis', 'gba'); let W = X.bimPfmWork(); assert.deepEqual(plain(W.missing), ['Building']); assert.equal(W.metrics.yieldOnCost, null); assert.equal(W.deal.yield, null);
  X.bimPfmSet('costs.0.rate', 2500); W = X.bimPfmWork(); near(W.cost, 2e7, 1e-3); assert.equal(X.bimPfmSet('opexPct', 35), true); assert.equal(X.bimPfmData().opexPct, 35);
  X.bimPfmAdd('cost'); X.bimPfmSet('costs.1.amount', 1500000); assert.equal(X.bimPfmData().costs[1].amount, 1500000); near(X.bimPfmWork().cost, 2.15e7, 1e-3);   /* an amount set on a new line, as before */
});
test('T-13 a price by area is typed and shown by the project\'s unit, and kept a square metre', () => {
  start(10, 'ft-in'); X.bimPfmAdd('cost'); X.bimPfmSet('costs.0.basis', 'gba'); near(fn('bimPfmRateIn')('costs.0.rate', 250), 250 / SF, 1e-9); assert.equal(X.bimPfmRateOut(250 / SF, 'gba'), 250); X.bimPfmSet('costs.0.basis', 'sum'); assert.equal(X.bimPfmRateIn('costs.0.rate', 250), 250); assert.equal(X.bimPfmRateIn('cap', 0.05), 0.05);
  X.A3D_UNITS.key = 'm'; assert.equal(X.bimPfmRateOut(2500, 'gba'), 2500);
});
test('T-14 the card: eight entries give a yield, worked by hand, one undo step each', () => {
  start(); const n = X.UNDO_STACK.length; for (const k in PRICES) assert.equal(fn('bimDcSet')(k, PRICES[k]), true, k); assert.equal(X.UNDO_STACK.length, n + 7);
  const inc = 5760 * 25 * 12 * 0.95, cost = 3e6 + 2e7 * 1.2, W = X.bimPfmWork(); near(W.deal.noi, inc * 0.65, 1e-2); near(W.cost, cost, 1e-3); near(W.deal.yield, inc * 0.65 / cost, 1e-9); assert.equal(X.bimDcChip(W.deal), 'Yield ' + (100 * inc * 0.65 / cost).toFixed(2) + ' %');
  assert.match(X.bimDcResults(), /Yield on cost/); assert.match(X.bimDcResults(), /\$27,000,000/); assert.match(X.bimDcHtml(), /not a valuation/); assert.ok(!/still needed/i.test(X.bimDcResults()));
});
test('T-14 four storeys more change the income and the cost both; a price per home counts homes', () => {
  start(); for (const k in PRICES) X.bimDcSet(k, PRICES[k]); const a = X.bimPfmWork(), prices = X.A3D.proforma; start(14); X.A3D.proforma = prices; const b = X.bimPfmWork(); near(b.totals.gross / a.totals.gross, 1.4, 1e-9); near(b.cost - a.cost, 0.4 * 2.4e7, 1e-3);
  X.bimDcSet('by', 'home'); assert.equal(X.bimPfmWork().deal.yield, null, 'a rent by area is not one by home'); X.bimDcSet('rent', '1500'); near(X.bimPfmWork().totals.gross, Math.floor(8000 * 1.4 * 0.72 / 75) * 1500 * 12, 1e-6);
});
test('T-14 in feet the same deal gives the same yield', () => {
  start(); for (const k in PRICES) X.bimDcSet(k, PRICES[k]); const a = X.bimPfmWork().deal.yield; start(10, 'ft-in'); for (const k in PRICES) X.bimDcSet(k, k === 'build' ? String(2500 * SF) : k === 'rent' ? String(25 * SF) : PRICES[k]); near(X.bimPfmWork().deal.yield, a, 1e-12); assert.match(X.bimDcHtml(), /ft\u00b2/);
});
test('T-14 what is not a price is refused, and what is missing is named', () => {
  start(); const n = X.UNDO_STACK.length; for (const [k, v] of [['rent', 'abc'], ['rent', '-5'], ['vacancy', '120'], ['cap', '0'], ['cap', '80']]) assert.equal(fn('bimDcSet')(k, v), false, k + ' ' + v); assert.equal(X.UNDO_STACK.length, n);
  assert.match(X.bimDcResults(), /Still needed: the rent; the costs/); X.bimDcSet('soft', '20'); assert.match(X.bimDcResults(), /the price of Building/); assert.match(X.bimDcResults(), /Land is not counted yet/); X.bimDcSet('soft', ''); assert.equal(X.bimPfmData().costs[0].rate, null);
});
test('T-15 the last prices, offered in the next project with their day, filled in one undo step; none comes with the app', () => {
  start(); assert.equal(fn('bimDcLast')(), null); assert.ok(!/Use my prices/.test(X.bimDcHtml())); for (const k in PRICES) X.bimDcSet(k, PRICES[k]); const y = X.bimPfmWork().deal.yield, kept = localStorage.getItem('a3d-deal-v1');
  start(); localStorage.setItem('a3d-deal-v1', kept); assert.match(X.bimDcHtml(), /Use my prices of \d{4}-\d\d-\d\d/); const n = X.UNDO_STACK.length; assert.equal(X.bimDcUseLast(), true); assert.equal(X.UNDO_STACK.length, n + 1); near(X.bimPfmWork().deal.yield, y, 1e-12); assert.ok(!/Use my prices/.test(X.bimDcHtml()));
  localStorage.setItem('a3d-deal-v1', '{broken'); assert.equal(X.bimDcLast(), null); assert.ok(!/usage|use-res/.test(kept), 'a project\'s usage is not kept');
});
test('T-16 the path: the yield is worked out with the other numbers, and nothing without a mass', () => {
  start(); X.bimDcSet('rent', '25'); fresh(); assert.equal(X.bimPbFacts().deal.yield, null); for (const k in PRICES) X.bimDcSet(k, PRICES[k]); fresh(); assert.ok(X.bimPbFacts().deal.yield > 0.03); X.A3D.objs = X.A3D.objs.slice(0, 1); fresh(); assert.equal(X.bimPbFacts().deal, null);
});
test('T-17 the options side by side: total cost, income and yield; a loss is shown; no row when nobody has prices', () => {
  const a = { gfa: 1, cost: 2.7e7, noi: 1e6, yield: 3.95 }, b = { gfa: 1, cost: 3e7, noi: -5, yield: -0.1 }, R = X.bimOpRows([{ f: a }, { f: b }]), by = Object.fromEntries(R.map((r) => [r.k, r]));
  assert.deepEqual([by.cost.label, by.noi.label, by.yield.label], ['Total cost', 'Income after running costs', 'Yield on cost']); assert.equal(by.noi.vals[1].v, -5); assert.equal(by.yield.differ, true); assert.deepEqual(plain(X.bimOpRows([{ f: { gfa: 1 } }]).map((r) => r.k)), ['gfa']); assert.equal(X.bimOcVal('yield', 3.954), '3.95');
  start(); for (const k in PRICES) X.bimDcSet(k, PRICES[k]); const f = X.bimOcFacts().f; near(f.cost, 2.7e7, 1e-3); assert.ok(f.yield > 3 && f.yield < 10);
});
test('T-12 land alone is not a design: no yield until the building has a price', () => { start(); X.bimDcSet('rent', '25'); X.bimDcSet('land', '3000000'); const W = X.bimPfmWork(); assert.deepEqual(plain(W.missing), ['Building']); assert.equal(W.deal.yield, null); });
