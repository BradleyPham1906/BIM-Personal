/* bim_phase374_work_by_role_check.mjs -- V374, work by role, a part of the phase at a time. Part A: the phone, by real swipes and taps.
     node tests/e2e/bim_phase374_work_by_role_check.mjs [part ...]      SHOTS=dir keeps the pictures */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import { createRequire } from 'node:module';
const { chromium, devices } = createRequire(import.meta.url)(fs.existsSync('/opt/node-tools/node_modules/playwright') ? '/opt/node-tools/node_modules/playwright' : 'playwright');
const root = path.resolve(import.meta.dirname, '../..'), w = (n) => new Promise((r) => setTimeout(r, n)), shots = process.env.SHOTS;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(root)) { r.writeHead(404); return r.end(); } fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
const phone = { ...devices['iPhone 13'] }, side = { ...devices['iPhone 13 landscape'] }, tablet = { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }, desk = { viewport: { width: 1600, height: 900 } };
const PARTS = {}, part = (n, o, f) => { PARTS[n] = { o, f }; };
const shut = (p) => p.evaluate(() => document.getElementById('a3d-shell').classList.contains('collapsed'));
const box = (p, s) => p.evaluate((q) => { const e = document.querySelector(q); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, t = document.elementFromPoint(x, y); return { x, y, w: r.width, h: r.height, hit: !!t && (t === e || e.contains(t)) }; }, s);
const tab = (t) => '#a3d-rail .a3d-railbtn[data-tab="' + t + '"]';
/* the share of an app's page that is its own when touched */
const seen = (p, n) => p.evaluate((k) => { const f = [...document.querySelectorAll('iframe')].find((x) => x.src.includes(k + '-app')); if (!f) return -1; const q = f.getBoundingClientRect(); let on = 0, all = 0; for (let x = Math.max(0, q.left) + 6; x < Math.min(innerWidth, q.right); x += 12) for (let y = Math.max(0, q.top) + 6; y < Math.min(innerHeight, q.bottom); y += 12) { all++; if (document.elementFromPoint(x, y) === f) on++; } return all ? on / all : 0; }, n);
async function swipe(p, dx, dy) { const c = await p.context().newCDPSession(p), r = await p.evaluate(() => { const q = document.getElementById('a3d-rail').getBoundingClientRect(); return { x: q.x + Math.min(q.width, innerWidth) / 2, y: q.y + Math.min(q.height, innerHeight) / 2 }; }); const T = (type, k) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: r.x + dx * (k - .5), y: r.y + dy * (k - .5) }] }); await T('touchStart', 0); for (let i = 1; i <= 12; i++) { await T('touchMove', i / 12); await w(16); } await T('touchEnd'); await w(350); await c.detach(); }
/* slide the bar until the button can be touched, then touch it */
async function press(p, t, down) { for (let i = 0; i < 7; i++) { const b = await box(p, tab(t)); if (b && b.hit) { await p.touchscreen.tap(b.x, b.y); return b; } await swipe(p, down ? 0 : -150, down ? -120 : 0); } return null; }
async function opened(p, t) { for (let i = 0; i < 40; i++) { if (await seen(p, t) >= 0) break; await w(250); } await w(2500); return seen(p, t); }
for (const t of ['bimcraft', 'civilcraft', 'cadcraft', 'partcraft', 'takeoffcraft', 'markupcraft', 'modelcraft', 'detailcraft']) part(t, phone, async (p, ok) => {
  const b = await press(p, t); ok(!!b, 'its button is reached by sliding the bar'); if (!b) return; ok(b.w >= 44 && b.h >= 44, 'and is a finger wide', b);
  const s = await opened(p, t); ok(s >= 0.95, 'its page is uncovered', Math.round(s * 100) + ' %'); ok(await shut(p), 'the drawer stays shut');
  const c = await box(p, tab(t)); ok(!!c && c.hit, 'its tab is still in view'); ok(await p.evaluate((q) => { const e = document.querySelector(q); return e.classList.contains('active') && getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)'; }, tab(t)), 'and is shown as the one open');
  if (c) { await p.touchscreen.tap(c.x, c.y); await w(500); ok(!(await shut(p)), 'its button again opens the drawer'); await p.touchscreen.tap(c.x, c.y); await w(500); ok(await shut(p), 'and shuts it'); }
});
part('home', phone, async (p, ok, shot) => {
  await p.getByText('Home', { exact: true }).first().tap(); await w(900); await shot('home');
  ok(await p.evaluate(() => [...document.querySelectorAll('.hm-nav')].every((e) => e.scrollWidth <= e.clientWidth + 1)), 'Home\'s own links do not run into each other');
  const r = await p.evaluate(() => { const m = document.querySelector('.hm'); return { wide: Math.round(Math.max(...[...m.querySelectorAll('.hm-main *')].map((e) => e.getBoundingClientRect().right))), small: [...m.querySelectorAll('button,a,input:not([type=checkbox])')].filter((e) => e.getClientRects().length && (e.getBoundingClientRect().height < 43.5 || e.getBoundingClientRect().width < 43.5)).map((e) => e.className || e.tagName) }; });
  ok(r.wide <= 390, 'Home is no wider than the screen', r.wide); ok(!r.small.length, 'and everything to press is 44 px', r.small);
});
for (const [k, t] of [['price', 'takeoffcraft'], ['issue', 'markupcraft'], ['model', 'modelcraft']]) part('card-' + k, phone, async (p, ok) => { await p.getByText('Home', { exact: true }).first().tap(); await w(900); await p.locator('.hm-wscard[data-k="' + k + '"]').tap(); const s = await opened(p, t); ok(s >= 0.95, 'Home\'s card opens its app, uncovered', Math.round(s * 100) + ' %'); });
part('bar', phone, async (p, ok, shot) => {
  await shot('bar'); const m = '#a3d-rail .a3d-railmore', cut = await p.evaluate(() => { const e = document.querySelector('#a3d-rail .a3d-railmore').getBoundingClientRect().left; return [...document.querySelectorAll('#a3d-rail .a3d-railbtn')].some((x) => { const r = x.getBoundingClientRect(); return r.left < e - 15 && r.right > e + 15; }); }); ok(cut, 'a tab cut in half says there are more'); let b = await box(p, m); ok(!!b && b.hit && b.w >= 44, 'More is on the screen before any sliding', b);
  await p.touchscreen.tap(b.x, b.y); await w(400); await shot('more'); ok(await p.evaluate(() => { const u = document.getElementById('a3d-railutil'), r = u.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + 24); return r.width > 40 && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && u.contains(e); }), 'and opens its tools'); await p.touchscreen.tap(b.x, b.y); await w(300);
  for (let i = 0; i < 5; i++) await swipe(p, -200, 0); await shot('bar-end'); b = await box(p, tab('detailcraft')); const e = await box(p, m); ok(!!b && b.hit && b.x + b.w / 2 <= e.x - e.w / 2 + 1, 'at the end the last tab is clear of More', [b, e]);
  for (let i = 0; i < 5; i++) await swipe(p, 200, 0); await press(p, 'layers'); await w(600); await shot('layers'); ok(!(await shut(p)), 'Layers still opens its drawer');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page itself does not slide');
});
part('side', side, async (p, ok, shot) => { await shot('side'); const b = await press(p, 'bimcraft', true); ok(!!b, 'on its side, BIM is reached'); const s = await opened(p, 'bimcraft'); await shot('side-bim'); ok(s >= 0.95 && await shut(p), 'and uncovered', Math.round(s * 100) + ' %'); });
part('tablet', tablet, async (p, ok, shot) => { const b = await press(p, 'bimcraft', true); ok(!!b, 'on an upright tablet, BIM is reached'); const s = await opened(p, 'bimcraft'); await shot('tablet'); ok(s >= 0.95 && await shut(p), 'and uncovered', Math.round(s * 100) + ' %'); });
part('desk', desk, async (p, ok, shot) => { await p.click(tab('layers')); await w(300); await p.click(tab('bimcraft')); const s = await opened(p, 'bimcraft'); await shot('desk'); ok(s >= 0 && !(await shut(p)), 'on a computer the panel stays beside BIM, as before', s); });
/* ---- run ---- */
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), url = 'http://127.0.0.1:' + srv.address().port + '/canvas_v10.html';
const todo = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PARTS); let bad = 0;
async function run(n) {
  const out = [n], P = PARTS[n], c = await b.newContext(P.o), p = await c.newPage(), errs = []; p.setDefaultTimeout(9000); p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  const ok = (v, s, x) => { out.push((v ? '  ok    ' : '  FAIL  ') + s + (v || x === undefined ? '' : ' ' + JSON.stringify(x))); if (!v) bad++; }, shot = (s) => (shots ? p.screenshot({ path: path.join(shots, 'v374-' + s + '.png') }) : null);
  try { await p.goto(url); await w(2300); await P.f(p, ok, shot); } catch (e) { ok(false, 'ran to its end', String(e).slice(0, 300)); }
  ok(!errs.length, 'no page errors', errs.slice(0, 3)); await c.close(); console.log(out.join('\n'));
}
await Promise.all(Array.from({ length: Math.min(4, os.cpus().length) }, async () => { for (let n; (n = todo.shift());) await run(n); }));
await b.close(); srv.close(); console.log(bad ? bad + ' check(s) failed' : 'all checks passed'); process.exit(bad ? 1 : 0);
