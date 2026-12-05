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

test('D2: the app\'s building tools in the building domain go to BimCraft; site tools stay the app\'s; no collision is unchosen', () => {
  const M = E.HUB_MANIFESTS, W = E.HUB_WINNERS;
  for (const c of ['wall', 'door', 'window', 'column', 'floor', 'roof', 'stair', 'room', 'room.tag', 'level', 'beam', 'foundation', 'structure'])
    assert.equal(E.hubPick(M, W, c, 'building'), 'bimcraft', c);
  for (const c of ['walk', 'render', 'measure.length']) assert.equal(E.hubPick(M, W, c, 'site'), 'app', c);
  // V331 (the owner, 2026-12-05): walls, grids and rooms are BimCraft's everywhere; the app no longer provides them on the site
  for (const c of ['wall', 'grid', 'room', 'room.tag']) assert.ok(!M.some((x) => x.block === 'app' && x.cap === c && x.domain === 'site'), c);
  // V334 (the owner, 2026-12-05): That Open's Review is retired; That Open is only the reader behind Import IFC
  assert.ok(!M.some((x) => x.domain === 'review'), 'no Review domain');
  assert.deepEqual(M.filter((x) => x.block === 'thatopen').map((x) => x.cap), ['ifc.read']);
  assert.ok(!M.some((x) => x.block === 'app' && x.cap === 'ifc.read'), 'cc-ifc retired');
  for (const m of M.filter((x) => x.block === 'bimcraft' && x.domain === 'building')) assert.ok(m.press, m.cap + ' can be pressed');
});

test('B: a block\'s tool naming a place in the app\'s ribbon is added there; building tools and app lines are not', () => {
  const model = [{ id: 'a3dinsert', name: 'Insert', panels: [{ title: 'Link', big: [], small: [] }] }];
  E.hubRibbonModel(model, [{ block: 'thatopen', cap: 'review', domain: 'review', label: 'Review IFC', ribbon: { tab: 'a3dinsert', panel: 'Review' } },
    { block: 'bimcraft', cap: 'wall', domain: 'building', label: 'Wall', ribbon: { tab: 'a3dinsert', panel: 'X' } },
    { block: 'app', cap: 'x', domain: 'site', label: 'X', ribbon: { tab: 'a3dinsert', panel: 'X' } },
    { block: 'newrepo', cap: 'y', domain: 'site', label: 'Y', ribbon: { tab: 'nosuchtab', panel: 'X' } }]);
  assert.deepEqual(model[0].panels.map((p) => p.title), ['Link', 'Review']);
  assert.equal(model[0].panels[1].big[0].id, 'hub:review@review');
});
