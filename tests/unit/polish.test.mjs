/* polish.test.mjs -- V417 (docs/work-orders/v417/SPEC.md): the arrows in a length field, shadows past the eye, a storage notice that stands under a message. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();

test('an arrow steps a length to the next inch, or the next hundredth of a metre', () => {
  const was = E.A3D_UNITS.key;
  try {
    E.A3D_UNITS.key = 'ft';
    assert.equal(E.bimUnFeet(), true);
    const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' is not ' + b);
    near(E.bimUnStep(0.0254 * 10, true, false), 0.2794);
    near(E.bimUnStep(0.26, false, false), 0.254);   /* between two inches: down to the one under it */
    near(E.bimUnStep(0.3048, true, true), 0.6096);
    E.A3D_UNITS.key = 'm';
    assert.equal(E.bimUnFeet(), false);
    assert.equal(E.bimUnStep(3, true, false), 3.01);
    assert.equal(E.bimUnStep(3, false, true), 2.9);
    assert.equal(E.bimUnStep(3.04, true, true), 3.1);
  } finally { E.A3D_UNITS.key = was; }
});

test('a shadow that reaches behind the eye is cut at the near plane, not smeared', () => {
  const V = { eye: [0, 10, 0], r: [1, 0, 0], u: [0, 1, 0], d: [0, 0, 1] };   /* looking along -z */
  const flat = E.A3D.flat; E.A3D.flat = false;
  try {
    assert.equal(E.bimShadowNear([[0, 0, 5], [1, 0, 6], [2, 0, 5]], V, 800, 600), null);
    assert.equal(E.bimShadowNear([[-5, 0, -20], [5, 0, -20], [0, 0, 20]], V, 800, 600).length, 4);
    assert.equal(E.bimShadowNear([[-5, 0, -20], [5, 0, -20], [0, 0, -30]], V, 800, 600).length, 3);
  } finally { E.A3D.flat = flat; }
});
