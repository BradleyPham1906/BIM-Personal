/* v375.test.mjs -- V375: from the lot to the money. SPEC.md part 4 (map/zoning-districts.js, site-tools/first-mass.js, bim/deal.js),
   worked by hand. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../../../tests/unit/helpers/engine.mjs';

const X = loadEngine();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not there yet'); return X[n]; };
const plain = (v) => JSON.parse(JSON.stringify(v));
const same = (f, ...a) => { const b = JSON.stringify(a), r = f(...a); assert.equal(JSON.stringify(a), b, 'the input was changed'); return plain(r); };
const near = (a, b, t) => assert.ok(typeof a === 'number' && Math.abs(a - b) <= (t || 1e-6), a + ' is not ' + b);
const SF = 0.09290304;

/* ---- WO-01 ---- */
const T = { A: { h: 38, occ: [75, 80], rear: 9, shallow: { upto: 45 }, say: ['front'] }, 'M-1': { h: 38, occ: [75, 80], rear: 9, shallow: { under: 45, rear: 7 } }, 'C-2.5': { h: 55, occ: [75, 80], rear: 9, rearPct: 10 },
  F: { far: 5, occ: [100] }, 'R-2': { h: 35, st: 3, occ: [50], front: 8, side: 8, rear: 15 }, N: { say: ['adjacent'] } };
test('WO-01 bimZdLimits: feet become metres, what the table does not say is null, and its remarks come along', () => {
  const r = same(fn('bimZdLimits'), T, 'A', { depth: 30, corner: false });
  assert.deepEqual(r, { district: 'A', far: null, maxH: 11.5824, maxStoreys: null, cover: 75, front: null, side: null, rear: 2.7432, say: ['front'] });
  assert.deepEqual(same(fn('bimZdLimits'), T, 'R-2', {}), { district: 'R-2', far: null, maxH: 10.668, maxStoreys: 3, cover: 50, front: 2.4384, side: 2.4384, rear: 4.572, say: [] });
});
test('WO-01 bimZdLimits: a corner lot has its own coverage, where the table gives one', () => {
  const f = fn('bimZdLimits'); assert.equal(f(T, 'A', { depth: 30, corner: true }).cover, 80); assert.equal(f(T, 'F', { corner: true }).cover, 100); assert.equal(f(T, 'F', null).far, 5);
});
test('WO-01 bimZdLimits: a shallow lot: up to 45 ft in one district, under 45 ft in another', () => {
  const f = fn('bimZdLimits'), at = 45 * 0.3048, less = at - 0.01;
  assert.equal(f(T, 'A', { depth: at }).cover, null); near(f(T, 'A', { depth: at }).rear, 2.7432); assert.equal(f(T, 'A', { depth: at + 0.01 }).cover, 75);
  assert.equal(f(T, 'M-1', { depth: at }).cover, 75); assert.equal(f(T, 'M-1', { depth: less }).cover, null); near(f(T, 'M-1', { depth: less }).rear, 2.1336);
  assert.equal(f(T, 'A', { depth: null }).cover, 75, 'a depth that is not known is not shallow');
});
test('WO-01 bimZdLimits: a rear yard that grows with the lot', () => { const f = fn('bimZdLimits'); near(f(T, 'C-2.5', { depth: 20 }).rear, 2.7432); near(f(T, 'C-2.5', { depth: 40 }).rear, 4); });
test('WO-01 bimZdLimits: the code in any case, with spaces round it; one that is not there is null', () => {
  const f = fn('bimZdLimits'); assert.equal(f(T, ' c-2.5 ', {}).district, 'C-2.5'); assert.equal(f(T, 'B', {}), null); assert.equal(f(T, '', {}), null); assert.equal(f(T, null, {}), null); assert.equal(f(T, 'toString', {}), null);
  assert.deepEqual(plain(f(T, 'N', {}).say), ['adjacent']);
});

