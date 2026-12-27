/* V408's work-order tests (docs/work-orders/v408/SPEC.md): All tools, seven tabs.
   Expected values are worked by hand from the spec. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();

test('WO-01 bimAtPanels: panels of one name become one, and no tool is drawn twice', () => {
  const r = X.bimAtPanels([{ t: 'Datum', small: ['bim:level', 'bim:grid'] }, { t: 'Build', big: [{ act: 'bim:wall', label: 'Wall' }], small: ['bim:column'] },
    { t: 'Datum', small: ['bim:grid', 'bim:level'] }, { t: 'Structure', small: ['bim:column', 'bim:beam', 'bim:wall'] }]);
  assert.deepEqual(r, [{ t: 'Datum', big: [], small: ['bim:level', 'bim:grid'] }, { t: 'Build', big: [{ act: 'bim:wall', label: 'Wall' }], small: ['bim:column'] },
    { t: 'Structure', big: [], small: ['bim:beam'] }]);
});
test('WO-01 bimAtPanels: a panel left with nothing goes, and what was given is not changed', () => {
  const P = [{ t: 'A', small: ['x'] }, { t: 'B', small: ['x'] }, { t: 'A', small: ['y'] }];
  assert.deepEqual(X.bimAtPanels(P), [{ t: 'A', big: [], small: ['x', 'y'] }]);
  assert.deepEqual(P, [{ t: 'A', small: ['x'] }, { t: 'B', small: ['x'] }, { t: 'A', small: ['y'] }]);
});
const TABS = [{ id: 'arch', name: 'Architecture', panels: [{ t: 'Build', small: ['bim:wall'] }] }, { id: 'struct', name: 'Structure', panels: [{ t: 'Structure', small: ['bim:wall', 'bim:beam'] }] },
  { id: 'a3dview', name: 'View', panels: [{ t: 'Create', small: ['v:top'] }] },
  { id: 'cad', name: '2D drawing', craft: 'drawing', panels: [{ t: 'Draw', small: ['craft:cad:line'] }] }, { id: 'parts', name: 'Parts', craft: 'parts', panels: [{ t: 'Sketch', small: ['craft:parts:sketch'] }] }];
const MAP = [['build', 'Build', ['arch', 'struct']], ['mep', 'Services', ['nothere']], ['view', 'View', ['a3dview']]];
test('WO-02 bimAtTabs: tabs gathered as the map says, in its order; one with nothing in it is not shown', () => {
  const r = X.bimAtTabs(TABS, MAP, 'own');
  assert.deepEqual(r.map((t) => t.name), ['Build', 'View']);
  assert.deepEqual(r[0], { id: 'build', name: 'Build', panels: [{ t: 'Build', big: [], small: ['bim:wall'] }, { t: 'Structure', big: [], small: ['bim:beam'] }] });
});
test('WO-02 bimAtTabs: a sister app\'s tab only while its view is open, last, and marked', () => {
  const r = X.bimAtTabs(TABS, MAP, 'drawing');
  assert.deepEqual(r.map((t) => t.id), ['build', 'view', 'cad']);
  assert.equal(r[2].now, true); assert.equal(r[0].now, undefined);
  assert.deepEqual(r[2].panels, TABS[3].panels);
});

/* ---- the real tools ---- */
const acts = (T) => { const o = []; T.forEach((t) => t.panels.forEach((p) => { (p.big || []).forEach((b) => { o.push(b.act); (b.menu || []).forEach((m) => o.push(m[0])); }); (p.small || []).forEach((a) => o.push(a)); })); return o; };
test('seven tabs, and every tool that works is in one of them, once a tab', () => {
  const T = X.bimAtTools(), have = new Set();
  assert.deepEqual(T.map((t) => t.name), ['Build', 'Draw', 'Modify', 'Annotate', 'Site', 'View', 'Project']);
  T.forEach((t) => { const L = []; t.panels.forEach((p) => { p.big.forEach((b) => L.push(b.act)); L.push(...p.small); }); assert.equal(new Set(L).size, L.length, t.name); L.forEach((a) => have.add(a)); });
  for (const a of acts(X.A3DR_TABS)) assert.equal(have.has(a), !X.a3drIsUnimpl(a), a);
});
test('each tab of before is in the map, and leads to its new one', () => {
  X.A3DR_TABS.forEach((t) => assert.notEqual(X.bimAtOf(t.id), t.id, t.id));
  assert.equal(X.bimAtOf('struct'), 'build'); assert.equal(X.bimAtOf('build'), 'build'); assert.equal(X.bimAtOf('civil'), 'civil');
});
test('a tab an add-on registers has a place of its own; a sister app\'s stands last while it is open', () => {
  X.A3DR_TABS.push({ id: 'mine', name: 'Mine', panels: [{ t: 'One', small: ['box'] }] });
  try { assert.deepEqual(X.bimAtTools().map((t) => t.id).slice(7), ['mine']); assert.deepEqual(X.bimAtTools({ id: 'civil', name: 'Civil', panels: [] }).map((t) => t.id).slice(7), ['mine', 'civil']); } finally { X.A3DR_TABS.pop(); }
});

test('Find: a tool that is not built yet is named as such, last, and does not run', () => {
  const X = loadEngine(), all = X.bimCmdCatalog(), soon = all.filter((c) => c.soon), plain = (s) => s.toUpperCase().replace(/[^A-Z0-9]+/g, '');
  assert.ok(soon.length > 0); assert.ok(soon.every((c) => X.a3drIsUnimpl(c.act) && !all.some((d) => !d.soon && plain(d.name) === plain(c.name))));
  for (const c of soon) { const r = X.bimCmdSearch(c.name, 0), i = r.findIndex((d) => d.id === c.id); assert.equal(r[i].off, 'not built yet'); assert.ok(r.slice(i).every((d) => d.off === 'not built yet'), c.name); assert.equal(X.bimCmdRun(c.id), false); }
  assert.ok(X.bimCmdSearch('wall', 0).every((d) => d.off !== 'not built yet'));
});
