/* bim_phase364_connect_check.mjs -- V364 and V365's browser check (docs/work-orders/v364/SPEC.md C-16, v365/SPEC.md C-14): a
   podium and a tower drawn as masses are made a building with the button in Properties; their GBA, units and coverage stay;
   one Undo takes it all back; made again, BIM opens it, a selection made on either side shows on the other, a wall moved
   there changes the areas; a usage chosen in Properties and undone; the project loaded again has its numbers without BimCraft;
   a courtyard is refused and nothing changes. The same Properties at a phone's width, and the time 5 and 40 floors take.
     node tests/e2e/bim_phase364_connect_check.mjs [desktop|phone|time] [shots-dir]
   Uses the Playwright and Chromium preinstalled in the container (/opt/node-tools, /opt/pw-browsers). */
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
const page = await browser.newPage({ locale: 'de-DE', viewport: part === 'phone' ? { width: 390, height: 844 } : { width: 1600, height: 900 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV365 && window.__a3dMakeBuilding, null, { timeout: 60000 });
await page.evaluate(() => { window.__a3dEnter(); window.__V = {
  box: (id, x, z, w, d, y, h, usage) => ({ id, t: 'solid', name: id, pos: [0, 0, 0], col: '#9fb7d6', usage, mesh: { v: [[x, y, z], [x + w, y, z], [x + w, y, z + d], [x, y, z + d], [x, y + h, z], [x + w, y + h, z], [x + w, y + h, z + d], [x, y + h, z + d]], f: [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]] } }),
  gba: () => { const s = window.__a3dUsageSummary(null); return { t: Math.round(s.total.GBA * 100) / 100, by: Object.fromEntries(s.rows.map((r) => [r.usage, Math.round(r.GBA * 100) / 100])), units: s.rows.map((r) => r.values.units).filter((x) => x != null)[0] }; } }; });
const V = () => page.evaluate(() => window.__V.gba());
const until = (fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 20000, polling: 100 }).then(() => true, () => false);
const masses = () => page.evaluate(() => { window.__a3dTestSetObjs([window.__V.box('Podium', 0, 0, 40, 30, 0, 4.5, 'use-ret'), window.__V.box('Tower', 5, 5, 20, 20, 4.5, 24.8, 'use-res')]); });
const J = JSON.stringify;

