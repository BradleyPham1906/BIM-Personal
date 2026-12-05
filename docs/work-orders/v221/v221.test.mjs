/* V221's work-order tests (docs/work-orders/v221/SPEC.md, WO-01 to WO-05): the pure functions of src/js/engine/analysis/lbm-ref.js,
   the site's side of BimCraft's lattice Boltzmann solver. Outside tests/unit/ while the work orders are open. Run them with:
     node --test docs/work-orders/v221/v221.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v221/v221.test.mjs
   A function not built yet fails its own cases and no others. The file is read as text. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const NAMES = ["bimWindFrame", "bimWindDomain", "bimWindSolids", "bimWindSpeeds", "bimLbmBytes"];
function load() {
  let src = fs.readFileSync(path.join(ROOT, 'src/js/engine/analysis/lbm-ref.js'), 'utf8');
  if (process.env.V221_REF) src += fs.readFileSync(process.env.V221_REF, 'utf8');
  src = src.replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\n?$/, '\n');
  return new Function(src + '\nreturn {' + NAMES.map((n) => n + ':typeof ' + n + "==='function'?" + n + ':undefined').join(',') + '};')();
}
const X = load();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet in src/js/engine/analysis/lbm-ref.js'); return X[n]; };
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e === undefined ? 1e-9 : e), (m || '') + ' ' + a + ' is not ' + b);

test('WO-01 the wind frame: a north wind travels south (+z), an east wind west (-x); lengths are kept', () => {
  const f = fn('bimWindFrame');
  let r = f([0, 10], 0); near(r[0], 10); near(r[1], 0);
  r = f([-10, 0], 90); near(r[0], 10); near(r[1], 0);
  r = f([3, 4], 0); near(r[0], 4); near(r[1], 3);
  r = f([3, -7], 217.5); near(Math.hypot(r[0], r[1]), Math.hypot(3, -7), 1e-12, 'a rotation');
  r = f([0, 0], 45); near(r[0], 0); near(r[1], 0);
});
test('WO-02 the domain: margins in multiples of H, at least three cells, coarser until it fits', () => {
  const f = fn('bimWindDomain'), m = { up: 5, down: 15, side: 5, top: 5 };
  const d = f({ u0: 0, u1: 20, v0: -10, v1: 10 }, 10, m, 2, 1e9);
  assert.deepEqual(d, { dx: 2, nx: 110, ny: 60, nz: 30, u0: -50, v0: -60 });
  const c = f({ u0: 0, u1: 20, v0: -10, v1: 10 }, 10, m, 2, 100000);
  near(c.dx, 3.125, 1e-12); assert.deepEqual([c.nx, c.ny, c.nz], [71, 39, 20]);
  assert.ok(c.nx * c.ny * c.nz <= 100000);
  const t = f({ u0: 0, u1: 0.1, v0: 0, v1: 0.1 }, 0.1, { up: 0, down: 0, side: 0, top: 0 }, 5, 1e9);
  assert.deepEqual([t.nx, t.ny, t.nz], [3, 3, 3]);
  assert.equal(f({ u0: 0, u1: 1, v0: 0, v1: 1 }, 0, m, 2, 1e9), null);
  assert.equal(f({ u0: 0, u1: 1, v0: 0, v1: 1 }, 10, m, -1, 1e9), null);
  assert.equal(f({ u0: 0, u1: 1, v0: 0, v1: 1 }, 10, m, 2, 10), null);
});
test('WO-03 the solids: a block fills the cells whose centres it holds, by plan and by height', () => {
  const f = fn('bimWindSolids'), dom = { dx: 1, nx: 6, ny: 5, nz: 4, u0: 0, v0: 0 };
  const s = f(dom, [{ ring: [[2, 1], [4, 1], [4, 3], [2, 3]], y0: 0, y1: 2 }]);
  assert.ok(s instanceof Uint8Array); assert.equal(s.length, 120);
  const at = (i, j, k) => s[i + 6 * (j + 5 * k)];
  assert.equal(at(2, 1, 0), 1); assert.equal(at(3, 2, 1), 1);
  assert.equal(at(1, 1, 0), 0, 'west of the block'); assert.equal(at(2, 3, 0), 0, 'north of it');
  assert.equal(at(2, 1, 2), 0, 'above it');
  assert.equal(s.reduce((a, b) => a + b, 0), 8);
  const L = f(dom, [{ ring: [[0, 0], [6, 0], [6, 2], [2, 2], [2, 5], [0, 5]], y0: 1, y1: 9 }]);
  assert.equal(L[3 + 6 * (3 + 5 * 1)], 0, 'inside the L\'s notch'); assert.equal(L[1 + 6 * (3 + 5 * 1)], 1);
  assert.equal(L[1 + 6 * (3 + 5 * 0)], 0, 'under y0');
  assert.equal(f(dom, []).reduce((a, b) => a + b, 0), 0);
});
test('WO-04 the speeds on a layer, scaled', () => {
  const nx = 3, ny = 2, nz = 2, N = nx * ny * nz, ux = new Float32Array(N), uy = new Float32Array(N), uz = new Float32Array(N);
  ux[0 + nx * (0 + ny * 1)] = 0.03; uy[0 + nx * (0 + ny * 1)] = 0.04;
  uz[2 + nx * (1 + ny * 1)] = -0.1; ux[0] = 9;
  const s = fn('bimWindSpeeds')(ux, uy, uz, nx, ny, 1, 50);
  assert.ok(s instanceof Float32Array); assert.equal(s.length, 6);
  near(s[0], 2.5, 1e-5); near(s[5], 5, 1e-5); near(s[1], 0);
});
test('WO-05 memory for a D3Q19 box (the research\'s figures)', () => {
  assert.equal(fn('bimLbmBytes')(128, 19, 4), 159383552);
  assert.equal(fn('bimLbmBytes')(128, 19, 4, 2), 318767104);
  assert.equal(fn('bimLbmBytes')(256, 19, 4, 2), 2550136832);
});
