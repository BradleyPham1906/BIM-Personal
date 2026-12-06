/* bim_phase345_project_file_check.mjs -- V345's browser check: one project file (io/craft-docs.js). Each sister app's own
   document is kept with the project when its tab is left, goes back in when its frame is ready (after a reload, or from
   the project file in a fresh browser), and the links come with it: Detail's members are not added twice.
     node tests/e2e/bim_phase345_project_file_check.mjs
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
const errs = [], away = [];
const watch = (page) => {
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
  page.on('request', (q) => { const u = q.url(); if (!u.startsWith(base) && !/^(data|blob|about):/.test(u)) away.push(u.slice(0, 120)); });
};
const boot = async (page) => {
  await page.goto(base + '/canvas_v10.html');
  await page.waitForFunction(() => window.__acad3dV345 && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
};
console.log('V345 check, Chromium ' + browser.version());
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
const page = await ctx.newPage(); watch(page);
await boot(page);
await page.evaluate(() => {
  const box = (x0, y0, z0, x1, y1, z1) => ({ v: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
    f: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] });
  const I = 0.0254, W8 = { shape: 'ibeam', d: 8 * I, bf: 8 * I, tf: 0.435 * I, tw: 0.285 * I };
  const el = (id, name, mesh, bim) => ({ id, t: 'solid', name, col: '#8a8f96', pos: [0, 0, 0], mesh, bim });
  window.__a3dTestSetObjs([
    el('c1', 'Column_1', box(-0.1, 0, -0.1, 0.1, 4, 0.1), { type: 'column', width: 0.2, depth: 0.2, height: 4, baseY: 0, center: [0, 0], rotation: 0, section: W8, typeId: 'ct-w8x31', typeCat: 'column' }),
    el('c2', 'Column_2', box(5.9, 0, -0.1, 6.1, 4, 0.1), { type: 'column', width: 0.2, depth: 0.2, height: 4, baseY: 0, center: [6, 0], rotation: 0, section: W8 }),
    el('b1', 'Beam_1', box(0, 3.7, -0.075, 6, 4, 0.075), { type: 'beam', p1: [0, 0], p2: [6, 0], topY: 4, baseY: 3.7, depth: 0.3, width: 0.15, section: { shape: 'ibeam', d: 0.3, bf: 0.15, tw: 0.007, tf: 0.01 } }),
  ]);
});
await page.waitForTimeout(300);
const fr = (p, app) => p.frames().find((x) => new RegExp(app + '-app/[0-9.]+/').test(x.url()));
const tab = async (p, id, st) => { await p.click('#a3d-ribbon [data-ribtab="' + id + '"]'); if (st) await p.waitForFunction((s) => window[s].state().ready, st, { timeout: 90000 }); };
const rec = (p) => p.evaluate(() => window.__a3dCraftDocs.record());
const idle = (p) => p.waitForFunction(() => { const b = window.__a3dCraftDocs.state().busy; return !Object.keys(b).some((k) => b[k]); }, null, { timeout: 30000 });
const dMembers = (p) => fr(p, 'detailcraft').evaluate(() => window.detailcraft.model.state.members.length);

// 1. Detail: our members go in by themselves; a base plate is detailed there; the tab is left
await tab(page, 'detail', '__a3dDetailCraft');
await page.waitForFunction(() => window.__a3dDetailCraft.state().sent, null, { timeout: 30000 });
const plate = await fr(page, 'detailcraft').evaluate(() => { const m = window.detailcraft.model, col = m.state.members.find((x) => x.type === 'column');
  m.change('base plate', (tx) => tx.addConnection({ type: 'baseplate', column: col.id })); return m.state.connections.length; }).catch((e) => String(e));
await page.click('#a3d-ribbon [data-ribtab="arch"]');
await page.waitForTimeout(300); await idle(page);
const r1 = await rec(page);
ck(plate === 1 && r1 && r1.apps.detail && /\.detailcraft$/.test(r1.apps.detail.files[0].name) && Object.keys(r1.links.detail.map || {}).length === 3,
  'left, Detail\'s own Save is kept with the project, with its member map (' + JSON.stringify({ plate, r1 }) + ')');

// 2. Model and Markup: two other ways their own Save leaves them (the host, a download link)
await tab(page, 'model', '__a3dModelCraft');
await page.click('#a3d-ribbon [data-ribtab="arch"]'); await page.waitForTimeout(300); await idle(page);
await tab(page, 'markup', '__a3dMarkupCraft');
await page.waitForFunction(() => window.__a3dMarkupCraft.state().sent, null, { timeout: 30000 }).catch(() => {});
await page.waitForFunction(() => { const f = document.querySelector('.a3d-mca iframe'); return f && f.contentWindow.markupcraft && f.contentWindow.markupcraft.files.length; }, null, { timeout: 30000 }).catch(() => {});
await page.click('#a3d-ribbon [data-ribtab="arch"]'); await page.waitForTimeout(300); await idle(page);
const r2 = await rec(page);
ck(r2.apps.model && /\.modelcraft$/.test(r2.apps.model.files[0].name) && r2.apps.markup && /\.pdf$/i.test(r2.apps.markup.files[0].name),
  'Model\'s Save (through its host) and Markup\'s (a download link) are kept too (' + JSON.stringify({ model: r2.apps.model, markup: r2.apps.markup }) + ')');

// 3. the project file carries each document once
const env = JSON.parse(await page.evaluate(() => window.__a3dProjectEnvelope()));
const hs = Object.keys(env.crafts || {});
ck(env.data.crafts && hs.length === 3 && hs.includes(r2.apps.detail.files[0].h) && env.data.crafts.links.detail,
  'the project file carries the record and the three documents by hash (' + hs.join(',') + ', ' + Math.round(JSON.stringify(env).length / 1024) + ' KB)');

// 4. a reload: Detail has the project's model again, with the plate, and our members are not added twice
await page.reload();
await page.waitForFunction(() => window.__acad3dV345 && window.__a3dRunCmd, null, { timeout: 60000 });
await page.evaluate(() => window.__a3dEnter());
await tab(page, 'detail', '__a3dDetailCraft'); await idle(page); await page.waitForTimeout(800);
const after = await fr(page, 'detailcraft').evaluate(() => ({ members: window.detailcraft.model.state.members.length, conns: window.detailcraft.model.state.connections.length }));
const map4 = await page.evaluate(() => Object.keys(window.__a3dDetailCraft.state().map).length);
ck(after.members === 3 && after.conns === 1 && map4 === 3,
  'reloaded, Detail opens with the project\'s own model: 3 members, the plate kept, the link map back (' + JSON.stringify({ after, map4 }) + ')');
await page.click('#a3d-ribbon [data-ribtab="arch"]'); await page.waitForTimeout(300); await idle(page);

// 5. the project file in a fresh browser: a new tab of its own, and Detail opens it
const ctx2 = await browser.newContext({ viewport: { width: 1600, height: 900 } });
const p2 = await ctx2.newPage(); watch(p2);
await boot(p2);
await p2.evaluate((t) => window.__a3dImportProject(t, 'house.acad3d.json'), JSON.stringify(env));
await p2.waitForTimeout(500);
await tab(p2, 'detail', '__a3dDetailCraft'); await idle(p2); await p2.waitForTimeout(800);
const fresh = await fr(p2, 'detailcraft').evaluate(() => ({ members: window.detailcraft.model.state.members.length, conns: window.detailcraft.model.state.connections.length }));
ck(fresh.members === 3 && fresh.conns === 1, 'in a fresh browser, the project file brings Detail\'s model with it (' + JSON.stringify(fresh) + ')');
await tab(p2, 'markup', '__a3dMarkupCraft'); await idle(p2);
await p2.waitForFunction(() => { const f = document.querySelector('.a3d-mca iframe'); return f && f.contentWindow.markupcraft && f.contentWindow.markupcraft.files.length; }, null, { timeout: 30000 }).catch(() => {});
const mk = await fr(p2, 'markupcraft').evaluate(() => window.markupcraft.files.map((f) => f.name));
ck(mk.length === 1, 'and Markup\'s sheet, once (' + mk.join(', ') + ')');

ck(away.length === 0, 'nothing left the site (' + away.slice(0, 3).join(' | ') + ')');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' of ' + (pass + fail));
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
