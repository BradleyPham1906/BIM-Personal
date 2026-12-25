/* bim_phase370_site_check.mjs -- V370's browser check (docs/work-orders/v370/SPEC.md).
     node tests/e2e/bim_phase370_site_check.mjs [faults] [shots-dir]
   faults (C-10): a primitive's lengths in the project's unit; Generate massing with its building made: one building, one undo; a storey
   changed or a building drawn on is replaced only when asked; masses with no usage counted beside those with one.
   Uses the Playwright and Chromium preinstalled in the container (/opt/node-tools, /opt/pw-browsers). */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const part = process.argv[2] || 'faults', shots = process.argv[3] || '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + srv.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let pass = 0, fail = 0;
const ck = (ok, msg) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const page = await browser.newPage({ viewport: part === 'phone' ? { width: 390, height: 844 } : { width: 1600, height: 900 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV368 && window.__a3dPath, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__V = {
  box: (id, x, z, w, d, y, h, usage) => ({ id, t: 'solid', name: id, pos: [0, 0, 0], col: '#9fb7d6', usage, mesh: { v: [[x, y, z], [x + w, y, z], [x + w, y, z + d], [x, y, z + d], [x, y + h, z], [x + w, y + h, z], [x + w, y + h, z + d], [x, y + h, z + d]], f: [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]] } }),
  gba: () => { const s = window.__a3dUsageSummary(null); return { t: Math.round(s.total.GBA * 100) / 100, by: Object.fromEntries(s.rows.map((r) => [r.usage, Math.round(r.GBA * 100) / 100])), units: s.rows.map((r) => r.values.units).filter((x) => x != null)[0] }; } }; });
