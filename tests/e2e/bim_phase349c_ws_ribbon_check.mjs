/* bim_phase349c_ws_ribbon_check.mjs -- V349c's browser check: workspaces as ribbon tabs (ui/ws-ribbon.js): one tab per workspace, the chosen one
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
  await page.waitForFunction(() => window.__acad3dV349c && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
  await page.waitForSelector('#a3d-ribbon [data-ribws]', { timeout: 20000 });
};
const tabs = () => page.evaluate(() => [...document.querySelectorAll('#a3d-ribbon [data-ribtab]')].map((b) => b.getAttribute('data-ribtab')));
const onTab = () => page.evaluate(() => (document.querySelector('#a3d-ribbon .a3d-rib-tab.on') || { getAttribute: () => null }).getAttribute('data-ribtab'));
const titles = () => page.evaluate(() => [...document.querySelectorAll('#a3d-ribbon .a3d-rib-title')].map((t) => t.textContent));
const choose = async (id) => { await page.click('#a3d-ribbon [data-ribws]'); await page.waitForSelector('.a3d-wsmenu'); await page.click('.a3d-wsmenu [data-ws="' + id + '"]'); await page.waitForTimeout(600); };
console.log('V349c check, Chromium ' + browser.version());
await boot();
const all = await tabs();
ck(all.length >= 16 && !all.some((t) => t.startsWith('ws:')), 'All tools: the separate tabs as before (' + all.length + ')');

// 1. a workspace: one tab per workspace, Finalize and export among them, the chosen one on
await choose('price');
const t1 = await tabs();
ck(JSON.stringify(t1) === JSON.stringify(['ws:site', 'ws:build', 'ws:model', 'ws:price', 'ws:issue', 'ws:final']) && (await onTab()) === 'ws:price', 'in a workspace the tabs are the workspaces (' + t1 + ', on ' + await onTab() + ')');

// 2. its panels mix the app's and the sister apps' groups, named by view
const p1 = await titles();
ck(p1.some((t) => t.startsWith('Quantities: ')) && p1.some((t) => !t.includes(': ')), 'Report and price mixes the app\'s groups and Quantities\' (' + p1.slice(0, 8).join(' | ') + ')');
ck(!p1.some((t) => /: (File|Edit)$/.test(t)), 'the sister apps\' File and Edit menus are left out');

// 3. a sister app's tool runs: its view opens
await page.waitForTimeout(3000);   /* the apps that load say so once, and the ribbon is drawn again */
const tool = await page.$('#a3d-ribbon [data-ribcraft^="takeoff|"]:not([aria-disabled="true"])');
ck(!!tool, 'Quantities\' tools are in the tab');
if (tool) {
  const drop = await tool.evaluateHandle((b) => { const p = b.closest('.a3d-rib-collapsed'); return p ? p.querySelector('[data-ribdrop]') : null; });
  if (await drop.evaluate((d) => !!d)) await drop.asElement().click();   /* a collapsed group opens first, as a person would */
  await tool.click(); await page.waitForTimeout(800);
}
ck(await page.evaluate(() => (document.querySelector('#a3d-ribbon .a3d-vt.on') || {}).getAttribute?.('data-ribview')) === 'quantities', 'pressing one shows the Quantities view');

// 4. another workspace's tab switches the workspace; Finalize and export holds every app's export
await page.click('#a3d-ribbon [data-ribtab="ws:final"]');
await page.waitForTimeout(800);
const p2 = await titles();
const views = new Set(p2.filter((t) => t.includes(': ')).map((t) => t.split(': ')[0]));
ck((await onTab()) === 'ws:final' && p2.includes('Export') && views.size >= 5, 'Finalize and export: the app\'s Export and ' + views.size + ' apps\' exports (' + [...views].join(', ') + ')');
ck(await page.evaluate(() => (document.querySelector('#a3d-ribbon [data-ribws]') || {}).textContent.includes('Finalize and export')), 'the workspace button follows the tab');

// 5. Home has its card; All tools brings the tabs back
await page.click('#acad-doctabs [data-dt="start"]'); await page.waitForSelector('#acad-start.show .hm');
ck(await page.evaluate(() => !!document.querySelector('#acad-start .hm-wscard[data-k="final"]')), 'Home has a Finalize and export card');
await page.click('#acad-start .hm-go'); await page.waitForTimeout(300);
await choose('all');
ck((await tabs()).length === all.length, 'All tools brings the separate tabs back');

ck(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
