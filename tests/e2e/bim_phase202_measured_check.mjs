/* bim_phase202_measured_check.mjs -- V202's browser check (WO-10): the site context fetched live on the Dilworth Park site
   (Philadelphia, by City Hall): the ground from USGS 3DEP, the buildings' measured heights from the City of Philadelphia, the
   bridges' decks from the National Bridge Inventory, the toast, Properties and the credits. Needs the network.
     node tests/e2e/bim_phase202_measured_check.mjs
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

await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__a3dCtxFetch && window.__a3dEnter, null, { timeout: 60000 });
await page.evaluate(() => window.__a3dEnter());
await page.waitForTimeout(1500);
// the site: Dilworth Park, through Properties' own fields (nothing selected)
await page.keyboard.press('Escape');
const setField = (sel, v) => page.evaluate(([a, b]) => { const e = document.querySelector('#a3d-propsbody ' + a); if (!e) return false;
  e.value = b; e.dispatchEvent(new Event('change', { bubbles: true })); return true; }, [sel, v]);
ck(await setField('[data-propmodel="sunlat"]', '39.9524') && await setField('[data-propmodel="sunlon"]', '-75.1636'), 'the site set to Dilworth Park in Properties');
await page.evaluate(() => { window.__a3dCtxSet('radius', 200); window.__a3dCtxSet('overpass', 'https://overpass.private.coffee/api/interpreter'); });
ck(await page.evaluate(() => !!document.querySelector('#a3d-propsbody [data-propctx="cell"]')), 'Properties offers the ground grid (5, 2 or 1 m)');
console.log('  settings: ' + JSON.stringify(await page.evaluate(() => window.__a3dCtxSettings())).slice(0, 300));
// the public OpenStreetMap servers turn busy under load: a fetch that got none of them is asked again, at most three times
const fetchCtx = async () => { let x = null; for (let i = 0; i < 3; i++) { x = await page.evaluate(() => window.__a3dCtxFetch());
  if (x && x.counts && (x.counts.buildings || x.counts.roads)) break; console.log('  OpenStreetMap busy, asked again in 45 s'); await page.waitForTimeout(45000); } return x; };
const r = await fetchCtx();
console.log('  result: ' + JSON.stringify(r).slice(0, 600));
const t0 = Date.now();
while (Date.now() - t0 < 180000 && await page.evaluate(() => window.__a3dCtxBusy())) await page.waitForTimeout(1000);
const st = await page.evaluate((ids) => ids.map((i) => window.__a3dCtxOf(i)).filter(Boolean), r.ids || []);
console.log('  measured: ' + JSON.stringify({ measured: r.measured, ground: r.ground, nbi: r.nbi, bridges: r.bridges, errors: r.errors }).slice(0, 500));
const ter = st.find((c) => c.kind === 'terrain'), bld = st.filter((c) => c.kind === 'buildings'), brg = st.filter((c) => c.bridge);
const toast = await page.evaluate(() => { const t = document.getElementById('a3d-toast'); return t ? t.textContent : ''; });
console.log('  toast: ' + toast.slice(0, 400));
ck(ter && ter.from === '3dep' && ter.cell > 0 && ter.cell <= 5.5, 'the ground is 3DEP 1 m, every ' + (ter && ter.cell) + ' m (' + (ter && ter.from) + ')');
const meas = bld.filter((c) => c.heightFrom === 'city');
ck(meas.length > 20 && meas.length >= bld.length / 2, meas.length + ' of ' + bld.length + ' buildings take the city\'s measured height');
const hall = bld.filter((c) => /City Hall/i.test(((c.tags && c.tags.name) || '') + ' ' + ((c.building && c.building.name) || ''))).sort((a, b) => b.height - a.height)[0];
ck(hall && hall.height > 40, 'City Hall stands at ' + (hall && hall.height) + ' m, measured, not 6 m' + (hall && hall.heightTop ? '; its top ' + hall.heightTop + ' m' : ''));
ck(meas.every((c) => c.heightSource && /Philadelphia/.test(c.heightSource.name) && c.heightSource.read), 'each measured building names its source and when it was read');
ck(/measured height/.test(toast) && /ground 3DEP 1 m at/.test(toast), 'the toast reports the measured heights and the ground');
ck(brg.every((c) => c.deckFrom === 'nbi' || c.deckFrom === 'layer'), brg.length + ' bridges, ' + brg.filter((c) => c.deckFrom === 'nbi').length + ' with the deck at NBI\'s clearance, the rest estimated');
const cr = await page.evaluate(() => window.__a3dCtxCredit());
ck(/3D Elevation Program/.test(cr) && /Philadelphia/.test(cr), 'the credits name 3DEP and the City of Philadelphia');
// Properties of a measured building
const id = await page.evaluate((ids) => ids.find((i) => { const c = window.__a3dCtxOf(i); return c && c.heightFrom === 'city'; }), r.ids || []);
await page.evaluate((i) => { window.__a3dSelectFor([i]); window.__a3dRefreshProps && window.__a3dRefreshProps(); }, id);
await page.waitForTimeout(400);
const ph = await page.evaluate(() => document.querySelector('#a3d-propsbody') ? document.querySelector('#a3d-propsbody').textContent : '');
ck(/measured \(City of Philadelphia/.test(ph), 'Properties says the height is measured, by whom and when');
// the bridges: 30th Street, by the Market and Chestnut Street bridges over the Schuylkill
await page.keyboard.press('Escape');
await page.evaluate(() => window.__a3dRefreshProps());
await setField('[data-propmodel="sunlat"]', '39.9545'); await setField('[data-propmodel="sunlon"]', '-75.1800');
await page.evaluate(() => { ['buildings', 'water', 'green', 'trees', 'airports', 'power', 'landuse'].forEach((k) => window.__a3dCtxSet('kind:' + k, false)); window.__a3dCtxSet('radius', 150); });
const r2 = await fetchCtx();
const b2 = await page.evaluate((ids) => ids.map((i) => window.__a3dCtxOf(i)).filter((c) => c && c.bridge), (r2 && r2.ids) || []);
const nbi = b2.filter((c) => c.deckFrom === 'nbi');
console.log('  bridges: ' + b2.map((c) => c.deckFrom + (c.nbi ? ' ' + c.nbi.carried + ' ' + c.nbi.clear : '')).join('; ').slice(0, 400));
ck(nbi.length > 0 && nbi.every((c) => c.nbi && c.nbi.id && c.nbi.clear > 0), nbi.length + ' of ' + b2.length + ' bridge decks at the NBI clearance, each with its structure number');
const t2 = await page.evaluate(() => document.getElementById('a3d-toast').textContent);
ck(/from NBI/.test(t2), 'the toast counts the decks from NBI');
// a server this container cannot reach is the environment, not the app: the app tried its mirrors
const real = errs.filter((e) => !/overpass|ERR_FAILED|ERR_TUNNEL|net::|status of 50[234]|status of 429/.test(e));
ck(real.length === 0, 'no page errors' + (real.length ? ': ' + real.slice(0, 3).join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
