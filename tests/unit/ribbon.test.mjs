// V318: the one ribbon (ui/ribbon.js): the app's tabs as its model, small tools stacked in threes
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();

test('the app\'s tabs become the ribbon\'s model: tabs, panels, large and small tools with labels, icons and what is not built', () => {
  const M = E.bimRibModel([{ id: 'arch', name: 'Architecture', panels: [{ t: 'Build', big: [{ act: 'bim:wall', label: 'Wall' }, { act: 'bim:door' }], small: ['bim:roof', 'bim:truss'] }] }],
    (a) => a.slice(4).toUpperCase(), (a) => '<svg>' + a + '</svg>', (a) => a === 'bim:truss');
  assert.equal(M[0].name, 'Architecture');
  assert.deepEqual(M[0].panels[0].big.map((t) => [t.id, t.label]), [['bim:wall', 'Wall'], ['bim:door', 'DOOR']]);
  assert.deepEqual(M[0].panels[0].small.map((t) => [t.label, t.off]), [['ROOF', false], ['TRUSS', true]]);
  assert.equal(M[0].panels[0].small[0].icon, '<svg>bim:roof</svg>');
});
test('small tools stack in threes, as Revit stacks them', () => {
  assert.deepEqual(E.bimRibStacks([1, 2, 3, 4, 5]), [[1, 2, 3], [4, 5]]);
  assert.deepEqual(E.bimRibStacks([]), []);
});
test('tools a BIM group keeps under its arrow drop down from their panel; a panel with none has no such button', () => {
  const t = (id) => ({ id, label: id, icon: '' }), M = [{ id: 'a', name: 'A', panels: [{ title: 'Room & Area', big: [t('one')], small: [], more: [t('w1'), t('w2'), t('w3'), t('w4')] }, { title: 'Datum', big: [], small: [t('two')] }] }];
  const h = E.bimRibHtml(M, 'a', 'data-ribbim', ''), [room, datum] = h.split('</section>');
  const more = room.slice(room.indexOf('a3d-rib-more'));
  assert.ok(room.includes('data-ribdrop="Room &amp; Area: more"') && more.includes('title="More Room &amp; Area tools"'));
  assert.deepEqual([...more.matchAll(/data-ribbim="(\w+)"/g)].map((m) => m[1]), ['w1', 'w2', 'w3', 'w4']);
  assert.equal(more.split('class="a3d-rib-stack"').length - 1, 2);
  assert.ok(!datum.includes('data-ribdrop'));
});
test('the real tab definitions make a ribbon with Revit\'s first tab', () => {
  const M = E.bimRibModel(E.A3DR_TABS, E.a3drLabel, E.a3drIcon, E.a3drIsUnimpl);
  assert.equal(M[0].name, 'Architecture');
  assert.ok(M[0].panels.some((p) => p.title === 'Build' && p.big.some((t) => t.id === 'bim:wall')));
});

// V323: BimCraft's tools left out of its Revit-style ribbon are added to it, by place; none is lost
test('a left-out tool goes to its tab and panel by its attribute; an unknown one to Add-Ins', () => {
  assert.deepEqual(E.bimRibPlace({ 'data-xr-enter': '' }), ['view', 'Presentation']);
  assert.deepEqual(E.bimRibPlace({ 'data-toggle': 'walk' }), ['view', 'Presentation']);
  assert.deepEqual(E.bimRibPlace({ 'data-toggle': 'section' }), ['view', '3D Views']);
  assert.deepEqual(E.bimRibPlace({ 'data-usd-export': '' }), ['insert', 'Export']);
  assert.deepEqual(E.bimRibPlace({ 'data-act': 'paste-in-place' }), ['modify', 'Clipboard']);
  assert.deepEqual(E.bimRibPlace({ 'data-ws-command': 'save', 'data-ws-block': 'titlebar' }), ['insert', 'BIM File']);
  assert.deepEqual(E.bimRibPlace({ 'data-addon-tool': 'print3d:stage' }), ['add-ins', 'Add-Ins']);
  assert.deepEqual(E.bimRibPlace({ 'data-something-new': '' }), ['add-ins', 'Add-Ins']);
});

test('a tool\'s words lose their shortcut, which is kept for its tip', () => {
  assert.deepEqual(E.bimRibLabel('Cut Ctrl+X', 'Ctrl+X'), { label: 'Cut', key: 'Ctrl+X' });
  assert.deepEqual(E.bimRibLabel('Delete Delete', 'Delete'), { label: 'Delete', key: 'Delete' });
  assert.deepEqual(E.bimRibLabel(' Point  cloud ', ''), { label: 'Point cloud', key: '' });
});
