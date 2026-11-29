// V318: the one ribbon (ui/ribbon.js): the app's tabs as its model, small tools stacked in threes
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();

test('the app\'s tabs become the ribbon\'s model: tabs, panels, large and small tools with labels, icons and what is not built', () => {
  const M = E.bimRibModel([{ id: 'arch', name: 'Architecture', panels: [{ t: 'Build', big: [{ act: 'bim:wall', label: 'Wall' }, { act: 'bim:door' }], small: ['bim:roof', 'bim:truss'] }] }],
    (a) => a.slice(4).toUpperCase(), (a) => '<svg>' + a + '</svg>', (a) => a === 'bim:truss');
  assert.equal(M[0].name, 'Architecture');
  assert.deepEqual(M[0].panels[0].big.map((t) => [t.id, t.label]), [['bim:wall', 'Wall'], ['bim:door', 'DOOR']]);
  assert.deepEqual(M[0].panels[0].small.map((t) => [t.label, t.off]), [['ROOF', false], ['TRUSS', true]]);
  assert.equal(M[0].panels[0].small[0].icon, '<svg>bim:roof</svg>');
});
test('small tools stack in threes, as Revit stacks them', () => {
  assert.deepEqual(E.bimRibStacks([1, 2, 3, 4, 5]), [[1, 2, 3], [4, 5]]);
  assert.deepEqual(E.bimRibStacks([]), []);
});
test('the real tab definitions make a ribbon with Revit\'s first tab', () => {
  const M = E.bimRibModel(E.A3DR_TABS, E.a3drLabel, E.a3drIcon, E.a3drIsUnimpl);
  assert.equal(M[0].name, 'Architecture');
  assert.ok(M[0].panels.some((p) => p.title === 'Build' && p.big.some((t) => t.id === 'bim:wall')));
});
