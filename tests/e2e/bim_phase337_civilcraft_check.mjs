/* bim_phase337_civilcraft_check.mjs -- V337's browser check: the Civil mode (civil/civilcraft-app.js) holds CivilCraft's
   browser edition (runtime/civilcraft-app/<version>/) beside the rail, the site's ground goes to it as LandXML and its
   surfaces come back, the hub runs a civil tool in it, and another tab leaves it.
     node tests/e2e/bim_phase337_civilcraft_check.mjs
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
const errs = [], away = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
page.on('request', (q) => { const u = q.url(); if (!u.startsWith(base) && !/^(data|blob|about):/.test(u)) away.push(u.slice(0, 120)); });
console.log('V337 check, Chromium ' + browser.version());
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV337 && window.__a3dRunCmd, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__a3dTestSetObjs([]); });
await page.waitForTimeout(1000);
// a site ground: a 5 x 5 plane, z = 100 + 0.1 (e - 5000) + 0.05 (n - 1000), read by the app's LandXML import
const N = 5, pts = [], faces = [];
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const n = 1000 + 2 * i, e = 5000 + 2 * j; pts.push([n, e, 100 + 0.1 * (e - 5000) + 0.05 * (n - 1000)]); }
for (let i = 0; i < N - 1; i++) for (let j = 0; j < N - 1; j++) { const a = i * N + j + 1, b = a + 1, c = a + N, d = c + 1; faces.push([a, b, d], [a, d, c]); }
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<LandXML xmlns="http://www.landxml.org/schema/LandXML-1.2" version="1.2"><Units><Metric linearUnit="meter" areaUnit="squareMeter" volumeUnit="cubicMeter"/></Units>' +
  '<Surfaces><Surface name="Ground"><Definition surfType="TIN"><Pnts>' + pts.map((p, k) => '<P id="' + (k + 1) + '">' + p.map((v) => v.toFixed(4)).join(' ') + '</P>').join('') +
  '</Pnts><Faces>' + faces.map((f) => '<F>' + f.join(' ') + '</F>').join('') + '</Faces></Definition></Surface></Surfaces></LandXML>\n';
const imp = await page.evaluate((t) => { const r = window.__a3dLandXmlImport(t, 'ground.xml'); return { surfaces: (r.surfaces || []).length, err: r.error || '' }; }, xml);
ck(imp.surfaces === 1, 'the site has a ground surface (' + JSON.stringify(imp) + ')');

await page.click('#a3d-rail .a3d-railbtn[data-tab="civilcraft"]');
await page.waitForFunction(() => window.__a3dCivilCraft.state().ready, null, { timeout: 90000 });
const fr = () => page.frames().find((x) => /civilcraft-app\/[0-9.]+\//.test(x.url()));
const geo = await page.evaluate(() => {
  const e = document.querySelector('.a3d-cca'), c = document.getElementById('a3d-canvas').parentElement, a = e.getBoundingClientRect(), b = c.getBoundingClientRect();
  return { tab: document.getElementById('a3d-shell').getAttribute('data-tab'), cls: document.body.classList.contains('a3d-ccamode'),
    fit: Math.abs(a.left - b.left) < 2 && Math.abs(a.top - b.top) < 2 && Math.abs(a.width - b.width) < 2 && Math.abs(a.height - b.height) < 2, w: Math.round(a.width), h: Math.round(a.height) };
});
ck(geo.tab === 'civilcraft' && geo.cls && geo.fit && geo.w > 600 && geo.h > 400, 'the Civil tab opens CivilCraft over the drawing area (' + JSON.stringify(geo) + ')');
const look = await fr().evaluate(() => ({ title: document.title, bar: getComputedStyle(document.querySelector('.app-bar') || document.body).display,
  space: document.documentElement.getAttribute('data-space'), hw: localStorage.getItem('cc-hw-share') }));
ck(/World BIM Platform/.test(look.title) && look.bar === 'none' && /^(model|paper)$/.test(look.space) && look.hw === 'off',
  'under the app\'s name and look, its own bar hidden, the hardware report off (' + JSON.stringify(look) + ')');

const sent = await page.evaluate(() => window.__a3dCivilCraft.send());
const got = await fr().evaluate(() => { const t = window.civilcraft.project.state.surface.tin; return t ? { pts: t.pts.length, faces: t.faces.length > 96 ? t.faces.length / 3 : t.faces.length } : null; });
ck(sent === 25 && got && got.pts === 25 && got.faces === 32, 'Send ground opens the site\'s surface in Civil: 25 points, 32 triangles (' + JSON.stringify({ sent, got }) + ')');

const n0 = await page.evaluate(() => window.__a3dState().objs.filter((o) => o.t === 'terrain').length);
const br = await page.evaluate(() => window.__a3dCivilCraft.bring().then((r) => r ? { surfaces: r.surfaces.length, names: r.surfaces.map((s) => s.name + ':' + s.points) } : null));
const n1 = await page.evaluate(() => window.__a3dState().objs.filter((o) => o.t === 'terrain').length);
ck(br && br.surfaces >= 1 && n1 === n0 + br.surfaces, 'Bring back reads Civil\'s own LandXML into our model (' + JSON.stringify({ br, n0, n1 }) + ')');

const ran = await page.evaluate(() => window.__a3dHub.run('alignment'));
const tool = await fr().evaluate(() => String(window.civilcraft.tool || ''));
ck(ran === true && /align/i.test(tool), 'the hub runs a civil tool (Alignment) in CivilCraft (' + JSON.stringify({ ran, tool }) + ')');
const help = await page.evaluate(() => window.__a3dCivilCraft.act('help'));
ck(help === true, 'Help on the mode\'s bar presses CivilCraft\'s own Help');
await fr().evaluate(() => { const d = document.querySelector('dialog[open]'); if (d) d.close(); });
if (shots) await page.screenshot({ path: path.join(shots, 'v337-civil.png') });

await page.click('#a3d-rail .a3d-railbtn[data-tab="browser"]'); await page.waitForTimeout(600);
const left = await page.evaluate(() => ({ open: window.__a3dCivilCraft.state().open, shown: getComputedStyle(document.querySelector('.a3d-cca')).display, cls: document.body.classList.contains('a3d-ccamode') }));
ck(!left.open && left.shown === 'none' && !left.cls, 'another tab leaves the Civil mode, its session kept (' + JSON.stringify(left) + ')');
await page.evaluate(() => window.__a3dRunCmd('civilcraft')); await page.waitForTimeout(400);
const back = await page.evaluate(() => ({ open: window.__a3dCivilCraft.state().open, pts: document.querySelector('.a3d-cca iframe').contentWindow.civilcraft.project.state.surface.tin.pts.length }));
ck(back.open && back.pts === 25, 'the CIVIL command opens it again where it was (' + JSON.stringify(back) + ')');
ck(away.length === 0, 'nothing left the site (' + away.slice(0, 3).join(' | ') + ')');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
