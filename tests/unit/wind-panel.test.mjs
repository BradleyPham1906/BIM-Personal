// V221 WO-06: the wind's set-up (analysis/wind-panel.js), and BimCraft's lbm3d.js run on it as the worker runs it
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const LIB = path.join(ROOT, 'runtime/bimcraft-app/0.15.1/assets/apps/bimcraft/0.15.1/addons/roomair/lib/lbm3d.js');
const box = (x0, y0, z0, x1, y1, z1) => ({ v: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
  f: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] });
// a 10 m cube standing at y = 2 (the ground is the lowest building's base)
const CUBE = { id: 'c', t: 'solid', mesh: box(-5, 2, -5, 5, 12, 5) };

test('the plan outline of a mesh is its convex hull', () => {
  const H = E.bimWindHull([[0, 0], [2, 0], [1, 1], [2, 2], [0, 2], [1, 0]]);
  assert.equal(H.length, 4);
  assert.deepEqual(H.map((p) => p.join(',')).sort(), ['0,0', '0,2', '2,0', '2,2']);
});

test('what stands in the wind: solids, not openings, drawings or the ground', () => {
  const B = E.bimWindBlocks([CUBE, { id: 'd', t: 'solid', mesh: box(0, 0, 0, 1, 2, 0.1), bim: { type: 'door' } },
    { id: 't', t: 'terrain', mesh: box(-50, 0, -50, 50, 1, 50) }], 270);
  assert.equal(B.length, 1);
  assert.equal(B[0].id, 'c');
  assert.equal(B[0].y0, 2);
  assert.equal(B[0].y1, 12);
});

test('the set-up: the margins, the cells, the plane and the steps', () => {
  const J = E.bimWindSetup([CUBE], 270, 5, 1.5, 20000, 2);
  assert.ok(!J.error);
  assert.equal(J.ground, 2);
  assert.equal(J.H, 10);
  assert.ok(J.dom.nx * J.dom.ny * J.dom.nz <= 20000);
  // 10 m + (5 + 15) H along the wind, 10 m + 2 x 5 H across, H (1 + 5) up
  assert.ok(Math.abs(J.dom.nx * J.dom.dx - 210) < J.dom.dx + 1e-9);
  assert.ok(Math.abs(J.dom.ny * J.dom.dx - 110) < J.dom.dx + 1e-9);
  assert.ok(Math.abs(J.dom.nz * J.dom.dx - 60) < J.dom.dx + 1e-9);
  assert.equal(J.k, Math.max(0, Math.round(1.5 / J.dom.dx - 0.5)));
  assert.equal(J.steps, Math.ceil(2 * J.dom.nx / 0.1));
  assert.equal(J.scale, 50);
  assert.ok(Math.abs(J.nu - 0.02 / 3) < 1e-12, 'BimCraft\'s tauMin 0.52');
  let n = 0; for (const s of J.solids) n += s;
  assert.ok(n > 0, 'the cube is in the cells');
  assert.equal(E.bimWindSetup([], 270, 5, 1.5).error, 'No buildings or solids to put in the wind');
  assert.ok(E.bimWindSetup([CUBE], 270, 0, 1.5).error);
});

test('the colour runs from calm to 1.5 times the free wind', () => {
  assert.equal(E.bimWindColour(0), E.BIM_WIND.ramp[0]);
  assert.equal(E.bimWindColour(9), E.BIM_WIND.ramp[E.BIM_WIND.ramp.length - 1]);
});

test('BimCraft\'s lbm3d.js, flagged as the worker flags it, stays stable and slows the wind behind the cube', async () => {
  const { Lbm3D, FLAG } = await import(pathToFileURL(LIB).href);
  const J = E.bimWindSetup([CUBE], 270, 5, 1.5, 6000, 2), D = J.dom, u = J.uLat;
  const L = new Lbm3D({ nx: D.nx, ny: D.ny, nz: D.nz, nu: J.nu, Cs: J.Cs, periodic: [false, true, false] });
  for (let z = 0; z < D.nz; z++) for (let y = 0; y < D.ny; y++) for (let x = 0; x < D.nx; x++) {
    const i = x + D.nx * (y + D.ny * z);
    if (J.solids[i]) L.setFlag(x, y, z, FLAG.WALL); else if (x === 0 || z === D.nz - 1) L.setFlag(x, y, z, FLAG.INLET, { u }); else if (x === D.nx - 1) L.setFlag(x, y, z, FLAG.OUTLET);
  }
  L.init({ u: [u, 0, 0] });
  L.step(150);
  const k = J.k, o = D.nx * D.ny * k, sp = E.bimWindSpeeds(L.ux.slice(o), L.uy.slice(o), L.uz.slice(o), D.nx, D.ny, 0, J.scale);
  for (const s of sp) assert.ok(Number.isFinite(s));
  // the cells just behind the cube, on a row through it, against the free wind
  let ci = -1, cj = -1;
  for (let j = 0; j < D.ny && ci < 0; j++) for (let i = D.nx - 1; i >= 0; i--) if (J.solids[i + D.nx * (j + D.ny * k)]) { ci = i; cj = j; break; }
  assert.ok(ci > 0, 'the cube is in the plane\'s layer');
  assert.ok(sp[ci + 2 + D.nx * cj] < 0.6 * 5, 'the wake is slower than the free wind: ' + sp[ci + 2 + D.nx * cj]);
});
