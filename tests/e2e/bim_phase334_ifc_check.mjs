/* bim_phase334_ifc_check.mjs -- V334's browser check (docs/research/plan-building-handover.md): That Open reads IFC,
   BimCraft writes it. cc-ifc, IfcOpenShell, Make editable and That Open's Review are gone; Import IFC reads through That
   Open; the building is drawn with Manifold from BimCraft's own copy; IFCOUT saves the project's building, or opens the
   BIM mode to draw one; REVIEW opens the BIM mode; the app still opens from file://, offline.
     node tests/e2e/bim_phase334_ifc_check.mjs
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
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = [], urls = [];
page.on('request', (q) => urls.push(q.url()));
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
console.log('V334 check, Chromium ' + browser.version());
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV309 && window.__a3dRunCmd, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__a3dTestSetObjs([]); });
await page.waitForTimeout(1000);
const ifc = fs.readFileSync(path.join(root, 'tests/fixtures/ifc/v177_wall_ifcos.ifc'), 'utf8');
// Import IFC: That Open alone
const imp = await page.evaluate(async (t) => { const R = await window.__a3dIfc.importBuffer(new TextEncoder().encode(t), 'wall.ifc'); return { n: R.ids.length, engine: R.engine }; }, ifc);
ck(imp.n >= 1 && imp.engine === 'That Open', 'Import IFC reads through That Open (' + JSON.stringify(imp) + ')');
// the building, drawn by BimCraft's core with Manifold from BimCraft's own copy
await page.evaluate(() => window.__a3dTestSetObjs([]));
await page.evaluate((t) => window.__a3dBuilding.commit(t, 'house'), ifc);
await page.waitForFunction(() => window.__a3dBuilding.state().objs >= 1, null, { timeout: 60000 }).catch(() => {});
const b = await page.evaluate(() => window.__a3dBuilding.state());
const man = urls.filter((u) => /manifold/.test(u));
ck(b.objs >= 1 && man.some((u) => /bimcraft-app\/[^/]+\/assets\/vendor\/manifold-3d\/3\.5\.4\/manifold\.(js|wasm)/.test(u)),
  'the building is drawn, with Manifold from BimCraft\'s copy (' + b.objs + ' elements; ' + man.map((u) => u.replace(base, '')).join(', ') + ')');
ck(!urls.some((u) => /cc-ifc|ifcos|ifcopenshell|bim-potree/i.test(u)), 'nothing is fetched from cc-ifc, IfcOpenShell or potree');
// IFCOUT: the building's own text, saved
const dl = page.waitForEvent('download', { timeout: 20000 }).catch(() => null);
await page.evaluate(() => window.__a3dRunCmd('ifcout'));
const d = await dl;
let txt = '';
if (d) { const p = await d.path(); txt = p ? fs.readFileSync(p, 'utf8') : ''; }
ck(!!d && /\.ifc$/.test(d.suggestedFilename()) && /^ISO-10303-21;/.test(txt) && txt.length >= ifc.length * 0.9,
  'IFCOUT saves the project\'s building as IFC (' + (d ? d.suggestedFilename() + ', ' + txt.length + ' characters' : 'no download') + ')');
// REVIEW opens the BIM mode
await page.evaluate(() => window.__a3dRunCmd('review'));
await page.waitForFunction(() => window.__a3dBimCraft.state().open, null, { timeout: 30000 }).catch(() => {});
ck(await page.evaluate(() => window.__a3dBimCraft.state().open && !document.querySelector('.a3d-review:not(.a3d-bca)')), 'REVIEW opens the BIM mode (That Open\'s Review is retired)');
const gone = await page.evaluate(() => ['__a3dIfcos', '__a3dIfcEdit', '__a3dIfcSave', '__a3dReview'].filter((k) => k in window));
ck(gone.length === 0, 'the hooks of IfcOpenShell, Make editable and Review are gone (' + gone.join(', ') + ')');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
// IFCOUT with no building, in a new project: no file, and the BIM mode opens to draw one
const p2 = await browser.newPage({ viewport: { width: 1600, height: 900 } });
p2.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
await p2.goto(base + '/canvas_v10.html');
await p2.waitForFunction(() => window.__acad3dV309 && window.__a3dRunCmd, null, { timeout: 60000 });
await p2.evaluate(() => { window.__a3dEnter(); window.__a3dTestSetObjs([]); });
let got2 = false; p2.on('download', () => { got2 = true; });
const r2 = await p2.evaluate(() => { window.__a3dRunCmd('ifcout'); return window.__a3dIfcExport(); });
await p2.waitForFunction(() => window.__a3dBimCraft.state().open, null, { timeout: 30000 }).catch(() => {});
await p2.waitForTimeout(1000);
ck(r2 === null && !got2 && await p2.evaluate(() => window.__a3dBimCraft.state().open), 'IFCOUT with no building saves nothing and opens the BIM mode to draw one');
await p2.close();
ck(errs.length === 0, 'no page errors, still (' + errs.slice(0, 3).join(' | ') + ')');
// offline: the one file opened from file://
const off = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const oerr = [];
off.on('pageerror', (e) => oerr.push(String(e).slice(0, 300)));
await off.goto('file://' + path.join(root, 'canvas_v10.html'));
const offOk = await off.waitForFunction(() => window.__a3dRunCmd && window.__a3dEnter, null, { timeout: 60000 }).then(() => true, () => false);
if (offOk) { await off.evaluate(() => { window.__a3dEnter(); window.__a3dTestSetObjs([]); }); await off.waitForTimeout(1500); }
ck(offOk && oerr.length === 0, 'the app opens and runs from file://, offline (' + oerr.slice(0, 2).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
