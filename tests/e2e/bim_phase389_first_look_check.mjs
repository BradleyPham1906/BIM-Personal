/* V389: the first impression, the panel at the left and the pages (docs/work-orders/v389/SPEC.md). Parts run side by side, two at a time.
   node tests/e2e/bim_phase389_first_look_check.mjs [part ...]; SHOTS=<folder> keeps pictures. */
import { go } from './helpers/places.mjs';
import { open, w } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { town } from './helpers/masses.mjs';
let bad = 0;
const ok = (c, m, x) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m + (!c && x !== undefined ? '  ' + JSON.stringify(x) : '')); };
const S = (p) => p.evaluate(() => { const v = (s) => { const e = document.querySelector(s); const r = e && e.getBoundingClientRect(); return !!e && e.getClientRects().length > 0 && r.width > 1 && r.right > 0 && getComputedStyle(e).visibility !== 'hidden'; }, sh = document.getElementById('a3d-shell'), sv = document.querySelector('.a3d-sheetview');
  return { panel: v('#a3d-leftpanel'), rail: v('#a3d-rail'), tab: sh.getAttribute('data-tab'), shut: sh.classList.contains('collapsed'), lt: v('#a3d-laytabs'), pt: v('#a3d-pagetabs'), back: v('.a3d-cback'), paper: document.body.classList.contains('a3d-paper'), sheet: !!sv && sv.classList.contains('open') || v('.a3d-ldr-stage'), flat: window.__a3dState().flat, overlap: v('#acad3d') && document.documentElement.scrollWidth > innerWidth + 1 }; });
