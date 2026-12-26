/* start-window.test.mjs -- V387 (docs/work-orders/v387/SPEC.md): what the start window says and what its answers mean. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const X = loadEngine();
void [X.bimStwAuto, X.bimStwName, X.bimStwDiff, X.bimStwWhy, X.bimStwHtml, X.bimEsc, X.bimUnKnown, X.BIM_STW_UNITS, X.bimDocsCreate];
const plain = (v) => JSON.parse(JSON.stringify(v));

test('only a name the app gave is changed for the person', () => {
  for (const n of ['Project1', 'Project12', 'project3', '', '  ', null, 'Untitled project']) assert.equal(X.bimStwAuto(n), true, String(n));
  for (const n of ['Project A', 'Projects', 'My house', 'Untitled project 2']) assert.equal(X.bimStwAuto(n), false, n);
});
test('a project is named by its address: the street or the town', () => {
  assert.equal(X.bimStwName('1234  Market Street, Philadelphia, PA', []), '1234 Market Street');
  assert.equal(X.bimStwName(' Austin ', []), 'Austin'); assert.equal(X.bimStwName('Nguyễn Huệ, Quận 1', []), 'Nguyễn Huệ');
  assert.equal(X.bimStwName('39.95, -75.16', []), '', 'a latitude is no name'); assert.equal(X.bimStwName('', []), ''); assert.equal(X.bimStwName(null), '');
  assert.equal(X.bimStwName('x'.repeat(90), []).length, 60);
});
test('two projects at one address have two names', () => {
  assert.equal(X.bimStwName('Austin, TX', ['austin', '', null]), 'Austin 2'); assert.equal(X.bimStwName('Austin', ['Austin', 'Austin 2']), 'Austin 3');
});
test('only what differs is changed, and an emptied name keeps the one there was', () => {
  const was = { name: 'Project4', units: 'ft-in' }, d = (v) => plain(X.bimStwDiff(v, was));
  assert.deepEqual(d({ name: 'Project4', units: 'ft-in' }), { name: null, units: null }); assert.deepEqual(d({ name: '  ', units: 'm' }), { name: null, units: 'm' });
  assert.deepEqual(d({ name: ' Mill  yard ', units: 'ft-in' }), { name: 'Mill yard', units: null }); assert.deepEqual(d({ name: 'Project4', units: 'furlong' }), { name: null, units: null });
});
test('an address is needed to find a lot or to draw one on the map', () => {
  assert.equal(X.bimStwWhy('find', 'Austin'), ''); assert.equal(X.bimStwWhy('draw', ' Austin'), '');
  assert.match(X.bimStwWhy('find', '  '), /Type the address first, or press Skip/); assert.match(X.bimStwWhy('draw', ''), /drawn over its map/);
});
test('every unit the app has is offered, and what a person typed is written safely', () => {
  assert.deepEqual(plain(X.BIM_STW_UNITS.map((u) => u[0])).sort(), ['cm', 'ft', 'ft-in', 'm', 'mm']); assert.ok(X.BIM_STW_UNITS.every((u) => X.bimUnKnown(u[0])));
  const h = X.bimStwHtml({ name: '"><img src=x>', address: "O'Neil <b>", units: 'mm', from: 'Mixed use' }, X.bimEsc);
  assert.ok(!/<img|<b>"/.test(h)); assert.match(h, /value="mm" selected/); assert.equal((h.match(/ selected/g) || []).length, 1); assert.match(h, /From the template Mixed use/);
  assert.match(h, /Find the lot/); assert.match(h, /Draw the lot/); assert.match(h, /Skip/); assert.ok(!/From the template/.test(X.bimStwHtml({ name: '', address: '', units: 'm', from: '' }, X.bimEsc)));
});
