/* e07-drag-feel.mjs -- V379: does lining up make a drag sticky? A mass of 18 by 12 m is slid about a made-up Philadelphia lot (30 by 24 m, row houses on
   three sides, two old buildings on it) in 60 straight lines, 2 pixels a step, at three zooms. It reads how often something pulls it, and how much it moves
   against the pointer. Node only:   node docs/research/experiments/giraffe-snaptrude/e07-drag-feel.mjs
   V378 is the same build with the lines and gaps off and the map's corners pulling in full, which is what V378 did. */
import { loadEngine } from '../../../../tests/unit/helpers/engine.mjs';
const E = loadEngine(), W = 1160, H = 800;
E.el.cv = { width: W, height: H, clientWidth: W, clientHeight: H, getBoundingClientRect: () => ({ width: W, height: H, left: 0, top: 0 }) };
E.A3D.flat = true;
const rect = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]], map = { context: { kind: 'building' } };
const solid = (id, R, h, more) => { const n = R.length; return { id, t: 'solid', name: id, pos: [0, 0, 0], layer: 'model', mesh: { v: [...R.map((p) => [p[0], 0, p[1]]), ...R.map((p) => [p[0], h, p[1]])], f: [R.map((_, i) => n - 1 - i), R.map((_, i) => n + i), ...R.map((_, i) => [i, (i + 1) % n, n + (i + 1) % n, n + i])] }, ...more }; };
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/* pixels a metre, from above */
const zoom = (want) => { const f = (d) => { E.A3D.cam = { yaw: 0, pitch: Math.PI / 2 - 1e-4, dist: d, tx: 0, ty: 0, tz: 0 }; const V = E.camVecs(E.A3D.cam); return Math.abs(E.toScreen([1, 0, 0], V, W, H)[0] - E.toScreen([0, 0, 0], V, W, H)[0]); }; f(200 * f(200) / want); };
const block = () => {
  const L = [], y = () => 7 + rnd() * 5, row = (n, k, x, z, d, e) => { for (let i = 0; i < n; i++) L.push(solid(k + i, rect(x(i), z + rnd() * 0.4, 5.2, d + rnd() * e), y(), map)); };
  row(8, 'w', (i) => -20.5 - i * 5.3, -12, 12, 3); row(8, 'e', (i) => 15.2 + i * 5.3, -12, 12, 3); row(16, 'n', (i) => -42 + i * 5.3, -42, 14, 2); row(16, 's', (i) => -42 + i * 5.3, 18, 14, 2);
  L.push(solid('old1', rect(-14, -11, 11, 15), 8, map), solid('old2', rect(2, -10, 9, 9), 4, map));
  const R = rect(-15, -12, 30, 24), p = E.bimNewProperty(R[0], E.bimLegsFromRing(R)); p.id = 'lot'; p.layer = 'model'; return [...L, p];
};
function drive(want, lines) {
  const me = rect(-9, -6, 18, 12), area = [-8, -8, 16, 16], step = 2 / want; let held = 0, jumps = 0, extra = 0, px = 0, N = 0, ms = 0;
  zoom(want); seed = 11; E.A3D.objs = [...block(), solid('me', me, 14)]; const snaps = E.bimGizmoSnapSetup(['me']); if (!lines) snaps.lu = null; seed = 23;
  for (let k = 0; k < 60; k++) {
    const a = rnd() * 6.283, x = area[0] + rnd() * area[2], z = area[1] + rnd() * area[3]; let last = null;
    for (let i = 0; i < 120; i++) {
      const v = [x + Math.cos(a) * step * i, 0, z + Math.sin(a) * step * i]; if (v[0] < area[0] || v[0] > area[0] + area[2] || v[2] < area[1] || v[2] > area[1] + area[3]) break;
      E.setDrag({ giz: true, gk: 'plane', body: true, a: [1, 0, 0], b: [0, 0, -1], P0: [-4, 0, -1], ids: ['me'], snaps });
      const t = performance.now(), r = E.bimGizmoSnapVec(v, [[1, 0, 0], [0, 0, -1]]); ms += performance.now() - t; N++; if (r) held++;
      const u = r ? r.v : v, off = [(u[0] - v[0]) * want, (u[2] - v[2]) * want]; if (last) { const j = Math.hypot(off[0] - last[0], off[1] - last[1]); px += 2; extra += j; if (j > 9) jumps++; } last = off;
    }
  }
  return ['held ' + (held / N * 100).toFixed(0).padStart(3) + ' %', 'jumps over 9 px in 100 px of drag ' + (jumps / px * 100).toFixed(1), 'movement against the pointer ' + (extra / px * 100).toFixed(0).padStart(3) + ' %', (ms / N).toFixed(2) + ' ms a move'].join('   ');
}
for (const z of [6, 10, 18]) { const w = E.BIM_LU.weak; E.BIM_LU.weak = 1; console.log(z + ' px a metre\n  V378  ' + drive(z, false)); E.BIM_LU.weak = w; console.log('  V379  ' + drive(z, true)); }
