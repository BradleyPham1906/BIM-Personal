// V404 (docs/work-orders/v404/SPEC.md): over the lists the clean screen is drawn from: each thing stands in its one zone, nothing the build before had is
// lost, and one name is one thing.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine(), before = JSON.parse(fs.readFileSync(new URL('../fixtures/data/v404_before.json', import.meta.url), 'utf8')).ids;
const shell = fs.readFileSync(new URL('../../src/js/shell/shell.js', import.meta.url), 'utf8');
const cad = new Function('return [' + shell.slice(shell.indexOf('var CADCMDS=[') + 13, shell.indexOf('\n  ];', shell.indexOf('var CADCMDS=['))) + ']')();
globalThis.window.__wsRegistry = cad.map((c) => ({ name: c[0], aliases: c[1], cad: c[2], desc: c[3] }));
const list = E.bimCmdCatalog(), all = list.flatMap((c) => c.ribbon ? [c.id, 'act:' + c.ribbon] : [c.id]), Z = E.bimCsZones();

test('each thing stands in its own zone, or behind a second door with a reason', () => {
  assert.deepEqual(E.bimPlAudit(Z, E.BIM_PLACES, E.BIM_PL_TWICE), { away: [], again: [] });
});
test('nothing of the build before is lost', () => {
  assert.equal(before.length, 98);
  assert.deepEqual(E.bimPlLost(before, Z, all).filter((x) => x !== 'view:sheets'), ['cs:light'], 'light or dark is in Look, one list for both');
  assert.ok(Z.set.includes('rail:appear'));
});
test('the Menu has fifteen entries, and Settings nine', () => {
  assert.deepEqual([Z.menu.length, Z.set.length], [15, 9]);
});
test('one name is one thing, and a thing has one name', () => {
  const pairs = [...E.BIM_CS_MENU, ...E.BIM_CS_SET].flatMap((g) => g[1]).concat(E.BIM_CS_LEFT, E.BIM_CS_SHOW, Object.values(E.BIM_CS_STEPS).flat(), Object.values(E.BIM_CS_ROLES).flatMap((r) => Object.values(r).flat()));
  const byName = {}, byId = {}; pairs.forEach(([n, id]) => { (byName[n] = byName[n] || new Set()).add(id); (byId[id] = byId[id] || new Set()).add(n); });
  const two = (o) => Object.entries(o).filter((x) => x[1].size > 1).map(([k, v]) => k + ': ' + [...v].join(', '));
  assert.deepEqual(two(byName), []); assert.deepEqual(two(byId), []);
});
test('every row of a place can be found by its name and its old one, and says where it is', () => {
  for (const [q, id] of [['project browser', 'tab:browser'], ['assets', 'tab:assets'], ['library', 'tab:assets'], ['theme', 'rail:appear'], ['civil view', 'view:site'], ['user interface', 'cs:ui']]) assert.ok(E.bimCmdSearch(q, 6).some((r) => r.id === id), q);
  const say = (id) => E.bimPlSay([id], ['Modify \u203a Edit'], E.BIM_CS_STEPS);
  assert.deepEqual(['cmd:WALL', 'cmd:SAVE', 'rail:units', 'tab:layers', 'view:parts', 'cmd:UNDO', 'cmd:TRIM'].map(say), ['Toolbar, Building', 'Menu', 'Settings', 'Left', 'Left, Project, Views', 'Top bar', 'All tools, Modify']);
  assert.equal(E.bimPlOf('cmd:NONE', E.BIM_PLACES), 'all');
  assert.equal(E.bimPlSay(['cmd:NONE'], [], E.BIM_CS_STEPS), '');
});