/* ---- WO-02 ---- */
test('WO-02 bimZdHomes: a number a lot, and an area for each home, rounded down', () => {
  const f = fn('bimZdHomes'); assert.equal(same(f, { one: 1 }, 500, 11), 1); assert.equal(f({ per: 480 }, 2423 * SF, 11), 5); assert.equal(f({ per: 480 }, 480 * SF, 11), 1); assert.equal(f({ per: 480 }, 479 * SF, 11), 0);
});
test('WO-02 bimZdHomes: 360 sq ft each for the first 1,440, then 480: added up before it is rounded', () => {
  const f = fn('bimZdHomes'), r = { per: 360, first: 1440, then: 480 }; assert.equal(f(r, 1440 * SF, 11), 4); assert.equal(f(r, 1919 * SF, 11), 4); assert.equal(f(r, 1920 * SF, 11), 5); assert.equal(f(r, 1000 * SF, 11), 2);
});
test('WO-02 bimZdHomes: a higher building may have more; exactly 45 ft may not', () => {
  const f = fn('bimZdHomes'), r = { per: 360, over: [45, 270] }; assert.equal(f(r, 5375 * SF, 45 * 0.3048), 14); assert.equal(f(r, 5375 * SF, 16.764), 19); assert.equal(f(r, 5375 * SF, null), 14);
});
test('WO-02 bimZdHomes: no rule, or no area: null', () => { const f = fn('bimZdHomes'); assert.equal(f(null, 500, 11), null); assert.equal(f({}, 500, 11), null); assert.equal(f({ per: 480 }, 0, 11), null); assert.equal(f({ per: 480 }, NaN, 11), null); });

/* ---- WO-03 ---- */
const lot = [[0, 0], [6, 0], [6, 24], [0, 24]], left = [[-6, 0], [0, 0], [0, 24], [-6, 24]], right = [[6.05, 0], [12, 0], [12, 24], [6.05, 24]], back = [[-6, 25.2], [12, 25.2], [12, 50], [-6, 50]];
test('WO-03 bimLfOpen: a side with a lot beyond it is closed, also across a hair\'s gap or an alley of 1.2 m; the street side is open', () => {
  assert.deepEqual(same(fn('bimLfOpen'), lot, [left, right, back], 2.5), [true, false, false, false]); assert.deepEqual(plain(fn('bimLfOpen')(lot.slice().reverse(), [left, right, back], 2.5)), [false, false, true, false], 'the other way round');
});
test('WO-03 bimLfOpen: the reach counts, and a lot beside half of a side closes it only when it covers two of its three points', () => {
  const f = fn('bimLfOpen'); assert.deepEqual(plain(f(lot, [left, right, back], 1)), [true, false, true, false]);
  assert.deepEqual(plain(f(lot, [[[6, 0], [12, 0], [12, 10], [6, 10]]], 2.5)), [true, true, true, true]); assert.deepEqual(plain(f(lot, [[[6, 0], [12, 0], [12, 14], [6, 14]]], 2.5)), [true, false, true, true]);
  assert.deepEqual(plain(f(lot, [], 2.5)), [true, true, true, true]);
});

/* ---- WO-04 ---- */
test('WO-04 bimLfFront: one open side is the front', () => { assert.deepEqual(same(fn('bimLfFront'), lot, [true, false, false, false]), { front: 0, corner: false, sure: true }); assert.equal(fn('bimLfFront')(lot, [false, false, true, false]).front, 2); });
test('WO-04 bimLfFront: two that meet make a corner lot, its front the shorter; two that face each other do not', () => {
  const f = fn('bimLfFront'); assert.deepEqual(plain(f(lot, [true, true, false, false])), { front: 0, corner: true, sure: false }); assert.deepEqual(plain(f(lot, [false, true, true, false])), { front: 2, corner: true, sure: false });
  assert.deepEqual(plain(f(lot, [true, false, true, false])), { front: 0, corner: false, sure: false });
});
test('WO-04 bimLfFront: a street that bends is one street, and a cut corner of 2 m is not a front', () => {
  const f = fn('bimLfFront'); assert.deepEqual(plain(f([[0, 0], [5, 0], [10, 0.6], [10, 20], [0, 20]], [true, true, false, false, false])), { front: 0, corner: false, sure: true });
  assert.deepEqual(plain(f([[1.4, 0], [10, 0], [10, 20], [0, 20], [0, 1.4]], [true, false, false, true, true])), { front: 0, corner: true, sure: false });
});
test('WO-04 bimLfFront: nothing open: the shortest side of 3 m or more, not sure', () => { assert.deepEqual(plain(fn('bimLfFront')(lot, [false, false, false, false])), { front: 0, corner: false, sure: false }); });

