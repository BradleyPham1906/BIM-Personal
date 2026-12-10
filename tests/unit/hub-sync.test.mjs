/* V216 WO-06: the three-way merge, broken references and the stored sync (src/js/engine/history/hub-sync.js). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();
const wall = (h) => ({ id: 'w1', t: 'wall', name: 'Wall 1', prm: { Height: h, Length: 4 } });

test('what one side changed is taken; both changing one field is a conflict', () => {
  const base = { w1: wall(3), d1: { id: 'd1', t: 'door', hostWallId: 'w1' } };
  const ours = { w1: { ...wall(3), name: 'North wall' }, d1: base.d1 };
  const theirs = { w1: { ...wall(3), prm: { Height: 4, Length: 4 } }, d1: base.d1, w2: wall(2) };
  const M = X.bimHubMerge3(base, ours, theirs);
  assert.equal(M.conflicts.length, 0);
  assert.equal(M.result.w1.name, 'North wall');
  assert.equal(M.result.w1.prm.Height, 4);
  assert.ok(M.result.w2);
  assert.deepEqual(M.taken.sort(), ['w1', 'w2']);
  const C = X.bimHubMerge3({ w1: wall(3) }, { w1: wall(5) }, { w1: wall(6) });
  assert.equal(C.conflicts.length, 1);
  assert.deepEqual(C.conflicts[0].fields.map((f) => f.f), ['prm']);
});

test('a delete against a change is a conflict; a delete alone is taken', () => {
  const D = X.bimHubMerge3({ w1: wall(3) }, {}, { w1: wall(4) });
  assert.equal(D.conflicts[0].kind, 'deleted');
  assert.equal(D.conflicts[0].gone, 'ours');
  const G = X.bimHubMerge3({ w1: wall(3) }, { w1: wall(3) }, {});
  assert.equal(G.conflicts.length, 0);
  assert.equal(G.result.w1, undefined);
});

test('a clean merge that orphans a door is a conflict until fixed', () => {
  /* the research's experiment: they removed the wall, we added a door on it */
  const base = { w1: wall(3), _project: { id: '_project', levels: [{ id: 'L1' }] } };
  const ours = { ...base, d1: { id: 'd1', t: 'door', bim: { hostWallId: 'w1', levelId: 'L1' } } };
  const theirs = { _project: base._project };
  const M = X.bimHubMerge3(base, ours, theirs);
  assert.equal(M.conflicts.length, 0);
  M.ours = ours; M.theirs = theirs; M.removed = []; M.restored = [];
  let Q = X.bimHubResolved(M);
  assert.deepEqual(Q.orphans, [{ id: 'd1', field: 'hostWallId', missing: 'w1' }]);
  M.restored.push('w1');
  Q = X.bimHubResolved(M);
  assert.equal(Q.orphans.length, 0);
  assert.ok(Q.els.w1);
});

test('the stored sync keeps valid names only, never a token', () => {
  const H = X.bimHubClean({ owner: 'some-one', repo: 'my.repo', branch: '', sha: 'x', token: 'secret', manifest: [] });
  assert.deepEqual(H, { owner: 'some-one', repo: 'my.repo', branch: 'main', sha: '', manifest: null });
  assert.equal(X.bimHubClean({ owner: 'a/b' }).owner, '');
  assert.equal(X.bimHubB64('eyJhIjoiw6kifQ=='), '{"a":"é"}');
});

test('the hub files refuse a reference named like a built-in', () => {
  assert.deepEqual(X.bimHubOrphans([{ id: 'd', hostWallId: 'toString' }]), [{ id: 'd', field: 'hostWallId', missing: 'toString' }]);
});
