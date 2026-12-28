/* bim_phase423_parent_pages_check.mjs -- V423 (docs/work-orders/v423/SPEC.md): parent pages, page numbers, margins, guides, bleed, text from frame to frame and round things.
     node tests/e2e/bim_phase423_parent_pages_check.mjs [part ...]      SHOTS=dir keeps the pictures. */
import { w } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { go } from './helpers/places.mjs';
import { town, runParts } from './helpers/masses.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; };
const ldr = (p) => p.evaluate(() => window.__a3dLdr()), rec = (p, i) => p.evaluate((i) => window.__a3dBrdRecord(i || window.__a3dLdr().id), i), undo = (p) => p.evaluate(() => window.__a3dUndoDepth());
const svg = (p, i) => p.evaluate((i) => window.__a3dLayoutSvg(i || window.__a3dLdr().id).svg, i), flow = (p, b, i) => p.evaluate(([b, i]) => window.__a3dFlow.of(b, i), [b, i]), sel = (p, L) => p.evaluate((L) => window.__a3dBdeSelect(L), L);
const at = (p, x, y) => p.evaluate(([x, y]) => { const s = window.__a3dLdr(), r = document.querySelector('.a3d-ldr-stage').getBoundingClientRect(), k = s.z * 96 / 25.4; return [r.left + s.x + x * k, r.top + s.y + y * k]; }, [x, y]);
const click = async (p, x, y) => { await p.mouse.click(...await at(p, x, y)); await w(200); }, tool = async (p, t) => { await p.locator(`[data-ldr="t:${t}"]`).first().click(); await w(150); };
const drag = async (p, a, b) => { await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { steps: 3 }); await p.mouse.move(...b, { steps: 3 }); await w(80); await p.mouse.up(); await w(300); };
const sheet = async (p) => { await p.locator('.a3d-prp [data-prpact="layout"]').click(); await w(300); await p.locator('#a3d-ltmenu button').first().click(); await w(1000); return (await ldr(p)).id; };
const start = async (p) => { await town(p, [[0, 0, 24, 16, 12]]); await go(p, 'tab:presentation'); await w(600); return sheet(p); };
const field = async (p, f, v) => { const q = p.locator(`#a3d-propsbody [data-pxf="${f}"]`); await q.fill(String(v)); await q.press('Tab'); await w(300); }, act = async (p, a) => { await p.locator(`#a3d-propsbody [data-pxa="${a}"]`).click(); await w(400); };
const none = async (p) => { await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await sel(p, []); await w(200); }, menu = (p, s) => p.locator('#a3d-ltmenu button', { hasText: s });
const LONG = 'The house stands at the end of a quiet street and looks over the garden to the river. Its rooms are few and large. The kitchen is the middle of it and every other room opens from there. In the morning the sun comes in over the old wall and in the evening it goes down behind the trees. The walls are brick, the floors are oak, and the roof is slate from the quarry up the valley. Upstairs three bedrooms share a long landing with a window at each end.';
/* a text frame drawn and typed in */
const type = async (p, a, b, s) => { await tool(p, 'tframe'); await click(p, ...a); await click(p, ...b); await p.keyboard.insertText(s); await p.keyboard.press('Control+Enter'); await w(200); if (await p.locator('.a3d-ldr-stage textarea').count()) await p.keyboard.press('Escape'); await w(400); const B = await rec(p); return B.objs[B.objs.length - 1].id; };