/* ---- WO-05 ---- */
const Q = { plate: 2400, lot: 3000, far: null, cover: 75, maxH: null, storeys: null, ftf: 3, ratio: 0.9, most: 60 };
test('WO-05 bimFmFirst: only a floor area ratio: as few storeys as use it all, the plate made smaller to fit', () => { const r = same(fn('bimFmFirst'), { ...Q, far: 5 }); assert.equal(r.n, 8); near(r.foot, 15000 / 0.9 / 8, 1e-6); assert.equal(r.by, 'far'); });
test('WO-05 bimFmFirst: a height limit: every storey that fits, on the coverage', () => { assert.deepEqual(plain(fn('bimFmFirst')({ ...Q, maxH: 12 })), { n: 4, foot: 2250, by: 'height' }); assert.deepEqual(plain(fn('bimFmFirst')({ ...Q, maxH: 11.99, cover: null })), { n: 3, foot: 2400, by: 'height' }); });
test('WO-05 bimFmFirst: both: the ratio when it is reached first, else the height; a storeys limit counts too', () => {
  const f = fn('bimFmFirst'); assert.equal(f({ ...Q, far: 5, maxH: 18 }).by, 'height'); assert.equal(f({ ...Q, far: 5, maxH: 18 }).n, 6); assert.deepEqual(plain(f({ ...Q, far: 5, maxH: 18, storeys: 3 })), { n: 3, foot: 2250, by: 'storeys' });
  const r = f({ ...Q, far: 1, maxH: 18 }); assert.equal(r.n, 2); near(r.foot, 3000 / 0.9 / 2); assert.equal(r.by, 'far');
});
test('WO-05 bimFmFirst: a ratio that the plate meets exactly is not one storey more', () => { const r = fn('bimFmFirst')({ ...Q, far: 3, ratio: 1, cover: 75 }); assert.equal(r.n, 4); near(r.foot, 2250); });
test('WO-05 bimFmFirst: never more than the most; no limit, no plate or not one storey: null', () => {
  const f = fn('bimFmFirst'); assert.deepEqual(plain(f({ ...Q, plate: 100, far: 5, most: 20 })), { n: 20, foot: 100, by: 'most' }); assert.equal(f(Q), null); assert.equal(f({ ...Q, plate: 0, far: 5 }), null); assert.equal(f({ ...Q, maxH: 2.9 }), null);
});

