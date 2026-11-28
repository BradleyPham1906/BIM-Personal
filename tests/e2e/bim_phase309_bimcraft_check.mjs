/* bim_phase309_bimcraft_check.mjs -- V309's browser check: BIMCRAFT (bim/bimcraft-app.js), BimCraft's whole browser edition
   (runtime/bimcraft-app/0.11.0) in a frame on the app's origin, driven through the page as a person would.
     node tests/e2e/bim_phase309_bimcraft_check.mjs [http|file] [screenshot dir]
   Uses the Playwright and Chromium preinstalled in the container (/opt/node-tools, /opt/pw-browsers). */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const mode = process.argv[2] || 'http', shots = process.argv[3] || '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + srv.address().port;
const url = mode === 'file' ? 'file://' + path.join(root, 'canvas_v10.html') : base + '/canvas_v10.html';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let pass = 0, fail = 0;
const ck = (ok, msg) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const errs = [], fails = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
page.on('response', (q) => { if (q.status() >= 400) fails.push(q.status() + ' ' + q.url().replace(base, '')); });
const away = [];   // BimCraft must reach nothing beyond the app's own site (the library rule: never fetched at run time)
page.on('request', (q) => { const u = q.url(); if (!u.startsWith(base) && !/^(data|blob|about|file):/.test(u)) away.push(u.slice(0, 120)); });
console.log('V309 check, ' + mode + ', Chromium ' + browser.version());
await page.goto(url);
await page.waitForFunction(() => window.__acad3dV309 && window.__a3dRunCmd, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__a3dTestSetObjs([]); });
const status = () => page.locator('.a3d-bca .a3d-rvw-status').textContent();

if (mode === 'file') {
  await page.evaluate(() => window.__a3dRunCmd('bimcraft'));
  ck(/web version of this app/.test(await status()) && await page.locator('.a3d-bca iframe').count() === 0, 'from a file, BIMCRAFT says it runs from the web version, and links BimCraft on its own');
  await page.click('[data-bca="close"]');
  ck(await page.locator('.a3d-bca').count() === 0, 'Close takes the panel away');
} else {
  await page.evaluate(() => window.__a3dRunCmd('bimcraft'));
  await page.waitForFunction(() => window.__a3dBimCraft.state().ready, null, { timeout: 60000 });
  const fr = () => page.frames().find((x) => /bimcraft-app\/0\.11\.0\//.test(x.url()));
  await fr().waitForSelector('[data-save]', { state: 'attached', timeout: 60000 });
  const ui = await fr().evaluate(() => ({ title: document.title, tools: document.querySelectorAll('[data-mtool]').length, buttons: document.querySelectorAll('button').length }));
  ck(/BimCraft/.test(ui.title) && ui.tools >= 10, 'BimCraft\'s whole app opens in the frame on the app\'s origin (' + JSON.stringify(ui) + ')');
  // a building drawn in BimCraft by clicks on its own plan: New building, Wall, four corners
  await fr().locator('button.bc-folder-btn[data-new]').click();
  await fr().getByRole('button', { name: 'Create' }).click();
  await fr().waitForSelector('canvas.is-drawing', { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(1500);
  await fr().locator('[data-mtool][title^="Draw walls"]').click();
  const o = await page.evaluate(() => { const r = document.querySelector('.a3d-bca-frame').getBoundingClientRect(); return { x: r.x, y: r.y }; });
  for (const [x, y] of [[700, 520], [1000, 520], [1000, 790], [700, 790], [700, 520]]) { await page.mouse.click(o.x + x, o.y + y); await page.waitForTimeout(250); }
  await page.keyboard.press('Escape'); await page.waitForTimeout(800);
  ck(await fr().evaluate(() => !document.querySelector('[data-save]').disabled), 'walls drawn by clicks on BimCraft\'s plan (' + (await fr().evaluate(() => (document.querySelector('.bc-status, [data-status]') || {}).textContent || '').catch(() => '')) + ')');
  if (shots) await page.screenshot({ path: path.join(shots, 'bimcraft-' + mode + '.png') });
  // Bring into our model: BimCraft's own Save as IFC, caught, through the app's IFC import
  await page.click('[data-bca="bring"]');
  await page.waitForFunction(() => /In our model: \d+|could not/.test(document.querySelector('.a3d-bca .a3d-rvw-status').textContent), null, { timeout: 60000 });
  const s1 = await status(), n1 = await page.evaluate(() => window.__a3dIfcEdit.list().length);
  ck(/In our model: [1-9]\d* elements from New building\.ifc/.test(s1) && n1 >= 3, 'Bring into our model: ' + s1 + ' (' + n1 + ' offered for Make editable)');
  ck(/no unsaved changes/.test(await (async () => { await page.click('[data-bca="bring"]'); return status(); })()), 'a second Bring with nothing changed says so, and brings nothing');
  // Close keeps BimCraft's session; BIMCRAFT shows it again as it was
  await page.click('[data-bca="close"]');
  ck(await page.evaluate(() => getComputedStyle(document.querySelector('.a3d-bca')).display === 'none' && !window.__a3dBimCraft.state().open), 'Close hides BimCraft and keeps its session');
  await page.evaluate(() => window.__a3dRunCmd('bimcraft'));
  ck(await fr().evaluate(() => !!document.querySelector('canvas.is-drawing') || document.querySelectorAll('[data-mtool]').length > 0), 'BIMCRAFT again shows the same session');
  // Send our model: written as IFC by the app (IfcOpenShell), handed over by BimCraft's protocol, opened there
  await page.click('[data-bca="send"]');
  await page.waitForFunction(() => /BimCraft opened|could not be sent/.test(document.querySelector('.a3d-bca .a3d-rvw-status').textContent), null, { timeout: 300000 });
  await fr().waitForSelector('[data-save]', { state: 'attached', timeout: 60000 });
  await page.waitForTimeout(4000);
  const got = await fr().evaluate(() => ({ models: (window.bimcraftModels ? window.bimcraftModels.list() : []).map((m) => m.name), said: document.body.innerText.match(/Opened [^\n]*sent from bim-personal\./) }));
  ck(/BimCraft opened bim-personal-model\.ifc/.test(await status()) && got.models.includes('bim-personal-model.ifc') && got.said, 'Send our model: the model as IFC, opened in BimCraft (' + JSON.stringify(got) + ')');
  // phone width
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(500);
  const lay = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth - window.innerWidth, frame: Math.round(document.querySelector('.a3d-bca-frame').getBoundingClientRect().height) }));
  ck(lay.scroll <= 0 && lay.frame > 400, 'on a phone BimCraft fills the screen under the bar, no sideways scroll (' + JSON.stringify(lay) + ')');
  if (shots) await page.screenshot({ path: path.join(shots, 'bimcraft-phone-' + mode + '.png') });
  await page.setViewportSize({ width: 1400, height: 900 });
  ck(away.length === 0, 'no request leaves the app\'s own site' + (away.length ? ': ' + [...new Set(away)].slice(0, 10).join(' | ') : ''));
  ck(fails.length === 0, 'no failed requests' + (fails.length ? ': ' + [...new Set(fails)].slice(0, 10).join(' | ') : ''));
}
ck(errs.length === 0, 'no page or console errors' + (errs.length ? ': ' + errs.slice(0, 8).join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
