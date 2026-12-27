import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();
const rows = [
  ['takeoff', 'File', 'cmd:new', 'New', 'New takeoff'],
  ['takeoff', 'Takeoff', 'tool:count', 'Count', 'Count items'],
  ['takeoff', 'Takeoff', 'tool:area', 'Area', 'Area outline'],
  ['takeoff', 'Export', 'cmd:xlsx', 'Export XLSX', 'Write the takeoff'],
  ['takeoff', 'Takeoff', 'tool:count', 'Count', 'Count items'],
  ['cad', 'Draw', 'cmd:LINE', 'Line', 'Line']
];

test('V349c: a sister app\'s groups for a stage, named by view, without its file and edit menus, each tool once', () => {
  const p = E.bimWsrCraftPanels(rows, 'takeoff', 'Quantities', false);
  assert.deepEqual(p.map((x) => x.title), ['Quantities: Takeoff', 'Quantities: Export']);
  assert.equal(p[0].small.length, 2);
  assert.deepEqual(p[0].small[0], { id: 'takeoff|tool:count', label: 'Count', title: 'Count items', attr: 'data-ribcraft', off: false });
});

test('V349c: Finalize and export keeps only what writes something out', () => {
  const p = E.bimWsrCraftPanels(rows, 'takeoff', 'Quantities', true);
  assert.deepEqual(p.map((x) => x.title), ['Quantities: Export']);
  assert.deepEqual(p[0].small.map((t) => t.label), ['Export XLSX']);
  const own = E.bimWsrOwnPanels({ panels: [{ title: 'Settings', small: [{ id: 'bim:units' }] }, { title: 'Export', small: [{ id: 'm:exportpdf' }] }] }, true);
  assert.deepEqual(own.map((x) => x.title), ['Export']);
  assert.equal(own[0].small[0].attr, 'data-ribact');
});

test('V349c: one tab per workspace; the chosen one holds its tabs\' panels in the ribbon\'s order', () => {
  const list = [{ id: 'all', tabs: null }, { id: 'price', name: 'Report and price', tabs: ['takeoff', 'a3dannotate'] }, { id: 'issue', name: 'Issue', tabs: ['cad'] }];
  const full = [{ id: 'a3dannotate', name: 'Annotate', panels: [{ title: 'Text', small: [{ id: 'bim:text', label: 'Text' }] }] },
    { id: 'cad', name: 'CAD', craft: {}, panels: [] }, { id: 'takeoff', name: 'Takeoff', craft: {}, panels: [] }];
  const m = E.bimWsrModel(list, full, rows, 'price', (t) => ({ takeoff: 'Quantities', cad: '2D drawing' })[t]);
  assert.deepEqual(m.map((t) => t.id), ['ws:price', 'ws:issue']);
  assert.deepEqual(m[0].panels.map((p) => p.title), ['Text', 'Quantities: Takeoff', 'Quantities: Export']);
  assert.deepEqual(m[1].panels, []);
  // a tab the person added to the workspace, or took away, is in its tab as in its menu; with every one taken away, its own set
  const mine = (tabs) => E.bimWsrModel(list, full, rows, 'price', (t) => ({ takeoff: 'Quantities', cad: '2D drawing' })[t], tabs)[0].panels.map((p) => p.title);
  assert.deepEqual(mine(['takeoff', 'a3dannotate', 'cad']), ['Text', '2D drawing: Draw', 'Quantities: Takeoff', 'Quantities: Export']);
  assert.deepEqual(mine(['a3dannotate']), ['Text']);
  assert.deepEqual(mine([]), ['Text', 'Quantities: Takeoff', 'Quantities: Export']);
});
