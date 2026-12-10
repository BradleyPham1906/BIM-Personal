/* V215 WO-05: the apps' addresses and the app bridge's answers (src/js/engine/commands/flows-panel.js). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();

test('an app is an http(s) page on another origin', () => {
  assert.equal(X.bimFlwOrigin('https://apps.example.org/a/index.html?x=1'), 'https://apps.example.org');
  assert.equal(X.bimFlwOrigin('javascript:alert(1)'), null);
  assert.equal(X.bimFlwOrigin('data:text/html,hi'), null);
  assert.equal(X.bimFlwOrigin(''), null);
  assert.deepEqual(X.bimFlwCleanApps([{ name: 'A', url: 'https://a.example.org/' }, { name: 'B', url: 'ftp://b' }, 7, null]),
    [{ name: 'A', url: 'https://a.example.org/' }]);
  assert.deepEqual(X.bimFlwCleanApps('x'), []);
});

test('the bridge answers only listed origins and commands, with copies', () => {
  X.A3D.sdkApps = [{ name: 'A', url: 'https://a.example.org/app.html' }];
  X.A3D.objs = [{ id: 'o1', t: 'box', name: 'Box 1', prm: { Height: 2 }, pos: [0, 0, 0] }];
  X.A3D.levels = [];
  assert.deepEqual(X.bimSdkHandle({ cmd: 'snapshot' }, 'https://evil.example.org'), { ok: false, why: 'origin not allowed' });
  assert.deepEqual(X.bimSdkHandle({ cmd: 'delete' }, 'https://a.example.org'), { ok: false, why: 'unknown command delete' });
  assert.deepEqual(X.bimSdkHandle({ cmd: 'snapshot', args: null }, 'https://a.example.org'), { ok: false, why: 'args must be an object' });
  const r = X.bimSdkHandle({ cmd: 'snapshot', args: { fields: ['objects', 'secrets'] } }, 'https://a.example.org');
  assert.equal(r.ok, true);
  assert.deepEqual(Object.keys(r.result), ['objects']);
  r.result.objects[0].prm.Height = 99;
  assert.equal(X.A3D.objs[0].prm.Height, 2);
});

test('a flow with an unknown input is not applied', () => {
  const g = { nodes: { a: { op: 'value', value: null, in: [] }, b: { op: 'double', in: ['a'] } } };
  assert.equal(X.bimFlowEval(g.nodes).values.b, null);
  assert.deepEqual(X.bimFlowOrder({ a: { op: 'sum', in: ['toString'] } }), { error: 'missing node: a' });
  assert.equal(X.bimFlowEval({ a: { op: 'value', value: NaN, in: [] } }).values.a, null);
});
