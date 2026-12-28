/* bim_phase351_sync_check.mjs -- V351's browser check (docs/work-orders/v351/SPEC.md C-15): Takeoff and Detail follow the
   model as a schedule does. Walls drawn with Takeoff in split view reach it without its tab being shown again; walls made
   250 mm send their 200 mm rows to 0; a door deleted sends its row to 0; a project renamed makes no row twice; BimCraft's
   sample building comes in by type, with no "Walls, 0 mm", and a send waits for BIM's apply in flight; a steel W column
   reaches Detail, its tab not shown. The model is changed through the app's own code (the wall, door, column and type
   tools, Properties' rebuild, Delete, the title block), so each change passes the bus as a drawn one does.
     node tests/e2e/bim_phase351_sync_check.mjs [shots-dir]
   Uses the Playwright and Chromium preinstalled in the container (/opt/node-tools, /opt/pw-browsers). */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const shots = process.argv[2] || '';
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
const errs = [], away = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
page.on('request', (q) => { const u = q.url(); if (!u.startsWith(base) && !/^(data|blob|about):/.test(u)) away.push(u.slice(0, 120)); });
console.log('V351 check, Chromium ' + browser.version());
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV351 && window.__a3dRunCmd && window.__a3dSplit, null, { timeout: 60000 });
await page.evaluate(() => window.__a3dEnter());
await page.waitForSelector('#a3d-pagetabs [data-pt]', { timeout: 20000 });
await page.evaluate(() => {
  window.__a3dTestSetObjs([]);
  /* Takeoff's rows that our app made: name → quantity (a count's number is in given) */
  window.__v351rows = () => {
    const f = document.querySelector('.a3d-tca iframe'), w = f && f.contentWindow, s = w && w.takeoffcraft && w.takeoffcraft.model.state, o = {};
    if (s) for (const i of s.items) if (i.origin && i.origin.app === 'World BIM Platform') o[i.name] = i.type === 'count' ? i.given : i.qty;
    return o;
  };
  window.__v351all = () => { const f = document.querySelector('.a3d-tca iframe'), w = f && f.contentWindow; return w && w.takeoffcraft ? w.takeoffcraft.model.state.items.map((i) => ({ name: i.name, project: i.origin && i.origin.project })) : []; };
});
const rows = () => page.evaluate(() => window.__v351rows());
const status = () => page.evaluate(() => (document.querySelector('.a3d-tca-status') || {}).textContent || '');
const until = (fn, arg, ms) => page.waitForFunction(fn, arg, { timeout: ms || 15000, polling: 100 }).then(() => true, () => false);
const st = () => page.evaluate(() => { const T = window.__a3dTakeoffCraft.state(); return { open: T.open, sent: T.sent, project: T.project }; });

// 1. Takeoff opened from its page tab, then split: the model on the left, Takeoff on the right
await page.click('#a3d-pagetabs [data-pt="takeoff"]');
await page.waitForFunction(() => window.__a3dTakeoffCraft.state().ready, null, { timeout: 90000 });
await page.waitForTimeout(1000);
await page.click('#a3d-ribbon [data-ribview="split"]'); await page.waitForTimeout(700);
const sp = await page.evaluate(() => ({ split: window.__a3dSplit(), open: window.__a3dTakeoffCraft.state().open, rows: Object.keys(window.__v351rows()).length }));
ck(sp.split && sp.open && sp.rows === 0, 'Takeoff in split view beside the model, no rows from an empty model (' + JSON.stringify(sp) + ')');

