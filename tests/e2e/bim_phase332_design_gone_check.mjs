/* bim_phase332_design_gone_check.mjs -- V332's browser check: DESIGN, the second building editor, is gone
   (docs/research/plan-building-handover.md). DESIGN typed opens the BIM mode; the project's building is still drawn into
   the model by BimCraft's core (bim/bimcraft-core.js), kept across a reload, and taken back by Undo.
     node tests/e2e/bim_phase332_design_gone_check.mjs
   Uses the Playwright and Chromium preinstalled in the container (/opt/node-tools, /opt/pw-browsers). */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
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
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
console.log('V332 check, Chromium ' + browser.version());
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV309 && window.__a3dRunCmd, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__a3dTestSetObjs([]); });
const bld = () => page.evaluate(() => window.__a3dBuilding.state());
const ifc = fs.readFileSync(path.join(root, 'tests/fixtures/ifc/v177_wall_ifcos.ifc'), 'utf8');
await page.evaluate((t) => window.__a3dBuilding.commit(t, 'house'), ifc);
await page.waitForFunction(() => window.__a3dBuilding.state().objs >= 1, null, { timeout: 90000 }).catch(() => {});
const b1 = await bld();
ck(b1.rev === 1 && b1.objs >= 1 && b1.walls >= 1, 'BimCraft\'s core draws the building into the model (' + JSON.stringify({ rev: b1.rev, objs: b1.objs }) + ')');
await page.evaluate((t) => window.__a3dBuilding.commit(t.replace("'Site'", "'Site two'"), 'house'), ifc);
await page.waitForFunction(() => window.__a3dBuilding.state().rev === 2, null, { timeout: 60000 }).catch(() => {});
await page.evaluate(() => window.__a3dRunCmd('undo'));
await page.waitForFunction(() => window.__a3dBuilding.state().rev === 1, null, { timeout: 30000 }).catch(() => {});
ck((await bld()).rev === 1, 'Undo takes the building back a revision');
await page.waitForTimeout(2500);
await page.reload();
await page.waitForFunction(() => window.__acad3dV309 && window.__a3dRunCmd, null, { timeout: 60000 });
await page.evaluate(() => window.__a3dEnter());
await page.waitForTimeout(1500);
const b2 = await bld();
ck(b2.rev === 1 && b2.bytes === ifc.length, 'after a reload the building is still the project\'s (' + JSON.stringify({ rev: b2.rev, bytes: b2.bytes }) + ')');
const hook = await page.evaluate(() => typeof window.__a3dDesign);
await page.evaluate(() => window.__a3dRunCmd('design'));
await page.waitForFunction(() => window.__a3dBimCraft.state().open, null, { timeout: 30000 }).catch(() => {});
const st = await page.evaluate(() => ({ open: window.__a3dBimCraft.state().open, design: !!document.querySelector('.a3d-design') }));
ck(hook === 'undefined' && st.open && !st.design, 'DESIGN opens the BIM mode; Design\'s own panel is gone (' + JSON.stringify(st) + ')');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
