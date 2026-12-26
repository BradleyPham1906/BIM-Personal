/* bim_phase380_heights_check.mjs -- V380 (docs/work-orders/v380/SPEC.md): a roof that is pushed and a building that is lifted are pulled level with what is near; several are
   chosen one by one, and spaced evenly.
     node tests/e2e/bim_phase380_heights_check.mjs [part ...]      SHOTS=dir keeps the pictures. The parts run three at a time. */
import { w, devices } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { box, sel, live, same, ws, town as build, on, drop, runParts } from './helpers/masses.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; };
const held = (p) => p.evaluate(() => window.__a3dPushDrag()), undo = (p) => p.evaluate(() => window.__a3dUndoDepth());
const keys = (p) => p.evaluate(() => { const e = document.getElementById('a3d-ckeys'); return e && getComputedStyle(e).display !== 'none' ? e.innerText.replace(/\s+/g, ' ') : ''; }), toast = (p) => p.evaluate(() => (document.getElementById('a3d-toast') || {}).innerText || '');
const chosen = (p) => p.evaluate(() => { const s = window.__a3dBimSel.get(); return { sel: s.sel, sel2: s.sel2, set: (s.set || []).slice() }; }), town = async (p, ...x) => { await p.evaluate(() => window.__a3dSetUnits('m')); return build(p, ...x); };
/* the roof's arrow, as drawn, once its roof is held */
async function arrow(p, id) {
  await p.keyboard.press('Escape'); await w(150); const at = await on(p, id); await sel(p, [id]); await w(120); await p.mouse.dblclick(at[0], at[1]); await w(300);
  return p.evaluate(() => { const q = document.getElementById('a3d-canvas').getBoundingClientRect(), g = window.__a3dFace(); return g && g.arrow && [q.x + g.arrow.x1, q.y + g.arrow.y1]; });
}
/* pulls it until top (or base) k of id is at h, Shift held so that nothing holds it; then lets Shift go. The pointer is left down */
async function rise(p, id, q, k, h, read) {
  let now; await p.mouse.move(q[0], q[1] - 6, { steps: 2 }); q = [q[0], q[1] - 6]; await p.keyboard.down('Shift');
  for (let i = 0; i < 25; i++) {
    await p.mouse.move(q[0], q[1], { steps: 2 }); await w(30); const B = await box(p, id); now = B[1][k]; if (Math.abs(h - now) < 0.004) break;
    const c = [(B[0][0] + B[0][1]) / 2, (B[2][0] + B[2][1]) / 2], s = await ws(p, [c[0], now, c[1]]), t = await ws(p, [c[0], h, c[1]]); q = [q[0] + t[0] - s[0], q[1] + t[1] - s[1]];
  }
  const free = await read(p); await p.keyboard.up('Shift'); await p.mouse.move(q[0] + .01, q[1]); await w(120);
  return { q, was: now, free, d: await read(p), box: await box(p, id) };
}
const push = async (p, id, h) => { const a = await arrow(p, id); await p.mouse.move(a[0], a[1]); await p.mouse.down(); return rise(p, id, a, 1, h, held); };
const lift = async (p, id, k, h) => { const a = await on(p, id); await sel(p, [id]); await w(120); await p.keyboard.down('Alt'); await p.mouse.move(a[0], a[1]); await p.mouse.down(); const r = await rise(p, id, a, k, h, live); await p.keyboard.up('Alt'); return r; };
const cancel = async (p) => { await p.keyboard.press('Escape'); await p.mouse.up(); await w(200); };
/* how many of the drawing's pixels in the box of this one on the screen have the blue of what is chosen */
async function blue(p, id) {
  const B = await box(p, id), P = []; for (const x of B[0]) for (const y of B[1]) for (const z of B[2]) P.push(await ws(p, [x, y, z])); const X = P.map((q) => q[0]), Y = P.map((q) => q[1]), clip = { x: Math.min(...X) - 2, y: Math.min(...Y) - 2, width: Math.max(...X) - Math.min(...X) + 4, height: Math.max(...Y) - Math.min(...Y) + 4 };
  const png = (await p.screenshot({ clip })).toString('base64'); return p.evaluate(async (b) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (d[k + 2] > 170 && d[k + 2] - d[k] > 60 && d[k + 1] > 110) n++; return n; }, png);
}