// 2. two walls drawn (the app's wall code): Takeoff's rows change by themselves, its tab not shown again
let t0 = Date.now();
const W = await page.evaluate(() => ({ a: window.__a3dCurvedWall([[0, 0], [4, 0]], null, 0.2, 3), b: window.__a3dCurvedWall([[6, 0], [6, 2]], null, 0.2, 3) }));
const got2 = await until(() => window.__v351rows()['Walls, 200 mm, area'] === 18);
const ms2 = Date.now() - t0;
const r2 = await rows();
ck(W.a && W.b && got2 && r2['Walls, 200 mm, length'] === 6, 'two walls drawn: Takeoff has them in ' + ms2 + ' ms, its tab not shown again (' + JSON.stringify(r2) + ')');
ck(/^Takeoff updated from the model: 3 new$/.test(await status()), 'the status line says what changed (' + await status() + ')');

// 3. two doors (the app's door code), of two sizes
const Dr = await page.evaluate((w) => ({ d9: window.__a3dDoorAt(w.a, [1, 0], 0.9, 2.1), d10: window.__a3dDoorAt(w.a, [3, 0], 1.0, 2.1) }), W);
const got3 = await until(() => { const r = window.__v351rows(); return r['Doors, 900 x 2100 mm'] === 1 && r['Doors, 1000 x 2100 mm'] === 1; });
ck(Dr.d9 && Dr.d10 && got3, 'two doors placed: a row for each size (' + JSON.stringify(await rows()) + ')');
const n3 = (await page.evaluate(() => window.__v351all())).length;

// AMENDED AFTER V413: a wall's area is net of its doors: 18 less 0.9 x 2.1 and 1.0 x 2.1 is 14.01; with one door gone and
// one wall half a metre higher, 18 + 2 less 1.89 is 18.11
// 4. the walls made 250 mm (Properties' rebuild): the 250 mm rows come in, the 200 mm rows go to 0, none removed
await page.evaluate((w) => { window.__a3dRebuildWall(w.a, 0.25); window.__a3dRebuildWall(w.b, 0.25); }, W);
const got4 = await until(() => { const r = window.__v351rows(); return r['Walls, 250 mm, area'] === 14.01 && r['Walls, 200 mm, area'] === 0; });
const r4 = await rows(), s4 = await status();
ck(got4 && r4['Walls, 200 mm, length'] === 0 && r4['Walls, 200 mm, volume'] === 0 && r4['Walls, 250 mm, length'] === 6,
  'walls made 250 mm: their rows come in and the 200 mm rows go to 0 (' + JSON.stringify(r4) + ')');
ck(/^Takeoff updated from the model: 3 new, 3 gone \(set to 0\)$/.test(s4), 'the status line counts the rows gone (' + s4 + ')');

// 5. a door deleted (Delete): its row goes to 0, the other stays
await page.evaluate((d) => { window.__a3dSelectPair(d.d10); window.__a3dRunCmd('del'); }, Dr);
const got5 = await until(() => { const r = window.__v351rows(); return r['Doors, 1000 x 2100 mm'] === 0 && r['Doors, 900 x 2100 mm'] === 1; });
ck(got5 && /1 gone \(set to 0\)$/.test(await status()), 'a door deleted: its row goes to 0, the other stays (' + JSON.stringify(await rows()) + '; ' + await status() + ')');

// 6. the project renamed, then a wall changed: the same rows update, none made twice (D6: the name is pinned)
const pin = (await st()).project;
await page.evaluate(() => { const tb = window.__a3dTitleBlockGet(); tb.project = 'V351 renamed project'; window.__a3dTitleBlockSet(tb); });
await page.waitForTimeout(300);
await page.evaluate((w) => window.__a3dRebuildWall(w.a, undefined, 3.5), W);
const got6 = await until(() => window.__v351rows()['Walls, 250 mm, area'] === 18.11);
const all6 = await page.evaluate(() => window.__v351all());
const ours6 = all6.filter((i) => i.project !== undefined);
ck(got6 && pin && all6.length === n3 + 3 && ours6.every((i) => i.project === pin) && (await st()).project === pin,
  'renamed, then a wall made 3.5 m high: the same rows update, none made twice, under the pinned name "' + pin + '" (' + all6.length + ' rows; ' + (n3 + 3) + ' expected)');

