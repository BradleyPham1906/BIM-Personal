/* bim_phase335_rest_check.mjs -- V335's browser check (docs/research/plan-building-handover.md): the rest of the
   audit's section 3. v181's escape routes are gone from Analyze; the Build tab's Component and Load Family start
   BimCraft's; the building's element schedules are BimCraft's (the site's stay); Properties has no Edit Type or type
   selector; the app's own library still opens.
     node tests/e2e/bim_phase335_rest_check.mjs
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
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
console.log('V335 check, Chromium ' + browser.version());
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV309 && window.__a3dRunCmd, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__a3dTestSetObjs([]); });
await page.waitForTimeout(1000);
await page.evaluate(() => { window.__ran = []; window.__a3dHub.on('hub.ran', (d) => window.__ran.push(d)); });
const handed = async (act, cap) => {
  await page.evaluate(() => { window.__ran = []; });
  await page.evaluate((a) => window.__a3dRunAct(a), act);
  await page.waitForFunction((c) => window.__ran.some((d) => d.cap === c), cap, { timeout: 45000 }).catch(() => {});
  const ok = await page.evaluate((c) => window.__ran.some((d) => d.cap === c && d.block === 'bimcraft' && d.ok), cap);
  await page.click('#a3d-rail .a3d-railbtn[data-tab="browser"]').catch(() => {});
  await page.waitForTimeout(300);
  return ok;
};
ck(await handed('bim:component', 'family.place'), 'Component on the Build tab starts BimCraft\'s Component');
ck(await handed('bim:famimport', 'family.load'), 'Load Family on the Build tab starts BimCraft\'s Load Family');
const cards = await page.evaluate(() => (window.__a3dAnalyzeCards() || []).map((x) => x.id));
ck(cards.indexOf('egress') < 0 && cards.indexOf('areas') >= 0, 'Analyze has no escape routes card; areas stay (' + cards.filter((c) => !/^(dg|lb)/.test(c)).join(', ') + ')');
const keys = await page.evaluate(() => window.__a3dScheduleKeys());
ck(['room', 'door', 'window', 'wall', 'ceiling', 'column', 'footing', 'stripfooting', 'beam'].every((k) => keys.indexOf(k) < 0) &&
  ['earthwork', 'alignment', 'profile', 'usage', 'arealevel'].every((k) => keys.indexOf(k) >= 0), 'the building\'s schedules are gone; the site\'s stay (' + keys.join(', ') + ')');
// an older project's column: selectable, its Properties without Edit Type or a type selector
await page.evaluate(() => {
  window.__a3dTestSetObjs([{ id: 'c1', t: 'solid', name: 'Column 1', col: '#cccccc', pos: [0, 0, 0], size: [0.4, 3, 0.4], bim: { type: 'column', width: 0.4, depth: 0.4, height: 3 } }]);
  window.__a3dSelectFor(['c1']);
});
await page.click('#a3d-rail .a3d-railbtn[data-tab="props"]').catch(() => {});
await page.waitForTimeout(800);
const pr = await page.evaluate(() => { const b = document.getElementById('a3d-propsbody') || document.querySelector('.a3d-propsbody'); return b ? { html: b.innerHTML.length, edit: !!b.querySelector('[data-propf="edittype"]'), sel: !!b.querySelector('[data-propf="objtype"],[data-propf="walltype"]'), exit: !!b.querySelector('[data-propf="egressExit"]') } : null; });
ck(!!pr && pr.html > 0 && !pr.edit && !pr.sel && !pr.exit, 'Properties of an older column: no Edit Type, no type selector, no marked exit (' + JSON.stringify(pr) + ')');
await page.evaluate(() => window.__a3dRunCmd('assets'));
await page.waitForTimeout(800);
ck(await page.evaluate(() => !!window.__a3dAssetsUI()), 'the app\'s own library still opens (ASSETS)');
const gone = await page.evaluate(() => ['__a3dEgRoute', '__a3dEgress'].filter((k) => k in window));
ck(gone.length === 0, 'v181\'s hooks are gone (' + gone.join(', ') + ')');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
