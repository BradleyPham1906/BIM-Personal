/* bim_phase224_field_check.mjs -- V224's browser check: Field (site/field-panel.js): bearings to the model's points place you
   with their spread, the declination turns a magnetic bearing true, the position marked on the plan; the steps in order,
   one waiting on another, with a photo; one undo each; saved with the project; on a phone.
     node tests/e2e/bim_phase224_field_check.mjs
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
console.log('V224 check, Chromium ' + browser.version());
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV224 !== undefined || (window.__a3dFld && window.__a3dRunCmd), null, { timeout: 60000 });
const ev = (f, a) => page.evaluate(f, a);
// three points of the model and where we stand, at x 20, z -30 (true north is -z here)
const P = await ev(() => [window.__a3dAddPoint(0, 0), window.__a3dAddPoint(40, 0), window.__a3dAddPoint(0, -50)]);
await ev(() => window.__a3dRunCmd('field'));
ck(await ev(() => !!document.getElementById('a3d-fld')), 'FIELD opens the panel');
const opts = await ev(() => [...document.querySelectorAll('#a3d-fld [data-fld="pt"] option')].length);
ck(opts === 4, 'the model\'s three points are offered to sight (' + (opts - 1) + ')');
const brg = (from, to) => { const d = Math.atan2(to[0] - from[0], -(to[1] - from[1])) * 180 / Math.PI; return (d + 360) % 360; };
const me = [20, -30], pts = [[0, 0], [40, 0], [0, -50]];
let u0 = await ev(() => window.__a3dUndoDepth());
// the first bearing through the panel itself: pick, type, Add bearing
await page.selectOption('#a3d-fld [data-fld="pt"]', P[0]);
await page.fill('#a3d-fld [data-fld="az"]', brg(me, pts[0]).toFixed(4));
await page.click('#a3d-fld [data-fldact="sight"]');
ck((await ev(() => window.__a3dUndoDepth())) === u0 + 1, 'a bearing is one undo');
ck((await page.textContent('#a3d-fld [data-fldwhere]')).includes('Two bearings'), 'one bearing does not place you');
await ev((a) => window.__a3dFld.sight(a[0], a[1]), [P[1], brg(me, pts[1])]);
await ev((a) => window.__a3dFld.sight(a[0], a[1]), [P[2], brg(me, pts[2])]);
let W = await ev(() => window.__a3dFld.where());
ck(W && Math.abs(W.p[0] - 20) < 1e-3 && Math.abs(W.p[1] + 30) < 1e-3 && W.spread < 1e-3 && W.pairs === 3, 'three bearings place you at x 20, z -30, spread under a millimetre (the typed one to 4 decimals) (' + JSON.stringify(W) + ')');
ck(/x 20\.00, z -30\.00/.test(await page.textContent('#a3d-fld [data-fldwhere]')), 'the panel shows where you stand');
// a bearing 1 degree off: a spread shows
await ev((a) => window.__a3dFld.sight(a[0], a[1]), [P[0], (brg(me, pts[0]) + 1) % 360]);
W = await ev(() => window.__a3dFld.where());
ck(W.spread > 0.05 && W.pairs === 6, 'a bearing one degree off widens the spread (' + W.spread.toFixed(3) + ' m over ' + W.pairs + ' pairs)');
await ev(() => window.__a3dRunCmd('undo'));
W = await ev(() => window.__a3dFld.where());
ck(W.pairs === 3 && W.spread < 1e-3, 'undo takes the bearing back (' + JSON.stringify(W) + ')');
// the declination: magnetic bearings 10 degrees short, the declination 10 east puts you back
await ev(() => window.__a3dFld.decl(10));
W = await ev(() => window.__a3dFld.where());
ck(W && Math.hypot(W.p[0] - 20, W.p[1] + 30) > 1, 'a declination turns every bearing (' + JSON.stringify(W.p.map((x) => +x.toFixed(2))) + ')');
await ev(() => window.__a3dFld.decl(0));
// the compass: a heading from the device fills the bearing
const h = await ev(() => window.__a3dFld.heading({ webkitCompassHeading: 123.4 }));
ck(Math.abs(h - 123.4) < 1e-9 && (await page.textContent('#a3d-fld [data-fldhead]')).includes('123'), 'a compass heading is shown (magnetic)');
const h2 = await ev(() => window.__a3dFld.heading({ absolute: true, alpha: 90 }));
ck(Math.abs(h2 - 270) < 1e-9, 'an absolute alpha of 90 is a heading of 270');
await page.click('#a3d-fld [data-fldact="compass"]');
ck((await page.inputValue('#a3d-fld [data-fld="az"]')) === '270.0', 'Compass puts the heading in the bearing');
// mark on the plan
await page.click('#a3d-fld [data-fldact="mark"]');
const pt = await ev(() => { const s = window.__a3dFld.known(); return s[s.length - 1]; });
ck(pt && /Field position/.test(pt.name) && Math.abs(pt.at[0] - 20) < 1e-3 && Math.abs(pt.at[1] + 30) < 1e-3, 'Mark puts a point on the plan where you stand (' + (pt && pt.name) + ')');
// the steps
u0 = await ev(() => window.__a3dUndoDepth());
await page.fill('#a3d-fld [data-fld="text"]', 'Mark the anchor holes');
await page.click('#a3d-fld [data-fldact="step"]');
ck((await ev(() => window.__a3dUndoDepth())) === u0 + 1, 'a step is one undo');
const s1 = await ev(() => window.__a3dFld.data().steps[0].id);
const s2 = await ev((a) => window.__a3dFld.step('Drill', [a]), s1);
const s3 = await ev(() => window.__a3dFld.step('Photograph the base', []));
ck((await page.textContent('#a3d-fld [data-fldnext]')).includes('Mark the anchor holes'), 'the next step is the first whose prerequisites are done');
ck(await ev((a) => document.querySelector('#a3d-fld [data-flddone="' + a + '"]').disabled, s2), 'a step waiting on another cannot be ticked');
ck((await ev((a) => window.__a3dFld.done(a, true), s2)) === false, 'nor done through the hook');
await page.check('#a3d-fld [data-flddone="' + s1 + '"]');
ck((await page.textContent('#a3d-fld [data-fldnext]')).includes('Drill'), 'once it is done, the step after it is next');
// a photo: 1200 x 800, kept at 640 px
const png = await ev(() => { const c = document.createElement('canvas'); c.width = 1200; c.height = 800; const g = c.getContext('2d'); g.fillStyle = '#4a8'; g.fillRect(0, 0, 1200, 800); return c.toDataURL('image/png').split(',')[1]; });
await page.setInputFiles('#a3d-fld [data-fldphoto="' + s3 + '"]', { name: 'base.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
await page.waitForSelector('#a3d-fld img.a3d-fld-img', { timeout: 10000 }).catch(() => {});
const img = await ev(() => { const i = document.querySelector('#a3d-fld img.a3d-fld-img'); return i ? [i.naturalWidth, i.naturalHeight, i.src.slice(0, 23)] : null; });
ck(img && img[0] === 640 && img[1] === 427 && img[2] === 'data:image/jpeg;base64,', 'a photo is kept with its step, 640 px JPEG (' + JSON.stringify(img) + ')');
// saved with the project
const saved = JSON.parse(await ev(() => window.__a3dFld.saved()));
ck(saved && saved.sights.length === 3 && saved.steps.length === 3 && saved.steps[0].done && saved.steps[2].photo, 'the bearings, steps and photo are saved with the project');
ck(saved.steps[0].when && /Z$/.test(saved.steps[0].when), 'a step done keeps when');
// a phone
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(200);
const fit = await ev(() => { const r = document.getElementById('a3d-fld').getBoundingClientRect(); return [r.left, r.right, window.innerWidth]; });
ck(fit[0] >= 0 && fit[1] <= fit[2], 'the panel fits a phone (' + fit.map(Math.round).join(', ') + ')');
await page.click('#a3d-fld [data-fldact="close"]');
ck(!(await ev(() => document.getElementById('a3d-fld'))), 'Close closes it');
ck(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
