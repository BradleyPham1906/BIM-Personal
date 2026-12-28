import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

/* V412: Building drawn smaller where it has less than the width its own Properties need */
const E = loadEngine();
test('V412: Building in half of the drawing keeps the width it needs', () => {
  for (const w of [407, 640, 700, 760]) { const k = E.bimBffScale(w, true); assert.ok(k < 1); assert.ok(w / k > 760, `${w} px gives its page ${w / k}`); }
});
test('V412: with the width, on a phone or tablet, or with none yet, it is drawn as it is', () => {
  assert.equal(E.bimBffScale(764, true), 1); assert.equal(E.bimBffScale(1285, true), 1);
  assert.equal(E.bimBffScale(390, false), 1); assert.equal(E.bimBffScale(0, true), 1);
});
