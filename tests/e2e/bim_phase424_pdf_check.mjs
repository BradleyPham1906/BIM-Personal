/* bim_phase424_pdf_check.mjs -- V424 (docs/work-orders/v424/SPEC.md): a PDF's pages as sheets, a newer version compared, words found (scans read), the set as one PDF, markups as issues.
     node tests/e2e/bim_phase424_pdf_check.mjs [part ...]      SHOTS=dir keeps the pictures. It makes its own PDFs. */
import fs from 'node:fs';
import { w } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { go } from './helpers/places.mjs';
import { town, runParts } from './helpers/masses.mjs';
const L = await import(new URL('../../runtime/takeoffcraft-app/0.16.0/assets/vendor/pdf-lib/1.17.1/pdf-lib.esm.min.js', import.meta.url));
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; };
const ldr = (p) => p.evaluate(() => window.__a3dLdr()), rec = (p, i) => p.evaluate((i) => window.__a3dBrdRecord(i || window.__a3dLdr().id), i), undo = (p) => p.evaluate(() => window.__a3dUndoDepth());
const at = (p, x, y) => p.evaluate(([x, y]) => { const s = window.__a3dLdr(), r = document.querySelector('.a3d-ldr-stage').getBoundingClientRect(), k = s.z * 96 / 25.4; return [r.left + s.x + x * k, r.top + s.y + y * k]; }, [x, y]);
const until = async (p, f, a, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { const v = await p.evaluate(f, a); if (v) return v; await w(150); } return null; };
const drawn = (p) => until(p, () => [...document.querySelectorAll('.a3d-ldr-stage .a3d-clb-dimg.pdf')].every((e) => /url\(/.test(e.style.backgroundImage)));
/* a set of plans: v 1 or 2; the third page lies on its side, the first has a comment on it; scan: a picture, no words */
async function plans(p, v, scan) {
  const d = await L.PDFDocument.create(), f = await d.embedFont(L.StandardFonts.Helvetica), W = 1296, H = 864, k = L.rgb(0, 0, 0);
  for (let i = 1; i <= 3; i++) {
    const g = d.addPage(i === 3 ? [H, W] : [W, H]);
    if (i === 3) { g.setRotation(L.degrees(90)); g.drawText('ROOF DRAIN', { x: 400, y: 300, size: 30, font: f, rotate: L.degrees(90) }); g.drawRectangle({ x: 60, y: 60, width: H - 120, height: W - 120, borderColor: k, borderWidth: 3 }); continue; }
    g.drawRectangle({ x: 60, y: 60, width: W - 120, height: H - 120, borderColor: k, borderWidth: 3 });
    g.drawText(i === 1 ? 'SITE PLAN' : 'FIRE STAIR DETAIL', { x: 90, y: 90, size: 30, font: f });
    g.drawRectangle({ x: 200, y: 300, width: 400, height: 300, borderColor: k, borderWidth: 4 });
    g.drawRectangle({ x: v === 2 ? 700 : 650, y: 350, width: 200, height: 150, borderColor: k, borderWidth: 4 });
    if (i === 1) {
      const ap = d.context.register(d.context.flateStream('0.9 0.1 0.1 RG 6 w 3 3 94 44 re S', { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, 100, 50] }));
      g.node.set(L.PDFName.of('Annots'), d.context.obj([d.context.register(d.context.obj({ Type: 'Annot', Subtype: 'Square', Rect: [900, 650, 1100, 750], F: 4, AP: { N: ap } }))]));
    }
  }
  if (scan) {
    const u = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 1700; c.height = 1100; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1700, 1100); g.fillStyle = '#000'; g.font = '64px Arial'; g.fillText('BOUNDARY SURVEY', 200, 300); g.fillText('Concrete retaining wall', 200, 500); return c.toDataURL('image/png'); });
    const m = await d.embedPng(u); d.addPage([792, 512]).drawImage(m, { x: 0, y: 0, width: 792, height: 512 });
  }
  d.catalog.set(L.PDFName.of('PageLabels'), d.context.obj({ Nums: [0, { P: L.PDFHexString.fromText('C-101 Site plan') }, 1, { P: L.PDFHexString.fromText('C-501') }, 2, { S: 'D', St: 3 }] }));
  return { name: `plans v${v}.pdf`, mimeType: 'application/pdf', buffer: Buffer.from(await d.save()) };
}
const start = async (p) => { await town(p, [[0, 0, 24, 16, 12]]); await go(p, 'tab:presentation'); await w(600); };
const give = async (p, file, pages) => { await p.locator('.a3d-prp [data-prpact="layout"]').click(); await w(200); await p.locator('#a3d-ltmenu button', { hasText: 'Pages of a PDF' }).click(); await p.locator('[data-pdffile]').setInputFiles(file);
  const q = p.locator('#a3d-filedlg input'); await q.waitFor({ timeout: 20000 }); const said = await p.locator('#a3d-filedlg').innerText(); await q.fill(pages); await q.press('Enter'); await until(p, () => window.__a3dLdr().id); await w(500); await drawn(p); return said; };
