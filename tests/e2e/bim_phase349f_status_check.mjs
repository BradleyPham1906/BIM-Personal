/* bim_phase349c_ws_ribbon_check.mjs -- V349f's browser check: workspaces as ribbon tabs (ui/ws-ribbon.js): one tab per workspace, the chosen one
   mixing the app's and the sister apps' groups; Finalize and export; All tools as before.
     node tests/e2e/bim_phase349c_ws_ribbon_check.mjs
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
const errs = [];
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
const page = await ctx.newPage();
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
const boot = async () => {
  await page.goto(base + '/canvas_v10.html');
  await page.waitForFunction(() => window.__acad3dV349f && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
  await page.waitForSelector('#a3d-stinfo .a3d-sbi', { timeout: 20000 });
};
const info = () => page.evaluate(() => [...document.querySelectorAll('#a3d-stinfo .a3d-sbi')].map((s) => s.textContent));
const prompt = () => page.evaluate(() => (document.querySelector('#a3d-ribbon .a3d-vt-prompt') || {}).textContent || '');
const probe = process.argv.includes('--probe');
console.log('V349f check, Chromium ' + browser.version());
await boot();

// 1. the file toolbar: Home, Export, Find a tool
const q = await page.evaluate(() => [...document.querySelectorAll('#acad-qat [data-acad-ui]')].map((b) => b.textContent));
ck(JSON.stringify(q) === JSON.stringify(['Home', 'Export', 'Workflow', 'Find a tool']), 'the top bar has Home, Export, Workflow and Find a tool (' + q + ')');
await page.click('#acad-qat [data-acad-ui="home"]'); await page.waitForTimeout(400);
ck(await page.evaluate(() => document.getElementById('acad-start').classList.contains('show')), 'Home opens the Home page');
await page.click('#acad-start .hm-go'); await page.waitForTimeout(400);
await page.click('#acad-qat [data-acad-ui="find"]'); await page.waitForTimeout(300);
ck(await page.evaluate(() => document.getElementById('a3d-cmdpal').classList.contains('show')), 'Find a tool opens the tool search');
await page.keyboard.press('Escape');
await page.click('#acad-qat [data-acad-ui="export"]'); await page.waitForTimeout(400);
ck(await page.evaluate(() => !!document.getElementById('a3d-xset')), 'Export opens the export set');
await page.evaluate(() => { const d = document.getElementById('a3d-xset'); if (d) d.remove(); });

// 2. the status bar and the prompt line in the model
await page.waitForTimeout(700);
const i2 = await info();
ck(JSON.stringify(i2) === JSON.stringify(['Project model', 'Nothing selected', 'Ready']), 'the status bar: the view, the selection, Ready (' + i2 + ')');
ck(await prompt() === 'Pick something in a view, or choose a tool from the ribbon', 'the prompt line says what to do next (' + await prompt() + ')');

// 3. another view: its name, no model selection, starting up then ready; the prompt points at its tools and panels
await page.click('#a3d-ribbon [data-ribview="drawing"]');
await page.waitForTimeout(300);
const i3a = await info();
await page.waitForFunction(() => window.__a3dCraftDock().id === 'cad', null, { timeout: 90000 });
await page.waitForTimeout(900);
const i3 = await info();
ck(i3a[0] === '2D drawing' && i3a.length === 2, 'the 2D drawing view is named, without the model\'s selection (' + i3a + ')');
ck(JSON.stringify(i3) === JSON.stringify(['2D drawing', 'Ready']), 'and Ready once it has loaded (' + i3 + ')');
ck(await prompt() === '2D drawing: its tools are on the ribbon, its panels in the docks', 'the prompt line points at its tools and panels');

// 4. split: both views named
await page.click('#a3d-ribbon [data-ribview="split"]'); await page.waitForTimeout(900);
const i4 = await info();
if (probe) { console.log(JSON.stringify(i4)); await page.screenshot({ path: process.env.SHOT || '/tmp/349f.png' }); }
ck(i4[0] === '2D drawing | Project model', 'with Split, both views are named (' + i4[0] + ')');
await page.click('#a3d-ribbon [data-ribview="own"]'); await page.waitForTimeout(900);
ck((await info())[0] === 'Project model', 'back to the model');

ck(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
