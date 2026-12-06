/* bim_phase347a_open_any_file_check.mjs -- V347a's browser check: open any file (io/file-route.js). A file dropped on
   the app goes to the app that reads it: a project file opens as a project; a sister app's own file goes to its tab; a
   DWG, read by several, asks which, and the choice is offered first next time; a PDF goes to Markup when chosen.
     node tests/e2e/bim_phase347a_open_any_file_check.mjs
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
const errs = [], away = [];
const watch = (page) => {
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
  page.on('request', (q) => { const u = q.url(); if (!u.startsWith(base) && !/^(data|blob|about):/.test(u)) away.push(u.slice(0, 120)); });
};
const boot = async (page) => {
  await page.goto(base + '/canvas_v10.html');
  await page.waitForFunction(() => window.__acad3dV347a && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
};
console.log('V347a check, Chromium ' + browser.version());
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } }); watch(page);
await boot(page);
const b64 = (p) => fs.readFileSync(path.join(root, p)).toString('base64');
const drop = (name, data) => page.evaluate(([name, data]) => {
  const u = Uint8Array.from(atob(data), (c) => c.charCodeAt(0)), dt = new DataTransfer();
  dt.items.add(new File([u], name));
  const t = document.getElementById('a3d-canvas') || document.body;
  t.dispatchEvent(new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true }));
  return t.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
}, [name, data]);
const dlg = () => page.evaluate(() => { const d = document.getElementById('a3d-filedlg'); return d ? [...d.querySelectorAll('[data-a3dfd]')].map((b) => b.getAttribute('data-a3dfd')) : null; });
const frame = (app) => page.frames().find((x) => new RegExp(app + '-app/[0-9.]+/').test(x.url()));

// 1. a project file opens as a project, in a tab of its own
const n0 = await page.evaluate(() => window.__a3dDocs.open().length);
const env = await page.evaluate(() => window.__a3dProjectEnvelope());
await drop('Other.acad3d.json', Buffer.from(env).toString('base64'));
await page.waitForTimeout(800);
const n1 = await page.evaluate(() => window.__a3dDocs.open().length);
ck(n1 === n0 + 1 && (await dlg()) === null, 'a dropped project file opens as a project, in a tab of its own, without a question (' + n0 + ' -> ' + n1 + ')');

// 2. a DWG: several apps read it, so the person is asked; CAD chosen, it opens there
await drop('kitchen.dwg', b64('tests/fixtures/dwg/kitchen-equipment.dwg'));
await page.waitForTimeout(300);
const ask1 = await dlg();
ck(JSON.stringify(ask1) === JSON.stringify(['app', 'civil', 'cad', 'takeoff', 'model', 'cancel']), 'a dropped DWG asks which app: our model first, then the sister apps that read it (' + JSON.stringify(ask1) + ')');
await page.click('#a3d-filedlg [data-a3dfd="cad"]');
await page.waitForFunction(() => window.__a3dCadCraft ? window.__a3dCadCraft.state().ready : document.body.classList.contains('a3d-kcamode'), null, { timeout: 90000 });
await page.waitForFunction(() => { const f = document.querySelector('.a3d-kca iframe'); const c = f && f.contentWindow.cadcraft; return c && c.doc && c.doc.model && c.doc.model.size > 0; }, null, { timeout: 30000 }).catch(() => {});
const cad = await frame('cadcraft').evaluate(() => ({ ents: window.cadcraft.doc.model.size, name: String(window.cadcraft.doc.name || window.cadcraft.doc.fileName || '') }));
ck(cad.ents > 0, 'chosen, CAD opens the drawing itself (' + JSON.stringify(cad) + ')');

// 3. the next DWG offers CAD first
await page.click('#a3d-ribbon [data-ribtab="arch"]'); await page.waitForTimeout(300);
await drop('again.dwg', b64('tests/fixtures/dwg/kitchen-equipment.dwg'));
await page.waitForTimeout(300);
const ask2 = await dlg();
ck(ask2 && ask2[0] === 'cad', 'the next DWG offers CAD first (' + JSON.stringify(ask2) + ')');
await page.click('#a3d-filedlg [data-a3dfd="cancel"]');

// 4. a PDF to Markup
await drop('sheet.pdf', b64('runtime/markupcraft-app/0.12.1/assets/apps/markupcraft/0.12.1/samples/markupcraft-sample.pdf'));
await page.waitForTimeout(300);
const ask3 = await dlg();
await page.click('#a3d-filedlg [data-a3dfd="markup"]');
await page.waitForFunction(() => { const f = document.querySelector('.a3d-mca iframe'); return f && f.contentWindow.markupcraft && f.contentWindow.markupcraft.files.some((x) => x.name === 'sheet.pdf'); }, null, { timeout: 90000 }).catch(() => {});
const mk = await frame('markupcraft').evaluate(() => window.markupcraft.files.map((f) => f.name));
ck(JSON.stringify(ask3) === JSON.stringify(['civil', 'takeoff', 'markup', 'cancel']) && mk.includes('sheet.pdf'), 'a PDF asks Civil, Takeoff or Markup; Markup chosen, it is a sheet there (' + JSON.stringify({ ask3, mk }) + ')');

// 5. a sister app's own file goes to its tab without a question
const kind = await page.evaluate(() => window.__a3dRoute.targets(window.__a3dRoute.kind('Frame.detailcraft', '')));
ck(JSON.stringify(kind) === '["detail"]', 'a .detailcraft file goes to Detail, without a question (' + JSON.stringify(kind) + ')');

ck(away.length === 0, 'nothing left the site (' + away.slice(0, 3).join(' | ') + ')');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' of ' + (pass + fail));
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
