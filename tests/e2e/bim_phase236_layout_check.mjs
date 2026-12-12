// V236: schematic space planning: the programme laid out in two bands, corridors, stair, entrance, scorecard, placed as rooms
/* bim_phase236_layout_check.mjs -- V236's browser check: the Layout tab of the Programme panel (bim/program-layout-panel.js)
   lays a programme out, draws it with its scorecard, places it as rooms, updates them in place on a re-run, one undo each.
     node tests/e2e/bim_phase236_layout_check.mjs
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
console.log('V236 check, Chromium ' + browser.version());
const ev = (f, a) => page.evaluate(f, a);
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__a3dPg && window.__a3dRunCmd, null, { timeout: 60000 });
await ev(() => window.__a3dRunCmd('bubbles'));
await ev(() => window.__a3dPg.csv('Room,Area,Count\nLobby,30,1\nOffice,12,3\nMeeting,20,1\nWC,4,1\nStore,5,1\nKitchen,10,1\n'));
let L = await ev(() => window.__a3dPg.layout());
ck(!L.error && L.rooms.length === 8 && L.rooms.indexOf('Office #3') >= 0, 'the programme laid out: 8 rooms, the offices copied (' + L.rooms.join(', ') + ')');
ck(L.bay >= 3 && L.bay <= 9 && L.length > 0, 'a bay width of ' + L.bay + ' m, ' + L.length + ' m long');
ck(L.entrance.id === 'Lobby' && L.stair, 'the entrance is the Lobby (by name) and a stair is placed on the corridor');
ck(L.drawn > 0, 'the plan is drawn in the Layout tab');
ck(await ev(() => !!document.querySelector('#a3d-pg canvas[data-lycv]') && document.querySelector('#a3d-pg .a3d-ly-s') !== null), 'the tab shows the canvas and the scorecard');
ck(Array.isArray(L.problems), 'problems listed (' + L.problems.join('; ') + ')');
const d0 = await ev(() => window.__a3dUndoDepth());
let P = await ev(() => window.__a3dPg.place());
let R = await ev(() => window.__a3dPg.rooms());
ck(P.made === 8 && R.length === 8, 'Place in the model makes 8 rooms');
const lob = R.filter((r) => r.name === 'Lobby')[0];
ck(lob && Math.abs(lob.area - 2 * L.bay * 6) < 0.01, 'the Lobby takes two bays of the 6 m band (' + (lob && lob.area.toFixed(2)) + ' m2)');
L = await ev(() => window.__a3dPg.layout({ depth: 7 }));
P = await ev(() => window.__a3dPg.place());
const R2 = await ev(() => window.__a3dPg.rooms());
ck(P.made === 0 && P.kept === 8 && R2.length === 8 && R2.filter((r) => r.name === 'Lobby')[0].id === lob.id, 're-run with a 7 m depth updates the same rooms in place');
ck(Math.abs(Math.max(...R2.map((r) => Math.max(...r.pts.map((p) => p[1]))))) > Math.max(...R.map((r) => Math.max(...r.pts.map((p) => p[1])))), 'the rooms moved with the deeper bands');
ck(await ev(() => window.__a3dUndoDepth()) === d0 + 3, 'Place, the depth and Place again: three undo steps');
await ev(() => window.__a3dRunCmd('undo'));
ck(JSON.stringify((await ev(() => window.__a3dPg.rooms())).filter((r) => r.name === 'Lobby')[0].pts) === JSON.stringify(lob.pts), 'one undo puts the rooms back where the 6 m bands had them');
await ev(() => window.__a3dRunCmd('undo'));
await ev(() => window.__a3dRunCmd('undo'));
ck((await ev(() => window.__a3dPg.rooms())).length === 0, 'undo takes the placed rooms away');
ck(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
