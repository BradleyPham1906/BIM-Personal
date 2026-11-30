// V326: the hub (hub/hub.js): the registry, its collisions and overlaps, and the router's choice
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const L = [
  { block: 'app', cap: 'walk', domain: 'site' }, { block: 'bimcraft', cap: 'walk', domain: 'building' },
  { block: 'app', cap: 'ifc.read', domain: 'any' }, { block: 'thatopen', cap: 'ifc.read', domain: 'any' },
  { block: 'app', cap: 'measure', domain: 'site' }, { block: 'newrepo', cap: 'measure', domain: 'site' }];

test('a collision is two blocks doing one thing in one domain; an overlap is two blocks doing it anywhere', () => {
  assert.deepEqual(E.hubCollisions(L).map((c) => c.cap + '@' + c.domain + ':' + c.blocks.join('+')), ['ifc.read@any:app+thatopen', 'measure@site:app+newrepo']);
  assert.deepEqual(E.hubOverlaps(L).map((o) => o.cap), ['ifc.read', 'measure', 'walk']);
});

test('the router runs the winner for the domain; with two and no choice it runs nothing rather than guess', () => {
  assert.equal(E.hubPick(L, {}, 'walk', 'site'), 'app');
  assert.equal(E.hubPick(L, {}, 'walk', 'building'), 'bimcraft');
  assert.equal(E.hubPick(L, {}, 'measure', 'site'), null);
  assert.equal(E.hubPick(L, { 'measure@site': 'newrepo' }, 'measure', 'site'), 'newrepo');
  assert.equal(E.hubPick(L, { 'ifc.read': 'thatopen' }, 'ifc.read', 'site'), 'thatopen', 'an "any" provider serves every domain');
  assert.equal(E.hubPick(L, { 'walk@site': 'bimcraft' }, 'walk', 'site'), 'app', 'a winner that does not provide it there is not used');
  assert.equal(E.hubPick(L, {}, 'vr', 'site'), null);
});

test('the shipped manifests: every same-domain collision has a winner', () => {
  const left = E.hubCollisions(E.HUB_MANIFESTS).filter((c) => !E.HUB_WINNERS[c.cap + '@' + c.domain] && !E.HUB_WINNERS[c.cap]);
  assert.deepEqual(left, []);
});

test('the event bus: listeners hear an event, a listener removed does not, one that throws does not stop the rest', () => {
  const heard = [];
  const off = E.hubOn('t.ev', (d) => heard.push('a' + d));
  E.hubOn('t.ev', () => { throw new Error('x'); });
  E.hubOn('t.ev', (d) => heard.push('c' + d));
  E.hubEmit('t.ev', 1); off(); E.hubEmit('t.ev', 2);
  assert.deepEqual(heard, ['a1', 'c1', 'c2']);
});
