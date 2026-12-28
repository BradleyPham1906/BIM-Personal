/* bim_phase394_views_look_check.mjs -- V394 (docs/work-orders/v394/SPEC.md): views dragged onto a sheet and updated together, the light look, the toolbar at
   another edge, and panel layouts kept under a name.
     node tests/e2e/bim_phase394_views_look_check.mjs [part ...]      SHOTS=dir keeps the pictures. */
import { go } from './helpers/places.mjs';
import { w, devices, toasts } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { sel, town, runParts } from './helpers/masses.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; };
const L = (p) => p.evaluate(() => window.__a3dLdr()), objs = (p) => p.evaluate(() => { const B = window.__a3dBrdRecord(window.__a3dLdr().id); return B ? B.objs : []; });
const maps = async (p) => (await objs(p)).filter((n) => n.t === 'map'), undo = (p) => p.evaluate(() => window.__a3dUndoDepth());
const at = (p, x, y) => p.evaluate(([x, y]) => { const s = window.__a3dLdr(), r = document.querySelector('.a3d-ldr-stage').getBoundingClientRect(), k = s.z * 96 / 25.4; return [r.left + s.x + x * k, r.top + s.y + y * k]; }, [x, y]);
const AT = { Presentation: 'tab:presentation', Layers: 'tab:layers', Properties: 'cs:props', 'Whole bottom line': 'cs:line', 'Panel layouts': 'cs:layouts', 'Pin all tools': 'cs:full' };   /* V404: each where it lives */
const menu = async (p, t) => { await go(p, AT[t]); await w(400); }, look = async (p, k) => { await go(p, 'rail:appear'); await p.locator('#a3d-rupop [data-a3druitem="appear:' + k + '"]').click(); await w(400); };
const rows = (p) => p.evaluate(() => [...document.querySelectorAll('#a3d-leftpanel [data-vdsrc]')].map((b) => [b.dataset.vdsrc, b.innerText.replace(/\s+/g, ' ')]));
const drag = async (p, src, to, mid) => { const b = p.locator('#a3d-leftpanel [data-vdsrc="' + src + '"]'); await b.scrollIntoViewIfNeeded(); const q = await b.boundingBox(); await p.mouse.move(q.x + 40, q.y + q.height / 2); await p.mouse.down(); await p.mouse.move(q.x + 80, q.y + 30, { steps: 3 }); await p.mouse.move(to[0], to[1], { steps: 6 }); if (mid) await mid(); await p.mouse.up(); await w(900); };
const box = (p, s) => p.evaluate((q) => { const e = document.querySelector(q), r = e && e.getBoundingClientRect(); return r && r.width && getComputedStyle(e).visibility !== 'hidden' ? [r.left, r.top, r.right, r.bottom].map(Math.round) : null; }, s);
const hits = (a, b) => !!a && !!b && a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1;
const grip = async (p) => { const b = await box(p, '#a3d-ctools .a3d-cgrip'); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; };
const said = (p, t) => p.evaluate((x) => (window.__tl || []).some((s) => (s.t || s.text || String(s)).includes(x)), t);

