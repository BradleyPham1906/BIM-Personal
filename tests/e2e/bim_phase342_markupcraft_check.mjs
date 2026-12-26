/* bim_phase342_markupcraft_check.mjs -- V342's browser check: the Markup mode (markup/markupcraft-app.js) holds
   MarkupCraft's browser edition (runtime/markupcraft-app/<version>/) as a tab of the app's ribbon after Takeoff; our plan
   goes to it by itself as a sheet for review, and Send sheet adds the plan as it is now, to compare.
     node tests/e2e/bim_phase342_markupcraft_check.mjs [shots-dir]
   Uses the Playwright and Chromium preinstalled in the container (/opt/node-tools, /opt/pw-browsers). */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const shots = process.argv[2] || '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => {
  if (q.url === '/favicon.ico') { r.writeHead(204); r.end(); return; }
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + srv.address().port;
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let pass = 0, fail = 0;
const ck = (ok, msg) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = [], away = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
page.on('request', (q) => { const u = q.url(); if (!u.startsWith(base) && !/^(data|blob|about):/.test(u)) away.push(u.slice(0, 120)); });
console.log('V342 check, Chromium ' + browser.version());
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV342 && window.__a3dRunCmd, null, { timeout: 60000 });
// our model: two 200 mm walls (4 m and 2 m, 3 m high), a 5 x 4 m slab, a column and two doors
const setModel = (wall2) => page.evaluate((w2) => {
  const box = (x0, y0, z0, x1, y1, z1) => ({ v: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
    f: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] });
  const el = (id, name, mesh, bim) => ({ id, t: 'solid', name, col: '#cccccc', pos: [0, 0, 0], mesh, bim });
  window.__a3dTestSetObjs([
    el('w1', 'Wall 1', box(0, 0, 0, 4, 3, 0.2), { type: 'wall', thickness: 0.2, height: 3, centerline: [[0, 0.1], [4, 0.1]], closed: false }),
    el('w2', 'Wall 2', box(0, 0, 0, 0.2, 3, w2), { type: 'wall', thickness: 0.2, height: 3, centerline: [[0.1, 0], [0.1, w2]], closed: false }),
    el('f1', 'Slab', box(0, -0.2, 0, 5, 0, 4), { type: 'floor', thickness: 0.2, profile: [] }),
    el('c1', 'Column', box(1, 0, 1, 1.3, 3, 1.3), { type: 'column', width: 0.3, depth: 0.3, height: 3 }),
    el('d1', 'Door 1', box(0, 0, 0, 0.9, 2.1, 0.05), { type: 'door', width: 0.9, height: 2.1 }),
    el('d2', 'Door 2', box(2, 0, 0, 2.9, 2.1, 0.05), { type: 'door', width: 0.9, height: 2.1 }),
  ]);
}, wall2);
await page.evaluate(() => window.__a3dEnter());
await setModel(2);
await page.waitForTimeout(600);
const fr = () => page.frames().find((x) => /markupcraft-app\/[0-9.]+\//.test(x.url()));
const info = () => page.evaluate(() => window.__a3dMarkupCraft.info());

const tabs0 = await page.evaluate(() => [...document.querySelectorAll('#a3d-ribbon [data-ribtab]')].map((b) => b.getAttribute('data-ribtab')));
const tabLabel = await page.evaluate(() => (document.querySelector('#a3d-ribbon [data-ribtab="markup"]') || {}).textContent);
const rail = await page.evaluate(() => getComputedStyle(document.querySelector('#a3d-rail .a3d-railbtn[data-tab="markupcraft"]')).display);
ck(tabs0.indexOf('markup') > tabs0.indexOf('takeoff') && tabs0.indexOf('takeoff') > 0 && tabLabel === 'Sheets and markup' && rail === 'none', 'Sheets and markup is a tab of the ribbon (markup, V349c) after takeoff, not a rail button (' + tabs0.join(', ') + ')');
const t0 = Date.now();
await page.click('#a3d-ribbon [data-ribtab="markup"]');
await page.waitForFunction(() => window.__a3dMarkupCraft.state().ready, null, { timeout: 90000 });
const ms = Date.now() - t0;
await page.waitForFunction(() => window.__a3dMarkupCraft.info().sheets > 0, null, { timeout: 30000 }).catch(() => {});
const i1 = await info();
const name1 = await fr().evaluate(() => (window.markupcraft.files[0] || {}).name || '');
ck(i1.files === 1 && i1.sheets === 1 && /-plan-\d{4}-\d\d-\d\d-\d{6}\.pdf$/.test(name1),
  'opened, Markup has our plan by itself, as a sheet for review (' + JSON.stringify({ ms, i1, name1 }) + ')');
const rib = await page.evaluate(() => ({ on: document.querySelector('#a3d-ribbon [data-ribtab="markup"]').classList.contains('on'),
  panels: [...document.querySelectorAll('#a3d-ribbon .a3d-rib-panel .a3d-rib-title')].map((t) => t.textContent),
  tools: document.querySelectorAll('#a3d-ribbon [data-ribmkp]').length,
  icons: document.querySelectorAll('#a3d-ribbon [data-ribmkp] i.bi').length,
  moves: [...document.querySelectorAll('#a3d-ribbon [data-ribmca]')].map((b) => b.getAttribute('data-ribmca')).join(','),
  bar: getComputedStyle(document.querySelector('.a3d-mca .a3d-mca-web')).display,
  own: getComputedStyle(document.querySelector('.a3d-mca iframe').contentDocument.querySelector('.mc-tools')).display,
  left: document.getElementById('a3d-shell').classList.contains('collapsed') }));
ck(rib.on && ['File', 'Draw', 'Revise', 'Annotate', 'Measure'].every((g) => rib.panels.includes(g)) && rib.tools >= 25 && rib.icons >= 20 &&
  rib.moves === 'send,help,settings' && rib.bar === 'none' && rib.own === 'none' && !rib.left,
  'the Markup tab is MarkupCraft\'s own toolbar with its icons; its own toolbar gives way and the app\'s left panel holds its panels (V349d) (' + JSON.stringify(rib) + ')');
const live = await page.waitForFunction(() => { const b = document.querySelector('#a3d-ribbon [data-ribmkp="tool:cloud"]'); return b && b.getAttribute('aria-disabled') !== 'true' && !b.disabled; }, null, { timeout: 10000 }).then(() => true, () => false);
ck(live, 'the ribbon follows MarkupCraft\'s toolbar: Cloud is on with a sheet open');
const pressed = await page.evaluate(() => { const b = document.querySelector('#a3d-ribbon [data-ribmkp="tool:cloud"]'); if (!b) return 'no button'; b.click();
  return new Promise((r) => setTimeout(() => r(String(window.__a3dMarkupCraft.info().tool || '')), 400)); });
ck(pressed === 'cloud', 'a tool on the ribbon (Cloud) runs in MarkupCraft (' + pressed + ')');
await fr().locator('body').press('Escape');
const geo = await page.evaluate(() => {
  const e = document.querySelector('.a3d-mca'), c = document.getElementById('a3d-canvas').parentElement, a = e.getBoundingClientRect(), b = c.getBoundingClientRect();
  return { tab: document.getElementById('a3d-shell').getAttribute('data-tab'), cls: document.body.classList.contains('a3d-mcamode'),
    fit: Math.abs(a.left - b.left) < 2 && Math.abs(a.top - b.top) < 2 && Math.abs(a.width - b.width) < 2 && Math.abs(a.height - b.height) < 2 };
});
ck(geo.tab === 'markupcraft' && geo.cls && geo.fit, 'the Markup tab opens MarkupCraft over the drawing area (' + JSON.stringify(geo) + ')');
const look = await fr().evaluate(() => ({ title: document.title, hw: localStorage.getItem('cc-hw-share') }));
ck(/World BIM Platform/.test(look.title) && look.hw === 'off', 'under the app\'s name, the hardware report off (' + JSON.stringify(look) + ')');
const ocr = [await fr().evaluate(async () => (await fetch(new URL('assets/vendor/tessdata/4.1.0/eng.traineddata.gz', location.href))).status),
  fs.readdirSync(path.join(root, new URL(fr().url()).pathname.replace(/index\.html$/, ''), 'assets/vendor/tessdata/4.1.0')).filter((f) => /traineddata/.test(f)).join(' ')];
ck(ocr[0] === 200 && ocr[1] === 'eng.traineddata.gz', 'OCR data in English only: English is served, no other language copied (' + ocr.join(', ') + ')');

// the model changed, Send sheet: the plan as it is now, a second sheet beside the first, to compare
await page.click('#a3d-ribbon [data-ribtab="arch"]');
await setModel(3);
await page.waitForTimeout(300);
await page.click('#a3d-ribbon [data-ribtab="markup"]');
await page.waitForTimeout(800);
const i2 = await info();
ck(i2.files === 1, 'shown again, nothing is sent by itself once a sheet is open (' + JSON.stringify(i2) + ')');
await page.waitForTimeout(1100);   // a new second, a new sheet name
await page.click('#a3d-ribbon [data-ribmca="send"]');
await page.waitForFunction(() => window.__a3dMarkupCraft.info().files === 2, null, { timeout: 30000 }).catch(() => {});
const i3 = await info();
const names = await fr().evaluate(() => window.markupcraft.files.map((f) => f.name));
ck(i3.files === 2 && i3.sheets === 2 && names[0] !== names[1], 'Send sheet adds our plan as it is now, a second sheet to compare (' + JSON.stringify({ i3, names }) + ')');
const ran = await page.evaluate(() => window.__a3dHub.run('markup.measure', 'markup'));
const tool = (await info()).tool;
ck(ran === true && (tool === 'measure' || tool === 'calibrate'), 'the hub runs a markup tool (Measure) in MarkupCraft; on a sheet with no scale yet it asks for one first (' + tool + ')');
await fr().locator('body').press('Escape');
const help = await page.evaluate(() => window.__a3dMarkupCraft.act('help'));
ck(help === true, 'Help on the mode\'s bar presses MarkupCraft\'s own Help');
await fr().evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); });
if (shots) await page.screenshot({ path: path.join(shots, 'v342-markup.png') });
await page.evaluate(() => window.__a3dRunCmd('markupcraft')); await page.waitForTimeout(400);
const left = await page.evaluate(() => ({ open: window.__a3dMarkupCraft.state().open, shown: getComputedStyle(document.querySelector('.a3d-mca')).display }));
ck(!left.open && left.shown === 'none', 'the MARKUP command leaves the mode, its session kept (' + JSON.stringify(left) + ')');
await page.click('#a3d-ribbon [data-ribtab="takeoff"]');
await page.waitForFunction(() => window.__a3dTakeoffCraft.state().ready, null, { timeout: 90000 }).catch(() => {});
await page.click('#a3d-ribbon [data-ribtab="markup"]'); await page.waitForTimeout(400);
const sw = await page.evaluate(() => ({ takeoff: window.__a3dTakeoffCraft.state().open, markup: window.__a3dMarkupCraft.state().open, files: window.__a3dMarkupCraft.info().files }));
ck(!sw.takeoff && sw.markup && sw.files === 2, 'Markup\'s tab goes from Takeoff straight to Markup, its sheets kept (' + JSON.stringify(sw) + ')');
ck(away.length === 0, 'nothing left the site (' + away.slice(0, 3).join(' | ') + ')');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
