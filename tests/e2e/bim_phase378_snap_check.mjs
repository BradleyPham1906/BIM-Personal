/* bim_phase378_snap_check.mjs -- V378 (docs/work-orders/v378/SPEC.md): a dragged building catches the corners and midpoints of the others.
     node tests/e2e/bim_phase378_snap_check.mjs [part ...]      SHOTS=dir keeps the pictures. The parts run three at a time. */
import { open, w, devices } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { WIDE } from './helpers/masses.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; };
const solids = (p) => p.evaluate(() => window.__a3dState().objs.filter((o) => o.t === 'solid'));
const verts = (p, id) => p.evaluate((i) => { const o = window.__a3dObjSnapshot(i), q = o.pos || [0, 0, 0]; return o.mesh.v.map((v) => v.map((x, k) => x + q[k])); }, id);
const sel = (p, a) => p.evaluate((x) => { window.__a3dSelectFor(x); }, a);
const live = (p) => p.evaluate(() => window.__a3dGizmoDrag());
/* one mass at the origin, three steps out: the points of the drawing that are on it */
async function mass(p, { view = 'v:iso', out = 3 } = {}) {
  await p.keyboard.press('Shift+F10'); await w(200); await p.locator('#a3d-objmenu button', { hasText: 'Draw a mass' }).click(); await w(600); await p.keyboard.press('Escape'); await w(300);
  const id = (await solids(p))[0].id;
  await p.evaluate((v) => window.__a3dCommandRun('act:' + v), view); await w(700);
  for (let i = 0; i < out; i++) { await p.locator('button[aria-label="Zoom Out"]').first().click(); await w(80); } await w(700);
  return { id, ...(await look(p)) };
}
async function look(p) {
  const r = await p.evaluate(() => { const q = document.getElementById('a3d-canvas').getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height }; });
  /* the points of a grid where the drawing is not covered, and what is under each */
  const G = await p.evaluate((q) => { const L = []; for (let j = 0; j < 60; j++) for (let i = 0; i < 80; i++) { const x = q.x + q.w * (i + .5) / 80, y = q.y + q.h * (j + .5) / 60, e = document.elementFromPoint(x, y); if (e && e.id === 'a3d-canvas') { const o = window.__a3dPickAt(x - q.x, y - q.y); L.push([x, y, o ? o.id || o : null]); } } return L; }, r);
  const on = G.filter((g) => g[2]), mx = on.reduce((s, g) => s + g[0], 0) / on.length, my = on.reduce((s, g) => s + g[1], 0) / on.length;
  const at = on.slice().sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my))[0], off = G.filter((g) => !g[2]).sort((a, b) => Math.hypot(b[0] - mx, b[1] - my) - Math.hypot(a[0] - mx, a[1] - my))[0];
  return { r, on, at, off };
}
/* a second mass, moved from the first by [x, y, z]; the first is a, the second b */
async function two(p, v, o, k) { await mass(p, o); return beside(p, (await solids(p))[0].id, v, k); }
async function beside(p, a, v, k = 1) {   /* k: the second's size in plan, of the first's */
  const b = await p.evaluate(({ a, v }) => { window.__a3dSelectFor([a]); window.__a3dRunAct('m:dup'); const b = window.__a3dState().objs.filter((x) => x.t === 'solid' && x.id !== a)[0].id, q = window.__a3dObjSnapshot(b).pos, r = window.__a3dObjSnapshot(a).pos; window.__a3dMoveObjects([b], r[0] + v[0] - q[0], r[1] + v[1] - q[1], r[2] + v[2] - q[2]); window.__a3dSelectFor([]); return b; }, { a, v });
  if (k !== 1) await p.evaluate(({ b, k }) => { const m = window.__a3dObjSnapshot(b).mesh; m.v = m.v.map((q) => [q[0] * k, q[1], q[2] * k]); window.__a3dTestObjSet(b, 'mesh', m); }, { b, k });
  await p.evaluate(() => { const c = document.querySelector('#a3d-path [aria-expanded="true"]'); if (c) c.click(); });   /* a phone's path card lies over the drawing */
  await p.evaluate(() => window.__a3dRunAct('v:fit')); await w(900); const B = await box(p, a), L = await look(p), on = L.on.filter((q) => q[2] === a), mx = on.reduce((s, q) => s + q[0], 0) / on.length, my = on.reduce((s, q) => s + q[1], 0) / on.length;
  return { a, b, lo: B.map((q) => q[0]), hi: B.map((q) => q[1]), r: L.r, at: on.sort((s, t) => Math.hypot(s[0] - mx, s[1] - my) - Math.hypot(t[0] - mx, t[1] - my))[0] };
}
/* presses the first at its middle and carries its point S until it is off px from the point T on the screen; the pointer is left down there */
async function carry(p, m, S, T, off = [5, 3], press = true) {
  if (press) { await sel(p, [m.a]); await w(200); }   /* V407: choosing it opens the panel, which moves what is drawn a little */
  const s0 = await p.evaluate((q) => window.__a3dWorldToScreen(q), S), t0 = await p.evaluate((q) => window.__a3dWorldToScreen(q), T), v0 = (await verts(p, m.a))[0]; let q = [m.at[0], m.at[1]], d = [t0[0] - s0[0] + off[0], t0[1] - s0[1] + off[1]];
  if (press) { await p.mouse.move(q[0], q[1]); await p.mouse.down(); }
  for (let i = 0; i < 14; i++) {
    q = [q[0] + d[0], q[1] + d[1]]; await p.mouse.move(q[0], q[1], { steps: 3 }); await w(40);
    const g = await live(p), v = (await verts(p, g && g.copies ? g.copies[0] : m.a))[0], now = [0, 1, 2].map((k) => S[k] + v[k] - v0[k]);
    if (g && g.snapAt && Math.hypot(now[0] - T[0], now[2] - T[2]) < 1e-6) return { q, g, hit: true };
    const s = await p.evaluate((x) => window.__a3dWorldToScreen(x), now); d = [t0[0] - s[0] + off[0], t0[1] - s[1] + off[1]]; if (Math.hypot(...d) < 0.6) break;
  }
  return { q, g: await live(p), hit: false };
}
const box = async (p, id) => { const V = await verts(p, id); return [0, 1, 2].map((k) => [Math.min(...V.map((q) => q[k])), Math.max(...V.map((q) => q[k]))]); };
const same = (a, b) => Math.abs(a - b) < 1e-6;

