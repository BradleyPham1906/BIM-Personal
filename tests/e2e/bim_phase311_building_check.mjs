/* bim_phase311_building_check.mjs -- V311's browser check, B1 of docs/research/plan-bim-mode.md: the building as BimCraft's
   IFC model in the project (bim/bim-model.js), driven through the page as a person would.
     node tests/e2e/bim_phase311_building_check.mjs [screenshot dir]
   Uses the Playwright and Chromium preinstalled in the container (/opt/node-tools, /opt/pw-browsers). Over http only:
   the BIM mode (its second half) is ES modules. */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const shots = process.argv[2] || '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + srv.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let pass = 0, fail = 0;
const ck = (ok, msg) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
console.log('V311 check, Chromium ' + browser.version());
const boot = async () => { await page.waitForFunction(() => window.__acad3dV311 && window.__a3dRunCmd, null, { timeout: 60000 }); await page.evaluate(() => window.__a3dEnter()); };
await page.goto(base + '/canvas_v10.html');
await boot();
await page.evaluate(() => { window.__a3dTestSetObjs([]); localStorage.setItem('cc-workspace', 'standard'); });   // the sync steps use BimCraft's standard workspace
const bld = () => page.evaluate(() => window.__a3dBuilding.state());
ck((await bld()).rev === 0, 'a new project has no building yet');

// Design: walls drawn by clicks on BimCraft's plan; each one kept as the project's building and drawn in the model
await page.evaluate(() => window.__a3dRunCmd('design'));
await page.waitForFunction(() => window.__a3dDesign().ed && document.querySelector('.a3d-design [data-dsntool="wall"].on'), null, { timeout: 60000 });
ck(await page.locator('[data-dsn="send"]').count() === 0, 'Design has no Send to model: the building is in the model as it is drawn');
await page.evaluate(() => { const D = window.__a3dDesign(); D.pv.cx = 5000; D.pv.cy = 3500; D.pv.scale = 0.06; D.pv.render(); });
const at = (x, y) => page.evaluate(([x, y]) => { const D = window.__a3dDesign(), s = D.pv.toScreen([x, y]), r = D.pv.canvas.getBoundingClientRect(); return { x: r.left + s.x, y: r.top + s.y }; }, [x, y]);
const click = async (x, y) => { const p = await at(x, y); await page.mouse.click(p.x, p.y); await page.waitForTimeout(150); };
for (const [x, y] of [[0, 0], [10000, 0], [10000, 7000], [0, 7000], [0, 0]]) await click(x, y);
await page.keyboard.press('Enter');
await page.waitForFunction(() => window.__a3dBuilding.state().walls >= 4, null, { timeout: 60000 }).catch(() => {});
let b = await bld();
const w = b.box ? [b.box[1][0] - b.box[0][0], b.box[1][2] - b.box[0][2]] : [0, 0];
ck(b.rev >= 1 && b.walls >= 4 && b.guids === b.objs && b.locked, 'four walls kept as the project\'s building and drawn in the model, each with its GlobalId, locked (' + JSON.stringify({ rev: b.rev, objs: b.objs, walls: b.walls }) + ')');
ck(Math.abs(w[0] - 10.3) < 0.35 && Math.abs(w[1] - 7.3) < 0.35 && b.box[0][1] > -0.05, 'where Design drew them: a 10 x 7 m ring of 300 mm walls, standing on the ground (' + JSON.stringify(b.box && b.box.map((p) => p.map((v) => +v.toFixed(2)))) + ')');
const rev1 = b.rev, walls1 = b.walls;
// a door: one more change, one more step
await page.click('[data-dsntool="door"]'); await click(2500, 40);
await page.waitForFunction((r) => window.__a3dBuilding.state().rev > r, rev1, { timeout: 60000 }).catch(() => {});
b = await bld();
ck(b.rev === rev1 + 1 && b.objs > walls1, 'a door: one more revision, and it is in the model (' + JSON.stringify({ rev: b.rev, objs: b.objs }) + ')');
if (shots) await page.screenshot({ path: path.join(shots, 'b1-design.png') });
// the app's Undo takes the door back, building and model together; Redo puts it back
const objs2 = b.objs;
await page.click('[data-dsn="undo"]');
await page.waitForFunction((r) => window.__a3dBuilding.state().rev === r, rev1, { timeout: 30000 }).catch(() => {});
const u = await bld();
await page.waitForTimeout(800);
const plan = await page.evaluate(() => { const D = window.__a3dDesign(), s = D.C.modelOps.snapshotModel(D.ed); return { doors: s.openings.length, rev: D.rev }; });
ck(u.rev === rev1 && u.objs < objs2 && plan.doors === 0 && plan.rev === rev1, 'Undo takes the door back: the building, the model and Design\'s plan (' + JSON.stringify({ rev: u.rev, objs: u.objs, plan }) + ')');
await page.click('[data-dsn="redo"]');
await page.waitForFunction((r) => window.__a3dBuilding.state().rev === r, rev1 + 1, { timeout: 30000 }).catch(() => {});
ck((await bld()).objs === objs2, 'Redo puts it back');
await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
await page.waitForTimeout(2500);   // the project is saved a moment after a change

