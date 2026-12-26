/* bim_phase381_height_handle_check.mjs -- V381 (docs/work-orders/v381/SPEC.md): the height handle over the chosen building's roof, by mouse and by finger.
     node tests/e2e/bim_phase381_height_handle_check.mjs [part ...]      SHOTS=dir keeps the pictures. The parts run three at a time. */
import { w, devices } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { box, sel, live, same, ws, town as build, on, runParts } from './helpers/masses.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; };
const held = (p) => p.evaluate(() => window.__a3dPushDrag()), undo = (p) => p.evaluate(() => window.__a3dUndoDepth()), face = (p) => p.evaluate(() => window.__a3dFace()), town = async (p, ...x) => { await p.evaluate(() => window.__a3dSetUnits('m')); return build(p, ...x); };
/* where the handle is on the page, or null; and what the hand would find there */
const handle = (p) => p.evaluate(() => { const g = window.__a3dPointer(), q = document.getElementById('a3d-canvas').getBoundingClientRect(); return g.roof && { x: q.x + g.roof.x, y: q.y + g.roof.y, stem: g.roof.stem, at: window.__a3dGizmoAt(g.roof.x, g.roof.y), clear: document.elementFromPoint(q.x + g.roof.x, q.y + g.roof.y).id === 'a3d-canvas' }; });
const click = async (p, id) => { const a = await on(p, id); await p.mouse.click(a[0], a[1]); await w(450); return a; }, top = async (p, id) => (await box(p, id))[1][1], up = async (p) => { await p.mouse.up(); await w(300); };
const three = [[-14, 6, 20, 14, 9], [16, 0, 22, 14, 13.4], [46, 0, 20, 14, 17]];
/* chosen with one click, its roof is dragged at once */
part('drag', async (p, ok, shot) => {
  const [a, b] = await town(p, three), u = await undo(p); await click(p, a); const h = await handle(p); await shot('rest');
  ok(h && h.stem && h.at === 'height' && h.clear, 'one click, and the handle stands over the roof, where a press reaches it', h);
  await p.mouse.move(h.x, h.y); await w(200); const hint = await p.evaluate(() => window.__a3dStatusHint()); ok(/height handle: drag to make it taller or lower/.test(hint), 'the bottom line says what it does', hint); await shot('hover');
  await p.mouse.down(); ok(await undo(p) === u && !(await face(p)), 'a press alone changes nothing'); await p.keyboard.down('Shift');
  const s = await ws(p, [-14, 9, 6]), t = await ws(p, [-14, 13.31, 6]); for (let i = 1; i <= 8; i++) { await p.mouse.move(h.x + (t[0] - s[0]) * i / 8, h.y + (t[1] - s[1]) * i / 8); await w(30); }
  /* the press was with Shift up, so Shift now only lets go */
  let d = await held(p); ok(d && d.free && !d.ht && Math.abs(await top(p, a) - 13.31) < 0.25, 'with Shift held the roof is where the pointer took it', [await top(p, a), d]);
  await p.keyboard.up('Shift'); await p.mouse.move(h.x + t[0] - s[0] + .01, h.y + t[1] - s[1]); await w(150); d = await held(p); await shot('level');
  ok(same(await top(p, a), 13.4) && /^HEIGHT 13\.4 m +\+4\.4 m +Roofs level +\d+ storeys?$/.test(d.readout), 'let go of Shift, it is level with the neighbour; the read-out has its height, how far, and its storeys', d.readout);
  await up(p); const B = await box(p, a), h2 = await handle(p), sl = await p.evaluate(() => window.__a3dBimSel.get().sel);
  ok(same(B[1][0], 0) && same(B[1][1], 13.4) && await undo(p) === u + 1, 'let go, it stands there: one undo step', [B[1], await undo(p) - u]); ok(!(await face(p)) && sl === a && h2 && h2.y < h.y - 5, 'the building is still chosen, whole, and the handle went up with it', [sl, h.y, h2]);
  await p.mouse.move(h2.x, h2.y); await p.mouse.down(); await p.mouse.move(h2.x, h2.y + 60, { steps: 6 }); await w(100); const low = await top(p, a); await p.keyboard.press('Escape'); await up(p); ok(low < 13.3 && same(await top(p, a), 13.4) && !(await face(p)) && await undo(p) === u + 1, 'Escape in the middle of a drag puts it back', [low, await top(p, a)]);
  await p.keyboard.press('Control+z'); await w(400); ok(same(await top(p, a), 9), 'undo puts it back to 9 m', await top(p, a));
  await sel(p, []); const at = await click(p, a), was = await box(p, a); await p.mouse.move(at[0], at[1]); await p.mouse.down(); await p.mouse.move(at[0] - 60, at[1] + 20, { steps: 6 }); await w(80); await up(p); const now = await box(p, a);
  ok(same(now[1][0], 0) && same(now[1][1], 9) && Math.abs(now[0][0] - was[0][0]) + Math.abs(now[2][0] - was[2][0]) > 1, 'a drag on the building itself still slides it, flat', [was, now]);
  ok(same(await top(p, b), 13.4), 'and the neighbour never moved');
});
/* a click types it, and a number typed in a drag */
part('type', async (p, ok, shot) => {
  const [a] = await town(p, three), u = await undo(p); await click(p, a); let h = await handle(p); await p.mouse.move(h.x, h.y); await p.mouse.down(); await p.mouse.up(); await w(700); let v = await p.evaluate(() => window.__a3dValueBox()); await shot('type');
  ok(v && v.label === 'Height' && parseFloat(v.value) === 9 && v.focused, 'a click asks for its height, with today\'s in it', v); await p.keyboard.press('Control+a'); await p.keyboard.type('18.5'); await p.keyboard.press('Enter'); await w(400);
  ok(same(await top(p, a), 18.5) && same((await box(p, a))[1][0], 0) && await undo(p) === u + 1 && !(await face(p)), '18.5 and Enter: that high, on the ground, one undo step', await box(p, a));
  h = await handle(p); await p.mouse.move(h.x, h.y); await p.mouse.down(); await p.mouse.up(); await w(700); await p.keyboard.press('Control+a'); await p.keyboard.type('-3'); await p.keyboard.press('Enter'); await w(200); v = await p.evaluate(() => window.__a3dValueBox()); ok(v && /more than nought/.test(v.error) && same(await top(p, a), 18.5), 'a height under nought is refused, and says why', v); await p.keyboard.press('Escape'); await w(200);
  h = await handle(p); await p.mouse.move(h.x, h.y); await p.mouse.down(); await p.mouse.move(h.x, h.y - 30, { steps: 4 }); await p.keyboard.type('2'); await w(80); const d = await held(p); await p.keyboard.press('Enter'); await w(250); await up(p); ok(d && d.typing === '2' && same(await top(p, a), 20.5) && !(await face(p)), '2 and Enter in a drag up: 2 m more', [d && d.typing, await top(p, a)]);
});
/* a podium and its tower; where there is no handle */
part('where', async (p, ok, shot) => {
  const [pod, tow, by] = await town(p, [[0, 0, 40, 30, 8], [-6, 0, 14, 14, 24], [50, 0, 14, 14, 11]]); await p.evaluate((i) => window.__a3dTestObjSet(i, 'pos', [-6, 8, 0]), tow); await sel(p, [pod]); await w(300);
  let h = await handle(p); ok(h && h.at === 'height', 'a podium has one, clear of it', h); await p.mouse.move(h.x, h.y); await p.mouse.down(); await p.mouse.move(h.x, h.y - 40, { steps: 6 }); await w(120); await shot('tower'); await up(p);
  const P = await box(p, pod), T = await box(p, tow); ok(P[1][1] > 9 && same(T[1][0], P[1][1]) && same(T[1][1] - T[1][0], 24), 'the tower on it goes up with its roof, as tall as it was', [P[1], T[1]]); await p.keyboard.press('Control+z'); await w(300); ok(same((await box(p, tow))[1][0], 8) && same(await top(p, pod), 8), 'one undo puts both back');
  await sel(p, [pod, by]); await w(200); ok(!(await handle(p)), 'none for several'); await sel(p, [by]); await p.evaluate(() => window.__a3dHandles('full')); await w(200); ok(!(await handle(p)), 'none with All handles: that has its own'); await p.evaluate(() => window.__a3dHandles('simple')); await w(200); ok(!!(await handle(p)), 'back with the simple ones');
  for (const v of ['v:top', 'v:front', 'v:iso']) { await p.evaluate((x) => window.__a3dCommandRun('act:' + x), v); await w(900); h = await handle(p); ok(v === 'v:top' ? !h : !!h && h.at === 'height', v === 'v:top' ? 'none in a plan' : 'one from ' + v.slice(2), h); }
  /* round the building, near and far: never on it, and always where a press finds it */
  let n = 0, bad = []; for (const out of [0, 1]) { for (let i = 0; i < 8; i++) { h = await handle(p); const c = await p.evaluate(() => { const g = window.__a3dPointer(); return { k: g.knob, r: g.roof, hit: g.roof && !!window.__a3dPickAt(g.roof.x, g.roof.y) && (window.__a3dPickAt(g.roof.x, g.roof.y).id || window.__a3dPickAt(g.roof.x, g.roof.y)) }; }); if (h) n++; if (h && (h.at !== 'height' || c.hit === by || (c.k && Math.hypot(c.k[0] - c.r.x, c.k[1] - c.r.y) < 30))) bad.push([i, h, c]);
    await p.mouse.move(700, 640); await p.mouse.down(); await p.mouse.move(760, 640 + (i % 2 ? 25 : -25), { steps: 3 }); await p.mouse.up(); await w(200); await sel(p, [by]); } for (let k = 0; k < 3; k++) { await p.locator('button[aria-label="Zoom Out"]').first().click(); await w(80); } }
  ok(n >= 14 && !bad.length, 'from ' + n + ' of 16 views it is there, never on its building or on the turn knob', [n, bad.slice(0, 2)]);
});
/* what else has a level top: a cylinder, a wall, a column */
part('kinds', async (p, ok, shot) => {
  await town(p, [[60, 60, 10, 10, 6]]); const mk = { cylinder: () => { const o = window.__a3dAdd('cyl', {}); return o.id; }, wall: () => window.__a3dWall([[0, 0], [6, 0]], 0.3, 3, 'center', false), column: () => window.__a3dColumnAt([20, 0], 0, 1, 1, 9) };
  for (const n in mk) {
    const r = await p.evaluate(`(${mk[n]})()`), id = r && r.id || r; await sel(p, [id]); await p.evaluate(() => window.__a3dRunAct('v:fit')); await w(700); const h = await handle(p); ok(h && h.at === 'height' && h.clear, 'a ' + n + ' has one', [id, h]); if (!h) continue;
    const y = () => p.evaluate((i) => { const o = window.__a3dObjSnapshot(i); return o.bim ? o.bim.height : o.prm.Height; }, id), y0 = await y(), u = await undo(p);
    await p.mouse.move(h.x, h.y); await p.mouse.down(); await p.mouse.move(h.x, h.y - 40, { steps: 5 }); await w(80); const d = await held(p); await shot(n); await up(p); ok(await y() > y0 && await undo(p) === u + 1 && !(await face(p)) && /^HEIGHT/.test(d.readout), 'and it goes taller', [y0, await y(), d]);
  }
});
/* by finger */
part('phone', async (p, ok, shot) => {
  const [a] = await town(p, [[0, 0, 20, 14, 9]]); const q = await on(p, a); await p.touchscreen.tap(q[0], q[1]); await w(600); const h = await handle(p); await shot('phone'); ok(h && h.at === 'height' && h.clear, 'a tap on the building, and the handle is there', h);
  const c = await p.context().newCDPSession(p), t = (type, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: h.x, y }] }); await t('touchStart', h.y); for (let i = 1; i <= 10; i++) { await t('touchMove', h.y - i * 5); await w(20); } await w(100); const d = await held(p); await shot('phone_drag'); await t('touchEnd'); await w(400);
  const B = await box(p, a); ok(d && /^HEIGHT/.test(d.readout) && B[1][1] > 10 && same(B[1][0], 0) && !(await face(p)), 'a finger drags the roof up; the building stays chosen', [d, B[1]]);
}, { ...devices['iPhone 13'] });
/* a hundred masses, V380's scene. A closer one is slower here for any push, old or new: the drawing is done without a graphics card */
part('speed', async (p, ok) => {
  const L = Array.from({ length: 100 }, (_, i) => [(i % 10) * 34 + (i * 7 % 5) * .6, ((i / 10) | 0) * 26 + (i * 3 % 4) * .7, 20 + i % 3, 12 + i % 4, 9 + i % 7]), ids = await town(p, L); await sel(p, [ids[55]]); await w(400); const h = await handle(p); ok(!!h, 'a handle among a hundred', h); if (!h) return;
  await p.mouse.move(h.x, h.y); await p.mouse.down(); await p.evaluate(() => { const T = window.__T = []; let l = performance.now(); (function f() { const n = performance.now(); T.push(n - l); l = n; if (window.__T) requestAnimationFrame(f); })(); });
  for (let i = 1; i <= 90; i++) { await p.mouse.move(h.x, h.y - i); await w(8); } const T = await p.evaluate(() => { const t = window.__T.slice(1); window.__T = null; return t; }); await up(p); const s = T.slice().sort((x, y) => x - y), late = T.filter((x) => x > 33.4).length;
  console.log('  frames ' + T.length + ', middle ' + s[s.length >> 1].toFixed(1) + ' ms, slowest ' + s[s.length - 1].toFixed(1) + ' ms, over 33 ms ' + late); ok(late <= T.length * 0.05, '95 of 100 frames under 33 ms', [T.length, late, s.slice(-4)]);
});
await runParts(PARTS);
