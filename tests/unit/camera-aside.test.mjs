import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

/* V411: A3D.cam.sh, how far aside the camera looks, in heights of the drawing: every reader of the projection must agree */
const E = loadEngine(), H = 800, near = (a, b, e, t) => assert.ok(Math.abs(a - b) < e, `${t}: ${a} and ${b}`);
const cam = { yaw: 0.7, pitch: 0.5, dist: 60, tx: 3, ty: 1, tz: -4 }, P = [[0, 0, 0], [40, 12, -30], [-30, 0, 25], [10, 30, 10]];
const put = (flat, sh) => { E.A3D.cam = { ...cam, sh }; E.A3D.flat = flat; return E.camVecs(E.A3D.cam); };
/* a point through the matrices the graphics card is given, as a place on the drawing */
const gl = (p, V, W) => {
  const mul = (M, v) => [0, 1, 2, 3].map((r) => M[r] * v[0] + M[4 + r] * v[1] + M[8 + r] * v[2] + M[12 + r] * v[3]);
  const c = mul(E.bimGlProjMatrix(W, H, E.A3D.flat, E.A3D.cam.dist), mul(E.bimGlViewMatrix(V), [...p, 1]));
  return [W / 2 * (1 + c[0] / c[3]), H / 2 * (1 - c[1] / c[3])];
};

for (const flat of [false, true]) test(`V411: the drawing 320 narrower at its right, nothing drawn moves, ${flat ? 'flat' : 'in 3D'}`, () => {
  let V = put(flat, 0);
  const was = P.map((p) => E.toScreen(p, V, 1134, H));
  V = put(flat, 160 / H);
  P.forEach((p, i) => {
    const s = E.toScreen(p, V, 814, H), g = gl(p, V, 814), f = E.frProj(p, V, 814, H);
    near(s[0], was[i][0], 1e-9, 'across'); near(s[1], was[i][1], 1e-9, 'down');
    near(g[0], s[0], 1e-2, 'the graphics card across'); near(g[1], s[1], 1e-2, 'the graphics card down');
    near(f[0], s[0], 1e-9, 'a field pin');
  });
});

test('V411: with nothing aside, the middle is the middle', () => {
  E.A3D.cam = { ...cam }; near(E.camMid(1000, H), 500, 1e-12, 'no value'); put(false, 0); near(E.camMid(1000, H), 500, 1e-12, 'nought');
});
