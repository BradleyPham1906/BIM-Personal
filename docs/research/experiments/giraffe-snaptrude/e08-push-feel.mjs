/* e08-push-feel.mjs -- V380: what a roof does while it is pushed. The roof of a mass of 18 by 12 m is pushed 180 pixels up the screen and drawn back down
   by a hand that sways, from four sides, in three made-up scenes: among the map's row houses, on a campus of the project's own masses, and on a building of
   walls, columns and slabs. It reads how often something holds the roof, how often it jumps, how far from the pointer it is taken, and how much of its
   movement is against the pointer. Node only:   node docs/research/experiments/giraffe-snaptrude/e08-push-feel.mjs */
import { loadEngine } from '../../../../tests/unit/helpers/engine.mjs';
const E = loadEngine(), W = 1160, H = 800;
E.el.cv = { width: W, height: H, clientWidth: W, clientHeight: H, getBoundingClientRect: () => ({ width: W, height: H, left: 0, top: 0 }) };
E.A3D.on = false; E.A3D.flat = false;
const rect = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]], map = { context: { kind: 'building' } };
const solid = (id, R, y0, y1, more) => { const n = R.length; return { id, t: 'solid', name: id, pos: [0, 0, 0], layer: 'model', mesh: { v: [...R.map((p) => [p[0], y0, p[1]]), ...R.map((p) => [p[0], y1, p[1]])], f: [R.map((_, i) => i), R.map((_, i) => 2 * n - 1 - i), ...R.map((_, i) => [(i + 1) % n, i, n + i, n + (i + 1) % n])] }, ...more }; };
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const street = () => {
  const L = [], y = () => 7 + rnd() * 5, row = (n, k, x, z, d, e) => { for (let i = 0; i < n; i++) L.push(solid(k + i, rect(x(i), z + rnd() * 0.4, 5.2, d + rnd() * e), 0, y(), map)); };
  row(8, 'w', (i) => -20.5 - i * 5.3, -12, 12, 3); row(8, 'e', (i) => 15.2 + i * 5.3, -12, 12, 3); row(16, 'n', (i) => -42 + i * 5.3, -42, 14, 2); row(16, 's', (i) => -42 + i * 5.3, 18, 14, 2);
  return L;
};
const campus = () => [[-40, -34, 24, 14, 18], [-8, -36, 20, 14, 12], [20, -34, 22, 16, 24], [-42, -8, 14, 22, 15], [22, -8, 16, 20, 9], [-36, 24, 26, 12, 21], [-2, 24, 18, 14, 12], [24, 22, 18, 18, 30]].map((b, i) => solid('m' + i, rect(b[0], b[1], b[2], b[3]), 0, b[4]));
/* the mass that is pushed stands beside a frame of four storeys: columns, walls and slabs */
const frame = () => { const L = []; for (let f = 0; f < 4; f++) { L.push(solid('s' + f, rect(11, -14, 24, 28), f * 3.6 - 0.3, f * 3.6)); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) L.push(solid('c' + f + i + j, rect(11 + i * 5.8, -14 + j * 6.8, 0.5, 0.5), f * 3.6, f * 3.6 + 3.3)); for (let i = 0; i < 16; i++) L.push(solid('w' + f + i, i % 2 ? rect(11 + (i >> 2) * 5.8, -14 + (i % 4) * 6.8, 5.8, 0.2) : rect(11 + (i >> 2) * 5.8, -14 + (i % 4) * 6.8, 0.2, 6.8), f * 3.6, f * 3.6 + 3.3)); } return L; };
function drive(name, objs, dist, pitch) {
  let held = 0, jumps = 0, N = 0, far = 0, px = 0, extra = 0, ms = 0, start = 0, K = 0;
  for (const yaw of [0.5, 1.9, 3.4, 5.1]) for (const h0 of [6, 9]) {
    E.A3D.cam = { yaw, pitch, dist, tx: 0, ty: 6, tz: 0 }; E.A3D.objs = [...objs, solid('me', rect(-9, -6, 18, 12), 0, h0)]; E.A3D.sel = 'me'; E.A3D.selSet = ['me'];
    const V = E.camVecs(E.A3D.cam), c = E.toScreen([0, h0, 0], V, W, H), d = E.bimPushPress([c[0], c[1]], null);
    E.A3D.face = { id: 'me', key: 'solid', N: [0, 1, 0], outward: true, seed: [0, h0, 0] }; d.moved = true; E.setDrag(d);
    let t = performance.now(); if (!E.bimPushBegin(d, true)) { console.log('no push', name, yaw, h0); continue; } start += performance.now() - t; K++;
    const p1 = Math.sqrt(d.len2); let last = null;
    for (let i = 1; i < 180; i++) {
      const k = i < 90 ? i : 180 - i, xy = [c[0] + 9 * Math.sin(i / 14), c[1] - 2 * k], raw = ((xy[0] - d.x0) * d.sx + (xy[1] - d.y0) * d.sy) / d.len2;
      t = performance.now(); E.bimPushApply(xy); ms += performance.now() - t; N++;
      const off = (d.dist - raw) * p1; if (Math.abs(off) > 0.01) held++; far = Math.max(far, Math.abs(d.dist - raw));
      if (last !== null) { const j = Math.abs(off - last); extra += j; px += 2; if (j > 9) jumps++; } last = off;
    }
    E.setDrag(null);
  }
  console.log(name.padEnd(36), ('held ' + (held / N * 100).toFixed(0) + ' %').padEnd(11), ('jumps over 9 px in 100 px ' + (jumps / px * 100).toFixed(1)).padEnd(32), ('taken ' + far.toFixed(1) + ' m from the pointer').padEnd(34), ('against it ' + (extra / px * 100).toFixed(0) + ' %').padEnd(18), 'start ' + (start / K).toFixed(1) + ' ms, a move ' + (ms / N).toFixed(2) + ' ms');
}
for (const dist of [60, 110, 200]) for (const pitch of [0.35, 0.8]) { seed = 7; drive("the map's row houses, " + dist + ' m, ' + (pitch > 0.5 ? 'high' : 'low'), street(), dist, pitch); }
for (const pitch of [0.35, 0.8]) drive('a campus of eight, 150 m, ' + (pitch > 0.5 ? 'high' : 'low'), campus(), 150, pitch);
for (const pitch of [0.35, 0.8]) drive('beside a frame, 80 m, ' + (pitch > 0.5 ? 'high' : 'low'), frame(), 80, pitch);
