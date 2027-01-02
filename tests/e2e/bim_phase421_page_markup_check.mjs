/* bim_phase421_page_markup_check.mjs -- V421 (docs/work-orders/v421/SPEC.md): marking up a sheet, its comments, and what print and Present have of it.
     node tests/e2e/bim_phase421_page_markup_check.mjs [part ...]      SHOTS=dir keeps the pictures. */
import { w, devices } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { go } from './helpers/places.mjs';
import { town, runParts } from './helpers/masses.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; };
const ldr = (p) => p.evaluate(() => window.__a3dLdr()), rec = (p, i) => p.evaluate((i) => window.__a3dBrdRecord(i || window.__a3dLdr().id), i), mks = async (p, i) => (await rec(p, i)).objs.filter((n) => n.t === 'mk');
const undo = (p) => p.evaluate(() => window.__a3dUndoDepth()), svg = (p) => p.evaluate(() => window.__a3dLayoutSvg(window.__a3dLdr().id).svg);
const at = (p, x, y) => p.evaluate(([x, y]) => { const s = window.__a3dLdr(), r = document.querySelector('.a3d-ldr-stage').getBoundingClientRect(), k = s.z * 96 / 25.4; return [r.left + s.x + x * k, r.top + s.y + y * k]; }, [x, y]);
const click = async (p, x, y) => { await p.mouse.click(...await at(p, x, y)); await w(120); };
const drag = async (p, a, b) => { await p.mouse.move(...await at(p, ...a)); await p.mouse.down(); await p.mouse.move(...await at(p, ...b), { steps: 5 }); await p.mouse.up(); await w(500); };
const pr = (p, s) => p.locator('#a3d-propsbody ' + s), tool = async (p, k) => { await p.locator(`.a3d-mk-row [data-ldr="t:${k}"]`).click(); await w(120); };
const type = async (p, s) => { await p.locator('.a3d-ldr-write').fill(s); await p.keyboard.press('Control+Enter'); await w(600); };
/* a mass 24 by 16 m, a sheet with its plan */
const start = async (p) => {
  await town(p, [[0, 0, 24, 16, 12]]); await go(p, 'tab:presentation'); await w(500); const src = await p.locator('#a3d-leftpanel [data-vdsrc]').first().getAttribute('data-vdsrc');
  await p.evaluate((x) => window.__a3dVd.place(x), src); await w(900); await p.locator('[data-ldr="mkrow"]').click(); await w(400); const F = (await rec(p)).objs.find((n) => n.t === 'map'); return { src, F };
};
part('draw', async (p, ok, shot) => {
  const { F } = await start(p), X = F.x + 8, Y = F.y + 8; ok(await p.locator('.a3d-mk-row button').count() === 16, 'Markup opens a row of its tools'); const e = await p.evaluate(() => { const b = document.querySelector('[data-ldr="mkrow"]').getBoundingClientRect(), t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!t.closest('[data-ldr="mkrow"]') && b.right <= document.querySelector('[data-brd="draw"]').getBoundingClientRect().left + 1; }); ok(e, 'and is in sight itself'); const u = await undo(p);
  await tool(p, 'mkcloud'); await drag(p, [X, Y], [X + 40, Y + 22]); let M = await mks(p);
  ok(M.length === 1 && M[0].k === 'cloud' && Math.abs(M[0].w - 40) < 1.5 && M[0].at, 'a cloud, dragged', M); ok(await undo(p) === u + 1, 'one undo step, its layer with it', await undo(p) - u);
  ok(await pr(p, '[data-mkf="s"]').count() === 1, 'selected, its comment ready in Properties'); await pr(p, '[data-mkf="s"]').fill('Is this wall moving?'); await pr(p, '[data-mkf="s"]').blur(); await w(400); ok((await mks(p))[0].s === 'Is this wall moving?', 'typed and kept'); ok(await p.evaluate(() => { const t = document.querySelector('#a3d-propsbody [data-mkf="s"]').getBoundingClientRect(), b = document.querySelector('#a3d-propsbody').getBoundingClientRect(); return t.right <= b.right; }), 'its box inside the panel');
  await tool(p, 'mkcall'); await click(p, X + 60, Y + 40); await click(p, X + 75, Y + 5); await type(p, 'Stair to be 1.2 m wide here, and the door swings the other way so that it clears the landing');
  M = await mks(p); ok(M[1] && M[1].k === 'call' && M[1].h > 8 && Math.abs(M[1].x + M[1].tx - X - 60) < 2, 'a callout: point, place, words; as high as they need', M[1]);
  await tool(p, 'mkhi'); await drag(p, [X, Y + 40], [X + 45, Y + 50]); await tool(p, 'mknote'); await click(p, X + 5, Y + 75); await type(p, 'Ask the client'); ok((await mks(p))[3].k === 'note', 'a highlight and a note');
  await tool(p, 'mkpen'); const a = await at(p, X + 20, Y + 65); await p.mouse.move(...a); await p.mouse.down(); for (let i = 1; i < 25; i++) await p.mouse.move(a[0] + i * 4, a[1] + 14 * Math.sin(i / 3)); await p.mouse.up(); await w(500);
  M = await mks(p); ok(M[4] && M[4].k === 'pen' && M[4].pts.length > 4 && (await ldr(p)).tool === 'mkpen', 'the pen, which stays in hand', M[4]); await p.keyboard.press('Escape'); await w(200);
  await tool(p, 'mkstamp'); await click(p, X + 110, Y + 75); await p.locator('#a3d-ltmenu button', { hasText: 'Approved as noted' }).click(); await w(500); M = await mks(p); ok(M[5].s === 'Approved as noted' && /20\d\d$/.test(M[5].sub), 'a stamp with its date', M[5]);
  await shot('drawn'); const s = await svg(p); ok(/APPROVED AS NOTED/.test(s) && /Stair to be/.test(s) && /mix-blend-mode:multiply/.test(s), 'all of it in print');
  await p.keyboard.press('Control+z'); await w(500); ok((await mks(p)).length === 5, 'undo takes the last');
  await p.locator('.a3d-ldr-tools [data-ldr="t:pline"]').click(); for (const q of [[X + 170, Y], [X + 200, Y], [X + 200, Y + 30]]) await click(p, ...q); await p.keyboard.press('Enter'); await w(500);
  await p.keyboard.type('LINE'); await p.keyboard.press('Enter'); await click(p, X + 170, Y + 40); await click(p, X + 200, Y + 50); await p.keyboard.press('Escape'); await w(400);
  const O = (await rec(p)).objs; ok(O.some((n) => n.t === 'pline' && n.pts.length === 3) && O.some((n) => n.t === 'line'), 'a polyline and a line draw as they did');
});
part('measure', async (p, ok, shot) => {
  const { F } = await start(p), cx = F.x + F.w / 2, cy = F.y + F.h / 2, m = 1000 / F.den; 
  const P = [[-12, -8], [12, -8], [12, 8], [-12, 8]].map((q) => [cx + (q[0] - (F.px || 0)) * m, cy + (q[1] + (F.py || 0)) * m]);
  await tool(p, 'mkarea'); for (const q of P) await click(p, ...q); await p.keyboard.press('Enter'); await w(600); await shot('area'); let M = await mks(p);
  const v = parseFloat((await p.locator('.a3d-ldr-stage [data-bde="' + M[0].id + '"] text').first().textContent())); ok(Math.abs(v - 4133) < 80, 'an area through the view is the model\'s, 384 m2 in feet', v);
  await tool(p, 'mklen'); await click(p, ...P[0]); await click(p, ...P[1]); await p.keyboard.press('Enter'); await w(600); M = await mks(p); const L = await p.locator('.a3d-ldr-stage [data-bde="' + M[1].id + '"] text').first().textContent(); ok(/^7[89]'-[\d /]+"$/.test(L), 'a length, 24 m in feet and inches', L);
  const before = M[0]; await p.evaluate(([id, d]) => { window.__a3dBdeSelect([id]); }, [F.id]); await w(300); await pr(p, '[data-bdf="px"]').fill(String(((F.px || 0) + 2) / 0.3048)); await pr(p, '[data-bdf="px"]').press('Enter'); await w(900);
  M = await mks(p); ok(Math.abs(before.x - M[0].x - 2 * m) < 0.05, 'the view panned 2 m: the area went with it', [before.x, M[0].x, m]);
  await tool(p, 'mkcnt'); for (const q of [[20, 20], [35, 25], [50, 20]]) await click(p, F.x + q[0], F.y + q[1]); await p.keyboard.press('Enter'); await w(500); M = await mks(p); ok(M[2].k === 'cnt' && M[2].pts.length === 3, 'three counted', M[2]);
  await pr(p, '[data-mka="more"]').click(); await click(p, F.x + 65, F.y + 25); await p.keyboard.press('Enter'); await w(500); M = await mks(p); ok(M.length === 3 && M[2].pts.length === 4, 'one more, in the same count'); await p.evaluate((id) => window.__a3dBdeSelect([]), 0); for (let i = 0; i < 5; i++) await p.locator('[data-ldr="in"]').evaluate((e) => e.click()); await w(500); await shot('measured');
});
part('comments', async (p, ok, shot) => {
  const { src } = await start(p), one = (await ldr(p)).id; await tool(p, 'mkcloud'); await drag(p, [40, 40], [80, 60]); await tool(p, 'mknote'); await click(p, 100, 100); await type(p, 'Check the setback');
  await p.locator('.a3d-prp [data-prpact="layout"]').click(); await w(300); await p.locator('#a3d-ltmenu button').first().click(); await w(1200); const two = (await ldr(p)).id; await tool(p, 'mkcloud'); await drag(p, [50, 50], [90, 80]);
  await p.locator('[data-ldr="mklist"]').click(); await w(500); ok(await pr(p, '.a3d-mkgo').count() === 3 && await pr(p, '.a3d-vlh').count() === 2, 'Comments lists the markups of both sheets'); await shot('list');
  await pr(p, '[data-mkf="me"]').fill('Test Person'); await pr(p, '[data-mkf="me"]').press('Tab'); await w(300);
  await pr(p, '.a3d-mkgo', ).filter({ hasText: 'setback' }).click(); await w(1200); ok((await ldr(p)).id === one && (await ldr(p)).sel.length === 1, 'a press goes to its sheet and selects it');
  await pr(p, '[data-mkre]').fill('Fixed on A-101'); await pr(p, '[data-mkre]').press('Control+Enter'); await w(500); await pr(p, '[data-mkf="st"]').selectOption('done'); await w(500); const n = (await mks(p))[1];
  ok(n.st === 'done' && n.rp.length === 2 && n.rp[0].s === 'Fixed on A-101' && n.rp[0].by === 'Test Person' && n.rp[1].st === 'done', 'answered and completed, signed', n); await shot('thread');
  await pr(p, '[data-mkf="fst"]').selectOption('open'); await w(300); ok(await pr(p, '.a3d-mkgo').count() === 2, 'only the open ones'); await pr(p, '[data-mkf="only"]').check(); await w(300); ok(await pr(p, '.a3d-mkgo').count() === 1, 'of this sheet'); await pr(p, '[data-mkf="only"]').uncheck(); await w(200);
  const s0 = await svg(p); await pr(p, '[data-mkf="print"]').uncheck(); await w(400); const s1 = await svg(p); ok(s1.length < s0.length && await p.locator('.a3d-ldr-stage .a3d-clb-dhit').count() > 0, 'left out of print, still on the sheet', [s0.length, s1.length]);
  const [d] = await Promise.all([p.waitForEvent('download'), pr(p, '[data-mka="csv"]').click()]); ok(/markups\.csv$/.test(d.suggestedFilename()), 'the list exported');
  await pr(p, '[data-mkf="on"]').uncheck(); await w(500); ok(await p.locator('.a3d-ldr-stage .a3d-clb-dhit').count() === 0, 'hidden on the sheets'); await pr(p, '[data-mkf="on"]').check(); await w(500);
  await w(2500); const P0 = JSON.stringify(await mks(p)); await p.reload(); await p.waitForFunction(() => window.__a3dTb && window.__a3dBrdRecord, null, { timeout: 60000 }); await w(2500); ok(JSON.stringify(await mks(p, one)) === P0, 'the same after opening again'); void two; void src;
});
part('phone', async (p, ok, shot) => {
  await start(p); await p.setViewportSize({ width: 390, height: 844 }); await w(900); await p.locator('[data-ldr="fit"]').click(); await w(300); await shot('phone');
  await p.locator('.a3d-mk-row [data-ldr="t:mkcloud"]').scrollIntoViewIfNeeded(); const b = await p.locator('.a3d-mk-row [data-ldr="t:mkcloud"]').boundingBox(); ok(b.height >= 40, 'tools a finger can press', b); await tool(p, 'mkcloud'); await drag(p, [60, 60], [140, 110]); ok((await mks(p)).length === 1, 'a cloud on a phone');
  await p.locator('.a3d-mk-row [data-ldr="mklist"]').scrollIntoViewIfNeeded(); await p.locator('[data-ldr="mklist"]').click(); await w(700); await shot('phone_list'); ok(await pr(p, '.a3d-mkgo').isVisible(), 'and its comments');
});
await runParts(PARTS);
