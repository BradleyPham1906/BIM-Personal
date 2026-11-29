import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();

test('User Interface: every part shows unless kept off; unknown and broken values are ignored', () => {
  assert.deepEqual(E.bimUiParse(null), { props: true, browser: true, nav: true, status: true });
  assert.deepEqual(E.bimUiParse('{"nav":false,"x":false}'), { props: true, browser: true, nav: false, status: true });
  assert.deepEqual(E.bimUiParse('{"props":0}'), { props: true, browser: true, nav: true, status: true });
  assert.deepEqual(E.bimUiParse('not json'), { props: true, browser: true, nav: true, status: true });
});

test('the dock splitter keeps Properties between 15 and 85 percent, 45 by default', () => {
  assert.equal(E.bimDockFrac(null), 0.45);
  assert.equal(E.bimDockFrac('0.6'), 0.6);
  assert.equal(E.bimDockFrac(0.02), 0.15);
  assert.equal(E.bimDockFrac(3), 0.85);
  assert.equal(E.bimDockFrac('x'), 0.45);
});

test('a press on the splitter steps Properties\' share: 30, 45, 60, then back to 30', () => {
  assert.equal(E.bimDockNext(0.15), 0.3);
  assert.equal(E.bimDockNext(0.3), 0.45);
  assert.equal(E.bimDockNext(0.45), 0.6);
  assert.equal(E.bimDockNext(0.6), 0.3);
  assert.equal(E.bimDockNext(0.85), 0.3);
});
