/* bim_phase434_sheets_right_check.mjs -- V434 (docs/work-orders/v434/SPEC.md): views that fill the sheet and share it, their titles and numbers, marks that follow a
   view, a sheet named after its views, sizes in inches, the tools and tabs whole; a metric project; a phone.
   node tests/e2e/bim_phase434_sheets_right_check.mjs [part ...]      SHOTS=dir keeps the pictures. */
import { w } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { go } from './helpers/places.mjs';
import { town, runParts } from './helpers/masses.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; };
const rec = (p, id) => p.evaluate((id) => window.__a3dBrdRecord(id || window.__a3dLdr().id), id), maps = async (p) => (await rec(p)).objs.filter((n) => n.t === 'map'), svg = (p) => p.evaluate(() => window.__a3dLayoutSvg(window.__a3dLdr().id).svg);
const at = (p, x, y) => p.evaluate(([x, y]) => { const s = window.__a3dLdr(), r = document.querySelector('.a3d-ldr-stage').getBoundingClientRect(), k = s.z * 96 / 25.4; return [r.left + s.x + x * k, r.top + s.y + y * k]; }, [x, y]);
const put = async (p, t, n = 0) => { await p.evaluate(() => document.querySelector('.a3d-prp [data-pt="views"]').click()); await p.locator('.a3d-vdrow', { hasText: t }).nth(n).evaluate((e) => e.click()); await w(1000); };
const sheet = async (p) => { await p.locator('.a3d-prp [data-prpact="layout"]').click(); await w(200); await p.locator('#a3d-ltmenu button').first().click(); await w(900); return p.evaluate(() => window.__a3dLdr().id); };
const start = async (p) => { await town(p, [[0, 0, 24, 16, 12], [40, 0, 18, 18, 30]]); await go(p, 'tab:presentation'); await w(600); }, undo = (p) => p.evaluate(() => window.__a3dUndoDepth());
const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h + 9 && b.y < a.y + a.h + 9, apart = (L) => L.every((a, i) => L.slice(i + 1).every((b) => !hit(a, b)));
const clear = async (p) => { const R = await rec(p), T = R.objs.find((n) => n.t === 'tblock'), L = R.objs.filter((n) => n.t === 'map'); return apart(L) && L.every((n) => !(n.x < T.x + T.w && T.x < n.x + n.w && n.y < T.y + T.h && T.y < n.y + n.h + 9)); };
const no = (p) => p.evaluate(() => [...document.querySelectorAll('.a3d-ldr-stage .a3d-clb-dmapt text[text-anchor]')].map((t) => t.textContent));
part('fill', async (p, ok, shot) => {
  await start(p); await sheet(p); ok((await rec(p)).name === 'Untitled', 'a new sheet has no name yet'); await put(p, 'Level'); let M = await maps(p); ok(M[0].w * M[0].h > 0.5 * 420 * 279, 'the first view fills the sheet', M[0]); ok(await clear(p), 'clear of the title block');
  ok(/Level 0/.test((await rec(p)).name) && /Level 0/.test(await p.locator('.a3d-ldr-bar').innerHTML()), 'the sheet is named after it', (await rec(p)).name); await shot('one');
  const d0 = M[0].den, u = await undo(p); await put(p, 'Front Elevation'); M = await maps(p); ok(M.length === 2 && await clear(p) && Math.abs(M[0].w - M[1].w) < 0.6, 'a second one shares it', M.map((n) => [n.x, n.y, n.w, n.h, n.den])); ok(M[0].den >= d0 && await undo(p) === u + 1, 'the first is fitted to its new frame, one step', [d0, M[0].den]); await shot('two');
  await put(p, 'Left Elevation'); await put(p, 'Right Elevation'); M = await maps(p); ok(M.length === 4 && await clear(p), 'four share it', M.map((n) => [n.x, n.y])); ok((await no(p)).join() === '1,2,3,4', 'numbered', await no(p)); ok((await rec(p)).name === 'Floor Plan and Elevations', 'and the name follows', (await rec(p)).name); await shot('four');
  await p.keyboard.press('Control+z'); await w(700); ok((await maps(p)).length === 3 && await clear(p) && (await rec(p)).name !== 'Floor Plan and Elevations' === false, 'undo puts the three back', (await rec(p)).name);
  const q = p.locator('.a3d-vdrow', { hasText: 'Right Elevation' }), b = await q.boundingBox(), e = await at(p, 40, 30); await p.mouse.move(b.x + 20, b.y + 8); await p.mouse.down(); await p.mouse.move(b.x + 60, b.y + 30, { steps: 3 }); await p.mouse.move(...e, { steps: 4 }); await w(200); await shot('ghost'); await p.mouse.up(); await w(1000);
  M = await maps(p); ok(M.length === 4 && await clear(p) && M[3].x <= Math.min(...M.map((n) => n.x)) + 1 && M[3].y <= Math.min(...M.map((n) => n.y)) + 1, 'dropped in the first corner, it is there and the others make room', M.map((n) => [n.x, n.y]));
});
part('hand', async (p, ok, shot) => {
  await start(p); await sheet(p); await put(p, 'Level'); await put(p, 'Front Elevation'); let M = await maps(p); const was = JSON.stringify(M[0]);
  const f = p.locator('[data-bdf="h"]'); ok(/\(in\)/.test(await p.locator('#a3d-propsbody').innerText()) && !/\(mm\)|\(m\)/.test((await p.locator('#a3d-propsbody').innerText()).replace(/Line \(mm\)/g, '')), 'sizes are in inches, pans in feet', (await p.locator('#a3d-propsbody').innerText()).match(/\([a-z]+\)/g));
  await f.fill('4'); await f.press('Tab'); await w(600); M = await maps(p); ok(Math.abs(M[1].h - 101.6) < 0.01 && await f.inputValue() === '4', 'four inches typed is four inches', M[1].h);
  await put(p, 'Left Elevation'); M = await maps(p); ok(JSON.stringify(M[0]) === was && Math.abs(M[1].h - 101.6) < 0.01, 'a sheet laid out by hand is left alone', M.map((n) => [n.x, n.y, n.w, n.h])); await shot('hand');
  const nm = p.locator('.a3d-ldr-bar input').first(); await nm.click({ clickCount: 3 }); await p.keyboard.type('My elevations'); await p.keyboard.press('Enter'); await w(500); ok((await rec(p)).name === 'My elevations', 'a name typed', (await rec(p)).name); await put(p, 'Right Elevation'); ok((await rec(p)).name === 'My elevations', 'is kept');
});
part('marks', async (p, ok, shot) => {
  await start(p); const a = await sheet(p); await put(p, 'Front Elevation'); await put(p, 'Left Elevation'); const V = await maps(p); const b = await sheet(p); await put(p, 'Level');
  await p.locator('[data-ldr="t:smark"]').click(); await p.mouse.click(...await at(p, 200, 120)); await w(300); const I = await p.locator('#a3d-ltmenu button').allInnerTexts(); ok(I.length === 2 && /^To 2, Left Elevation on/.test(I[1]), 'a mark is offered each view', I); await p.locator('#a3d-ltmenu button').nth(1).click(); await w(600);
  const s = async () => (await p.evaluate(() => [...document.querySelectorAll('.a3d-ldr-stage text')].map((t) => t.textContent))).join('|'); const mk = (await rec(p)).objs.find((n) => n.t === 'smk'); ok(mk.to === a && mk.vw === V[1].id, 'it leads to that one', mk); ok(!await p.locator('[data-mkf="sm:vn"]').count(), 'so its number is not typed'); await shot('mark');
  await p.evaluate((a) => document.querySelector(`[data-prpitem="${a}"]`).click(), a); await w(1000); const q = await at(p, V[1].x + 5, V[1].y + 5); await p.mouse.click(...q); await w(400); await shot('picked'); const f = p.locator('[data-bdf="no"]'); ok(await f.inputValue() === '2', 'its number is in Properties'); await f.fill('1'); await f.press('Tab'); await w(600);
  ok((await no(p)).join() === '2,1', 'typed, the two change places', await no(p)); await f.fill('7A'); await f.press('Tab'); await w(600); ok((await no(p)).join() === '2,7A', 'or any other', await no(p)); await shot('numbers');
  const t = await svg(p); ok(/>7A</.test(t) && />Left Elevation</.test(t) && (t.match(/data-vt=/g) || []).length === 2, 'printed as it is on the screen');
  await p.evaluate((b) => document.querySelector(`[data-prpitem="${b}"]`).click(), b); await w(1000); ok(/7A/.test(await s()), 'and the mark on the other sheet says it', await s());
  const r = (await rec(p)).num; ok(r !== (await rec(p, a)).num, 'two sheets, two numbers');
});
part('room', async (p, ok, shot) => {
  await start(p); await sheet(p); await put(p, 'Level'); await shot('room');
  const T = await p.evaluate(() => { const B = document.querySelector('.a3d-ldr-tools'), e = B.querySelector('.a3d-ldr-end').getBoundingClientRect(), R = document.querySelector('.a3d-rptabs'); return [[...B.querySelectorAll('button[data-ldr^="t:"]')].every((b) => b.getBoundingClientRect().right <= e.left + 1), R.scrollWidth <= R.clientWidth + 1, [...R.querySelectorAll('button')].filter((b) => !b.hidden).map((b) => b.textContent)]; });
  ok(T[0], 'every drawing tool is in sight'); ok(T[1] && T[2].length === 4, 'and every tab, whole', T);
  await p.locator('#a3d-topbar button, .a3d-top button, button', { hasText: /^Assistant$/ }).locator('visible=true').first().click(); await w(500); ok(await p.evaluate(() => { const b = [...document.querySelectorAll('.a3d-rptab')].find((b) => /Assistant/.test(b.textContent)); return !b.hidden && b.getAttribute('aria-selected') === 'true'; }), 'the Assistant is at the top of the page, and has its tab while it is open');
});
part('metric', async (p, ok) => {
  await start(p); await p.evaluate(() => window.__a3dSetUnits('m')); await sheet(p); await put(p, 'Front Elevation'); const s = await p.locator('#a3d-propsbody').innerText(); ok(!/\((in|ft)\)/.test(s) && /Width \(mm\)/.test(s) && /Pan up \(m\)/.test(s), 'sizes are in mm', s.match(/\([a-z]+\)/g)); ok(await clear(p), 'the view clears the title block');
});
part('phone', async (p, ok, shot) => {
  await start(p); await p.evaluate(() => { document.querySelector('.a3d-prp [data-prpact="layout"]').click(); document.querySelector('#a3d-ltmenu button').click(); }); await w(900); await put(p, 'Level'); await put(p, 'Front Elevation'); await shot('phone'); ok((await maps(p)).length === 2 && await clear(p), 'two views share a sheet on a phone'); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page is no wider than the phone');
}, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await runParts(PARTS);
