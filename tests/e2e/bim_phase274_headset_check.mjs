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
// V274 WO-10: the Headset mode of the rendered view (docs/work-orders/v274/SPEC.md)
const W8 = (ms) => page.waitForTimeout(ms);
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__a3dEnter && window.__a3dHeadset && window.__a3dCurvedWall, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__a3dTestSetObjs([]); window.__a3dRunCmd('3d');
  window.__a3dCurvedWall([[-4, -6], [4, -6]], [0], 0.3, 3, 'center', false); window.__a3dCurvedWall([[-4, 6], [4, 6]], [0], 0.3, 3, 'center', false); });
// started as a tap would: the command
await page.evaluate(() => window.__a3dRunCmd('headset'));
await page.waitForFunction(() => { const s = window.__a3dHeadset.state(); return s.rv && s.drew && s.lensL; }, null, { timeout: 60000 });
await W8(400);
let s = await page.evaluate(() => window.__a3dHeadset.state());
ck(s.on && s.rv, 'HEADSET turns the headset view on, in the rendered view (' + JSON.stringify({ on: s.on, rv: s.rv }) + ')');
ck(/Cardboard v2/.test(s.note), 'the default viewer is Google Cardboard v2 (' + s.note + ')');
ck(s.lensL && s.lensR && Math.abs((s.lensL[0] + s.lensR[0]) / 2 - (await page.evaluate(() => document.getElementById('a3d-rvcanvas').width)) / 2) < 1,
  'the lenses sit either side of the screen\'s middle (' + JSON.stringify([s.lensL, s.lensR]) + ')');
// the picture: two eyes with black between them and outside the lenses' fields
const pix = async () => page.evaluate(() => {
  const c = document.getElementById('a3d-rvcanvas'), o = document.createElement('canvas'); o.width = c.width; o.height = c.height;
  const x = o.getContext('2d'); x.drawImage(c, 0, 0); const H = window.__a3dHeadset.state();
  const at = (px, py) => { const d = x.getImageData(Math.round(px), Math.round(c.height - py), 1, 1).data; return d[0] + d[1] + d[2]; };
  return { w: c.width, h: c.height, L: at(H.lensL[0], H.lensL[1]), R: at(H.lensR[0], H.lensR[1]), mid: at(Math.floor(c.width / 2) - 1, c.height / 2), corner: at(1, 1), data: o.toDataURL().length };
});
let p = await pix();
ck(p.L > 30 && p.R > 30, 'each lens shows a picture (' + JSON.stringify(p) + ')');
ck(p.mid === 0, 'the line between the eyes is black');
// a drag looks around (no motion sensors here); a tap in the middle does not stop it
const q0 = JSON.stringify(s.q);
await page.mouse.move(800, 450); await page.mouse.down(); await page.mouse.move(700, 430, { steps: 5 }); await page.mouse.up();
await W8(300);
s = await page.evaluate(() => window.__a3dHeadset.state());
ck(s.on && JSON.stringify(s.q) !== q0, 'a drag turns the view and the mode stays on');
// the motion sensors: an orientation event turns the head, and the first reading is the start
await page.evaluate(() => { const e = new Event('deviceorientation'); e.alpha = 30; e.beta = 90; e.gamma = 0; window.dispatchEvent(e); });
await page.evaluate(() => { const e = new Event('deviceorientation'); e.alpha = 60; e.beta = 90; e.gamma = 0; window.dispatchEvent(e); });
await W8(300);
s = await page.evaluate(() => window.__a3dHeadset.state());
const yaw = s.q ? Math.atan2(-(-2 * (s.q[0] * s.q[2] + s.q[3] * s.q[1])), (1 - 2 * (s.q[0] * s.q[0] + s.q[1] * s.q[1]))) : null;
ck(s.motion && s.events === 2 && yaw !== null && Math.abs(yaw - Math.PI / 6) < 1e-6, 'the motion sensors turn the head 30 degrees from where it started (' + yaw + ')');
// a viewer's link that is not one is refused; the Properties rows are there
const bad = await page.evaluate(() => window.__a3dHeadset.set('url', 'https://example.com/'));
ck(bad === false, 'a link without viewer settings is refused');
await page.evaluate(() => { window.__a3dSelectFor([]); window.__a3dHeadset.props(); }); await W8(300);
const rows = await page.evaluate(() => { return { any: document.querySelectorAll('[data-propmodel="rendered"]').length, btn: !!document.querySelector('[data-rvheadset]'), url: !!document.querySelector('[data-propmodel="rvhsurl"]'), cam: !!document.querySelector('[data-propmodel="rvhscam"]') }; });
ck(rows.btn && rows.url && rows.cam, 'Properties > View holds Headset, Viewer and Camera behind (' + JSON.stringify(rows) + ')');
// the screen's ppi moves the lenses apart in pixels
const before = s.lensR[0] - s.lensL[0];
await page.evaluate(() => window.__a3dHeadset.set('ppi', 230)); await W8(300);
s = await page.evaluate(() => window.__a3dHeadset.state());
ck(Math.abs((s.lensR[0] - s.lensL[0]) - before / 2) < 1, 'half the ppi, half the lens spacing in pixels (' + before + ' to ' + (s.lensR[0] - s.lensL[0]) + ')');
await page.evaluate(() => window.__a3dHeadset.set('ppi', 460));
// on a phone held sideways
for (const [w, h] of [[844, 390], [1180, 820]]) {
  await page.setViewportSize({ width: w, height: h }); await W8(400);
  // a desktop screen has far fewer pixels an inch than a phone: the ppi that puts the lenses a quarter in from each side
  await page.evaluate(() => { const c = document.getElementById('a3d-rvcanvas'); window.__a3dHeadset.set('ppi', Math.max(100, Math.round(Math.min(c.width / 2 * 0.0254 / 0.064, c.height * 0.8 * 0.0254 / 0.031)))); });
  await W8(500);
  p = await pix();
  ck(p.L > 30 && p.R > 30 && p.mid === 0, 'two eyes at ' + w + 'x' + h + ' (' + JSON.stringify([p.L, p.R, p.mid]) + ')');
}
await page.setViewportSize({ width: 1600, height: 900 }); await W8(400);
await page.evaluate(() => window.__a3dHeadset.set('ppi', 460));
// a tap at the edge stops it; the rendered view stays
const cb = await page.evaluate(() => { const b = document.getElementById('a3d-rvcanvas').getBoundingClientRect(); return { x: b.left + 6, y: b.top + b.height / 2 }; });
await page.mouse.click(cb.x, cb.y); await W8(300);
s = await page.evaluate(() => window.__a3dHeadset.state());
ck(!s.on && s.rv, 'a tap at the edge stops the headset view; the rendered view stays');
// again, and Escape stops it
await page.evaluate(() => window.__a3dRunCmd('headset')); await W8(800);
ck((await page.evaluate(() => window.__a3dHeadset.state().on)), 'HEADSET again starts it');
await page.keyboard.press('Escape'); await W8(300);
ck(!(await page.evaluate(() => window.__a3dHeadset.state().on)), 'Escape stops it');
ck(errs.length === 0, 'no page errors (' + errs.join(' | ') + ')');
console.log(pass + '/' + (pass + fail) + ' passed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
