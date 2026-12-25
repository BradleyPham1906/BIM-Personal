/* V373's browser check (docs/work-orders/v373/SPEC.md part 5), always from an EMPTY project and with no fact set by hand:
     node tests/e2e/bim_phase373_first_press_check.mjs [part ...]
   No part named: every part, each in a browser of its own, three at a time. SHOTS=<folder> keeps screenshots. */
import { createRequire } from 'node:module';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const here = fileURLToPath(import.meta.url), root = path.resolve(path.dirname(here), '..', '..'), shots = process.env.SHOTS || '';
const PARTS = {}, part = (n, o, f) => { PARTS[n] = { o, f }; };
let fails = 0;
const ok = (c, s, more) => { console.log((c ? '  ok   ' : '  FAIL ') + s + (more !== undefined ? '  [' + (typeof more === 'string' ? more : JSON.stringify(more)) + ']' : '')); if (!c) fails++; };
const w = (n) => new Promise((r) => setTimeout(r, n));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const bim = (page) => page.frames().find((f) => /bimcraft-app/.test(f.url()));
const inBim = (page, fn, a) => { const f = bim(page); return f ? f.evaluate(fn, a).catch(() => null) : null; };
const until = async (fn, ms = 9000) => { const t0 = Date.now(); let r; while (!(r = await fn()) && Date.now() - t0 < ms) await w(60); return r ? Date.now() - t0 : -1; };
const drawing = (page) => inBim(page, () => { const b = document.querySelector('[data-mtool="wall"]'); return !!b && b.getAttribute('aria-pressed') === 'true'; });
const project = (page) => page.evaluate(() => ({ building: window.__a3dBuilding.state().bytes || 0, undo: document.querySelector('[data-a3dact="undo"],[data-a3druact="undo"]') ? 1 : 0 }));
const palette = (page) => page.evaluate(() => { const r = document.getElementById('a3d-bimright'); return r && !r.hidden ? r.querySelector('.a3d-bimpal-ttl').textContent : ''; });
const tool = (page, name) => page.locator('.a3d-rib-tool:visible', { hasText: new RegExp('^' + name + '$') }).first();
const watch = (page) => page.evaluate(() => { window.__said = []; new MutationObserver(() => { const t = document.body.innerText; if (/Open an IFC first/.test(t)) window.__said.push('ifc'); }).observe(document.body, { subtree: true, childList: true, characterData: true }); });
const said = async (page) => (await page.evaluate(() => window.__said.length)) + ((await inBim(page, () => [...document.querySelectorAll('dialog[open],[role=dialog],[role=alert],[role=status]')].filter((e) => e.getClientRects().length && /Open an IFC first/.test(e.innerText)).length)) || 0);
const shot = (page, n) => (shots ? page.screenshot({ path: path.join(shots, 'v373-' + n + '.png') }) : null);
async function mass(page) { await page.click('#a3d-path [data-pa="mass"]'); await w(300); await page.locator('#a3d-pacard button', { hasText: 'Draw a mass' }).click(); await w(600); await page.keyboard.press('Escape'); }
async function building(page) {
  await mass(page); await page.click('#a3d-path [data-pa="building"]'); await w(300); await page.locator('#a3d-pacard button', { hasText: 'Make building' }).click();
  await page.waitForFunction(() => window.__a3dBuilding.state().bytes > 0, null, { timeout: 40000 }); await w(800); await page.keyboard.press('Escape');
}
part('wall', {}, async (page) => {
  await watch(page);
  const u0 = await page.evaluate(() => window.__a3dUndoDepth ? window.__a3dUndoDepth() : -1);
  await tool(page, 'Wall').click();
  const t = await until(() => drawing(page), 12000); await shot(page, 'wall');
  ok(t >= 0 && t < 5000, 'Wall in a new project is ready to draw within 5 s of one press', t + ' ms');
  ok((await said(page)) === 0, '"Open an IFC first" was never shown');
  ok((await inBim(page, () => document.querySelector('.ws-browser,.bc-left')?.innerText || '')).includes('Level 1'), 'the empty building has its levels');
  await page.keyboard.press('Escape'); await page.evaluate(() => document.querySelector('#a3d-rail .a3d-railbtn[data-tab="browser"]').click()); await w(1500);
  const p = await project(page), u1 = await page.evaluate(() => window.__a3dUndoDepth ? window.__a3dUndoDepth() : -1);
  ok(p.building === 0 && u0 === u1, 'left with nothing drawn, the project is as it was', { ...p, u0, u1 });
  await tool(page, 'Column').click();
  const c = await until(() => inBim(page, () => document.querySelector('[data-mtool="column"]')?.getAttribute('aria-pressed') === 'true'));
  ok(c >= 0, 'a second tool, back in Building, uses the same empty building', c + ' ms');
});
part('early', {}, async (page) => {
  await building(page); await watch(page);
  await tool(page, 'Wall').click();
  const t = await until(() => drawing(page), 12000);
  ok(t >= 0 && t < 6000, 'with a building made, Wall pressed before Building is open waits and draws', t + ' ms');
  ok((await said(page)) === 0, '"Open an IFC first" was never shown');
  await page.keyboard.press('Escape'); await page.locator('#a3d-ribbon [role=tab]', { hasText: /^Analyze$/ }).first().click(); await w(500);
  await tool(page, 'Structural Analysis').click();
  let q = await until(async () => /Analysis/.test(await palette(page)), 3000); await shot(page, 'analysis');
  ok(q >= 0 && q < 1500, 'Structural Analysis shows its panel', q + ' ms');
  await tool(page, 'Structural Analysis').click(); await w(900);
  ok(/Analysis/.test(await palette(page)), 'pressed again, it stays');
  await page.click('[data-bimpal="close"]'); await tool(page, 'Structural Analysis').click();
  q = await until(async () => /Analysis/.test(await palette(page)), 3000); ok(q >= 0, 'closed and pressed again, it comes back', q + ' ms');
  const d = page.locator('.a3d-rib-tool:visible', { hasText: /^Daylight/ }).first();
  if (await d.count()) { await d.click(); q = await until(async () => /Daylight/.test(await palette(page)), 3000); ok(q >= 0, 'Daylight Analysis shows its panel', q + ' ms'); } else ok(false, 'Daylight Analysis is on the ribbon');
});
/* a file the page hands over: its bytes and name */
const gets = async (page, go) => { const [d] = await Promise.all([page.waitForEvent('download'), go()]); const p = await d.path(); return { name: d.suggestedFilename(), b: fs.readFileSync(p) }; };
const jpegOf = (b) => { const s = b.indexOf(Buffer.from([0xff, 0xd8, 0xff])), e = b.indexOf(Buffer.from('\nendstream'), s); return b.subarray(s, e); };
/* the picture as drawn on the sheet: how much of it is not white, its corners, and the building's width in mm at half height */
const look = (page, mime, b, mm) => page.evaluate(async ([m, s, W]) => { const i = new Image(); i.src = 'data:' + m + ';base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data, dark = (px, py) => { const k = (py * c.width + px) * 4; return d[k] < 235 || d[k + 1] < 235 || d[k + 2] < 235; }; let n = 0, t = 0; for (let y = 0; y < c.height; y += 4) for (let q = 0; q < c.width; q += 4) { t++; if (dark(q, y)) n++; }
  let a = -1, z = -1; const my = Math.round(c.height * 0.47); for (let q = 0; q < c.width; q++) if (dark(q, my)) { if (a < 0) a = q; z = q; } const w = c.width, h = c.height;
  return { w, h, cover: n / t, corners: [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]].every(([p, r]) => !dark(p, r)), wide: Math.round((z - a) / w * W * 10) / 10 }; }, [mime, b.toString('base64'), mm]);
