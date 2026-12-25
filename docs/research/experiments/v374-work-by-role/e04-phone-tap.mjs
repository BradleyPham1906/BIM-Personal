/* e04-phone-tap.mjs -- V374: each sister app opened on a phone by a finger tap: how much of its page the app's own panel covers after 6 s, and how far Home runs past the right edge.
     node docs/research/experiments/v374-work-by-role/e04-phone-tap.mjs > e04-result.txt */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium, devices } = createRequire('/opt/node-tools/node_modules/')('playwright'), root = path.resolve(import.meta.dirname, '../../../..'), w = (n) => new Promise((r) => setTimeout(r, n));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
const b = await chromium.launch(), url = 'http://127.0.0.1:' + srv.address().port + '/canvas_v10.html';
async function app(t) {
  const c = await b.newContext({ ...devices['iPhone 13'] }), p = await c.newPage(); await p.goto(url); await w(2000);
  const btn = p.locator('#a3d-rail .a3d-railbtn[data-tab="' + t + '"]'); const how = await btn.evaluate((e) => { let q = e.parentElement; while (q && q.scrollWidth <= q.clientWidth + 1) q = q.parentElement; const s = q ? getComputedStyle(q).overflowX : ''; e.scrollIntoView({ inline: 'center', block: 'nearest' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, bar: q ? (q.id || q.className) + ' ' + s : 'none', inside: r.left >= 0 && r.right <= innerWidth }; });
  if (!how.inside) { await c.close(); return t + ': its button cannot be brought on the screen ' + JSON.stringify(how); }
  await p.touchscreen.tap(how.x, how.y); await w(6000);
  const r = await p.evaluate((n) => { const f = [...document.querySelectorAll('iframe')].find((x) => x.src.includes(n + '-app')); if (!f) return 'no page'; const q = f.getBoundingClientRect(); let on = 0, all = 0, over = {}; for (let x = 10; x < innerWidth; x += 20) for (let y = Math.max(0, q.top) + 10; y < Math.min(innerHeight, q.bottom); y += 20) { all++; const e = document.elementFromPoint(x, y); if (e === f) on++; else { const k = e.closest('[id]')?.id || e.className; over[k] = (over[k] || 0) + 1; } } return { seen: Math.round(on / all * 100) + ' %', over }; }, t);
  await c.close(); return t + ': ' + JSON.stringify(r);
}
async function home() { const c = await b.newContext({ ...devices['iPhone 13'] }), p = await c.newPage(); await p.goto(url); await w(2000); await p.getByText('Home', { exact: true }).first().tap(); await w(800);
  const r = await p.evaluate(() => { const m = document.querySelector('.hm'); return { screen: innerWidth, widest: Math.round(Math.max(...[...m.querySelectorAll('.hm-main *')].map((e) => e.getBoundingClientRect().right))) }; }); await c.close(); return 'Home: ' + JSON.stringify(r); }
async function around() { const c = await b.newContext({ ...devices['iPhone 13'] }), p = await c.newPage(); await p.goto(url); await w(2000);
  const bar = await p.evaluate(() => [...document.querySelectorAll('#a3d-rail .a3d-railbtn,#a3d-rail .a3d-railmore')].filter((e) => e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return (e.dataset.short || '') + ' ' + Math.round(Math.max(0, Math.min(r.right, innerWidth) - r.left) / r.width * 100) + '%'; }));
  await p.getByText('Home', { exact: true }).first().tap(); await w(800); await p.locator('.hm-wscard[data-k="price"]').tap(); await w(5000);
  const r = await p.evaluate(() => ({ takeoff: !!document.querySelector('iframe[src*="takeoffcraft-app"]'), drawerShut: document.getElementById('a3d-shell').classList.contains('collapsed') })); await c.close(); return 'The bar, how much of each button is on the screen: ' + bar.join(', ') + '\nTakeoff by Home, Report and price: ' + JSON.stringify(r); }
const L = ['bimcraft', 'civilcraft', 'cadcraft', 'partcraft', 'takeoffcraft', 'markupcraft', 'modelcraft', 'detailcraft'];
for (const t of [...await Promise.all(L.slice(0, 4).map(app)), ...await Promise.all([...L.slice(4).map(app), home(), around()])]) console.log(t); await b.close(); srv.close();
