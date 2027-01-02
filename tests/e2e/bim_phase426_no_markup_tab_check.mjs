/* bim_phase426_no_markup_tab_check.mjs -- V426 (docs/work-orders/v426/SPEC.md): one place to mark up, the sheets in Present. The Markup tab is nowhere, every old way to it ends at a
   sheet's own tools, an old project keeps its PDFs, work that was never saved is found, and a scan is still read.
     node tests/e2e/bim_phase426_no_markup_tab_check.mjs [part ...]      SHOTS=dir keeps the pictures */
import { w } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { go } from './helpers/places.mjs';
import { town, runParts } from './helpers/masses.mjs';
import { MARKED, neverSaved, oldProject } from './helpers/old-markup.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; };
const until = async (p, f, a, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { const v = await p.evaluate(f, a); if (v) return v; await w(150); } return null; };
const dlg = (p) => p.locator('#a3d-filedlg'), said = async (p, re) => { const d = dlg(p); await d.waitFor({ timeout: 20000 }); const t = await d.innerText(); return re.test(t) ? t : null; };
const row = (p) => p.evaluate(() => { const e = document.querySelector('.a3d-mk-row'); return !!(e && e.getClientRects().length && e.querySelectorAll('button').length > 8); });
const list = (p) => p.evaluate(() => [...document.querySelectorAll('.a3d-prp [data-prpitem]')].map((e) => e.getAttribute('data-prpitem')));
const rec = (p, i) => p.evaluate((i) => window.__a3dBrdRecord(i), i), sheets = async (p) => (await Promise.all((await list(p)).map((i) => rec(p, i)))).filter((b) => b && (b.objs || []).some((o) => /plans/.test(o.fn || '')));
const boot = async (p) => { await p.reload(); await p.waitForFunction(() => window.__a3dBrdRecord && window.__a3dEnter, null, { timeout: 30000 }); await p.evaluate(() => window.__a3dEnter()); };
part('doors', async (p, ok, shot) => {
  await town(p, [[0, 0, 24, 16, 12]]);
  const left = await p.evaluate(() => ({ tab: !!document.querySelector('[data-tab="markupcraft"],[data-ribtab="markup"],[data-pt="markup"],[data-ribview="sheets"]'), hook: !!window.__a3dMarkupCraft }));
  ok(!left.tab && !left.hook, 'no Markup tab, view or page tab', left);
  for (const [say, f] of [['MARKUP', () => window.__a3dCommandRun('cmd:MARKUP')], ['its old rail button', () => window.__a3dOldMarkup('rail')], ['its old ribbon tab', () => window.__a3dOldMarkup('ribbon')], ['its old view', () => window.__a3dOldMarkup('view')]]) {
    await p.evaluate(f); ok(await until(p, () => { const e = document.querySelector('.a3d-mk-row'); return !!(e && e.getClientRects().length); }), say + ' opens a sheet and its markup tools', await row(p)); await shot('tools-' + say.slice(0, 2));
    await p.evaluate(() => { const e = document.querySelector('[data-ldr="mkrow"]'); if (e && e.getAttribute('aria-expanded') === 'true') e.click(); }); await w(300);
  }
  ok((await list(p)).length === 1, 'one sheet was made, and then used again', await list(p)); ok(!await p.evaluate(() => [...document.querySelectorAll('iframe')].some((f) => /markup/.test(f.src))), 'no other app was opened');
  await p.evaluate(() => window.__a3dCommandRun('cmd:MARKUP')); await until(p, () => document.querySelector('.a3d-mk-row')); await p.locator('[data-ldr="t:mknote"]').click(); const r = await p.locator('.a3d-ldr-stage').boundingBox(); await p.mouse.click(r.x + r.width * 0.5, r.y + r.height * 0.5); await w(500); await p.keyboard.type('Look here'); await p.keyboard.press('Control+Enter').catch(() => {}); await w(500);
  const id = (await list(p))[0]; ok((await rec(p, id)).objs.some((o) => o.t === 'mk' && o.k === 'note'), 'and a note goes on it', (await rec(p, id)).objs.map((o) => o.k || o.t));
  const X = await p.evaluate(() => window.__a3dExportSet.make(['pdf-sheets', 'bcf-markup']).then((x) => ({ done: x.done, left: x.left.filter((l) => l.why !== 'not chosen') }))); ok(X.done.length === 2 && X.done.every((d) => d.by === 'app'), 'the export set writes the sheets as PDF and the markups as BCF', X);
  const t = await p.evaluate(() => [window.__a3dRoute.targets('pdf'), window.__a3dRoute.targets('bcf')]); ok(t[0][0] === 'sheets' && !t[0].includes('markup') && t[1].join() === 'field', 'a PDF goes to Present, a BCF to the Field report', t);
});
part('old', async (p, ok, shot) => {
  await town(p, [[0, 0, 24, 16, 12]]); await oldProject(p); const t = await said(p, /1 marked-up PDF from the Markup tab/); ok(t, 'an old project opens, and asks', t); await shot('old');
  const d = p.waitForEvent('download', { timeout: 15000 }); await dlg(p).locator('button', { hasText: 'Save the PDF' }).click(); const f = await d, c = []; for await (const q of await f.createReadStream()) c.push(q);
  ok(f.suggestedFilename() === 'plans (marked up).pdf' && Buffer.concat(c).equals(MARKED), 'its PDF is saved as it was', f.suggestedFilename());
  const e = await p.evaluate(() => { const e = JSON.parse(window.__a3dProjectEnvelope()); return [e.data.crafts.apps.markup.files.length, Object.keys(e.crafts).length]; }); ok(e[0] === 1 && e[1] === 1, 'the project, saved again, still has it', e);
  await boot(p); await w(3500); ok(!await dlg(p).count(), 'it does not ask twice'); await go(p, 'tab:presentation'); await p.locator('.a3d-prp [data-prpact="layout"]').click(); await w(300); await p.locator('#a3d-ltmenu button', { hasText: 'Work from the Markup tab' }).click(); await said(p, /What came across/); await dlg(p).locator('button').click(); ok((await sheets(p)).length === 2, 'and it is brought later, two pages, two sheets', await list(p));
});
part('lost', async (p, ok, shot) => {
  await town(p, [[0, 0, 24, 16, 12]]); await neverSaved(p); await w(800); await boot(p); const t = await said(p, /never saved: plans\.pdf/); ok(t && !/Save the PDF/.test(t), 'work that was never saved is found', t); await shot('lost');
  await dlg(p).locator('button', { hasText: 'Bring it' }).click(); const a = await said(p, /What came across/); ok(a && /1 mark has no like here/.test(a), 'and brought', a); await dlg(p).locator('button').click(); await go(p, 'tab:presentation'); await w(500);
  const B = await sheets(p), O = B[0] && B[0].objs, k = (x) => O.filter((o) => o.k === x).length; ok(B.length === 2 && ['cloud', 'call', 'pen', 'stamp', 'hi', 'len', 'area', 'cnt'].every((x) => k(x) === 1) && k('note') === 3, 'with every mark', O && O.map((o) => o.k || o.t));
  const c = O.find((o) => o.k === 'cloud'); ok(c.by === 'Ann' && c.s === 'Check the corner' && c.rp.some((r) => r.s === 'It is right') && O[0].rw > 1, 'who, what, the answer and the scale', [c, O[0].rw]); await p.evaluate((i) => window.__a3dBrdOpen(i), B[0].id); await w(1500); await shot('lost-sheet');
  await boot(p); await w(3500); ok(!await dlg(p).count(), 'it is not asked about again'); const n = await p.evaluate(() => new Promise((y) => { const q = indexedDB.open('cadcraft-autosave'); q.onsuccess = () => { const r = q.result.transaction('index').objectStore('index').count(); r.onsuccess = () => y(r.result); }; })); ok(n === 1, 'and the browser\'s copy is untouched', n);
});
part('scan', async (p, ok) => {
  const seen = []; p.on('request', (r) => { if (/tess/.test(r.url())) seen.push(new URL(r.url()).pathname); });
  const r = await p.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 900; c.height = 200; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 900, 200); x.fillStyle = '#000'; x.font = '64px sans-serif'; x.fillText('PARKING LEVEL', 60, 120);
    const at = (f) => new URL('runtime/tesseract/' + f, document.baseURI).href, M = (await import(at('7.0.0/tesseract.esm.min.js'))).default, k = await M.createWorker('eng', 1, { workerPath: at('7.0.0/worker.min.js'), corePath: at('7.0.0/core/'), langPath: at('tessdata/4.1.0'), gzip: true, workerBlobURL: false, cacheMethod: 'none' }); const v = (await k.recognize(c)).data.text; await k.terminate(); return v;
  }); ok(/PARKING LEVEL/.test(r), 'the recogniser reads a picture from its own folder', r);
  const none = await p.evaluate(async () => { const a = (await indexedDB.databases()).map((d) => d.name); return a; }); ok(!none.includes('cadcraft-autosave'), 'looking for lost work leaves nothing behind in a browser that had none', none);
});
part('phone', async (p, ok, shot) => {
  await neverSaved(p); await oldProject(p); await boot(p); const t = await said(p, /this browser kept 1 that was never saved/); ok(t, 'both are asked about in one question', t); const R = await p.evaluate(() => [...document.querySelectorAll('#a3d-filedlg button,#a3d-filedlg .a3d-filedlg-box')].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right, r.bottom]; })); ok(R.every((r) => r[0] >= 0 && r[1] <= 390 && r[2] <= 844), 'which fits a phone', R); await shot('phone');
  await dlg(p).locator('button', { hasText: 'Not now' }).tap(); await w(300); await p.evaluate(() => window.__a3dCommandRun('cmd:MARKUP')); ok(await until(p, () => { const e = document.querySelector('.a3d-mk-row'); return !!(e && e.getClientRects().length); }), 'and the markup tools open'); await shot('phone-tools');
}, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await runParts(PARTS);
