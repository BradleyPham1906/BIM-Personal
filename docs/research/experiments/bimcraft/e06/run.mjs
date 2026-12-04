// e06 (V309): BimCraft's whole browser edition (the release zip, unchanged) served beside this app on one origin, opened in a
// frame, and handed an IFC by BimCraft's own protocol (handoff.js putHandoff, then ?handoff=<id>). node run.mjs [edition dir]
// (default: the copy committed since V309, runtime/bimcraft-app/0.11.0)
// Measures: does every module load; does the handed model open; page errors; what BimCraft reports.
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../../../..'), ed = path.resolve(process.argv[2] || path.join(root, 'runtime/bimcraft-app/0.11.0'));
const MOUNT = '/runtime/bimcraft-app/0.11.0/';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ifc': 'application/octet-stream' };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]);
  let p = u.startsWith(MOUNT) ? path.join(ed, u.slice(MOUNT.length)) : path.join(root, u);
  if (p.endsWith('/')) p = path.join(p, 'index.html');
  if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + srv.address().port;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1400, height: 900 } }); const errs = [], fails = [];
p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
p.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 200)); });
p.on('requestfailed', (q) => fails.push(q.url().replace(base, '')));
p.on('response', (q) => { if (q.status() >= 400) fails.push(q.status() + ' ' + q.url().replace(base, '')); });
// the host page: our app's origin; the model handed by BimCraft's own handoff.js, then BimCraft opened in a frame
await p.goto(base + '/docs/research/experiments/bimcraft/e06/host.html');
const ifc = fs.readFileSync(path.join(root, 'tests/fixtures/ifc/v177_wall_ifcos.ifc')).toString('base64');
const res = await p.evaluate(async ([mount, b64]) => {
  const H = await import(mount + 'assets/apps/bimcraft/0.11/handoff.js');
  const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const id = H.newHandoffId();
  await H.putHandoff(id, new File([u], 'from-our-app.ifc'), 'bim-personal', {});
  const f = document.createElement('iframe'); f.style.cssText = 'width:100%;height:860px;border:0'; f.src = mount + 'index.html?handoff=' + id;
  document.body.appendChild(f);
  const t0 = performance.now();
  await new Promise((r) => f.onload = r);
  // wait until the handoff was taken (BimCraft removes it from IndexedDB) and the page settles
  let taken = false;
  for (let i = 0; i < 120 && !taken; i++) { await new Promise((r) => setTimeout(r, 500)); taken = !(await H.takeHandoff(id, { waitMs: 0 }).catch(() => null)); }
  await new Promise((r) => setTimeout(r, 4000));
  const d = f.contentDocument;
  return { loadMs: Math.round(performance.now() - t0), taken, title: d.title, text: (d.body.innerText || '').replace(/\s+/g, ' ').slice(0, 600) };
}, [MOUNT, ifc]);
console.log(JSON.stringify(res, null, 1));
await p.screenshot({ path: process.argv[3] || path.join(here, 'shot.png') });
console.log('failed requests: ' + (fails.length ? [...new Set(fails)].slice(0, 15).join(' | ') : 'none'));
console.log('page errors: ' + (errs.length ? errs.slice(0, 8).join(' | ') : 'none'));
await b.close(); srv.close();
