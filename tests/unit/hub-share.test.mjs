/* V217 WO-05: the audited rules and the stored sharing list (src/js/engine/history/hub-access.js, hub-share.js). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();

test('an element grant never lowers the project role; only an element denial removes it', () => {
  const acl = [{ user: 'ann', role: 'viewer', element: 'w1' }, { user: 'ann', role: 'editor' }, { user: 'ann', role: 'owner', deny: true }];
  assert.equal(X.bimSrvRole(acl, 'ann', 'w1'), 'editor');
  assert.equal(X.bimSrvRole(acl, 'ann', 'w2'), 'editor');
  assert.equal(X.bimSrvCan(acl, 'ann', 'w1', 'toString'), false);
  assert.deepEqual(X.bimSrvRedact({ a: undefined, b: 1 }, ['a', 'b', 'constructor']), { a: undefined, b: 1 });
  assert.deepEqual(X.bimSrvAudit(1, 'read', null, 0, 5), { at: '5', user: '1', action: 'read', element: 'null', allowed: false });
});

test('a stored sharing list keeps valid entries only', () => {
  assert.deepEqual(X.bimShrClean([{ user: ' ann ', role: 'editor' }, { user: 'bob', role: 'god' }, { user: 'cy', element: 'w1', deny: true, role: 'x' }, { role: 'viewer' }, 3]),
    [{ user: 'ann', role: 'editor' }, { user: 'cy', role: null, element: 'w1', deny: true }]);
  assert.deepEqual(X.bimShrClean('x'), []);
  const L = X.bimShrCleanLog([{ at: 't', user: 'ann', action: 'edit', element: 'w1', allowed: 1 }, { user: 2 }]);
  assert.deepEqual(L, [{ at: 't', user: 'ann', action: 'edit', element: 'w1', allowed: true }]);
});
