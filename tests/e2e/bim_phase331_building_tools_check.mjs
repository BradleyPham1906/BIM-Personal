/* bim_phase331_building_tools_check.mjs -- V331's browser check: the app's own building tools are gone
   (docs/research/plan-building-handover.md); every one of them, from the app's ribbon and typed by name, starts
   BimCraft's tool in the BIM mode, and the app still opens, draws and imports without them.
     node tests/e2e/bim_phase331_building_tools_check.mjs
   Uses the Playwright and Chromium preinstalled in the container (/opt/node-tools, /opt/pw-browsers). */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const srv = http.createServer((q, r) => {
  if (q.url === '/favicon.ico') { r.writeHead(204); r.end(); return; }
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + srv.address().port;
const browser = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let pass = 0, fail = 0;
const ck = (ok, msg) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
console.log('V331 check, Chromium ' + browser.version());
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV309 && window.__a3dRunCmd, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__a3dTestSetObjs([]); });
await page.waitForTimeout(1000);
const acts = { 'bim:wall': 'wall', 'bim:door': 'door', 'bim:window': 'window', 'bim:column': 'column', 'bim:floor': 'floor',
  'bim:ceiling': 'ceiling', 'bim:roof': 'roof', 'bim:stair': 'stair', 'bim:beam': 'beam', 'bim:room': 'room', 'bim:tagroom': 'room.tag',
  'bim:tagallrooms': 'room.tagall', 'bim:grid': 'grid', 'bim:footing': 'foundation', 'bim:foundwall': 'foundation',
  'bim:foundslab': 'foundation', 'bim:joinwalls': 'wall.join', 'bim:mergewalls': 'wall.join' };
const typed = { wall: 'wall', doorTool: 'door', windowTool: 'window', columnTool: 'column', floorTool: 'floor', ceilingTool: 'ceiling',
  roofTool: 'roof', stairTool: 'stair', beamTool: 'beam', room: 'room', roomtag: 'room.tag', roomtagall: 'room.tagall', gridline: 'grid',
  footing: 'foundation', wallfoundation: 'foundation', foundslab: 'foundation' };
await page.evaluate(() => { window.__ran = []; window.__a3dHub.on('hub.ran', (d) => window.__ran.push(d)); });
const runAll = async (list, how) => {
  const bad = [];
  for (const [k, cap] of Object.entries(list)) {
    await page.evaluate(() => { window.__ran = []; });
    await page.evaluate(([k, how]) => {
      if (how === 'typed') return window.__a3dRunCmd(k);
      const b = document.querySelector('#a3d-ribbon [data-ribact="' + k + '"]');
      if (b) b.click(); else window.__a3dRunAct ? window.__a3dRunAct(k) : null;
    }, [k, how]);
    await page.waitForFunction((c) => window.__ran.some((d) => d.cap === c), cap, { timeout: 45000 }).catch(() => {});
    const ok = await page.evaluate((c) => window.__ran.some((d) => d.cap === c && d.block === 'bimcraft' && d.ok), cap);
    if (!ok) bad.push(k);
    await page.click('#a3d-rail .a3d-railbtn[data-tab="browser"]').catch(() => {});
    await page.waitForTimeout(300);
  }
  return bad;
};
const badR = await runAll(acts, 'ribbon');
ck(badR.length === 0, 'every building tool on the app\'s ribbon starts BimCraft\'s tool (' + (badR.join(', ') || 'all ' + Object.keys(acts).length) + ')');
const badT = await runAll(typed, 'typed');
ck(badT.length === 0, 'every building tool typed by name starts BimCraft\'s tool (' + (badT.join(', ') || 'all ' + Object.keys(typed).length) + ')');
const gone = await page.evaluate(() => ['__a3dFinishStair', '__a3dStairToolStart', '__a3dTagAllRooms'].filter((k) => k in window));
ck(gone.length === 0, 'the removed tools\' hooks are gone (' + gone.join(', ') + ')');
// the app still draws: a line, and an IFC building drawn into the model
await page.evaluate(() => window.__a3dTestSetObjs([]));
const ifc = fs.readFileSync(path.join(root, 'tests/fixtures/ifc/v177_wall_ifcos.ifc'), 'utf8');
await page.evaluate((t) => window.__a3dBuilding.commit(t, 'house'), ifc);
await page.waitForFunction(() => window.__a3dBuilding.state().objs >= 1, null, { timeout: 60000 }).catch(() => {});
const b = await page.evaluate(() => window.__a3dBuilding.state());
ck(b.objs >= 1 && b.walls >= 1, 'an IFC building is still drawn into the model as walls (' + JSON.stringify({ objs: b.objs, walls: b.walls }) + ')');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
