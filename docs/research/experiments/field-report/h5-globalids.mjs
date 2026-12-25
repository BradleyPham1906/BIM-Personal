/* h5-globalids.mjs -- V363, H5: does an element keep its IFC GlobalId (bim.guid) through BimCraft's edits and its Save as
   IFC (the BIM mode's Bring)? And the IFC-to-app mapping a BCF viewpoint needs (app = IFC x, z, -y in metres?).
   Loads tests/fixtures/ifc/v363_frame.ifc as the project's building, reads three elements' boxes against the fixture's
   own coordinates, opens the BIM mode, moves Column C1 500 mm along x with BimCraft's own Move (bimcraftModify), brings
   the model back, and compares every element's GlobalId and C1's box before and after.
     node docs/research/experiments/field-report/h5-globalids.mjs */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.ifc': 'text/plain' };
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + srv.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
console.log('V363 H5, Chromium ' + browser.version());
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV309 && window.__a3dRunCmd, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__a3dTestSetObjs([]); });
const ifc = fs.readFileSync(path.join(root, 'tests/fixtures/ifc/v363_frame.ifc'), 'utf8');
await page.evaluate((t) => window.__a3dBuilding.commit(t, 'frame'), ifc);
await page.waitForFunction(() => window.__a3dBuilding.state().objs >= 13, null, { timeout: 90000 });
const read = () => page.evaluate(() => window.__a3dTestObjs().filter((o) => o.bim && o.bim.building).map((o) => {
  const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9], p = o.pos || [0, 0, 0];
  (o.mesh.v || []).forEach((v) => { for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], v[k] + p[k]); mx[k] = Math.max(mx[k], v[k] + p[k]); } });
  return { name: o.name, guid: o.bim.guid, id: o.id, mn: mn.map((x) => Math.round(x * 1000) / 1000), mx: mx.map((x) => Math.round(x * 1000) / 1000) };
}));
const before = await read();
console.log('before: ' + before.length + ' elements, all with a GlobalId: ' + before.every((e) => /^[0-9A-Za-z_$]{22}$/.test(e.guid)));
for (const n of ['Column C1', 'Column C6', 'Beam B1']) { const e = before.find((x) => x.name === n); console.log('  ' + n + ' ' + e.guid + ' box ' + JSON.stringify(e.mn) + ' .. ' + JSON.stringify(e.mx)); }
console.log('  fixture: C1 at IFC (0, 0, 0..3500 mm), C6 at (12000, 5000, 0..3500), B1 from (0, 0, 3500) to (6000, 0, 3500)');
// the BIM mode, a move by BimCraft's own Move, then Bring
await page.click('#a3d-rail .a3d-railbtn[data-tab="bimcraft"]');
const fr = () => page.frames().find((x) => /bimcraft-app\/[0-9.]+\//.test(x.url()));
await page.waitForFunction(() => !!document.querySelector('.a3d-bca-frame'), null, { timeout: 60000 });
for (let i = 0; i < 120 && !fr(); i++) await page.waitForTimeout(500);
await fr().waitForSelector('[data-save]', { state: 'attached', timeout: 90000 });
await fr().waitForFunction(() => window.bimcraftModels && window.bimcraftModels.list().length && window.bimcraftModels.list()[0].elements > 0, null, { timeout: 90000 });
console.log('BIM mode: ' + JSON.stringify(await fr().evaluate(() => window.bimcraftModels.list().map((m) => ({ name: m.name, elements: m.elements })))));
const picked = await fr().evaluate(() => window.bimcraftFind.run([{ field: 'name', op: 'is', value: 'Column C1' }]));
console.log('picked by name: ' + JSON.stringify(picked));
const moved = await fr().evaluate(() => window.bimcraftModify.moveBy([500, 0]));
console.log('movable picked: ' + JSON.stringify(await fr().evaluate(() => window.bimcraftModify.selected().map((e) => e.guid))) + ', status: ' + JSON.stringify(await fr().evaluate(() => ((document.querySelector('.bc-status, [data-status]') || {}).textContent || '').slice(0, 160))));
console.log('moveBy([500, 0]): ' + moved + ', Save enabled: ' + await fr().evaluate(() => !document.querySelector('[data-save]').disabled));
const rev0 = await page.evaluate(() => window.__a3dBuilding.state().rev);
await page.click('#a3d-ribbon [data-ribbca="bring"]');
await page.waitForFunction((r) => window.__a3dBuilding.state().rev > r && window.__a3dBuilding.state().objs >= 13, rev0, { timeout: 90000 }).catch(() => {});
const after = await read();
const g0 = new Set(before.map((e) => e.guid)), g1 = new Set(after.map((e) => e.guid));
const kept = [...g0].filter((g) => g1.has(g)).length, ids0 = new Set(before.map((e) => e.id)), idsKept = after.filter((e) => ids0.has(e.id)).length;
console.log('after Bring: rev ' + rev0 + ' -> ' + await page.evaluate(() => window.__a3dBuilding.state().rev) + ', ' + after.length + ' elements; GlobalIds kept ' + kept + ' of ' + g0.size + ', new ' + [...g1].filter((g) => !g0.has(g)).length + '; object ids kept ' + idsKept + ' of ' + ids0.size);
const c0 = before.find((e) => e.name === 'Column C1'), c1 = after.find((e) => e.guid === c0.guid);
console.log('  Column C1 by GlobalId: ' + (c1 ? c1.name + ' box ' + JSON.stringify(c1.mn) + ' .. ' + JSON.stringify(c1.mx) + ', moved x ' + (c1.mn[0] - c0.mn[0]).toFixed(3) + ' m' : 'not found'));
console.log('page errors: ' + (errs.length ? errs.join(' | ') : 'none'));
await browser.close(); srv.close();
