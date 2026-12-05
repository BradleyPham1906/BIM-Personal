// V337 experiment: does CivilCraft's browser edition run from a sub-folder with no special headers (as GitHub Pages
// serves it), with no request leaving the site, and does it read a LandXML surface written the way the app writes one
// (terrain/breaklines.js bimLandXmlSurface: <P id> north east z, <F> one-based faces)?
// Usage: node run.mjs <the unzipped civilcraft-browser-edition-v0.12.1 folder>
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';

const ED = path.resolve(process.argv[2] || '');
if (!fs.existsSync(path.join(ED, 'index.html'))) { console.error('usage: node run.mjs <edition folder>'); process.exit(2); }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (!u.startsWith('/civil/')) { r.writeHead(404); return r.end(); }
  let f = path.join(ED, u.slice('/civil/'.length));
  if (f.endsWith(path.sep) || u === '/civil/') f = path.join(f, 'index.html');
  if (!f.startsWith(ED) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(r);
});
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
const base = 'http://127.0.0.1:' + srv.address().port;

// a 5 x 5 grid, 2 m apart, a plane z = 100 + 0.1 e + 0.05 n (so a read can be checked exactly), two faces per square
const N = 5, pts = [], faces = [];
for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const n = 1000 + 2 * i, e = 5000 + 2 * j; pts.push([n, e, 100 + 0.1 * (e - 5000) + 0.05 * (n - 1000)]); }
for (let i = 0; i < N - 1; i++) for (let j = 0; j < N - 1; j++) { const a = i * N + j + 1, b = a + 1, c = a + N, d = c + 1; faces.push([a, b, d], [a, d, c]); }
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<LandXML xmlns="http://www.landxml.org/schema/LandXML-1.2" version="1.2">' +
  '<Units><Metric linearUnit="meter" areaUnit="squareMeter" volumeUnit="cubicMeter"/></Units><Surfaces><Surface name="Existing ground">' +
  '<Definition surfType="TIN"><Pnts>' + pts.map((p, k) => '<P id="' + (k + 1) + '">' + p.map((v) => v.toFixed(4)).join(' ') + '</P>').join('') +
  '</Pnts><Faces>' + faces.map((f) => '<F>' + f.join(' ') + '</F>').join('') + '</Faces></Definition></Surface></Surfaces></LandXML>\n';

const out = { served: base + '/civil/', console_errors: [], page_errors: [], left_the_site: [], failed: [] };
const browser = await chromium.launch();
const page = await browser.newPage();
page.on('console', (m) => { if (m.type() === 'error') out.console_errors.push(m.text().slice(0, 200)); });
page.on('pageerror', (e) => out.page_errors.push(String(e).slice(0, 200)));
page.on('request', (q) => { if (!q.url().startsWith(base) && !/^(data|blob):/.test(q.url())) out.left_the_site.push(q.url().slice(0, 120)); });
page.on('requestfailed', (q) => out.failed.push(q.url().slice(0, 120)));
const t0 = Date.now();
await page.goto(base + '/civil/index.html');
await page.waitForFunction(() => window.civilcraft && window.civilcraft.project, null, { timeout: 90000 });
out.ready_ms = Date.now() - t0;
out.isolated = await page.evaluate(() => self.crossOriginIsolated === true);
out.read = await page.evaluate(async (text) => {
  await window.civilcraft.openText(text, 'site.xml');
  const p = window.civilcraft.project, s = p.state, tin = s.surface && s.surface.tin;
  const P = tin.pts, F = tin.faces;
  // the plane the file was written from: z = 100 + 0.1 (east - 5000) + 0.05 (north - 1000); CivilCraft's x is east, y north
  let dz = 0;
  for (const q of P) { const v = q.length ? q : [q.x, q.y, q.z]; dz = Math.max(dz, Math.abs(v[2] - (100 + 0.1 * (v[0] - 5000) + 0.05 * (v[1] - 1000)))); }
  return { units: s.units, surface_keys: Object.keys(tin), points: P.length, faces: F.length > 3 * 32 ? F.length / 3 : F.length,
    first: Array.from(P[0].length ? P[0] : [P[0].x, P[0].y, P[0].z]), max_height_error: dz };
}, xml);
await browser.close();
srv.close();
console.log(JSON.stringify(out, null, 1));
