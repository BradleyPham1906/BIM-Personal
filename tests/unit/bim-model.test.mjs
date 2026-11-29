// V311 (B1): the building as BimCraft's IFC model in the project (bim/bim-model.js): what is kept, its look, its geometry
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();
const IFC = 'ISO-10303-21;\nHEADER;\nENDSEC;\nDATA;\nENDSEC;\nEND-ISO-10303-21;\n';

test('a kept building is IFC text with a name; anything else is not', () => {
  assert.ok(E.bimBldValid({ ifc: IFC, name: 'House', rev: 1 }));
  assert.ok(!E.bimBldValid({ ifc: 'not ifc', name: 'House' }));
  assert.ok(!E.bimBldValid({ ifc: IFC }));
  assert.ok(!E.bimBldValid(null));
});
test('each change is one more revision, keeping the name unless a new one is given', () => {
  const a = E.bimBldNext(null, IFC, 'House');
  assert.deepEqual(a, { ifc: IFC, name: 'House', rev: 1 });
  const b = E.bimBldNext(a, IFC + ' ', '');
  assert.equal(b.rev, 2);
  assert.equal(b.name, 'House');
  assert.equal(E.bimBldNext(b, IFC, 'Annex').name, 'Annex');
});
test('the look by IFC class: walls solid, windows see-through, an unknown class grey', () => {
  assert.deepEqual(E.bimBldLook('IfcWall'), { col: '#d8d4cc', opacity: 1 });
  assert.equal(E.bimBldLook('IfcWindow').opacity, 0.45);
  assert.deepEqual(E.bimBldLook('IfcFlowTerminal'), { col: '#cfcac0', opacity: 1 });
});
test('triangles in viewer metres come back to the app by taking the coordination shift away', () => {
  const r = E.bimBldPart([-5.075, -1.2192, 0, 5.075, -1.2192, 0, 5.075, 1.2192, -0.15], [-5.075, -1.2192, 0]);
  assert.deepEqual(r.idx, [0, 1, 2]);
  assert.deepEqual(r.pos.map((v) => Math.round(v * 1000) / 1000), [0, 0, 0, 10.15, 0, 0, 10.15, 2.438, -0.15]);
  assert.deepEqual(E.bimBldShift([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 2, 3, 4, 1]), [2, 3, 4]);
  assert.deepEqual(E.bimBldShift(null), [0, 0, 0]);
});
