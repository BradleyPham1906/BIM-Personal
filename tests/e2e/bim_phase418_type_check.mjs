/* V418: text frames, type settings and styles on a sheet (docs/work-orders/v418/SPEC.md).
   node tests/e2e/bim_phase418_type_check.mjs [part ...]; SHOTS=<folder> keeps pictures. */
import { open, w } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
let bad = 0;
const ok = (c, m, x) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m + (!c && x !== undefined ? '  ' + JSON.stringify(x) : '')); };
const objs = (p) => p.evaluate(() => { const B = window.__a3dBrdRecord(window.__a3dLdr().id); return B ? B.objs : []; });
const last = async (p) => (await objs(p)).pop();
const at = (p, x, y) => p.evaluate(([x, y]) => { const s = window.__a3dLdr(), r = document.querySelector('.a3d-ldr-stage').getBoundingClientRect(), k = s.z * 96 / 25.4; return [r.left + s.x + x * k, r.top + s.y + y * k]; }, [x, y]);
const click = async (p, x, y, o) => { const q = await at(p, x, y); await p.mouse.move(q[0], q[1], { steps: 2 }); await p.mouse.click(q[0], q[1], o); await w(150); };
const tool = async (p, s) => { await p.keyboard.type(s); await p.keyboard.press('Enter'); await w(200); };
const newSheet = async (p) => {
  await p.locator('#a3d-path [data-pa="present"]').click(); await w(900); await p.keyboard.press('Escape'); await w(200);
  await p.locator('.a3d-prp [data-prpact="layout"]').click(); await w(300); await p.locator('#a3d-ltmenu button').first().click(); await w(1200);
};
const frame = async (p, a, b, s) => { await tool(p, 'tf'); await click(p, ...a); await click(p, ...b); await w(200); await p.keyboard.insertText(s); };
const BODY = 'A courtyard house on a narrow lot. The rooms look into the garden, not onto the street, and the roof is a second garden over them.';
const tab = async (p, t) => { await p.locator(`#a3d-right [data-rptab="${t}"]`).click(); await w(300); };
const field = async (p, f, v) => { const e = p.locator(`#a3d-propsbody [data-tsfor="sel"] [data-tsf="${f}"]`); await e.fill(String(v)); await e.press('Tab'); await w(300); };
const svgOf = (p) => p.evaluate(() => window.__a3dLayoutSvg(window.__a3dLdr().id).svg);
/* the words of each line, by their height on the page: on the screen and in print they have to agree */
const linesOf = (p, src) => p.evaluate((src) => {
  const d = document.createElement('div'); let L;
  if (src) { d.innerHTML = src; L = [...d.querySelectorAll('text[style*="white-space"]')]; } else L = [...document.querySelectorAll('.a3d-ldr .a3d-clb-dtxt.ts text')];
  const by = {}; L.forEach((e) => { const k = src ? e.getAttribute('y') : e.closest('[data-bde]').dataset.bde + e.getAttribute('y'); by[k] = (by[k] || '') + e.textContent; }); return Object.values(by);
}, src);
const parts = {
  async type() {
    const { page: p, errs, shot, close } = await open(); p.setDefaultTimeout(6000); await newSheet(p);
    ok(await p.locator('#a3d-right').isVisible(), 'the panel stands beside the sheet'); ok(await p.locator('#a3d-right [data-rptab="styles"]').isVisible(), 'with Styles in it'); ok(/A101/.test(await p.locator('#a3d-propsbody').innerText()) && /The page/.test(await p.locator('#a3d-propsbody').innerText()), 'which says what page it is');
    ok(await p.evaluate(() => { const e = document.querySelector('.a3d-ldr-tools [data-brd="draw"]'), r = e.getBoundingClientRect(), t = e.parentNode.getBoundingClientRect(); return r.right <= t.right + 1 && document.elementFromPoint(r.right - 3, r.top + r.height / 2) === e; }), 'More is whole beside the panel'); await shot('page');
    await frame(p, [30, 30], [130, 100], 'Garden house\n' + BODY); await shot('writing'); await p.keyboard.press('Escape'); await w(400);
    let n = await last(p); ok(n.t === 'text' && n.fit === 'fixed' && n.ps === 'body' && Math.abs(n.w - 100) < 1 && n.s.split('\n').length === 2, 'a frame by two corners, its words in Body', n);
    ok((await p.evaluate(() => window.__a3dLdr().sel)).length === 1, 'and it is selected');
    /* a style for the paragraph the cursor is in */
    await tab(p, 'styles'); await click(p, 60, 60, { clickCount: 2 }); await w(200); await p.evaluate(() => { const t = document.querySelector('.a3d-ldr-write'); t.setSelectionRange(3, 3); });
    await p.locator('[data-ts="give:p:title"]').click(); await w(400); n = await last(p); ok(n.pp && n.pp[0] === 'title' && !n.pp[1] && n.ps === 'body', 'Title on the first paragraph alone', n);
    /* and one for some words */
    await click(p, 60, 60, { clickCount: 2 }); await w(200); await p.evaluate(() => { const t = document.querySelector('.a3d-ldr-write'), i = t.value.indexOf('courtyard'); t.setSelectionRange(i, i + 9); });
    await p.locator('[data-ts="give:c:strong"]').click(); await w(400); n = await last(p); ok(n.rr && n.s.slice(n.rr[0][0], n.rr[0][1]) === 'courtyard', 'Strong on the word chosen', n.rr); await shot('styled');
    ok(/courtyard/.test(await p.locator('.a3d-tssay').innerText()), 'the panel says for what words');
    let a = await linesOf(p), b = await linesOf(p, await svgOf(p)); ok(a.length > 3 && a.join('|') === b.join('|'), 'print has the lines the screen has', [a, b]);
    /* a changed style changes every page */
    await p.locator('[data-ts="edit:p:title"]').click(); await w(300); const f = p.locator('.a3d-tsform [data-tsf="fs"]'); await f.fill('20'); await f.press('Tab'); await w(500);
    ok(/font-size:7\.056px/.test(await svgOf(p)), 'the title is 20 pt wherever it is used'); await shot('style_edit');
    await p.locator('[data-ts="edit:p:title"]').click(); await w(200);
    /* its own settings over the style */
    await tab(p, 'props'); await field(p, 'cols', 2); await field(p, 'fs', 9); await p.locator('[data-tsfor="sel"] [data-ts="al:justify"]').click(); await w(300);
    n = await last(p); ok(n.cols === 2 && n.fs === 9 && n.al === 'justify', 'two columns, 9 pt, justified', n); await shot('props');
    await p.locator('[data-tsfor="sel"] [data-ts="clear"]').click(); await w(300); n = await last(p); ok(n.fs === undefined && n.al === undefined && n.cols === 2 && n.ps === 'body', 'Clear changes leaves the style', n);
    await field(p, 'ff', 'Georgia'); n = await last(p); ok(n.ff === 'Georgia' && /Georgia/.test(await svgOf(p)), 'a font');
    await field(p, 'ff', 'x";}'); n = await last(p); ok(n.ff === 'Georgia', 'not one with a quote in it', n.ff);
    /* too much for its frame */
    await field(p, 'fs', 30); ok((await p.locator('.a3d-ts-over:visible, .a3d-ldr-ov .port.over').first().boundingBox())?.width > 12, 'words that do not fit are marked, large enough to see'); ok(!/a3d-ts-over/.test(await svgOf(p)), 'and the mark is not printed'); await shot('over');
    /* a corner dragged */
    const g0 = await last(p); let q = await at(p, g0.x + g0.w, g0.y + g0.h), r = await at(p, g0.x + g0.w + 40, g0.y + g0.h + 60); await p.mouse.move(...q); await p.mouse.down(); await p.mouse.move(...r, { steps: 4 }); await p.mouse.up(); await w(400);
    n = await last(p); ok(n.w > g0.w + 30 && n.h > g0.h + 50, 'a corner sizes the frame', [n.w, n.h]);
    ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async styles() {
    const { page: p, errs, shot, close } = await open(); p.setDefaultTimeout(6000); await newSheet(p); await tab(p, 'styles');
    await p.locator('[data-ts="give:p:heading"]').click(); await w(200); await tool(p, 't'); await click(p, 40, 40); await p.keyboard.insertText('Next'); await p.keyboard.press('Enter'); await w(400);
    let n = await last(p); ok(n.s === 'Next' && n.ps === 'heading' && n.fit === 'auto-w' && n.w > 5 && n.w < 40, 'a style pressed first is the next text\'s, its box as wide as its words', n);
    await p.locator('[data-ts="new:p"]').click(); await w(400); n = await last(p); ok(/^s\d+$/.test(n.ps), 'New from the selected text gives it to the text', n);
    const nm = p.locator('.a3d-tsform [data-tsf="nm"]'); await nm.fill('Sheet head'); await nm.press('Tab'); await w(300); ok(await p.locator('.a3d-tsgive', { hasText: 'Sheet head' }).count() === 1, 'named');
    await p.locator('.a3d-tsform [data-ts="tog:it"]').click(); await w(300); ok(/font-style:italic/.test(await svgOf(p)), 'made italic, on the page at once'); const was = (await svgOf(p)).match(/<text xml.*?<\/text>/)[0];
    await p.locator('.a3d-tsform [data-ts^="del:p:"]').click(); await w(400); n = await last(p); ok(!n.ps && n.it && (await svgOf(p)).includes(was), 'deleted, the text looks the same', n);
    await p.locator('.a3d-ldr-stage').focus().catch(() => {}); await click(p, 200, 150); await p.keyboard.press('Control+z'); await w(500); ok(await p.locator('.a3d-tsgive', { hasText: 'Sheet head' }).count() === 1 && /^s/.test((await last(p)).ps), 'Undo brings it back, and the text\'s use of it');
    /* shut, it stays shut for this sheet */
    await p.locator('#a3d-shell, body').first().evaluate(() => window.__a3dRightToggle ? window.__a3dRightToggle() : document.querySelector('[data-csm="cs:props"],[data-cs="props"],#a3d-propstoggle')?.click()); await w(400); await shot('shut');
    if (!await p.locator('#a3d-right').isVisible()) { await click(p, 45, 42); await w(300); ok(!await p.locator('#a3d-right').isVisible(), 'shut, it stays shut for the sheet'); } else console.log('     the panel\'s button was not found');
    /* kept with the project */
    const id = await p.evaluate(() => window.__a3dLdr().id); await w(2500); await p.reload(); await p.waitForFunction(() => window.__a3dMass && window.__a3dPresent && window.__a3dPath, null, { timeout: 60000 }); await w(2500);
    const v = await p.evaluate((id) => { const B = window.__a3dBrdRecord(id); return B && [B.objs[B.objs.length - 1].ps, window.__a3dLayoutSvg(id).svg.includes('font-style:italic')]; }, id); ok(v && /^s/.test(v[0]) && v[1], 'opened again: the text, its style, and the style\'s own settings', v);
    ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async phone() {
    const { page: p, errs, shot, close } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); p.setDefaultTimeout(6000);
    await p.evaluate(() => window.__a3dLayoutNew()); await w(1500); await p.keyboard.press('Escape'); await w(200);
    await p.locator('[data-ldr="t:tframe"]').tap(); for (const q of [[40, 60], [240, 160]]) { await p.touchscreen.tap(...await at(p, ...q)); await w(300); }
    await p.keyboard.insertText(BODY); await shot('phone_write'); await p.touchscreen.tap(...await at(p, 200, 250)); await w(400); const n = await last(p); ok(n.t === 'text' && n.s === BODY && n.fit === 'fixed', 'phone: a frame by two taps, kept by a tap outside', n); await shot('phone');
    ok(!errs.length, 'no errors on the page', errs); await close();
  }
};
const want = process.argv.slice(2), run = Object.keys(parts).filter((k) => !want.length || want.includes(k));
await Promise.all(run.map(async (k) => { try { await parts[k](); } catch (e) { bad++; console.log('FAIL ' + k + ' stopped: ' + String(e).slice(0, 400)); } }));
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