const sheet = async (p) => { await p.locator('.a3d-prp [data-prpact="layout"]').click(); await w(300); await p.locator('#a3d-ltmenu button').first().click(); await w(1000); return (await ldr(p)).id; };
const pick = async (p, id) => { await p.evaluate((L) => window.__a3dBdeSelect(L), [id]); await w(400); };

part('place', async (p, ok, shot) => {
  await start(p); const u = await undo(p), said = await give(p, await plans(p, 1), '1-3'); ok(/It has 3/.test(said), 'it says how many pages', said); ok(await undo(p) === u + 1, 'three sheets, one undo step');
  const S = await p.evaluate(() => [...document.querySelectorAll('.a3d-prp [data-prpitem]')].map((e) => e.getAttribute('data-prpitem'))), B = await Promise.all(S.map((i) => rec(p, i)));
  ok(S.length === 3, 'three sheets', S); ok(B[0].num === 'C-101' && B[0].name === 'Site plan' && B[1].num === 'C-501', 'their numbers and names are the file\'s own', B.map((b) => [b.num, b.name]));
  ok(B[0].page.key === 'arch-B' || /^mm-|arch|ansi/.test(B[0].page.key), 'the page is its size', B[0].page); ok(B[2].objs[0].w > B[2].objs[0].h, 'the page on its side is upright', B[2].objs[0]);
  ok(await p.locator('.a3d-ldr-stage .a3d-clb-dimg.pdf').count() === 1, 'the first is open'); await shot('page');
  const a = await p.locator('.a3d-ldr-stage .a3d-clb-dimg.pdf').getAttribute('data-pdfk'); const m = await at(p, 100, 60); await p.mouse.move(...m); await p.keyboard.down('Control'); for (let i = 0; i < 8; i++) { await p.mouse.wheel(0, -240); await w(60); } await p.keyboard.up('Control'); await w(1200); await drawn(p);
  const b = await p.locator('.a3d-ldr-stage .a3d-clb-dimg.pdf').getAttribute('data-pdfk'); ok(a !== b && +b.split('|')[2] > +a.split('|')[2], 'closer, it is drawn finer', [a, b]);
  await p.locator('[data-ldr="fit"]').click(); await w(400); const x0 = (await rec(p)).objs[0].x, m1 = await at(p, 100, 100), m2 = await at(p, 160, 140); await p.mouse.move(...m1); await p.mouse.down(); await p.mouse.move(...m2, { steps: 5 }); await p.mouse.up(); await w(300); ok((await rec(p)).objs[0].x === x0 && !(await ldr(p)).sel.length, 'a drag over the page does not move it'); await p.mouse.click(...m1); await w(300); ok((await ldr(p)).sel.length === 1, 'a click picks it');
  const s = await sheet(p); await p.locator('.a3d-ldr-bar [data-brd="draw"]').click(); await w(200); await p.locator('#a3d-ltmenu button', { hasText: 'A page of a PDF' }).click(); await p.locator('[data-pdffile]').setInputFiles(await plans(p, 1));
  const q = p.locator('#a3d-filedlg input'); await q.waitFor({ timeout: 20000 }); await q.fill('2'); await q.press('Enter'); await w(1500); await drawn(p); let R = await rec(p, s), n = R.objs[R.objs.length - 1]; ok(n.t === 'pdf' && n.p === 2 && n.w > 100, 'one page on a sheet of ours', n);
  await w(2500); await p.reload(); await p.waitForFunction(() => window.__a3dBrdRecord, null, { timeout: 30000 }); await w(2500); await p.evaluate(() => { const b = document.querySelector('.a3d-start,[data-startclose]'); void b; }); R = await rec(p, s); ok(R && R.objs.some((o) => o.t === 'pdf'), 'there after opening again');
  await p.evaluate((i) => window.__a3dBrdOpen(i), S[1]); await w(800); ok(await until(p, () => { const e = document.querySelector('.a3d-clb-dimg.pdf'); return e && /url\(/.test(e.style.backgroundImage); }), 'and its page is drawn from this browser');
  const env = await p.evaluate(() => { const e = window.__a3dPdf.parse(window.__a3dPdf.env()); return e.pdfs && Object.values(e.pdfs).map((x) => [x.name, x.n, x.data.length]); }); ok(env && env.length === 1 && env[0][1] === 3 && env[0][2] > 1000, 'the project file carries it, once', env);
}, { deviceScaleFactor: 1 });
part('compare', async (p, ok, shot) => {
  await start(p); await give(p, await plans(p, 1), '1-2'); const id = (await ldr(p)).id; await pick(p, 'e1'); ok(/plans v1\.pdf/.test(await p.locator('#a3d-propsbody').innerText()), 'Properties says which file'); await until(p, () => /words can be searched/.test(document.querySelector('#a3d-propsbody').innerText)); await shot('props');
  await p.locator('#a3d-propsbody [data-pdfa="newer"]').click(); await p.locator('[data-pdffile]').setInputFiles(await plans(p, 2)); const all = p.locator('#a3d-filedlg button', { hasText: 'On all 2' }); await all.waitFor({ timeout: 20000 }); await all.click(); await w(800); await drawn(p); await w(600);
  const B = await rec(p, id), n = B.objs[0]; ok(n.was && n.was.src !== n.src && n.cv === true && /v2/.test(n.fn), 'the newer one in its place, the old one kept', n);
  const c = await until(p, () => { const P = window.__a3dPdf.store().pic, k = Object.keys(P).find((k) => k.split('|').length > 3 && P[k].c); return k && P[k].c; }); ok(c && c.gone > 100 && c.added > 100 && c.same > 1000, 'what went, what came, what stayed', c); await shot('changed');
  await p.locator('#a3d-propsbody [data-pdff="cv"]').uncheck(); await w(500); ok(!(await rec(p, id)).objs[0].cv, 'and off again'); await p.locator('#a3d-propsbody [data-pdff="cv"]').blur(); await p.keyboard.press('Control+z'); await w(400); ok((await rec(p, id)).objs[0].cv, 'Ctrl+Z');
  await pick(p, 'e1'); const x = p.locator('#a3d-propsbody [data-pdff="dx"]'); await x.fill('5'); await x.press('Tab'); await w(400); ok((await rec(p, id)).objs[0].dx === 5, 'the old one moved over');
});
part('find', async (p, ok, shot) => {
  await start(p); await give(p, await plans(p, 1, true), '1-4'); await sheet(p); const q = p.locator('[data-pfq]'); await q.fill('stair'); ok(await until(p, () => window.__a3dPdf.found().done === 'stair'), 'looked through'); let F = await p.evaluate(() => { const f = window.__a3dPdf.found(); return { n: f.n, L: f.L.map((e) => e.ttl), s: f.scans.length }; });
  ok(F.n === 1 && /C-501/.test(F.L[0]) && F.s === 1, 'on the sheet it is on; one page is a scan', F); await q.press('Enter'); await w(1200); ok(await p.locator('.a3d-ldr-ov .found.at').count() === 1, 'Enter goes there and marks it'); await drawn(p); await shot('found');
  await q.fill('roof drain'); await until(p, () => window.__a3dPdf.found().done === 'roof drain'); await p.locator('[data-pfgo]').first().click(); await w(900); const b = await p.locator('.a3d-ldr-ov .found.at').boundingBox(); ok(b && b.width > b.height, 'on a page that lay on its side', b); await drawn(p); await shot('turned');
  await q.fill('retaining'); await until(p, () => window.__a3dPdf.found().done === 'retaining'); ok(await p.evaluate(() => window.__a3dPdf.found().n) === 0, 'a scan has no words'); await p.locator('[data-pfread]').click();
  ok(await until(p, () => window.__a3dPdf.found().n === 1, null, 60000), 'read, it is found', await p.evaluate(() => window.__a3dPdf.found().scans)); await p.locator('[data-pfgo]').first().click(); await w(900); await drawn(p); await shot('scan');
  await q.press('Escape'); await w(300); ok(await p.locator('.a3d-ldr-ov .found').count() === 0 && await p.locator('[data-pfgo]').count() === 0, 'Escape clears it');
});
part('export', async (p, ok, shot) => {
  await start(p); const s = await sheet(p); await p.locator('[data-ldr="t:text"]').first().click(); await p.mouse.click(...await at(p, 60, 60)); await w(200); await p.keyboard.insertText('Bold words, 25 m² \u2014 Đường'); await p.keyboard.press('Control+Enter'); await w(300);
  await p.locator('[data-ldr="t:rect"]').first().click(); await p.mouse.click(...await at(p, 60, 90)); await p.mouse.click(...await at(p, 120, 120)); await w(300);
  await give(p, await plans(p, 1, true), '1-4'); await p.evaluate(async (s) => { const st = window.__a3dPdf.store(), h = Object.keys(st.rec)[0]; st.rec[h].txt[4] = [['BOUNDARY', 0.12, 0.2, 0.2, 0.06]]; void s; }, s);
  const R = await p.evaluate(async () => { const r = await window.__a3dPdf.bytes(); const d = await window.__a3dPdf.read(r.u), out = { note: r.note, n: d.numPages, labels: await d.getPageLabels(), side: (await d.getOutline()).map((x) => x.title), P: [], size: r.u.length }; let b = ''; for (let i = 0; i < r.u.length; i += 32768) b += String.fromCharCode.apply(null, r.u.subarray(i, i + 32768)); out.b = btoa(b);
    for (let i = 1; i <= d.numPages; i++) { const g = await d.getPage(i), V = g.getViewport({ scale: 1 }), t = await g.getTextContent(); const c = document.createElement('canvas'), v = g.getViewport({ scale: 1.2 }); c.width = v.width; c.height = v.height; await g.render({ canvas: c, viewport: v }).promise; out.P.push({ w: V.width, h: V.height, t: t.items.map((x) => x.str).join(' ').replace(/\s+/g, ' '), pic: c.toDataURL('image/png') }); } return out; });
  if (process.env.SHOTS) { fs.writeFileSync(`${process.env.SHOTS}/set.pdf`, Buffer.from(R.b, 'base64')); R.P.forEach((q, i) => fs.writeFileSync(`${process.env.SHOTS}/out-${i + 1}.png`, Buffer.from(q.pic.split(',')[1], 'base64'))); }
  ok(R.n === 5 && R.side.length === 5 && /Site plan/.test(R.side[1]), 'five pages, listed at the side', [R.side, R.labels]); ok(R.labels[1] === 'C-101', 'each with its number', R.labels); ok(R.note.length === 0, 'nothing to say', R.note);
  ok(/Boldwords,25m²—Đường/.test(R.P[0].t.replace(/ /g, '')), 'our words are words', R.P[0].t.slice(0, 300)); ok(/SITE PLAN/.test(R.P[1].t) && /ROOF DRAIN/.test(R.P[3].t), 'theirs too', R.P.slice(1).map((q) => q.t)); ok(/BOUNDARY/.test(R.P[4].t), 'and what was read from a scan', R.P[4].t);
  const px = await p.evaluate(async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let r = 0; for (let k = 0; k < d.length; k += 4) if (d[k] > 180 && d[k + 1] < 80) r++; return r; }, R.P[1].pic); ok(px > 200, 'the comment that was on their page is there', px);
  ok(Math.abs(R.P[1].w - 1296) < 3 && R.P[3].w > R.P[3].h, 'as large as they were', R.P.map((q) => [q.w, q.h])); const dl = p.waitForEvent('download', { timeout: 30000 }); await p.locator('.a3d-prp .a3d-ptmore').click(); await p.locator('#a3d-ltmenu [data-ltm="pdf"]').click(); ok(/\.pdf$/.test((await dl).suggestedFilename()), 'Export PDF gives the file'); await shot('panel');
});
part('phone', async (p, ok, shot) => {
  await start(p); await give(p, await plans(p, 1), '1'); await p.setViewportSize({ width: 390, height: 844 }); await w(900); await p.locator('[data-ldr="fit"]').click(); await w(400); await shot('phone'); const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(o <= 0, 'nothing runs off the side', o); ok(await p.locator('.a3d-clb-dimg.pdf').count() > 0, 'the page is there');
});
runParts(PARTS);