part('views', async (p, ok, shot) => {
  await toasts(p); await town(p, [[0, 0, 24, 16, 12], [40, 6, 14, 14, 6]]); await menu(p, 'Presentation'); let R = await rows(p), src = R[0][0];
  ok(/^plan:/.test(src) && R.filter((r) => /^elevation:/.test(r[0])).length === 4, 'the views are listed: plans and four elevations', R);
  await p.locator('#a3d-leftpanel [data-vd="save"]').click(); await w(300); await p.locator('#a3d-filedlg input').fill('Corner'); await p.keyboard.press('Enter'); await w(500); R = await rows(p); const v3 = (R.find((r) => /^view:/.test(r[0])) || [])[0]; ok(!!v3, 'the view on the screen is saved into the list', R);
  /* no sheet is open: let go over the drawing for a new one */
  await drag(p, src, [800, 450], async () => { ok(/new sheet/.test(await p.locator('.a3d-vdghost').innerText()), 'dragged with no sheet open, it says it makes one'); }); let s = await L(p), M = await maps(p); ok(s.on && M.length === 1 && M[0].src === src && M[0].den > 1, 'a new sheet opens with the plan on it', { s, M }); await shot('first');
  /* the last seen at an edge: kept whole on the page */
  const u = await undo(p), e = await at(p, 8, 8); await drag(p, 'elevation:front', e, async () => { await shot('ghost'); ok(!/off|chip/.test(await p.locator('.a3d-vdghost').getAttribute('class')), 'over the paper the frame shows where it will stand'); });
  M = await maps(p); const el = M[1]; ok(M.length === 2 && el.x >= 0 && el.y >= 0 && await undo(p) === u + 1, 'the elevation lands whole on the page, one undo step', el);
  await drag(p, v3, await at(p, 330, 200)); M = await maps(p); await shot('three'); ok(M.length === 3 && M[2].src === v3, 'a 3D view too', M[2]); ok(!/1:/.test(await p.evaluate(() => [...document.querySelectorAll('.a3d-ldr svg text')].map((t) => t.textContent).filter((t) => /Corner/.test(t)).join('|'))), 'with no scale: it has none');
  await drag(p, src, [30, 700]); ok((await maps(p)).length === 3, 'let go on the list, nothing is placed');
  const b = p.locator('#a3d-leftpanel [data-vdsrc="elevation:left"]'); const q = await b.boundingBox(); await p.mouse.move(q.x + 30, q.y + 8); await p.mouse.down(); await p.mouse.move(900, 400, { steps: 4 }); await p.keyboard.press('Escape'); await p.mouse.up(); await w(300); ok((await maps(p)).length === 3 && !(await p.locator('.a3d-vdghost').count()), 'Escape stops a drag');
  await b.click(); await w(900); M = await maps(p); const c = M[3]; ok(M.length === 4 && ![0, 1, 2].some((i) => hits([M[i].x, M[i].y, M[i].x + M[i].w, M[i].y + M[i].h], [c.x, c.y, c.x + c.w, c.y + c.h])), 'a press puts one in a free place', c); ok((await rows(p)).find((r) => r[0] === src)[1].includes('on '), 'the list says which sheet has it'); await shot('four');
  const pr = await p.evaluate(() => window.__a3dLayoutSvg(window.__a3dLdr().id)); ok(pr && /<svg/.test(pr.svg) && /Corner/.test(pr.svg) && !/Corner[^<]*1\s*:/.test(pr.svg), 'the print has the 3D view, by name, with no scale', pr && pr.why);
  if (process.env.SHOTS && pr && pr.svg) { const k = await p.context().newPage(); await k.setViewportSize({ width: 1400, height: 1000 }); await k.setContent('<body style="margin:0">' + pr.svg.replace(/width="[\d.]+mm" height="[\d.]+mm"/, 'width="1390"')); await k.screenshot({ path: process.env.SHOTS + '/print.png' }); await k.close(); }
  await p.keyboard.press('Control+z'); await w(500); ok((await maps(p)).length === 3, 'undo takes it off');
});
part('update', async (p, ok, shot) => {
  await toasts(p); const [a] = await town(p, [[0, 0, 24, 16, 12]]); await menu(p, 'Presentation'); const src = (await rows(p))[0][0]; await p.evaluate((x) => window.__a3dVd.place(x), src); await w(700); await p.evaluate(() => window.__a3dVd.place('elevation:front')); await w(700);
  let M = await maps(p); const was = M.map((m) => m.den);
  /* a third one, scaled by hand: the person's own from now on */
  await p.evaluate(() => window.__a3dVd.place('elevation:left')); await w(700); if (!await p.locator('#a3d-right').isVisible()) await menu(p, 'Properties'); await p.locator('[data-bdf="den"]').selectOption('50'); await w(500); ok((await maps(p))[2].den === 50, 'a scale chosen by hand', (await maps(p))[2]);
  await p.keyboard.press('Escape'); await p.evaluate((i) => { const m = window.__a3dObjSnapshot(i).mesh; m.v = m.v.map((v) => [v[0] * 9, v[1], v[2] * 9]); window.__a3dTestObjSet(i, 'mesh', m); }, a); await w(200);
  const u = await undo(p); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await w(200); ok(/Update all views/.test(await p.locator('[data-vd="update"]').innerText()), 'nothing chosen: it updates them all', await p.locator('[data-vd="update"]').innerText());
  await p.locator('[data-vd="update"]').click(); await w(900); M = await maps(p); await shot('updated'); ok(M[0].den > was[0] && M[1].den > was[1] && await undo(p) === u + 1, 'the design grew nine times: one press fits both again, one undo step', [was, M.map((m) => m.den)]); ok(M[2].den === 50, 'the one scaled by hand keeps its scale', M[2]); ok(await said(p, '3 views updated on 1 sheet; 2 fitted again'), 'and it says so', await p.evaluate(() => window.__tl));
  const v = M[0], q = await at(p, v.x + v.w / 2, v.y + v.h / 2); await p.mouse.click(q[0], q[1]); await w(400); ok(/Update 1 view/.test(await p.locator('[data-vd="update"]').innerText()), 'with one chosen it says one', await p.locator('[data-vd="update"]').innerText());
  await p.locator('[data-vd="update"]').click(); await w(600); ok(await said(p, '1 view updated on 1 sheet'), 'and says what it did', await p.evaluate(() => window.__tl)); await shot('one');
});
part('look', async (p, ok, shot) => {
  const [a] = await town(p, [[0, 0, 24, 16, 12], [40, 6, 14, 14, 6]]), light = () => p.evaluate(() => document.body.classList.contains('light-theme'));
  await look(p, 'light'); ok(await light(), 'Settings, Look: light'); await p.mouse.click(700, 160); await w(200); await sel(p, [a]); await w(400); await shot('light');
  const dark = await p.evaluate(() => { const lum = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c), a = m ? m[1].split(/[ ,/]+/).map(Number) : [255, 255, 255, 0]; return a[3] === undefined || a[3] > 0.6 ? (a[0] + a[1] + a[2]) / 3 : 255; }; return ['#acad3d', '#a3d-leftpanel', '#a3d-statusbar', '#a3d-ctools', '#a3d-right', '#a3d-cbar', '#acad3d .a3d-vp'].filter((s) => { const e = document.querySelector(s); return e && e.getBoundingClientRect().width && lum(getComputedStyle(e).backgroundColor) < 120; }); }); ok(!dark.length, 'nothing big is dark any more', dark);
  await p.reload(); await p.waitForFunction(() => window.__a3dPath); await w(1200); ok(await light(), 'kept after a reload'); await p.evaluate(() => window.__a3dCommandRun('cmd:LIGHTLOOK')); await w(300); ok(!(await light()), 'the command goes back to dark');
});
part('toolbar', async (p, ok, shot) => {
  const [a] = await town(p, [[0, 0, 24, 16, 12]]);
  const clear = async (n) => { const b = await box(p, '#a3d-ctools'), v = await box(p, '#acad3d .a3d-vp'), bad = []; for (const s of ['.a3d-navbar', '#a3d-dock .a3d-dockbody', '#a3d-right', '#a3d-csmass', '#acad3d .a3d-tb', '#a3d-leftpanel']) if (hits(b, await box(p, s))) bad.push(s, await box(p, s)); ok(b && b[0] >= v[0] && b[1] >= v[1] && b[2] <= v[2] && b[3] <= v[3] && !bad.length, n + ': whole, on the drawing, over nothing', { b, v, bad }); return b; };
  const pull = async (x, y) => { const g = await grip(p); await p.mouse.move(...g); await p.mouse.down(); await p.mouse.move(g[0] + 12, g[1] - 12, { steps: 2 }); await p.mouse.move(x, y, { steps: 8 }); await p.mouse.up(); await w(400); };
  await clear('at the foot'); const v = await box(p, '#acad3d .a3d-vp'), my = (v[1] + v[3]) / 2, mx = (v[0] + v[2]) / 2; await pull(v[0] + 20, my); let b = await clear('dragged to the left'); await shot('left'); ok(b[3] - b[1] > b[2] - b[0] && b[0] < v[0] + 40, 'it stands upright there', b);
  await pull(v[2] - 20, my); b = await clear('to the right'); await shot('right'); ok(b[2] > v[2] - 40, 'at that edge', b); await sel(p, [a]); await w(500); await clear('with Properties open'); await shot('right_props'); await sel(p, []); await pull(mx, v[1] + 10); await clear('to the top'); await shot('top');
  ok(!(await p.locator('.a3d-ltmenu:visible').count()), 'a drag does not open its menu'); await p.locator('.a3d-cgrip').click(); await w(200); ok(/At the top \(now\)/.test(await p.locator('#a3d-ltmenu').innerText()), 'a press gives the four places'); await p.locator('#a3d-ltmenu button', { hasText: 'left' }).click(); await w(300); ok(await p.evaluate(() => document.body.classList.contains('a3d-tb-left')), 'and one is chosen');
  await p.reload(); await p.waitForFunction(() => window.__a3dPath); await w(1500); ok(await p.evaluate(() => document.body.classList.contains('a3d-tb-left')), 'kept after a reload'); await p.locator('.a3d-cgrip').focus(); await p.keyboard.press('ArrowDown'); await w(200); ok(await p.evaluate(() => !/a3d-tb-/.test(document.body.className)), 'an arrow key moves it too'); ok(await p.evaluate(() => document.activeElement.classList.contains('a3d-cgrip')), 'and the focus stays on it');
  await p.locator('#a3d-ctools button:not(.a3d-cgrip)').first().click(); await w(300); ok(true, 'its tools still press');
});
part('layouts', async (p, ok, shot) => {
  await toasts(p); await town(p, [[0, 0, 24, 16, 12]]); const now = () => p.evaluate(() => window.__a3dKl.now()), F = await now(); await menu(p, 'Layers'); await p.evaluate(() => { document.querySelector('.a3d-cgrip').focus(); }); await p.keyboard.press('ArrowLeft'); await w(300);
  await menu(p, 'Whole bottom line'); const mine = await now(); ok(mine.tab === 'layers' && mine.bar === 'left' && mine.line, 'the panels are arranged', mine); await menu(p, 'Panel layouts'); await p.locator('.a3d-klnew input').fill('Review'); await p.keyboard.press('Enter'); await w(300); await shot('kept'); ok(/Review\s*now/.test(await p.locator('.a3d-kl').innerText()), 'kept under a name', await p.locator('.a3d-kl').innerText());
  await p.locator('[data-kl="go"]').first().click(); await w(700); let s = await now(); ok(s.tab === 'browser' && s.bar === 'foot' && !s.line && s.mode === 'clean', 'As it came puts everything back', [s, F]); await shot('came');
  await p.reload(); await p.waitForFunction(() => window.__a3dPath); await w(1500); await menu(p, 'Panel layouts'); await p.locator('[data-kl="go"]', { hasText: 'Review' }).click(); await w(800); s = await now(); ok(JSON.stringify(s) === JSON.stringify(mine), 'after a reload one press brings mine back', [s, mine]); await shot('mine');
  await menu(p, 'Panel layouts'); await p.locator('[data-kl="ren"]').click(); await p.keyboard.type('Site review'); await p.keyboard.press('Enter'); await w(200); ok(/Site review/.test(await p.locator('.a3d-kl').innerText()), 'renamed'); await p.locator('[data-kl="del"]').click(); await w(200); ok(!/Site review now/.test((await p.locator('.a3d-kl').innerText()).replace(/\s+/g, ' ')), 'deleted'); await p.keyboard.press('Escape'); await w(200); ok(!(await p.locator('#a3d-cmenu').count()), 'Escape closes it');
  await menu(p, 'Pin all tools'); await w(500); ok((await now()).mode === 'full', 'the full screen is one of the things kept'); await p.evaluate((m) => window.__a3dKl.apply(m), mine); await w(700); ok(JSON.stringify(await now()) === JSON.stringify(mine), 'and left again');
});
const fits = async (p, ok, shot, n) => { ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing wider than the screen'); await shot(n); };
part('phone', async (p, ok, shot) => {
  await town(p, [[0, 0, 24, 16, 12]]); ok(!(await box(p, '.a3d-cgrip')), 'no grip on a phone: the toolbar keeps the foot'); await look(p, 'light'); ok(await p.evaluate(() => document.body.classList.contains('light-theme')), 'light, from Settings'); await p.mouse.click(200, 300); await w(200); await fits(p, ok, shot, 'phone'); await menu(p, 'Panel layouts'); await fits(p, ok, shot, 'phone_layouts'); await p.keyboard.press('Escape'); await w(200);
  await menu(p, 'Presentation'); await shot('phone_views'); await p.locator('#a3d-leftpanel [data-vdsrc]').first().click(); await w(1200); ok((await maps(p)).length === 1, 'a press puts a view on a new sheet'); await fits(p, ok, shot, 'phone_sheet');
}, devices['iPhone 13']);
part('tablet', async (p, ok, shot) => {
  await town(p, [[0, 0, 24, 16, 12]]); const g = await box(p, '.a3d-cgrip'); ok(!!g, 'a tablet has the grip'); await p.locator('.a3d-cgrip').tap(); await w(300); await p.locator('#a3d-ltmenu button', { hasText: 'right' }).tap(); await w(400); await fits(p, ok, shot, 'tablet_right'); const b = await box(p, '#a3d-ctools'), n = await box(p, '.a3d-navbar'); ok(!hits(b, n) && b[3] <= 1180, 'clear of the zoom buttons', [b, n]);
  await menu(p, 'Presentation'); const c = await p.context().newCDPSession(p), r = p.locator('#a3d-leftpanel [data-vdsrc]').first(), q = await r.boundingBox(), T = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); await T('touchStart', q.x + 40, q.y + 14); for (let i = 1; i <= 8; i++) { await T('touchMove', q.x + 40 + i * 45, q.y + 14 + i * 20); await w(30); } await shot('tablet_drag'); await T('touchEnd'); await w(1200); ok((await maps(p)).length === 1, 'a finger drags a view onto a new sheet', await maps(p)); await fits(p, ok, shot, 'tablet_sheet');
}, devices['iPad (gen 7)']);
await runParts(PARTS);
