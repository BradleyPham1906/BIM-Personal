import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();

/* a page stand-in: querySelector answers the two side panels by the selectors craft-docks.js uses */
const page = (left, right) => ({
  querySelector: (sel) => (/-left/.test(sel) ? left : /-right/.test(sel) ? right : null)
});

test('V349d: an app\'s two side panels and their prefix are found by class', () => {
  const L = { className: 'cv-panel cv-left' }, R = { className: 'cv-panel cv-right' };
  assert.deepEqual(E.bimCdockSides(page(L, R)), { left: L, right: R, pre: 'cv' });
  const s = E.bimCdockSides(page({ className: 'dc-panel dc-left' }, null));
  assert.equal(s.pre, 'dc');
  assert.equal(s.right, null);
  assert.deepEqual(E.bimCdockSides(null), { left: null, right: null, pre: '' });
});

test('V349d: the hiding rule names only that app\'s panels, and nothing for a bad prefix', () => {
  assert.equal(E.bimCdockCss('cc'), 'html.a3d-docked aside.cc-left,html.a3d-docked aside.cc-right{display:none!important}');
  assert.equal(E.bimCdockCss(''), '');
  assert.equal(E.bimCdockCss('x{}'), '');
});

test('V349d: the docks follow the first app open and loaded', () => {
  const fr = {};
  assert.equal(E.bimCdockPick([['civil', { open: true, ready: false, frame: fr }], ['cad', { open: true, ready: true, frame: fr }]]), 'cad');
  assert.equal(E.bimCdockPick([['civil', { open: false, ready: true, frame: fr }]]), '');
  assert.equal(E.bimCdockPick([['parts', { open: true, ready: true, frame: null }]]), '');
  assert.equal(E.bimCdockPick([]), '');
});
