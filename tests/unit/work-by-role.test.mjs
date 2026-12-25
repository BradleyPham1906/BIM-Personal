import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const X = loadEngine();

test('V374a: an app opened under a drawer leaves the drawer shut', () => {
  assert.equal(X.bimShellClears('takeoffcraft', 'browser', true), true);
  assert.equal(X.bimShellClears('bimcraft', 'civilcraft', true), true);
});
test('V374a: its button again, our own panels and a computer open the panel', () => {
  assert.equal(X.bimShellClears('bimcraft', 'bimcraft', true), false);
  assert.equal(X.bimShellClears('layers', 'browser', true), false);
  assert.equal(X.bimShellClears('bimcraft', 'browser', false), false);
});