/* its near corner on the other's corner, in 3D: base and side in line, nothing lifted */
part('corner-3d', async (p, ok, shot) => {
  const m = await two(p, [32, 0, 5]), S = [m.hi[0], m.lo[1], m.hi[2]], T = [m.lo[0] + 32, m.lo[1], m.hi[2] + 5], u = await p.evaluate(() => window.__a3dUndoDepth()), r = await carry(p, m, S, T); await shot('corner-3d');
  ok(r.hit, 'a corner five pixels off is caught', r.g); ok(/Corner/.test(r.g.readout), 'and says Corner', r.g.readout); ok(r.g.snapAt && (await verts(p, m.b)).some((q) => q.every((x, k) => same(x, r.g.snapAt[k]))), 'the mark is on a corner of the other', r.g.snapAt); ok(r.g.snapAt && r.g.snapAt[1] > m.lo[1] + 1, 'one the buildings do not hide', r.g.snapAt);
  await p.mouse.up(); await w(250); const A = await box(p, m.a), B = await box(p, m.b); ok(same(A[0][1], B[0][0]) && same(A[2][1], B[2][1]) && same(A[1][0], B[1][0]), 'let go, the two touch, their sides in line', [A, B]);
  ok(await p.evaluate(() => window.__a3dUndoDepth()) === u + 1, 'one undo step');
  /* touching, it is parted by a little: where it stands is not a catch */
  await sel(p, []); await w(200); const L = await look(p), q = L.on.filter((x) => x[2] === m.a).sort((s, t) => s[0] - t[0]); const at = q[Math.floor(q.length / 4)]; await sel(p, [m.a]); await p.mouse.move(at[0], at[1]); await p.mouse.down(); await p.mouse.move(at[0] - 3, at[1], { steps: 2 }); await p.mouse.move(at[0] - 7, at[1], { steps: 2 }); await w(80); const C = await box(p, m.a); await p.mouse.up(); ok(A[0][1] - C[0][1] > 0.01, 'and seven pixels part them again', A[0][1] - C[0][1]);
});
/* in plan, a corner on the middle of a side, then a middle on a corner */
part('midpoint-plan', async (p, ok, shot) => {
  const m = await two(p, [34, 0, 6], { view: 'v:top' }, 0.6), B = await box(p, m.b), my = (m.lo[2] + m.hi[2]) / 2, by = (B[2][0] + B[2][1]) / 2;
  let r = await carry(p, m, [m.hi[0], m.lo[1], m.lo[2]], [B[0][0], m.lo[1], by]); await shot('midpoint-plan'); ok(r.hit, 'a corner is caught by the middle of a side', r.g); ok(/Midpoint/.test(r.g.readout), 'and says Midpoint', r.g.readout);
  await p.keyboard.press('Escape'); await p.mouse.up(); await w(250); const A = await box(p, m.a); ok(same(A[0][1], m.hi[0]) && same(A[2][0], m.lo[2]), 'Escape puts it back', A);
  r = await carry(p, m, [m.hi[0], m.lo[1], my], [B[0][0], m.lo[1], B[2][0]]); ok(r.hit && /Corner/.test(r.g.readout), 'the middle of its side is caught by a corner', r.g); await p.mouse.up();
  await w(200); await p.evaluate(() => window.__a3dUndo()); await w(200); r = await carry(p, m, [m.hi[0], m.lo[1], my], [B[0][0], m.lo[1], by]); ok(r.hit && /Midpoint/.test(r.g.readout), 'and middle on middle centres them', r.g); await p.mouse.up();
});
/* a tower on a podium: its base corner on the podium's roof corner */
part('on-top', async (p, ok, shot) => {
  await p.evaluate(() => { const C = CanvasRenderingContext2D.prototype, f = C.roundRect; C.roundRect = function (x, y, ww, h) { if (h === 20) { window.__hud = [x, y, ww]; window.__hudCv = this.canvas; } return f.apply(this, arguments); }; });
  await mass(p); const a = (await solids(p))[0].id, H = await box(p, a), h = H[1][1] - H[1][0];
  const m = await beside(p, a, [32, -h, 4]); const r = await carry(p, m, [m.hi[0], m.lo[1], m.hi[2]], [m.hi[0] + 32, m.lo[1], m.hi[2] + 4]); await shot('on-top'); ok(r.hit && /Corner/.test(r.g.readout), "its base is caught by the roof's corner", r.g);
  /* four corners meet at once: the one marked is the front one, and the read-out is clear of Properties */
  const deep = await p.evaluate((c) => c.map((q) => window.__a3dDgToScreen(q)[2]), [[m.lo[0], m.lo[2]], [m.hi[0], m.lo[2]], [m.hi[0], m.hi[2]], [m.lo[0], m.hi[2]]].map((q) => [q[0] + 32, m.lo[1], q[1] + 4])), mark = await p.evaluate((q) => window.__a3dDgToScreen(q)[2], r.g.snapAt);
  ok(same(mark, Math.min(...deep)), 'the mark is on the front corner, not on one the buildings hide', [mark, deep]);
  const hud = await p.evaluate(() => { const c = document.getElementById('a3d-right').getBoundingClientRect(); return { h: window.__hud, right: window.__hud && window.__hudCv.getBoundingClientRect().left + window.__hud[0] + window.__hud[2], panel: c.width ? c.left : innerWidth }; });
  ok(hud.h && hud.right <= hud.panel, 'and what it says is not under Properties', hud); await p.mouse.up();
});
/* Snap off: nothing is caught. Ctrl: the copy is caught by the one it was made from */
part('off-and-copy', async (p, ok, shot) => {
  const m = await two(p, [34, 0, 6], { view: 'v:top' }), S = [m.hi[0], m.lo[1], m.hi[2]], T = [m.lo[0] + 34, m.lo[1], m.hi[2] + 6]; const snap = p.locator('#a3d-statusbar .a3d-stbtn', { hasText: /^Snap$/i }).first();
  await snap.click(); await w(150); let r = await carry(p, m, S, T); ok(!r.hit && !(r.g && r.g.snapAt), 'with Snap off nothing is caught', r.g); await p.keyboard.press('Escape'); await p.mouse.up(); await snap.click(); await w(200);
  await sel(p, [m.a]); await p.evaluate((b) => window.__a3dMoveObjects([b], 0, 0, 200), m.b); await w(200); const ww = m.hi[0] - m.lo[0]; await p.keyboard.down('Control'); r = await carry(p, m, [m.lo[0], m.lo[1], m.lo[2]], [m.lo[0], m.lo[1], m.hi[2]], [4, 4]); await shot('copy'); ok(r.hit, 'a copy is caught by the building it was made from', r.g); await p.mouse.up(); await p.keyboard.up('Control'); await w(250); ok((await solids(p)).length === 3, 'and there is a copy');
});
/* a drag among 100 masses keeps up */
part('speed', async (p, ok) => {
  await mass(p);
  for (let k = 0; k < 7 && (await solids(p)).length < 100; k++) { const ids = (await solids(p)).map((o) => o.id); await p.evaluate(({ L, k }) => { window.__a3dSelectFor(L.slice(0, 100 - L.length)); const was = new Set(window.__a3dState().objs.map((o) => o.id)); window.__a3dRunAct('m:dup'); const N = window.__a3dState().objs.map((o) => o.id).filter((i) => !was.has(i)); window.__a3dMoveObjects(N, k % 2 ? (30 << (k >> 1)) : 0, 0, k % 2 ? 0 : (30 << (k >> 1))); }, { L: ids, k }); await w(300); }
  await sel(p, []); await p.evaluate(() => window.__a3dRunAct('v:fit')); await w(900); const m = await look(p), n = (await solids(p)).length; ok(n >= 100, '100 masses', n);
  await sel(p, [m.at[2]]); const run = async () => { await p.mouse.move(m.at[0], m.at[1]); await p.mouse.down(); const t = Date.now(); await p.mouse.move(m.at[0] + 6, m.at[1]); const first = Date.now() - t; await p.evaluate(() => { window.__fr = []; let t = performance.now(), n = 0; (function f() { const q = performance.now(); window.__fr.push(q - t); t = q; if (++n < 4000) requestAnimationFrame(f); })(); }); let c = 0; for (let i = 0; i < 160; i++) { const a = i / 160 * 6.28 * 3; await p.mouse.move(m.at[0] + Math.cos(a) * 120, m.at[1] + Math.sin(a) * 90); await w(10); if (i % 8 === 0 && (await live(p)).snapAt) c++; } const F = await p.evaluate(() => window.__fr.splice(5)); await p.keyboard.press('Escape'); await p.mouse.up(); await w(300); return { good: F.filter((x) => x < 33.4).length / F.length, slow: Math.max(...F), first, c }; };
  const on = await run(); console.log('   first move', on.first + ' ms', '| frames under 33 ms', (on.good * 100).toFixed(1) + ' %', '| slowest', on.slow.toFixed(0) + ' ms', '| caught', on.c); ok(on.good >= 0.95, '95 % of frames under 33 ms', on); ok(on.first < 150, 'and it starts at once', on.first); ok(on.c > 0, 'something was caught on the way', on.c);
});
/* a finger */
part('phone', async (p, ok, shot) => {
  const m = await two(p, [0, 0, 34], { view: 'v:top', out: 0 }), c = await p.context().newCDPSession(p), T = (type, q) => c.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ x: q[0], y: q[1] }] : [] });
  await shot('phone-two'); await sel(p, [m.a]); await w(200); const s = await p.evaluate((q) => window.__a3dWorldToScreen(q), [m.lo[0], 0, m.hi[2]]), t = await p.evaluate((q) => window.__a3dWorldToScreen(q), [m.lo[0], 0, m.lo[2] + 34]), d = [t[0] - s[0] + 4, t[1] - s[1] + 4]; await T('touchStart', m.at); for (let i = 1; i <= 8; i++) { await T('touchMove', [m.at[0] + d[0] * i / 8, m.at[1] + d[1] * i / 8]); await w(30); } const g = await live(p); await shot('phone'); await T('touchEnd'); await w(250);
  const A = await box(p, m.a), B = await box(p, m.b); ok(!!(g && g.snapAt), 'a finger catches it too', g); ok(same(A[2][1], B[2][0]) && same(A[0][0], B[0][0]), 'and it lands on the corner', [A, B]);
}, devices['iPhone 13']);

const pick = process.argv.slice(2), names = Object.keys(PARTS).filter((n) => !pick.length || pick.includes(n)); let bad = 0, all = 0;
const run = async (n) => {
  const { page, errs, shot, close } = await open({ viewport: WIDE, ...PARTS[n].ctx }), out = [], ok = (v, t, x) => { all++; if (!v) bad++; out.push((v ? '  ok   ' : '  FAIL ') + t + (v || x === undefined ? '' : '  ' + JSON.stringify(x))); };
  try { await PARTS[n].f(page, ok, shot); } catch (e) { ok(false, 'ran to the end', String(e).slice(0, 300)); }
  ok(!errs.length, 'no page errors', errs); await close(); console.log(n + '\n' + out.join('\n'));
};
const quiet = names.filter((n) => n === 'speed'), rest = names.filter((n) => n !== 'speed');
await Promise.all([0, 1, 2].map(async () => { while (rest.length) await run(rest.shift()); })); for (const n of quiet) await run(n);   /* the measured one alone */
console.log((all - bad) + ' of ' + all + ' pass'); process.exit(bad ? 1 : 0);