const step = async (p, id) => { await p.locator('#a3d-path [data-pa="' + id + '"]').click(); await w(900); };
const esc = async (p) => { await p.keyboard.press('Escape'); await w(300); };
const newSheet = async (p) => { await p.locator('.a3d-prp [data-prpact="layout"]').click(); await w(300); await p.locator('#a3d-ltmenu button').first().click(); await w(1200); };
const parts = {
  async panel() {
    const { page: p, errs, shot, close } = await open();
    let s = await S(p); await shot('panel_start');
    ok(s.panel && s.rail && !s.shut, 'the panel at the left is open on the first visit', s);
    await p.locator('#a3d-shell [data-toggle]:visible').first().click(); await w(500); s = await S(p); await shot('panel_shut');
    ok(!s.panel && s.rail, 'shut, its strip of tabs stays', s);
    await p.reload(); await p.waitForFunction(() => window.__a3dPath, null, { timeout: 60000 }); await p.evaluate(() => window.__a3dEnter && window.__a3dEnter()); await w(1200); s = await S(p);
    ok(!s.panel && s.rail, 'shut by the person, it stays shut next time', s);
    await p.locator('#a3d-rail .a3d-railbtn[data-tab="layers"]').click(); await w(500); s = await S(p); ok(s.panel && s.tab === 'layers', 'a press of the strip opens it', s);
    await p.evaluate(() => localStorage.setItem('a3dScreen', '{"mode":"clean","panel":false,"props":false,"line":false,"told":true}'));
    await p.reload(); await p.waitForFunction(() => window.__a3dPath, null, { timeout: 60000 }); await p.evaluate(() => window.__a3dEnter && window.__a3dEnter()); await w(1200); s = await S(p);
    ok(s.panel, 'a browser that kept it shut from before has it open', s);
    ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async steps() {
    const { page: p, errs, shot, close } = await open(); p.setDefaultTimeout(6000); await town(p, [[0, 0, 30, 16, 12.4]]);
    await p.locator('#a3d-rail .a3d-railbtn[data-tab="layers"]').click(); await w(400);
    await step(p, 'analyze'); let s = await S(p); await shot('step_analyze'); ok(s.tab === 'analyze' && s.panel, 'Analyze opens its panel', s);
    await esc(p); await step(p, 'present'); s = await S(p); await shot('step_present'); ok(s.tab === 'presentation' && s.panel, 'Present opens the pages', s);
    await esc(p); await newSheet(p); s = await S(p); await shot('sheet'); ok(s.sheet && s.back, 'a page is open, with a way back in the bar', s);
    ok(!s.lt && !s.pt, 'no tabs at the bottom', s);
    const r = await p.evaluate(() => { const a = document.querySelector('.a3d-ldr-stage').getBoundingClientRect(), v = document.querySelector('.a3d-ldr').getBoundingClientRect()   /* a new sheet since V390 */; return [a.height, v.height]; }); ok(r[0] > r[1] * .8, 'the page has the whole view, not 46 parts of a hundred', r);
    await step(p, 'mass'); s = await S(p); await shot('step_mass'); ok(!s.sheet && !s.paper && s.tab === 'layers', 'Mass goes back to the model and the panel there was', s);
    await esc(p); await step(p, 'present'); s = await S(p); ok(s.sheet, 'Present opens the first page', s);
    await esc(p); await p.locator('.a3d-cback').click(); await w(700); s = await S(p); ok(!s.sheet && !s.back, 'Back to the model, from the bar', s);
    await p.locator('.a3d-prp [data-prpitem]').first().click(); await w(800); await p.locator('#acad3d .a3d-clb-hd [data-clb="close"], .a3d-ldr-row [data-clb="close"], [data-clb="close"]').first().click(); await w(700); s = await S(p); ok(!s.sheet, 'and by Close', s);
    /* a board's number, in the panel */
    await p.locator('.a3d-prp [data-prpact="layout"]').click(); await w(300); await p.locator('#a3d-ltmenu button', { hasText: 'oard' }).first().click(); await w(1200); await esc(p); if (await p.locator('.a3d-clb-dlg:visible').count()) await esc(p);
    const B = p.locator('.a3d-prp .a3d-prpbrd').first(); await B.click({ button: 'right' }); await w(300); await p.locator('#a3d-ltmenu button', { hasText: 'Number' }).click(); await w(300);
    await p.locator('.a3d-prp input.a3d-prpren').fill('B-07'); await p.keyboard.press('Enter'); await w(500); ok(/B-07/.test(await B.innerText()), 'a board is numbered in the panel', await B.innerText());
    /* V414: a browser that had the tabs on has none on the clean screen, and no switch for them */
    await p.evaluate(() => localStorage.setItem('a3dUserInterface', '{"tabs":true}')); await go(p, 'cs:ui'); await w(400); ok(await p.locator('.a3d-uimenu [data-uiitem]').count() === 4 && !(await p.locator('.a3d-uimenu [data-uiitem="tabs"]').count()), 'User interface has no switch for the tabs');
    await p.keyboard.press('Escape'); await p.reload(); await p.waitForFunction(() => window.__a3dPath, null, { timeout: 60000 }); await p.evaluate(() => window.__a3dEnter && window.__a3dEnter()); await w(1200); s = await S(p); await shot('tabs_kept_on');
    ok(await p.evaluate(() => document.body.classList.contains('a3d-ui-tabs')) && !s.lt && !s.pt, 'kept on from before, the tabs stay out of the clean screen', s);
    ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async made() {
    const { page: p, errs, shot, close } = await open();
    if (!(await S(p)).flat) { await p.locator('#a3d-navbar [data-nav="flip"]').click(); await w(600); }
    ok((await S(p)).flat, 'the drawing is a plan');
    await step(p, 'mass'); await p.locator('#a3d-pacard [data-paact^="kind:"]').first().click(); await w(1500); await shot('made_template'); ok(!(await S(p)).flat, 'a template drawn from a plan is seen in 3D');
    await esc(p); await p.locator('#a3d-navbar [data-nav="flip"]').click(); await w(700); ok((await S(p)).flat, 'a plan again');
    await step(p, 'building'); await p.locator('#a3d-pacard [data-paact="makebuilding"]').click(); await p.waitForFunction(() => window.__a3dState().objs.some((o) => o.bim && o.bim.building), null, { timeout: 60000 }).catch(() => 0); await w(1500); await shot('made_building'); ok(!(await S(p)).flat, 'a building made from a plan is seen in 3D');
    await esc(p); await step(p, 'present'); await shot('made_present'); await p.locator('#a3d-pacard [data-paact="presentdesign"]').click(); await p.waitForSelector('.a3d-show.open, #a3d-slideshow.open, .a3d-slideshow.open', { timeout: 90000 }).catch(() => 0); await w(2500); await shot('made_show');
    ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async home() {
    const { page: p, errs, shot, close } = await open(); await town(p, [[0, 0, 30, 16, 12.4]]);
    await p.locator('#a3d-cbar [data-cs="menu"]').click(); await w(300); await p.locator('[data-csm="cs:home"]').click(); await w(900); await shot('home');
    const f = () => p.evaluate(() => [...document.querySelectorAll('#acad-start .hm-sec')].map((e) => e.getAttribute('data-hmsec') + (e.classList.contains('hm-folded') ? '-' : '+')));
    let a = await f(); ok(a.includes('ws-') && a.includes('flow-') && a.includes('recent+') && a.includes('kinds+'), 'Home shows what is used; the rest is folded, not gone', a);
    await p.locator('#acad-start .hm-nav[data-k="ws"]').click(); await w(400); a = await f(); ok(a.includes('ws+'), 'going to a folded part opens it', a);
    ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async small() {
    for (const [n, c] of [['phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['tablet', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }]]) {
      const { page: p, errs, shot, close } = await open(c); const s = await S(p); await shot(n); ok(!s.panel && !s.lt && !s.pt && !s.overlap, n + ': the drawing has the screen, as before', s); ok(!errs.length, n + ': no errors', errs); await close(); }
  },
};
const L = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(parts), run = async () => { while (L.length) { const k = L.shift(), t = Date.now(); try { await parts[k](); } catch (e) { bad++; console.log('FAIL ' + k + ' stopped: ' + String(e).slice(0, 1200)); } console.log('     ' + k + ' ' + Math.round((Date.now() - t) / 1000) + ' s'); } };
await Promise.all([run(), run()]); console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
