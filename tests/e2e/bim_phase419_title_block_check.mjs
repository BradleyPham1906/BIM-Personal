/* V419: title blocks filled in and edited on the sheet, and the list of them (docs/work-orders/v419/SPEC.md).
   node tests/e2e/bim_phase419_title_block_check.mjs [part ...]; SHOTS=<folder> keeps pictures. */
import { open, w } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
let bad = 0;
const ok = (c, m, x) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m + (!c && x !== undefined ? '  ' + JSON.stringify(x) : '')); };
const id = (p) => p.evaluate(() => window.__a3dLdr().id);
const rec = (p, i) => p.evaluate((i) => window.__a3dBrdRecord(i || window.__a3dLdr().id), i);
const tb = async (p, i) => (await rec(p, i)).objs.find((n) => n.t === 'tblock');
const data = (p) => p.evaluate(() => window.__a3dTb.data());
const on = (p) => p.evaluate(() => window.__a3dTb.on());
const at = (p, x, y) => p.evaluate(([x, y]) => { const s = window.__a3dLdr(), r = document.querySelector('.a3d-ldr-stage').getBoundingClientRect(), k = s.z * 96 / 25.4; return [r.left + s.x + x * k, r.top + s.y + y * k]; }, [x, y]);
const click = async (p, x, y, o) => { const q = await at(p, x, y); await p.mouse.move(q[0], q[1], { steps: 2 }); await p.mouse.click(q[0], q[1], o); await w(250); };
const sel = async (p, n) => { await click(p, n.x + n.w - 40, n.y + 4); if (await p.locator('.a3d-tb-fill').count()) await p.keyboard.press('Escape'); await w(150); };
const twice = { clickCount: 2 };
const newSheet = async (p) => { await p.locator('.a3d-prp [data-prpact="layout"]').click(); await w(300); await p.locator('#a3d-ltmenu button').first().click(); await w(1200); };
const start = async (p) => { await p.locator('#a3d-path [data-pa="present"]').click(); await w(900); await p.keyboard.press('Escape'); await w(200); await newSheet(p); };
const svgOf = (p, i) => p.evaluate((i) => { const d = document.createElement('div'); d.innerHTML = window.__a3dLayoutSvg(i || window.__a3dLdr().id).svg; return [...d.querySelectorAll('text')].map((t) => t.textContent).join('|'); }, i);
const menu = async (p, re) => { await p.locator('#a3d-ltmenu button', { hasText: re }).first().click(); await w(400); };
const parts = {
  async fill() {
    const { page: p, errs, shot, close } = await open(); p.setDefaultTimeout(6000); await start(p); const one = await id(p); await newSheet(p); const two = await id(p);
    let n = await tb(p); ok(one !== two && n && !n.d, 'two sheets with the title block they always had', n);
    /* Legal owner: the second row, the second cell */
    await click(p, n.x + n.w * 0.75, n.y + n.h * 0.42, twice); let f = p.locator('.a3d-tb-fill'); ok(await f.isVisible(), 'a double click opens the field'); ok(/Client.*every sheet/.test(await f.innerText()), 'and says where it goes', await f.innerText()); await shot('fill');
    await p.keyboard.type('Willow Trust'); await p.keyboard.press('Tab'); await w(400); ok(/Drawn by/.test(await f.innerText()), 'Tab goes to the next', await f.innerText()); await p.keyboard.type('BP'); await p.keyboard.press('Enter'); await w(400);
    ok(!(await f.count()), 'Enter keeps it'); ok(/Willow.*Trust/.test(await svgOf(p, one)) && /Willow.*Trust/.test(await svgOf(p, two)), 'the client is on both sheets');
    await click(p, n.x + 20, n.y + n.h * 0.9, twice); ok(/Sheet number.*this sheet only/.test(await f.innerText()), 'the number is this sheet\'s', await f.innerText()); await p.keyboard.type('A-201'); await p.keyboard.press('Enter'); await w(400);
    ok((await rec(p, two)).num === 'A-201' && (await rec(p, one)).num !== 'A-201', 'and changes only this one');
    await click(p, n.x + n.w * 0.9, n.y + n.h * 0.9, twice); ok(!(await f.count()), 'what the app counts is not typed');
    await click(p, n.x + n.w * 0.75, n.y + n.h * 0.42, twice); await p.keyboard.type('Nobody'); await p.keyboard.press('Escape'); await w(300); ok(!/Nobody/.test(await svgOf(p)), 'Escape leaves it as it was');
    await click(p, n.x + 60, n.y + 5); const pr = p.locator('#a3d-propsbody'); ok(await pr.locator('[data-tba="edit"]').count() === 1, 'Properties has Edit title block'); await shot('props');
    ok(!/On this sheet|On every sheet/.test(await pr.innerText()) && await pr.locator('[data-tbf]').count() === 0, 'and no list of values');
    ok(await p.locator('.a3d-ldr-ov rect.fld').count() === 7 && !/class="fld"/.test(await p.evaluate(() => window.__a3dLayoutSvg(window.__a3dLdr().id).svg)), 'the values that can be changed are marked, and not in print', await p.locator('.a3d-ldr-ov rect.fld').count());
    /* selected: one click on a value */
    if (await f.count()) await p.keyboard.press('Escape'); await w(200); await shot('marks'); await click(p, n.x + n.w * 0.75, n.y + n.h * 0.42); ok(/Client/.test(await f.innerText()), 'one click on a value of the selected title block opens it'); await shot('one'); await p.keyboard.type('Oak Trust');
    await click(p, n.x + 20, n.y + n.h * 0.9); ok(/Oak.*Trust/.test(await svgOf(p, one)), 'a click elsewhere keeps it'); ok(/Sheet number/.test(await f.innerText()), 'and a click on the next value opens that'); await p.keyboard.press('Escape'); await w(200);
    /* a drag still moves it */
    const a = await at(p, n.x + n.w * 0.75, n.y + n.h * 0.42); await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move(a[0] - 40, a[1] - 30, { steps: 5 }); await p.mouse.up(); await w(300); ok(!(await f.count()) && Math.abs((await tb(p)).x - n.x) > 5, 'a drag moves it and opens nothing'); await p.keyboard.press('Control+z'); await w(300);
    /* another type, on this sheet alone */
    n = await tb(p); await click(p, n.x + 60, n.y + 5); if (await f.count()) await p.keyboard.press('Escape'); await pr.locator('[data-tbt]').selectOption('s:side'); await w(500);
    ok((await tb(p, two)).d && !(await tb(p, one)).d && await pr.locator('[data-tbt]').count() === 1, 'Type changes this sheet\'s, and it stays selected'); await shot('type');
    ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async edit() {
    const { page: p, errs, shot, close } = await open(); p.setDefaultTimeout(6000); await start(p); const one = await id(p); await newSheet(p); const two = await id(p);
    let n = await tb(p); await sel(p, n); await p.locator('#a3d-propsbody [data-tba="edit"]').click(); await w(500); ok(await on(p), 'Edit title block opens it here'); await p.locator('#a3d-propsbody [data-tbn]').fill('Office'); await p.keyboard.press('Tab'); await w(300); ok((await data(p)).d[0].nm === 'Office', 'named'); n = await tb(p); ok(await p.evaluate(() => window.__a3dLdr().z) > 0.7, 'large enough to read'); await shot('edit');
    ok((await tb(p, one)).d && (await tb(p, one)).d === (await tb(p, two)).d, 'both sheets have the one design');
    ok(await p.locator('.a3d-ldr-tools [data-ldr="t:map"]').count() === 0 && await p.locator('.a3d-ldr-bar [data-tba="done"]').isVisible(), 'the row has what a title block holds, and Done');
    const lab = (await p.evaluate(() => window.__a3dTb.rec())).objs.find((o) => o.s === 'Legal owner');
    await click(p, lab.x + 4, lab.y + 1, twice); await p.keyboard.press('Control+A'); await p.keyboard.type('Owner'); await p.keyboard.press('Control+Enter'); await w(400); ok(/OWNER/.test(await svgOf(p, one)) && !/LEGAL/.test(await svgOf(p, one)), 'a label changed is changed on the other sheet too', await svgOf(p, one));
    /* a field of one's own */
    await p.keyboard.press('Escape'); await w(200); ok(await on(p), 'Escape lets the selection go first');
    await p.locator('.a3d-ldr-bar [data-tba="field"]').click(); await w(300); await shot('field_menu'); await menu(p, /for each sheet/); await p.locator('#a3d-filedlg input').fill('Status'); await p.keyboard.press('Enter'); await w(500);
    let D = await data(p); ok(D.f.length === 1 && D.f[0].nm === 'Status' && D.f[0].sc === 's' && D.d[0].objs.some((o) => /tb\.x1/.test(o.s || '')), 'Add field makes it and puts it in', D.f); await shot('field');
    /* a text with a field in it, typed */
    const L0 = D.d[0].objs.length; await p.keyboard.press('Escape'); await w(200); await p.locator('.a3d-ldr-tools [data-ldr="t:text"]').click(); await click(p, n.x + 100, n.y + 3); await p.keyboard.type('For [client], [nobody]'); await p.keyboard.press('Enter'); await w(400);
    D = await data(p); ok(D.d[0].objs.length === L0 + 1 && D.d[0].objs.some((o) => o.s === 'For {{project.client}}, [nobody]'), 'a field typed by its name', D.d[0].objs.slice(-1));
    /* a line drawn above it: the block grows, and nothing moves on either sheet */
    const y0 = (await p.evaluate(() => window.__a3dTb.rec())).objs[0].y; await p.locator('.a3d-ldr-tools [data-ldr="t:line"]').click(); await click(p, n.x + 10, n.y - 12); await click(p, n.x + 90, n.y - 12); await p.keyboard.press('Enter'); await w(400);
    const m = await tb(p, one); ok(Math.abs(m.y - (n.y - 12)) < 1.5 && Math.abs((await p.evaluate(() => window.__a3dTb.rec())).objs[0].y - y0) < 0.01, 'a line outside it makes the block larger, and nothing moves', [m, n.y]);
    await p.keyboard.press('Escape'); await w(500); if (await on(p)) { await p.keyboard.press('Escape'); await w(400); } ok(!(await on(p)), 'Escape goes back to the sheet'); await shot('done');
    await p.evaluate(() => 0); const st = (await data(p)).d[0].objs.find((o) => /tb\.x1/.test(o.s || '')), m2 = await tb(p); await click(p, m2.x + st.x + 3, m2.y + st.y + 1, twice); await p.keyboard.type('For tender'); await p.keyboard.press('Enter'); await w(400); ok(/For.*tender/.test(await svgOf(p, two)) && !/tender/.test(await svgOf(p, one)), 'the new field, filled in for this sheet', [await svgOf(p, two), await svgOf(p, one), await tb(p, two)]); await shot('filled');
    /* the words dialog keeps the fields made here; a field deleted goes from every sheet */
    await p.evaluate(() => { const t = window.__a3dTitleBlockGet(); t.x = { x9: 'kept' }; window.__a3dTitleBlockSet(t); }); await p.locator('.a3d-ldr-bar [data-brd="draw"]').click(); await w(300); await menu(p, /block words/); await p.locator('[data-a3dp="client"]').fill('Zed Co'); await p.locator('[data-a3dlg="ok"]').click(); await w(400);
    ok(await p.evaluate(() => { const t = window.__a3dTitleBlockGet(); return t.client === 'Zed Co' && t.x && t.x.x9 === 'kept'; }) && /For.*Zed.*Co/.test(await svgOf(p, one)), 'the words dialog fills them in, and keeps the rest', await p.evaluate(() => window.__a3dTitleBlockGet()));
    await sel(p, n); await p.locator('#a3d-propsbody [data-tba="edit"]').click(); await w(400); await p.locator('#a3d-propsbody [data-tba="fgone:x1"]').click(); await w(300); await shot('ask'); await p.locator('#a3d-filedlg button', { hasText: 'Delete' }).click(); await w(400);
    ok(!(await data(p)).f.length && !/tender/.test(await svgOf(p, two)), 'a field deleted is gone from every sheet'); await p.keyboard.press('Control+z'); await w(400); ok((await data(p)).f.length === 1 && /tender/.test((await svgOf(p, two)).replace('For tender', 'tender')), 'and undone, back with its words', await svgOf(p, two));
    await p.locator('.a3d-ldr-bar [data-tba="done"]').click(); await w(400); await click(p, n.x + 60, n.y + 5);
    /* undone, down past the change that made it */
    await p.locator('#a3d-propsbody [data-tba="edit"]').click(); await w(400); for (let i = 0; i < 16; i++) { await p.keyboard.press('Control+z'); await w(150); }
    ok(!(await on(p)), 'undone past its start, the sheet is back'); await shot('undone'); ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async list() {
    const { page: p, errs, shot, close } = await open(); p.setDefaultTimeout(6000); await start(p); const one = await id(p); await newSheet(p); const two = await id(p);
    await p.locator('.a3d-prp [data-pt="setup"]').click(); await w(200); await p.locator('.a3d-tbl>summary').click(); await w(500); const tile = (s) => p.locator(`.a3d-tbtile[data-vdsrc="tb:${s}"]`); ok(await p.locator('.a3d-tbtile').count() === 5, 'five to start from'); await shot('list');
    await tile('s:side').scrollIntoViewIfNeeded(); let b = await tile('s:side').boundingBox(), q = await at(p, 200, 150); await p.mouse.move(b.x + 20, b.y + 20); await p.mouse.down(); await p.mouse.move(q[0], q[1], { steps: 6 }); await p.mouse.up(); await w(600);
    let n = await tb(p, two); ok(n.d && n.w === 64 && !(await tb(p, one)).d, 'one dragged onto the sheet is on this sheet', n); await shot('side');
    await tile('s:band').click(); await w(300); await menu(p, /all 2 sheets/); n = await tb(p, one); ok(n.d && n.h === 18 && (await tb(p, two)).d === n.d, 'one given to all sheets', n);
    await newSheet(p); ok((await tb(p)).d === n.d, 'and a new sheet gets it'); await shot('band');
    await tile('d:' + n.d).click(); await w(300); await menu(p, /Save to the library/); ok(await p.locator('.a3d-tbtile[data-vdsrc^="tb:l:"]').count() === 1, 'saved to the library');
    await tile('d:' + n.d).click(); await w(300); await menu(p, /Save to the library/); await p.locator('#a3d-filedlg button', { hasText: 'Replace' }).click(); await w(300); ok(await p.locator('.a3d-tbtile[data-vdsrc^="tb:l:"]').count() === 1, 'saved again, it is replaced');
    /* the page's own dialog has them too */
    const pg = async (v) => { await p.locator('.a3d-ldr-bar [data-brd="draw"]').click(); await w(300); await menu(p, /[Pp]age size/); const s = p.locator('[data-bdpgform] [name="tb"]'), had = await s.inputValue(); await s.selectOption(v); await p.locator('[data-bdpgform] button[type="submit"]').click(); await w(600); return had; };
    const had = await pg('s:small'), m = await tb(p); ok(had === 'd:' + n.d && m.d && m.d !== n.d && (await rec(p)).objs.filter((o) => o.t === 'tblock' || o.t === 'border').length === 2, 'the page dialog knows the one there is, and gives another', [had, m]); await shot('page');
    /* opened again */
    const D0 = JSON.stringify(await data(p)); await w(2500); await p.reload(); await p.waitForFunction(() => window.__a3dTb && window.__a3dPresent && window.__a3dPath, null, { timeout: 30000 }); await w(2000);
    ok(JSON.stringify(await data(p)) === D0 && (await tb(p, one)).d === n.d, 'opened again, all of it is there'); await p.locator('#a3d-path [data-pa="present"]').click(); await w(900); await p.keyboard.press('Escape'); await p.locator('.a3d-prp [data-pt="setup"]').click(); await w(200); if (!(await p.locator('.a3d-tbl[open]').count())) await p.locator('.a3d-tbl>summary').click(); await w(400); ok(await p.locator('.a3d-tbtile[data-vdsrc^="tb:l:"]').count() === 1, 'and the library\'s');
    await p.locator('.a3d-tbtile[data-vdsrc^="tb:l:"]').click(); await w(300); await menu(p, /[Rr]emove/); await p.locator('#a3d-filedlg button', { hasText: 'Remove' }).click(); await w(300); ok(await p.locator('.a3d-tbtile[data-vdsrc^="tb:l:"]').count() === 0, 'removed from the library');
    ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async phone() {
    const { page: p, errs, shot, close } = await open(); p.setDefaultTimeout(6000); await start(p); let n = await tb(p); await sel(p, n); await p.locator('#a3d-propsbody [data-tba="edit"]').click(); await w(400);
    await p.setViewportSize({ width: 390, height: 844 }); await w(900); await shot('phone'); const d = await p.locator('.a3d-ldr-bar [data-tba="done"]').boundingBox(); ok(d && d.x + d.width <= 391, 'Done is in reach on a phone', d); await p.locator('.a3d-ldr-bar [data-tba="done"]').click(); await w(400); ok(!(await on(p)), 'and goes back');
    ok(!errs.length, 'no errors on the page', errs); await close();
  }
};
for (const k of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(parts)) { console.log('-- ' + k); try { await parts[k](); } catch (e) { bad++; console.log('FAIL ' + k + ' stopped: ' + String(e).slice(0, 700)); } }
console.log(bad ? bad + ' failed' : 'all ok');
process.exit(bad ? 1 : 0);
