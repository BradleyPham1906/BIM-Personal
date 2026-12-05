/* bim_phase333_structure_gone_check.mjs -- V333's browser check: the app's own structural analysis is gone
   (docs/research/plan-building-handover.md). ANALYZE, typed or from the ribbon, opens BimCraft's analysis in the BIM
   mode; the Analyze tab has no frame card; the analysis's schedules, hooks and commands are gone; the schedules and
   the views that stay still work.
     node tests/e2e/bim_phase333_structure_gone_check.mjs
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
console.log('V333 check, Chromium ' + browser.version());
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV309 && window.__a3dRunCmd, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__a3dTestSetObjs([]); });
await page.waitForTimeout(1000);
await page.evaluate(() => { window.__ran = []; window.__a3dHub.on('hub.ran', (d) => window.__ran.push(d)); });
const handed = async (fn) => {
  await page.evaluate(() => { window.__ran = []; });
  await page.evaluate(fn);
  await page.waitForFunction(() => window.__ran.some((d) => d.cap === 'structure'), null, { timeout: 45000 }).catch(() => {});
  const ok = await page.evaluate(() => window.__ran.some((d) => d.cap === 'structure' && d.block === 'bimcraft' && d.ok));
  await page.click('#a3d-rail .a3d-railbtn[data-tab="browser"]').catch(() => {});
  await page.waitForTimeout(300);
  return ok;
};
ck(await handed(() => window.__a3dRunCmd('analyze')), 'ANALYZE typed opens BimCraft\'s structural analysis');
ck(await handed(() => { const b = document.querySelector('#a3d-ribbon [data-ribact="bim:analyze"]'); if (b) b.click(); else window.__a3dRunAct('bim:analyze'); }),
  'the ribbon\'s analysis button opens BimCraft\'s structural analysis');
const left = await page.evaluate(() => {
  const cmds = ['analyzeoff', 'structsupport', 'structload', 'tribarea'].filter((c) => { try { return window.__a3dRunCmd(c) === true; } catch (e) { return false; } });
  const hooks = ['__a3dStructModel', '__a3dStructSolve', '__a3dStructSettings', '__a3dStructEditFor', '__a3dStructOf', '__a3dColumnLoads',
    '__a3dTribShown', '__a3dGridMark'].filter((k) => k in window);
  return { cmds, hooks };
});
ck(left.cmds.length === 0 && left.hooks.length === 0, 'the analysis\'s commands and hooks are gone (' + JSON.stringify(left) + ')');
const keys = await page.evaluate(() => window.__a3dScheduleKeys());
ck(!keys.some((k) => ['colload', 'memberforces', 'reactions'].indexOf(k) >= 0) && keys.indexOf('usage') >= 0,   // V335: the column schedule is BimCraft's too
 
  'the analysis\'s schedules are gone, the others stay (' + keys.join(', ') + ')');
const cards = await page.evaluate(() => { const c = window.__a3dAnalyzeCards(); return (c || []).map((x) => x.id); });
ck(cards.indexOf('structure') < 0 && cards.indexOf('sun') >= 0 && cards.indexOf('areas') >= 0, 'the Analyze tab has no frame card; sun and areas stay (' + cards.join(', ') + ')');
// a column and a beam still draw and select, with Properties open
await page.evaluate(() => {
  const box = (id, type, w, d, h, x, y, z) => ({ id, t: 'solid', name: type, col: '#cccccc', pos: [x, y, z], size: [w, h, d], bim: { type, width: w, depth: d, height: h } });
  window.__a3dTestSetObjs([box('c1', 'column', 0.4, 0.4, 3, 0, 0, 0), box('b1', 'beam', 0.3, 0.5, 0.5, 2, 3, 0)]);
  if (window.__a3dSelect) window.__a3dSelect(['c1']);
});
await page.waitForTimeout(800);
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
