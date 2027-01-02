/* bim_phase425_markup_across_check.mjs -- V425 (docs/work-orders/v425/SPEC.md): work done in the real Markup tab, kept with the project, asked about when the project opens, and on the sheets as
   markups to change; a PDF marked up in another program; a page's scale.
     node tests/e2e/bim_phase425_markup_across_check.mjs [part ...]      SHOTS=dir keeps the pictures. It makes its own PDFs. */
import { w } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { go } from './helpers/places.mjs';
import { town, runParts } from './helpers/masses.mjs';
const L = await import(new URL('../../runtime/takeoffcraft-app/0.16.0/assets/vendor/pdf-lib/1.17.1/pdf-lib.esm.min.js', import.meta.url));
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; }, K = 25.4 / 72;
const ldr = (p) => p.evaluate(() => window.__a3dLdr()), rec = (p, i) => p.evaluate((i) => window.__a3dBrdRecord(i || window.__a3dLdr().id), i), undo = (p) => p.evaluate(() => window.__a3dUndoDepth());
const at = (p, x, y) => p.evaluate(([x, y]) => { const s = window.__a3dLdr(), r = document.querySelector('.a3d-ldr-stage').getBoundingClientRect(), k = s.z * 96 / 25.4; return [r.left + s.x + x * k, r.top + s.y + y * k]; }, [x, y]);
const until = async (p, f, a, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { const v = await p.evaluate(f, a); if (v) return v; await w(150); } return null; };
const drawn = (p) => until(p, () => [...document.querySelectorAll('.a3d-ldr-stage .a3d-clb-dimg.pdf')].every((e) => /url\(/.test(e.style.backgroundImage)));
const list = (p) => p.evaluate(() => [...document.querySelectorAll('.a3d-prp [data-prpitem]')].map((e) => e.getAttribute('data-prpitem')));
const dlg = (p) => p.locator('#a3d-filedlg'), said = async (p, re) => { const d = dlg(p); await d.waitFor({ timeout: 20000 }); const t = await d.innerText(); return re.test(t) ? t : null; };
async function plan(marks) {
  const d = await L.PDFDocument.create(), f = await d.embedFont(L.StandardFonts.Helvetica), k = L.rgb(0, 0, 0);
  for (let i = 0; i < 2; i++) { const g = d.addPage(i ? [864, 1296] : [1296, 864]); if (i) g.setRotation(L.degrees(90)); g.drawRectangle({ x: 60, y: 60, width: g.getWidth() - 120, height: g.getHeight() - 120, borderColor: k, borderWidth: 3 }); if (!i) { g.drawText('SITE PLAN', { x: 90, y: 90, size: 30, font: f }); g.drawRectangle({ x: 200, y: 300, width: 400, height: 300, borderColor: k, borderWidth: 4 }); } }
  if (marks) {
    const N = L.PDFName.of, T = (s) => L.PDFHexString.fromText(s), ap = (q, b) => ({ N: d.context.register(d.context.flateStream(q, { Type: 'XObject', Subtype: 'Form', BBox: b })) });
    const box = d.context.register(d.context.obj({ Type: 'Annot', Subtype: 'Square', Rect: [900, 650, 1100, 750], C: [0, 0, 1], BE: { S: 'C', I: 1 }, F: 4, T: T('Dee'), Contents: T('Wider here'), M: T('D:20261202093000Z'), AP: ap('0 0 1 RG 4 w 2 2 196 96 re S', [0, 0, 200, 100]) }));
    const ans = d.context.register(d.context.obj({ Type: 'Annot', Subtype: 'Text', Rect: [900, 734, 916, 750], F: 4, IRT: box, T: T('Eli'), Contents: T('Agreed') }));
    const line = d.context.register(d.context.obj({ Type: 'Annot', Subtype: 'Line', Rect: [700, 200, 900, 220], L: [700, 210, 900, 210], C: [1, 0, 0], F: 4, T: T('Dee'), Contents: T('Cut this'), AP: ap('1 0 0 RG 4 w 0 10 m 200 10 l S', [0, 0, 200, 20]) }));
    d.getPage(0).node.set(N('Annots'), d.context.obj([box, ans, line]));
  }
  return { name: marks ? 'from the engineer.pdf' : 'plans.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await d.save()) };
}
const MARKS = [
  ['cloudrect', { rect: [200, 300, 600, 600], comment: 'Check the corner', status: 'Accepted', replies: [{ id: 'r1', author: 'Bo', date: '2026-12-02T10:00:00Z', text: 'It is right' }] }], ['callout', { rect: [700, 500, 900, 540], pts: [[600, 450], [680, 520]], text: 'Move this wall' }],
  ['pen', { pts: [[700, 700], [750, 740], [800, 700], [850, 740]] }], ['note', { pts: [[1000, 700]], comment: 'Ask the client' }], ['stamp', { rect: [950, 80, 1200, 160], label: 'Approved' }], ['highlight', { pts: [[90, 100], [260, 100]] }],
  ['measure', { pts: [[200, 280], [600, 280]] }], ['area', { pts: [[200, 300], [600, 300], [600, 600], [200, 600]] }], ['count', { pts: [[300, 650]], label: 'Trees' }], ['count', { pts: [[400, 650]], label: 'Trees' }], ['rect', { rect: [650, 200, 760, 260], comment: 'New shed' }], ['arrow', { pts: [[900, 300], [800, 250]] }], ['angle', { pts: [[1000, 300], [1000, 200], [1100, 200]], comment: 'Square?' }],
];

part('tab', async (p, ok, shot) => {
  await town(p, [[0, 0, 24, 16, 12]]); await p.evaluate(() => window.__a3dCommandRun('act:markupcraft')); await p.evaluate(() => { const b = document.querySelector('[data-tab="markupcraft"]'); if (b && !window.__a3dMarkupCraft.state().open) b.click(); }); await p.waitForFunction(() => window.__a3dMarkupCraft.state().ready, null, { timeout: 25000 });
  await p.waitForFunction(() => { const m = document.querySelector('.a3d-mca iframe').contentWindow.markupcraft; return m && m.files; }, null, { timeout: 30000 }); await w(1500);
  const fr = p.frames().find((x) => /markupcraft-app\/[0-9.]+\//.test(x.url())), f = await plan(false);
  const n = await fr.evaluate(async ({ b64, M }) => {
    const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    const core = new URL('assets/apps/markupcraft/0.16/', location.href), { getHost } = await import(new URL('host.js', core)), { makeMarkup } = await import(new URL('model.js', core)), H = getHost({ app: 'markupcraft' });
    const file = new File([u], 'plans.pdf', { type: 'application/pdf' }), hf = { id: 't1', name: 'plans.pdf', size: u.length, lastModified: Date.now(), type: '', path: null, handle: null, writable: false, file: async () => file, bytes: async () => u };
    for (const fn of H.openHandlers) await fn([hf]);
    const m = window.markupcraft; for (let i = 0; i < 100 && !m.files.some((x) => x.name === 'plans.pdf'); i++) await new Promise((r) => setTimeout(r, 100));
    const F = m.files.find((x) => x.name === 'plans.pdf'), key = m.sheets.find((x) => x.file === F).page.key;
    m.store.calibrations.set(key, { mmPerPt: 25.4 / 72 * 96, unit: 'ft-in', label: '1/8' });
    m.store.change('test', (t) => { for (const [type, o] of M) { const mk = makeMarkup({ type, sheet: key, author: 'Ann', ...o }); (t.add || t.put || t.set).call(t, mk); } });
    return m.store.onSheet(key).length;
  }, { b64: f.buffer.toString('base64'), M: MARKS });
  ok(n === MARKS.length, 'marked up in the Markup tab itself', n);
  await go(p, 'tab:presentation'); const kept = await until(p, () => { const r = window.__a3dCraftDocs.record(); return r && r.apps.markup && r.apps.markup.files.map((x) => x.name); }); ok(kept && kept.some((x) => /plans/.test(x)), 'kept with the project', kept);
  ok(!await dlg(p).count(), 'nothing is asked while it is being worked on'); await w(3000); await p.reload(); await p.waitForFunction(() => window.__a3dBrdRecord && window.__a3dEnter, null, { timeout: 30000 }); await p.evaluate(() => window.__a3dEnter());
  const t = await said(p, /marked-up PDF/); ok(t, 'asked when the project opens', t); await shot('ask'); const u0 = await undo(p);
  await dlg(p).locator('button', { hasText: 'Bring it' }).click(); const a = await said(p, /What came across/); ok(a && /1 mark keeps its look/.test(a), 'it says what stayed in the page', a); await shot('account'); await dlg(p).locator('button').click(); await w(500); await drawn(p); await w(600);
  const B = (await Promise.all((await list(p)).map((i) => rec(p, i)))).filter((b) => b && (b.objs || []).some((o) => /plans/.test(o.fn || ''))), b = B[0], O = b.objs, k = (x) => O.filter((o) => o.k === x);
  ok(B.length === 2 && await undo(p) === u0 + 1, 'each page a sheet, one undo step', [B.length, u0, await undo(p)]); ok(!/marked up/.test(b.name), 'the sheet\'s name', b.name);
  ok(['cloud', 'call', 'pen', 'stamp', 'hi', 'len', 'area', 'cnt'].every((x) => k(x).length === 1) && k('note').length === 3 && O.some((o) => o.t === 'rect') && O.some((o) => o.t === 'line' && o.a1), 'every mark is there', O.map((o) => o.k || o.t));
  const c = k('cloud')[0]; ok(Math.abs(c.x - 200 * K) < 0.1 && Math.abs(c.y - 264 * K) < 0.1 && Math.abs(c.w - 400 * K) < 0.1, 'in its place', [c.x, c.y, c.w]); ok(c.by === 'Ann' && c.st === 'acc' && c.s === 'Check the corner' && c.rp.some((r) => r.by === 'Bo' && r.s === 'It is right'), 'who, what, status and answer', c);
  ok(k('cnt')[0].pts.length === 2 && k('cnt')[0].s === 'Trees', 'two trees are one count', k('cnt')); ok(Math.abs(O[0].rw - 1296 * K * 96 / 1000) < 0.01 && Math.abs(k('len')[0].den - 96) < 0.01, 'the page\'s scale came too', [O[0].rw, k('len')[0].den]);
  await p.evaluate((i) => window.__a3dBrdOpen(i), b.id); await w(900); await drawn(p); await w(500); await shot('sheet');
  const over = await p.evaluate((L) => { const q = (i) => document.querySelector('.a3d-ldr-stage [data-bobj="' + i + '"]') || [...document.querySelectorAll('.a3d-ldr-stage *')].find((e) => [...e.attributes].some((a) => a.value === i)), g = q('e1'); return L.map((i) => { const e = q(i); return !!(e && g && g.compareDocumentPosition(e) & 4); }); }, O.slice(1).map((o) => o.id)); ok(over.length === O.length - 1 && over.every(Boolean), 'all of it is drawn over the page, none under', over);
  const left = await p.evaluate(async (src) => { const d = await window.__a3dPdf.read(window.__a3dPdf.store().rec[src].u), q = await (await d.getPage(1)).getAnnotations(); return q.map((a) => a.subtype); }, O[0].src); ok(left.length === 1 && left[0] === 'PolyLine', 'only the angle is still drawn in the page: nothing is there twice', left);
  ok((await p.evaluate(() => window.__a3dCraftDocs.record().apps.markup.files.length)) >= 1, 'the PDF is still in the project');
  await p.evaluate((i) => window.__a3dBdeSelect([i]), c.id); await w(400); ok(/Ann/.test(await p.locator('#a3d-propsbody').innerText()), 'a mark is one of ours: Properties has its comment');
  await p.locator('.a3d-prp [data-prpact="layout"]').click(); await w(300); ok(!await p.locator('#a3d-ltmenu button', { hasText: 'Markup tab' }).count(), 'nothing left to bring'); await p.keyboard.press('Escape');
  await p.evaluate(() => window.__a3dBdeSelect([])); await p.keyboard.press('Control+z'); await w(600); const S = await list(p); ok(!S.includes(b.id), 'undo takes the sheets away', S); await p.locator('.a3d-prp [data-prpact="layout"]').click(); await w(300); ok(await p.locator('#a3d-ltmenu button', { hasText: 'Work from the Markup tab' }).count() === 1, 'and it can be brought again');
}, { deviceScaleFactor: 1 });
part('other', async (p, ok, shot) => {
  await town(p, [[0, 0, 24, 16, 12]]); await go(p, 'tab:presentation'); await w(600); await p.locator('.a3d-prp [data-prpact="layout"]').click(); await w(200); await p.locator('#a3d-ltmenu button', { hasText: 'Pages of a PDF' }).click(); await p.locator('[data-pdffile]').setInputFiles(await plan(true));
  const q = p.locator('#a3d-filedlg input'); await q.waitFor({ timeout: 20000 }); await q.fill('1'); await q.press('Enter'); await until(p, () => /yours to change/.test((document.getElementById('a3d-filedlg') || {}).innerText || '')); const t = await said(p, /marks on these pages/); ok(t, 'its marks can be made ours', t); await dlg(p).locator('.a3d-btn-pri').click(); await until(p, () => window.__a3dLdr().id); await w(600); await drawn(p);
  let O = (await rec(p)).objs; const c = O.find((o) => o.k === 'cloud'), n = O.find((o) => o.k === 'note'); ok(c && c.by === 'Dee' && c.s === 'Wider here' && c.rp[0].s === 'Agreed' && c.col === '#0000ff', 'the cloud, with its answer', c); ok(n && n.s === 'Cut this', 'the line stays, its words are on a note', n); await shot('other');
  /* ---- the scale ---- */
  await p.evaluate(() => window.__a3dBdeSelect(['e1'])); await w(400); const s = p.locator('#a3d-propsbody [data-pdff="den"]'); ok(await s.inputValue() === '', 'no scale yet'); await s.selectOption('100'); await w(400); O = (await rec(p)).objs; ok(Math.abs(O[0].rw - 1296 * K / 10) < 0.001, 'a scale chosen', O[0].rw);
  const X = (x, y) => at(p, x * K, (864 - y) * K); await p.locator('#a3d-propsbody [data-pdfa="cal"]').click(); await w(300); await p.mouse.click(...await X(200, 300)); await w(300); await p.mouse.click(...await X(600, 300)); await dlg(p).waitFor({ timeout: 5000 }); await shot('scale');
  await dlg(p).locator('input').fill('20 m'); await dlg(p).locator('input').press('Enter'); await w(500); O = (await rec(p)).objs; const den = 20000 / (400 * K); ok(Math.abs(O[0].rw * 1000 / O[0].w / den - 1) < 0.02, 'from two points', [O[0].rw * 1000 / O[0].w, den]); ok(O.length === 3, 'and nothing is drawn for it', O.length);
  await p.locator('.a3d-ldr-stage').click({ position: { x: 5, y: 5 } }).catch(() => {}); await p.evaluate(() => window.__a3dBdeSelect([])); await p.keyboard.type('DIST'); await p.keyboard.press('Enter'); await w(200); await p.mouse.click(...await X(200, 600)); await w(200); await p.mouse.click(...await X(600, 600)); await w(200); await p.keyboard.press('Enter'); await w(500);
  O = (await rec(p)).objs; const l = O[O.length - 1]; ok(l.k === 'len' && l.pp === 'e1' && Math.abs(l.pts.length - 2) === 0 && Math.abs(l.w * l.den / 1000 - 20) < 0.5, 'a length on the page reads life', l); await shot('length');
  await p.evaluate(() => window.__a3dBdeSelect(['e1'])); await w(300); await p.locator('#a3d-propsbody [data-pdff="den"]').selectOption('50'); await w(400); O = (await rec(p)).objs; ok(O[O.length - 1].den === 50, 'a new scale, and the length follows', O[O.length - 1].den);
});
part('phone', async (p, ok, shot) => {
  await p.evaluate(() => { void 0; }); await go(p, 'tab:presentation').catch(() => {}); await w(800); const a = await p.evaluate(async () => { const b = document.querySelector('.a3d-prp [data-prpact="layout"]'); return !!b; }); ok(a, 'Present is open');
  const f = await plan(true); await p.evaluate(async (b) => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); window.__a3dPdf.open(new File([u], 'site.pdf'), 'sheets'); }, f.buffer.toString('base64'));
  const q = p.locator('#a3d-filedlg input'); await q.waitFor({ timeout: 20000 }); await q.fill('1'); await dlg(p).locator('.a3d-btn-pri').click(); await until(p, () => /yours to change/.test((document.getElementById('a3d-filedlg') || {}).innerText || '')); const R = await p.evaluate(() => [...document.querySelectorAll('#a3d-filedlg button,#a3d-filedlg .a3d-filedlg-box')].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.right, r.bottom]; }));
  ok(R.every((r) => r[0] >= 0 && r[1] <= 390 && r[2] <= 844), 'the question fits a phone', R); await shot('phone');
}, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await runParts(PARTS);
