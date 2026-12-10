/* V220 WO-05: the ponds' water in the rendered view (src/js/engine/render/water-layer.js). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();
/* a 4 x 3 grid with one pond of two cells, filled to 10.5 m */
function rain() {
  const nx = 4, nz = 3, N = nx * nz;
  const pid = new Int32Array(N), ok = new Uint8Array(N).fill(1), F = new Float64Array(N).fill(10);
  pid[5] = 1; pid[6] = 1; F[5] = 10.5; F[6] = 10.5;
  return { terrain: 't1', name: 'Ground', x0: 0, z0: 0, cell: 2, nx, nz, pid, ok, F, ponds: [{ volume: 1 }], pondVolume: 1, stamp: 's1' };
}

test('two triangles a pond cell, at the filled level, see-through, brighter at a grazing look', () => {
  const R = rain();
  const above = X.bimWtrArrays(R, [3, 500, 3]), low = X.bimWtrArrays(R, [3, 10.6, 400]);
  assert.equal(above.cells, 2);
  const t = above.arr.tr;
  assert.equal(t.n, 12);
  for (let i = 1; i < t.pos.length; i += 3) assert.ok(Math.abs(t.pos[i] - 10.515) < 1e-4, 'level ' + t.pos[i]);
  /* the first cell (i 1, j 1) spans x 2..4, z 2..4 */
  assert.equal(t.pos[0], 2); assert.equal(t.pos[2], 2);
  const a1 = above.arr.tr.col[3], a2 = low.arr.tr.col[3];
  assert.ok(a1 > 0.6 && a1 < 0.7, 'from above ' + a1);
  assert.ok(a2 > a1 && a2 <= 0.95, 'grazing ' + a2);
  assert.ok(low.arr.tr.col[0] > above.arr.tr.col[0], 'the sky shows more at a grazing look');
});

test('no rain, or the layer off: no item; on: one item that follows the run', () => {
  const items = [], view = { V: { eye: [0, 50, 0] } };
  X.A3D_SIM.rain = null;
  X.A3D_WTR.on = true;
  X.bimWtrItems(items, view);
  assert.equal(items.length, 0);
  X.A3D_SIM.rain = rain();
  X.A3D_WTR.on = false;
  X.bimWtrItems(items, view);
  assert.equal(items.length, 0);
  X.A3D_WTR.on = true;
  X.bimWtrItems(items, view);
  assert.equal(items.length, 1);
  assert.equal(items[0].key, 'wtr');
  assert.ok(items[0].sig.indexOf('s1:t1:s:') === 0, items[0].sig);
  assert.equal(X.bimWtrBuild(items[0]).tr.n, 12);
  X.A3D_WTR.on = false; X.A3D_SIM.rain = null;
});

test('the moving surface stays finite and moves; still water is flat', () => {
  X.A3D_WTR.field = null; X.A3D_WTR.tick = 0;
  for (let i = 0; i < 40; i++) assert.equal(X.bimWtrAdvance(), true);
  const h = X.A3D_WTR.field.h;
  assert.ok(h.every(Number.isFinite));
  assert.ok(h.some((x) => Math.abs(x) > 1e-6));
  X.A3D_WTR.anim = false;
  const t = X.bimWtrArrays(rain(), [0, 100, 0]).arr.tr;
  assert.ok(Math.abs(t.pos[1] - t.pos[4]) < 1e-9);
  X.A3D_WTR.anim = true;
  const m = X.bimWtrArrays(rain(), [0, 100, 0]).arr.tr;
  let moved = false;
  for (let i = 1; i < m.pos.length; i += 3) if (Math.abs(m.pos[i] - 10.515) > 1e-6) moved = true;
  assert.ok(moved, 'the wave lifts some corners');
  X.A3D_WTR.anim = false; X.A3D_WTR.field = null;
});
