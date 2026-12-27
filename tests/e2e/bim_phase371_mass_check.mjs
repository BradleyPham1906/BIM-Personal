/* bim_phase371_mass_check.mjs -- V371's one browser check (docs/work-orders/v371/SPEC.md): a mass by its numbers, on the 3000 m2 lot with
   FAR 3, 25 m and 60 % coverage: Draw a mass, plus and minus, Fill by each limit, what stands on it, a shape that is not straight,
   Generate massing, a building brought up to date, Undo; 40 storeys timed.
     node tests/e2e/bim_phase371_mass_check.mjs [desktop|phone|building] [shots-dir]
   Uses the Playwright and Chromium already installed (PLAYWRIGHT_ROOT to override). */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const part = process.argv[2] || 'desktop', shots = process.argv[3] || '';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + srv.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let pass = 0, fail = 0;
const ck = (ok, msg) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const page = await browser.newPage(part === 'phone' ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : { viewport: { width: 1600, height: 900 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV371 && window.__a3dPath, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__a3dSetUnits('m');   /* V402: its storeys are metric */ window.__V = {
  box: (id, x, z, w, d, y, h, usage) => ({ id, t: 'solid', name: id, pos: [0, 0, 0], col: '#9fb7d6', usage, mesh: { v: [[x, y, z], [x + w, y, z], [x + w, y, z + d], [x, y, z + d], [x, y + h, z], [x + w, y + h, z], [x + w, y + h, z + d], [x, y + h, z + d]], f: [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]] } }),
  gba: () => { const s = window.__a3dUsageSummary(null); return { t: Math.round(s.total.GBA * 100) / 100, by: Object.fromEntries(s.rows.map((r) => [r.usage, Math.round(r.GBA * 100) / 100])), units: s.rows.map((r) => r.values.units).filter((x) => x != null)[0] }; } }; });
const J = JSON.stringify;
const until = (fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 20000, polling: 100 }).then(() => true, () => false);
const shot = async (n) => { if (shots) await page.screenshot({ path: path.join(shots, 'v371-' + part + '-' + n + '.png') }); };
const press = async (k, label) => { await page.evaluate(() => window.__a3dPath.draw()); await page.click('#a3d-path [data-pa="' + k + '"]'); const t = await page.locator('#a3d-pacard').innerText(); await page.locator('#a3d-pacard button', { hasText: label }).first().click(); return t; };
const lot = { id: 'lot', t: 'property', name: 'Lot', layer: '0', pos: [0, 0, 0], y: 0, start: [-10, -10], legs: [{ az: 90, d: 60 }, { az: 180, d: 50 }, { az: 270, d: 60 }, { az: 0, d: 50 }], setbacks: [] };
await page.evaluate(([lot, FA]) => { for (const [k, v] of [['lat', '40'], ['lon', '-75'], ['tz', '-5']]) window.__a3dSetSun(k, v); window.__a3dTestSetObjs([lot]); if (FA) { window.__a3dZnSet('far', 3); window.__a3dZnSet('maxH', 25); } }, [lot, true]);
const facts = () => page.evaluate(() => { const f = window.__a3dPresent.facts(), r = (x) => (x == null ? null : Math.round(x)); return { gba: r(f.gba), gfa: r(f.gfa), rest: r(f.rest), units: f.units, storeys: f.storeys, height: f.height }; });
const gen = () => page.evaluate(() => { window.__gen = 'on'; Promise.resolve(window.__a3dMass.gen()).then((r) => { window.__gen = r ? r.length : 0; }, (e) => { window.__gen = String(e); }); });
const genDone = async () => { await until(() => window.__gen !== 'on', null, 60000); return page.evaluate(() => window.__gen); };
const ask = async () => ((await until(() => document.querySelector('#a3d-filedlg'), null, 8000)) ? page.locator('#a3d-filedlg').innerText() : '');
const answer = (k) => page.click('#a3d-filedlg [data-a3dfd="' + k + '"]');
const state = () => page.evaluate(() => { const o = window.__a3dBimSel.objs(); return { massing: o.filter((x) => x.massing).length, made: o.filter((x) => x.made).length, bld: window.__a3dBuilding.state().bytes > 0 }; });

