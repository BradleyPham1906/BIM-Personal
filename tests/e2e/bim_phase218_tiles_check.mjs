/* bim_phase218_tiles_check.mjs -- V218 browser check: Site, 3D Tiles (map/tiles3d-layer.js): an Earth-centred tileset built
   here (a glb root, b3dm children with RTC_CENTER, an external tileset) placed about the site, coarse from far and fine
   from near in the rendered view, its credit shown, the source saved and undone.
     node tests/e2e/bim_phase218_tiles_check.mjs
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
/* ---------- the tileset, made here ---------- */
const pad4 = (b, c) => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4, c)]);
const glbBox = (w, h, d, rgb) => {   /* a box standing on y = 0, glTF y-up */
  const x = w / 2, z = d / 2, P = [], I = [];
  const v = [[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z], [-x, h, -z], [x, h, -z], [x, h, z], [-x, h, z]];
  v.forEach((p) => P.push(...p));
  I.push(0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7);
  const pb = Buffer.from(new Float32Array(P).buffer), ib = Buffer.from(new Uint16Array(I).buffer), bin = pad4(Buffer.concat([pb, ib]), 0);
  const J = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [...rgb, 1] } }],
    buffers: [{ byteLength: bin.length }], bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: pb.length }, { buffer: 0, byteOffset: pb.length, byteLength: ib.length }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 8, type: 'VEC3', min: [-x, 0, -z], max: [x, h, z] }, { bufferView: 1, componentType: 5123, count: I.length, type: 'SCALAR' }] };
  const js = pad4(Buffer.from(JSON.stringify(J)), 32), H = Buffer.alloc(12);
  H.write('glTF', 0); H.writeUInt32LE(2, 4); H.writeUInt32LE(12 + 8 + js.length + 8 + bin.length, 8);
  const c = (len, type) => { const b = Buffer.alloc(8); b.writeUInt32LE(len, 0); b.write(type, 4); return b; };
  return Buffer.concat([H, c(js.length, 'JSON'), js, c(bin.length, 'BIN\0'), bin]);
};
const b3dm = (glb, rtc) => {
  const ft = pad4(Buffer.from(JSON.stringify({ BATCH_LENGTH: 0, RTC_CENTER: rtc })), 32), h = Buffer.alloc(28);
  h.write('b3dm', 0); h.writeUInt32LE(1, 4); h.writeUInt32LE(28 + ft.length + glb.length, 8); h.writeUInt32LE(ft.length, 12);
  return Buffer.concat([h, ft, glb]);
};
const LAT = 39.95, LON = -75.16, H0 = 30, D = Math.PI / 180;
const ecef = (lo, la, h) => { const e2 = 0.00669437999014, a = 6378137, N = a / Math.sqrt(1 - e2 * Math.sin(la) ** 2); return [(N + h) * Math.cos(la) * Math.cos(lo), (N + h) * Math.cos(la) * Math.sin(lo), (N * (1 - e2) + h) * Math.sin(la)]; };
const O = ecef(LON * D, LAT * D, H0), sl = Math.sin(LAT * D), cl = Math.cos(LAT * D), so = Math.sin(LON * D), co = Math.cos(LON * D);
const ENU = [-so, co, 0, 0, -sl * co, -sl * so, cl, 0, cl * co, cl * so, sl, 0, O[0], O[1], O[2], 1];   /* east, north, up at the site, 30 m up */
const dir = fs.mkdtempSync(path.join(root, 'tests', 'e2e', '.tiles218-'));
const rel = '/' + path.relative(root, dir).split(path.sep).join('/');
fs.writeFileSync(path.join(dir, 'root.glb'), glbBox(60, 12, 30, [0.6, 0.6, 0.6]));
fs.writeFileSync(path.join(dir, 'east.b3dm'), b3dm(glbBox(16, 20, 16, [0.8, 0.4, 0.3]), [20, 0, 0]));   /* RTC 20 m east (tileset frame) */
fs.writeFileSync(path.join(dir, 'west.b3dm'), b3dm(glbBox(16, 26, 16, [0.3, 0.5, 0.8]), [-20, 0, 0]));
fs.mkdirSync(path.join(dir, 'sub'));
fs.writeFileSync(path.join(dir, 'sub', 'tower.glb'), glbBox(8, 40, 8, [0.4, 0.7, 0.4]));
fs.writeFileSync(path.join(dir, 'sub', 'tileset.json'), JSON.stringify({ asset: { version: '1.1' }, geometricError: 0,
  root: { geometricError: 0, boundingVolume: { sphere: [0, 25, 20, 25] }, transform: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 25, 0, 1], content: { uri: 'tower.glb' } } }));
fs.writeFileSync(path.join(dir, 'tileset.json'), JSON.stringify({ asset: { version: '1.1' }, geometricError: 500,
  root: { transform: ENU, geometricError: 40, refine: 'REPLACE', boundingVolume: { box: [0, 0, 20, 40, 0, 0, 0, 40, 0, 0, 0, 20] }, content: { uri: 'root.glb' },
    children: [
      { geometricError: 0, boundingVolume: { sphere: [20, 0, 10, 15] }, content: { uri: 'east.b3dm' } },
      { geometricError: 0, boundingVolume: { sphere: [-20, 0, 13, 18] }, content: { uri: 'west.b3dm' } },
      { geometricError: 0, boundingVolume: { sphere: [0, 25, 20, 25] }, content: { uri: 'sub/tileset.json' } }] } }));
const tsUrl = base + rel + '/tileset.json';
const cleanup = () => fs.rmSync(dir, { recursive: true, force: true });
process.on('exit', cleanup);

