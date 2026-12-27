/* V399: a limit checked for Claude, the words of the summary page, and the numbers on a sheet in the project's unit (src/js/engine/ai/claude-present.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine(), plain = (o) => JSON.parse(JSON.stringify(o)), n = (v) => Math.round(v * 100) / 100;

test('a check says yes, no, or that it does not know: no limit and no number are never a pass', () => {
  const c = (v, m, s = 0) => plain(E.bimClCheck('height', v, m, s, n));
  assert.deepEqual(c(10, 12), { what: 'height', design: 10, limit: 12, within: true }); assert.equal(c(12.005, 12, 0.01).within, true); assert.equal(c(12.02, 12, 0.01).within, false);
  assert.deepEqual([c(10, null).within, c(10, 0).within, c(null, 12).within, c(undefined, 12).design], [null, null, null, null]);
});
test('words on a board are kept whole, a heading is cut at 200', () => {
  const t = 'word '.repeat(300), [a, b] = plain(E.bimBrdFigsValid([{ f: 'text', o: { t, p: 1 } }, { f: 'text', o: { t } }]));
  assert.equal(a.o.t.length, 900); assert.equal(a.o.p, 1); assert.equal(b.o.t.length, 200); assert.equal(b.o.p, undefined);
});
test('words that name a number the page does not have are refused', () => {
  assert.match(E.bimClPlanWords({ title: 'A', text: 'It has {{rent}} of rent' }).error, /rent.*not one of the numbers/); assert.match(E.bimClPlanWords({ title: 'A', text: '' }).error, /title and the words/);
  assert.match(E.bimClPlanWords({ title: 'A', text: 'It is {{gfa}}' }).error, /no value/); assert.match(E.bimClPlanWords({ title: 'A', text: 'x'.repeat(601) }).error, /room for 600/); assert.match(E.bimClPlanWords({ title: 'A', text: 'Plain' }).error, /Nothing is drawn/);
});
