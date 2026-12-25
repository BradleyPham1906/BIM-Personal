/* bim_phase329_fixes_check.mjs -- V329's browser check: the duplication audit's bugs 2, 3, 4 and 6, fixed
   (docs/research/duplication-audit.md section 2): a history version keeps the building; WALL typed and Grid on the ribbon
   go to BimCraft as the ribbon's Wall does; the IFC that the BIM mode opens carries the project's latitude and longitude.
     node tests/e2e/bim_phase329_fixes_check.mjs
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
console.log('V329 check, Chromium ' + browser.version());
// a page sent again while it still loads is replaced, and the browser calls off what it was fetching: an error in its console
// that is no fault of the app's (V370 C-10). So the check waits until nothing has been fetched for a second.
let busy = 0, last = Date.now(); const step = (n) => () => { busy += n; last = Date.now(); };
page.on('request', step(1)); page.on('requestfinished', step(-1)); page.on('requestfailed', step(-1));
const quiet = async () => { const end = Date.now() + 60000; while ((busy > 0 || Date.now() - last < 1000) && Date.now() < end) await new Promise((r) => setTimeout(r, 100)); };
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV309 && window.__a3dRunCmd, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__a3dTestSetObjs([]); });
await page.waitForTimeout(1000);
const bld = () => page.evaluate(() => window.__a3dBuilding.state());

// the project's place and a building
await page.evaluate(() => { window.__a3dSetSun('lat', '51.5'); window.__a3dSetSun('lon', '-0.125'); });
const ifc = fs.readFileSync(path.join(root, 'tests/fixtures/ifc/v177_wall_ifcos.ifc'), 'utf8');
await page.evaluate((t) => window.__a3dBuilding.commit(t, 'house'), ifc);
await page.waitForFunction(() => window.__a3dBuilding.state().rev >= 1, null, { timeout: 60000 }).catch(() => {});
const b1 = await bld();
ck(b1.rev >= 1 && b1.bytes > 0, 'a building in the project (' + JSON.stringify({ rev: b1.rev, objs: b1.objs }) + ')');

// bug 2: a version of the history keeps the building
const v1 = await page.evaluate(() => { const c = window.__a3dHistCommit('with the building'); return c && c.id ? c.id : window.__a3dHistory().head; });
await page.evaluate((t) => window.__a3dBuilding.commit(t.replace("'Site'", "'Site two'"), 'house'), ifc);
await page.waitForFunction((r) => window.__a3dBuilding.state().rev > r, b1.rev, { timeout: 60000 }).catch(() => {});
await page.evaluate((id) => window.__a3dHistRestore(id), v1);
await page.waitForTimeout(800);
const b2 = await bld();
ck(b2.bytes === ifc.length && b2.name === 'house', 'restoring a version keeps its building, as it was then (' + JSON.stringify({ bytes: b2.bytes, want: ifc.length, rev: b2.rev }) + ')');

// bug 3: WALL typed goes to BimCraft's wall, as the ribbon's Wall does
await page.evaluate(() => { window.__ran = []; window.__a3dHub.on('hub.ran', (d) => window.__ran.push(d)); });
const typed = await page.evaluate(() => window.__a3dRunCmd('wall'));
await page.waitForFunction(() => window.__ran.some((d) => d.cap === 'wall'), null, { timeout: 60000 }).catch(() => {});
let ran = await page.evaluate(() => window.__ran);
const open = await page.evaluate(() => window.__a3dBimCraft.state().open);
ck(typed === true && open && ran.some((d) => d.cap === 'wall' && d.block === 'bimcraft' && d.ok), 'WALL typed opens the BIM mode and starts BimCraft\'s wall (' + JSON.stringify(ran) + ')');

// bug 6: the IFC the BIM mode opened carries the project's place in its IfcSite
// (BimCraft takes the handed-off file out of its store once it opens it, so the file is caught as it is put there)
await page.evaluate(() => { const put = IDBObjectStore.prototype.put; window.__sent = null;
  IDBObjectStore.prototype.put = function (v) { if (this.name === 'files' && v && v.file) window.__sent = v.file; return put.apply(this, arguments); }; });
await quiet();
await page.evaluate(() => window.__a3dBimCraft.send());
await page.waitForFunction(() => window.__sent, null, { timeout: 60000 }).catch(() => {});
const sent = await page.evaluate(() => window.__sent ? window.__sent.text() : null);
const site = sent && (sent.match(/^#\d+\s*=\s*IFCSITE\(.*$/m) || [''])[0];
ck(!!site && site.includes('(51,30,0,0),(0,-7,-30,0)'), 'the building sent to BIM has the site\'s latitude and longitude (' + site + ')');

await quiet();
// bug 4: Grid on the app's ribbon goes to BimCraft's grid
await page.click('#a3d-rail .a3d-railbtn[data-tab="browser"]'); await page.waitForTimeout(800);
await page.evaluate(() => { window.__ran = []; });
const grid = await page.evaluate(() => { const b = document.querySelector('#a3d-ribbon [data-ribact="bim:grid"]'); if (!b) return false; b.click(); return true; });
await page.waitForFunction(() => window.__ran.some((d) => d.cap === 'grid'), null, { timeout: 60000 }).catch(() => {});
ran = await page.evaluate(() => window.__ran);
ck(grid && ran.some((d) => d.cap === 'grid' && d.block === 'bimcraft' && d.ok), 'Grid on the app\'s ribbon starts BimCraft\'s grid (' + JSON.stringify({ grid, ran }) + ')');

ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
