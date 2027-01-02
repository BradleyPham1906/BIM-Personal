/* bim_phase422_title_block_file_check.mjs -- V422 (docs/work-orders/v422/SPEC.md): a title block opened from a DWG, DXF, PDF or picture, and the revision table.
     node tests/e2e/bim_phase422_title_block_file_check.mjs [part ...]      SHOTS=dir keeps the pictures. */
import fs from 'node:fs';
import { w } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { go } from './helpers/places.mjs';
import { town, runParts } from './helpers/masses.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; };
const ldr = (p) => p.evaluate(() => window.__a3dLdr()), rec = (p, i) => p.evaluate((i) => window.__a3dBrdRecord(i || window.__a3dLdr().id), i), tb = async (p, i) => (await rec(p, i)).objs.find((n) => n.t === 'tblock');
const undo = (p) => p.evaluate(() => window.__a3dUndoDepth()), svg = (p) => p.evaluate(() => window.__a3dLayoutSvg(window.__a3dLdr().id).svg), rv = (p, i) => p.evaluate((i) => window.__a3dRevs.of(i || window.__a3dLdr().id), i);
const at = (p, x, y) => p.evaluate(([x, y]) => { const s = window.__a3dLdr(), r = document.querySelector('.a3d-ldr-stage').getBoundingClientRect(), k = s.z * 96 / 25.4; return [r.left + s.x + x * k, r.top + s.y + y * k]; }, [x, y]);
const click = async (p, x, y) => { await p.mouse.click(...await at(p, x, y)); await w(150); };
const start = async (p) => { await town(p, [[0, 0, 24, 16, 12]]); await go(p, 'tab:presentation'); await w(600); await p.locator('.a3d-prp [data-prpact="layout"]').click(); await w(300); await p.locator('#a3d-ltmenu button').first().click(); await w(1000); };
const bring = async (p, f) => {
  await p.locator('.a3d-prp [data-pt="setup"]').click(); await w(200); await p.locator('.a3d-tbl summary').first().evaluate((s) => { if (!s.parentNode.open) s.click(); }); await w(200);
  const [c] = await Promise.all([p.waitForEvent('filechooser'), p.locator('.a3d-tb-from').click()]); await c.setFiles(f); await w(2500);
};
const DXF = 'tests/fixtures/title-block/sheet-a3.dxf', DWG = 'tests/fixtures/dwg/kitchen-equipment.dwg', menu = (p, s) => p.locator('#a3d-ltmenu button', { hasText: s });
/* a page of a PDF, 420 x 297 mm: a frame and four labels, one with a value */
const pdf = () => {
  const s = '1 w 28 28 1134 786 re S 800 28 362 120 re S BT /F1 9 Tf 810 130 Td (PROJECT NAME) Tj ET BT /F1 14 Tf 810 112 Td (Old house) Tj ET BT /F1 9 Tf 810 70 Td (DRAWN BY:) Tj ET BT /F1 9 Tf 1000 70 Td (SHEET NO.) Tj ET BT /F1 9 Tf 40 40 Td (Made for a test) Tj ET';
  const O = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 1190.55 841.89]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>', `<</Length ${s.length}>>\nstream\n${s}\nendstream`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'];
  let t = '%PDF-1.4\n'; const X = O.map((o, i) => { const a = t.length; t += `${i + 1} 0 obj\n${o}\nendobj\n`; return a; }), a = t.length;
  return { name: 'office.pdf', mimeType: 'application/pdf', buffer: Buffer.from(t + `xref\n0 6\n0000000000 65535 f \n${X.map((x) => String(x).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${a}\n%%EOF`) };
};
part('drawing', async (p, ok, shot) => {
  await start(p); await p.locator('#a3d-leftpanel [data-vdsrc]').first().waitFor({ state: 'attached' }); const src = await p.locator('#a3d-leftpanel [data-vdsrc]').first().getAttribute('data-vdsrc');
  const u = await undo(p); await bring(p, DXF); ok(await menu(p, 'Layout A3').count() === 1 && await menu(p, 'Block A3 FRAME').count() === 1, 'a file with two says which'); await menu(p, 'Layout A3').click(); await w(900);
  let q = p.locator('body').filter({ hasText: 'Make this sheet' }); ok(await q.count() > 0, 'the sheet offers to be its size'); await q.first().locator('button', { hasText: 'Change the sheet' }).click(); await w(900);
  let B = await rec(p); ok(B.page.key === 'iso-A3' && B.objs[0].t === 'tblock' && !B.objs.some((n) => n.t === 'border') && Math.abs(B.objs[0].w - 420) < 0.1, 'the whole page, under everything, with no second frame', [B.page, B.objs]);
  ok(await undo(p) - u === 2, 'an undo step each', await undo(p) - u); await shot('dxf');
  await p.evaluate((x) => window.__a3dVd.place(x), src); await w(1200); B = await rec(p); const F = B.objs.find((n) => n.t === 'map'); ok(F && F.y + F.h < 257 && F.x > 10, 'a view finds room inside its frame', F);
  await click(p, F.x + 20, F.y + 20); ok((await ldr(p)).sel[0] === F.id, 'the view is pressed, not the title block over it', await ldr(p));
  await click(p, 410 - 100, 247 + 14); let n = await tb(p); ok((await ldr(p)).sel[0] === n.id, 'its words press it'); await click(p, 250, 247 + 14); await w(200);
  ok(await p.locator('.a3d-tb-fill input').count() === 1, 'a value pressed is typed'); await p.locator('.a3d-tb-fill input').fill('Garden house'); await p.keyboard.press('Enter'); await w(600); ok(/Garden house/.test(await svg(p)), 'and is on the sheet'); await shot('dxf_filled');
  await p.locator('#a3d-propsbody button', { hasText: /^Edit/ }).first().click(); await w(500); await p.locator('.a3d-ldr-bar button', { hasText: 'Revisions' }).click(); await w(500); await p.locator('.a3d-ldr-bar button', { hasText: 'Done' }).click(); await w(600);
  await p.evaluate((id) => window.__a3dBdeSelect([id]), n.id); await w(200); await p.evaluate((id) => window.__a3dRevs.fill(id, 'rv:new'), n.id); await w(200); await p.locator('.a3d-tb-fill input').fill('Issued for permit'); await p.keyboard.press('Enter'); await w(500); await shot('dxf_table'); ok((await rv(p)).length === 1, 'a revision table in one brought in, clear of its frame');
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await bring(p, DWG); await menu(p, 'K-101').click(); await w(900); q = p.locator('button', { hasText: 'Change the sheet' }); if (await q.count()) await q.first().click(); await w(900); await shot('dwg'); B = await rec(p); ok(/arch-D|24/i.test(JSON.stringify(B.page)) && B.objs.filter((o) => o.t === 'tblock').length === 1, 'the DWG\'s, on an ARCH D sheet, in the place of the other', B.page); ok(/EXAMPLE SCHOOL KITCHEN/.test(await svg(p)), 'its longest words whole');
});
part('pdf', async (p, ok, shot) => {
  await start(p); await bring(p, pdf()); await w(2500); const q = p.locator('button', { hasText: 'Change the sheet' }); if (await q.count()) await q.first().click(); await w(900); const n = await tb(p), D = await p.evaluate((d) => window.__a3dTb().d.find((x) => x.id === d), n.d).catch(() => null);
  const s = await svg(p); ok(Math.abs(n.w - 420) < 0.1 && /<image/.test(s), 'the page, its own size, as a picture', n); ok(await p.locator('.a3d-ldr-stage .a3d-tblk.whole').count() === 1, 'the page itself'); await shot('pdf'); void D;
  await click(p, 810 * 25.4 / 72 + 4, 297 - 114 * 25.4 / 72); await click(p, 810 * 25.4 / 72 + 4, 297 - 114 * 25.4 / 72); await p.locator('.a3d-tb-fill input').fill('New house'); await p.keyboard.press('Enter'); await w(600); ok(/New house/.test(await svg(p)), 'the value beside its label is a field'); await shot('pdf_filled');
  const png = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 900; c.height = 200; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 900, 200); g.strokeRect(5, 5, 890, 190); return c.toDataURL('image/png').split(',')[1]; });
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await bring(p, { name: 'strip.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }); const m = await tb(p); ok(m.d !== n.d && m.w === 180 && (await rec(p)).objs.some((o) => o.t === 'border'), 'a picture goes to the corner, and the sheet has its frame again', m); await shot('picture');
  await bring(p, { name: 'office.rfa', mimeType: '', buffer: Buffer.from('x') }); ok(/Revit keeps its files private/.test(await p.locator('body').innerText()), 'a Revit family is said no to, with the way round');
});
part('revisions', async (p, ok, shot) => {
  await start(p); await p.locator('.a3d-prp [data-pt="setup"]').click(); await w(200); await p.locator('.a3d-tbl summary').first().click(); await w(200); await p.locator('.a3d-tbtile').first().click(); await w(600); let n = await tb(p); await p.evaluate((id) => window.__a3dBdeSelect([id]), n.id); await w(300);
  await p.locator('#a3d-propsbody button', { hasText: /^Edit/ }).first().click(); await w(600); await p.locator('.a3d-ldr-bar button', { hasText: 'Revisions' }).click(); await w(600); await shot('table_new'); ok(await p.locator('#a3d-propsbody [data-bdf="up"]').count() === 1, 'the table added while the title block is edited'); await p.locator('.a3d-ldr-bar button', { hasText: 'Done' }).click(); await w(700);
  n = await tb(p); await p.evaluate((id) => window.__a3dBdeSelect([id]), n.id); await w(300); await p.locator('[data-ldr="fit"]').click(); await w(300); await shot('table_empty');
  const f = async (k) => { ok(await p.evaluate(([i, k]) => window.__a3dRevs.fill(i, k), [n.id, k]), 'pressed ' + k); await w(200); };
  await f('rv:new'); await p.locator('.a3d-tb-fill input').fill('Issued for permit'); await p.keyboard.press('Tab'); await w(400); let R = await rv(p); ok(R.length === 1 && R[0].no === '1' && /^20\d\d-/.test(R[0].d), 'a revision, with its number and today', R);
  ok(await p.locator('.a3d-tb-fill input[type=date]').count() === 1, 'Tab goes on to its date'); await p.locator('.a3d-tb-fill input').fill('2026-03-04'); await p.keyboard.press('Enter'); await w(400); ok((await rv(p))[0].d === '2026-03-04', 'typed');
  await f('rv:new'); await p.locator('.a3d-tb-fill input').fill('Stair moved'); await p.keyboard.press('Enter'); await w(400); await shot('table'); ok(/Stair moved/.test(await svg(p)) && /2026-03-04/.test(await svg(p)), 'both in print');
  const one = (await ldr(p)).id; await p.locator('.a3d-prp [data-prpact="layout"]').click(); await w(300); await p.locator('#a3d-ltmenu button').first().click(); await w(1200); ok((await rv(p)).length === 0, 'another sheet starts without them'); const T2 = await tb(p); if (T2.d !== n.d) { await p.locator('.a3d-tbtile').last().click(); await w(600); } n = await tb(p); await p.evaluate((id) => window.__a3dBdeSelect([id]), n.id); await w(300);
  await f('rv:new'); await menu(p, 'Issued for permit').click(); await w(400); ok((await rv(p)).length === 1 && (await p.evaluate(() => window.__a3dRevs.data().l.length)) === 2, 'the project\'s own are offered');
  await f('rv:r1:s'); ok(/2 sheets/.test(await p.locator('.a3d-tb-fill span').innerText()), 'it says how many sheets it changes'); await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await w(200);
  await p.locator('[data-ldr="mkrow"]').click(); await w(300); await p.locator('.a3d-mk-row [data-ldr="t:mkcloud"]').click(); await p.mouse.move(...await at(p, 60, 60)); await p.mouse.down(); await p.mouse.move(...await at(p, 120, 100), { steps: 5 }); await p.mouse.up(); await w(500);
  await p.locator('#a3d-propsbody [data-mkf="rv"]').selectOption('r2'); await w(500); R = await rv(p); ok(R.length === 2 && R[1].cloud, 'a cloud brings its revision to the sheet', R); await shot('cloud'); ok(/<polygon points="[^"]*" fill="#ffffff"/.test(await svg(p)), 'with its number beside it');
  n = await tb(p); await p.evaluate((id) => window.__a3dBdeSelect([id]), n.id); await w(200); await f('rv:r1:n'); await menu(p, 'Letters').click(); await w(300); await f('rv:r1:n'); await menu(p, 'on each sheet').click(); await w(300); ok((await rv(p)).map((q) => q.no).join() === 'A,B', 'letters, on each sheet');
  await f('rv:r1:n'); await menu(p, 'Take it off').click(); await w(300); ok((await rv(p)).length === 1 && (await rv(p, one)).length === 2, 'off this sheet only'); await f('rv:r2:n'); await menu(p, 'Delete the revision').click(); await w(300); await p.locator('button', { hasText: /^Delete$/ }).last().click(); await w(400);
  ok((await rv(p)).length === 0 && (await rv(p, one)).length === 1, 'deleted from every sheet'); await p.keyboard.press('Control+z'); await w(400); ok((await rv(p, one)).length === 2, 'undo brings it back');
  await w(2500); await p.reload(); await p.waitForFunction(() => window.__a3dRevs && window.__a3dBrdRecord, null, { timeout: 60000 }); await w(2500); ok((await rv(p, one)).length === 2, 'the same after opening again');
});
part('phone', async (p, ok, shot) => {
  await start(p); await bring(p, DXF); await menu(p, 'Layout A3').click(); await w(800); await p.locator('button', { hasText: 'Change the sheet' }).first().click(); await w(700);
  await p.setViewportSize({ width: 390, height: 844 }); await w(900); await p.locator('[data-ldr="fit"]').click(); await w(300); await shot('phone'); const n = await tb(p); await p.evaluate((id) => window.__a3dBdeSelect([id]), n.id); await w(300);
  await click(p, 250, 261); const b = await p.locator('.a3d-tb-fill').boundingBox(); ok(b && b.x >= 0 && b.x + b.width <= 390, 'its value is typed on a phone', b); await shot('phone_fill');
});
void fs;
await runParts(PARTS);
