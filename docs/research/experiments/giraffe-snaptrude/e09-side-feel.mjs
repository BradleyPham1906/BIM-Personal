/* e09-side-feel.mjs -- V382: what a side does while it is pushed. Each side of a mass of 18 by 12 m is pushed out 180 pixels and drawn back in by a hand
   that sways, from two heights, in two made-up scenes. The same push is run with lining up off, as it was before, and on. Read as e08 is. Node only:
   node docs/research/experiments/giraffe-snaptrude/e09-side-feel.mjs */
import { loadEngine } from '../../../../tests/unit/helpers/engine.mjs';
const E = loadEngine(), W = 1160, H = 800;
E.el.cv = { width: W, height: H, clientWidth: W, clientHeight: H, getBoundingClientRect: () => ({ width: W, height: H, left: 0, top: 0 }) };
E.A3D.on = false; E.A3D.flat = false;
const rect = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]], map = { context: { kind: 'building' } };
const solid = (id, R, y0, y1, more) => { const n = R.length; return { id, t: 'solid', name: id, pos: [0, 0, 0], layer: 'model', mesh: { v: [...R.map((p) => [p[0], y0, p[1]]), ...R.map((p) => [p[0], y1, p[1]])], f: [R.map((_, i) => i), R.map((_, i) => 2 * n - 1 - i), ...R.map((_, i) => [i, n + i, n + (i + 1) % n, (i + 1) % n])] }, ...more }; };
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const street = () => { const L = [], row = (n, k, x, z, d, e) => { for (let i = 0; i < n; i++) L.push(solid(k + i, rect(x(i), z + rnd() * 0.4, 5.2, d + rnd() * e), 0, 7 + rnd() * 5, map)); }; row(8, 'w', (i) => -28.5 - i * 5.3, -12, 12, 3); row(8, 'e', (i) => 23.2 + i * 5.3, -12, 12, 3); row(16, 'n', (i) => -42 + i * 5.3, -42, 14, 2); row(16, 's', (i) => -42 + i * 5.3, 24, 14, 2); return L; };
const campus = () => [[-40, -34, 24, 14, 18], [-8, -36, 20, 14, 12], [20, -34, 22, 16, 24], [-42, -8, 14, 22, 15], [26, -8, 16, 20, 9], [-36, 24, 26, 12, 21], [-2, 24, 18, 14, 12], [24, 22, 18, 18, 30]].map((b, i) => solid('m' + i, rect(b[0], b[1], b[2], b[3]), 0, b[4]));
function drive(name, objs, dist, pitch, on) {
  if (on) { delete E.A3D_OSNAP.line; delete E.A3D_OSNAP.gap; } else { E.A3D_OSNAP.line = false; E.A3D_OSNAP.gap = false; }
  let held = 0, jumps = 0, N = 0, far = 0, px = 0, extra = 0, ms = 0, start = 0, K = 0;
  for (const yaw of [0.5, 1.9, 3.4, 5.1]) for (const n of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) {
    E.A3D.cam = { yaw, pitch, dist, tx: 0, ty: 4, tz: 0 }; E.A3D.objs = [...objs, solid('me', rect(-9, -6, 18, 12), 0, 9)]; E.A3D.sel = 'me'; E.A3D.selSet = ['me'];
    const P = [n[0] * 9, 4.5, n[2] * 6], V = E.camVecs(E.A3D.cam), c = E.toScreen(P, V, W, H), d = E.bimPushPress([c[0], c[1]], null);
    E.A3D.face = { id: 'me', key: 'solid', N: n, outward: true, seed: P }; d.moved = true; E.setDrag(d);
    let t = performance.now(); if (!E.bimPushBegin(d, true)) continue; const p1 = Math.sqrt(d.len2); if (p1 < 3) { E.setDrag(null); continue; } K++;
    const ux = d.sx / p1, uy = d.sy / p1; let last = null;
    for (let i = 1; i < 180; i++) {
      const k = 2 * (i < 90 ? i : 180 - i), a = 9 * Math.sin(i / 14), xy = [c[0] + ux * k - uy * a, c[1] + uy * k + ux * a], raw = ((xy[0] - d.x0) * d.sx + (xy[1] - d.y0) * d.sy) / d.len2;
      t = performance.now(); E.bimPushApply(xy); const e = performance.now() - t; if (i === 1) start += e; else ms += e; N++;
      const off = (d.dist - raw) * p1; if (Math.abs(off) > 0.01) held++; far = Math.max(far, Math.abs(d.dist - raw));
      if (last !== null) { const j = Math.abs(off - last); extra += j; px += 2; if (j > 9) jumps++; } last = off;
    }
    E.setDrag(null);
  }
  console.log(name.padEnd(32), (on ? 'V382' : 'before').padEnd(7), ('held ' + (held / N * 100).toFixed(0) + ' %').padEnd(10), ('jumps over 9 px in 100 px ' + (jumps / px * 100).toFixed(1)).padEnd(31), ('taken ' + far.toFixed(1) + ' m from the pointer').padEnd(32), ('against it ' + (extra / px * 100).toFixed(0) + ' %').padEnd(16), 'first ' + (start / K).toFixed(1) + ' ms, a move ' + (ms / N).toFixed(2) + ' ms');
}
for (const dist of [60, 110, 200]) for (const pitch of [0.35, 0.8]) for (const on of [false, true]) { seed = 7; drive("the map's row houses, " + dist + ' m, ' + (pitch > 0.5 ? 'high' : 'low'), street(), dist, pitch, on); }
for (const pitch of [0.35, 0.8]) for (const on of [false, true]) drive('a campus of eight, 150 m, ' + (pitch > 0.5 ? 'high' : 'low'), campus(), 150, pitch, on);