const J = JSON.stringify;
const until = (fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 20000, polling: 100 }).then(() => true, () => false);
const shot = async (n) => { if (shots) await page.screenshot({ path: path.join(shots, 'v370-' + part + '-' + n + '.png') }); };
const press = async (k, label) => { await page.evaluate(() => window.__a3dPath.draw()); await page.click('#a3d-path [data-pa="' + k + '"]'); const t = await page.locator('#a3d-pacard').innerText(); await page.locator('#a3d-pacard button', { hasText: label }).first().click(); return t; };
const lot = { id: 'lot', t: 'property', name: 'Lot', layer: '0', pos: [0, 0, 0], y: 0, start: [-10, -10], legs: [{ az: 90, d: 60 }, { az: 180, d: 50 }, { az: 270, d: 60 }, { az: 0, d: 50 }], setbacks: [] };
await page.evaluate((lot) => { for (const [k, v] of [['lat', '40'], ['lon', '-75'], ['tz', '-5']]) window.__a3dSetSun(k, v); window.__a3dTestSetObjs([lot]); window.__a3dZnSet('far', 3); window.__a3dZnSet('maxH', 25); }, lot);
const facts = () => page.evaluate(() => { const f = window.__a3dPresent.facts(), r = (x) => (x == null ? null : Math.round(x)); return { gba: r(f.gba), gfa: r(f.gfa), rest: r(f.rest), units: f.units, storeys: f.storeys, height: f.height }; });
const gen = () => page.evaluate(() => { window.__gen = 'on'; Promise.resolve(window.__a3dMass.gen()).then((r) => { window.__gen = r ? r.length : 0; }, (e) => { window.__gen = String(e); }); });
const genDone = async () => { await until(() => window.__gen !== 'on', null, 60000); return page.evaluate(() => window.__gen); };
const ask = async () => ((await until(() => document.querySelector('#a3d-filedlg'), null, 8000)) ? page.locator('#a3d-filedlg').innerText() : '');
const answer = (k) => page.click('#a3d-filedlg [data-a3dfd="' + k + '"]');
const state = () => page.evaluate(() => { const o = window.__a3dBimSel.objs(); return { massing: o.filter((x) => x.massing).length, made: o.filter((x) => x.made).length, bld: window.__a3dBuilding.state().bytes > 0 }; });
if (part === 'faults') {
  // a primitive's lengths
  await press('mass', 'Draw a mass'); await until(() => document.querySelector('.a3d-dlg'));
  const dlg = await page.evaluate(() => [document.querySelector('.a3d-dlg').innerText.replace(/\s+/g, ' '), [...document.querySelectorAll('.a3d-dlg input')].map((i) => i.value)]); await shot('box');
  await page.fill('.a3d-dlg [data-a3dp="Length"]', '20'); await page.click('.a3d-dlg [data-a3dlg="ok"]'); await page.waitForTimeout(500);
  const box = await page.evaluate(() => { const o = window.__a3dBimSel.objs().find((x) => x.t === 'box'); return o && window.__a3dUsageMeasure(o.id); });
  ck(/Length \(m\)/.test(dlg[0]) && dlg[1].join() === '10,10,10' && Math.abs(box.height - 10) < 1e-6 && Math.abs(box.footprint - 200) < 1e-6, 'the Box dialog says metres and 20 by 10 by 10 is drawn so (' + J([dlg, box.height, box.footprint]) + ')');
  await page.evaluate(() => window.__a3dRunCmd('undo')); await page.waitForTimeout(300);
  // no usage beside a usage
  await page.evaluate((lot) => { const V = window.__V; window.__a3dTestSetObjs([V.box('Homes', 0, 0, 20, 20, 0, 9, 'use-res'), V.box('Blank', 25, 0, 10, 10, 0, 12), lot]); }, lot); await page.waitForTimeout(500);
  const f5 = await facts(), u = await page.evaluate(() => window.__a3dUsageSummary(null).total);
  ck(f5.gba === Math.round(u.GBA) + 400 && f5.gfa === Math.round(u.GFA) + 400 && f5.rest === 400 && f5.height === 12, 'a mass with no usage counts beside one with it (' + J([f5, Math.round(u.GFA)]) + ')');
  await page.evaluate(() => { window.__a3dPath.draw(); }); const card = await page.evaluate(() => { let c = document.getElementById('a3d-pacard'); if (!c) { document.querySelector('#a3d-path [data-pa="nums"]').click(); c = document.getElementById('a3d-pacard'); } return c.innerText.replace(/\s+/g, ' '); }); await shot('nums');
  ck(/400 m² of the GFA has no usage yet/.test(card), 'and the card says so (' + card + ')');
  await page.evaluate((lot) => window.__a3dTestSetObjs([lot]), lot); await page.keyboard.press('Escape');
  // generated, made, generated again
  await gen(); const n = await genDone(), f0 = await facts();
  ck(n > 0 && f0.gba === 9000, 'Generate massing fills 9000 m2 (' + J([n, f0]) + ')');
  await gen(); await genDone(); ck((await facts()).gba === 9000 && !(await page.$('#a3d-filedlg')), 'again with nothing changed: no question, 9000 m2');
  await press('building', 'Make building'); await until(() => window.__a3dBuilding.state().bytes > 0 && window.__a3dBimSel.objs().some((o) => o.made), null, 60000);
  const f1 = await facts(), s1 = await state(); ck(f1.gba === 9000 && s1.made === n, 'made into a building: 9000 m2 (' + J([f1, s1]) + ')');
  await page.evaluate(() => window.__a3dZnSet('far', 2)); await gen(); const n2 = await genDone(), f2 = await facts(), s2 = await state(); await shot('again');
  ck(f2.gba === 6000 && s2.massing === n2 && s2.made === n2, 'generated again at FAR 2: one building of 6000 m2, not two (' + J([n2, f2, s2]) + ')');
  await page.evaluate(() => window.__a3dRunCmd('undo')); await page.waitForTimeout(800); const f3 = await facts(), s3 = await state();
  ck(f3.gba === 9000 && s3.made === n && s3.massing === n, 'one Undo brings the last building and storeys back (' + J([f3, s3]) + ')');
  // a building drawn on: a stand-in for a change made in BIM
  await page.evaluate(async () => { const t = window.__a3dBuildingText(); await window.__a3dBuilding.commit(t.replace('END-ISO-10303-21;', '/* changed */\nEND-ISO-10303-21;'), 'Building'); });
  await gen(); const d = await ask(); await answer('cancel'); await genDone(); const s4 = await state();
  ck(/The building has work of its own/.test(d) && s4.made === n && (await facts()).gba === 9000, 'a building drawn on is asked about, and Cancel leaves all as it was (' + J(s4) + ')');
  // a storey changed
  await page.evaluate((lot) => { window.__a3dTestSetObjs([lot]); window.__a3dZnSet('far', 3); }, lot);
  await gen(); let a = await ask(); ck(/There is a building already/.test(a), 'beside a building not made from generated storeys: asked first (' + a.replace(/\s+/g, ' ') + ')'); await answer('yes'); await genDone();
  await page.evaluate(() => { const o = window.__a3dBimSel.objs().filter((x) => x.massing)[0]; o.usage = 'use-ret'; o.name = 'Shops'; });
  const f4 = await facts(); await gen(); a = await ask(); await shot('ask'); await answer('cancel'); await genDone();
  ck(/One of the generated storeys has been changed/.test(a) && (await page.evaluate(() => window.__a3dBimSel.objs().some((o) => o.name === 'Shops'))), 'a changed storey is asked about, and Cancel keeps it (' + a.replace(/\s+/g, ' ') + ')');
  await gen(); await ask(); await answer('yes'); await genDone();
  ck(!(await page.evaluate(() => window.__a3dBimSel.objs().some((o) => o.name === 'Shops'))), 'Replace it replaces it');
}
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
