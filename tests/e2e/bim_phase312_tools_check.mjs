/* bim_phase312_tools_check.mjs -- V312's browser check, B2 to B4 and B7 of docs/research/plan-bim-mode.md: Design's further
   tools (bim/bimcraft-design-tools.js), each driven by clicks on BimCraft's plan as a person would, each change checked in
   BimCraft's model and in the app's (the building, bim/bim-model.js).
     node tests/e2e/bim_phase312_tools_check.mjs [http|file] [screenshot dir]
   Uses the Playwright and Chromium preinstalled in the container (/opt/node-tools, /opt/pw-browsers). */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const mode = process.argv[2] || 'http', shots = process.argv[3] || '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const url = mode === 'file' ? 'file://' + path.join(root, 'canvas_v10.html') : 'http://127.0.0.1:' + srv.address().port + '/canvas_v10.html';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let pass = 0, fail = 0;
const ck = (ok, msg) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const errs = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 200) + ' @ ' + String(e.stack || '').split('\n').slice(1, 6).join(' | ').slice(0, 700)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
console.log('V312 check, ' + mode + ', Chromium ' + browser.version());
await page.goto(url);
await page.waitForFunction(() => window.__acad3dV311 && window.__a3dRunCmd, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__a3dTestSetObjs([]); window.__a3dRunCmd('design'); });
await page.waitForFunction(() => window.__a3dDesign().ed && document.querySelector('.a3d-design [data-dsntool="rect"]'), null, { timeout: 60000 });
await page.evaluate(() => { const D = window.__a3dDesign(); D.pv.cx = 6000; D.pv.cy = 4000; D.pv.scale = 0.05; D.pv.render(); });
const status = () => page.locator('.a3d-design .a3d-rvw-status').textContent();
const snap = () => page.evaluate(() => { const D = window.__a3dDesign(), C = D.C, s = C.modelOps.snapshotModel(D.ed), w = new C.modelWrite.ModelWriter(C.ifc, D.ed.api, D.ed.mid);
  const n = (f) => { try { return f(); } catch (e) { return -1; } };
  return { walls: s.walls.length, types: s.walls.map((x) => x.typeKey), openings: s.openings.length, levels: s.levels.length,
    columns: n(() => C.modelColumns.readColumns(w).length), curtains: n(() => C.modelCurtain.readCurtains(w).length), grids: n(() => C.modelGrids.readGrids(w).reduce((a, g) => a + g.axes.length, 0)) }; });
const bld = () => page.evaluate(() => window.__a3dBuilding.state());
const clsIn = () => page.evaluate(() => { const c = {}; for (const ly of []) c[ly] = 1; const s = window.__a3dBuilding.state(); return s; });
const at = (x, y) => page.evaluate(([x, y]) => { const D = window.__a3dDesign(), s = D.pv.toScreen([x, y]), r = D.pv.canvas.getBoundingClientRect(); return { x: r.left + s.x, y: r.top + s.y }; }, [x, y]);
const click = async (x, y) => { const p = await at(x, y); await page.mouse.click(p.x, p.y); await page.waitForTimeout(200); };
const tool = (t) => page.click('[data-dsntool="' + t + '"]');
const settle = () => page.waitForTimeout(700);

