/* bim_phase349a_home_check.mjs -- V349a's browser check: the Home page (ui/home.js) in place of the Start page: the rail,
   the greeting, quick actions, a card per workspace with its chips, help, recent projects, this project, folding kept.
     node tests/e2e/bim_phase349a_home_check.mjs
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
  await page.waitForFunction(() => window.__acad3dV349a && window.__a3dHome && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
  await page.waitForSelector('#acad-doctabs [data-dt="start"]', { timeout: 20000 });
};
const home = async () => { await page.click('#acad-doctabs [data-dt="start"]'); await page.waitForSelector('#acad-start.show .hm'); };
const shown = () => page.evaluate(() => document.getElementById('acad-start').classList.contains('show'));
console.log('V349a check, Chromium ' + browser.version());
await boot();
await home();

// 1. the frame: rail, greeting, date, the way to the drawing space
const f = await page.evaluate(() => {
  const s = document.getElementById('acad-start');
  return { rail: [...s.querySelectorAll('.hm-rail .hm-nav')].map((b) => b.textContent.trim()), h1: s.querySelector('h1').textContent,
    date: s.querySelector('.hm-date').textContent, go: s.querySelector('.hm-go').textContent, note: !!s.querySelector('.hm-note') };
});
ck(JSON.stringify(f.rail) === JSON.stringify(['Home', 'Projects', 'Find a tool', 'Help']) && f.note, 'the rail and its note (' + f.rail + ')');
ck(/^Good (morning|afternoon|evening)$/.test(f.h1) && f.date.length > 8, 'the greeting and the date (' + f.h1 + ', ' + f.date + ')');
ck(/Open the drawing space/.test(f.go), 'with a project open, the button opens the drawing space (' + f.go + ')');

// 2. quick actions and the workspace cards, with chips
const q = await page.evaluate(() => [...document.querySelectorAll('#acad-start .hm-qa')].map((b) => b.textContent.replace(/^./, '').trim()));
ck(JSON.stringify(q) === JSON.stringify(['New project', 'Open project', 'Open file']), 'three quick actions (' + q + ')');
const w = await page.evaluate(() => [...document.querySelectorAll('#acad-start .hm-wscard')].map((c) => ({ id: c.getAttribute('data-k'),
  chips: [...c.querySelectorAll('.hm-chip')].map((x) => x.textContent), text: c.querySelector('.hm-wsd').textContent })));
ck(JSON.stringify(w.map((x) => x.id)) === JSON.stringify(['site', 'build', 'model', 'price', 'issue', 'final']), 'a card per workspace (' + w.map((x) => x.id) + ')');
ck(w.every((x) => x.chips.length && x.text.length > 20), 'each card has a sentence and the work it draws on (' + w.map((x) => x.chips.join('+')) + ')');

// 3. this project and recent projects
const pj = await page.evaluate(() => ({ name: (document.querySelector('#acad-start .hm-pname') || {}).textContent,
  cards: document.querySelectorAll('#acad-start [data-hmsec="recent"] .st-card').length }));
ck(!!pj.name && pj.cards >= 1, 'This project names the open project; recent projects list it (' + pj.name + ', ' + pj.cards + ')');

// 4. a section folds, and stays folded after a reload
await page.click('#acad-start [data-home="fold"][data-k="help"]');
ck(await page.evaluate(() => document.querySelector('#acad-start [data-hmsec="help"]').classList.contains('hm-folded')), 'Help folds');
await boot(); await home();
ck(await page.evaluate(() => document.querySelector('#acad-start [data-hmsec="help"]').classList.contains('hm-folded')), 'Help is still folded after a reload');
await page.click('#acad-start [data-home="fold"][data-k="help"]');

// 5. Find a tool opens the search
await page.click('#acad-start .hm-rail [data-home="find"]');
await page.waitForTimeout(300);
ck(await page.evaluate(() => { const p = document.getElementById('a3d-cmdpal'); return !!p && p.classList.contains('show'); }), 'Find a tool opens the tool search');
await page.keyboard.press('Escape');

// 6. a workspace card chooses that workspace and opens the drawing space
await home();
await page.click('#acad-start .hm-wscard[data-k="price"]');
await page.waitForTimeout(600);
const lab = await page.evaluate(() => (document.querySelector('#a3d-ribbon [data-ribws]') || {}).textContent || '');
ck(!(await shown()) && /Report and price/.test(lab), 'the Report and price card opens the drawing space in that workspace (' + lab.trim() + ')');
await home();
ck(await page.evaluate(() => document.querySelector('#acad-start .hm-wscard[data-k="price"]').classList.contains('hm-cur')), 'its card is marked as the last used');

// 7. Open the drawing space goes back
await page.click('#acad-start .hm-go');
await page.waitForTimeout(300);
ck(!(await shown()), 'Open the drawing space leaves Home');

// 8. a phone: the rail runs across the top, the columns stack
await page.setViewportSize({ width: 390, height: 800 });
await home();
const ph = await page.evaluate(() => getComputedStyle(document.querySelector('#acad-start .hm')).flexDirection);
ck(ph === 'column', 'on a phone the page stacks (' + ph + ')');

ck(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
