// V347b: workspaces by stage (ui/workspaces.js): the ribbon's tabs a stage of the work needs, and its panels
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const full = () => E.hubRibbonModel(E.bimRibModel(E.A3DR_TABS, E.a3drLabel, E.a3drIcon, E.a3drIsUnimpl), E.HUB_MANIFESTS, E.HUB_CRAFTS);

test('every workspace names only tabs the ribbon has, and opens on one of them', () => {
  const ids = full().map((t) => t.id);
  E.BIM_WORKSPACES.forEach((w) => {
    if (!w.tabs) return;
    w.tabs.forEach((t) => assert.ok(ids.includes(t), w.id + ': ' + t));
    assert.ok(w.tabs.includes(w.start), w.id + ' opens on ' + w.start);
    assert.equal(E.bimWsStart(full(), w.tabs, w.start), w.start);
  });
});
test('every tab of the ribbon is in at least one stage', () => {
  const inSome = new Set(E.BIM_WORKSPACES.flatMap((w) => w.tabs || []));
  full().forEach((t) => assert.ok(inSome.has(t.id), t.id));
});
test('the ribbon shows the workspace\'s tabs in its own order, keeps the tab on screen, and All is every tab', () => {
  const M = full(), site = E.bimWsTabs(E.bimWsParse(null), 'site');
  assert.deepEqual(E.bimWsFilter(M, site, 'a3dmassing').map((t) => t.id), M.map((t) => t.id).filter((id) => site.includes(id)));
  assert.ok(E.bimWsFilter(M, site, 'takeoff').some((t) => t.id === 'takeoff'));
  assert.ok(!E.bimWsFilter(M, site, 'arch').some((t) => t.id === 'arch'));
  assert.equal(E.bimWsFilter(M, null, 'arch'), M);
  assert.equal(E.bimWsFilter(M, [], 'nothing'), M);
  assert.equal(E.bimWsTabs(E.bimWsParse(null), 'all'), null);
});
test('a tab added to or taken from a workspace is the person\'s own set; what is kept is checked', () => {
  let st = E.bimWsParse(null);
  st = E.bimWsToggle(st, 'site', 'cad');
  assert.ok(E.bimWsTabs(st, 'site').includes('cad'));
  st = E.bimWsToggle(st, 'site', 'civil', false);
  assert.ok(!E.bimWsTabs(st, 'site').includes('civil'));
  assert.equal(E.bimWsToggle(st, 'all', 'cad'), st);
  const back = E.bimWsParse(JSON.stringify(st));
  assert.deepEqual(back.own.site.tabs, st.own.site.tabs);
  const bad = E.bimWsParse('{"cur":"nope","own":{"all":{"tabs":["x"]},"x":{},"issue":{"tabs":[1,"cad"],"ui":{"props":"yes","nav":false}}}}');
  assert.equal(bad.cur, 'all');
  assert.deepEqual(Object.keys(bad.own), ['issue']);
  assert.deepEqual(bad.own.issue, { tabs: ['cad'], ui: { nav: false } });
  assert.deepEqual(E.bimWsParse('not json'), { cur: 'all', own: {} });
});
