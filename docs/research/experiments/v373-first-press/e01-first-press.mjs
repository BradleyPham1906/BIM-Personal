/* V373 e01: what happens on the first press of a tool (docs/research/research-first-press.md). The shipped build in Chromium, one part a run:
     node e01-first-press.mjs load|empty|plan|site [folder for screenshots]
   load: a tool pressed while the building opens in Building, and Structural Analysis. empty: Wall in a new project, and an empty building
   opened instead. plan: the plan as PDF and as Save image. site: a Philadelphia lot, then its surroundings (live open data). */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..'), part = process.argv[2] || 'load', shots = process.argv[3] || '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'], ...(process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1' } } : {}) });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } }); page.setDefaultTimeout(9000);
const w = (n) => new Promise((r) => setTimeout(r, n)), say = (k, v) => console.log(part + ' | ' + k + ' | ' + (typeof v === 'string' ? v : JSON.stringify(v)));
const shot = (n) => shots ? page.screenshot({ path: path.join(shots, part + '-' + n + '.png') }) : null;
await page.goto('http://127.0.0.1:' + srv.address().port + '/canvas_v10.html'); await w(2500);
const bim = () => page.frames().find((f) => /bimcraft/.test(f.url()));
const toBuilding = () => page.locator('button', { hasText: /^Building$/ }).filter({ hasNot: page.locator('i') }).first().click();
const wall = () => { const d = document.querySelector('[data-ws-block="ribbon"][data-ws-command="wall"]'); return d ? (d.getAttribute('aria-disabled') === 'false' ? 'on' : 'off: ' + d.title) : ''; };
async function building() {
  await page.click('#a3d-path [data-pa="mass"]'); await w(300); await page.locator('#a3d-pacard button', { hasText: 'Draw a mass' }).click(); await w(700); await page.keyboard.press('Escape');
  await page.click('#a3d-path [data-pa="building"]'); await w(300); await page.locator('#a3d-pacard button', { hasText: 'Make building' }).click();
  await page.waitForFunction(() => window.__a3dBuilding.state().bytes > 0, null, { timeout: 40000 }); await w(1200);
}
if (part === 'load') {
  await building(); await toBuilding(); const t0 = Date.now(); let last = '';
  while (Date.now() - t0 < 8000 && last !== 'on') { const f = bim(), s = f ? await f.evaluate(wall).catch(() => '') : ''; if (s && s !== last) say('Wall, ms after Building is pressed', (Date.now() - t0) + ' ' + s); last = s || last; await w(50); }
  await page.locator('button,[role=tab]', { hasText: /^Analyze$/ }).first().click(); await w(700); await page.locator('[data-ribbim]', { hasText: /^Structural Analysis$/ }).first().click(); await w(3000);
  say('Structural Analysis: the tab BimCraft opened', await bim().evaluate(() => (document.querySelector('aside.bc-right .bc-rtab[aria-selected="true"]') || {}).dataset.rtab));
  say('and is it on screen', await page.evaluate(() => { const r = document.getElementById('a3d-bimright'); return !!r && !r.hidden; })); await shot('analysis');
}
if (part === 'empty') {
  await page.locator('.a3d-rib-tool', { hasText: /^Wall$/ }).first().click(); const t0 = Date.now(); let d = '';
  while (Date.now() - t0 < 9000 && !d) { await w(100); const f = bim(); if (f) d = await f.evaluate(() => { const x = [...document.querySelectorAll('dialog[open],[role=dialog]')].filter((e) => e.getClientRects().length).pop(); return x ? x.innerText.replace(/\s+/g, ' ') : ''; }).catch(() => ''); }
  say('Wall in a new project', (Date.now() - t0) + ' ms: ' + d.slice(0, 80)); await shot('wall');
  const dir = path.join(root, 'runtime/bimcraft-app'), v = fs.readdirSync(dir).filter((x) => /^\d/.test(x))[0], sub = fs.readdirSync(path.join(dir, v, 'assets/apps/bimcraft')).filter((x) => /^\d/.test(x))[0];
  const text = await page.evaluate(async (u) => (await import(u)).newBuilding({ name: 'Empty', siteName: 'Site', levels: [{ name: 'Level 0', elevation: 0, height: 3000 }], now: new Date() }), '/runtime/bimcraft-app/' + v + '/assets/apps/bimcraft/' + sub + '/new-model.js');
  const f = bim(), n = await f.locator('input[type=file]').count(); await f.getByRole('button', { name: 'Close', exact: true }).last().click().catch(() => 0); const t1 = Date.now();
  for (let i = 0; i < n; i++) if (/ifc/i.test(await f.locator('input[type=file]').nth(i).getAttribute('accept') || '')) { await f.locator('input[type=file]').nth(i).setInputFiles({ name: 'empty.ifc', mimeType: 'application/x-step', buffer: Buffer.from(text) }); break; }
  await f.waitForFunction(() => { const x = document.querySelector('[data-ws-block="ribbon"][data-ws-command="wall"]'); return x && x.getAttribute('aria-disabled') === 'false'; }, null, { timeout: 9000 });
  say('an empty building of one level opened: Wall is on after', (Date.now() - t1) + ' ms, ' + text.length + ' bytes');
}
if (part === 'plan') {
  await building(); await page.keyboard.press('Escape');
  const take = async (go, name) => { const [d] = await Promise.all([page.waitForEvent('download'), go()]); const b = fs.readFileSync(await d.path()); if (shots) fs.writeFileSync(path.join(shots, name), b); return b; };
  const count = (b64) => page.evaluate(async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const p = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 0; k < p.length; k += 4) if (p[k] > 120 && p[k + 1] > 110 && p[k + 2] > 95) n++; return n; }, b64);
  await page.locator('button,[role=tab]', { hasText: /^Manage$/ }).first().click(); await w(300);
  const pdf = await take(() => page.locator('.a3d-rib-tool', { hasText: /^PDF$/ }).first().click(), 'plan.pdf'), s = pdf.toString('latin1'), W = +/\/Width (\d+)/.exec(s)[1], H = +/\/Height (\d+)/.exec(s)[1], at = s.indexOf('stream\n', s.indexOf('/Subtype /Image')) + 7;
  let n = 0, k0 = 0; for (let i = 0; i < W * H; i++) { const k = at + i * 3; if (pdf[k] > 120 && pdf[k + 1] > 110 && pdf[k + 2] > 95) n++; if (!pdf[k] && !pdf[k + 1] && !pdf[k + 2]) k0++; }
  say('PDF: light pixels (the building is light grey)', n + ' of ' + W * H + '; pure black ' + Math.round(100 * k0 / W / H) + ' %; a scale in it: ' + /\/Measure/.test(s));
  say('Save image: light pixels', await count((await take(() => page.evaluate(() => document.querySelector('[data-a3druact="capture"]').click()), 'image.png')).toString('base64')));
}
if (part === 'site') {
  await page.click('#a3d-path [data-pa="site"]'); await w(400); const box = page.locator('#a3d-pacard input').first(); await box.fill('1136 Arch Street, Philadelphia'); await box.press('Enter');
  const use = page.locator('#a3d-lots button', { hasText: /Use this lot/ }); await use.waitFor({ timeout: 25000 }); await use.click(); await w(600);
  say('after Use this lot', await page.evaluate(() => { const s = window.__a3dSunSettings(); return { lat: s.lat, lon: s.lon, tz: s.tz }; }));
  const t0 = Date.now(), H = {}; page.on('requestfinished', async (r) => { const h = new URL(r.url()).host; if (/127\.0|arcgisonline/.test(h)) return; const q = await r.response(), z = await r.sizes().catch(() => null), e = H[h] = H[h] || { last: 0, bytes: 0, status: 0 }; e.last = Date.now() - t0; e.bytes += z ? z.responseBodySize : 0; e.status = q ? q.status() : 0; });
  page.on('requestfailed', (r) => { const h = new URL(r.url()).host; if (!/127\.0|arcgisonline/.test(h)) H[h] = { last: Date.now() - t0, failed: true }; });
  await page.evaluate(() => { window.__a3dCtxFetch().then((r) => { window.__done = r && r.counts || r; }); });
  const ok = await page.waitForFunction(() => window.__done, null, { timeout: 45000 }).then(() => true, () => false); say('the surroundings placed', ok ? (Date.now() - t0) + ' ms ' + JSON.stringify(await page.evaluate(() => window.__done)) : 'not within 45 s'); say('each service: last answer in ms, bytes', H);
}
await browser.close(); srv.close();
