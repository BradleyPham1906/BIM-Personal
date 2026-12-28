// V413: the Layers panel is one list, with one pick; an object's row has a layer's controls (layer-pick.js, object-rows.js).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();
/* a page with no panel on it: the lists' redraw is the browser check's (the stand-in's never-ending children do not suit it) */
globalThis.document = { querySelector: () => null, querySelectorAll: () => [], getElementById: () => null, body: { classList: { contains: () => false, toggle() {}, add() {}, remove() {} } } };
const S = E.A3D, P = E.A3D_LY;
const obj = (id) => S.objs.find((o) => o.id === id);
beforeEach(() => {
  S.layers = [{ id: 'L0', name: '0', color: '#ffffff', visible: true }, { id: 'LA', name: 'Walls', color: '#c0a377', visible: true }];
  S.activeLayer = 'L0';
  S.objs = [
    { id: 'b1', t: 'box', name: 'Tree', layer: 'LA', pos: [0, 0, 0], col: '#84b98c', w: 1, h: 1, d: 1 },
    { id: 's1', t: 'sketch', name: 'Line', layer: 'LA', pos: [0, 0, 0], pts: [[0, 0], [1, 0]], y: 0 },
  ];
  S.sel = null; S.sel2 = null; S.selSet = [];
  P.sel = null; P.rsel = null; P.filter = '';
});

test('nothing pressed, nothing picked: the current layer is not lit, and Delete takes nothing', () => {
  assert.equal(E.bimLyPicked(), null);
  assert.equal(E.bimLyDeletePicked(), false);
  assert.equal(S.layers.length, 2);
  assert.equal(S.objs.length, 2);
});

test('a layer pressed lets go of the object, and an object pressed lets go of the layer', () => {
  E.bimLyPickObj('b1');
  assert.deepEqual(JSON.parse(JSON.stringify(E.bimLyPicked())), { t: 'obj', ids: ['b1'] });
  E.bimLyPickLayer('LA');
  assert.equal(S.sel, null);
  assert.deepEqual(JSON.parse(JSON.stringify(E.bimLyPicked())), { t: 'layer', id: 'LA' });
  E.bimLyPickObj('b1');
  assert.equal(E.bimLyPickedLayer(), null);
});

test('an object chosen in the drawing after a layer was pressed is the pick', () => {
  E.bimLyPickLayer('LA');
  S.sel = 'b1'; S.selSet = ['b1'];
  assert.equal(E.bimLyPicked().t, 'obj');
  assert.equal(E.bimLyActLayer().id, 'LA');
});

test('Delete takes the object picked and leaves its layer', () => {
  E.bimLyPickObj('b1');
  E.bimLyDeletePicked();
  assert.equal(obj('b1'), undefined);
  assert.equal(S.layers.length, 2);
});

test('Delete takes the layer picked once it is empty, and never its objects', () => {
  E.bimLyPickLayer('LA');
  E.bimLyDeletePicked();
  assert.equal(S.layers.length, 2, 'a layer with objects on it stays');
  assert.equal(S.objs.length, 2);
  S.objs = [];
  E.bimLyDeletePicked();
  assert.deepEqual(Array.from(S.layers, (l) => l.id), ['L0']);
});

test('an object hidden by its eye is not shown, not picked, leaves the selection, and undo brings it back', () => {
  E.bimLyPickObj('b1');
  assert.equal(E.bimObjSetShown('b1', false), true);
  assert.equal(E.bimLayerShown(obj('b1')), false);
  assert.equal(E.bimLayerPickable(obj('b1')), false);
  assert.equal(E.bimLayerShown(obj('s1')), true, 'the rest of its layer stays');
  assert.equal(S.sel, null);
  assert.match(E.bimLayerPickRefusal(obj('b1')), /is hidden/);
  E.doUndo();
  assert.equal(E.bimLayerShown(obj('b1')), true);
  E.bimObjSetShown('b1', false);
  E.bimObjSetShown('b1', true);
  assert.equal('off' in obj('b1'), false);
});

test('the eye also brings back what the right-click menu hid', () => {
  E.A3D_HID.ids.b1 = 1; E.A3D_HID.n = 1;
  assert.equal(E.bimObjIsOff(obj('b1')), true);
  E.bimObjSetShown('b1', true);
  assert.equal(E.A3D_HID.n, 0);
  assert.equal(E.bimLayerShown(obj('b1')), true);
});

test('a colour is the object\'s own: a line\'s in o.color, a solid\'s in o.col; a bad one is refused', () => {
  E.bimObjSetColour('b1', '#FF0000');
  E.bimObjSetColour('s1', '#00ff00');
  assert.equal(obj('b1').col, '#ff0000');
  assert.equal(obj('s1').color, '#00ff00');
  assert.equal(E.bimLayerLook(obj('s1')).color, '#00ff00');
  assert.equal(E.bimObjSetColour('b1', 'red'), false);
  assert.equal(S.layers[1].color, '#c0a377');
});

test('a rename keeps a name: an empty one changes nothing', () => {
  assert.equal(E.bimObjRename('b1', '  '), false);
  assert.equal(E.bimObjRename('b1', ' Oak '), true);
  assert.equal(obj('b1').name, 'Oak');
});

test('the list has no Analysis or Data group; an object\'s row carries colour, eye and lock', () => {
  P.open = { LA: true };
  const h = E.bimLayersPanelHtml();
  assert.doesNotMatch(h, /data-lysec=|a3d-lyhint/);
  for (const a of ['data-lyocol="b1"', 'data-lyoon="b1"', 'data-lypin="b1"']) assert.ok(h.includes(a), a);
  assert.doesNotMatch(h, /a3d-lyrow[^"]* sel/);
});