/* ---- WO-06 ---- */
const D = { lot: 2000, gba: 8000, gfa: 7200, nsa: 5760, homes: 60, bays: 0 };
test('WO-06 bimDlCosts: each by its own measure, and a share of the building work', () => {
  const r = same(fn('bimDlCosts'), [{ name: 'Land', kind: 'land', basis: 'sum', rate: 3e6 }, { name: 'Building', kind: 'hard', basis: 'gba', rate: 2500 }, { name: 'Soft', kind: 'soft', basis: 'pct', rate: 20 }], D);
  assert.deepEqual(r, { rows: [{ name: 'Land', amount: 3e6 }, { name: 'Building', amount: 2e7 }, { name: 'Soft', amount: 4e6 }], total: 2.7e7, missing: [] });
});
test('WO-06 bimDlCosts: the share does not depend on the order, nor count itself', () => {
  const f = fn('bimDlCosts'), r = f([{ name: 'Fee', kind: 'hard', basis: 'pct', rate: 10 }, { name: 'B', kind: 'hard', basis: 'home', rate: 1e5 }, { name: 'L', kind: 'land', basis: 'lot', rate: 500 }], D); near(r.rows[0].amount, 6e5); near(r.total, 6e5 + 6e6 + 1e6);
});
test('WO-06 bimDlCosts: a line of an older project is the sum it was', () => { const r = fn('bimDlCosts')([{ name: 'Construction', amount: 3e6 }, { name: '', amount: null }], D); near(r.total, 3e6); assert.equal(r.rows[1].amount, null); assert.deepEqual(plain(r.missing), ['']); });
test('WO-06 bimDlCosts: no rate, or nothing measured, is missing and never nothing; 0 is a price', () => {
  const f = fn('bimDlCosts'), r = f([{ name: 'B', kind: 'hard', basis: 'gba', rate: null }, { name: 'S', kind: 'soft', basis: 'pct', rate: 20 }, { name: 'L', kind: 'land', basis: 'sum', rate: 0 }], D);
  assert.deepEqual(plain(r.missing), ['B', 'S']); assert.equal(r.rows[2].amount, 0); assert.equal(r.rows[1].amount, null);
  assert.deepEqual(plain(f([{ name: 'H', kind: 'hard', basis: 'home', rate: 5 }], { homes: null }).missing), ['H']);
});

/* ---- WO-07 ---- */
test('WO-07 bimDlDeal: worked by hand', () => {
  const r = same(fn('bimDlDeal'), { income: 1504800, opex: 0, opexPct: 35, cost: 2.7e7, cap: 0.055, missing: [] });
  near(r.noi, 978120, 1e-3); near(r.yield, 978120 / 2.7e7, 1e-12); near(r.value, 978120 / 0.055, 1e-3); near(r.profit, 978120 / 0.055 - 2.7e7, 1e-3); near(r.margin, (978120 / 0.055 - 2.7e7) / 2.7e7, 1e-12); assert.deepEqual(r.needs, []);
});
test('WO-07 bimDlDeal: the running costs as a sum, a share, or both', () => { const f = fn('bimDlDeal'); near(f({ income: 1000, opex: 100, opexPct: null, cost: 1, cap: null, missing: [] }).noi, 900); near(f({ income: 1000, opex: 100, opexPct: 10, cost: 1, cap: null, missing: [] }).noi, 800); });
test('WO-07 bimDlDeal: what is missing is named, and no result is made without it', () => {
  const f = fn('bimDlDeal'), a = f({ income: null, opex: 0, opexPct: 35, cost: 2.7e7, cap: 0.05, missing: [] }); assert.deepEqual(plain(a), { noi: null, yield: null, value: null, profit: null, margin: null, needs: ['rent'] });
  const b = f({ income: 1000, opex: 0, opexPct: 0, cost: 500, cap: null, missing: ['Building'] }); assert.equal(b.yield, null); assert.equal(b.noi, 1000); assert.deepEqual(plain(b.needs), ['cost', 'cap']);
  const c = f({ income: 1000, opex: 0, opexPct: 0, cost: 0, cap: 0.05, missing: [] }); assert.equal(c.yield, null); near(c.value, 20000); assert.equal(c.profit, null); assert.deepEqual(plain(c.needs), ['cost']);
});

/* ---- WO-08 ---- */
test('WO-08 bimDlRate: a price a square metre and a square foot, there and back; other prices stay', () => {
  const f = fn('bimDlRate'); near(f(2500, 'gba', 'm2', 'ft2'), 232.2576, 1e-9); near(f(232.2576, 'gba', 'ft2', 'm2'), 2500, 1e-9); near(f(25, 'nsa', 'm2', 'm2'), 25); near(f(f(3.1, 'lot', 'ft2', 'm2'), 'lot', 'm2', 'ft2'), 3.1, 1e-12);
  ['sum', 'home', 'bay', 'pct'].forEach((b) => assert.equal(f(77, b, 'm2', 'ft2'), 77)); assert.equal(f(null, 'gba', 'm2', 'ft2'), null);
});
