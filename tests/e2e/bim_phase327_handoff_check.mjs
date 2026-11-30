/* bim_phase327_handoff_check.mjs -- V327's browser check: the hub hands the app's building tools to BimCraft (hub/hub.js,
   the owner's D2): Wall on the app's ribbon opens the BIM mode and starts BimCraft's Wall; a site tool stays the app's.
     node tests/e2e/bim_phase327_handoff_check.mjs
   Uses the Playwright and Chromium preinstalled in the container (/opt/node-tools, /opt/pw-browsers). */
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
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
console.log('V327 check, Chromium ' + browser.version());
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV309 && window.__a3dRunCmd, null, { timeout: 60000 });
await page.evaluate(() => { try { localStorage.removeItem('a3dUserInterface'); localStorage.removeItem('a3dDockSplit'); } catch (e) {} window.__a3dEnter(); window.__a3dTestSetObjs([]); });
await page.waitForTimeout(1200);
const box = (s) => page.evaluate((q) => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom), d: getComputedStyle(e).display }; }, s);


const walk0 = await page.evaluate(() => !!window.__a3dBimCraft && window.__a3dBimCraft.state().open);
await page.click('#a3d-ribbon [data-ribtab="arch"]').catch(() => {});
await page.evaluate(() => { window.__hubRan = []; });
await page.click('#a3d-ribbon [data-ribact="bim:wall"]');
await page.waitForFunction(() => window.__a3dBimCraft.state().ready, null, { timeout: 60000 });
const fr = () => page.frames().find((x) => /bimcraft-app\/0\.11\.0\//.test(x.url()));
await page.waitForTimeout(3000);
const st = await page.evaluate(() => ({ open: window.__a3dBimCraft.state().open, tab: document.getElementById('a3d-shell').getAttribute('data-tab') }));
const pressed = await fr().evaluate(() => { const b = document.querySelector('[data-ws-command="wall"]'); return b && (b.getAttribute('aria-pressed') === 'true' || /wall/i.test((document.querySelector('.ws-options') || {}).textContent || '')); });
ck(!walk0 && st.open && st.tab === 'bimcraft' && pressed, 'Wall on the app\'s ribbon opens the BIM mode and starts BimCraft\'s Wall (' + JSON.stringify({ st, pressed }) + ')');
await page.click('#a3d-rail .a3d-railbtn[data-tab="browser"]'); await page.waitForTimeout(800);
const usage = await page.$('#a3d-ribbon [data-ribact="bim:usage"]');
if (usage) { await usage.click(); await page.waitForTimeout(1200); await page.keyboard.press('Escape'); }
const site = await page.evaluate(() => window.__a3dBimCraft.state().open);
ck(!!usage && site === false, 'back in the app\'s mode, a site tool (Usage) runs as the app\'s own and does not open the BIM mode');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
