// V364 e06 (C-14): can the app read and set BimCraft's selection from outside its frame, with no file of BimCraft's changed and
// no add-on installed? BimCraft's sample house as the project's building, the BIM mode open; the add-on interface made by the
// page's own loader; an element selected by GlobalId; then a click in BimCraft's 3D view, read back. Data, not a suite.
//   node e06-selection.mjs <repo root> [shots dir]
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http';
const root = path.resolve(process.argv[2] || '.'), shots = process.argv[3] || '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { if (q.url === '/host') { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end('<!doctype html><body></body>'); } let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + srv.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  page.on('pageerror', (e) => console.log('page error:', String(e).slice(0, 200)));
  // BimCraft's own page, as the app's frame loads it, on the same origin inside a frame
  await page.goto(base + '/host');
  await page.evaluate(() => { document.body.innerHTML = '<iframe id="f" style="width:1500px;height:850px;border:0"></iframe>'; document.getElementById('f').src = '/runtime/bimcraft-app/0.13.0/index.html'; });
  const fr = await (await page.waitForSelector('#f')).contentFrame();
  await page.waitForFunction(() => { const w = document.getElementById('f').contentWindow; return w.ccAddons && w.ccAddons.loader; }, null, { timeout: 40000 });
  await fr.setInputFiles('[data-file]', path.join(root, 'runtime/bimcraft-app/0.13.0/assets/apps/bimcraft/0.13/samples/sample-house.ifc'));
  const made = await page.evaluate(() => {
    const w = document.getElementById('f').contentWindow, off = [];
    try {
      window.api = w.ccAddons.loader.makeApi({ onDeactivate: (f) => off.push(f), log() {}, storage: { get() { return null; }, set() {}, remove() {} }, t: (k) => k }, { id: 'app-link', manifest: { name: 'App', permissions: [] } });
      return Object.keys(window.api.model || {}).join(' ');
    } catch (e) { return 'failed: ' + e.message; }
  });
  console.log('interface made with the smallest base:', made);
  await page.waitForFunction(() => { try { return window.api.model.current() && window.api.model.walls().length; } catch (e) { return false; } }, null, { timeout: 40000 });
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => {
    const m = window.api.model, walls = m.walls(), g = walls[1].guid, before = [...m.selection()];
    const id = m.read((q) => q.byGuid(g)), t0 = performance.now(); m.select([id]); const ms = performance.now() - t0;
    const sel = [...m.selection()].map(Number), back = m.read((q) => sel.map((i) => q.guidOf(i)));
    const two = m.read((q) => walls.slice(0, 2).map((x) => q.byGuid(x.guid))); m.select(two); const n2 = [...m.selection()].length;
    m.select([]); return { before, asked: g, id, sel, back, two: n2, cleared: [...m.selection()].length, unknown: m.read((q) => q.byGuid('nope')), ms: Math.round(ms) };
  });
  console.log('set and read back:', JSON.stringify(r), r.back[0] === r.asked && r.two === 2 && r.cleared === 0 ? 'RIGHT' : 'WRONG');
  const box = await (await fr.$('[data-canvas]')).boundingBox();
  let got = null;
  for (const [u, v] of [[0.5, 0.5], [0.45, 0.55], [0.55, 0.45], [0.5, 0.62], [0.4, 0.5], [0.6, 0.55]]) {
    await page.mouse.click(box.x + box.width * u, box.y + box.height * v); await page.waitForTimeout(300);
    got = await page.evaluate(() => { const m = window.api.model, s = [...m.selection()].map(Number); return { ids: s, guids: m.read((q) => s.map((i) => q.guidOf(i))) }; });
    if (got.ids.length) { console.log('a click at', u, v, 'in its 3D view reads back:', JSON.stringify(got)); break; }
  }
  if (!got || !got.ids.length) console.log('no click selected anything');
  if (shots) await page.screenshot({ path: path.join(shots, 'e06.png') });
} catch (e) { console.log('stopped:', String(e).slice(0, 400)); } finally { await browser.close(); srv.close(); }
