// V402 (docs/work-orders/v402/SPEC.md), Claude's part: Ctrl+A, the card under the numbers, sizes and storeys in the project's unit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine(), A = E.A3D;
document.getElementById = () => null; document.querySelector = () => null; document.querySelectorAll = () => [];   /* an empty page */
const unit = (k) => { E.A3D_UNITS.key = k; };
const solid = (id, more = {}) => ({ id, t: 'solid', name: id, pos: [0, 0, 0], layer: A.activeLayer, ...more });
const key = (k, m = {}) => ({ key: k, ctrlKey: true, metaKey: false, shiftKey: false, altKey: false, ...m });
const none = () => { A.sel = null; A.sel2 = null; A.selSet = []; };

test('a type that states its size states it in feet; any other figure stays', () => {
  const f = E.bimUnNamed;
  assert.equal(f('Generic - 200mm', [0.2], 'ft-in'), 'Generic - 7 7/8"');
  assert.equal(f('Generic - 200mm', [0.2], 'm'), 'Generic - 200mm');
  assert.equal(f('Generic - 200mm', [0.2], 'ft'), 'Generic - 0.66 ft');
  assert.equal(f('203mm', [0.2032], 'ft-in'), '8"', 'the size itself, not the name\'s rounding of it');
  assert.equal(f('1200 x 1200 x 400mm', [1.2, 1.2, 0.4], 'ft-in'), '3\'-11 1/4" x 3\'-11 1/4" x 1\'-3 3/4"');
  assert.equal(f('Fire board 13mm', [0.1], 'ft-in'), 'Fire board 13mm', 'not a size this type has');
  assert.equal(f('Oak', [0.1], 'ft-in'), 'Oak');
});
test('a wall says its type in the project\'s unit', () => {
  const o = solid('w', { bim: { type: 'wall', thickness: 0.2, typeCat: 'wall', typeId: 'wt-gen200' } }); A.objs = [o]; E.bimEnsureTypes();
  unit('ft-in'); assert.equal(E.bimObjTypeLabel(o), 'Walls : Generic - 7 7/8"'); assert.equal(E.bimTypeNameOf(o), 'Generic - 200mm', 'what is kept does not change');
  unit('m'); assert.equal(E.bimObjTypeLabel(o), 'Walls : Generic - 200mm');
});
test('the uses of a project in feet have storeys in round feet, and follow the unit until something is drawn', () => {
  const h = () => E.bimUsageById('use-res').ftf;
  A.objs = []; delete A.types.usage; unit('m'); assert.equal(h(), 3.1);
  unit('ft-in'); E.bimUsageUnits(); assert.equal(h(), 3.048); assert.equal(E.bimUnText(h(), 'ft-in'), '10\'-0"');
  unit('m'); E.bimUsageUnits(); assert.equal(h(), 3.1);
  E.bimUsageById('use-off').ftf = 4; unit('ft'); E.bimUsageUnits(); assert.equal(E.bimUsageById('use-off').ftf, 4, 'one a person set stays'); assert.equal(h(), 3.048);
  A.objs = [solid('a')]; unit('m'); E.bimUsageUnits(); assert.equal(h(), 3.048, 'a drawn design keeps its heights');
  delete A.types.usage; A.objs = [];
});
test('a new storey is 3 m, or 10 feet', () => {
  A.objs = []; const add = () => { E.addLevel(); return A.levels[A.levels.length - 1].height; };
  unit('m'); assert.equal(add(), 3); unit('ft-in'); assert.equal(add(), 3.048); unit('m');
});
test('Ctrl+A takes what is seen and may be chosen', () => {
  A.objs = [solid('a'), solid('b'), solid('near', { context: true }), solid('gone')]; E.A3D_HID.ids = { gone: 1 }; E.A3D_HID.n = 1; none();
  assert.equal(E.bimSmEvery(key('a')), true); assert.deepEqual([...A.selSet], ['a', 'b']); assert.equal(A.sel, 'a');
  none(); assert.equal(E.bimSmEvery(key('A', { ctrlKey: false, metaKey: true })), true); assert.equal(A.selSet.length, 2);
  E.A3D_HID.ids = {}; E.A3D_HID.n = 0;
});
test('Ctrl+A leaves the choice alone while something is drawn, and other keys are not its', () => {
  A.objs = [solid('a')]; none(); A.sk = { tool: 'wall', pts: [] };
  assert.equal(E.bimSmEvery(key('a')), true, 'the key is still taken: the page\'s text is not chosen'); assert.equal(A.selSet.length, 0); A.sk = null;
  for (const k of [key('a', { ctrlKey: false }), key('a', { shiftKey: true }), key('a', { altKey: true }), key('b')]) assert.equal(E.bimSmEvery(k), false);
  assert.equal(A.selSet.length, 0);
});
test('a card starts under the numbers only where the two would meet', () => {
  const n = { left: 306, right: 700, top: 62, bottom: 102, width: 394, height: 40 }, f = E.bimPbTop;
  assert.equal(f(48, 500, 300, n), 108); assert.equal(f(48, 720, 300, n), 48, 'beside them'); assert.equal(f(48, 20, 280, n), 48);
  assert.equal(f(110, 500, 300, n), 110, 'already under them'); assert.equal(f(48, 500, 300, null), 48); assert.equal(f(48, 500, 300, { ...n, width: 0, height: 0 }), 48, 'no numbers yet');
});
test('the first storey of a new project is 10 feet in feet, 3 m in metres; one a person set stays', () => {
  const f = E.bimLevelsFirst, L = () => [{ height: 3 }, { height: 4.2 }];
  assert.deepEqual(JSON.parse(JSON.stringify(f(L(), true))), [{ height: 3.048 }, { height: 4.2 }]); assert.deepEqual(JSON.parse(JSON.stringify(f(f(L(), true), false))), L());
  A.objs = []; A.levels = [{ id: 'lvl-0', name: 'Level 0', elev: 0, height: 3, buildingId: 'bldg-0' }]; unit('ft-in'); E.bimUsageUnits(); assert.equal(A.levels[0].height, 3.048); unit('m'); E.bimUsageUnits(); assert.equal(A.levels[0].height, 3);
});
