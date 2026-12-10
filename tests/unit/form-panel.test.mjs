/* V246 C-04: Form-find's net and settings (src/js/engine/analysis/form-panel.js). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();

test('the settings: a 12 m square of 8 x 8 held at its edges; nonsense falls back', () => {
  const S = X.bimFfClean({});
  assert.equal(S.x, 12); assert.equal(S.nx, 8); assert.equal(S.hold, 'edges'); assert.equal(S.q, 1);
  const T = X.bimFfClean({ nx: 100, x: -2, hold: 'middle', q: 'a' });
  assert.equal(T.nx, 8); assert.equal(T.x, 12); assert.equal(T.hold, 'edges'); assert.equal(T.q, 1);
});

test('the net: nodes, edges and supports; the force density method sags it, a negative q raises it', () => {
  const S = X.bimFfClean({ nx: 4, nz: 2, x: 8, z: 4, cx: 10, cz: -2, h: 3 });
  const N = X.bimFfNet(S);
  assert.equal(N.xyz.length, 15); assert.equal(N.edges.length, 4 * 3 + 5 * 2);
  assert.deepEqual(N.xyz[0], [6, -4, 3]); assert.deepEqual(N.xyz[14], [14, 0, 3]);
  assert.deepEqual(N.fixed, [0, 1, 2, 3, 4, 5, 9, 10, 11, 12, 13, 14]);
  const C = X.bimFfNet(X.bimFfClean({ nx: 4, nz: 2, hold: 'corners' }));
  assert.deepEqual(C.fixed, [0, 4, 10, 14]);
  const q = N.edges.map(() => 1), r = X.bimFdm({ xyz: N.xyz, edges: N.edges, q, fixed: N.fixed, loads: N.loads });
  assert.ok(r.xyz[7][2] < 3);
  const v = X.bimFdm({ xyz: N.xyz, edges: N.edges, q: q.map(() => -1), fixed: N.fixed, loads: N.loads });
  assert.ok(Math.abs((v.xyz[7][2] - 3) + (r.xyz[7][2] - 3)) < 1e-12, 'a vault mirrors the hanging net');
});
