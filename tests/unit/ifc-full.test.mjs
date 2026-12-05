// V196, full IFC import (io/ifc-full.js). V334: the file is read by That Open alone (tests/unit/thatopen.test.mjs and
// docs/research/experiments/thatopen/e03); cc-ifc's reader and its tests are retired. What is left here is pure.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

loadEngine();
const F = globalThis.__a3dIfc;

test('an element\'s layer is named after its class, without StandardCase', () => {
  assert.equal(F.cls('IfcWallStandardCase'), 'IfcWall');
  assert.equal(F.cls('IfcCurtainWall'), 'IfcCurtainWall');
  assert.equal(F.cls(''), 'IfcProduct');
});

test('the IFC limits are numbers', () => {
  assert.ok(F.limits.maxTris > F.limits.warnTris);
  assert.equal(F.limits.rev, undefined);
});
