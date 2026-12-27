/* bim_phase379_lineup_check.mjs -- V379 (docs/work-orders/v379/SPEC.md): a dragged building is pulled into line with its neighbours and to equal gaps.
     node tests/e2e/bim_phase379_lineup_check.mjs [part ...]      SHOTS=dir keeps the pictures. The parts run three at a time. */
import { w, devices } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { solids, verts, box, sel, live, same, town, on, slide, drop, runParts, WIDE } from './helpers/masses.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; };
/* the boxes written over the drawing: the lengths (18 high) and the read-out (20 high), as last drawn */
const watch = (p) => p.evaluate(() => { const C = CanvasRenderingContext2D.prototype, f = C.roundRect; window.__bx = []; C.roundRect = function (x, y, a, h) { if (h === 20 || h === 18) window.__bx.push([x, y, a, h]); return f.apply(this, arguments); }; });
const boxes = async (p) => { await p.evaluate(() => { window.__bx = []; window.__a3dPaint ? window.__a3dPaint() : window.__a3dGizmoArcPoint('x', 0); }); return p.evaluate(() => window.__bx.slice()); };
const meet = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
const gaps = (g) => (g && g.lines ? g.lines.B.map((b) => +b.d.toFixed(6)) : []), lines = (g) => (g && g.lines ? g.lines.G.length : 0);

