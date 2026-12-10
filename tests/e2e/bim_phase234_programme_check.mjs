// V234: the Programme workspace: the bubble diagram, the adjacency matrix, links from parameters, CSV in, SVG out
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
console.log('V234 check, Chromium ' + browser.version());
const ev = (f, a) => page.evaluate(f, a);
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__a3dPg && window.__a3dRunCmd && window.__a3dAddBuilding, null, { timeout: 60000 });
ck(await ev(() => { window.__a3dRunCmd('bubbles'); return !!document.getElementById('a3d-pg'); }), 'BUBBLES opens the Programme panel');
ck(await ev(() => window.__a3dPg.drawn()) === 0, 'with no programme, the diagram says so');
const csv = 'Room,Count,Area,Group,Building,Privacy,Noise\r\nOffice,3,12,Work,,4,1\r\nMeeting,1,20,Work,,3,2\r\nLobby,1,40,Public,,1,5\r\n"Cafe, small",1,30,Public,Annex,1,5\r\nStore,1,8,,Annex,5,1\r\n';
const r = await ev((t) => window.__a3dPg.csv(t), csv);
ck(r.added === 5 && r.params.join() === 'Privacy,Noise', 'a CSV sheet adds five uses with two parameters (' + JSON.stringify(r) + ')');
const n0 = await ev(() => window.__a3dPg.nodes());
ck(n0.length === 7 && n0.filter((n) => n.building.indexOf('name:Annex') === 0).length === 2, 'seven bubbles (three office copies), two in the Annex (' + n0.map((n) => n.id.split('/')[1]).join(', ') + ')');
const st = await ev(() => window.__a3dPg.settle());
ck(st.settled && st.ticks <= 300, 'the force simulation settles within 300 ticks (' + JSON.stringify(st) + ')');
const n1 = await ev(() => window.__a3dPg.nodes());
let over = 0; for (let i = 0; i < n1.length; i++) for (let j = i + 1; j < n1.length; j++) if (Math.hypot(n1[i].x - n1[j].x, n1[i].y - n1[j].y) < 0.8 * (n1[i].r + n1[j].r)) over++;
ck(over === 0, 'no bubble mostly over another');
ck(await ev(() => window.__a3dPg.drawn()) === 7, 'the diagram draws seven bubbles');
const bid = await ev(() => window.__a3dPg.nodes()[0].id.split('/')[0]);
const d0 = await ev(() => window.__a3dUndoDepth());
ck(await ev((b) => window.__a3dPg.cell(b, 'Office', 'Meeting', 1), bid), 'the matrix writes a primary link');
ck(await ev((b) => window.__a3dPg.cell(b, 'Lobby', 'Cafe, small', 2), bid), 'and a secondary one across buildings');
let m = await ev(() => window.__a3dPg.model());
ck(m.rels.length === 2 && m.rels[0].strength === 1 && m.rels[0].status === 'approved', 'the programme holds the two relations (' + JSON.stringify(m.rels) + ')');
ck(await ev(() => window.__a3dPg.closeAll(true)) === 1 && await ev(() => window.__a3dPg.closeAll(false)) === 2, 'Close all shows one link between the buildings, Open all both rooms\' links');
await ev(() => window.__a3dPg.tab('matrix'));
ck(await ev(() => document.querySelectorAll('#a3d-pg .a3d-pg-mx select').length) === 20, 'the matrix tab shows 5 x 4 cells');
await ev(() => { const s = document.querySelector('#a3d-pg [data-pgm="0|2"]'); s.value = '3'; s.dispatchEvent(new Event('change', { bubbles: true })); });
m = await ev(() => window.__a3dPg.model());
ck(m.rels.length === 3, 'a cell changed in the matrix writes the relation live');
const n = await ev((b) => window.__a3dPg.suggest(b), bid);
m = await ev(() => window.__a3dPg.model());
const sg = m.rels.filter((x) => x.status === 'suggested');
ck(n > 0 && sg.length === n, 'links suggested from the parameters wait for approval (' + n + ')');
await ev(() => window.__a3dPg.tab('links'));
ck(await ev(() => document.querySelectorAll('#a3d-pg [data-pgact^="approve:"]').length) === n, 'the links tab lists them with Approve and Reject');
await ev(() => document.querySelector('#a3d-pg [data-pgact^="approve:"]').click());
m = await ev(() => window.__a3dPg.model());
ck(m.rels.filter((x) => x.status === 'suggested').length === n - 1, 'Approve takes one off the waiting list');
await ev(() => window.__a3dPg.tab('diagram'));
await ev(() => window.__a3dPg.settle());
await page.waitForTimeout(200);
// drag the first bubble on the canvas: it is pinned where it is let go
const cvb = await page.locator('#a3d-pg canvas[data-pgcv]').boundingBox();
const at = await ev(() => { const cv = document.querySelector('#a3d-pg canvas[data-pgcv]'); const n = window.__a3dPg.nodes()[0]; const V = window.__a3dPg.view(); return [(V.ox + n.x * V.s) * cv.getBoundingClientRect().width / cv.width, (V.oy + n.y * V.s) * cv.getBoundingClientRect().height / cv.height]; });
await page.mouse.move(cvb.x + at[0], cvb.y + at[1]); await page.mouse.down(); await page.mouse.move(cvb.x + at[0] + 30, cvb.y + at[1] + 10, { steps: 5 }); await page.mouse.up();
await page.waitForTimeout(300);
const pinned = await ev(() => window.__a3dPg.nodes().filter((x) => x.pinned).length);
ck(pinned === 1, 'a bubble dragged on the canvas is pinned');
ck(await ev(() => window.__a3dPg.keep()), 'Keep layout');
const saved = await ev(() => window.__a3dPg.saved());
ck(saved.some((b) => b.pos === 7 && b.pins === 1), 'the positions and the pin are in the project record (' + JSON.stringify(saved) + ')');
ck(await ev(() => window.__a3dUndoDepth()) > d0, 'the edits are undoable');
await ev(() => window.__a3dRunCmd('undo'));
ck(await ev(() => { window.__a3dPg.open(); return window.__a3dPg.nodes().filter((x) => x.pinned).length; }) === 1, 'undo takes back Keep layout, the pin stays');
const svg = await ev(() => window.__a3dPg.svg());
ck(svg.startsWith('<svg') && (svg.match(/<circle/g) || []).length === 9 && svg.includes('Cafe, small'), 'SVG: two buildings and seven bubbles');
const fit = await ev(() => { const r = document.getElementById('a3d-pg').getBoundingClientRect(); return [r.left, r.right, innerWidth]; });
ck(fit[0] >= 0 && fit[1] <= fit[2], 'the panel fits the window');
ck(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
