// V235: Graph Lab: measures, clusters, bridges, user paths and walk-through rooms on the programme's diagram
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
console.log('V235 check, Chromium ' + browser.version());
const ev = (f, a) => page.evaluate(f, a);
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__a3dPg && window.__a3dRunCmd, null, { timeout: 60000 });
await ev(() => window.__a3dRunCmd('bubbles'));
await ev(() => window.__a3dPg.csv('Room,Area\nLobby,30\nWaiting,20\nReception,12\nConsult,14\nOffice,12\nStore,6\n'));
const bid = await ev(() => window.__a3dPg.nodes()[0].id.split('/')[0]);
// two triangles joined by Reception - Consult
for (const p of [['Lobby', 'Waiting'], ['Waiting', 'Reception'], ['Lobby', 'Reception'], ['Consult', 'Office'], ['Office', 'Store'], ['Consult', 'Store'], ['Reception', 'Consult']])
  await ev((a) => window.__a3dPg.cell(a[0], a[1], a[2], 1), [bid, p[0], p[1]]);
const R = await ev(() => window.__a3dPg.lab());
const id = (u) => bid + '/' + u;
ck(R.clusters.count === 2 && R.clusters.community[id('Lobby')] === R.clusters.community[id('Reception')] && R.clusters.community[id('Lobby')] !== R.clusters.community[id('Office')], 'Louvain finds the two triangles (modularity ' + R.clusters.modularity.toFixed(3) + ')');
ck(R.blocks.articulation.length === 2 && R.blocks.bridges.length === 1 && R.blocks.bridges[0].sides.join() === '3,3', 'Consult and Reception are articulation rooms, their link the bridge (3 | 3)');
ck(R.hubs.max === 9 && (R.hubs.top === id('Consult')), 'hub: Consult, 9');
ck(R.depth.max === 2 && Math.abs(R.depth.avg - 1.4) < 1e-9, 'depth from the centre: mean 1.4, most 2');
ck(await ev(() => !!document.querySelector('#a3d-pg [data-gl="measures"]') && document.querySelector('#a3d-pg [data-gl="measures"]').textContent.includes('2 clusters')), 'the Graph Lab tab shows the measures');
const mk = await ev(() => window.__a3dPg.marks());
ck(mk.rings === 2 && mk.red === 1, 'two rooms ringed and one link drawn red (' + JSON.stringify(mk) + ')');
ck(await ev(() => window.__a3dPg.colour('hubs')) === 6 && await ev(() => window.__a3dPg.colour('zones')) === 6, 'the diagram redraws by hub score and by cluster');
ck(await ev(() => window.__a3dPg.gamma(0.05)) === 1 && await ev(() => window.__a3dPg.gamma(1)) === 2, 'the resolution changes the clusters (1 at 0.05, 2 at 1)');
const d0 = await ev(() => window.__a3dUndoDepth());
ck(await ev((s) => window.__a3dPg.path(s), id('Lobby')), 'a path is suggested from the Lobby');
let P = await ev(() => window.__a3dPg.paths());
ck(P.length === 1 && P[0].rooms.length === 6 && P[0].status === 'suggested' && P[0].rooms[0] === id('Lobby'), 'it visits all six rooms breadth first (' + P[0].rooms.map((x) => x.split('/')[1]).join(' > ') + ')');
ck(await ev(() => window.__a3dPg.showPath(0)) === 6, 'the path is drawn over the diagram');
await ev(() => window.__a3dPg.pathAct('drop', 0));
await ev(() => window.__a3dPg.pathAct('drop', 0));
P = await ev(() => window.__a3dPg.paths());
const cov = (await ev(() => window.__a3dPg.lab())).coverage;
ck(P[0].rooms.length === 4 && cov.covered === 4 && cov.missing.length === 2, 'rooms taken off the path; its coverage 4 of 6 (' + JSON.stringify(cov) + ')');
await ev(() => document.querySelector('#a3d-pg [data-glact="approve:0"]').click());
P = await ev(() => window.__a3dPg.paths());
ck(P[0].status === 'approved', 'Approve in the tab approves the path');
ck(await ev((b) => window.__a3dPg.open(b, 'Store', 'open'), bid), 'a walk-through setting is written');
ck(await ev(() => [...document.querySelectorAll('#a3d-pg [data-glo]')].some((s) => s.value === 'open')) && await ev(() => document.querySelector('#a3d-pg [data-glo$="|Lobby"]').selectedOptions[0].textContent === 'auto (open)'), 'the tab lists it, and guesses the Lobby open from its name');
ck(await ev(() => window.__a3dUndoDepth()) >= d0 + 4, 'path and walk-through edits are undoable');
await ev(() => window.__a3dRunCmd('undo'));
ck(await ev(() => { window.__a3dPg.lab(); return document.querySelector('#a3d-pg [data-glo$="|Store"]').value; }) === 'auto', 'undo takes back the walk-through setting');
ck(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