// B2: Rectangle, then Retype and Erase
await tool('rect'); await click(0, 0); await click(12000, 8000); await settle();
let s = await snap();
ck(s.walls === 4 && /Four walls/.test(await status()), 'Rectangle: two clicks, four joined walls (' + s.walls + ')');
await page.selectOption('[data-dsntype="wall"]', 'int-100');
await tool('wall'); await click(6000, 0); await click(6000, 8000); await page.keyboard.press('Enter'); await settle();
s = await snap();
const nWalls = s.walls;
await page.selectOption('[data-dsntype="wall"]', 'ext-300');
await tool('retype'); await click(6000, 4000); await settle();
s = await snap();
ck(!s.types.includes('int-100') && /is now ext-300/.test(await status()), 'Retype: the partition clicked takes the wall type chosen (' + s.types.join(',') + ')');
await tool('door'); await click(3000, 30); await settle();
s = await snap(); const nOps = s.openings;
await tool('erase'); await click(3450, 30); await settle();
s = await snap();
ck(nOps === 1 && s.openings === 0 && /Erased door/.test(await status()), 'Erase: the door clicked is taken out (' + nOps + ' to ' + s.openings + ')');
await click(6000, 4000); await settle();
s = await snap();
ck(s.walls < nWalls, 'Erase: the wall clicked is taken out (' + nWalls + ' to ' + s.walls + ' wall pieces)');
// B4: a ceiling in the room, a new level
await tool('ceiling'); await click(3000, 4000); await settle();
await page.click('[data-dsn="level"]'); await settle();
s = await snap();
ck(s.levels >= 2 && /added at/.test(await status()), 'New level: one above the highest, drawn on at once (' + s.levels + ' levels; ' + (await status()) + ')');
await page.selectOption('[data-dsnlevel]', { index: 0 }); await settle();
// B7: column, stair, ramp, railing, curtain wall, grid
const view = () => page.evaluate(() => { const D = window.__a3dDesign(); D.pv.cx = 6000; D.pv.cy = 4000; D.pv.scale = 0.035; D.pv.render(); });
await view();
await tool('column'); await click(2000, 2000); await settle();
s = await snap();
ck(s.columns === 1, 'Column: one click, one column (' + s.columns + ')');
await tool('stair'); await click(8000, 1500); await click(8000, 6000); await settle();
const st = await status();
ck(/Straight stair placed/.test(st), 'Stair: where it starts and the way up (' + st + ')');
await view(); await tool('ramp'); await click(14000, 1000); await click(14000, 7000); await settle();
const rp = await status();
ck(/Ramp placed/.test(rp), 'Ramp: where it starts and the way up (' + rp + ')');
await tool('railing'); await click(16000, 0); await click(16000, 4000); await page.keyboard.press('Enter'); await settle();
const rl = await status();
ck(/Railing placed/.test(rl), 'Railing: its points, Enter ends it (' + rl + ')');
await tool('curtain'); await click(0, 10000); await click(12000, 10000); await settle();
s = await snap();
ck(s.curtains === 1, 'Curtain wall: two clicks, one curtain system (' + s.curtains + ')');
await tool('grid'); await click(-2000, -2000); await click(-2000, 10000); await settle();
await click(-3000, -1000); await click(14000, -1000); await settle();
s = await snap();
ck(s.grids === 2, 'Grid: two axes, tagged in turn (' + s.grids + ')');
// all of it is the project's building, drawn in the model, each element once
await page.waitForTimeout(1500);
const b = await bld();
const cls = await page.evaluate(() => { const L = {}; for (const o of window.__a3dBuilding.state ? [] : []) L[o] = 1; return 0; });
ck(b.rev >= 12 && b.objs >= 10 && b.dups === 0, 'every change is the project\'s building, drawn in the model, each element once (' + JSON.stringify({ rev: b.rev, objs: b.objs, walls: b.walls }) + ')');
// B9: the schedules in the side panel, from BimCraft's own (doors, windows, walls by type, rooms), each as CSV
const sch = await page.evaluate(() => [...document.querySelectorAll('.a3d-design .a3d-dsn-sched summary')].map((x) => x.textContent.trim()));
ck(sch.length === 4 && sch.some((x) => /^Walls by type \d+/.test(x)) && sch.some((x) => /^Rooms/.test(x)), 'the schedules in Design: ' + sch.join('; '));
const dlc = page.waitForEvent('download', { timeout: 30000 });
await page.evaluate(() => document.querySelector('.a3d-design [data-dsn="csv-walls"]').click());
const csv = fs.readFileSync(await (await dlc).path(), 'utf8');
ck(/walls\.csv$/.test((await dlc).suggestedFilename()) && csv.split('\n').length >= 3, 'Walls by type as CSV (' + csv.split('\n')[0].slice(0, 120) + ')');
// B8: a wall type of one's own: its layers, saved in the building as a type, then drawn
await page.evaluate(() => { const d = document.querySelector('.a3d-design .a3d-dsn-newtype'); d.open = true; d.querySelector('[data-dsnnt="name"]').value = 'Brick cavity'; });
await page.evaluate(() => document.querySelector('.a3d-design [data-dsn="walltype"]').click());
await settle();
const wt = await page.evaluate(() => ({ opt: [...document.querySelectorAll('[data-dsntype="wall"] option')].map((o) => o.value), cur: window.__a3dDesign().wallType, st: document.querySelector('.a3d-design .a3d-rvw-status').textContent }));
ck(wt.opt.includes('wall-brick-cavity') && wt.cur === 'wall-brick-cavity', 'New wall type: saved in the building, chosen in the bar (' + wt.st + ')');
await view(); await tool('wall'); await click(-1000, 9000); await click(5000, 9000); await page.keyboard.press('Enter'); await settle();
const wt2 = await snap();
ck(wt2.types.includes('wall-brick-cavity'), 'a wall drawn with it (' + wt2.types.filter((x) => /brick-cavity/.test(x)).length + ')');
// Design's plan shows them: the column, stair, ramp, railing and curtain wall cut or below, the grid with its bubbles
await page.waitForTimeout(1200);
const sc = await page.evaluate(() => { const s = window.__a3dDesign().pv.scene; return { cut: (s.cut || []).length, below: (s.below || []).length, grids: (s.grids || []).length }; });
ck(sc.cut + sc.below >= 4 && sc.grids === 2, 'Design\'s plan draws the level\'s other elements and the grids (' + JSON.stringify(sc) + ')');
// the app's Undo takes the grid back
await page.click('[data-dsn="undo"]'); await page.waitForTimeout(1500);
ck(!(await snap()).types.includes('wall-brick-cavity'), 'Undo takes the last change back (the brick cavity wall)');
if (shots) await page.screenshot({ path: path.join(shots, 'b2-tools-' + mode + '.png') });
// B5, B6: the drawing set as pages of the app's Presentation, each sheet's drawing on an A1 page; a second run replaces them
await page.click('[data-dsn="pages"]');
await page.waitForFunction(() => /pages of the Presentation|could not be made/.test(document.querySelector('.a3d-design .a3d-rvw-status').textContent), null, { timeout: 120000 });
let pg = (await bld()).pages;
ck(pg.length >= 3 && pg.every((x) => x.img === 1 && x.page === 'iso-A1'), 'Sheets to pages: ' + pg.length + ' A1 pages, each the sheet\'s drawing (' + JSON.stringify(pg) + ')');
const n1 = pg.length;
await page.click('[data-dsn="pages"]');
await page.waitForFunction(() => /made before replaced|could not be made/.test(document.querySelector('.a3d-design .a3d-rvw-status').textContent), null, { timeout: 120000 });
pg = (await bld()).pages;
ck(pg.length === n1, 'a second run replaces the pages, not adds to them (' + pg.length + ')');
if (shots) {
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
  await page.click('#a3d-rail .a3d-railbtn[data-tab="presentation"]'); await page.waitForTimeout(800);
  await page.locator('[data-prpitem]').filter({ hasText: 'A-101' }).first().click().catch(() => {});
  await page.waitForTimeout(2000);
  await page.screenshot({ path: path.join(shots, 'b6-page-' + mode + '.png') });
}
ck(errs.length === 0, 'no page or console errors' + (errs.length ? ': ' + errs.slice(0, 8).join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