const three = [[-14, 6, 20, 14, 9], [16, 0, 22, 14, 13.4], [46, 0, 20, 14, 17]];
/* a roof pushed up among its neighbours */
part('roof', async (p, ok, shot) => {
  const [a] = await town(p, three), u = await undo(p); let r = await push(p, a, 13.31); await shot('roof');
  ok(r.free && !r.free.ht && r.free.free, 'with Shift held nothing holds it', r.free); ok(same(r.box[1][1], 13.4), 'let go of Shift, it is level with the neighbour', r.box[1]);
  ok(r.d && /^HEIGHT 13\.4 m +\+4\.4 m +Roofs level$/.test(r.d.readout), 'the read-out: its height, how far, and Roofs level', r.d && r.d.readout); ok(r.d.ht && r.d.ht.D.length === 1 && r.d.ht.D[0].y === 13.4 && !r.d.ht.D[0].on && !!r.d.ht.J, 'the neighbour\'s roof is outlined, with a line across to it', r.d.ht);
  ok(/Shift/.test(await keys(p)) && /move freely/.test(await keys(p)), 'the bottom line names Shift', await keys(p)); await drop(p); const B = await box(p, a); ok(same(B[1][1], 13.4) && same(B[1][0], 0), 'let go, it stands exactly there', B[1]); ok(await undo(p) === u + 1, 'one undo step');
  r = await push(p, a, 17.06); ok(same(r.box[1][1], 17) && /Roofs level/.test(r.d.readout), 'and on to the taller one', r.d && r.d.readout); await drop(p);
  r = await push(p, a, 15.4); ok(same(r.box[1][1], r.was) || !/Roofs/.test(r.d.readout), 'between the two it is the hand\'s', [r.was, r.box[1][1], r.d.readout]); await cancel(p); ok(same((await box(p, a))[1][1], 17), 'Escape puts it back');
});
/* what turns it off */
part('off', async (p, ok) => {
  const [a] = await town(p, three), snaps = (o) => p.evaluate((x) => window.__a3dOsnapSet ? window.__a3dOsnapSet(x) : null, o);
  await p.keyboard.press('F3'); await w(150); let r = await push(p, a, 13.31); ok(Math.abs(r.box[1][1] - 13.31) < 0.2 && !same(r.box[1][1], 13.4) && !r.d.ht, 'F3 turns it off: the roof is where the pointer is, to the pixel', [r.was, r.box[1][1], r.d.readout]); await cancel(p); await p.keyboard.press('F3'); await w(150);
  const at = await arrow(p, a); await p.keyboard.down('Shift'); await p.mouse.move(at[0], at[1]); await p.mouse.down(); let seen = 0; const s = await ws(p, [-14, 9, 6]), t = await ws(p, [-14, 13.4, 6]), full = (s[1] - t[1]) * 4; for (let i = 1; i <= 40; i++) { await p.mouse.move(at[0], at[1] - full * i / 40); await w(8); const d = await held(p); if (d && d.ht) seen++; }
  const d = await held(p); ok(d && d.fine && !seen, 'Shift at the press moves it slowly, and no height holds it', [seen, d]); await cancel(p); await p.keyboard.up('Shift');
  r = await push(p, a, 13.31); ok(same(r.box[1][1], 13.4), 'and it is back on after both', r.box[1]); await cancel(p);
});
/* a building lifted: its roof level with a neighbour's, its base onto the roof below it */
part('lift', async (p, ok, shot) => {
  const [a, , c] = await town(p, [[-24, 0, 16, 14, 9], [6, 0, 24, 18, 12], [40, 0, 24, 18, 6], [40, 1, 10, 8, 10]]), top = (await p.evaluate(() => window.__a3dState().objs.filter((o) => o.t === 'solid').map((o) => o.id)))[3], u = await undo(p); let r = await lift(p, a, 1, 11.92); await shot('lift');
  ok(r.free && !r.free.ht, 'with Shift held nothing holds it', r.free); ok(same(r.box[1][1], 12) && same(r.box[1][0], 3), 'its roof comes level with the neighbour\'s', r.box[1]); ok(r.d && /Roofs level/.test(r.d.readout), 'and it says so', r.d && r.d.readout); await drop(p); ok(await undo(p) === u + 1, 'one undo step'); ok(same((await box(p, a))[1][0], 3), 'let go, it stays there');
  r = await lift(p, a, 0, 0.06); ok(same(r.box[1][0], 0) && /on the ground/i.test(r.d.readout) && !/Level/.test(r.d.readout), 'lowered again, it stops on the ground', r.d && r.d.readout); await drop(p);
  r = await lift(p, top, 0, 5.93); await shot('on-top'); ok(same(r.box[1][0], 6), 'one that stands inside another comes out on top of it', r.box[1]); ok(r.d && /On top of/.test(r.d.readout) && r.d.ht && r.d.ht.D.some((x) => x.on), 'and it says what it is on, outlined', r.d && r.d.readout); await drop(p); void c;
});
/* the height limit over the lot */
part('limit', async (p, ok, shot) => {
  const [a] = await town(p, [[0, 0, 18, 12, 9]]);
  await p.evaluate(() => { window.__a3dTestObjs().push({ id: 'lot', t: 'property', name: 'Lot', layer: window.__a3dState().objs[0].layer || 'model', pos: [0, 0, 0], y: 0, col: '#d8a657', start: [-20, -15], legs: [{ az: 90, d: 40 }, { az: 180, d: 30 }, { az: 270, d: 40 }, { az: 0, d: 30 }], setbacks: [3, 2, 4, 2] }); window.__a3dZnSet('maxH', 16.8); window.__a3dRunAct('v:fit'); }); await w(700);
  let r = await push(p, a, 16.7); await shot('limit'); ok(same(r.box[1][1], 16.8) && /At the height limit/.test(r.d.readout), 'a roof stops at the height limit', r.d && r.d.readout); ok(r.d.ht && r.d.ht.D.length === 1 && r.d.ht.D[0].on, 'the limit is drawn round the lot', r.d.ht); await cancel(p);
  r = await push(p, a, 12.38); ok(same(r.box[1][1], 12.4) && /4 storeys$/.test(r.d.readout), 'and at whole storeys', r.d && r.d.readout); await cancel(p);
});
/* several, one by one, and spaced evenly */
part('several', async (p, ok, shot) => {
  const L = await town(p, [[-50, 0, 14, 12, 9], [-30, 1, 18, 12, 14], [2, -1, 12, 12, 11], [43, 0, 16, 12, 8]]), P = []; for (const id of L) P.push(await on(p, id)); const click = async (i, k, o) => { if (k) await p.keyboard.down(k); await p.mouse.click(P[i][0], P[i][1], o || {}); if (k) await p.keyboard.up(k); await w(450); };
  await click(2); ok((await chosen(p)).set.join() === L[2], 'a click chooses one', await chosen(p)); const b0 = await blue(p, L[0]); await click(0, 'Control'); let c = await chosen(p); ok(c.sel === L[2] && c.sel2 === L[0], 'Ctrl and click: a pair, the first stays the first', c); await click(3, 'Shift'); c = await chosen(p); ok(c.set.join() === [L[2], L[0], L[3]].join() && !c.sel2, 'Shift and click: a third', c);
  const B = [await blue(p, L[0]), await blue(p, L[1]), await blue(p, L[2]), await blue(p, L[3])]; await shot('three'); ok(B[0] > b0 + 60 && B[2] > 60 && B[3] > 60 && B[1] < 60, 'each that is chosen is drawn as chosen, and no other', [b0, ...B]);
  const hint = await p.evaluate(() => window.__a3dStatusHint()); ok(/^3 objects selected .*space them evenly$/.test(hint), 'the bottom line counts them, and says what they can do', hint); await click(1, 'Control'); await click(0, 'Control'); c = await chosen(p); ok(c.set.join() === [L[2], L[3], L[1]].join(), 'Ctrl and click on a chosen one takes it out', c); await click(0, 'Control');
  const q = await p.evaluate(() => { const r = document.getElementById('a3d-canvas').getBoundingClientRect(); for (let y = r.bottom - 60; y > r.top + 60; y -= 20) for (let x = r.left + 40; x < r.right - 40; x += 40) { const e = document.elementFromPoint(x, y); if (e && e.id === 'a3d-canvas' && !window.__a3dPickAt(x - r.x, y - r.y)) return [x, y]; } }); await p.keyboard.down('Control'); await p.mouse.click(q[0], q[1]); await p.keyboard.up('Control'); await w(300); ok((await chosen(p)).set.length === 4, 'Ctrl and click on the empty ground keeps them', await chosen(p));
  const u = await undo(p); await p.mouse.click(P[1][0], P[1][1], { button: 'right' }); await w(250); await shot('menu'); const m = p.locator('#a3d-objmenu button', { hasText: 'Space evenly' }); ok(await m.count() === 1 && await m.isEnabled(), 'the menu has Space evenly'); await m.click(); await w(350); await shot('even'); const t = await toast(p), X = []; for (const id of L) X.push(await box(p, id));
  ok(/^Evenly spaced, 16 m apart/.test(t), 'it says the gap', t); ok([0, 1, 2].every((i) => same(X[i + 1][0][0] - X[i][0][1], 16)), 'every gap is 16 m', X.map((x) => x[0])); ok(same(X[0][0][0], -57) && same(X[3][0][1], 51) && same(X[1][2][0], -5) && same(X[2][2][0], -7), 'the ends stay and nothing moves across the row', X.map((x) => [x[0], x[2]])); ok(await undo(p) === u + 1, 'one undo step');
  await p.keyboard.press('Control+k'); await w(400); await p.keyboard.type('space evenly', { delay: 12 }); await w(400); await shot('find'); await p.keyboard.press('Enter'); await w(400); ok(/evenly spaced already, 16 m apart/.test(await toast(p)), 'found by its words, and run again it is even already', await toast(p)); ok(await undo(p) === u + 1, 'which is no undo step');
  await p.keyboard.press('Control+z'); await w(400); ok(same((await box(p, L[1]))[0][0], -39) && same((await box(p, L[2]))[0][0], -4), 'undo puts them back', [await box(p, L[1]), await box(p, L[2])]); await p.mouse.click(q[0], q[1]); await w(500); ok(!(await chosen(p)).sel, 'a plain click on the empty ground lets go', await chosen(p));
});
/* a push among 100 masses keeps up */
part('speed', async (p, ok) => {
  const L = Array.from({ length: 100 }, (_, i) => [(i % 10) * 34 + (i * 7 % 5) * .6, ((i / 10) | 0) * 26 + (i * 3 % 4) * .7, 20 + i % 3, 12 + i % 4, 9 + i % 7]), ids = await town(p, L), a = await arrow(p, ids[55]);
  await p.mouse.move(a[0], a[1]); await p.mouse.down(); const t = Date.now(); await p.mouse.move(a[0], a[1] - 6); const first = Date.now() - t; let c = 0;
  await p.evaluate(() => { window.__fr = []; let t = performance.now(), n = 0; (function f() { const q = performance.now(); window.__fr.push(q - t); t = q; if (++n < 4000) requestAnimationFrame(f); })(); });
  for (let i = 0; i < 160; i++) { await p.mouse.move(a[0] + 9 * Math.sin(i / 9), a[1] - 6 - 60 * Math.abs(Math.sin(i / 40))); await w(10); if (i % 8 === 0 && (await held(p)).ht) c++; }
  const F = await p.evaluate(() => window.__fr.splice(5)), good = F.filter((x) => x < 33.4).length / F.length; await cancel(p);
  console.log('   first move', first + ' ms', '| frames under 33 ms', (good * 100).toFixed(1) + ' %', '| slowest', Math.max(...F).toFixed(0) + ' ms', '| level', c + ' of 20'); ok(good >= 0.95, '95 % of frames under 33 ms', good); ok(first < 150, 'and it starts at once', first); ok(c > 0, 'it was level with something on the way', c);
});
/* fingers */
part('phone', async (p, ok, shot) => {
  const L = await town(p, [[0, -34, 14, 12, 9], [0, -14, 14, 12, 12], [0, 30, 14, 12, 8]], { view: 'v:top' }), c = await p.context().newCDPSession(p), T = (type, q) => c.send('Input.dispatchTouchEvent', { type, touchPoints: q ? [{ x: q[0], y: q[1] }] : [] }), P = []; for (const id of L) P.push(await on(p, id));
  const hold = async (q) => { await T('touchStart', q); await w(650); await T('touchEnd'); await w(300); }; await T('touchStart', P[0]); await w(40); await T('touchEnd'); await w(500); ok((await chosen(p)).set.join() === L[0], 'a tap chooses one', await chosen(p));
  await hold(P[1]); ok((await chosen(p)).set.join() === [L[0], L[1]].join() && /^2 selected/.test(await toast(p)), 'a finger held on another adds it', [await chosen(p), await toast(p)]); await hold(P[2]); ok((await chosen(p)).set.length === 3 && /^3 selected/.test(await toast(p)), 'and a third', [await chosen(p), await toast(p)]); await shot('phone-three');
  await hold(P[1]); await shot('phone-menu'); const m = p.locator('#a3d-objmenu button', { hasText: 'Space evenly' }); ok(await m.count() === 1, 'held on a chosen one, the menu'); if (await m.count()) { await m.tap(); await w(400); } const X = []; for (const id of L) X.push(await box(p, id)); await shot('phone-even'); ok(same(X[1][2][0] - X[0][2][1], 20) && same(X[2][2][0] - X[1][2][1], 20), 'and it spaces them', [X.map((x) => x[2]), await toast(p)]);
}, devices['iPhone 13']);

await runParts(PARTS);