/* a third building in a row, in 3D: in line with the other two and at their gap, both at once */
part('row-3d', async (p, ok, shot) => {
  const [a] = await town(p, [[-6, 22, 24, 14, 12], [36, 0, 22, 14, 9], [70, 0, 26, 14, 15]]), u = await p.evaluate(() => window.__a3dUndoDepth()); await watch(p);
  const r = await slide(p, a, [9.2, -21.5]); await shot('row-3d');
  ok(r.free && !r.free.lines, 'with Shift held nothing pulls it', r.free); ok(r.g && /In line, equal gaps$/.test(r.g.readout), 'let go of Shift, it says In line, equal gaps', r.g && r.g.readout);
  ok(gaps(r.g).join() === '10,10', 'a bar on each of the two gaps, 10 m both', gaps(r.g)); ok(lines(r.g) === 2, 'a line along the fronts and one along the backs', r.g.lines);
  const B = await boxes(p), L = B.filter((x) => x[3] === 18), H = B.filter((x) => x[3] === 20); ok(L.length >= 2 && !L.some((x, i) => H.some((h) => meet(x, h)) || L.some((y, j) => j > i && (x[0] !== y[0] || x[1] !== y[1]) && meet(x, y))), 'both lengths can be read, clear of the read-out', B);
  ok(/Shift/.test(await p.evaluate(() => (document.getElementById('a3d-ckeys') || {}).innerText || '')), 'the bottom line names Shift');
  await drop(p); const A = await box(p, a); ok(same(A[2][0], -7) && same(A[0][1], 15) && same(A[1][0], 0), 'let go, it stands exactly there, on the ground', A);
  ok(await p.evaluate(() => window.__a3dUndoDepth()) === u + 1, 'one undo step'); ok(!/slide freely/.test(await p.evaluate(() => document.getElementById('a3d-ckeys').innerText)), 'and the bottom line is as before');
});
/* the same, turned 29 degrees, in plan; then it is slid along the line, and away from it */
part('turned-plan', async (p, ok, shot) => {
  const c = Math.cos(.5), s = Math.sin(.5), t = (x, z) => [x * c - z * s, x * s + z * c], deg = .5 * 180 / Math.PI, across = (q) => -q[0] * s + q[2] * c;
  const [a, b] = await town(p, [[...t(-6, 22), 24, 14, 12, deg], [...t(36, 0), 22, 14, 9, deg], [...t(70, 0), 26, 14, 15, deg]], { view: 'v:top' });
  let r = await slide(p, a, t(9.2, -21.5)); await shot('turned-plan'); ok(r.g && /In line, equal gaps$/.test(r.g.readout) && gaps(r.g).map((x) => x.toFixed(3)).join() === '10.000,10.000', 'turned, they line up and space the same way', r.g);
  await drop(p); const V = await verts(p, a), N = await verts(p, b); ok(same(Math.min(...V.map(across)), Math.min(...N.map(across))), 'its front is in line with theirs');
  r = await slide(p, a, t(-9, .4)); ok(r.g && /In line/.test(r.g.readout), 'slid along the line, it stays on it', r.g && r.g.readout); await p.keyboard.press('Escape'); await p.mouse.up(); await w(250);
  r = await slide(p, a, t(-.2, -.9)); ok(r.g && !lines(r.g) && gaps(r.g).length === 2, 'moved away from it, it leaves the line; the gap it keeps', r.g); await p.keyboard.press('Escape'); await p.mouse.up();
});
/* the lot as the app keeps it, with its setbacks */
part('lot', async (p, ok, shot) => {
  const [a] = await town(p, [[60, 0, 20, 12, 12], [-34, -4, 24, 20, 9]], { view: 'v:top' });
  await p.evaluate(() => { window.__a3dTestObjs().push({ id: 'lot', t: 'property', name: 'Lot', layer: window.__a3dState().objs[0].layer || 'model', pos: [0, 0, 0], y: 0, col: '#d8a657', start: [-20, -15], legs: [{ az: 90, d: 50 }, { az: 180, d: 32 }, { az: 270, d: 50 }, { az: 0, d: 32 }], setbacks: [3, 2, 4, 2] }); window.__a3dRunAct('v:fit'); }); await w(700);
  let r = await slide(p, a, [-49, -6.4]); await shot('lot-setback'); ok(r.g && /On the setback line/.test(r.g.readout) && same(r.box[2][0], -12), 'it stops on the setback line', [r.g && r.g.readout, r.box]); await drop(p);
  r = await slide(p, a, [-3, 17.4]); ok(r.g && /On the lot line/.test(r.g.readout) && same(r.box[2][1], 17), 'and on the lot line', [r.g && r.g.readout, r.box]); await drop(p);
  r = await slide(p, a, [2, -11.6]); ok(r.g && /In line/.test(r.g.readout) && same(r.box[2][1], 6), "with the side of the building on the next lot, over the lot's edge", [r.g && r.g.readout, r.box]); await p.keyboard.press('Escape'); await p.mouse.up(); await w(200);
  const B = await box(p, a); r = await slide(p, a, [-20 - B[0][0] + .5, 17 - B[2][1] - .5]); ok(r.g && /Corner/.test(r.g.readout) && same(r.box[0][0], -20) && same(r.box[2][1], 17), "a corner of the lot is caught too", [r.g && r.g.readout, r.box]); await drop(p);
});
/* its switches, and a copy */
part('off-and-copy', async (p, ok, shot) => {
  const [a, b, c] = await town(p, [[-6, 22, 24, 14, 12], [36, 0, 22, 14, 9], [70, 0, 26, 14, 15]], { view: 'v:top' }), d = [9.2, -21.5], back = async () => { await p.keyboard.press('Escape'); await p.mouse.up(); await w(250); };
  const osnap = async (k, on) => { await p.evaluate(() => window.__a3dCommandRun('cmd:OSNAP')); await w(300); const e = p.locator('.a3d-dlg input[data-a3dos="' + k + '"]'); if (!(await e.count())) return false; if (on) await e.check(); else await e.uncheck(); await p.locator('.a3d-dlg [data-a3dlg="ok"]').click(); await w(200); return true; };
  ok(await osnap('gap', false), 'OSNAP has a box for equal gaps'); let r = await slide(p, a, d); ok(r.g && /In line$/.test(r.g.readout) && !gaps(r.g).length, 'off, it is only brought into line', r.g && r.g.readout); await back();
  await osnap('line', false); r = await slide(p, a, d); ok(r.g && !r.g.lines, 'both off, neither', r.g); await back(); await osnap('gap', true); await osnap('line', true);
  const snap = p.locator('#a3d-statusbar .a3d-stbtn', { hasText: /^Snap$/i }).first(); await snap.click(); await w(150); r = await slide(p, a, d); ok(r.g && !r.g.lines && !r.g.snapAt, 'with Snap off nothing pulls', r.g); await back(); await snap.click(); await w(200);
  r = await slide(p, c, [36.4, 2.6], { ctrl: true }); await p.keyboard.up('Control'); await shot('copy'); ok(r.id !== c, 'Ctrl makes a copy', r.id); ok(r.g && /equal gaps/i.test(r.g.readout) && gaps(r.g).join() === '10,10', 'and the copy keeps the gap of the row', r.g); await drop(p); ok((await solids(p)).length === 4, 'four buildings now');
});
/* an arrow of the full set of handles is pulled along itself */
part('arrow', async (p, ok, shot) => {
  const [a] = await town(p, [[-6, 22, 24, 14, 12], [36, 0, 22, 14, 9]], { view: 'v:top' }), at = await on(p, a);
  await sel(p, [a]); await w(150); await p.mouse.click(at[0], at[1], { button: 'right' }); await w(200); await p.locator('#a3d-objmenu button', { hasText: 'All handles' }).click(); await w(300);
  const h = await p.evaluate(() => { const g = window.__a3dGizmo(), m = g && g.arms.find((x) => Math.abs(x.dir[0]) > .9), q = document.getElementById('a3d-canvas').getBoundingClientRect(); return m && [q.x + m.x0 + (m.x1 - m.x0) * .8, q.y + m.y0 + (m.y1 - m.y0) * .8, m.sx * Math.sign(m.dir[0]), m.sy * Math.sign(m.dir[0])]; });
  await p.mouse.move(h[0], h[1]); await p.mouse.down(); for (let i = 1; i <= 10; i++) { await p.mouse.move(h[0] + h[2] * 40.6 * i / 10, h[1] + h[3] * 40.6 * i / 10); await w(20); }
  const g = await live(p), B = await box(p, a); await shot('arrow'); ok(g && g.kind === 'axis' && /In line$/.test(g.readout) && lines(g) === 1, 'an arrow is brought into line', g); ok(same(B[0][1], 47) && same(B[2][0], 15), 'and moves it along itself only', B); await p.mouse.up();
});
/* a drag among 100 masses keeps up */
part('speed', async (p, ok) => {
  /* rows of buildings, the eight round the one that moves out of its way */
  const L = Array.from({ length: 100 }, (_, i) => { const x = i % 10, z = (i / 10) | 0, off = i !== 55 && Math.abs(x - 5) < 2 && Math.abs(z - 5) < 2 ? 10 : 0; return [(x + off) * 34 + (i * 7 % 5) * .6, z * 26 + (i * 3 % 4) * .7, 20 + i % 3, 12 + i % 4, 9 + i % 7]; }), ids = await town(p, L, { view: 'v:top' }), id = ids[55], at = await on(p, id); await sel(p, [id]); await w(200);
  await p.mouse.move(at[0], at[1]); await p.mouse.down(); const t = Date.now(); await p.mouse.move(at[0] + 6, at[1]); const first = Date.now() - t; let c = 0;
  await p.evaluate(() => { window.__fr = []; let t = performance.now(), n = 0; (function f() { const q = performance.now(); window.__fr.push(q - t); t = q; if (++n < 4000) requestAnimationFrame(f); })(); });
  for (let i = 0; i < 160; i++) { const k = i / 160 * 6.28 * 3, R = 20 + i / 160 * 60; await p.mouse.move(at[0] + Math.cos(k) * R, at[1] + Math.sin(k) * R * .7); await w(10); if (i % 8 === 0 && (await live(p)).lines) c++; }
  const F = await p.evaluate(() => window.__fr.splice(5)), good = F.filter((x) => x < 33.4).length / F.length; await p.keyboard.press('Escape'); await p.mouse.up();
  console.log('   first move', first + ' ms', '| frames under 33 ms', (good * 100).toFixed(1) + ' %', '| slowest', Math.max(...F).toFixed(0) + ' ms', '| lined up', c + ' of 20'); ok(good >= 0.95, '95 % of frames under 33 ms', good); ok(first < 150, 'and it starts at once', first); ok(c > 0, 'it was brought into line on the way', c);
});
/* a finger */
part('phone', async (p, ok, shot) => {
  const [a] = await town(p, [[9, 27, 12, 9, 12], [0, -15.5, 12, 9, 9], [0, -.5, 12, 9, 9]], { view: 'v:top' }), at = await on(p, a), c = await p.context().newCDPSession(p), T = (type, q) => c.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ x: q[0], y: q[1] }] : [] }), ws = (v) => p.evaluate((x) => window.__a3dWorldToScreen(x), v);
  await sel(p, [a]); await w(200); const s = await ws([9, 0, 27]), t = await ws([.4, 0, 14.9]), d = [t[0] - s[0], t[1] - s[1]]; await T('touchStart', at); for (let i = 1; i <= 8; i++) { await T('touchMove', [at[0] + d[0] * i / 8, at[1] + d[1] * i / 8]); await w(30); } const g = await live(p); await shot('phone'); await T('touchEnd'); await w(250);
  const A = await box(p, a), snap = await p.evaluate(() => { const e = [...document.querySelectorAll('#a3d-statusbar .a3d-stbtn')].find((x) => /^Snap$/i.test(x.innerText.trim())), q = e.getBoundingClientRect(); return q.left >= 0 && q.right <= innerWidth && getComputedStyle(document.getElementById('a3d-ckeys')).display === 'none'; });
  ok(snap, 'no keys are named where there are none, so Snap is in reach'); ok(g && /In line, equal gaps$/.test(g.readout), 'a finger is helped too', g); ok(same(A[0][0], -6) && same(A[2][0], 10), 'and it stands in the row', A);
}, devices['iPhone 13']);

await runParts(PARTS, { viewport: WIDE });
