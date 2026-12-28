/* bim_phase349c_ws_ribbon_check.mjs -- V349e's browser check: workspaces as ribbon tabs (ui/ws-ribbon.js): one tab per workspace, the chosen one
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
  await page.waitForFunction(() => window.__acad3dV349e && window.__a3dSplit && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
  await page.waitForSelector('#a3d-pagetabs [data-pt]', { timeout: 20000 });
};
const pt = async (id) => { await page.click('#a3d-pagetabs [data-pt="' + id + '"]'); await page.waitForTimeout(700); };
const ptOn = () => page.evaluate(() => (document.querySelector('#a3d-pagetabs .a3d-pt.on') || { getAttribute: () => '' }).getAttribute('data-pt'));
const viewOn = () => page.evaluate(() => (document.querySelector('#a3d-ribbon .a3d-vt.on[data-ribview]:not([data-ribview="split"])') || { getAttribute: () => '' }).getAttribute('data-ribview'));
const probe = process.argv.includes('--probe');
console.log('V349e check, Chromium ' + browser.version());
await boot();

// 1. the page tabs, before the layout tabs, Model on
const t1 = await page.evaluate(() => ({ ids: [...document.querySelectorAll('#a3d-pagetabs [data-pt]')].map((b) => b.getAttribute('data-pt')),
  before: document.getElementById('a3d-pagetabs').nextElementSibling.id }));
ck(JSON.stringify(t1.ids) === JSON.stringify(['model', 'sheets', 'schedules', 'takeoff', 'markup']) && t1.before === 'a3d-laytabs', 'five page tabs before the layout tabs (' + t1.ids + ')');
ck(await ptOn() === 'model', 'Model is on');

// 2. Sheets opens a sheet; Schedules a schedule; Model the model again
await pt('sheets');
/* AMENDED FOR V390: a sheet opens on the sheet screen */
ck(await ptOn() === 'sheets' && await page.evaluate(() => !!window.__a3dClbState().open), 'Sheets opens the project\'s sheet');
await pt('schedules');
ck(await ptOn() === 'schedules' && await page.evaluate(() => document.getElementById('a3d-schedwrap').classList.contains('open')), 'Schedules opens a schedule');
await pt('model');
ck(await ptOn() === 'model' && await page.evaluate(() => !document.getElementById('a3d-schedwrap').classList.contains('open')), 'Model goes back to the model');

// 3. Takeoff opens the Quantities view
await pt('takeoff');
ck(await viewOn() === 'quantities' && await ptOn() === 'takeoff', 'Takeoff opens the Quantities view (' + await viewOn() + ')');

// 4. no Split beside the model alone; Split beside the 2D drawing: the model left, the drawing right
await page.click('#a3d-ribbon [data-ribview="own"]'); await page.waitForTimeout(600);
ck(!(await page.$('#a3d-ribbon [data-ribview="split"]')), 'no Split with the model alone');
await page.click('#a3d-ribbon [data-ribview="drawing"]');
await page.waitForFunction(() => window.__a3dCraftDock().id === 'cad', null, { timeout: 90000 });
await page.click('#a3d-ribbon [data-ribview="split"]'); await page.waitForTimeout(800);
const s4 = await page.evaluate(() => {
  const vp = document.getElementById('a3d-canvas').parentElement.getBoundingClientRect(), f = document.querySelector('.a3d-kca').getBoundingClientRect(),
    c = document.getElementById('a3d-canvas');
  return { on: window.__a3dSplit(), vpL: Math.round(vp.left), vpW: Math.round(vp.width), fL: Math.round(f.left), fW: Math.round(f.width), cw: c.clientWidth,
    pressed: document.querySelector('#a3d-ribbon [data-ribview="split"]').getAttribute('aria-pressed') };
});
if (probe) { console.log(JSON.stringify(s4)); await page.screenshot({ path: process.env.SHOT || '/tmp/349e.png' }); }
ck(s4.on && s4.pressed === 'true', 'Split turns on');
ck(Math.abs(s4.fL - (s4.vpL + s4.vpW)) <= 2 && Math.abs(s4.fW - s4.vpW) <= 2, 'the drawing takes the right half, the model the left (' + JSON.stringify(s4) + ')');
ck(Math.abs(s4.cw - s4.vpW) <= 2, 'the model is drawn in its half');

// 5. the model view alone ends the split
await page.click('#a3d-ribbon [data-ribview="own"]'); await page.waitForTimeout(700);
const s5 = await page.evaluate(() => ({ on: window.__a3dSplit(), cls: document.body.classList.contains('a3d-split'), m: getComputedStyle(document.getElementById('a3d-canvas').parentElement).marginRight }));
ck(!s5.on && !s5.cls && s5.m === '0px', 'Project model alone ends the split (' + JSON.stringify(s5) + ')');

ck(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
