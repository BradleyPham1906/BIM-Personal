/* bim_phase382_pushed_sides_check.mjs -- V382 (docs/work-orders/v382/SPEC.md): a side of a building that is pushed is pulled into line with its neighbours, and to an equal gap.
     node tests/e2e/bim_phase382_pushed_sides_check.mjs [part ...]      SHOTS=dir keeps the pictures. The parts run three at a time. */
import { w, devices } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { box, sel, same, ws, town as build, drop, runParts } from './helpers/masses.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; };
const held = (p) => p.evaluate(() => window.__a3dPushDrag()), undo = (p) => p.evaluate(() => window.__a3dUndoDepth()), town = async (p, ...x) => { await p.evaluate(() => window.__a3dSetUnits('m')); return build(p, ...x); };
const cancel = async (p) => { await p.keyboard.press('Escape'); await p.mouse.up(); await w(200); }, arrowAt = (p) => p.evaluate(() => { const q = document.getElementById('a3d-canvas').getBoundingClientRect(), g = window.__a3dFace(); return g && g.arrow && [q.x + g.arrow.x1, q.y + g.arrow.y1]; });
/* takes the side of id that faces k (0 x, 2 z), s 1 or -1, by a double-click on it */
async function side(p, id, k, s) {
  await p.keyboard.press('Escape'); await w(150); const B = await box(p, id), m = B.map((b) => (b[0] + b[1]) / 2); m[k] = B[k][s > 0 ? 1 : 0]; const at = await ws(p, m); await sel(p, [id]); await w(120); await p.mouse.dblclick(at[0], at[1]); await w(300);
  const N = () => p.evaluate(() => (window.__a3dFace() || {}).N); if (Math.abs(((await N()) || [])[k] - s) > 0.01) throw new Error('that side cannot be seen from here');
  const f = await p.evaluate(() => window.__a3dFace()); return { a: await arrowAt(p), N: f && f.N, m };
}
/* pushes it until it stands at h, Shift held so that nothing holds it; then lets Shift go. The pointer is left down */
async function push(p, id, k, s, h) {
  const { a, m } = await side(p, id, k, s); let q = a, now; await p.mouse.move(q[0], q[1]); await p.mouse.down(); const e = await ws(p, m), e2 = await ws(p, m.map((x, i) => x + (i === k ? s : 0))), L = Math.hypot(e2[0] - e[0], e2[1] - e[1]); q = [q[0] + (e2[0] - e[0]) / L * 6, q[1] + (e2[1] - e[1]) / L * 6]; await p.mouse.move(q[0], q[1], { steps: 2 }); await p.keyboard.down('Shift');
  for (let i = 0; i < 25; i++) { await p.mouse.move(q[0], q[1], { steps: 2 }); await w(30); now = (await box(p, id))[k][s > 0 ? 1 : 0]; if (Math.abs(h - now) < 0.004) break; const c = m.slice(), g = m.slice(); c[k] = now; g[k] = h; const u = await ws(p, c), v = await ws(p, g); q = [q[0] + v[0] - u[0], q[1] + v[1] - u[1]]; }
  const free = await held(p); await p.keyboard.up('Shift'); await p.mouse.move(q[0] + .01, q[1]); await w(120); const B = await box(p, id); return { free, was: now, d: await held(p), at: B[k][s > 0 ? 1 : 0], back: B[k][s > 0 ? 0 : 1], q };
}

