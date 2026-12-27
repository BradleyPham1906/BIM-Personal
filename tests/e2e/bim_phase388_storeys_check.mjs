/* bim_phase388_storeys_check.mjs -- V388 (docs/work-orders/v388/SPEC.md): storeys changed on the building, by the bar beside its height handle and by [ and ].
     node tests/e2e/bim_phase388_storeys_check.mjs [part ...]      SHOTS=dir keeps the pictures. The parts run three at a time. */
import { w, devices } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { box, sel, same, town as build, on, runParts } from './helpers/masses.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx: { locale: 'de-DE', ...ctx } }; };   /* V402: a metric project, whose storeys are 3.1 m */
const F = 3.1;   /* a home's floor to floor */
const undo = (p) => p.evaluate(() => window.__a3dUndoDepth()), top = async (p, id) => (await box(p, id))[1][1];
const town = async (p, ...x) => { await p.evaluate(() => window.__a3dSetUnits && window.__a3dSetUnits('m')); return build(p, ...x); };
/* the bar on the page: its parts, and what the hand finds there */
const bar = (p) => p.evaluate(() => {
  const s = window.__a3dStoreysBar(), q = document.getElementById('a3d-canvas').getBoundingClientRect(); if (!s) return null;
  const at = (x) => ({ x: q.x + x, y: q.y + s.y + s.h / 2 }), r = { n: s.n, id: s.id, less: at(s.x + 15), num: at(s.x + s.w / 2), more: at(s.x + s.w - 15) };
  r.free = ['less', 'num', 'more'].every((k) => { const e = document.elementFromPoint(r[k].x, r[k].y); return e && e.id === 'a3d-canvas'; });
  let hit = 0; for (let i = 0; i <= 8; i++) for (const y of [0, s.h]) { const h = window.__a3dPickAt(s.x + s.w * i / 8, s.y + y); if (h && (h.id || h) === s.id) hit++; } r.on = hit; return r;
});
const click = async (p, id) => { const a = await on(p, id); await p.mouse.click(a[0], a[1]); await w(450); }, press = async (p, q) => { await p.mouse.move(q.x, q.y); await p.mouse.down(); await p.mouse.up(); };
const said = (p) => p.evaluate(() => [...document.querySelectorAll('#a3d-toast')].map((e) => e.textContent).join(' | '));
part('press', async (p, ok, shot) => {
  const [a, b] = await town(p, [[0, 0, 20, 14, 4 * F], [34, 0, 16, 14, 3 * F]]), u = await undo(p); await click(p, a); let s = await bar(p); await shot('rest');
  ok(s && s.n === 4 && s.free && !s.on, 'one click on a mass, and the bar stands beside it: 4 storeys, never on the building', s);
  await p.mouse.move(s.more.x, s.more.y); await w(200); const hint = await p.evaluate(() => window.__a3dStatusHint()); ok(/One storey more.*key is \]/.test(hint), 'the bottom line says what it does, and its key', hint); await shot('hover');
  await p.mouse.down(); ok(same(await top(p, a), 4 * F), 'a press alone changes nothing'); await p.mouse.up(); await w(150); ok(same(await top(p, a), 5 * F) && same((await box(p, a))[1][0], 0), 'let go: five storeys, on the ground', await box(p, a));
  let t = await bar(p); ok(t.n === 5 && same(t.more.y, s.more.y), 'the bar has not moved from under the pointer', [s.more, t.more]); await press(p, s.more); await press(p, s.more); await w(300); await shot('waits');
  ok(same(await top(p, a), 7 * F) && !(await p.evaluate(() => window.__a3dFace())), 'two quick presses are two storeys, not a double-click', await top(p, a)); ok(await undo(p) === u + 1, 'the run is one undo step', await undo(p) - u);
  await p.mouse.move(700, 720); await w(250); t = await bar(p); ok(t && t.more.y < s.more.y - 5 && !t.on && t.free, 'the pointer leaves, and it goes up beside the roof', t);
  await press(p, t.less); await w(200); ok(same(await top(p, a), 6 * F), 'minus takes one away'); await p.mouse.move(t.less.x, t.less.y); await p.mouse.down(); await p.mouse.move(t.less.x, t.less.y + 60, { steps: 3 }); await p.mouse.up(); await w(200); ok(same(await top(p, a), 6 * F), 'let go beside it: nothing');
  await p.keyboard.press('Control+z'); await w(400); const c = await top(p, a); ok(c < 6 * F + .01, 'undo works', c); ok(same(await top(p, b), 3 * F), 'the neighbour never moved');
});
part('hold', async (p, ok, shot) => {
  const [a] = await town(p, [[0, 0, 20, 14, 4 * F]]); await click(p, a); let s = await bar(p); const u = await undo(p); await p.mouse.move(s.more.x, s.more.y); await p.mouse.down(); await w(1300); await p.mouse.up(); await w(250);
  const n = (await bar(p)).n; ok(n >= 6 && n <= 14, 'held, one storey after another', n); ok(await undo(p) === u + 1, 'one undo step', await undo(p) - u); await w(500); ok((await bar(p)).n === n, 'let go, it stops');
  await p.mouse.move(700, 720); await w(200); s = await bar(p); await press(p, s.num); await w(300); const v = await p.evaluate(() => window.__a3dValueBox()); await shot('typed'); ok(v && v.label === 'Storeys' && Number(v.value) === n && v.focused, 'a click on the number asks for it', v);
  await p.keyboard.press('Control+a'); await p.keyboard.type('0'); await p.keyboard.press('Enter'); await w(150); const e = await p.evaluate(() => document.querySelector('#a3d-valbox .e').textContent); ok(/1 to 200/.test(e), 'nought is refused with the reason', e);
  await p.keyboard.press('Control+a'); await p.keyboard.type('2'); await p.keyboard.press('Enter'); await w(300); ok(same(await top(p, a), 2 * F), 'typed: two storeys', await top(p, a)); s = await bar(p); await press(p, s.less); await w(150); s = await bar(p); await press(p, s.less); await w(200);
  ok(same(await top(p, a), 1 * F) && /It has one storey/.test(await said(p)), 'at one storey the minus says so', [await top(p, a), await said(p)]); await shot('one');
});
part('keys', async (p, ok, shot) => {
  const [a, b] = await town(p, [[0, 0, 20, 14, 4 * F], [34, 0, 16, 14, 3 * F]]); await click(p, a); const u = await undo(p), line = await p.evaluate(() => document.getElementById('a3d-ckeys').innerText); ok(/\[ \]\s*storeys/.test(line), 'the line below names the keys', line); await shot('line');
  await p.keyboard.press(']'); await p.keyboard.press(']'); await w(200); ok(same(await top(p, a), 6 * F) && await undo(p) === u + 1, '] twice: two storeys more, one undo step', [await top(p, a), await undo(p) - u]); await p.keyboard.press('['); await w(200); ok(same(await top(p, a), 5 * F), '[ one less');
  await w(1600); await sel(p, [a, b]); await p.keyboard.press(']'); await w(250); ok(same(await top(p, a), 6 * F) && same(await top(p, b), 4 * F), 'both, when both are selected', [await top(p, a), await top(p, b)]); await p.keyboard.press('Control+z'); await w(400); ok(same(await top(p, a), 5 * F) && same(await top(p, b), 3 * F), 'and one undo puts both back', [await top(p, a), await top(p, b)]);
  await sel(p, []); await p.keyboard.press(']'); await w(200); ok(!(await p.evaluate(() => document.getElementById('a3d-cmdpal').classList.contains('show'))) && same(await top(p, a), 5 * F), 'nothing selected: nothing happens'); await sel(p, [a]);
  await p.evaluate(() => window.__a3dHandles('full')); await w(200); ok(!(await bar(p)), 'no bar with All handles'); await p.keyboard.press(']'); await w(200); ok(same(await top(p, a), 6 * F), 'but the keys still work'); await p.evaluate(() => window.__a3dHandles('simple'));
  await p.keyboard.type('a'); await w(300); ok(await p.evaluate(() => document.getElementById('a3d-cmdpal').classList.contains('show')), 'a letter still opens the search'); await p.keyboard.type(']'); await w(100); ok(same(await top(p, a), 6 * F), 'a bracket typed there is only text'); await p.keyboard.press('Escape');
});
part('where', async (p, ok, shot) => {
  const [pod, tow, by] = await town(p, [[0, 0, 40, 30, 3 * F], [-6, 0, 14, 14, 24], [50, 0, 14, 14, 4 * F]]); await p.evaluate((i) => window.__a3dTestObjSet(i, 'pos', [-6, 9.3, 0]), tow); await sel(p, [pod]); await w(300); let s = await bar(p); ok(s && s.n === 3 && s.free && !s.on, 'a podium has one', s);
  await press(p, s.more); await w(250); const T = await box(p, tow); ok(same(await top(p, pod), 4 * F) && same(T[1][0], 4 * F) && same(T[1][1], 4 * F + 24), 'the tower on it goes up with it', T[1]); await sel(p, [pod, by]); await w(200); ok(!(await bar(p)), 'none for several'); await sel(p, [by]);
  for (const v of ['v:top', 'v:front', 'v:iso']) { await p.evaluate((x) => window.__a3dCommandRun('act:' + x), v); await w(900); s = await bar(p); await shot(v.slice(2)); ok(s && s.free && !s.on, 'in the view ' + v.slice(2) + ' it stands clear', s); if (v === 'v:top' && s) { await press(p, s.more); await w(250); ok(same(await top(p, by), 5 * F), 'and adds a storey in a plan'); await p.mouse.move(700, 720); await w(200); } }
  let n = 0, bad = []; for (let i = 0; i < 10; i++) { s = await bar(p); if (s) { n++; if (!s.free || s.on) bad.push([i, s]); } await sel(p, []); await p.mouse.move(700, 640); await p.mouse.down(); await p.mouse.move(760, 640 + (i % 2 ? 25 : -25), { steps: 3 }); await p.mouse.up(); await w(150); await sel(p, [by]); }
  ok(n >= 9 && !bad.length, 'from ' + n + ' of 10 views it is there, never on its building', bad.slice(0, 2));
  const h = await p.evaluate(() => { const g = window.__a3dPointer(), q = document.getElementById('a3d-canvas').getBoundingClientRect(); return g.roof && { x: q.x + g.roof.x, y: q.y + g.roof.y }; }), t0 = await top(p, by); await p.mouse.move(h.x, h.y); await p.mouse.down(); await p.mouse.move(h.x, h.y - 30, { steps: 5 }); await w(100); await shot('drag'); await p.mouse.up(); await w(250); ok(await top(p, by) > t0, 'the height handle beside it still drags', [t0, await top(p, by)]);
});
part('phone', async (p, ok, shot) => {
  const [a] = await town(p, [[0, 0, 20, 14, 4 * F]]); const q = await on(p, a); await p.touchscreen.tap(q[0], q[1]); await w(600); let s = await bar(p); await shot('phone'); ok(s && s.free && !s.on, 'a tap on the building, and the bar is there', s);
  await p.touchscreen.tap(s.more.x, s.more.y); await w(150); await p.touchscreen.tap(s.more.x, s.more.y); await w(150); ok(same(await top(p, a), 6 * F), 'two taps on the plus: two storeys', await top(p, a)); const t = await bar(p); ok(same(t.more.y, s.more.y), 'it waited for the second'); await w(1700); s = await bar(p); ok(s && !same(s.more.y, t.more.y) && !s.on, 'then went to its place', [t.more, s && s.more]);
  const c = await p.context().newCDPSession(p), T = (type) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: s.less.x, y: s.less.y }] }); await T('touchStart'); await w(1100); await T('touchEnd'); await w(200); const n = (await bar(p)).n; ok(n < 5, 'a finger held on the minus takes them away one after another', n); await shot('held'); await w(400); ok((await bar(p)).n === n && !(await p.evaluate(() => !!document.getElementById('a3d-objmenu'))), 'and stops when it is lifted');
}, { ...devices['iPhone 13'] });
await runParts(PARTS);
