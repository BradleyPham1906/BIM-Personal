/* bim_phase346_one_search_check.mjs -- V346's browser check: one search over every tool (hub/craft-search.js). Ctrl+K
   finds the app's commands and every sister app's toolbar; a tool chosen there opens its app's tab and starts there; a
   tool that cannot run now says why.
     node tests/e2e/bim_phase346_one_search_check.mjs
   Uses the Playwright and Chromium preinstalled in the container (/opt/node-tools, /opt/pw-browsers). */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
import { loadEngine } from '../unit/helpers/engine.mjs';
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
  await page.waitForFunction(() => window.__acad3dV346 && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
};
console.log('V346 check, Chromium ' + browser.version());
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } }); watch(page);
await boot(page);
const search = (p, q) => p.evaluate((q) => window.__a3dCommandSearch(q, 80), q);

// 1. one search finds the app's commands and every sister app's tools, the app's own first
const fil = await search(page, 'fillet');
const own = fil.findIndex((r) => r.kind !== 'craft'), cad = fil.findIndex((r) => r.kind === 'craft' && /^CAD /.test(r.where[0]));
ck(own === 0 && cad > 0, 'FILLET: the app\'s own command first, then CAD\'s fillet (' + fil.slice(0, 4).map((r) => r.name + ' @ ' + r.where[0]).join('; ') + ')');
// what must be there is read from the index (tools/craft_tools.py and tools/bim_tools.mjs write it from the vendored editions; npm run
// check proves it current), so a new edition's tools are asked for by name. Seven toolbars; BIM's ribbon joined them in V374
const { HUB_CRAFT_TOOLS: T, HUB_BIM_TOOLS: B, hubBimActs } = loadEngine();
const cat = await page.evaluate(() => window.__a3dCommandCatalog().map((r) => ({ id: r.id, kind: r.kind, act: r.act, where: r.where })));
const n = {}; cat.filter((r) => r.kind === 'craft').forEach((r) => { n[r.id] = (n[r.id] || 0) + 1; });
const seven = [...new Set(T.map((r) => 'craft:' + r[0] + ':' + r[2]))], bim = B.rows.map((r) => 'craft:bim:' + r[3]), known = new Set([...seven, ...bim]);
const lost = seven.filter((id) => !n[id]), twice = Object.keys(n).filter((id) => n[id] > 1), strange = Object.keys(n).filter((id) => !known.has(id));
ck(seven.length > 800 && new Set(T.map((r) => r[0])).size === 7 && !lost.length && !twice.length && !strange.length,
  'every sister app\'s tool is in the catalogue once: ' + T.length + ' places, ' + seven.length + ' tools (lost: ' + lost.slice(0, 5) + '; twice: ' + twice.slice(0, 5) + '; not in the index: ' + strange.slice(0, 5) + ')');
// a BIM tool one of the app's own actions already opens is that action's row, with its place in BIM (V374); every other is a row of its own
const acts = hubBimActs(), joined = B.rows.filter((r) => !n['craft:bim:' + r[3]]);
const nowhere = joined.filter((r) => !acts[r[3]] || !cat.some((c) => c.kind !== 'craft' && c.where.includes('BIM › ' + r[1] + ' › ' + r[2])));
ck(B.rows.length > 100 && joined.length < B.rows.length / 2 && !nowhere.length, 'every tool of BIM\'s ribbon too: ' + B.rows.length + ', ' + joined.length + ' of them on the app\'s own row (nowhere: ' + nowhere.map((r) => r[3]).join(', ') + ')');

// 2. in the palette: Detail's beam, chosen, opens the Detail tab and starts the tool there
await page.evaluate(() => window.openPalette('detail beam'));
await page.waitForTimeout(200);
const rows = await page.evaluate(() => [...document.querySelectorAll('#a3d-cmdpal .a3d-cmdrow[data-idx]')].map((r) => r.textContent));
const at = rows.findIndex((t) => /Detail › Place/.test(t) && /Beam/i.test(t));
ck(at >= 0, 'the palette lists Detail\'s Beam, with where it is (' + rows.slice(0, 3).join(' | ') + ')');
await page.click('#a3d-cmdpal .a3d-cmdrow[data-idx="' + Math.max(at, 0) + '"]');
await page.waitForFunction(() => window.__a3dDetailCraft.state().ready, null, { timeout: 90000 });
await page.waitForTimeout(800);
const tool = await page.evaluate(() => String(document.querySelector('.a3d-dtc iframe').contentWindow.detailcraft.tool || ''));
const tabOn = await page.evaluate(() => document.querySelector('#a3d-ribbon [data-ribtab="detail"]').classList.contains('on'));
ck(tool === 'beam' && tabOn, 'chosen, it opened the Detail tab and started Beam there (' + JSON.stringify({ tool, tabOn }) + ')');
await page.keyboard.press('Escape');

// 3. a tool its app has greyed out says so
const dis = await page.evaluate(() => { const d = document.querySelector('.a3d-dtc iframe').contentDocument, b = d.querySelector('.dc-tools button.dc-tool[data-act][disabled],.dc-tools button.dc-tool[data-act][aria-disabled="true"]'); return b ? b.getAttribute('data-act') : null; });
const hit = dis ? (await page.evaluate(() => window.__a3dCommandCatalog())).find((r) => r.id === 'craft:detail:act:' + dis) : null;
ck(!dis || (hit && /greyed out in Detail now/.test(hit.off)), 'a tool greyed out in Detail says so (' + (dis ? dis + ': ' + (hit && hit.off) : 'none greyed out') + ')');
const ran = await page.evaluate((id) => window.__a3dCommandRun(id), hit ? hit.id : 'craft:detail:act:nothing');
ck(ran === false, 'and it does not run');

// 4. from a file, the sister apps cannot open, and the search says why
const pf = await browser.newPage();
await pf.goto('file://' + path.join(root, 'canvas_v10.html'));
await pf.waitForFunction(() => window.__acad3dV346 && window.__a3dCommandSearch, null, { timeout: 60000 });
await pf.evaluate(() => window.__a3dEnter());
const fr = (await search(pf, 'detail beam')).find((r) => r.kind === 'craft');
ck(fr && /served over the web/.test(fr.off), 'opened from a file, Detail\'s tools say why they cannot run (' + (fr && fr.off) + ')');

ck(away.length === 0, 'nothing left the site (' + away.slice(0, 3).join(' | ') + ')');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' of ' + (pass + fail));
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