const ribbon = async (page, tab, name) => { await page.locator('#a3d-ribbon [role=tab]', { hasText: new RegExp('^' + tab + '$') }).first().click(); await w(250); await page.locator('.a3d-rib-tool', { hasText: new RegExp('^' + name + '$') }).first().click(); };
part('plan', {}, async (page) => {
  await building(page); await ribbon(page, 'View', 'Top'); await w(500);
  const f = await gets(page, () => ribbon(page, 'Manage', 'PDF')), t = f.b.toString('latin1'), P = await look(page, 'image/jpeg', jpegOf(f.b), 420);
  if (shots) fs.writeFileSync(path.join(shots, 'v373-plan.pdf'), f.b);
  ok(/-plan\.pdf$/.test(f.name) && /1:100\)/.test(t) && /MediaBox \[0 0 1190\.55/.test(t), 'the plan is a PDF on A3 at 1:100', f.name);
  ok(P.cover >= 0.2, 'the building covers at least a fifth of it', P); ok(P.corners, 'white at its corners');
  ok(Math.abs(P.wide - 200) < 1.5, 'its 20 m are 200 mm on the paper', P.wide); ok(f.b.length < 3e6, 'under 3 MB', f.b.length);
  const g = await gets(page, () => ribbon(page, 'Manage', 'PNG')), G = await look(page, 'image/png', g.b, 420);
  if (shots) fs.writeFileSync(path.join(shots, 'v373-plan.png'), g.b);
  ok(G.w === P.w && Math.abs(G.cover - P.cover) < 0.01, 'the PNG is the same picture', G);
  await ribbon(page, 'View', '3D View'); await w(500);
  const v = await gets(page, () => ribbon(page, 'Manage', 'PDF')), V = await look(page, 'image/jpeg', jpegOf(v.b), 420);
  if (shots) fs.writeFileSync(path.join(shots, 'v373-view.pdf'), v.b);
  ok(/-view\.pdf$/.test(v.name) && !/Measure/.test(v.b.toString('latin1')) && V.corners && V.cover > 0.02, 'in 3D: the view, on white, with no scale', V);
});
/* ---- run ---- */
async function run(name) {
  const { chromium } = createRequire(import.meta.url)(fs.existsSync('/opt/node-tools/node_modules/playwright') ? '/opt/node-tools/node_modules/playwright' : 'playwright');
  const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
    if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const P = PARTS[name], browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'], ...(process.env.HTTPS_PROXY && P.o.net ? { proxy: { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1' } } : {}) });
  const ctx = await browser.newContext(P.o.phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1600, height: 900 } });
  const page = await ctx.newPage(), errs = []; page.setDefaultTimeout(9000);
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  if (P.o.routes) await P.o.routes(ctx);
  try { await page.goto(P.o.file ? 'file://' + path.join(root, 'canvas_v10.html') : 'http://127.0.0.1:' + srv.address().port + '/canvas_v10.html'); await w(2300); await P.f(page, ctx); }
  catch (e) { ok(false, name + ' ran to its end', String(e).slice(0, 400)); await shot(page, name + '-stopped'); }
  ok(!errs.length, 'no page errors', errs.slice(0, 3));
  await browser.close(); srv.close();
}
const want = process.argv.slice(2);
if (want.length === 1) { console.log(want[0]); await run(want[0]); process.exit(fails ? 1 : 0); }
const todo = (want.length ? want : Object.keys(PARTS)).slice(); let bad = 0;
await Promise.all([0, 1, 2].map(async () => { for (let n; (n = todo.shift());) await new Promise((res) => { const c = spawn(process.execPath, [here, n], { env: process.env }); let o = ''; c.stdout.on('data', (x) => { o += x; }); c.stderr.on('data', (x) => { o += x; }); c.on('close', (k) => { console.log(o.trimEnd()); if (k) bad++; res(); }); }); }));
console.log(bad ? bad + ' part(s) failed' : 'all parts passed'); process.exit(bad ? 1 : 0);
