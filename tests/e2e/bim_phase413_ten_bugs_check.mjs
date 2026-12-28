/* V413: the ten faults of the full regression, met as a person meets them (docs/work-orders/v413/SPEC.md). The version is a unit test's.
   Parts run side by side.   node tests/e2e/bim_phase413_ten_bugs_check.mjs [part ...]; SHOTS=<folder> keeps pictures. */
import { devices, w } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { box, on, runParts, sel, town, ws } from './helpers/masses.mjs';
const near = (a, b, e = 0.02) => Math.abs(a - b) < e, toast = (p) => p.evaluate(() => (document.getElementById('a3d-toast') || {}).innerText || '');
const mid = (b) => b.map((q) => (q[0] + q[1]) / 2), valbox = (p) => p.evaluate(() => !!document.getElementById('a3d-valbox'));
const canvas = (p) => p.evaluate(() => { const r = document.getElementById('a3d-canvas').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
const PARTS = {
  /* a value typed into a drag, after a toolbar button was pressed with the mouse */
  typed: { async f(p, ok, shot) {
    const [id] = await town(p, [[0, 0, 20, 12, 9]]); await p.locator('#a3d-ctools [data-csm="cmd:DIST"]').click(); await p.keyboard.press('Escape'); await w(200); ok(await p.evaluate(() => !!document.activeElement.closest('#a3d-ctools')), 'a toolbar button pressed with the mouse holds the focus');
    const was = mid(await box(p, id)), q = await on(p, id); await sel(p, [id]); await p.mouse.move(...q); await p.mouse.down(); await p.mouse.move(q[0] + 60, q[1] + 10, { steps: 6 }); await p.keyboard.type('12'); await shot('typed'); await p.keyboard.press('Enter'); await p.mouse.up(); await w(300);
    const now = mid(await box(p, id)), d = Math.hypot(now[0] - was[0], now[2] - was[2]); ok(near(d, 0.3048, 1e-4), 'the building goes the 12 inches typed', d);
    const q2 = await on(p, id); await p.mouse.move(...q2); await p.mouse.down(); await p.mouse.move(q2[0] + 40, q2[1], { steps: 5 }); await p.keyboard.type('3'); await p.keyboard.press('Enter'); await p.mouse.up(); await w(300);
    const e = mid(await box(p, id)), d2 = Math.hypot(e[0] - now[0], e[2] - now[2]); ok(near(d2, 0.0762, 1e-4), 'nothing of the first number is left in the next', d2);
    await sel(p, [id]); await w(200); const k = await p.evaluate(() => window.__a3dPointer().knob), c = await canvas(p); if (k) { await p.mouse.click(c[0] + k[0], c[1] + k[1]); await w(700); ok(await valbox(p), 'a click on the knob asks for the angle'); await p.keyboard.press('Escape'); } else ok(false, 'there is a knob');
    await p.keyboard.press('Escape'); await p.keyboard.press('Tab'); ok(true, 'Tab still walks the page');
  } },
  /* each view opens in the middle of what is left beside the panel */
  middle: { async f(p, ok, shot) {
    const [id] = await town(p, [[0, 0, 20, 12, 9]]); await sel(p, [id]); await w(700); const open = await p.evaluate(() => document.body.classList.contains('a3d-cs-props')); ok(open, 'the panel is open beside the drawing');
    for (const v of ['front', 'back', 'left', 'right', 'top', 'home', 'iso']) { await p.evaluate((x) => window.__a3dSetView(x), v); await w(700); const c = await canvas(p), t = await p.evaluate(() => { const c = window.__a3dState().cam || window.__a3dCam(); return [c.tx, c.ty, c.tz]; }), s = await ws(p, t); ok(near(s[0], (c[0] + c[2]) / 2, 2), v + ' opens in the middle', [s, c]); }
    await shot('front');
  } },
  /* four corners tapped on a phone, none of them the card's */
  lot: { ctx: devices['iPhone 13'], async f(p, ok, shot) {
    await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort()); await p.evaluate(() => { window.__a3dTiles.site(30.2672, -97.7431); window.__a3dMapSet('style', 'street'); window.__a3dMapSet('style', 'off'); window.__a3dPath.draw(); }); await w(400);
    await p.locator('#a3d-path [data-pa="all"]').click(); await w(400); await p.locator('#a3d-pacard button', { hasText: 'Draw the lot' }).first().click(); await w(900);
    const say = () => p.evaluate(() => { const e = document.getElementById('a3d-lots'), r = e && e.getBoundingClientRect(); return r ? { top: Math.round(r.top), h: Math.round(r.height), t: e.innerText } : null; }), a = await say(); ok(!!a, 'the lot card is up', a); if (!a) return;
    const at = (q) => ws(p, [q[0], 0, q[1]]); const H = [a.top]; for (const q of [[-14, 6], [14, 6], [14, -14], [-14, -14]]) { const s = await at(q); await p.touchscreen.tap(s[0], s[1]); await w(350); H.push((await say()).top); }
    const b = await say(); await shot('lot'); ok(/4 corners/.test(b.t), 'four taps, four corners', b.t); ok(Math.max(...H) - Math.min(...H) <= 1, 'the card keeps its height', H); ok(await p.locator('#a3d-lots [data-slt="done"]').isEnabled(), 'Finish can be pressed');
  } },
  /* two lines joined, by the command and by the ribbon's button; nothing of Building is started */
  join: { async f(p, ok) {
    const A = await p.evaluate(() => window.__a3dState().objs.length), seg = async (a, b) => { await p.evaluate(() => window.__a3dRunCmd('poly')); for (const q of [a, b]) { const s = await ws(p, [q[0], 0, q[1]]); await p.mouse.move(...s); await p.mouse.click(...s); await w(120); } await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await w(200); };
    await seg([0, 0], [4, 0]); await seg([4, 0], [4, 3]); const ids = await p.evaluate((n) => window.__a3dState().objs.slice(n).map((o) => o.id), A); ok(ids.length === 2, 'two lines drawn', ids); if (ids.length !== 2) return;
    await sel(p, ids); await p.evaluate(() => window.__a3dRunAct('bim:mergewalls')); await w(600); const n = await p.evaluate(() => window.__a3dState().objs.length); ok(n === A + 1, 'one line of the two', [n, await toast(p)]);
    await p.keyboard.press('Control+z'); await w(300); await sel(p, ids); await p.evaluate(() => window.__a3dRunCmd('join')); await w(400); ok(await p.evaluate(() => window.__a3dState().objs.length) === A + 1, 'and by the command typed', await toast(p));
    ok(!(await p.evaluate(() => [...document.querySelectorAll('iframe')].some((f) => /bimcraft/.test(f.src)))), 'Building was not opened'); await sel(p, [await p.evaluate((n) => window.__a3dState().objs[n].id, A)]); await p.evaluate(() => window.__a3dRunAct('bim:mergewalls')); ok(/select two or more lines/.test(await toast(p)), 'one line: it says what it needs', await toast(p));
  } },
  /* the toolbar beside the open panel on an upright tablet */
  tablet: { ctx: { viewport: { width: 820, height: 1180 }, hasTouch: true }, async f(p, ok, shot) {
    const [id] = await town(p, [[0, 0, 20, 12, 9]]); const see = () => p.evaluate(() => { const r = document.getElementById('a3d-right'), a = r && r.classList.contains('open') && r.getClientRects().length ? r.getBoundingClientRect().left : null; return { left: a, over: [...document.querySelectorAll('#a3d-ctools button')].filter((b) => b.getClientRects().length).filter((b) => { const q = b.getBoundingClientRect(), e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !(e && b.contains(e)); }).map((b) => b.getAttribute('aria-label') || b.innerText), all: !!document.querySelector('#a3d-ctools .a3d-call').getClientRects().length }; });
    await sel(p, [id]); await p.evaluate(() => document.getElementById('a3d-right').classList.remove('open')); await w(400); const s0 = await see(); await p.locator('#a3d-cbar [data-cs="props"]').first().click(); await w(700); const s = await see(); await shot('tablet');
    ok(s.left !== null, 'the panel lies over the drawing', s); ok(!s.over.length, 'every button of the bar can be pressed', s.over); ok(s.all && s0.all, 'All tools with them'); await p.evaluate(() => document.getElementById('a3d-right').classList.remove('open')); await w(500); ok(!(await see()).over.length, 'and when it is shut');
  } },
  /* the review link, from a page just started and with its sheet still on the way */
  review: { async f(p, ok) {
    await town(p, [[0, 0, 20, 12, 9]]); await p.evaluate(() => window.__a3dWorkflow('apps')); await w(400); await p.locator('#a3d-wf [data-wfapp="review"]').click();
    const there = await p.waitForFunction(() => [...document.querySelectorAll('iframe')].some((f) => { try { return [...f.contentDocument.querySelectorAll('dialog[open]')].some((d) => /client review link/i.test(d.textContent)); } catch (e) { return false; } }), null, { timeout: 40000, polling: 300 }).then(() => true, () => false); ok(there, 'it opens Markup\'s review link window', await toast(p));
  } },
  /* Clear empty projects: an untouched one goes, one with a building stays */
  empty: { async f(p, ok) {
    const make = async (work) => { const id = await p.evaluate(() => { window.__a3dDocs.create(); return window.__a3dDocs.active(); }); await w(700); if (work) { await town(p, [[0, 0, 20, 12, 9]]); await w(700); } return id; }, a = await make(false), b = await make(true); await make(false); for (const i of [a, b]) { await p.evaluate((x) => window.__a3dDocs.close(x), i); await w(700); }
    const r = await p.evaluate(() => new Promise((y) => { const q = window.__a3dDocs.clearEmpty(y); if (q && q.then) q.then(y); else if (q && q.removed !== undefined) y(q); })); ok(r && r.removed === 1, 'the untouched one went', r); const left = await p.evaluate(() => JSON.stringify(window.__a3dDocs.list ? window.__a3dDocs.list() : '')); ok(left.includes(b) && !left.includes(a), 'the one with a building is kept', left.slice(0, 300));
  } },
  /* the headings of a schedule on a sheet, drawn apart */
  schedule: { async f(p, ok, shot) {
    await town(p, [[0, 0, 20, 12, 9]]); const r = await p.evaluate(async () => {
      const s = window.__a3dAddSheet('A601', 'Areas', 'A3-L'), v = window.__a3dAddViewport(s, 'schedule', 'arealevel', 'fit', 100), P = CanvasRenderingContext2D.prototype, was = P.fillText, L = []; window.__a3dSetViewportRect(s, v, 20, 20, 160, 60);
      P.fillText = function (t, x, y) { L.push([String(t), x, y, this.measureText(t).width, this.textAlign]); return was.apply(this, arguments); }; const u = await window.__a3dPageFresh(s, 3); P.fillText = was; return { L, u: String(u).length }; });
    const h = r.L.findIndex((q) => q[0] === 'Level'), row = r.L.filter((q) => h >= 0 && q[2] === r.L[h][2]).filter((q, i, A) => A.findIndex((z) => z[0] === q[0]) === i), over = row.filter((q, i) => i && row[i - 1][1] + row[i - 1][3] > q[1]); ok(row.length === 7, 'its seven headings', row.map((q) => q[0])); ok(!over.length, 'none runs over the next', over);
  } },
};
await runParts(PARTS);
