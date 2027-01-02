/* bim_phase428_tools_check.mjs -- V428 (docs/work-orders/v428/SPEC.md): the Tools tab, the new shapes, the menu of a right click, copying between sheets, a phone.
     node tests/e2e/bim_phase428_tools_check.mjs [part ...]      SHOTS=dir keeps the pictures. The pdf part needs python3 with pypdf, and pdftoppm. */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { w, devices } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { go } from './helpers/places.mjs';
import { town, runParts } from './helpers/masses.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; };
const ldr = (p) => p.evaluate(() => window.__a3dLdr()), rec = (p, i) => p.evaluate((i) => window.__a3dBrdRecord(i || window.__a3dLdr().id), i), mks = async (p, i) => (await rec(p, i)).objs.filter((n) => n.t === 'mk');
const undo = (p) => p.evaluate(() => window.__a3dUndoDepth()), svg = (p) => p.evaluate(() => window.__a3dLayoutSvg(window.__a3dLdr().id).svg);
const at = (p, x, y) => p.evaluate(([x, y]) => { const s = window.__a3dLdr(), r = document.querySelector('.a3d-ldr-stage').getBoundingClientRect(), k = s.z * 96 / 25.4; return [r.left + s.x + x * k, r.top + s.y + y * k]; }, [x, y]);
const click = async (p, x, y) => { await p.mouse.click(...await at(p, x, y)); await w(120); };
const drag = async (p, a, b) => { await p.mouse.move(...await at(p, ...a)); await p.mouse.down(); await p.mouse.move(...await at(p, ...b), { steps: 5 }); await p.mouse.up(); await w(500); };
const pr = (p, s) => p.locator('#a3d-propsbody ' + s), tool = async (p, k) => { await p.locator(`.a3d-mk-row [data-ldr="t:${k}"]`).click(); await w(120); };
const type = async (p, s) => { await p.locator('.a3d-ldr-write').fill(s); await p.keyboard.press('Control+Enter'); await w(600); };
/* a mass 24 by 16 m, a sheet with its plan */
const start = async (p) => {
  await town(p, [[0, 0, 24, 16, 12]]); await go(p, 'tab:presentation'); await w(500); const src = await p.locator('#a3d-leftpanel [data-vdsrc]').first().getAttribute('data-vdsrc');
  await p.evaluate((x) => window.__a3dVd.place(x), src); await w(900); await p.locator('[data-ldr="mkrow"]').click(); await w(400); const F = (await rec(p)).objs.find((n) => n.t === 'map'); return { src, F };
};
const set = async (p, f, v) => { await pr(p, `[data-mkf="${f}"]`).first().fill(v); await pr(p, `[data-mkf="${f}"]`).first().blur(); await w(350); };
const right = async (p, x, y) => { await p.mouse.click(...await at(p, x, y), { button: 'right' }); await w(250); };
const menu = (p) => p.evaluate(() => [...document.querySelectorAll('.a3d-shmenu button')].map((b) => b.textContent.trim()));
const pick = async (p, t) => { await p.locator('.a3d-ltmenu button', { hasText: t }).first().click(); await w(450); };
const shape = async (p, t) => { await p.locator('[data-ldr="mkshape"]').click(); await w(150); await pick(p, t); };
const tab = async (p, t) => { await p.locator(`#a3d-right [data-rptab="${t}"]`).first().evaluate((e) => e.click()); await w(400); };
const use = async (p, t) => { await p.locator('#a3d-propsbody .a3d-mti .use[title^="' + t + '"]').last().click(); await w(250); };
const esc = async (p) => { await p.keyboard.press('Escape'); await w(150); await p.keyboard.press('Escape'); await w(150); };
part('shapes', async (p, ok, shot) => {
  const { F } = await start(p), X = F.x + 8, Y = F.y + 8; let M;
  await shape(p, 'Rectangle'); await drag(p, [X, Y], [X + 40, Y + 20]); M = await mks(p); ok(M.length === 1 && M[0].k === 'box' && Math.abs(M[0].w - 40) < 1, 'a rectangle is drawn', M);
  await pr(p, '[data-mkf="fi"]').selectOption('cross'); await w(300); await pr(p, '[data-mkf="ls"]').selectOption('dash'); await w(300); await set(p, 'sj', 'Leave out'); M = await mks(p); ok(M[0].fi === 'cross' && M[0].ls === 'dash' && M[0].sj === 'Leave out', 'crossed, dashed, with a subject', M[0]);
  await esc(p); await shape(p, 'Arrow'); await click(p, X + 60, Y + 5); await click(p, X + 90, Y + 20); M = await mks(p); ok(M[1].k === 'line' && M[1].ar === true, 'an arrow', M[1]);
  await esc(p); await shape(p, 'Arc'); await click(p, X + 100, Y + 20); await click(p, X + 130, Y + 20); await click(p, X + 115, Y + 5); M = await mks(p); ok(M[2] && M[2].k === 'arc', 'an arc from three clicks', M[2]);
  await esc(p); await shape(p, 'Polygon'); for (const q of [[0, 40], [30, 40], [35, 60], [5, 65]]) await click(p, X + q[0], Y + q[1]); await p.keyboard.press('Enter'); await w(400); M = await mks(p); ok(M[3] && M[3].k === 'pgn' && M[3].pts.length === 4, 'a polygon', M[3]);
  await esc(p); await shape(p, 'Ellipse'); await drag(p, [X + 50, Y + 40], [X + 75, Y + 60]); M = await mks(p); ok(M[4] && M[4].k === 'ell', 'an ellipse');
  await esc(p); await tool(p, 'mkplus'); await drag(p, [X + 90, Y + 40], [X + 115, Y + 55]); await click(p, X + 130, Y + 65); await type(p, 'Move this door'); M = await mks(p); ok(M[5] && M[5].k === 'call' && M[5].cw > 20 && M[5].s === 'Move this door', 'a cloud with its words', M[5]);
  await esc(p); await shot('shapes'); const s = await svg(p); ok(/stroke-dasharray/.test(s) && /<ellipse/.test(s) && /Move this door/.test(s), 'they print'); ok(!/NaN|undefined/.test(s.match(/<g data-mk[\s\S]*$/)[0]), 'nothing is broken in it');
  const e = await p.evaluate(() => JSON.parse(window.__a3dProjectEnvelope()).data.pres.boards[0].objs.filter((n) => n.t === 'mk').length); ok(e === 6, 'all are in the project');
});
part('tools', async (p, ok, shot) => {
  const { F } = await start(p), X = F.x + 8, Y = F.y + 8; let M;
  await p.locator('[data-ldr="mktools"]').click(); await w(400); ok(await pr(p, '.a3d-mtg').count() === 5, 'my tools, the project\'s and three sets to start from', await pr(p, '.a3d-mtg').count()); await shot('tab');
  await use(p, 'Leave out'); await drag(p, [X, Y], [X + 40, Y + 20]); M = await mks(p); ok(M.length === 1 && M[0].k === 'box' && M[0].fi === 'cross' && M[0].sj === 'Leave out', 'a tool of a set draws its look', M[0]);
  ok(await p.evaluate(() => window.__a3dLdr().tool) !== undefined, 'the sheet is still open'); await esc(p); await tab(p, 'tools'); ok(await pr(p, '[data-mtd="last"] .a3d-mti').count() === 1, 'it is the one used last');
  await use(p, 'Socket'); await click(p, X + 60, Y + 10); await click(p, X + 80, Y + 10); M = await mks(p); ok(M.filter((n) => n.k === 'sym' && n.sy === 'sock').length === 2 && Math.abs(M[1].x + 4 - X - 60) < 1, 'a symbol at each click, the click in its middle', M.slice(1)); await esc(p);
  await right(p, X + 20, Y + 0.1); const L = await menu(p); ok(L.some((t) => /draw another/.test(t)), 'the menu keeps it as a tool', L); await pick(p, 'draw another'); await esc(p);
  await tab(p, 'tools'); ok(await pr(p, '[data-mtd="mine"] .a3d-mti').count() === 1 && await pr(p, '[data-mtd="mine"] kbd').innerText() === '1', 'in My tools, with the key 1');
  await p.locator('.a3d-clb-dsn').focus(); await p.keyboard.press('1'); await w(200); await drag(p, [X, Y + 40], [X + 30, Y + 55]); M = await mks(p); ok(M.length === 4 && M[3].fi === 'cross', 'the key 1 draws another', M[3]); await esc(p);
  await tab(p, 'tools'); await pr(p, '[data-mtm="mine:0"]').click(); await w(200); await pick(p, 'Add to this project'); ok(await pr(p, '[data-mtd="project"] .a3d-mti').count() === 1, 'and into the project');
  const E = await p.evaluate(() => JSON.parse(window.__a3dProjectEnvelope()).data.pres.mt); ok(E && E.length === 1 && E[0].o[0].fi === 'cross', 'which carries it', E);
  const [d] = await Promise.all([p.waitForEvent('download'), pr(p, '[data-mta="out:mine"]').click()]), c = []; for await (const b of await d.createReadStream()) c.push(b); const t = Buffer.concat(c).toString(); ok(JSON.parse(t).markupTools === 1, 'a set is sent as a file');
  await pr(p, '[data-mtm="mine:0"]').click(); await w(200); await pick(p, 'Remove'); ok(!await pr(p, '[data-mtd="mine"] .a3d-mti').count(), 'removed');
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), pr(p, '[data-mta="in:mine"]').click()]); await fc.setFiles({ name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(t) }); await w(500); ok(await pr(p, '[data-mtd="mine"] .a3d-mti').count() === 1, 'and back from the file');
  await pr(p, '[data-mtm="mine:0"]').click(); await w(200); await pick(p, 'Rename'); await p.keyboard.press('Control+A'); await p.keyboard.type('Take away'); await p.keyboard.press('Enter'); await w(400); ok(/Take away/.test(await pr(p, '[data-mtd="mine"]').innerText()), 'renamed'); await shot('tools');
  await p.reload(); await w(2500); ok(await p.evaluate(() => JSON.parse(localStorage.getItem('acad3dMarkTools')).mine[0].nm) === 'Take away', 'this browser keeps it');
});
part('menu', async (p, ok, shot) => {
  const { F } = await start(p), X = F.x + 8, Y = F.y + 8; let M, u;
  await tool(p, 'mkcloud'); await drag(p, [X, Y], [X + 40, Y + 20]); await esc(p); await click(p, X + 150, F.y + F.h + 5); await right(p, X + 20, Y - 1); const L = await menu(p); ok(/Open/.test(L[0]) && L.includes('Delete') && L.some((t) => /Lock/.test(t)), 'a right click on a markup opens its menu', L); await shot('menu');
  u = await undo(p); await pick(p, 'Completed'); M = await mks(p); ok(M[0].st === 'done' && await undo(p) === u + 1, 'completed, in one undo step', M[0]);
  await right(p, X + 20, Y - 1); await pick(p, 'Lock where it is'); await drag(p, [X + 20, Y - 1], [X + 60, Y + 30]); await p.locator('.a3d-clb-dsn').focus(); await p.keyboard.press('Delete'); await w(400); M = await mks(p); ok(M.length === 1 && Math.abs(M[0].x - X) < 0.6 && M[0].fx, 'locked: neither moved nor deleted', M[0]);
  await right(p, X + 20, Y - 1); ok((await menu(p)).includes('Unlock'), 'and unlocked from the same place'); await pick(p, 'Unlock'); ok(!(await mks(p))[0].fx, 'unlocked');
  await right(p, X + 20, Y - 1); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Escape'); await w(200); ok(!(await menu(p)).length, 'Escape closes it');
  await shape(p, 'Line'); await click(p, X, Y + 40); await right(p, X + 20, Y + 40); ok(!(await menu(p)).length && await p.evaluate(() => window.__a3dLdr().tool) === 'select', 'with a tool in hand a right press only ends the tool');
  await w(800); await right(p, X + 100, F.y + F.h + 6); const E = await menu(p); ok(E.includes('The whole sheet in view') && !E.includes('Delete'), 'on empty paper, what the sheet can do', E); await p.keyboard.press('Escape');
  await right(p, X + 20, Y - 1); await pick(p, /^Delete$/); ok(!(await mks(p)).length, 'deleted'); await p.keyboard.press('Control+z'); await w(500); ok((await mks(p)).length === 1, 'and back');
});
part('paste', async (p, ok) => {
  const { F } = await start(p), X = F.x + 8, Y = F.y + 8, one = await p.evaluate(() => window.__a3dLdr().id); let M;
  await tool(p, 'mkpunch'); await click(p, X + 20, Y + 20); await type(p, 'Fix it'); await esc(p); await right(p, X + 20, Y + 20); await p.keyboard.press('Escape'); const sel = await p.evaluate(() => document.activeElement.className); await p.locator('.a3d-clb-dsn').focus();
  await p.keyboard.press('Control+c'); await w(200); await p.keyboard.press('Control+v'); await w(500); M = await mks(p); ok(M.length === 2 && M[1].no === 2 && Math.abs(M[1].x - M[0].x - 5) < 0.1, 'Ctrl+C and Ctrl+V: another, 5 mm on, with the next number', [M, sel]);
  await w(800); await right(p, X + 90, Y + 50); await pick(p, 'Paste here'); M = await mks(p); if (M.length !== 3) { await right(p, X + 90, Y + 50); await pick(p, /^Paste/); M = await mks(p); } ok(M.length === 3 && Math.abs(M[2].x + M[2].w / 2 - X - 90) < 1, 'pasted where it was pressed', M[2]);
  await p.evaluate((i) => window.__a3dBrdDupBoard(i), one); await w(700); await p.evaluate((i) => window.__a3dBrdDupBoard(i), one); await w(700); const N = async () => p.evaluate(() => JSON.parse(window.__a3dProjectEnvelope()).data.pres.boards.map((b) => [b.id, (b.objs || []).filter((n) => n.t === 'mk').length, (b.objs || []).filter((n) => n.no).map((n) => n.no)])), a = await N(), u = await undo(p);
  await w(800); await right(p, X + 120, F.y + F.h + 6); await pick(p, 'every other sheet'); const b = await N(), nos = b.flatMap((q) => q[2]); ok(b.every((q, i) => q[1] === a[i][1] + (q[0] === one ? 0 : 1)), 'one on every other sheet', [a, b]); ok(new Set(nos).size === nos.length, 'each with its own number', nos); ok(await undo(p) === u + 1, 'one undo step');
  await p.locator('.a3d-clb-dsn').focus(); await p.keyboard.press('Control+z'); await w(700); ok(JSON.stringify(await N()) === JSON.stringify(a), 'which takes them all off', await N());
});
part('pdf', async (p, ok) => {
  const { F } = await start(p), X = F.x + 8, Y = F.y + 8, D = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'v428-')); let i = 0;
  await shape(p, 'Rectangle'); await drag(p, [X, Y], [X + 40, Y + 20]); await pr(p, '[data-mkf="fi"]').selectOption('diag'); await w(300); await pr(p, '[data-mkf="ls"]').selectOption('dash'); await w(300); await set(p, 'sj', 'Leave out'); await esc(p);
  await shape(p, 'Ellipse'); await drag(p, [X + 50, Y], [X + 75, Y + 20]); await esc(p); await shape(p, 'Arrow'); await click(p, X + 85, Y + 5); await click(p, X + 105, Y + 20); await esc(p); await shape(p, 'Arc'); await click(p, X + 110, Y + 20); await click(p, X + 130, Y + 20); await click(p, X + 120, Y + 5); await esc(p);
  await shape(p, 'Polygon'); for (const q of [[0, 30], [20, 30], [25, 45]]) await click(p, X + q[0], Y + q[1]); await p.keyboard.press('Enter'); await w(400); await esc(p); await tool(p, 'mkplus'); await drag(p, [X + 50, Y + 30], [X + 75, Y + 42]); await click(p, X + 90, Y + 50); await type(p, 'Move this door'); await esc(p);
  await tab(p, 'tools'); const n = await pr(p, '[data-mtd="symbols"] .use').count(); for (; i < n; i++) { await pr(p, '[data-mtd="symbols"] .use').nth(i).click(); await click(p, X + 5 + i % 9 * 12, F.y + F.h + 15 + Math.floor(i / 9) * 12); }
  const b64 = await p.evaluate(async () => { const r = await window.__a3dPdf.bytes(); let s = ''; for (let i = 0; i < r.u.length; i += 8192) s += String.fromCharCode(...r.u.subarray(i, i + 8192)); return btoa(s); }), f = path.join(D, 'new-kinds.pdf'); fs.writeFileSync(f, Buffer.from(b64, 'base64'));
  const t = execFileSync('python3', [fileURLToPath(new URL('./helpers/read_annots.py', import.meta.url)), f]).toString(), A = JSON.parse(t), L = A.pages.flatMap((q) => q.annots), subs = L.map((a) => a.sub);
  ok(['/Square', '/Circle', '/Line', '/PolyLine', '/Polygon', '/FreeText'].every((k) => subs.includes(k)) && subs.filter((k) => k === '/Stamp').length === n, 'another program lists each as its own kind', subs); ok(L.some((a) => a.subj === 'Leave out') && L.some((a) => a.subj === 'Socket'), 'by its subject, or its symbol\'s name', L.map((a) => a.subj));
  execFileSync('pdftoppm', ['-r', '150', '-f', '1', '-l', '1', '-singlefile', '-png', f, path.join(D, 'new-kinds')]); ok(fs.statSync(path.join(D, 'new-kinds.png')).size > 2e4, 'and draws it');
});
part('phone', async (p, ok, shot) => {
  await p.evaluate(() => window.__a3dCommandRun('cmd:MARKUP')); await p.locator('[data-ldr="mktools"]').waitFor({ timeout: 9000 }); await w(600); await p.locator('[data-ldr="mktools"]').tap(); await w(600); ok(await pr(p, '.a3d-mtg').first().isVisible(), 'the tools are there'); await shot('phone-tools');
  const R = await p.evaluate(() => [...document.querySelectorAll('#a3d-propsbody button')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.right), Math.round(r.height)]; })); ok(R.every((x) => x[0] <= 390), 'nothing is wider than the phone'); ok(R.every((x) => x[1] >= 36), 'and a finger can press each', R.filter((x) => x[1] < 36));
  await pr(p, '.use[title^="Checked"]').last().tap(); await w(500); const b = await p.locator('.a3d-ldr-stage').boundingBox(), c = [b.x + b.width / 2, b.y + b.height / 2]; await p.touchscreen.tap(...c); await w(500); let M = await mks(p); ok(M.length === 1 && M[0].k === 'sym', 'a symbol with a tap', M);
  await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await w(300); const cdp = await p.context().newCDPSession(p); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c[0], y: c[1] }] }); await w(800); const L = await menu(p); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await w(300); ok(L.includes('Delete'), 'a finger held still opens the menu', L); ok((await menu(p)).length > 0, 'and it stays when the finger goes'); await shot('phone-menu');
  const Q = await p.locator('.a3d-shmenu').boundingBox(); ok(Q.x >= 0 && Q.x + Q.width <= 390 && Q.y >= 0 && Q.y + Q.height <= 844, 'inside the screen', Q); await p.locator('.a3d-shmenu button', { hasText: /^Delete$/ }).tap(); await w(500); M = await mks(p); ok(!M.length, 'deleted from it');
}, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
await runParts(PARTS);
