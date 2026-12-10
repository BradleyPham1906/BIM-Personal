/* V214 WO-05: the stored pro forma, cleaned, and a line's quantity (src/js/engine/bim/proforma-panel.js). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();

test('a stored pro forma keeps only valid fields', () => {
  assert.deepEqual(X.bimPfmClean(null), { lines: [], opex: null, cap: null, costs: [] });
  const P = X.bimPfmClean({ lines: [{ name: 'Rent', usage: 'use-res', basis: 'GFA', qty: -3, rate: '25', periods: 12, vacancy: 1.5 }, 7],
    costs: [{ name: 'Build', amount: 1000000 }, { amount: 'x' }], opex: 5000, cap: 2 });
  assert.deepEqual(P.lines, [{ name: 'Rent', usage: 'use-res', basis: 'GFA', qty: null, rate: 25, periods: 12, vacancy: null }]);
  assert.deepEqual(P.costs, [{ name: 'Build', amount: 1000000 }, { name: '', amount: null }]);
  assert.equal(P.opex, 5000);
  assert.equal(P.cap, null);
});
test('a line takes its usage\'s measured area, NSA or GFA, else its typed quantity', () => {
  const S = { rows: [{ usage: 'use-res', NSA: 800, GFA: 1000 }] };
  assert.equal(X.bimPfmQty({ usage: 'use-res', basis: 'NSA' }, S), 800);
  assert.equal(X.bimPfmQty({ usage: 'use-res', basis: 'GFA' }, S), 1000);
  assert.equal(X.bimPfmQty({ usage: 'use-off', basis: 'NSA' }, S), 0);
  assert.equal(X.bimPfmQty({ usage: '', qty: 12 }, S), 12);
});
test('margin on cost is not available when there is no cost', () => {
  assert.equal(X.bimPfmMetrics(100, 0, 0.05).marginOnCost, null);
});
