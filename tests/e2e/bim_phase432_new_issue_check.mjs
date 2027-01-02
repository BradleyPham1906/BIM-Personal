/* bim_phase432_new_issue_check.mjs -- V432 (docs/work-orders/v432/SPEC.md): the set issued, what changed since and clouds round it; a newer PDF set, by sheet number; detail marks
   and links to sheets, in Present and in the PDF; a phone.   node tests/e2e/bim_phase432_new_issue_check.mjs [part ...]      SHOTS=dir keeps the pictures.
   The marks part needs python3 with pypdf. */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { w } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { go } from './helpers/places.mjs';
import { town, runParts } from './helpers/masses.mjs';
const L = await import(new URL('../../runtime/takeoffcraft-app/0.16.0/assets/vendor/pdf-lib/1.17.1/pdf-lib.esm.min.js', import.meta.url));
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; };
const ldr = (p) => p.evaluate(() => window.__a3dLdr()), rec = (p, i) => p.evaluate((i) => window.__a3dBrdRecord(i || window.__a3dLdr().id), i), svg = (p) => p.evaluate(() => window.__a3dLayoutSvg(window.__a3dLdr().id).svg);
const at = (p, x, y) => p.evaluate(([x, y]) => { const s = window.__a3dLdr(), r = document.querySelector('.a3d-ldr-stage').getBoundingClientRect(), k = s.z * 96 / 25.4; return [r.left + s.x + x * k, r.top + s.y + y * k]; }, [x, y]);
const until = async (p, f, a, ms = 25000) => { const t = Date.now(); while (Date.now() - t < ms) { const v = await p.evaluate(f, a); if (v) return v; await w(150); } return null; };
const sheet = async (p) => { await p.locator('.a3d-prp [data-prpact="layout"]').click(); await w(300); await p.locator('#a3d-ltmenu button').first().click(); await w(900); return (await ldr(p)).id; };
const tool = async (p, k) => { await p.locator(`.a3d-ldr-tools [data-ldr="t:${k}"]`).click(); await w(120); }, click = async (p, x, y) => { await p.mouse.click(...await at(p, x, y)); await w(150); };
const rect = async (p, a, b) => { await tool(p, 'rect'); await click(p, ...a); await click(p, ...b); await w(300); await p.keyboard.press('Escape'); await w(100); };
const words = async (p, x, y, s) => { await tool(p, 'text'); await click(p, x, y); await p.locator('.a3d-ldr-write').fill(s); await p.keyboard.press('Control+Enter'); await w(400); await p.keyboard.press('Escape'); };
const iu = (p, a) => p.locator(`.a3d-iu [data-iu^="${a}"]`).first(), list = (p) => p.evaluate(() => [...document.querySelectorAll('.a3d-iu .a3d-pfgo')].map((e) => e.textContent.trim()));
const ask = async (p, v, b) => { const i = p.locator('#a3d-filedlg input'); if (v !== null) await i.fill(v); await p.locator('#a3d-filedlg button', { hasText: b }).click(); };
const unfold = async (p) => { await p.locator('.a3d-prp [data-pt="setup"]').click(); await w(200); if (!await p.evaluate(() => document.querySelector('.a3d-iu').open)) { await p.locator('.a3d-iu > summary').click(); await w(200); } };
const num = (p, i) => p.evaluate((i) => window.__a3dBrdRecord(i).num, i);
part('issue', async (p, ok, shot) => {
  await town(p, [[0, 0, 24, 16, 12]]); await go(p, 'tab:presentation'); await w(500); const a = await sheet(p); await rect(p, [60, 60], [120, 100]); await words(p, 60, 130, 'First'); const b = await sheet(p); await rect(p, [60, 60], [120, 100]);
  await unfold(p); const dl = p.waitForEvent('download'); await iu(p, 'make').click(); await ask(p, 'Permit', 'Issue the set'); const f = await dl; ok(/Permit\.pdf$/.test(f.suggestedFilename()), 'the set is issued as a PDF', f.suggestedFilename());
  await until(p, () => document.querySelector('.a3d-iu [data-iu^="since"]')); ok(/Permit/.test(await p.locator('.a3d-iurow').innerText()), 'and is kept in the list');
  await iu(p, 'since').click(); await until(p, () => document.querySelector('.a3d-iu .a3d-pfgo')); let R = await list(p); ok(R.length === 2 && R.every((s) => /No change$/.test(s)), 'nothing changed yet', R);
  await p.evaluate((i) => window.__a3dBdeSelect([]), 0); await rect(p, [200, 150], [230, 170]); const c = await sheet(p); await unfold(p); await iu(p, 'since').click(); await until(p, () => document.querySelectorAll('.a3d-iu .a3d-pfgo').length === 3); R = await list(p);
  ok(/No change$/.test(R[0]) && /1 change$/.test(R[1]) && /New$/.test(R[2]), 'one sheet changed, one is new', R); await shot('since');
  await iu(p, 'cloud').click(); await ask(p, 'Bulletin 1', 'Draw the clouds'); await w(700); const M = (await rec(p, b)).objs.filter((n) => n.t === 'mk'); ok(M.length === 1 && M[0].k === 'cloud' && M[0].rv, 'a cloud, with its revision', M);
  const m = M[0]; ok(m.x < 200 && m.y < 150 && m.x + m.w > 230 && m.y + m.h > 170 && m.w < 45 && m.h < 35, 'round what changed, and no more', m); ok((await rec(p, a)).objs.every((n) => n.t !== 'mk') && (await rec(p, c)).objs.every((n) => n.t !== 'mk'), 'and on no other sheet');
  await iu(p, 'go:1').click(); await w(600); ok((await ldr(p)).id === b, 'a sheet of the list opens'); await shot('cloud');
  await p.locator('.a3d-ldr-stage').hover(); await p.keyboard.press('Control+z'); await w(500); ok((await rec(p, b)).objs.every((n) => n.t !== 'mk'), 'one step takes them off');
  const E = await p.evaluate(() => { const d = JSON.parse(window.__a3dProjectEnvelope()); return JSON.stringify(d).match(/"is":\[\{"id":"i1"[^\]]*/) !== null; }); ok(E, 'the issue is in the project');
  await unfold(p); await iu(p, 'forget').click(); await ask(p, null, 'Forget it'); await w(300); ok(await p.locator('.a3d-iurow').count() === 0, 'and can be forgotten');
});
/* a set of drawings with no page labels: only the number in the corner says which is which */
async function set(names, moved) {
  const d = await L.PDFDocument.create(), f = await d.embedFont(L.StandardFonts.Helvetica), k = L.rgb(0, 0, 0);
  for (const n of names) {
    const g = d.addPage([1296, 864]); g.drawRectangle({ x: 40, y: 40, width: 1216, height: 784, borderColor: k, borderWidth: 3 }); g.drawText(n, { x: 1120, y: 60, size: 36, font: f });
    g.drawRectangle({ x: 200, y: 300, width: 400, height: 300, borderColor: k, borderWidth: 4 }); if (n === 'A-102') g.drawRectangle({ x: moved ? 800 : 700, y: 350, width: 60, height: 60, borderColor: k, borderWidth: 4 }); g.drawText('SEE 2/A-103', { x: 240, y: 440, size: 20, font: f });
  }
  return { name: moved ? 'set 2.pdf' : 'set 1.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await d.save()) };
}
const bring = async (p) => {
  await town(p, [[0, 0, 24, 16, 12]]); await go(p, 'tab:presentation'); await w(500); await p.locator('.a3d-prp [data-prpact="layout"]').click(); await w(200); await p.locator('#a3d-ltmenu button', { hasText: 'Pages of a PDF' }).click();
  await p.locator('[data-pdffile]').setInputFiles(await set(['A-101', 'A-102', 'A-103'], false)); const q = p.locator('#a3d-filedlg input'); await q.waitFor({ timeout: 20000 }); await q.press('Enter'); await until(p, () => window.__a3dLdr().id); await w(900);
  return p.evaluate(() => [...document.querySelectorAll('.a3d-prpbrd')].map((e) => e.getAttribute('data-prpitem')));
};
part('newer', async (p, ok, shot) => {
  const I = await bring(p); ok(I.length === 3 && await num(p, I[1]) === 'A-102', 'three sheets from a PDF, numbered as their pages are', await num(p, I[1])); await p.evaluate((i) => window.__a3dLoGo ? window.__a3dLoGo(i) : document.querySelector(`[data-prpitem="${i}"]`).click(), I[1]); await w(900); await rect(p, [30, 30], [50, 40]); const mine = (await rec(p, I[1])).objs.length;
  await unfold(p); await iu(p, 'newer').click(); await p.locator('[data-iufile]').setInputFiles(await set(['A-102', 'A-501', 'A-101'], true)); await p.locator('#a3d-filedlg').waitFor({ timeout: 25000 }); const said = await p.locator('#a3d-filedlg').innerText();
  ok(/2 pages go to their sheets, by number/.test(said) && /1 is a new sheet: A-501/.test(said) && /1 sheet is not in it/.test(said), 'it says what will happen first', said); await ask(p, null, 'Put them in place'); await until(p, () => document.querySelectorAll('.a3d-iu .a3d-pfgo').length === 4, 0, 30000); await w(400);
  const R = await list(p), B = await Promise.all(I.map((i) => rec(p, i))), P = B.map((b) => b.objs.find((n) => n.t === 'pdf')); ok(P[0].p === 3 && P[1].p === 1 && P[2].p === 3 && P[0].src === P[1].src && P[2].src !== P[0].src, 'each page is on the sheet of its number', P);
  ok(B[1].objs.length === mine, 'what was drawn there stays'); ok(R.filter((s) => /No change$/.test(s)).length === 1 && R.filter((s) => /[12] changes?$/.test(s)).length === 1 && R.filter((s) => /New$/.test(s)).length === 1 && R.filter((s) => /Not in the new set$/.test(s)).length === 1, 'and says what changed', R); await shot('newer');
  await iu(p, 'cloud').click(); await ask(p, 'Addendum 2', 'Draw the clouds'); await w(700); const M = (await rec(p, I[1])).objs.filter((n) => n.t === 'mk'), k = 25.4 / 72, in1 = (x, y) => M.some((m) => m.x < x * k && m.x + m.w > x * k && m.y < (864 - y) * k && m.y + m.h > (864 - y) * k);
  ok(in1(730, 380) && in1(830, 380) && !in1(400, 450), 'clouds where it was and where it is', M); await p.locator('.a3d-prp [data-pt="pages"]').click(); await p.locator(`[data-prpitem="${I[1]}"]`).click(); await w(1500); await shot('newer-cloud');
});
part('marks', async (p, ok, shot) => {
  await town(p, [[0, 0, 24, 16, 12]]); await go(p, 'tab:presentation'); await w(500); const a = await sheet(p), b = await sheet(p), nb = await num(p, b); await p.locator(`[data-prpitem="${a}"]`).click(); await w(900); ok((await ldr(p)).id === a, 'the first sheet is open');
  await tool(p, 'smark'); await click(p, 80, 80); await p.locator('.a3d-ltmenu button', { hasText: nb }).first().click(); await w(500); const q = () => rec(p, a).then((r) => r.objs.find((n) => n.t === 'smk')); ok((await q()).to === b, 'a detail mark, to the sheet picked', await q());
  await p.locator('[data-mkf="sm:st"]').selectOption('sec'); await w(300); await p.locator('[data-mkf="sm:dir"]').selectOption('270'); await w(300); await p.locator('[data-mkf="sm:vn"]').fill('4'); await p.locator('[data-mkf="sm:vn"]').blur(); await w(300); const m = await q(); ok(m.st === 'sec' && m.dir === 270 && m.vn === '4', 'its kind, its number and where it looks', m);
  ok((await svg(p)).includes(`>${nb}</text>`), 'it shows its sheet\'s number'); await shot('mark'); await words(p, 60, 140, `SEE 2/${nb} FOR THE STAIR`); const u = await p.evaluate(async () => { const r = await window.__a3dPdf.bytes(); let s = ''; for (let i = 0; i < r.u.length; i += 8192) s += String.fromCharCode(...r.u.subarray(i, i + 8192)); return btoa(s); });
  const f = path.join(process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'v432-')), 'links.pdf'); fs.writeFileSync(f, Buffer.from(u, 'base64'));
  const K = JSON.parse(execFileSync('python3', ['-c', "import sys,json;from pypdf import PdfReader;r=PdfReader(sys.argv[1]);ids=[p.indirect_reference.idnum for p in r.pages];print(json.dumps([[ids.index(a.get_object()['/Dest'].get_object()[0].idnum if hasattr(a.get_object()['/Dest'].get_object()[0],'idnum') else a.get_object()['/Dest'].get_object().__getitem__(0).indirect_reference.idnum),[float(v) for v in a.get_object()['/Rect']]] for a in (r.pages[0].get('/Annots') or []) if a.get_object()['/Subtype']=='/Link']))", f]).toString());
  ok(K.length === 2 && K.every((x) => x[0] === 1), 'in the PDF the mark and the words lead to that sheet', K);
  await p.locator('.a3d-prp [data-prpact="present"]').click(); await until(p, () => document.querySelectorAll('.a3d-ssboard .a3d-sl').length === 2); ok(await p.locator('.a3d-ssboard .a3d-sl').count() === 2, 'in Present too'); await shot('present');
  await p.locator('.a3d-ssboard .a3d-sl').last().click(); await w(700); ok(await p.evaluate(() => document.querySelector('.a3d-ssboard').getAttribute('data-sspage')) === b, 'pressing one turns to it'); await p.keyboard.press('Escape'); await w(400);
  await p.locator(`[data-prpitem="${b}"]`).click({ button: 'right' }); await w(300); await p.locator('#a3d-ltmenu button, .a3d-ltmenu button', { hasText: /number/i }).first().click(); await w(300); const inp = p.locator('[data-prpren], [data-ltrename]').first(); await inp.fill('S-9'); await inp.press('Enter'); await w(500); await p.locator(`[data-prpitem="${a}"]`).click(); await w(900); ok(/>S-9<\/text>/.test(await svg(p)), 'its sheet is given another number, and the mark shows it');
});
part('phone', async (p, ok, shot) => {
  await town(p, [[0, 0, 24, 16, 12]]); await go(p, 'tab:presentation'); await w(500); await p.evaluate(() => window.__a3dCommandRun('cmd:MARKUP')); await w(600);
  const t = await p.evaluate(() => { const e = document.querySelector('.a3d-ldr-tools [data-ldr="t:smark"]'); return e ? [e.getBoundingClientRect().height, document.documentElement.scrollWidth <= window.innerWidth] : null; }); ok(t && t[0] >= 36 && t[1], 'the tool is there, and the page is no wider than the phone', t);
  const s = await p.evaluate(() => { const d = document.querySelector('.a3d-iu'); if (!d) return null; d.open = true; const r = [...d.querySelectorAll('button')].map((b) => b.getBoundingClientRect()); return r.length && r.every((q) => q.right <= window.innerWidth + 1); }); ok(s !== false, 'the issues fit the panel', s); await shot('phone');
}, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await runParts(PARTS);
