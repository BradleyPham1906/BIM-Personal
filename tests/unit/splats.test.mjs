/* V205 (docs/work-orders/v205/SPEC.md, WO-01 to WO-05): the pure functions of src/js/engine/render/splats.js; audited
   2026-12-09 (WO-03's move and WO-04 were fitted to their tests). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet in src/js/engine/render/splats.js'); return X[n]; };
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= (e === undefined ? 1e-9 : e), (m || '') + ' ' + a + ' is not ' + b);

// antimatter15's .splat: 32 bytes a splat: position 3 x float32, scale 3 x float32, colour 4 x uint8, rotation 4 x uint8
function splat(rows) {
  const b = new ArrayBuffer(32 * rows.length), dv = new DataView(b);
  rows.forEach((r, i) => { const o = i * 32; r.p.forEach((v, k) => dv.setFloat32(o + 4 * k, v, true)); r.s.forEach((v, k) => dv.setFloat32(o + 12 + 4 * k, v, true)); r.c.forEach((v, k) => dv.setUint8(o + 24 + k, v)); r.q.forEach((v, k) => dv.setUint8(o + 28 + k, v)); });
  return b;
}
const ROWS = [{ p: [1, 2, 3], s: [0.5, 0.5, 0.25], c: [255, 0, 0, 200], q: [255, 128, 128, 128] }, { p: [-1, 0, 5], s: [1, 1, 1], c: [0, 255, 0, 255], q: [128, 0, 128, 128] }];
test('WO-01 a .splat file read splat by splat; a bad length refused', () => {
  const s = X.bimSplatParse(splat(ROWS));
  assert.equal(s.n, 2);
  assert.deepEqual(Array.from(s.pos), [1, 2, 3, -1, 0, 5]);
  assert.deepEqual(Array.from(s.scale.slice(0, 3)), [0.5, 0.5, 0.25]);
  assert.deepEqual(Array.from(s.rgba.slice(0, 4)), [255, 0, 0, 200]);
  near(s.rot[0], 127 / 128, 1e-7); assert.equal(s.rot[1], 0); near(s.rot[5], -1, 1e-7);
  assert.deepEqual(X.bimSplatParse(new ArrayBuffer(33)), { error: 'not a .splat file (its length is not a multiple of 32)' });
});
test('WO-02 bounds and centre of the positions', () => {
  assert.deepEqual(X.bimSplatBounds(new Float32Array([1, 2, 3, -1, 0, 5])), { min: [-1, 0, 3], max: [1, 2, 5], centre: [0, 1, 4] });
  assert.equal(X.bimSplatBounds(new Float32Array(0)), null);
});
test('WO-03 placement from two point pairs: scale, a turn about the vertical, a move', () => {
  const T = X.bimSplatFit2([0, 0, 0], [1, 0, 0], [10, 2, 10], [10, 2, 12]);
  near(T.s, 2); near(T.rot, Math.PI / 2, 1e-12);
  assert.equal(X.bimSplatFit2([0, 0, 0], [0, 5, 0], [1, 1, 1], [2, 2, 2]), null, 'a vertical pair gives no heading');
});
test('WO-04 a point placed: both pairs land on their targets', () => {
  const T = X.bimSplatFit2([1, 0, 1], [3, 1, 1], [5, 10, 5], [5, 11, 9]);
  const p = X.bimSplatApply(T, [1, 0, 1]), q = X.bimSplatApply(T, [3, 0, 1]);
  near(p[0], 5, 1e-12); near(p[1], 10, 1e-12); near(p[2], 5, 1e-12);
  near(q[0], 5, 1e-12); near(q[2], 9, 1e-12);
});
test('WO-05 splats ordered back to front from the eye; ties by index', () => {
  assert.deepEqual(X.bimSplatOrder(new Float32Array([0, 0, 1, 0, 0, 5, 0, 0, 3, 0, 0, -5]), [0, 0, 0]), [1, 3, 2, 0]);
  assert.deepEqual(X.bimSplatOrder(null, [0, 0, 0]), []);
});

test('audit 2026-12-09: any two pairs land on their targets, the turn and the move included', () => {
  const cases = [[[2, 1, -3], [5, 0, 1], [-10, 4, 7], [-4, 4, -1]], [[0.5, 0, 0.5], [0.5, 0, 3], [100, 0, 50], [90, 0, 50]], [[-7, 2, 9], [3, 2, 9], [1, 1, 1], [1.5, 1, 1.5]]];
  for (const [a0, a1, b0, b1] of cases) {
    const T = X.bimSplatFit2(a0, a1, b0, b1), p = X.bimSplatApply(T, a0), q = X.bimSplatApply(T, a1);
    near(p[0], b0[0], 1e-9); near(p[2], b0[2], 1e-9); near(p[1], b0[1], 1e-9);
    near(q[0], b1[0], 1e-9); near(q[2], b1[2], 1e-9);
  }
});
test('audit 2026-12-09: equal distances keep their index order', () => {
  assert.deepEqual(X.bimSplatOrder(new Float32Array([1, 0, 0, 0, 0, 1, -1, 0, 0, 0, 0, 9]), [0, 0, 0]), [3, 0, 1, 2]);
});

/* WO-06 (Claude, 2026-12-09): what the rendered view and the placement take */
test('WO-06 a capture over the limit thinned to every k-th splat; one under it kept whole', () => {
  const pos = new Float32Array(10 * 3).map((_, i) => i), S = { n: 10, pos, scale: new Float32Array(30), rgba: new Uint8Array(40), rot: new Float32Array(40) };
  assert.equal(X.bimSplatThin(S, 10), S);
  const T = X.bimSplatThin(S, 4);
  assert.equal(T.thinned, 3); assert.equal(T.n, 4);
  assert.deepEqual(Array.from(T.pos.slice(3, 6)), [9, 10, 11]);
  assert.equal(X.BIM_SPLAT_MAX, 1000000);
});
test('WO-06 a splat\'s spread: diag(s^2) unturned; a quarter turn about z swaps x and y', () => {
  const S = { n: 2, scale: new Float32Array([1, 2, 3, 1, 2, 3]), rot: new Float32Array([1, 0, 0, 0, Math.SQRT1_2, 0, 0, Math.SQRT1_2]) };
  const c = X.bimSplatCov(S);
  [1, 0, 0, 4, 0, 9].forEach((v, k) => near(c[k], v, 1e-6, 'unturned ' + k));
  [4, 0, 0, 1, 0, 9].forEach((v, k) => near(c[6 + k], v, 1e-6, 'turned ' + k));
});
test('WO-06 the capture placed: positions as bimSplatApply, spreads turned R S R^T, upside down first', () => {
  const S = { n: 1, pos: new Float32Array([2, 1, -3]) }, cov = new Float32Array([1, 0.2, 0.3, 2, 0.4, 3]);
  [false, true].forEach((flip) => {
    const T = { s: 2, rot: 0.7, t: [5, 6, 7], flip }, P = X.bimSplatPlaced(S, cov, T);
    const want = X.bimSplatApply(T, X.bimSplatUp(T, [2, 1, -3]));
    want.forEach((v, k) => near(P.pos[k], v, 1e-5, 'pos ' + k));
    const f = flip ? -1 : 1, F = [[1, 0, 0], [0, f, 0], [0, 0, f]], c = Math.cos(0.7), s = Math.sin(0.7), R = [[c, 0, -s], [0, 1, 0], [s, 0, c]];
    const M = [[1, 0.2, 0.3], [0.2, 2, 0.4], [0.3, 0.4, 3]];
    const mul = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((t, v, k) => t + v * B[k][j], 0)));
    const tr = (A) => A[0].map((_, j) => A.map((r) => r[j]));
    const A = mul(R, F), W = mul(mul(A, M), tr(A)).map((r) => r.map((v) => v * 4));
    [W[0][0], W[0][1], W[0][2], W[1][1], W[1][2], W[2][2]].forEach((v, k) => near(P.cov[k], v, 1e-5, 'cov ' + k + (flip ? ' flipped' : '')));
  });
});
test('WO-06 the fast order agrees with the reference where the distances differ; ties keep index order', () => {
  const pos = new Float32Array([0, 0, 1, 0, 0, 9, 0, 0, 4, 0, 0, 16, 0, 0, 2.5]), eye = [0, 0, 0];
  assert.deepEqual(Array.from(X.bimSplatOrderFast(pos, eye)), X.bimSplatOrder(pos, eye));
  assert.deepEqual(Array.from(X.bimSplatOrderFast(new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), eye)), [0, 1, 2]);
  assert.equal(X.bimSplatOrderFast(new Float32Array(0), eye).length, 0);
});
test('WO-06 the splat nearest a ray, in front and within the tolerance; -1 when none', () => {
  const pos = new Float32Array([0, 0, -10, 0.5, 0, -10, 0, 0, 10]);
  assert.equal(X.bimSplatNearRay(pos, [0, 0, 0], [0, 0, -1], 0.02), 0);
  assert.equal(X.bimSplatNearRay(pos, [0.45, 0, 0], [0, 0, -1], 0.02), 1);
  assert.equal(X.bimSplatNearRay(pos, [0, 3, 0], [0, 0, -1], 0.02), -1);
});
test('WO-06 the placement\'s error: none for matching pairs, the height miss otherwise', () => {
  const a0 = [0, 0, 0], a1 = [1, 0, 0], b0 = [10, 2, 10], b1 = [10, 2, 12], T = X.bimSplatFit2(a0, a1, b0, b1);
  near(X.bimSplatFitError(T, a1, b1), 0, 1e-9);
  near(X.bimSplatFitError(T, a1, [10, 2.5, 12]), 0.5, 1e-9);
});
test('WO-06 a saved record kept only when whole; a bad placement read as none', () => {
  const L = X.bimSplatClean([{ id: 'a', name: 'x.splat', n: 5, T: { s: 2, rot: 1, t: [1, 2, 3], flip: 1 }, err: 0.1, placed: true }, { id: 'b', name: 'y.splat', n: 3, T: { s: -1 } }, { name: 'z', n: 1 }, null]);
  assert.equal(L.length, 2);
  assert.deepEqual(L[0].T, { s: 2, rot: 1, t: [1, 2, 3], flip: true });
  assert.deepEqual(L[1].T, { s: 1, rot: 0, t: [0, 0, 0], flip: false });
  assert.equal(L[1].kept, 3);
  assert.deepEqual(X.bimSplatClean('no'), []);
});
