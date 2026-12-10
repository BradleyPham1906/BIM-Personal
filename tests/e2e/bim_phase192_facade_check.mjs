/* bim_phase192_facade_check.mjs -- V192's browser check: Facade (map/facade-panel.js, facade-tex.js): a photo of a wall in
   perspective matched to the wall by four control pairs, a check point giving the error in metres, the picture rectified
   straight onto the face (read back texel by texel), shown in the rendered view, a bad check point labelled not for
   measuring, saved with the project, one undo; on a phone.
     node tests/e2e/bim_phase192_facade_check.mjs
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
console.log('V192 check, Chromium ' + browser.version());
const ev = (f, a) => page.evaluate(f, a);
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__a3dFac && window.__a3dCurvedWall && window.__a3dRunCmd, null, { timeout: 60000 });
// a 10 m wall, 3 m high, along x
const wid = await ev(() => window.__a3dCurvedWall([[0, 0], [10, 0]], [0], 0.2, 3, 'center', false));
ck((await ev(() => { window.__a3dSelectFor([]); return window.__a3dRunCmd('facade'); }), !(await ev(() => document.getElementById('a3d-fac')))), 'FACADE with nothing selected asks for a selection');
await ev((id) => window.__a3dSelectFor([id]), wid);
await ev(() => window.__a3dRunCmd('facade'));
const faces = await ev((id) => window.__a3dFac.faces(id), wid);
ck(faces && faces.length === 2 && faces.every((f) => Math.abs(f.w - 10) < 1e-6 && Math.abs(f.h - 3) < 1e-6), 'FACADE opens on the wall\'s two long faces, 10 x 3 m (' + (faces || []).length + ')');
const F = faces[0];
// the photo: the face seen in perspective, 800 x 500; the left half of the wall red, the right half blue, a white band from t 2 to 3
const Hp = [[60, 4, 90], [3, -70, 380], [0.004, 0.002, 1]];
const ph = (q) => { const w = Hp[2][0] * q[0] + Hp[2][1] * q[1] + 1; return [(Hp[0][0] * q[0] + Hp[0][1] * q[1] + Hp[0][2]) / w, (Hp[1][0] * q[0] + Hp[1][1] * q[1] + Hp[1][2]) / w]; };
const quads = [[[0, 0], [5, 0], [5, 2], [0, 2], '#d02020'], [[5, 0], [10, 0], [10, 2], [5, 2], '#2040d0'], [[0, 2], [10, 2], [10, 3], [0, 3], '#ffffff']]
  .map((q) => ({ pts: q.slice(0, 4).map(ph), col: q[4] }));
const url = await ev((Q) => { const c = document.createElement('canvas'); c.width = 800; c.height = 500; const g = c.getContext('2d'); g.fillStyle = '#303030'; g.fillRect(0, 0, 800, 500);
  for (const q of Q) { g.fillStyle = q.col; g.beginPath(); q.pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); } return c.toDataURL('image/png'); }, quads);
await ev((u) => window.__a3dFac.photo(u), url);
ck((await page.textContent('#a3d-fac [data-facstep]')).includes('Click a point on the photo'), 'with the photo open, the panel asks for a point on the photo');
// one pair through the panel's own canvases: the photo's (0, 0) wall corner, then the wall's lower left corner (it snaps)
const box = async (sel) => page.locator(sel).boundingBox();
const k = await ev(() => { const c = document.querySelector('#a3d-fac [data-faccv="photo"]'); return Math.min(c.width / 800, c.height / 500); });
const pb = await box('#a3d-fac [data-faccv="photo"]'), pcw = await ev(() => document.querySelector('#a3d-fac [data-faccv="photo"]').width);
const p0 = ph([0, 0]);
await page.mouse.click(pb.x + p0[0] * k * pb.width / pcw, pb.y + p0[1] * k * pb.width / pcw);
ck((await page.textContent('#a3d-fac [data-facstep]')).includes('same point on the wall'), 'a click on the photo asks for the same point on the wall');
const wb = await box('#a3d-fac [data-faccv="wall"]'), wcv = await ev(() => { const c = document.querySelector('#a3d-fac [data-faccv="wall"]'); return [c.width, c.height]; });
await page.mouse.click(wb.x + (8 + 3) * wb.width / wcv[0], wb.y + (wcv[1] - 8 - 2) * wb.height / wcv[1]);
const pr1 = await ev(() => [...document.querySelectorAll('#a3d-fac [data-facpairs] li')].map((l) => l.textContent));
ck(pr1.length === 1 && /wall 0\.00, 0\.00 m/.test(pr1[0]), 'a click near the wall\'s corner snaps to it: one pair (' + pr1[0] + ')');
// three more control pairs and a check point, through the hook
for (const q of [[10, 0], [10, 3], [0, 3]]) { await ev((a) => { window.__a3dFac.click('photo', a[0]); window.__a3dFac.click('wall', a[1]); }, [ph(q), q]); }
let R = await ev(() => window.__a3dFac.res());
ck(R && !R.error && R.checks === 0 && R.measurable === false && /no check point/.test(R.why), 'four control pairs fix the picture; with no check point it is not for measuring (' + (R && R.why) + ')');
ck((await page.textContent('#a3d-fac [data-facres]')).includes('Not for measuring'), 'the panel says Not for measuring');
await ev(() => window.__a3dFac.check(true));
await ev((a) => { window.__a3dFac.click('photo', a[0]); window.__a3dFac.click('wall', a[1]); }, [ph([5, 2]), [5, 2]]);
R = await ev(() => window.__a3dFac.res());
ck(R.checks === 1 && R.rms < 0.05 && R.measurable, 'a check point on the wall\'s mid line: ' + (R.rms * 100).toFixed(2) + ' cm RMS (one pair clicked by mouse on the 640 px picture), fit for measuring');
// rectify: one undo; the picture straight on the face, read back
const u0 = await ev(() => window.__a3dUndoDepth());
const out = await ev(() => window.__a3dFac.rectify());
ck(out && out.measurable && (await ev(() => window.__a3dUndoDepth())) === u0 + 1, 'Rectify puts the picture on the wall, one undo');
const tex = await ev(async (id) => { const s = JSON.parse(JSON.stringify(window.__a3dFac.saved(id))); const r = await new Promise((res) => { const im = new Image(); im.onload = () => {
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const at = (s, t) => [...g.getImageData(Math.floor(s / 10 * im.width), Math.floor((1 - t / 3) * im.height), 1, 1).data].slice(0, 3); res({ w: im.width, h: im.height, a: at(2, 1), b: at(8, 1), c: at(5, 2.6), d: at(4.8, 1.9), e: at(5.2, 1.9) }); };
  im.src = window.__a3dFacTex(id); }); return r; }, wid).catch((e) => ({ err: String(e) }));
const red = (p) => p && p[0] > 180 && p[1] < 70 && p[2] < 70, blue = (p) => p && p[2] > 180 && p[0] < 70, white = (p) => p && p[0] > 220 && p[1] > 220 && p[2] > 220;
ck(tex.w === 1000 && tex.h === 300, 'the picture is 100 px a metre: 1000 x 300 for the 10 x 3 m face (' + tex.w + ' x ' + tex.h + ')');
ck(red(tex.a) && blue(tex.b) && white(tex.c) && red(tex.d) && blue(tex.e), 'the perspective is taken out: red left, blue right, the white band on top, the split at 5 m within 0.2 m (' + JSON.stringify([tex.a, tex.b, tex.c, tex.d, tex.e]) + ')');
const sv = await ev((id) => window.__a3dFac.saved(id), wid);
ck(sv && sv.photo && sv.pairs === 5 && sv.checks === 1 && sv.tex === 'data:image/jpeg;base64,', 'saved with the project: the photo, the five pairs, the picture');
// the rendered view shows it
await ev(() => window.__a3dRunCmd('render'));
await page.waitForFunction(() => { const s = window.__a3dFac.rv(); return s.st === 'ready' && s.drew; }, null, { timeout: 90000 }).catch(() => {});
await page.waitForTimeout(800);
const rv = await ev(() => window.__a3dFac.rv());
ck(rv.on && rv.st === 'ready' && rv.drew && rv.fac === 1, 'the rendered view draws the picture on the wall (' + JSON.stringify(rv) + ')');
await ev(() => window.__a3dRunCmd('render'));
// a check point 20 cm off: not for measuring
await ev((a) => { window.__a3dFac.click('photo', a[0]); window.__a3dFac.click('wall', a[1]); }, [ph([2, 1]), [2.2, 1]]);
R = await ev(() => window.__a3dFac.res());
ck(!R.measurable && /over 5 cm/.test(R.why), 'a check point 20 cm off: ' + R.why);
await ev(() => window.__a3dFac.rectify());
ck((await page.textContent('#a3d-fac [data-facon]')).includes('not for measuring'), 'the wall\'s picture is labelled not for measuring');
await ev(() => window.__a3dRunCmd('undo'));
ck((await ev((id) => window.__a3dFac.saved(id), wid)).measurable === true, 'undo brings back the checked picture');
// on a phone
await ev((id) => { window.__a3dFac.close(); window.__a3dSelectFor([id]); window.__a3dFac.open(); }, wid);
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(300);
const fit = await ev(() => { const d = document.getElementById('a3d-fac'); const r = d.getBoundingClientRect(); const c = [...d.querySelectorAll('canvas')].map((x) => x.getBoundingClientRect().right); return [r.left, r.right, Math.max(...c), innerWidth]; });
ck(fit[0] >= 0 && fit[1] <= fit[3] && fit[2] <= fit[1] + 1, 'the panel and its two pictures fit a phone (' + fit.map(Math.round).join(', ') + ')');
ck(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
