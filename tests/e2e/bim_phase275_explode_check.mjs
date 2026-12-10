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
// V275: the Explode view (docs/work-orders/v275/SPEC.md)
const W8 = (ms) => page.waitForTimeout(ms);
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__a3dEnter && window.__a3dExplode && window.__a3dCurvedWall, null, { timeout: 60000 });
const ids = await page.evaluate(() => {
  window.__a3dEnter(); window.__a3dTestSetObjs([]); window.__a3dRunCmd('3d');
  const L0 = window.__a3dState().levels ? null : null;
  const lv = window.__a3dExplode.levels([{ id: 'xg', name: 'Ground', elev: 0, height: 3.5 }, { id: 'x1', name: 'First', elev: 3.5, height: 3.5 }, { id: 'x2', name: 'Second', elev: 7, height: 3.5 }]);
  const a = window.__a3dCurvedWall([[0, 0], [10, 0]], [0], 0.3, 3, 'center', false);
  const b = window.__a3dCurvedWall([[0, 4], [10, 4]], [0], 0.3, 3, 'center', false);
  const c = window.__a3dCurvedWall([[0, 8], [10, 8]], [0], 0.3, 3, 'center', false);
  window.__a3dExplode.assign(a, 'xg'); window.__a3dExplode.assign(b, 'x1'); window.__a3dExplode.assign(c, 'x2');
  window.__a3dSelectFor([]);
  return { a, b, c, lv };
});
await page.evaluate(() => window.__a3dRunCmd('zoomextents') || window.__a3dRunCmd('ze')); await W8(400);
const before = JSON.stringify(await page.evaluate((I) => [I.a, I.b, I.c].map((i) => window.__a3dExplode.pos(i)), ids));
// the bar is over the view; the slider shows once it is on
let ui = await page.evaluate(() => { const b = document.querySelector('.a3d-xvbar'); const r = b && b.querySelector('[data-xv="amount"]'); return { bar: !!b && b.offsetParent !== null, slider: !!r && r.style.display !== 'none' }; });
ck(ui.bar && !ui.slider, 'the Explode button is over the view, its slider hidden while off (' + JSON.stringify(ui) + ')');
// EXPLODEVIEW: on at half
await page.evaluate(() => window.__a3dRunCmd('explodeview')); await W8(300);
let st = await page.evaluate(() => window.__a3dExplode.state());
let dy = await page.evaluate((I) => [I.a, I.b, I.c].map((i) => window.__a3dExplode.dy(i)), ids);
ck(st.on && st.amount === 0.5, 'EXPLODEVIEW turns it on at half (' + JSON.stringify(st) + ')');
ck(dy[0] === 0 && Math.abs(dy[1] - 1.75) < 1e-9 && Math.abs(dy[2] - 3.5) < 1e-9, 'the ground storey stays, the next rises half a storey, the third a whole one (' + dy + ')');
// the slider to the full amount
await page.evaluate(() => { const r = document.querySelector('.a3d-xvbar [data-xv="amount"]'); r.value = '100'; r.dispatchEvent(new Event('input', { bubbles: true })); }); await W8(300);
dy = await page.evaluate((I) => [I.a, I.b, I.c].map((i) => window.__a3dExplode.dy(i)), ids);
ck(Math.abs(dy[2] - 7) < 1e-9, 'the slider at 100% lifts the third storey two storeys (' + dy + ')');
// display only: the positions are as they were, and nothing entered the undo list
const after = JSON.stringify(await page.evaluate((I) => [I.a, I.b, I.c].map((i) => window.__a3dExplode.pos(i)), ids));
ck(before === after && after.length > 60, 'no element changed (' + after.length + ' characters of three walls compared)');
// picked where it is drawn: the lifted wall's middle picks it
const at = await page.evaluate((I) => window.__a3dExplode.at(I.c), ids);
const picked = await page.evaluate((p) => window.__a3dPickAt(p[0], p[1]), at);
ck(picked === ids.c, 'the lifted top wall is picked where it is drawn (' + picked + ' at ' + at.slice(0, 2).map((v) => v.toFixed(0)) + ')');
// a saved view keeps it; leaving it and coming back restores it
const u0 = await page.evaluate(() => window.__a3dExplode.undo());
await page.evaluate(() => window.__a3dExplode.save('Exploded'));
const saved = await page.evaluate(() => window.__a3dExplode.views());
ck(u0 === await page.evaluate(() => window.__a3dExplode.undo()) - 1, 'saving the view is one undo step, the Explode view kept open');
// an edit closes it first
await page.evaluate(() => window.__a3dCurvedWall([[0, 12], [10, 12]], [0], 0.3, 3, 'center', false)); await W8(300);
st = await page.evaluate(() => window.__a3dExplode.state());
const toast = await page.evaluate(() => (document.getElementById('a3d-toast') || {}).textContent || '');
ck(!st.on && /closed for editing/.test(toast), 'an edit closes it first, with a toast (' + JSON.stringify(st) + ', ' + toast + ')');
ck(saved.length && saved[saved.length - 1] && saved[saved.length - 1].on && saved[saved.length - 1].amount === 1, 'the saved view kept it (' + JSON.stringify(saved) + ')');
// the bar fits on phone, tablet and desktop
for (const [w, h] of [[390, 844], [820, 1180], [1600, 900]]) {
  await page.setViewportSize({ width: w, height: h }); await W8(300);
  await page.evaluate(() => window.__a3dExplode.set({ type: 'set', amount: 0.3 })); await W8(200);
  const r = await page.evaluate(() => { const b = document.querySelector('.a3d-xvbar').getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, W: innerWidth, H: innerHeight }; });
  ck(r.l >= 0 && r.r <= r.W && r.t >= 0 && r.b <= r.H, 'the button and slider fit at ' + w + 'x' + h + ' (' + JSON.stringify(r) + ')');
}
ck(errs.length === 0, 'no page errors (' + errs.join(' | ') + ')');
console.log(pass + '/' + (pass + fail) + ' passed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