// 7. BimCraft's sample building applied (bimBldCommit, as BIM's Apply does): rows by type, with sizes, none "Walls, 0 mm"
const ifc = fs.readFileSync(path.join(root, 'runtime/bimcraft-app/0.16.0/assets/apps/bimcraft/0.16/samples/sample-house.ifc'), 'utf8');
await page.evaluate((t) => window.__a3dBuilding.commit(t, 'sample-house'), ifc);
t0 = Date.now();
const got7 = await until(() => window.__v351rows()['Walls: Exterior 2×6: wall area'] > 0, null, 30000);
const ms7 = Date.now() - t0;
const r7 = await rows(), names7 = Object.keys(r7);
ck(got7 && !names7.some((n) => /^Walls, 0 mm/.test(n)) && names7.some((n) => /^Doors: .+: count$/.test(n)) && names7.some((n) => /^Windows: .+: count$/.test(n)),
  'the sample building applied: its rows by type in ' + ms7 + ' ms from the apply, doors and windows by type, no "Walls, 0 mm" (' + names7.filter((n) => /^(Walls|Doors|Windows):/.test(n)).slice(0, 6).join(' | ') + ')');
ck(r7['Walls, 250 mm, area'] === 18.11, 'our own walls stay beside the building\'s (' + r7['Walls, 250 mm, area'] + ')');

// 8. a send while BIM's apply is in flight waits for it
await page.evaluate(() => { window.__v351go = null; window.__a3dBimCraft.state().applying = new Promise((r) => { window.__v351go = r; }); });
const sendP = page.evaluate(() => window.__a3dTakeoffCraft.send());
await page.waitForTimeout(500);
const waiting = await status();
await page.evaluate(() => { window.__a3dBimCraft.state().applying = null; window.__v351go(1); });
const sentN = await sendP;
ck(/^Waiting for BIM's changes to reach the model/.test(waiting) && sentN > 0 && /^Takeoff is up to date with the model$/.test(await status()),
  'Send while BIM applies: it waits, then sends (' + JSON.stringify({ waiting, sentN, now: await status() }) + ')');
if (shots) await page.screenshot({ path: path.join(shots, 'v351-split.png') });

// 9. Detail loaded once, then left: a steel W column drawn reaches it, and Takeoff, their tabs not shown
await page.click('#a3d-ribbon [data-ribtab="detail"]');
await page.waitForFunction(() => window.__a3dDetailCraft.state().ready, null, { timeout: 90000 });
await page.waitForTimeout(1000);
await page.click('#a3d-pagetabs [data-pt="model"]'); await page.waitForTimeout(700);
const m0 = await page.evaluate(() => window.__a3dDetailCraft.info().members);
const C = await page.evaluate(() => { const id = window.__a3dColumnAt([9, 3], 0, 0.2, 0.2, 3); return { id, typed: window.__a3dAssignType(id, 'ct-w8x31') }; });
const got9 = await until((m) => window.__a3dDetailCraft.info().members === m + 1, m0, 20000);
const d9 = await page.evaluate(() => {
  const w = document.querySelector('.a3d-dtc iframe').contentWindow;
  return { profiles: w.detailcraft.model.state.members.map((m) => String(m.profile).toUpperCase()), detail: window.__a3dDetailCraft.state().open, takeoff: window.__a3dTakeoffCraft.state().open };
});
const got9t = await until(() => window.__v351rows().Columns === 1);
ck(C.id && C.typed && got9 && d9.profiles.includes('W8X31') && !d9.detail, 'a steel W8x31 column drawn reaches Detail, its tab not shown (' + JSON.stringify(d9) + ')');
ck(got9t && !d9.takeoff, 'and Takeoff, its tab not shown either (Columns: ' + (await rows()).Columns + ')');

ck(away.length === 0, 'nothing left the site (' + away.slice(0, 3).join(' | ') + ')');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