/* the street front: a side comes in line with the neighbour's, both ways */
part('line', async (p, ok, shot) => {
  const [a] = await town(p, [[-14, 0, 18, 12, 9], [12, 2, 20, 14, 13]]), u = await undo(p); let r = await push(p, a, 2, 1, 8.92); await shot('line');
  ok(r.free && !r.free.lines && same(r.was, r.was), 'with Shift held nothing holds it', r.free); ok(same(r.at, 9) && same(r.back, -6), 'let go of Shift, it is in line with the neighbour, and its back stays', [r.at, r.back]); ok(r.d && /\+3 m +In line$/.test(r.d.readout), 'the read-out: how far, and In line', r.d && r.d.readout); ok(r.d.lines && r.d.lines.G.length === 1 && r.d.lines.G[0].k === 'side' && !r.d.snapAt, 'one dashed line, and no corner mark over it', r.d);
  const keys = await p.evaluate(() => (document.getElementById('a3d-ckeys') || {}).innerText || ''); ok(/Shift/.test(keys) && /move freely/.test(keys.replace(/\s+/g, ' ')), 'the bottom line names Shift', keys); await drop(p); ok(same((await box(p, a))[2][1], 9) && await undo(p) === u + 1, 'let go, it stands there, one undo step');
  r = await push(p, a, 2, 1, 11.3); ok(!r.d.lines && Math.abs(r.at - 11.3) < 0.1, 'further on it is the hand\'s', [r.at, r.d.readout]); await cancel(p); ok(same((await box(p, a))[2][1], 9), 'Escape puts it back');
  await p.keyboard.press('Control+z'); await w(300); ok(same((await box(p, a))[2][1], 6), 'and undo the push before');
});
/* against the one beside it, and an equal gap */
part('gap', async (p, ok, shot) => {
  const [a] = await town(p, [[0, 0, 18, 12, 9], [21, 0, 16, 12, 12], [-28, 0, 16, 12, 7]]); let r = await push(p, a, 0, -1, -15.93); await shot('gap'); ok(same(r.at, -16) && /Equal gaps/.test(r.d.readout), 'it stops where the gap is the same as behind it', [r.at, r.d.readout]); ok(r.d.lines && r.d.lines.B.length === 2 && r.d.lines.B.every((b) => same(b.d, 4)), 'a bar on each, 4 m', r.d.lines); await cancel(p);
  r = await push(p, a, 0, -1, -19.92); await shot('touch'); ok(same(r.at, -20) && /Touching/.test(r.d.readout), 'and against the building beside it', [r.at, r.d.readout]); await cancel(p);
  await p.keyboard.press('F3'); await w(150); r = await push(p, a, 0, -1, -15.93); ok(!r.d.lines && Math.abs(r.at + 15.93) < 0.1 && !same(r.at, -16), 'F3 turns it off', [r.at, r.d.readout]); await cancel(p); await p.keyboard.press('F3'); await w(150);
});
/* the lot */
part('lot', async (p, ok, shot) => {
  const [a] = await town(p, [[0, 0, 18, 12, 9]]); await p.evaluate(() => { window.__a3dTestObjs().push({ id: 'lot', t: 'property', name: 'Lot', layer: window.__a3dState().objs[0].layer || 'model', pos: [0, 0, 0], y: 0, col: '#d8a657', start: [-20, -15], legs: [{ az: 90, d: 40 }, { az: 180, d: 30 }, { az: 270, d: 40 }, { az: 0, d: 30 }], setbacks: [3, 3, 3, 3] }); window.__a3dRunAct('v:fit'); }); await w(700);
  let r = await push(p, a, 0, -1, -16.94); await shot('setback'); ok(same(r.at, -17) && /On the setback line/.test(r.d.readout), 'a side stops on the setback line', [r.at, r.d.readout]); await cancel(p); r = await push(p, a, 2, 1, 14.95); ok(same(r.at, 15) && /On the lot line/.test(r.d.readout), 'and on the lot line', [r.at, r.d.readout]); await cancel(p);
});
/* a box by its width, and a wall by its end */
part('kinds', async (p, ok, shot) => {
  await town(p, [[-16, -16, 12, 10, 6]]); const id = await p.evaluate(() => window.__a3dAdd('box', {}).id), face = () => p.evaluate(() => window.__a3dFace());
  /* takes the side that faces west, by a double-click at q and Tab, and drags it to x */
  const west = async (o, q) => { await sel(p, [o]); await w(500); await p.evaluate(() => window.__a3dRunAct('v:fit')); await w(700); const h = await ws(p, q); await p.mouse.dblclick(h[0], h[1]); await w(300); for (let i = 0; i < 8; i++) { const F = await face(); if (F && F.id === o && F.N[0] < -.9) return F; await p.keyboard.press('Tab'); await w(120); } return null; };
  const go = async (F, x) => { const a = await arrowAt(p), A = (await face()).arrow, s = [0, 0], t = [A.sx * (F.C[0] - x), A.sy * (F.C[0] - x)]; await p.mouse.move(a[0], a[1]); await p.mouse.down(); for (const k of [.3, .6, .9, 1]) await p.mouse.move(a[0] + (t[0] - s[0]) * k, a[1] + (t[1] - s[1]) * k, { steps: 2 }); await w(120); return held(p); };
  const at = await p.evaluate((i) => (window.__a3dObjSnapshot(i).pos || [0, 0, 0]), id); let F = await west(id, at), d = F && await go(F, -21.95); await shot('box'); ok(d && same(d.dist, F.C[0] + 22) && /In line/.test(d.readout), 'a box comes in line, by its size', [at, F && F.C, d]); await cancel(p);
  const wall = await p.evaluate(() => window.__a3dWall([[2, 6], [-8, 6]], 0.3, 3, 'center', false)); F = await west(wall, [-3, 3, 6]); d = F && await go(F, -21.95); await shot('wall'); ok(d && same(d.dist, 14) && /In line/.test(d.readout), 'a wall ends in line with the building', [F && F.C, d]); await cancel(p);
});
/* by finger */
part('phone', async (p, ok, shot) => {
  const [a] = await town(p, [[-9, 0, 14, 12, 9], [10, 2, 14, 14, 13]]), c = await p.context().newCDPSession(p), touch = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), m = [-9, 4.5, 6], q = await ws(p, m); await sel(p, [a]); await w(500);
  await p.evaluate(() => window.__a3dCommandRun('cmd:PRESSPULL')); await w(200); await touch('touchStart', ...q); await w(40); await touch('touchEnd'); await w(400); await shot('tap');
  const g = await arrowAt(p); if (!g) { ok(false, 'a tap takes a side', await p.evaluate(() => window.__a3dFace())); return; } const s = await ws(p, m), A = (await p.evaluate(() => window.__a3dFace())).arrow, t = [s[0] + A.sx * 2.9, s[1] + A.sy * 2.9]; await touch('touchStart', g[0], g[1]); for (let i = 1; i <= 6; i++) { await touch('touchMove', g[0] + (t[0] - s[0]) * i / 6, g[1] + (t[1] - s[1]) * i / 6); await w(30); } await w(100); const d = await held(p); await shot('phone'); ok(d && same(d.dist, 3) && /In line/.test(d.readout), 'by finger it comes in line too', d); await touch('touchEnd'); await w(300); ok(same((await box(p, a))[2][1], 9), 'and stays there', await box(p, a));
}, devices['iPhone 14']);
/* a hundred masses, V380's scene */
part('speed', async (p, ok) => {
  const L = Array.from({ length: 100 }, (_, i) => [(i % 10) * 34 + (i * 7 % 5) * .6, ((i / 10) | 0) * 26 + (i * 3 % 4) * .7, 20 + i % 3, 12 + i % 4, 9 + i % 7]), ids = await town(p, L), { a, m } = await side(p, ids[55], 2, 1), s = await ws(p, m), t = await ws(p, [m[0], m[1], m[2] + 12]); await p.mouse.move(a[0], a[1]); await p.mouse.down(); await p.mouse.move(a[0] + 3, a[1] + 3); await w(200);
  await p.evaluate(() => { const T = window.__T = []; let l = performance.now(); (function f() { const n = performance.now(); T.push(n - l); l = n; if (window.__T) requestAnimationFrame(f); })(); }); let seen = 0;
  for (let i = 1; i <= 120; i++) { const k = i / 120; await p.mouse.move(a[0] + (t[0] - s[0]) * k, a[1] + (t[1] - s[1]) * k); await w(8); if (i % 6 === 0 && (await held(p)).lines) seen++; } const T = await p.evaluate(() => { const x = window.__T.slice(1); window.__T = null; return x; }), S = T.slice().sort((x, y) => x - y), late = T.filter((x) => x > 33.4).length;
  console.log('  frames ' + T.length + ', middle ' + S[S.length >> 1].toFixed(1) + ' ms, slowest ' + S[S.length - 1].toFixed(1) + ' ms, over 33 ms ' + late + ', in line at ' + seen + ' of 20'); ok(late <= T.length * .05, '95 of 100 frames under 33 ms', [T.length, late]); await cancel(p);
});
runParts(PARTS);
