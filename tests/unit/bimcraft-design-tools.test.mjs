// V312 (B2-B4, B7): Design's further tools (bim/bimcraft-design-tools.js): their pure helpers
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();

test('a rectangle from two opposite corners is a closed ring of four walls, in either order', () => {
  const s = E.bimDsnRectSegs([5000, 4000], [0, 0]);
  assert.equal(s.length, 4);
  assert.deepEqual(s[0], { a: [0, 0], b: [5000, 0] });
  assert.deepEqual(s[3], { a: [0, 4000], b: [0, 0] });
  assert.deepEqual(E.bimDsnRectSegs([0, 0], [5000, 0]), [], 'a line is no rectangle');
});
test('the way up in degrees, counter-clockwise from +x', () => {
  assert.equal(E.bimDsnAngle([0, 0], [1, 0]), 0);
  assert.equal(E.bimDsnAngle([0, 0], [0, 1]), 90);
  assert.equal(E.bimDsnAngle([0, 0], [0, -1]), 270);
  assert.equal(E.bimDsnAngle([1, 1], [0, 1]), 180);
});
test('the opening nearest a click, by its centre along its wall', () => {
  const walls = [{ guid: 'w', a: [0, 0], b: [10000, 0] }];
  const ops = [{ guid: 'd1', wallGuid: 'w', offset: 1000, width: 900 }, { guid: 'd2', wallGuid: 'w', offset: 6000, width: 1200 }];
  assert.equal(E.bimDsnOpeningAt(ops, walls, [1450, 100], 600).guid, 'd1');
  assert.equal(E.bimDsnOpeningAt(ops, walls, [6600, -50], 600).guid, 'd2');
  assert.equal(E.bimDsnOpeningAt(ops, walls, [4000, 0], 600), null);
});
test('the next level goes above the highest, at its height', () => {
  assert.deepEqual(E.bimDsnNextLevel([{ elevation: 0, height: 3000 }, { elevation: 3000, height: 3200 }]), { name: 'Level 2', elevation: 6200, height: 3200 });
  assert.deepEqual(E.bimDsnNextLevel([]), { name: 'Level 0', elevation: 0, height: 3000 });
});