const boot = async () => {
  await page.goto(base + '/canvas_v10.html');
  await page.waitForFunction(() => window.__a3dTiles && window.__a3dRendered && window.__a3dCamSet && window.__a3dRunAct && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
};
console.log('V218 check, Chromium ' + browser.version());
await boot();
const T = (f, ...a) => page.evaluate(([f, a]) => window.__a3dTiles[f](...a), [f, a]);
const until = (fn, arg, ms = 30000) => page.waitForFunction(fn, arg, { timeout: ms }).then(() => true, () => false);

// 1. the ribbon opens the panel; an Earth-centred set needs the site's place
await page.evaluate(() => window.__a3dRunAct('bim:tiles3d'));
ck(await page.locator('#a3d-til').isVisible(), 'Site, 3D Tiles opens the panel');
ck(await T('add', 'file:///x/tileset.json', '') === null, 'a file address is refused');
await page.fill('#a3d-til [data-til="url"]', tsUrl);
await page.fill('#a3d-til [data-til="credit"]', 'Test city (made by the suite)');
await page.click('#a3d-til [data-tilact="add"]');
const id = JSON.parse(await T('saved'))[0].id;
await page.evaluate(() => window.__a3dCamSet({ pitch: 0.5, yaw: 0.6, dist: 5000 }));
await page.evaluate(() => window.__a3dRendered(true));
await until(() => { var s = window.__a3dTiles.sets(); var k = Object.keys(s)[0]; return k && s[k].st !== 'loading'; });
let S = (await T('sets'))[id];
ck(S && S.st === 'error' && /give the site its place/.test(S.err), 'without the site\'s place it says what to do (' + (S && S.err) + ')');

// 2. with the site's place: read, placed about the site, coarse from far
await T('remove', id);
await T('site', 39.95, -75.16);
const id2 = await T('add', tsUrl, 'Test city (made by the suite)');
await until(() => { var s = window.__a3dTiles.sets(); var k = Object.keys(s)[0]; return k && s[k].st === 'ok' && s[k].tiles >= 1; });
S = (await T('sets'))[id2];
ck(S && S.st === 'ok' && S.ecef && S.version === '1.1', 'the tileset is read as Earth-centred, version 1.1');
ck(S && Math.abs(S.root[0]) < 0.01 && Math.abs(S.root[1] - 50) < 0.01 && Math.abs(S.root[2]) < 0.01, 'its root sits on the site, 30 m up the ellipsoid plus 20 m (' + (S && S.root.map((v) => v.toFixed(2))) + ')');
ck(JSON.stringify(await T('shown')) === JSON.stringify([base + rel + '/root.glb']), 'from 5 km only the coarse root is drawn');
ck(Math.abs(await T('lowest') - 30) < 0.05 && Math.abs(S.auto - 30) < 0.05, 'the first tile\'s base is 30 m up; auto height puts it on the ground');

// 3. near: the finer tiles replace it, the external tileset is read on the way
await page.evaluate(() => window.__a3dCamSet({ pitch: 0.4, yaw: 0.6, dist: 60 }));
const fine = await until((b) => { var s = window.__a3dTiles.shown(); return s.indexOf(b + '/east.b3dm') >= 0 && s.indexOf(b + '/west.b3dm') >= 0 && s.indexOf(b + '/sub/tower.glb') >= 0; }, base + rel);
ck(fine, 'from 60 m the east and west b3dm tiles and the external set\'s tower are drawn (' + (await T('shown')).map((u) => u.replace(/^.*\//, '')).join(', ') + ')');
ck(!(await T('shown')).some((u) => /root\.glb$/.test(u)), 'REPLACE: the coarse root is no longer drawn');
const sel = await T('select', id2, [0, 50, 20000], 800);
ck(sel && sel.length === 1, 'from 20 km the selection is the root alone');
ck((await page.evaluate(() => window.__a3dRendered())).drew === true, 'the rendered view drew the frame');
ck(/Test city/.test(await page.locator('#a3d-til-credit').innerText()), 'the source\'s credit is shown over the rendered view');

// 4. hide, height, undo, saved
await page.locator('#a3d-til [data-tilon="' + id2 + '"]').uncheck();
await until(() => window.__a3dTiles.shown().length === 0, null, 5000);
ck((await T('shown')).length === 0, 'unticked, nothing is drawn');
await page.evaluate(() => window.__a3dRunCmd('undo'));
await until(() => window.__a3dTiles.shown().length > 0, null, 5000);
ck(JSON.parse(await T('saved'))[0].on === true, 'one undo shows it again');
await page.fill('#a3d-til [data-tiloff="' + id2 + '"]', '12.5');
await page.locator('#a3d-til [data-tiloff="' + id2 + '"]').dispatchEvent('change');
const sv = JSON.parse(await T('saved'));
ck(sv.length === 1 && sv[0].hOff === 12.5 && sv[0].url === tsUrl && sv[0].credit && !('tiles' in sv[0]), 'the project keeps the source (address, credit, height), never its tiles');
await page.evaluate(() => window.__a3dRendered(false));
await until(() => !document.getElementById('a3d-til-credit'), null, 5000);
ck(await page.locator('#a3d-til-credit').count() === 0, 'the credit goes with the rendered view');

for (const [w, h, nm] of [[390, 844, 'phone'], [820, 1180, 'tablet'], [1600, 900, 'desktop']]) {
  await page.setViewportSize({ width: w, height: h });
  const b = await page.locator('#a3d-til').boundingBox();
  ck(b && b.x >= 0 && b.x + b.width <= w + 1, 'the panel fits on ' + nm + ' (' + Math.round(b.x) + ',' + Math.round(b.width) + ',' + w + ')');
}
await T('close');
ck(await page.locator('#a3d-til').count() === 0, 'Close removes the panel');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
await browser.close(); srv.close();
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
