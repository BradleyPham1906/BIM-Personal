/* view-scales.test.mjs -- V433: a view's scale, listed in the project's units, said, typed and stepped through. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const X = loadEngine();
test('a scale is said as a drawing in those units says it', () => {
  assert.equal(X.bimScSaid(96, true), '1/8" = 1\'-0"'); assert.equal(X.bimScSaid(240, true), '1" = 20\''); assert.equal(X.bimScSaid(96, false), '1:96'); assert.equal(X.bimScSaid(500, true, true), '1 : 500');
});
test('what is typed is read, in either kind', () => {
  for (const [s, d] of [['1:300', 300], ['300', 300], ['1 : 1,250', 1250], ['2:1', null], ['1/8" = 1\'', 96], ['1/8"=1\'-0"', 96], ['1/8', 96], ['1 1/2" = 1\'-0"', 8], ['3/32 in = 1 ft', 128], ['1" = 25\'', 300], ['1=40', 480], ['1\u2033 = 20\u2032', 240], ['', null], ['big', null], ['0', null], ['1/0', null], ['1:0', null], ['=', null]]) assert.equal(X.bimScRead(s), d, s);
});
test('every scale that is listed can be typed back', () => { for (const f of [true, false]) for (const d of X.bimScDens(f)) if (d > 1) assert.equal(X.bimScRead(X.bimScSaid(d, f)), d, String(d)); });
test('the wheel takes the next one, and stops at the ends', () => {
  assert.equal(X.bimScNext(96, 1, true), 120); assert.equal(X.bimScNext(96, -1, true), 64); assert.equal(X.bimScNext(500, -1, false), 250); assert.equal(X.bimScNext(300, 1, false), 500); assert.equal(X.bimScNext(1, -1, true), 1); assert.equal(X.bimScNext(12000, 1, true), 12000);
});
test('the list marks the scale it has once, and lists one that is not standard', () => {
  const n = (h) => (h.match(/ selected/g) || []).length; assert.equal(n(X.bimScOptions(96, true)), 1); assert.equal(n(X.bimScOptions(1, true)), 1); assert.match(X.bimScOptions(300, false), /^<option value="300" selected>1:300<\/option>/); assert.ok(X.bimScOptions(96, true).indexOf('Feet') < X.bimScOptions(96, true).indexOf('Metric'));
});
