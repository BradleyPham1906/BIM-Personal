// V309: BIMCRAFT, BimCraft's whole browser edition in a frame (bim/bimcraft-app.js): its address, the handoff id and record
import { test } from 'node:test';
import assert from 'node:assert';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();

test('the edition opens only over http(s), under the runtime, with the handoff id', () => {
  assert.strictEqual(E.bimCraftAppUrl('file:', 'https://x/runtime/', ''), null);
  assert.strictEqual(E.bimCraftAppUrl('http:', 'http://h/runtime/', ''), 'http://h/runtime/bimcraft-app/0.11.0/index.html');
  assert.strictEqual(E.bimCraftAppUrl('https:', 'https://h/r/', 'abc'), 'https://h/r/bimcraft-app/0.11.0/index.html?handoff=abc');
});
test('the handoff id is a version-4 UUID that handoff.js accepts', () => {
  const id = E.bimCraftAppId([255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255]);
  assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.strictEqual(E.bimCraftAppId(new Array(16).fill(0)), '00000000-0000-4000-8000-000000000000');
});
test('the record is what takeHandoff reads, and only IFC downloads are caught', () => {
  const r = E.bimCraftAppRecord({ n: 1 }, 'm.ifc', 5);
  assert.deepStrictEqual(r, { file: { n: 1 }, name: 'm.ifc', from: 'bim-personal', at: 5, meta: {} });
  assert.ok(E.bimCraftAppIsIfc('A.IFC') && !E.bimCraftAppIsIfc('plan.pdf') && !E.bimCraftAppIsIfc(''));
});
