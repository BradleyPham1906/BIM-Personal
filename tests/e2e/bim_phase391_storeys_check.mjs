/* V391: the storeys list, a floor copied up or down, linked copies, the storey under the plan (docs/work-orders/v391/SPEC.md). Parts run side by side, two at a time.
   node tests/e2e/bim_phase391_storeys_check.mjs [part ...]; SHOTS=<folder> keeps pictures. */
import { open, w } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { town, ws, solids, box, sel } from './helpers/masses.mjs';
let bad = 0;
const ok = (c, m, x) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m + (!c && x !== undefined ? '  ' + JSON.stringify(x) : '')); };
const rows = (p) => p.evaluate(() => [...document.querySelectorAll('#a3d-storeys .a3d-st-row')].map((r) => ({ n: (r.querySelector('b') || r.querySelector('input')).textContent, a: (r.querySelector('small') || {}).textContent, h: r.querySelector('.a3d-st-h').value || r.querySelector('.a3d-st-h').textContent, on: r.classList.contains('on'), eye: r.querySelector('[data-st="eye"]') ? r.querySelector('[data-st="eye"]').getAttribute('aria-pressed') : null })));
const S = (p) => p.evaluate(() => { const s = window.__a3dState(); return { flat: s.flat, objs: s.objs.map((o) => ({ id: o.id, t: o.t, name: o.name, y: o.y, lv: (o.bim && o.bim.levelId) || o.levelId, twin: !!o.twin })), levels: window.__a3dLevels() }; });
const row = (p, n) => p.locator('#a3d-storeys .a3d-st-row', { has: p.locator('b', { hasText: new RegExp('^' + n + '$') }) });
const press = async (p, sel, t = 500) => { await p.locator(sel).click(); await w(t); };
const at = async (p, x, y, z) => { const q = await ws(p, [x, y, z]); return q; };
const click = async (p, x, y, z) => { const q = await at(p, x, y, z); await p.mouse.move(q[0] - 3, q[1] - 2); await p.mouse.move(q[0], q[1], { steps: 2 }); await p.mouse.click(q[0], q[1]); await w(150); };
const line = async (p, y, P) => { await p.evaluate(() => window.__a3dCommandRun('cmd:PLINE')); await w(300); for (const q of P) await click(p, q[0], y, q[1]); await p.keyboard.press('Enter'); await w(300); await p.keyboard.press('Escape'); await w(200); };
const parts = {   /* V402: a US browser's storeys are 10 feet, 3.048 m */
  async mass() {
    const { page: p, errs, shot, close } = await open(); const [id] = await town(p, [[0, 0, 30, 16, 12.4]]); await sel(p, [id]); await w(400);
    let r = await rows(p); ok(r.length === 4 && /Level 3/.test(r[0].n) && /5,167/.test(r[0].a), 'a mass of four storeys, highest first, each with its area', r); await shot('mass');
    const b = await p.locator('#a3d-storeys').boundingBox(); ok(b && b.x < 330 && b.y < 260, 'the list is at the top of the left panel', b);
    await press(p, '#a3d-storeys [data-st="more"]'); r = await rows(p); ok(r.length === 5 && Math.abs((await box(p, id))[1][1] - 15.24) < 0.01, 'plus: one storey more', r); await press(p, '#a3d-storeys [data-st="less"]'); ok((await rows(p)).length === 4, 'minus: one less');
    await row(p, 'Level 1').locator('[data-st="go"]').click(); await w(900); let s = await S(p); r = await rows(p); ok(s.flat && s.levels.length === 4 && r[2].on, 'a storey pressed: its plan', { r, l: s.levels, f: s.flat }); await shot('plan');
    ok(r[3].eye === 'true' && r[1].eye === 'false', 'the eye of the storey below is open, the others are shut', r);
    await line(p, 3.048, [[-15, -8], [0, -8], [0, 0], [-15, 0], [-15, -8]]); s = await S(p); const o = s.objs.filter((x) => x.t === 'sketch').pop(); ok(o && Math.abs(o.y - 3.048) < 0.01, 'what is drawn is on that storey', s.objs); await shot('drawn');
    if (o) {
      await sel(p, [o.id]); await w(200); await p.keyboard.press('Control+ArrowUp'); await w(900); s = await S(p); r = await rows(p); const c = s.objs.filter((x) => x.t === 'sketch'); ok(c.length === 2 && Math.abs(c[1].y - 6.096) < 0.01 && c.every((x) => x.twin) && r[1].on, 'Ctrl+Up: a linked copy above, and its plan', { c, r }); await shot('copied');
      const q = await p.evaluate((i) => window.__a3dObjSnapshot(i).pts, o.id); await sel(p, [c[1].id]); await p.keyboard.press('ArrowRight'); await w(500); const d = await p.evaluate((i) => (window.__a3dObjSnapshot(i).pos || [0])[0], o.id); ok(Math.abs(d - 1) < 0.01, 'moved there, it moves below too', { d, q });
      await p.keyboard.press('Control+z'); await w(500); ok(Math.abs(await p.evaluate((i) => (window.__a3dObjSnapshot(i).pos || [0])[0], o.id)) < 0.01, 'one undo brings both back');
    }
    await press(p, '#a3d-storeys [data-st="three"]', 900); ok(!(await S(p)).flat, 'back to 3D'); await shot('three'); ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async levels() {
    const { page: p, errs, shot, close } = await open(); let r = await rows(p); ok(r.length === 1, 'a new project has one storey', r);
    await press(p, '#a3d-storeys [data-st="more"]'); await shot('form'); await p.locator('#a3d-st-n').fill('3'); await p.locator('#a3d-st-h').fill("12'"); await press(p, '#a3d-storeys [data-st="add"]'); r = await rows(p); ok(r.length === 4, 'three storeys added at once', r);
    await press(p, '#a3d-storeys [data-st="more"]'); await p.locator('#a3d-st-w').selectOption('down'); await press(p, '#a3d-storeys [data-st="add"]'); r = await rows(p); ok(r.length === 5 && /Basement 1/.test(r[4].n), 'a basement', r);
    let s = await S(p); const l1 = s.levels.find((l) => l.name === 'Level 1'), l2 = s.levels.find((l) => l.name === 'Level 2'), y2 = l2.elev;
    const f = row(p, 'Level 1').locator('.a3d-st-h'); await f.fill("16'"); await f.press('Enter'); await w(500); s = await S(p); ok(Math.abs(s.levels.find((l) => l.name === 'Level 2').elev - y2 - 4 * 0.3048) < 0.01, 'a height typed moves the storeys over it', s.levels); void l1;
    await row(p, 'Level 1').locator('[data-st="menu"]').click(); await w(300); await shot('menu'); await p.locator('#a3d-objmenu button', { hasText: 'Rename' }).click(); await w(200); await p.keyboard.type('Offices'); await p.keyboard.press('Enter'); await w(400); ok((await rows(p)).some((x) => x.n === 'Offices'), 'renamed', await rows(p));
    await row(p, 'Offices').locator('[data-st="go"]').click(); await w(900); const y = (await S(p)).levels.find((l) => l.name === 'Offices').elev; await line(p, y, [[-4, -4], [4, -4], [4, 2], [-4, 2]]); await shot('offices');
    await row(p, 'Offices').locator('[data-st="menu"]').click(); await w(300); await p.locator('#a3d-objmenu button', { hasText: 'storey above, linked' }).click(); await w(900); s = await S(p); ok(s.objs.filter((o) => o.t === 'sketch').length === 2, 'a whole storey copied up', s.objs);
    await row(p, 'Offices').locator('[data-st="menu"]').click(); await w(300); await p.locator('#a3d-objmenu button', { hasText: 'Take it away' }).click(); await w(400); await shot('ask'); await p.locator('#a3d-filedlg button', { hasText: 'Delete them too' }).click(); await w(600); s = await S(p); ok(s.levels.length === 4 && s.objs.filter((o) => o.t === 'sketch').length === 1, 'taken away with what was on it', s);
    ok(!errs.length, 'no errors on the page', errs); await close();
  },
  /* a room of the project's own, copied from the menu */
  async linked() {
    const { page: p, errs, shot, close } = await open();
    await p.locator('#a3d-storeys [data-st="go"]').first().click(); await w(800); await line(p, 0, [[-5, -3], [5, -3], [5, 3], [-5, 3], [-5, -3]]); await p.evaluate(() => window.__a3dCreateRoomAt([0, 0])); await w(400);
    let s = await S(p), W = s.objs.filter((o) => o.t === 'room'); ok(W.length === 1, 'a room in the plan', s.objs); ok(/64[56]/.test((await rows(p))[0].a), 'its area is the storey\'s', await rows(p));
    await sel(p, [W[0].id]); await w(200); await p.keyboard.press('Shift+F10'); await w(300); await shot('menu_up'); await p.locator('#a3d-objmenu button', { hasText: 'Copy to the storey above' }).click(); await w(900);
    s = await S(p); const c = s.objs.filter((o) => o.t === 'room' && o.twin); ok(c.length === 2 && s.levels.length === 2 && c[1].lv === s.levels[1].id, 'copied to a new storey, linked', s); ok((await rows(p))[0].on, 'its plan is open'); await shot('room_up');
    const b = p.locator('#a3d-right [data-propf="unique"]'); ok(await b.count() === 1, 'Properties says it is linked'); ok(await p.locator('#a3d-right [data-propf="storey"] option').count() === 2, 'and which storey it is on');
    await b.scrollIntoViewIfNeeded(); await b.click(); await w(400); s = await S(p); ok(!s.objs.find((o) => o.id === c[1].id).twin, 'Make unique');
    await p.locator('#a3d-right [data-propf="storey"]').selectOption(s.levels[0].id); await w(500); s = await S(p); ok(s.objs.find((o) => o.id === c[1].id).lv === s.levels[0].id && Math.abs(s.objs.find((o) => o.id === c[1].id).y) < 0.01, 'moved to the other storey', s.objs);
    ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async small() {
    for (const [n, c] of [['phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['tablet', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }]]) {
      const { page: p, errs, shot, close } = await open(c); await p.evaluate(() => document.querySelector('#a3d-shell [data-tab="browser"]') && window.__a3dShellDrawer && window.__a3dShellDrawer(true)); await w(500);
      let v = await p.locator('#a3d-storeys .a3d-st-row').first().isVisible();
      if (!v) { await p.locator('#a3d-cbar [data-cs="menu"]').click(); await w(400); const b = p.locator('[data-csm*="browser"], [data-csm*="Browser"]').first(); if (await b.count()) await b.click(); await w(700); v = await p.locator('#a3d-storeys .a3d-st-row').first().isVisible(); }
      ok(v, n + ': the list is in the panel'); await shot(n);
      if (v) { const q = await p.evaluate(() => [...document.querySelectorAll('#a3d-storeys button')].map((b) => { const r = b.getBoundingClientRect(); return [r.width, r.height, r.right]; })); ok(q.every((x) => x[1] >= 36 && x[2] <= c.viewport.width), n + ': its buttons take a finger', q); }
      ok(!errs.length, n + ': no errors', errs); await close();
    }
  },
};
void solids;
const L = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(parts), run = async () => { while (L.length) { const k = L.shift(), t = Date.now(); try { await parts[k](); } catch (e) { bad++; console.log('FAIL ' + k + ' stopped: ' + String(e).slice(0, 400)); } console.log('--   ' + k + ' ' + Math.round((Date.now() - t) / 1000) + ' s'); } };
await Promise.all([run(), run()]); console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
