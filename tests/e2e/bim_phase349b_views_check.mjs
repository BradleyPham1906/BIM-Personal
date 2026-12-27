/* bim_phase349b_views_check.mjs -- V349b's browser check: views, not apps (ui/view-tabs.js): the row under the ribbon names the
   workspace and its views, the sister apps' tabs are named by view, the browser lists each workspace with its views.
     node tests/e2e/bim_phase349b_views_check.mjs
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
  await page.waitForFunction(() => window.__acad3dV349b && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
  await page.waitForSelector('#a3d-ribbon .a3d-vtabs', { timeout: 20000 });
};
const row = () => page.evaluate(() => ({ ws: (document.querySelector('#a3d-ribbon .a3d-vt-ws') || {}).textContent,
  views: [...document.querySelectorAll('#a3d-ribbon .a3d-vt:not(.a3d-vt-split)')].map((b) => b.getAttribute('data-ribview')),
  on: (document.querySelector('#a3d-ribbon .a3d-vt.on:not(.a3d-vt-split)') || { getAttribute: () => null }).getAttribute('data-ribview'),
  note: (document.querySelector('#a3d-ribbon .a3d-vt-note') || {}).textContent || '' }));
const ribTab = () => page.evaluate(() => (document.querySelector('#a3d-ribbon .a3d-rib-tab.on') || { getAttribute: () => null }).getAttribute('data-ribtab'));
console.log('V349b check, Chromium ' + browser.version());
await boot();

// 1. the row: All tools, every view, the model on screen
let r = await row();
ck(r.ws === 'All tools' && r.views.length === 9 && r.on === 'own', 'the row names the workspace and lists every view, the model on screen (' + r.ws + ': ' + r.views + ', on ' + r.on + ')');
const geo = await page.evaluate(() => { const a = document.getElementById('a3d-ribbon').getBoundingClientRect(), v = document.querySelector('#a3d-ribbon .a3d-vtabs').getBoundingClientRect(),
  c = document.getElementById('a3d-canvas').getBoundingClientRect(); return { rib: a.bottom, row: v.bottom, canvas: c.top }; });
ck(geo.row <= geo.rib + 1 && geo.canvas >= geo.rib - 1, 'the row sits inside the ribbon, and the drawing starts under it (' + JSON.stringify(geo) + ')');

// 2. the sister apps' ribbon tabs are named by view
const names = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#a3d-ribbon [data-ribtab]')].map((b) => [b.getAttribute('data-ribtab'), b.textContent.trim()])));
ck(names.civil === 'Civil' && names.cad === '2D drawing' && names.takeoff === 'Quantities' && names.markup === 'Sheets and markup' && names.model === '3D model' && names.detail === 'Steel',
  'the apps\' tabs are named by view (' + [names.civil, names.cad, names.takeoff, names.markup, names.model, names.detail] + ')');

// 3. a view opens its app; the row marks it, says when it loads, and the model comes back
await page.click('#a3d-ribbon [data-ribview="site"]');
await page.waitForTimeout(400);
r = await row();
ck(r.on === 'site' && (await ribTab()) === 'civil', 'Site opens the civil tab and is marked (' + r.on + ', ' + await ribTab() + ')');
ck(r.note === '' || r.note === 'Starting up...', 'while it loads, the row says so (' + (r.note || 'ready') + ')');
await page.click('#a3d-ribbon [data-ribview="own"]');
await page.waitForTimeout(400);
r = await row();
ck(r.on === 'own' && !['civil', 'cad', 'parts', 'takeoff', 'markup', 'model', 'detail'].includes(await ribTab()), 'Project model goes back to the model (' + await ribTab() + ')');

// 4. a workspace: its views only
await page.click('#a3d-ribbon [data-ribws]'); await page.waitForSelector('.a3d-wsmenu'); await page.click('.a3d-wsmenu [data-ws="issue"]'); await page.waitForTimeout(400);
r = await row();
ck(r.ws === 'Issue' && JSON.stringify(r.views) === JSON.stringify(['own', 'drawing', 'sheets']), 'Issue shows its views (' + r.views + ')');

// 5. the browser lists each workspace with its views; a leaf opens the view in its workspace
await page.evaluate(() => { const b = document.querySelector('.a3d-railbtn[data-tab="browser"]'); if (b) b.click(); });
await page.waitForTimeout(300);
const tree = await page.evaluate(() => ({ grp: !!document.querySelector('[data-a3dbgrp="workspaces"]'), leaves: document.querySelectorAll('[data-a3dbvw]').length,
  price: !!document.querySelector('[data-a3dbvw="quantities"][data-a3dbws="price"]') }));
ck(tree.grp && tree.leaves === 21 && tree.price, 'the browser has Workspaces with their views (' + tree.leaves + ' views)');
await page.click('[data-a3dbvw="quantities"][data-a3dbws="price"]');
await page.waitForTimeout(600);
r = await row();
ck(r.ws === 'Report and price' && r.on === 'quantities' && (await ribTab()) === 'ws:price', 'Report and price > Quantities opens Takeoff in that workspace (' + r.ws + ', ' + r.on + ')');

ck(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
