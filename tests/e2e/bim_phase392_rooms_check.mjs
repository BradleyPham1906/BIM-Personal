/* V392: Program, the room table, and the Areas panel (docs/work-orders/v392/SPEC.md). Parts run side by side, two at a time.
   node tests/e2e/bim_phase392_rooms_check.mjs [part ...]; SHOTS=<folder> keeps pictures. */
import { open, w } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { town, sel } from './helpers/masses.mjs';
import { openGroup } from './helpers/props.mjs';
let bad = 0;
const ok = (c, m, x) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m + (!c && x !== undefined ? '  ' + JSON.stringify(x) : '')); };
const T = '#a3d-roomtable ', cell = (p, k) => p.locator(T + `[data-rt="${k}"]`);
const rows = (p) => p.evaluate(() => [...document.querySelectorAll('#a3d-roomtable .a3d-rt-r')].map((r) => { const v = (f) => (r.querySelector('[data-rt$=":' + f + '"]') || {}).value, c = [...r.children].map((d) => d.textContent); return { name: v('use'), dept: v('group'), each: v('each'), count: v('count'), n: v('have'), ask: c[6], have: c[7], d: c[8], p: c[9], on: r.classList.contains('on') }; }));
const S = (p) => p.evaluate(() => { const s = window.__a3dState(); return { sel: s.sel, rooms: s.objs.filter((o) => o.t === 'room').map((o) => ({ id: o.id, name: o.name, area: o.area, lv: o.levelId })) }; });
const type = async (p, k, v, key = 'Enter') => { await cell(p, k).fill(v); await p.keyboard.press(key); await w(350); };
const add = async (p, n, dept, a, c) => { await cell(p, 'new:use').fill(n); await cell(p, 'new:group').fill(dept); await cell(p, 'new:area').fill(a); await cell(p, 'new:count').fill(c); await p.keyboard.press('Enter'); await w(350); };
const parts = {
  async table() {
    const { page: p, errs, shot, close } = await open();
    await p.locator('#a3d-path [data-pa="program"]').click(); await w(500);
    let b = await p.locator('#a3d-roomtable').boundingBox(), v = await p.locator('.a3d-vp').boundingBox(); ok(b && Math.abs(b.width - v.width) < 2 && Math.abs(b.height - v.height) < 2, 'Program is a page of its own, over the drawing', { b, v });
    ok(!(await p.locator('#a3d-pacard').count()), 'no small card'); ok(await p.locator('#a3d-path [aria-current]').count() === 1 && await p.locator('#a3d-path .prog[aria-current]').count() === 1, 'its tab alone is lit'); await shot('empty');
    ok(await p.evaluate(() => document.activeElement.getAttribute('data-rt')) === 'new:use', 'ready to type');
    await add(p, 'Office', 'Work', '150', '4'); await add(p, 'Meeting room', 'Work', '300', '2'); await add(p, 'Lobby', 'Shared', '600', '1'); let r = await rows(p);
    ok(r.length === 3 && r.map((x) => x.name).join() === 'Lobby,Office,Meeting room' && r[1].ask === '600' && /under/.test(r[1].p), 'three lines typed, by department', r); await shot('typed');
    ok(await p.evaluate(() => document.activeElement.getAttribute('data-rt')) === 'new:use', 'and ready for the next');
    await cell(p, 'new:use').focus(); await p.evaluate(() => { const d = new DataTransfer(); d.setData('text/plain', 'Name\tArea\tCount\tDepartment\nStore\t80\t2\tShared\nPhone booth\t25\t3\tWork\n'); document.activeElement.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }); await w(400);
    r = await rows(p); ok(r.length === 5 && r.find((x) => x.name === 'Phone booth').count === '3', 'rows pasted from a spreadsheet', r);
    await p.locator(T + '[data-rtb="all"]').click(); await w(700); r = await rows(p); let s = await S(p); ok(s.rooms.length === 12 && r.every((x) => x.n === x.count && !/under|over/.test(x.p)), 'the 12 missing are drawn, and nothing is under', { r, n: s.rooms.length }); await shot('made');
    await type(p, 'r1:each', '200'); r = await rows(p); ok(/under/.test(r.find((x) => x.name === r[1].name).p), 'asked for more: under', r[1]); ok(await p.evaluate(() => document.activeElement.getAttribute('data-rt')) === 'r2:each', 'Enter goes to the next row');
    await p.keyboard.press('Control+z'); await w(400);
    const i = (await rows(p)).findIndex((x) => x.name === 'Office'); await p.locator(T + `[data-rtb="open:${i}"]`).click(); await w(300); const o = (await S(p)).rooms.find((x) => x.name === 'Office'); ok(await p.locator(T + '.a3d-rt-o').count() === 4, 'its four rooms open under it');
    await type(p, 'o' + o.id + ':area', '260'); s = await S(p); ok(Math.abs(s.rooms.find((x) => x.id === o.id).area / 0.09290304 - 260) < 0.01, 'a room\'s area typed: it changes in the drawing', s.rooms.find((x) => x.id === o.id)); await shot('rooms');
    await type(p, 'o' + o.id + ':w', "10'"); ok(await cell(p, 'o' + o.id + ':l').inputValue() === `26'-0"`, 'its width typed: the area stays', await cell(p, 'o' + o.id + ':l').inputValue());
    await type(p, `r${i}:have`, '2'); ok((await S(p)).rooms.filter((x) => x.name === 'Office').length === 2, 'two in the model: two go'); await type(p, `r${i}:use`, 'Studio'); ok((await S(p)).rooms.filter((x) => x.name === 'Studio').length === 2, 'the kind renamed: its rooms too');
    await p.locator(T + '[data-rtsel="find"]').fill('meet'); await w(300); ok((await rows(p)).length === 1 && await p.evaluate(() => document.activeElement.type) === 'search', 'Find a room', await rows(p)); await p.locator(T + '[data-rtsel="find"]').fill(''); await w(300);
    await p.locator(T + '[data-rtb="sort:have"]').click(); await w(300); ok(await p.locator(T + '[aria-sort="ascending"]').count() === 1, 'sorted by a heading');
    const dl = p.waitForEvent('download'); await p.locator(T + '[data-rtb="save-csv"]').click(); ok(/\.csv$/.test((await dl).suggestedFilename()), 'saved as CSV');
    await p.locator('#a3d-path [data-pa="mass"]').click(); await w(500); ok(!(await p.locator('#a3d-roomtable').isVisible()), 'another step: the drawing is back'); ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async beside() {
    const { page: p, errs, shot, close } = await open(); await p.locator('#a3d-path [data-pa="program"]').click(); await w(400);
    await add(p, 'Office', 'Work', '150', '3'); await add(p, 'Lobby', 'Shared', '600', '1'); await add(p, 'Gym', 'Shared', '900', '1'); await p.locator(T + '[data-rtb="make:2"]').click(); await w(500);
    const h0 = (await p.locator('.a3d-vp').boundingBox()).height; await p.locator(T + '[data-rtb="half"]').click(); await w(700); const v = await p.locator('.a3d-vp').boundingBox(), b = await p.locator('#a3d-roomtable').boundingBox();
    ok(v.height < h0 - 200 && b.y >= v.y + v.height - 2, 'beside the model: the drawing over it, the table under it', { v, b }); await p.evaluate(() => window.__a3dCommandRun('cmd:ZOOM')); await w(700); await shot('half');
    let s = await S(p); await sel(p, [s.rooms[1].id]); await w(500); let r = await rows(p); ok(r.filter((x) => x.on).length === 1 && r.find((x) => x.on).name === 'Office', 'a room chosen in the drawing lights its row', r);
    await p.locator(T + '[data-rtb="areas"]').click(); await w(500); ok(await p.locator('#a3d-areas').isVisible(), 'Areas opens beside it'); await p.locator('#a3d-areas [data-ar="by"]').selectOption('name'); await w(300); await shot('areas');
    let a = await p.locator('#a3d-areas').innerText(); ok(/Office[\s\S]*450[\s\S]*450[\s\S]*100 %/.test(a) && /Gym[\s\S]*0 %[\s\S]*under/.test(a), 'each against what is asked for', a); ok(await p.locator('#a3d-areas path').count() === 1, 'a ring');
    await p.locator(T + '[data-rtb="all"]').click(); await w(600); await p.evaluate(() => window.__a3dCommandRun('cmd:ZOOM')); await w(500); ok(await p.locator('#a3d-areas path').count() === 3, 'the ring follows the drawing'); await shot('ring');
    await p.locator('#a3d-areas [data-arb="pick:gym"]').click(); await w(300); s = await S(p); ok(s.rooms.find((x) => x.id === s.sel).name === 'Gym', 'a part pressed chooses its rooms');
    await p.locator('#a3d-areas [data-ar="dev"]').fill('0'); await p.keyboard.press('Enter'); await w(300); await p.locator('#a3d-areas [data-arb="bars"]').click(); await w(300); ok(await p.locator('.a3d-ar-bars u').count() === 3, 'bars, with a mark at what is asked for'); await shot('bars');
    await p.locator('#a3d-propssec [data-rptab="props"]').click(); await w(300); await openGroup(p, 'Identity Data'); const c = p.locator('#a3d-right [data-propf="areatype"]'); ok(await c.count() === 1, 'Properties are one press away'); await c.selectOption('out'); await w(400); r = await rows(p); ok(r.find((x) => x.name === 'Gym').n === '0', 'a room that does not count leaves the sums', r);
    await p.locator('#a3d-propssec [data-rptab="areas"]').click(); await p.locator('#a3d-areas [data-ar="view"]').selectOption('out'); await w(300); ok(/Gym/.test(await p.locator('#a3d-areas').innerText()), 'and stands under Not counted');
    await p.evaluate(() => document.body.classList.add('light-theme')); await p.locator('#a3d-areas [data-ar="view"]').selectOption('net'); await w(400); await p.locator('#a3d-areas [data-arb="ring"]').click(); await w(300); await shot('light'); ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async mass() {
    const { page: p, errs, shot, close } = await open(); const [id] = await town(p, [[0, 0, 30, 16, 12.4]]); await sel(p, [id]); await w(300); await p.evaluate(() => window.__a3dCommandRun('cmd:AREAS')); await w(500);
    await p.locator('#a3d-areas [data-ar="view"]').selectOption('gross'); await w(300); const t = await p.locator('#a3d-areas').innerText(); ok(/20,667/.test(t) && (t.match(/5,167/g) || []).length === 4, 'the gross area of a mass, storey by storey', t); await shot('gross');
    await p.locator('#a3d-areas [data-ar="view"]').selectOption('far'); await w(300); ok(/needs the lot/.test(await p.locator('#a3d-areas').innerText()), 'the ratio says it needs the lot'); ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async small() {
    for (const [n, c] of [['phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['tablet', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true }]]) {
      const { page: p, errs, shot, close } = await open(c); await p.locator('#a3d-path [data-pa="all"]').click(); await w(400); await p.locator('#a3d-pacard [data-paact="program"]').click(); await w(600);
      ok(await p.locator('#a3d-roomtable').isVisible() && /Program/.test(await p.locator('#a3d-path').innerText()), n + ': Program opens from the steps'); await add(p, 'Office', 'Work', '150', '2'); await p.locator(T + '[data-rtb="make:0"]').scrollIntoViewIfNeeded(); await p.locator(T + '[data-rtb="make:0"]').click(); await w(500);
      ok((await S(p)).rooms.length === 2, n + ': typed and made'); await shot(n); const q = await p.evaluate(() => [...document.querySelectorAll('#a3d-roomtable button:not(:disabled)')].filter((b) => !b.closest('th')).map((b) => b.getBoundingClientRect().height)); ok(q.every((h) => h >= 36), n + ': a finger can press it', q);
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), n + ': the page does not slide sideways');
      await p.locator(T + '[data-rtb="areas"]').click(); await w(600); const b = await p.locator('#a3d-areas').boundingBox(); ok(b && b.height > 120 && b.x + b.width <= c.viewport.width + 1, n + ': Areas opens', b); await shot(n + '_areas'); ok(!errs.length, n + ': no errors on the page', errs); await close();
    }
  }
};
const pick = process.argv.slice(2), L = Object.keys(parts).filter((k) => !pick.length || pick.includes(k));
const run = async () => { for (let k; (k = L.shift());) { try { await parts[k](); } catch (e) { ok(false, k + ' stopped: ' + String(e).slice(0, 400)); } } };
await Promise.all([run(), run()]);
console.log(bad ? bad + ' FAILED' : 'all pass'); process.exit(bad ? 1 : 0);