if (part === 'time') {
  for (const n of [5, 40]) {
    const r = await page.evaluate(async (n) => { window.__a3dTestSetObjs([window.__V.box('M' + n, 0, 0, 24, 24, 0, n * 3.1, 'use-res')]); const t = performance.now(), x = await window.__a3dMakeBuilding(['M' + n]); return { ms: Math.round(performance.now() - t), said: x.said, gba: window.__V.gba().t }; }, n);
    ck(!!r.said && Math.abs(r.gba - n * 576) < 0.1, n + ' floors in the page, drawn and measured: ' + r.ms + ' ms (' + r.said + ')');
    await page.keyboard.press('Control+z'); await page.waitForTimeout(300);
  }
} else {
  await masses();
  const a = await V();
  ck(a.t === 4400 && a.by['use-ret'] === 1200 && a.by['use-res'] === 3200, 'the masses: ' + J(a));
  await page.evaluate(() => { window.__a3dBimSel.select(['Podium', 'Tower']); });
  await page.waitForSelector('[data-propusageact="makebuilding"]', { state: 'attached', timeout: 8000 });
  if (part === 'phone') {
    await page.getByText('Props', { exact: true }).first().click();
    await page.waitForTimeout(500);
  }
  const vis = await page.isVisible('[data-propusageact="makebuilding"]');
  if (vis) await page.click('[data-propusageact="makebuilding"]'); else await page.evaluate(() => document.querySelector('[data-propusageact="makebuilding"]').click());
  ck(vis, 'the Make building button is in reach in Properties');
  const ok = await until(() => window.__a3dBuilding.state().objs > 0 && (window.__a3dBldUse.levels() || []).length === 9, null, 40000);
  const b = await V(), s = await page.evaluate(() => { const x = window.__a3dBuilding.state(); return { objs: x.objs, walls: x.walls, box: x.box }; });
  ck(ok && J(a) === J(b), 'made a building: the same areas and units (' + J(b) + '), ' + s.walls + ' walls');
  ck(s.box && Math.abs(s.box[0][0]) < 0.005 && Math.abs(s.box[0][2]) < 0.005 && Math.abs(s.box[1][0] - 40) < 0.005 && Math.abs(s.box[1][2] - 30) < 0.005, 'the walls\' outside is on the mass\'s edge (' + J(s.box) + ')');
  await page.waitForTimeout(400);
  const txt = await page.evaluate(() => (document.querySelector('[data-propusage="bld:"]') || { closest: () => null }).closest('.a3d-pgbody')?.textContent || '');
  ck(/inside the walls/.test(txt) && /Use the mass(es)? again/.test(txt), 'Properties lists the building\'s levels and its masses (' + txt.slice(0, 120) + ')');
  if (shots) await page.screenshot({ path: path.join(shots, 'v364-' + part + '.png') });
  const wide = await page.evaluate(() => { const g = document.querySelector('[data-propusage="bld:"]'), p = g && g.closest('.a3d-pgbody'); return p ? p.scrollWidth - p.clientWidth : -1; });
  ck(wide >= 0 && wide <= 1, 'nothing in it is cut off sideways (' + wide + ' px)');
  await page.evaluate(() => { document.activeElement && document.activeElement.blur(); }); await page.keyboard.press('Control+z'); await page.waitForTimeout(500);
  const u = await V(), us = await page.evaluate(() => window.__a3dBuilding.state());
  ck(J(u) === J(a) && us.objs === 0 && us.rev === 0, 'one Undo: the masses count again and the building is gone (' + J(u) + ')');
  await page.keyboard.press('Control+y'); await page.waitForTimeout(500);
  ck(J(await V()) === J(a) && (await page.evaluate(() => window.__a3dBuilding.state().objs)) > 0, 'Redo brings it back');
  // a level's usage in Properties, and undone
  await page.evaluate(() => { const l = window.__a3dBldUse.levels()[1].guid, q = document.querySelector('[data-propusage="bld:' + l + '"]'); q.value = 'use-off'; q.dispatchEvent(new Event('change', { bubbles: true })); });
  const c = await V(); await page.evaluate(() => { document.activeElement && document.activeElement.blur(); }); await page.keyboard.press('Control+z'); await page.waitForTimeout(300);
  ck(c.by['use-off'] === 400 && c.by['use-res'] === 2800 && J(await V()) === J(a), 'a level given Office counts as Office (' + J(c.by) + '), and Undo puts it back');
  if (part === 'desktop') {
    // BIM: the selection both ways, a wall moved
    const g = await page.evaluate(() => { const o = window.__a3dBimSel.objs().filter((x) => x.bim && x.bim.building && x.bim.type === 'wall')[0]; window.__a3dBimSel.select([o.id]); return o.bim.guid; });
    await page.evaluate(() => [...document.querySelectorAll('#a3d-ribbon [data-ribview]')].filter((b) => b.textContent.trim() === 'Building')[0].click());
    const s1 = await until((g) => { const r = window.__a3dBimSel.read(); return r && r.length === 1 && r[0] === g; }, g, 45000);
    ck(s1, 'a wall selected in the model is selected in BIM (' + J(await page.evaluate(() => window.__a3dBimSel.read())) + ')');
    const fe = await page.$('.a3d-bca-frame'), fr = await fe.contentFrame(), cv = await fr.$('[data-canvas]'), bx = await cv.boundingBox();
    let got = null;
    for (const [x, y] of [[0.5, 0.5], [0.45, 0.55], [0.55, 0.45], [0.5, 0.62], [0.4, 0.5], [0.6, 0.55]]) { await page.mouse.click(bx.x + bx.width * x, bx.y + bx.height * y); await page.waitForTimeout(700);
      got = await page.evaluate(() => ({ bim: window.__a3dBimSel.read(), model: window.__a3dBimSel.model() })); if (got.bim.length && got.bim[0] !== g) break; }
    ck(got.bim.length > 0 && got.bim[0] !== g && J(got.bim) === J(got.model), 'a click in BIM selects it in the model (' + J(got) + ')');
    const mv = await page.evaluate(async () => {
      const w = document.querySelector('.a3d-bca-frame').contentWindow, W = await w.eval("import('./assets/apps/bimcraft/0.16/model-walls.js')");
      const api = w.ccAddons.loader.makeApi({ onDeactivate() {}, log() {}, storage: { get() { return null; }, set() {}, remove() {} }, t: (k) => k }, { id: 'check', manifest: { name: 'Check', permissions: [] } });
      const lv = window.__a3dBldUse.levels()[0].guid; let n = 0;
      await api.model.write('move', (q) => { const st = q.byGuid(lv), L = W.readWalls(q, st); const e = L.filter((k) => Math.abs(k.a[0] - k.b[0]) < 1 && k.a[0] > 39000)[0]; n = L.length; W.updateWall(q, e.guid, { a: [e.a[0] + 1000, e.a[1]], b: [e.b[0] + 1000, e.b[1]] }); return null; });
      return n; });
    await page.waitForTimeout(500);
    await page.click('#a3d-pagetabs [data-pt="model"]');
    const mvd = await until(() => Math.abs((window.__a3dBldUse.levels()[0] || {}).gross - 1230) < 0.5, null, 30000);
    ck(mvd, 'a wall moved 1 m in BIM and applied: the podium is 1230 m² (' + J(await V()) + ', ' + mv + ' walls on it)');
    // saved and opened again: measured numbers, no engine loaded
    await page.waitForTimeout(1200); const before = await V(); await page.reload();
    await page.waitForFunction(() => window.__acad3dV365, null, { timeout: 60000 });
    await page.evaluate(() => window.__a3dEnter()); await page.waitForTimeout(1500);
    const again = await page.evaluate(() => { const s = window.__a3dUsageSummary(null); return { t: Math.round(s.total.GBA * 100) / 100, engine: !!window.BIMCRAFT }; });
    ck(again.t === before.t && !again.engine, 'opened again: ' + again.t + ' m² without loading BimCraft');
  }
  // a courtyard refused
  const cy = await page.evaluate(async () => {
    const O = [[0, 0], [30, 0], [30, 30], [0, 30]], I = [[10, 10], [20, 10], [20, 20], [10, 20]], v = [], f = [];
    [[O, 0], [I, 4], [O, 8], [I, 12]].forEach(([R], k) => R.forEach((p) => v.push([p[0] + 100, k < 2 ? 0 : 3, p[1]])));
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; f.push([i, j, 8 + j, 8 + i], [4 + j, 4 + i, 12 + i, 12 + j], [i, 4 + i, 4 + j, j], [8 + i, 8 + j, 12 + j, 12 + i]); }
    const n0 = window.__a3dUndoDepth(), r0 = window.__a3dBuilding.state().rev; window.__a3dBimSel.objs().push({ id: 'C', t: 'solid', name: 'C', pos: [0, 0, 0], mesh: { v, f } });
    const r = await window.__a3dMakeBuilding(['C']); return { e: r.error, said: r.said, same: window.__a3dUndoDepth() === n0 && window.__a3dBuilding.state().rev === r0 }; });
  ck(cy.e === 'courtyard' && cy.same, 'a courtyard is refused, nothing changed: ' + cy.said);
}
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(part + ': ' + pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close(); process.exit(fail ? 1 : 0);