part('guides', async (p, ok, shot) => {
  await start(p); await none(p); const u = await undo(p); await p.locator('#a3d-propsbody [data-pxf="rul"]').check(); await w(300); ok(await p.locator('.a3d-px-rul').count() === 2, 'two rulers');
  await field(p, 'mgt', 0.75); for (const k of ['mgb', 'mgl', 'mgr']) await field(p, k, 0.75); await field(p, 'gcn', 3); let B = await rec(p); ok(B.mg.t === 19.05 && B.mg.l === 19.05 && B.gc.n === 3, 'margins and columns typed', [B.mg, B.gc]); ok(await undo(p) - u === 5, 'an undo step each', await undo(p) - u);
  const r = await p.locator('.a3d-px-rul.v').boundingBox(); await drag(p, [r.x + 9, r.y + 200], await at(p, 60.3, 80)); B = await rec(p); ok(B.gd && B.gd[0][0] === 'v' && B.gd[0][1] === 60.325, 'a guide pulled from the ruler, to the sixteenth of an inch', B.gd);
  await drag(p, await at(p, 60.3, 90), await at(p, 73, 90)); B = await rec(p); ok(B.gd[0][1] === 73.025, 'moved', B.gd); await act(p, 'gh'); await shot('guides');
  await tool(p, 'rect'); await click(p, 73.8, 19.9); await click(p, 120, 60); B = await rec(p); let n = B.objs[B.objs.length - 1]; ok(n.t === 'rect' && n.x === 73.025 && n.y === 19.05, 'a tool catches a guide and a margin', n); await none(p);
  ok(!/pxgd|pxmg/.test(await svg(p)), 'none of it prints'); const h = await p.locator('.a3d-ldr-stage').boundingBox(); void h;
  await drag(p, await at(p, 73, 200), [r.x + 6, r.y + 300]); B = await rec(p); ok(B.gd.length === 1 && B.gd[0][0] === 'h', 'dropped back on the ruler, it is gone', B.gd); await p.keyboard.press('Control+z'); await w(400); ok((await rec(p)).gd.length === 2, 'undo brings it back');
  await p.locator('#a3d-propsbody [data-pxf="lock"]').check(); await w(200); await drag(p, await at(p, 73, 200), await at(p, 90, 200)); ok((await rec(p)).gd[0][1] === 73.025, 'locked, it stays');
  await p.locator('#a3d-propsbody [data-pxf="show"]').uncheck(); await w(200); ok(await p.locator('.a3d-ldr-ov .pxgd').count() === 0, 'hidden');
});
part('parents', async (p, ok, shot) => {
  const s1 = await start(p), s2 = await sheet(p); await p.locator('.a3d-pxl summary').click(); await w(300); await p.locator('.a3d-pxnew').click(); await w(800); let L = await ldr(p); ok(L.id === 'board-m1', 'a parent page opens', L.id); ok(/Parent A/.test(await p.locator('.a3d-ldr-bar').innerText()), 'its name in the bar');
  await act(p, 'num'); await none(p); await tool(p, 'rect'); await click(p, 20, 20); await click(p, 100, 32); await none(p); const u = await undo(p); await act(p, 'giveall'); ok(await undo(p) === u + 1, 'on every sheet in one step'); await shot('parent');
  await p.locator('.a3d-ldr-bar [data-ldr="pxdone"]').click(); await w(800); L = await ldr(p); ok(L.id === s2, 'Done goes back to the sheet', L.id); ok((await rec(p, s1)).mp === 'board-m1', 'both sheets have it');
  ok(await p.locator('.a3d-ldr-stage [data-bdp]').count() === 2, 'its things show'); ok(/>2</.test((await svg(p, s2)).replace(/\s+/g, '')) && await p.evaluate((i) => window.__a3dParents.number(i), s1) === '1', 'each sheet its own number'); await shot('sheet');
  await none(p); await click(p, 20, 26); ok((await ldr(p)).sel.length === 0, 'they are not picked'); await p.mouse.dblclick(...await at(p, 60, 26)); await w(400); ok(await menu(p, 'on this sheet only').count() === 1, 'a double click asks'); await menu(p, 'on this sheet only').click(); await w(500);
  let B = await rec(p); ok(B.mpx.length === 1 && B.objs.some((n) => n.po && n.t === 'rect'), 'the sheet\'s own now', [B.mpx, B.objs]); ok(await p.locator('.a3d-ldr-stage [data-bdp]').count() === 1, 'and once'); await p.keyboard.press('Delete'); await w(300); ok(await p.locator('.a3d-ldr-stage [data-bdp]').count() === 1, 'deleted, it stays away');
  await none(p); await act(p, 'back'); ok(await p.locator('.a3d-ldr-stage [data-bdp]').count() === 2 && !(await rec(p)).mpx, 'put back'); await p.keyboard.press('Control+z'); await w(400); ok((await rec(p)).mpx.length === 1, 'undo');  await p.keyboard.press('Control+y'); await w(400);
  await none(p); await p.locator('#a3d-propsbody [data-pxf="pn"]').check(); await w(300); await p.locator('#a3d-propsbody [data-pxf="pnst"]').selectOption('i'); await w(300); ok(await p.evaluate(() => window.__a3dParents.number(window.__a3dLdr().id)) === 'i', 'a numbering of its own');
  const s3 = await sheet(p); ok((await rec(p, s3)).mp === 'board-m1' && await p.evaluate((i) => window.__a3dParents.number(i), s3) === 'ii', 'a new sheet has it, and goes on'); await w(2500); await p.reload(); await p.waitForFunction(() => window.__a3dParents && window.__a3dBrdRecord, null, { timeout: 60000 }); await w(2500);
  ok((await p.evaluate(() => window.__a3dParents.list())).length === 1 && (await rec(p, s3)).mp === 'board-m1', 'the same after opening again');
});
part('flow', async (p, ok, shot) => {
  const s1 = await start(p); await none(p); const id = await type(p, [30, 30], [90, 60], LONG); await sel(p, [id]); await w(300); ok(await p.locator('.a3d-ldr-ov .port.over').count() === 1, 'the red mark: there is more');
  const Q = await p.evaluate((i) => window.__a3dFlow.ports(i), id); await click(p, ...Q[1]); ok(!!await p.evaluate(() => window.__a3dFlow.load()), 'pressed, the text is in hand'); await click(p, 110, 30); await click(p, 170, 60); let B = await rec(p); const two = B.objs[B.objs.length - 1].id; let a = await flow(p, s1, id), b = await flow(p, s1, two);
  ok(a.of === 2 && b.at === 1 && b.from === a.to && b.lines.length > 2, 'it goes on in the frame drawn', [a.of, b.from, a.to]); await shot('two');
  const s2 = await sheet(p); await p.evaluate(([s]) => window.__a3dBrdOpen && window.__a3dBrdOpen(s), [s1]); void s2;
  const back = await ldr(p); if (back.id !== s1) { await p.locator(`[data-prpitem="${s1}"]`).first().click(); await w(900); } ok((await ldr(p)).id === s1, 'the first sheet again', (await ldr(p)).id);
  await sel(p, [two]); await w(300); await p.locator('#a3d-propsbody [data-fwa="load"]').click(); await w(200); await p.locator(`[data-prpitem="${s2}"]`).first().click(); await w(1000); ok((await ldr(p)).id === s2 && (await ldr(p)).tool === 'tframe', 'taken to another sheet', [await ldr(p)]);
  await click(p, 40, 40); await click(p, 200, 120); B = await rec(p, s2); const three = B.objs[B.objs.length - 1].id, c = await flow(p, s2, three); ok(c && c.of === 3 && c.over === 0 && c.to === LONG.length, 'and goes on there to its end', c && [c.of, c.over, c.to]); ok(/landing/.test(await svg(p, s2)) && !/landing/.test(await svg(p, s1)), 'print has each part on its own sheet'); await shot('next_sheet');
  await p.mouse.dblclick(...await at(p, 80, 44)); await w(400); const T = p.locator('.a3d-ldr-stage textarea'); ok(await T.count() === 1 && await T.inputValue() === LONG, 'a double click types in the whole text'); if (await T.count()) { await T.fill('Short words. ' + LONG); await p.keyboard.press('Control+Enter'); await w(200); if (await T.count()) await p.keyboard.press('Escape'); } await w(400); ok(/^Short words/.test((await rec(p, s1)).objs.find((n) => n.id === id).s), 'and changes it where it starts');
  await sel(p, [three]); await w(300); await p.locator('#a3d-propsbody [data-fwa="cutb"]').click(); await w(500); ok(await flow(p, s2, three) === null && (await flow(p, s1, two)).over > 0, 'unlinked: the words wait in the frame before'); await p.keyboard.press('Control+z'); await w(500); ok((await flow(p, s1, id)).of === 3, 'undo links it again');
  await p.locator(`[data-prpitem="${s1}"]`).first().click(); await w(900); await sel(p, [two]); await w(200); await p.keyboard.press('Delete'); await w(500); a = await flow(p, s1, id); ok(a.of === 2 && (await flow(p, s2, three)).from === a.to, 'the middle deleted, the text goes from the first to the last', a.of);
  await none(p); await click(p, 40, 40); await p.keyboard.press('Delete'); await w(500); B = await rec(p, s2); ok(/^Short words/.test(B.objs.find((n) => n.id === three).s), 'the first deleted, no word is lost', B.objs.find((n) => n.id === three).s.slice(0, 30));
});
part('wrap', async (p, ok, shot) => {
  const s = await start(p); await none(p); const id = await type(p, [30, 30], [190, 110], LONG + ' ' + LONG); await tool(p, 'ellipse').catch(async () => tool(p, 'circle')); await click(p, 110, 65); await click(p, 128, 65); let B = await rec(p); const o = B.objs[B.objs.length - 1]; ok(o.t === 'ellipse', 'a circle over it', o); await sel(p, [o.id]); await w(300);
  await p.locator('#a3d-propsbody [data-fwf="k"]').selectOption('shape'); await w(500); const R = await flow(p, s, id); const by = {}; R.lines.forEach((l) => { (by[l.y.toFixed(2)] = by[l.y.toFixed(2)] || []).push(l); }); ok(Object.values(by).filter((L) => L.length === 2).length > 3, 'text on both sides, on one line', R.lines.length);
  const g = R.lines.filter((l) => { const y = 30 + l.y - 1, x0 = 30 + l.x, x1 = x0 + l.w, cx = o.x + o.w / 2, cy = o.y + o.h / 2, r = o.w / 2, d = r * r - (y - cy) * (y - cy); return d > 0 && x0 < cx + Math.sqrt(d) && x1 > cx - Math.sqrt(d); }); ok(!g.length, 'none over the circle', g); await none(p); await shot('shape', true);
  await sel(p, [o.id]); await w(200); await p.locator('#a3d-propsbody [data-fwf="k"]').selectOption('jump'); await w(400); ok(!(await flow(p, s, id)).lines.some((l) => 30 + l.y > o.y && 30 + l.y - 2 < o.y + o.h), 'or none beside it');
  await sel(p, [id]); await w(200); await p.locator('#a3d-propsbody [data-fwf="iw"]').check(); await w(400); ok(await flow(p, s, id) === null, 'a text can go over it');
});
part('bleed', async (p, ok, shot) => {
  await start(p); await none(p); const u = await undo(p); await field(p, 'blo', 0.125); await p.locator('#a3d-propsbody [data-pxf="blm"]').check(); await w(300); ok(await undo(p) - u === 2 && await p.locator('.a3d-ldr-ov .pxbl').count() === 1, 'the line past the edge');
  await tool(p, 'rect'); await click(p, -3, -3); await click(p, 80, 40); await none(p); const pg = await p.evaluate(() => { const m = /viewBox="([^"]+)"/.exec(window.__a3dLayoutSvg(window.__a3dLdr().id).svg); return m[1].split(' ').map(Number); });
  await p.evaluate(() => { window.open = () => { const D = { t: '', write(s) { D.t += s; }, close() { window.__printed = D.t; } }; return { document: D, focus() {}, print() {}, close() {} }; }; }); await p.locator('.a3d-ldr-bar [data-clb="print"]').click(); await p.waitForFunction(() => window.__printed, null, { timeout: 20000 }); const t = await p.evaluate(() => window.__printed), m = /@page\s*\{\s*size:\s*([\d.]+)mm ([\d.]+)mm/.exec(t);
  ok(m && Math.abs(+m[1] - pg[2] - 18) < 0.1 && Math.abs(+m[2] - pg[3] - 18) < 0.1, 'the paper is larger, for the bleed and the marks', [m && m.slice(1), pg]); ok(/M0 -/.test(t), 'crop marks');
  const q = await p.context().newPage(); await q.setContent(t.replace(/<script[\s\S]*?<\/script>/g, '')); await q.setViewportSize({ width: 1700, height: 1200 }); await w(400); if (process.env.SHOTS) await q.screenshot({ path: process.env.SHOTS + '/bleed_print.png' }); await q.close(); await shot('bleed');
});
part('phone', async (p, ok, shot) => {
  await start(p); await none(p); await p.evaluate(() => window.__a3dParents.make()); await w(600); await p.setViewportSize({ width: 390, height: 844 }); await w(900); await p.locator('[data-ldr="fit"]').click(); await w(300); ok(await p.locator('.a3d-ldr-bar [data-ldr="pxdone"]').isVisible(), 'Done is in reach'); await shot('phone');
  ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 390, 'nothing past the side');
});
runParts(PARTS);
