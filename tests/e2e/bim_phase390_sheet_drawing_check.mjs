/* V390: drawing on a sheet as on a CAD layout (docs/work-orders/v390/SPEC.md). Parts run side by side, two at a time.
   node tests/e2e/bim_phase390_sheet_drawing_check.mjs [part ...]; SHOTS=<folder> keeps pictures. */
import { open, w, toasts } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { town } from './helpers/masses.mjs';
let bad = 0;
const ok = (c, m, x) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m + (!c && x !== undefined ? '  ' + JSON.stringify(x) : '')); };
const L = (p) => p.evaluate(() => window.__a3dLdr());
const objs = (p) => p.evaluate(() => { const B = window.__a3dBrdRecord(window.__a3dLdr().id); return B ? B.objs : []; });
const last = async (p) => (await objs(p)).pop();
/* a point of the paper, mm, on the screen */
const at = (p, x, y) => p.evaluate(([x, y]) => { const s = window.__a3dLdr(), r = document.querySelector('.a3d-ldr-stage').getBoundingClientRect(), k = s.z * 96 / 25.4; return [r.left + s.x + x * k, r.top + s.y + y * k]; }, [x, y]);
const click = async (p, x, y, o) => { const q = await at(p, x, y); await p.mouse.move(q[0], q[1], { steps: 2 }); await p.mouse.click(q[0], q[1], o); await w(120); };
const type = async (p, s) => { await p.keyboard.type(s); await p.keyboard.press('Enter'); await w(200); };
const esc = async (p) => { await p.keyboard.press('Escape'); await w(200); };
const newSheet = async (p) => {
  await p.locator('#a3d-path [data-pa="present"]').click(); await w(900); await esc(p);
  await p.locator('.a3d-prp [data-prpact="layout"]').click(); await w(300); await p.locator('#a3d-ltmenu button').first().click(); await w(1200);
};
/* a viewport from corner to corner, of the first plan */
const viewport = async (p, a, b, name = /plan/i) => {
  await type(p, 'mv'); await click(p, ...a); await click(p, ...b); await w(300);
  const m = p.locator('#a3d-ltmenu button', { hasText: name }).first(); if (await m.count()) await m.click(); await w(900);
  return (await objs(p)).filter((n) => n.t === 'map').pop();
};
const parts = {
  async tools() {
    const { page: p, errs, shot, close } = await open(); p.setDefaultTimeout(6000); await town(p, [[0, 0, 30, 16, 12.4]]);
    await newSheet(p); let s = await L(p); await shot('sheet_new');
    ok(s.on && s.fit, 'a new sheet opens ready to draw on, whole', s);
    const v = await p.evaluate(() => { const r = document.querySelector('.a3d-ldr .a3d-clb-dsn').getBoundingClientRect(), t = document.querySelector('.a3d-ldr-stage').getBoundingClientRect(); return [r.left - t.left, r.top - t.top, t.right - r.right, t.bottom - r.bottom]; });
    ok(v.every((x) => x > 0), 'none of it is cut off', v);
    const n0 = (await objs(p)).length;
    await type(p, 'l'); s = await L(p); ok(s.tool === 'line', 'L and Enter takes the line', s);
    await click(p, 60, 60); await click(p, 110, 60); await type(p, '30mm<90'); await shot('line_going'); await p.keyboard.press('Enter'); await w(300);
    let o = await objs(p); ok(o.length === n0 + 2 && Math.abs(o[o.length - 1].h + 30) < 0.5, 'two lines, the second typed 30 up', o.slice(n0));
    s = await L(p); ok(s.tool === 'select' && s.sel.length === 0, 'then Select again', s);
    await p.keyboard.press('Enter'); await w(150); ok((await L(p)).tool === 'line', 'Enter takes the last tool again'); await esc(p);
    await type(p, 'pl'); await click(p, 130, 60); await click(p, 160, 60); await click(p, 160, 90); await p.keyboard.type('c'); await w(300);
    let n = await last(p); ok(n.t === 'pline' && n.cl && n.pts.length === 3, 'a polyline closed with C', n);
    await type(p, 'rec'); await click(p, 180, 60); await type(p, '40mm,20mm'); n = await last(p); ok(n.t === 'rect' && n.w === 40 && n.h === 20, 'a rectangle typed 40,20', n);
    await type(p, 'c'); await click(p, 260, 75); await type(p, '12mm'); n = await last(p); ok(n.t === 'ellipse' && n.w === 24, 'a circle of radius 12', n);
    await type(p, 't'); await click(p, 60, 110); await w(200); await p.keyboard.type('North elevation'); await shot('text_going'); await p.keyboard.press('Enter'); await w(300);
    n = await last(p); ok(n.t === 'text' && n.s === 'North elevation', 'text typed where it stands', n);
    await type(p, 'dim'); await click(p, 180, 60); await click(p, 220, 60); await click(p, 200, 48); n = await last(p); ok(n.t === 'dim' && n.dk === 'h' && Math.abs(n.w) === 40, 'a dimension across the rectangle, caught at its corners', n);
    ok(await p.locator('.a3d-ldr svg.a3d-clb-dshp', { hasText: '1.57"' }).count(), 'it reads the paper in inches');
    await shot('all_tools');
    const m = (await objs(p)).length; await p.keyboard.press('Control+z'); await w(300); ok((await objs(p)).length === m - 1, 'Undo takes back one thing'); await p.keyboard.press('Control+y'); await w(300); ok((await objs(p)).length === m, 'Redo brings it back');
    /* a grip, the window, Delete */
    const R = (await objs(p)).find((q) => q.t === 'rect'); await click(p, 200, 60); s = await L(p); ok(s.sel[0] === R.id, 'a click takes the rectangle', s); await shot('grips');
    let a = await at(p, 220, 80), b = await at(p, 230, 95); await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(...b, { steps: 4 }); await p.mouse.up(); await w(300);
    n = (await objs(p)).find((q) => q.id === R.id); ok(Math.abs(n.w - 50) < 1 && Math.abs(n.h - 35) < 1, 'its corner dragged', n); await esc(p);
    a = await at(p, 240, 55); b = await at(p, 280, 100); await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(...b, { steps: 4 }); await shot('window'); await p.mouse.up(); await w(200); s = await L(p); ok(s.sel.length === 1, 'a window takes the circle', s);
    await p.keyboard.press('Delete'); await w(300); ok(!(await objs(p)).some((q) => q.t === 'ellipse'), 'Delete removes it');
    await esc(p); await esc(p); await esc(p); ok((await L(p)).on, 'Escape never closes the sheet');
    ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async viewports() {
    const { page: p, errs, shot, close } = await open(); p.setDefaultTimeout(6000); await town(p, [[0, 0, 30, 16, 12.4]]); await toasts(p);
    await newSheet(p); let f = await viewport(p, [30, 30], [230, 150]); await shot('viewport');
    ok(f && f.w === 200 && f.den > 1, 'a viewport of the plan by two corners, at a scale', f);
    const C = (await p.evaluate(() => window.__a3dLdrCatch())).filter((q) => q[3]); ok(C.length >= 4, 'the model\'s corners can be caught through it', C.length);
    const E = C.filter((q) => q[2] === 'end'), x0 = Math.min(...E.map((q) => q[0])), x1 = Math.max(...E.map((q) => q[0])), y0 = Math.min(...E.map((q) => q[1]));
    await type(p, 'dim'); await click(p, x0, y0); await click(p, x1, y0); await click(p, (x0 + x1) / 2, y0 - 10); await w(300);
    let d = await last(p); await shot('dimension'); const words = () => p.evaluate(() => [...document.querySelectorAll('.a3d-ldr svg.a3d-clb-dshp text')].map((e) => e.textContent).pop());
    ok(d.t === 'dim' && d.fr === f.id && Math.abs(Math.abs(d.w) * d.den / 1000 - 30) < 0.02, 'a dimension through the viewport reads the model: 30 m', d); const was = await words(); ok(/30|98/.test(was), 'in its words too', was);
    /* into the viewport: wheel and drag, the dimension with them */
    let q = await at(p, 130, 130); await p.mouse.dblclick(...q); await w(300); let s = await L(p); ok(s.vp === f.id, 'a double click goes into the viewport', s); await shot('inside');
    await p.mouse.move(...await at(p, 130, 90)); await p.mouse.wheel(0, 120); await w(900); let g = (await objs(p)).find((n) => n.id === f.id); ok(g.den > f.den, 'the wheel takes the next scale', [f.den, g.den]);
    d = await last(p); ok(d.den === g.den && await words() === was, 'the dimension follows and reads the same', [d.den, await words()]);
    const px = g.px; q = await at(p, 130, 90); await p.mouse.move(...q); await p.mouse.down(); await p.mouse.move(q[0] + 60, q[1] + 20, { steps: 4 }); await p.mouse.up(); await w(500); g = (await objs(p)).find((n) => n.id === f.id); ok(g.px < px, 'a drag moves its view', [px, g.px]); await shot('panned');
    q = await at(p, 20, 20); await p.mouse.dblclick(...q); await w(300); ok(!(await L(p)).vp, 'a double click outside goes back to the paper');
    /* locked: the wheel zooms the paper */
    await p.evaluate(([id]) => window.__a3dBoardDesign.set(id, { lk: true }), [f.id]); await w(400); g = (await objs(p)).find((n) => n.id === f.id);
    if (g.lk) { q = await at(p, 130, 130); await p.mouse.dblclick(...q); await w(200); const z = (await L(p)).z; await p.mouse.wheel(0, -240); await w(700); const h = (await objs(p)).find((n) => n.id === f.id); ok(h.den === g.den && (await L(p)).z > z, 'locked, the wheel zooms the paper instead', [g.den, h.den]); await esc(p); await shot('close_up'); }
    else ok(false, 'the view can be locked', g);
    const svg = await p.evaluate(() => window.__a3dLayoutSvg(window.__a3dLdr().id));
    ok(svg && svg.svg && /<svg/.test(svg.svg), 'the print is one vector page', svg && svg.why);
    if (svg && svg.svg && process.env.SHOTS) { const k = await p.context().newPage(); await k.setViewportSize({ width: 1400, height: 1000 }); await k.setContent('<body style="margin:0">' + svg.svg.replace(/width="[\d.]+mm" height="[\d.]+mm"/, 'width="1390"')); await k.screenshot({ path: process.env.SHOTS + '/print.png' }); await k.close(); }
    /* the page in the panel and in Present, whole */
    await p.locator('.a3d-prp [data-prpact="present"]').click(); await w(1200); const pr = await p.evaluate(() => { const e = document.querySelector('.a3d-ldr-show>svg'), r = e && e.getBoundingClientRect(); return r && [r.top, innerHeight - r.bottom, r.width]; });
    ok(pr && pr[0] >= 0 && pr[1] >= 0 && pr[2] > 600, 'Present shows the whole sheet', pr); await shot('present'); await esc(p);
    ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async plain() {
    const { page: p, errs, shot, close } = await open(); p.setDefaultTimeout(6000); await town(p, [[0, 0, 30, 16, 12.4]]);
    /* + Sheet in the project browser, its window, and the sheet in the browser's list */
    await p.locator('#a3d-rail .a3d-railbtn[data-tab="project"]').click().catch(() => {}); await w(400);
    await p.evaluate(() => window.__a3dRunAct('bim:sheet')); await w(400); await p.locator('.a3d-dlg [data-a3dlg="ok"]').click(); await w(1200); let s = await L(p); ok(s.on, 'a sheet made in its window opens ready to draw on', s);
    ok((await objs(p)).map((n) => n.t).join() === 'border,tblock', 'with its frame and title block', await objs(p));
    await p.locator('[data-clb="close"]').click(); await w(500); ok(!(await L(p)).on, 'Close goes back to the model');
    await p.evaluate(() => window.__a3dRunAct('bim:sheet')); await w(900); ok((await L(p)).on, 'the Sheets command opens it again, and makes no other'); await p.locator('[data-clb="close"]').click(); await w(400);
    /* a sheet from before, with a plan on it: whole in the window, and a button to draw on it */
    const id = await p.evaluate(() => { const s = window.__a3dAddSheet('A900', 'From before', 'ansi-D'); const id = s && s.id || s; const lv = 'lvl-0'; window.__a3dAddViewport(id, 'plan', lv, 'fit', 100); window.__a3dOpenSheetView(id); return id; });
    await w(900); await shot('plain'); const c = await p.evaluate(() => { const a = document.querySelector('#a3d-sheetcanvas').getBoundingClientRect(), b = document.querySelector('.a3d-sheetwrap').getBoundingClientRect(); return [a.left - b.left, a.top - b.top, b.right - a.right, b.bottom - a.bottom, a.width / a.height]; });
    ok(c.slice(0, 4).every((x) => x >= 0), 'an older sheet is whole in the window', c);
    if (await p.locator('#a3d-sheetlayout').isVisible()) { await p.locator('#a3d-sheetlayout').click(); await w(1200); s = await L(p); ok(s.on, 'and Draw on this sheet opens it to draw', [id, s]); await shot('plain_drawn'); } else ok(false, 'Draw on this sheet shows');
    ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async small() {
    for (const [n, c] of [['phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['tablet', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }]]) {
      const { page: p, errs, shot, close } = await open(c); p.setDefaultTimeout(6000);
      await p.evaluate(() => window.__a3dLayoutNew && window.__a3dLayoutNew()); await w(1500); await esc(p); let s = await L(p); await shot(n + '_sheet'); ok(s.on, n + ': the sheet is open', s);
      const o = await p.evaluate(() => { const b = document.querySelector('.a3d-ldr-bar').getBoundingClientRect(), t = document.querySelector('.a3d-ldr-stage').getBoundingClientRect(); return [b.width, innerWidth, t.height, b.bottom <= t.top + 1]; }); ok(o[0] <= o[1] && o[2] > 300 && o[3], n + ': its tools and its paper both fit', o);
      const n0 = (await objs(p)).length; await p.locator('[data-ldr="t:rect"]').tap(); for (const q of [[60, 60], [160, 120]]) { await p.touchscreen.tap(...await at(p, ...q)); await w(250); }
      const r = await last(p); ok((await objs(p)).length === n0 + 1 && r.t === 'rect', n + ': a rectangle by two taps', r); await shot(n + '_rect');
      ok(!errs.length, n + ': no errors on the page', errs); await close();
    }
  },
};
const Q = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(parts), run = async () => { while (Q.length) { const k = Q.shift(), t = Date.now(); try { await parts[k](); } catch (e) { bad++; console.log('FAIL ' + k + ' stopped: ' + String(e).slice(0, 300)); } console.log('     ' + k + ' took ' + Math.round((Date.now() - t) / 1000) + ' s'); } };
await Promise.all([run(), run()]); console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
