/* bim_phase205_splats_check.mjs -- V205 WO-06's browser check: a .splat capture as a backdrop in the rendered view
   (render/splat-layer.js, render/splat-draw.js): opened, drawn, on its own layer, placed, kept with the project, removed.
     node tests/e2e/bim_phase205_splats_check.mjs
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
const boot = async () => {
  await page.goto(base + '/canvas_v10.html');
  await page.waitForFunction(() => window.__acad3dV205 && window.__a3dSplat && window.__a3dRendered, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
  await page.waitForTimeout(500);
};
const ev = (f, a) => page.evaluate(f, a);
// a capture: a 41 x 41 sheet of red splats, 8 m across, upright, in x and y
function capture() {
  const n = 41 * 41, b = new ArrayBuffer(32 * n), dv = new DataView(b);
  let k = 0;
  for (let i = 0; i < 41; i++) for (let j = 0; j < 41; j++) {
    const o = 32 * k++;
    dv.setFloat32(o, -4 + i * 0.2, true); dv.setFloat32(o + 4, -4 + j * 0.2, true); dv.setFloat32(o + 8, 0, true);
    for (let s = 0; s < 3; s++) dv.setFloat32(o + 12 + 4 * s, 0.15, true);
    dv.setUint8(o + 24, 230); dv.setUint8(o + 25, 20); dv.setUint8(o + 26, 20); dv.setUint8(o + 27, 255);
    dv.setUint8(o + 28, 255); dv.setUint8(o + 29, 128); dv.setUint8(o + 30, 128); dv.setUint8(o + 31, 128);
  }
  return Array.from(new Uint8Array(b));
}
// the rendered canvas's centre pixel, once the picture has settled
const centre = async () => { await page.waitForTimeout(1500); return ev(() => { const c = document.getElementById('a3d-rvcanvas'); if (!c) return null;
  const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const x = o.getContext('2d'); x.drawImage(c, 0, 0);
  return Array.from(x.getImageData(Math.floor(c.width / 2), Math.floor(c.height / 2), 1, 1).data); }); };
const red = (p) => !!p && p[0] > p[1] + 60 && p[0] > p[2] + 60;
// how many pixels of the picture are red
const reds = async () => { await page.waitForTimeout(1500); return ev(() => { const c = document.getElementById('a3d-rvcanvas'); if (!c) return -1;
  const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const x = o.getContext('2d'); x.drawImage(c, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > d[i + 1] + 60 && d[i] > d[i + 2] + 60) n++; return n; }); };
console.log('V205 splats check, Chromium ' + browser.version());
await boot();

// 1. the rendered view on, a white studio: the centre is not red
let r = await ev(() => window.__a3dRendered(true));
ck(r.on && r.state === 'ready', 'the rendered view is on (' + r.state + (r.err ? ', ' + r.err : '') + ')');
await ev(() => window.__a3dRenderedSet('sky', 'white'));
const before = await reds();
ck(before === 0, 'before a capture no pixel is red (' + before + ')');

// 2. a .splat opened: a record, its layer (not made current), shown in the rendered view
const cur = await ev(() => window.__a3dActiveLayer ? window.__a3dActiveLayer() : null);
const id = await ev((b) => window.__a3dSplat.open(b, 'sheet.splat'), capture());
ck(typeof id === 'string', 'the capture is opened (' + id + ')');
let L = await ev(() => window.__a3dSplat.list());
ck(L.length === 1 && L[0].n === 1681 && L[0].kept === 1681 && L[0].placed === false, 'one record, 1681 splats, not placed');
const ly = await ev(() => window.__a3dSplat.layer());
ck(ly && ly.visible && !ly.current, 'the layer Splat backdrop is made, shown and not made current');
ck(cur === null || JSON.stringify(cur) === JSON.stringify(await ev(() => window.__a3dActiveLayer ? window.__a3dActiveLayer() : null)), 'the current layer is unchanged');
ck(JSON.stringify(await ev(() => window.__a3dSplat.items())) === JSON.stringify(['sp' + id]), 'the rendered view draws it');
const after = await reds();
console.log('cam', JSON.stringify(await ev(() => window.__a3dCamState ? window.__a3dCamState() : null)));
ck(after > 2000, 'the capture is drawn: ' + after + ' red pixels');
const flat = await ev(() => window.__a3dFlat());
await ev((f) => window.__a3dFlat(!f), flat);
const other = await reds();
ck(other > 500, 'in the ' + (flat ? '3D' : 'plan') + ' view too: ' + other + ' red pixels');
await ev((f) => window.__a3dFlat(f), flat);
ck((await ev(() => window.__a3dSplat.stats())).meshes >= 1, 'the picture holds the capture\'s mesh');

// 3. Properties, View (no selection): its row and three buttons
const props = await ev(() => { const b = document.querySelector('#a3d-propsbody'); return b ? b.textContent : ''; });
ck(/sheet\.splat, 1,681 splats; Not placed/.test(props), 'Properties says what it is and that it is not placed');
ck(await ev((i) => ['place', 'flip', 'remove'].every((a) => !!document.querySelector('[data-splatact="' + a + ':' + i + '"]')), id), 'Place, Upside down and Remove are there');

// 4. the layer off: not drawn; on again: drawn
await ev((l) => window.__a3dLayerSet(l, 'visible', false), ly.id);
ck((await ev(() => window.__a3dSplat.items())).length === 0, 'its layer off: not drawn');
ck((await reds()) === 0, 'its layer off: no red pixels');
await ev((l) => window.__a3dLayerSet(l, 'visible', true), ly.id);
ck((await ev(() => window.__a3dSplat.items())).length === 1, 'its layer on: drawn again');

// 5. the placement tool: a click on the capture, then on the model or the ground; Esc stops it
ck(await ev((i) => window.__a3dSplat.placeStart(i), id), 'Place starts');
const box = await page.evaluate(() => { const c = document.getElementById('a3d-rvcanvas') || document.querySelector('#a3d-root canvas'); const b = c.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
await page.mouse.click(box.x, box.y);
let pl = await ev(() => window.__a3dSplat.placing());
ck(pl && pl.pts.length === 1, 'a click on the capture takes a capture point (' + (pl && JSON.stringify(pl.pts)) + ')');
await page.mouse.click(box.x + 40, box.y + 120);
pl = await ev(() => window.__a3dSplat.placing());
ck(pl && pl.pts.length === 2, 'a second click takes a model point');
ck((await ev(() => window.__a3dSelSet().length)) === 0, 'the clicks selected nothing');
await page.keyboard.press('Escape');
ck((await ev(() => window.__a3dSplat.placing())) === null, 'Esc stops the tool');

// 6. two pairs given: scale 2, turned, the error none
const err = await ev((i) => window.__a3dSplat.place(i, [0, 0, 0], [1, 0, 0], [10, 0, 10], [10, 0, 12]), id);
L = await ev(() => window.__a3dSplat.list());
ck(Math.abs(err) < 1e-9 && L[0].placed && Math.abs(L[0].T.s - 2) < 1e-9 && Math.abs(L[0].T.rot - Math.PI / 2) < 1e-9, 'placed by two pairs: scale 2, a quarter turn, error 0');
await ev((i) => window.__a3dSplat.flip(i), id);
ck((await ev(() => window.__a3dSplat.list()))[0].T.flip === true, 'Upside down turns it over');

// 6b. a large capture (400,000 splats): ordered in the worker, drawn, no errors; then removed
const big = await ev(() => { const n = 400000, b = new ArrayBuffer(32 * n), dv = new DataView(b);
  for (let k = 0; k < n; k++) { const o = 32 * k; dv.setFloat32(o, (k % 632) * 0.01 - 3.16, true); dv.setFloat32(o + 4, Math.floor(k / 632) * 0.01 - 3.16, true); dv.setFloat32(o + 8, 0.5, true);
    for (let s = 0; s < 3; s++) dv.setFloat32(o + 12 + 4 * s, 0.02, true);
    dv.setUint8(o + 24, 20); dv.setUint8(o + 25, 20); dv.setUint8(o + 26, 230); dv.setUint8(o + 27, 255); dv.setUint8(o + 28, 255); dv.setUint8(o + 29, 128); dv.setUint8(o + 30, 128); dv.setUint8(o + 31, 128); }
  return window.__a3dSplat.open(new Uint8Array(b), 'big.splat'); });
const blues = async () => { await page.waitForTimeout(2500); return ev(() => { const c = document.getElementById('a3d-rvcanvas');
  const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const x = o.getContext('2d'); x.drawImage(c, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 2] > d[i] + 60 && d[i + 2] > d[i + 1] + 60) n++; return n; }); };
const nb = await blues();
ck(typeof big === 'string' && nb > 1000 && await ev(() => window.__a3dSplat.worker()), 'a 400,000-splat capture is ordered in a worker and drawn: ' + nb + ' blue pixels');
await ev((i) => window.__a3dSplat.remove(i), big);
// 7. kept with the project: the record saved, the capture read back from the browser after a reload
await page.waitForTimeout(2500);
await boot();
L = await ev(() => window.__a3dSplat.list());
ck(L.length === 1 && L[0].id === id && L[0].T.flip === true, 'after a reload the record is back');
await ev((i) => window.__a3dSplat.items(), id);
await page.waitForFunction((i) => { const d = window.__a3dSplat.data(i); return d && d !== 'loading'; }, id, { timeout: 10000 });
ck(JSON.stringify(await ev((i) => window.__a3dSplat.data(i), id)) === '{"n":1681}', 'its splats are read back from the browser');

// 8. Remove, then undo brings the record back
await ev((i) => window.__a3dSplat.remove(i), id);
ck((await ev(() => window.__a3dSplat.list())).length === 0 && (await ev(() => window.__a3dSplat.items())).length === 0, 'Remove takes it away');
await ev(() => window.__a3dRunCmd('undo'));
ck((await ev(() => window.__a3dSplat.list())).length === 1, 'undo brings the record back');

// 9. a file that is not a capture
const bad = await ev(() => window.__a3dSplat.open([1, 2, 3], 'bad.splat'));
ck(bad === null, 'a file whose length is not a multiple of 32 is refused');

ck(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
console.log(pass + '/' + (pass + fail) + ' passed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
