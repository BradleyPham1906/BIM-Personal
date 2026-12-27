// V393 (docs/work-orders/v393/SPEC.md): Zoom to fit, and the handles, keep clear of the Properties panel, which floats over the drawing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine(), box = (left, top, width, height) => ({ left, top, right: left + width, bottom: top + height, width, height });
let on = {}; document.getElementById = () => null; document.querySelectorAll = () => []; document.querySelector = (s) => (on[s] ? { getBoundingClientRect: () => on[s] } : null); window.getComputedStyle = globalThis.getComputedStyle = () => ({ display: 'block', visibility: 'visible', opacity: '1' });
const view = (W, H, L) => { E.el.cv = { width: W, height: H, clientWidth: W, clientHeight: H, getBoundingClientRect: () => box(296, 52, W, H) }; on = L; const s = E.bimSafeViewRect(); return [s.x, s.y, s.w, s.h]; };
test('nothing over it: all of it', () => { assert.deepEqual(view(1144, 818, {}), [0, 0, 1144, 818]); });
test('the panel at the right, as near the top and the foot as the side: only its side is lost', () => { assert.deepEqual(view(1144, 818, { '#a3d-right': box(1150, 62, 280, 798) }), [0, 0, 854, 818]); });
test('shut, it is off the page and counts for nothing', () => { assert.deepEqual(view(1144, 818, { '#a3d-right': box(1440, 62, 280, 798) }), [0, 0, 1144, 818]); });
test('on a phone the sheet covers nearly all: as if it were not there, said once', () => {
  const was = console.warn; let n = 0; console.warn = () => { n++; }; try { const L = { '#a3d-right': box(296, 90, 390, 500) }; assert.deepEqual(view(390, 540, L), [0, 0, 390, 540]); view(390, 540, L); view(390, 540, L); } finally { console.warn = was; } assert.equal(n, 1);
});
test('a bar at the foot still takes from the foot', () => { assert.deepEqual(view(1144, 818, { '#a3d-navgrp': box(500, 800, 600, 50) }), [0, 0, 1144, 748]); });