// the building is part of the project: a reload brings it back, in the model and in Design
await page.reload();
await boot();
await page.waitForTimeout(1500);
const r1 = await bld();
ck(r1.rev === rev1 + 1 && r1.objs === objs2, 'after a reload the building is still the project\'s, drawn as it was (' + JSON.stringify({ rev: r1.rev, objs: r1.objs }) + ')');
await page.evaluate(() => window.__a3dRunCmd('design'));
await page.waitForFunction(() => window.__a3dDesign().ed, null, { timeout: 60000 });
await page.waitForTimeout(500);
const p1 = await page.evaluate(() => { const D = window.__a3dDesign(), s = D.C.modelOps.snapshotModel(D.ed); return { walls: s.walls.length, doors: s.openings.length }; });
ck(p1.walls >= 4 && p1.doors === 1, 'Design opens the project\'s building, not a new one (' + JSON.stringify(p1) + ')');
await page.keyboard.press('Escape'); await page.keyboard.press('Escape');

// V315: the BIM mode keeps to the building by itself: shown, it has the building (no Load pressed); left, its edit is the
// building (no Apply pressed); shown again after Design changed it, it has the change
await page.click('#a3d-rail .a3d-railbtn[data-tab="bimcraft"]');
await page.waitForFunction(() => /is open in BIM|could not be loaded/.test(document.querySelector('.a3d-bca .a3d-rvw-status').textContent), null, { timeout: 120000 });
const fr = () => page.frames().find((x) => /bimcraft-app\/0\.11\.0\//.test(x.url()));
await fr().waitForSelector('[data-save]', { state: 'attached', timeout: 60000 });
await page.waitForTimeout(3000);
const m = await fr().evaluate(() => (window.bimcraftModels ? window.bimcraftModels.list() : []).map((x) => x.name));
const tools = await fr().evaluate(() => ['bimcraftClash', 'bimcraftIssues', 'bimcraftAudit', 'bimcraftMepCalc', 'bimcraftDaylight', 'bimcraftAnalysis'].filter((k) => !!window[k]));
ck(m.length === 1 && /\.ifc$/.test(m[0]) && (await page.evaluate(() => window.__a3dBimCraft.state().rev)) === (await bld()).rev, 'the BIM mode opens on the project\'s building by itself (' + m.join(', ') + ')');
ck(tools.length === 6, 'with its clash, issues, audit, MEP, daylight and analysis tools on that building (energy loads with its panel) (' + tools.join(', ') + ')');
await fr().getByRole('button', { name: 'Plan', exact: true }).first().click().catch(() => {});
await page.waitForTimeout(800);
await fr().locator('[data-mtool][title^="Draw walls"]').click();
const c = await page.evaluate(() => { const f = document.querySelector('.a3d-bca-frame').getBoundingClientRect(), r = document.querySelector('.a3d-bca-frame').contentDocument.querySelector('canvas.is-drawing').getBoundingClientRect();
  return { x0: f.x + r.x + r.width * 0.58, x1: f.x + r.x + r.width * 0.9, y: f.y + r.y + r.height * 0.8 }; });
await page.mouse.click(c.x0, c.y); await page.waitForTimeout(250); await page.mouse.click(c.x1, c.y); await page.waitForTimeout(250);
await page.keyboard.press('Escape'); await page.waitForTimeout(800);
const before = await bld();
await page.click('#a3d-rail .a3d-railbtn[data-tab="layers"]');   // leaving applies
await page.waitForFunction((r) => window.__a3dBuilding.state().rev > r, before.rev, { timeout: 120000 }).catch(() => {});
const after = await bld();
ck(after.rev === before.rev + 1 && after.walls > before.walls, 'leaving the BIM mode applies its edit to the building by itself: one more wall, one more revision (' + JSON.stringify({ before: before.walls, after: after.walls, rev: after.rev }) + ')');
await page.evaluate(() => window.__a3dRunCmd('design'));
await page.waitForFunction(() => window.__a3dDesign().ed, null, { timeout: 60000 });
await page.waitForTimeout(800);
const p2 = await page.evaluate(() => { const D = window.__a3dDesign(), s = D.C.modelOps.snapshotModel(D.ed); return { walls: s.walls.length, rev: D.rev }; });
ck(p2.walls > p1.walls && p2.rev === after.rev, 'Design follows: it shows the wall the BIM mode added (' + JSON.stringify(p2) + ')');
// a change in Design, then the BIM mode again: it loads the changed building by itself
await page.click('[data-dsntool="door"]');
const dw = await page.evaluate(() => { const D = window.__a3dDesign(), s = D.C.modelOps.snapshotModel(D.ed), w = s.walls[0]; return { a: w.a, b: w.b }; });
await click((dw.a[0] + dw.b[0]) / 2, (dw.a[1] + dw.b[1]) / 2);
await page.waitForTimeout(1500);
const r3 = (await bld()).rev;
await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
await page.click('#a3d-rail .a3d-railbtn[data-tab="bimcraft"]');
await page.waitForFunction((r) => window.__a3dBimCraft.state().rev === r && window.__a3dBimCraft.state().ready, r3, { timeout: 120000 }).catch(() => {});
await fr().waitForSelector('[data-save]', { state: 'attached', timeout: 60000 }).catch(() => {});
ck(r3 === after.rev + 1 && (await page.evaluate(() => window.__a3dBimCraft.state().rev)) === r3, 'shown again after Design changed the building, the BIM mode has the change (revision ' + r3 + ')');
if (shots) await page.screenshot({ path: path.join(shots, 'b1-after-bim.png') });
await page.click('#a3d-rail .a3d-railbtn[data-tab="layers"]');
// one building, not copies: the elements in the model are the building's, once each
const dup = (await bld()).dups;
ck(dup === 0, 'each element of the building is in the model once');
ck(errs.length === 0, 'no page or console errors' + (errs.length ? ': ' + errs.slice(0, 8).join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
