/* V228 and V229 WO-06: the facade generator's run, before the wall is cut (src/js/engine/bim/facade-generator.js). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, a + ' is not ' + b);
const gen = () => X.bimFgClean([{ id: 'g1', host: 'w1' }])[0];

test('the default rules on a 12 x 10 m face: a door in each ground bay, a window in each bay of two storeys', () => {
  const R = X.bimFgItems(gen(), 12, 10);
  const doors = R.items.filter((i) => i.kind === 'door'), wins = R.items.filter((i) => i.kind === 'window');
  assert.equal(doors.length, 4); assert.equal(wins.length, 8);
  near(doors[0].props.along, 1.5); near(doors[0].props.width, 1.2); near(doors[0].props.height, 2.4); near(doors[0].props.sill, 0);
  /* upper floors: 6 m at 3.2 m a storey is 2 storeys of 3 m; a window 0.9 m over the floor */
  near(wins[0].props.sill, 4 + 0.9); near(wins[4].props.sill, 7 + 0.9); near(wins[0].props.width, 1.4);
  assert.equal(wins[5].key, 'g1|Facade:0/Upper:0/Floor:1/Bay:1/WindowColumn:0/Window:0');
});

test('the keys follow the rules, not the place: a longer wall keeps them while the bay count holds', () => {
  const a = X.bimFgItems(gen(), 12, 10).items.map((i) => i.key);
  const b = X.bimFgItems(gen(), 13, 10).items.map((i) => i.key);
  assert.deepEqual(b, a);
  const c = X.bimFgItems(gen(), 15, 10).items.map((i) => i.key);
  assert.equal(c.length, 15);
  assert.ok(a.every((k) => c.indexOf(k) >= 0));
});

test('cleaning: a bad generator is dropped, bad numbers and edits fall back, bad rules become the default', () => {
  const L = X.bimFgClean([null, { id: 'bad id' }, { id: 'g2', params: { bay: -1, storey: 4 }, rules: { Facade: { op: 'nope' } },
    overrides: [{ key: 'k', prop: 'width', value: 2 }, { key: 'k', prop: 'colour', value: 1 }, { key: 'k', prop: 'sill', value: NaN }] }]);
  assert.equal(L.length, 1);
  assert.equal(L[0].params.bay, 3); assert.equal(L[0].params.storey, 4);
  assert.equal(L[0].rules.Facade.op, 'split');
  assert.deepEqual(L[0].overrides, [{ key: 'k', prop: 'width', value: 2 }]);
});

test('a rule error stops the run before anything is made', () => {
  const g = gen(); g.rules = { Facade: { op: 'repeat', axis: 'x', size: 'nope', rule: 'Facade' } };
  assert.match(X.bimFgItems(g, 12, 10).error, /cycle at Facade/);
});
