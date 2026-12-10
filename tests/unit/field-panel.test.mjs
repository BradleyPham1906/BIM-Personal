// V224 WO-05: the Field panel's stored record (site/field-panel.js) and where the bearings place you
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();

test('the stored field record keeps only what has the right shape', () => {
  const c = E.bimFldClean({ decl: 12, sights: [{ name: 'A', at: [1, 2], az: 45 }, { at: [1], az: 3 }, { name: 'B', at: [0, 0], az: 400 }],
    steps: [{ id: 'a', text: 'Mark', after: ['zz', 'b'] }, { id: 'b', text: 'Drill', after: ['a', 'b'], done: true }, { id: 'a', text: 'twice' }, { text: 'no id' },
      { id: 'c', text: 'Photo', photo: 'javascript:alert(1)' }] });
  assert.equal(c.decl, 12);
  assert.deepEqual(c.sights, [{ name: 'A', at: [1, 2], az: 45 }]);
  assert.deepEqual(c.steps.map((s) => [s.id, s.after, s.done, s.photo]), [['a', ['b'], false, null], ['b', ['a'], true, null], ['c', [], false, null]]);
  assert.deepEqual(E.bimFldClean(null), { decl: 0, sights: [], steps: [] });
  assert.equal(E.bimFldClean({ decl: 'x' }).decl, 0);
});