const tap = (sel) => (part === 'phone' ? page.tap(sel) : page.click(sel)); const near = (a, b, t) => Math.abs(a - b) < (t || 0.01);
await page.evaluate((lot) => { window.__a3dTestSetObjs([lot]); window.__a3dZnSet('cover', 60); }, lot);
const list = () => page.evaluate(() => window.__a3dMn.list()); const key = part === 'phone' ? 'all' : 'mass';
const open = async () => { if (!(await page.$('#a3d-pacard'))) { await page.evaluate(() => window.__a3dPath.draw()); await tap('#a3d-path [data-pa="' + key + '"]'); } await until(() => document.querySelector('#a3d-pacard')); };
const C = '#a3d-pacard '; const hit = async (a) => { await tap(C + '[data-mn="' + a + '"]'); await page.waitForTimeout(150); };
const toast = () => page.evaluate(() => (document.getElementById('a3d-toast') || {}).textContent || '');
const undo = async () => { await page.evaluate(() => window.__a3dRunCmd('undo')); await page.waitForTimeout(250); };
if (part !== 'building') {
  await open(); await tap(C + '[data-paact="mass"]'); await until(() => window.__a3dMn.list().length === 1); let m = (await list())[0], f = await facts(); await page.waitForTimeout(300); await shot('new');
  ck(m.n === 6 && near(m.h, 18.6) && near(m.gba, 10000, 1) && m.usage === 'use-res' && m.y0 === 0 && f.gfa === 9000 && f.units === 96, 'Draw a mass: all the limits allow (V375), 6 storeys, 9000 m2, homes counted (' + J([m, f]) + ')');
  ck(await page.evaluate(() => !!document.querySelector('#a3d-pacard [data-mn="n"]') && document.documentElement.scrollWidth <= window.innerWidth && [...document.querySelectorAll('#a3d-pacard [data-mn]')].every((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth; })), 'its card opens with the storeys, and fits');
  await hit('plus'); const t1 = (await list())[0].n, foc = await page.evaluate(() => document.activeElement.getAttribute('data-mn')); await hit('plus'); await hit('minus'); m = (await list())[0]; f = await facts();
  ck(t1 === 7 && m.n === 7 && near(m.h, 21.7) && f.gfa === 10500 && f.units === 112 && foc === 'plus', 'plus, plus, minus: 7 storeys, 10500 m2, 112 homes; the button keeps the focus (' + J([m.n, m.h, f, foc]) + ')');
  await undo(); ck((await list())[0].n === 6, 'one Undo takes the run of presses back');
  await page.evaluate(() => window.__a3dMn.set(window.__a3dMn.list()[0].id, 3)); await page.waitForTimeout(200); await open(); await hit('fill'); m = (await list())[0]; const w1 = await toast(); await shot('fill'); ck(m.n === 6 && /6 storeys: the floor area ratio/.test(w1), 'Fill: 6 storeys, the ratio stops it (' + w1.slice(-90) + ')');
  await page.evaluate(() => window.__a3dZnSet('far', 6)); await open(); await hit('fill'); m = (await list())[0]; const w2 = await toast(); f = await facts(); ck(m.n === 8 && /height limit/.test(w2) && f.height <= 25, 'at FAR 6: 8 storeys, the height stops it (' + f.height + ' m)');
  await page.evaluate(() => window.__a3dZnSet('maxStoreys', 6)); ck(J(await page.evaluate(() => window.__a3dMn.fits(window.__a3dMn.list()[0].id))) === '{"n":6,"by":"storeys"}', 'a storeys limit of 6: 6'); await page.evaluate(() => window.__a3dZnSet('maxStoreys', ''));
  await open(); await page.fill(C + '[data-mn="n"]', '3'); await page.keyboard.press('Enter'); await page.waitForTimeout(200); ck((await list())[0].n === 3, 'a number typed: 3 storeys');
  await open(); await page.fill(C + '[data-mn="n"]', '0'); await page.keyboard.press('Enter'); await page.waitForTimeout(200); ck((await list())[0].n === 3 && (await page.inputValue(C + '[data-mn="n"]')) === '3', '0 is refused, and the field says 3');
  await page.selectOption(C + '[data-mn="use"]', 'use-off'); await page.waitForTimeout(200); m = (await list())[0]; ck(m.usage === 'use-off' && near(m.h, 9.3) && m.n === 2, 'its usage from the card: the height stays (' + J(m) + ')');
  if (part === 'desktop') {
    const b = await page.locator(C + '[data-mn="plus"]').boundingBox(); await page.mouse.move(b.x + 5, b.y + 5); await page.mouse.down(); await page.waitForTimeout(1000); await page.mouse.up(); await page.waitForTimeout(300); const h = (await list())[0].n; ck(h > 4, 'plus held: storey after storey (' + h + ')'); await undo(); ck((await list())[0].n === 2, 'one Undo takes the held press back');
    // a podium, a tower on it, a mast on that
    await page.evaluate((lot) => { const V = window.__V; window.__a3dTestSetObjs([V.box('Podium', 0, 0, 40, 30, 0, 4.5, 'use-ret'), V.box('Tower', 5, 5, 20, 20, 4.5, 24.8, 'use-res'), V.box('Top', 8, 8, 5, 5, 29.3, 3, 'use-res'), V.box('Beside', 40, 0, 5, 5, 4.5, 3), lot]); }, lot);
    await page.evaluate(() => { window.__a3dMn.set('Podium', 2); }); const q = await ask(); await shot('ask'); await answer('cancel'); await page.waitForTimeout(200); ck(/2 masses stand on this one/.test(q) && (await list())[0].n === 1, 'two masses above: asked first, Cancel changes nothing');
    await page.evaluate(() => { window.__a3dMn.set('Podium', 2); }); await ask(); await answer('yes'); await page.waitForTimeout(300); let L = await list(); ck(near(L[0].h, 9) && near(L[1].y0, 9) && near(L[2].y0, 33.8) && near(L[3].y0, 4.5), 'the tower and what is on it move up; one side by side stays (' + J(L.map((x) => [x.name, x.y0, x.h])) + ')');
    await undo(); L = await list(); ck(near(L[1].y0, 4.5) && near(L[0].h, 4.5), 'one Undo brings all back');
    // shapes
    await page.evaluate((lot) => window.__a3dTestSetObjs([lot, { id: 'B', t: 'box', name: 'Box', pos: [0, 5, 0], col: '#999999', prm: { Length: 57.142857, Width: 57.142857, Height: 28.571429 } }, { id: 'K', t: 'cone', name: 'Cone', pos: [30, 0, 0], col: '#999999', prm: { Radius1: 20, Radius2: 40, Height: 40 } }]), lot);
    const y = (await list())[0].y0; await page.evaluate(() => window.__a3dMn.set('B', 4)); L = await list(); ck(L[0].n === 4 && near(L[0].h, 12) && near(L[0].y0, y) && near(L[0].gba, 1600, 0.5), 'a Box takes storeys too, its base in place (' + J(L[0]) + ')');
    const r = await page.evaluate(() => window.__a3dMn.set('K', 3)); ck(r === false && !L[1].straight && /not straight up/.test(await toast()), 'a cone is refused, and says why');
    // Properties
    await page.evaluate(() => { window.__a3dBimSel.objs().find((o) => o.id === 'B').usage = 'use-res'; window.__a3dBimSel.select(['B']); }); await page.keyboard.press('Escape'); await page.evaluate(() => window.__a3dBimSel.select(['B'])); await page.waitForTimeout(400);
    const P = '.a3d-prow [data-mn="plus"]'; await page.locator(P).scrollIntoViewIfNeeded(); const n0 = (await list())[0].n; await page.click(P); await page.waitForTimeout(300); await page.locator(P).scrollIntoViewIfNeeded(); await shot('props'); ck((await list())[0].n === n0 + 1, 'the same row in Properties (' + n0 + ' and one more)');
    // another mass beside, 40 storeys timed
    await page.evaluate((lot) => window.__a3dTestSetObjs([lot]), lot); await page.evaluate(() => window.__a3dMn.add()); await page.evaluate((lot) => { const V = window.__V; window.__a3dTestSetObjs([V.box('A', -10, -10, 25, 20, 0, 9, 'use-res'), lot]); window.__a3dMn.add(); }, lot); L = await list();
    ck(L.length === 2 && near(L[1].gba / L[1].n, 400, 1), 'with a mass there: a 20 m square in the free part of the lot (' + J(L[1]) + ')');
    const over = await page.evaluate(() => { const b = window.__a3dBimSel.objs().filter((o) => o.mesh).map((o) => o.mesh.v.map((p) => [p[0], p[2]])); const bb = b.map((v) => [Math.min(...v.map((p) => p[0])), Math.max(...v.map((p) => p[0])), Math.min(...v.map((p) => p[1])), Math.max(...v.map((p) => p[1]))]); return bb[0][0] < bb[1][1] && bb[1][0] < bb[0][1] && bb[0][2] < bb[1][3] && bb[1][2] < bb[0][3]; }); ck(!over, 'and not on the other one');
    const ms = await page.evaluate(async (lot) => { window.__a3dTestSetObjs([window.__V.box('M40', 0, 0, 24, 24, 0, 124, 'use-res'), lot]); const T = []; for (const n of [41, 40, 41, 40, 41]) { const t = performance.now(); await window.__a3dMn.set('M40', n); T.push(Math.round(performance.now() - t)); } return [T, window.__a3dMn.list()[0].n]; }, lot);
    ck(ms[1] === 41 && ms[0].every((t) => t < 100), '40 storeys: a press takes ' + ms[0].join(', ') + ' ms');
  }
} else {
  await gen(); const n = await genDone(); let L = await list(), f = await facts(); await shot('gen');
  ck(n === 2 && f.gfa === 9000 && f.units === 95 && L.reduce((t, m) => t + m.n, 0) === 6 && f.height <= 25 && f.rest === 0, 'Generate massing: 2 masses, 6 storeys, 9000 m2 of GFA, 95 homes, under 25 m (' + J([L.map((m) => [m.name, m.n, m.gba]), f]) + ')');
  await press('building', 'Make building'); await until(() => window.__a3dBuilding.state().bytes > 0 && window.__a3dBimSel.objs().some((o) => o.made), null, 60000); f = await facts(); ck(f.gfa === 9000 && f.storeys === 6 && !(await page.evaluate(() => { window.__a3dPath.draw(); return document.querySelector('#a3d-path .over'); })), 'as a building: the same, and at the limit is not over it (' + J(f) + ')');
  L = await list(); await page.evaluate((id) => window.__a3dMn.set(id, 1), L[0].id); await open(); await page.waitForTimeout(700); L = await list(); await shot('made');
  ck(L[0].n === 1 && near(L[1].y0, 3.1) && (await page.evaluate(() => document.querySelector('#a3d-path [data-pa="building"]').className)).includes('old'), 'a made mass is changed from the card, and the building is out of date'); await page.keyboard.press('Escape');
  await press('building', 'Update the building'); await until(() => { const f = window.__a3dPresent.facts(); return f.storeys === 2; }, null, 60000); f = await facts(); ck(f.storeys === 2 && f.gba === 2800, 'Update the building: 2 storeys, 2800 m2 (' + J(f) + ')');
}
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
