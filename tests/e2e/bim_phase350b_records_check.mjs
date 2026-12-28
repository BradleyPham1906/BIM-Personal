/* bim_phase350b_records_check.mjs -- V350b's browser check: the Workflow panel's Records tab (workflow/wf-records.js): restore points made
   and restored, a set issued as a numbered zip and logged, the report binder saved, and all of it kept with the project.
     node tests/e2e/bim_phase350b_records_check.mjs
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
/* AMENDED FOR V389: Home's workflow tools start folded, one press away */
const unfold = () => page.evaluate(() => { const b = document.querySelector('#acad-start [data-hmsec="flow"] h2 [data-home="fold"]'); if (b && b.getAttribute('aria-expanded') === 'false') b.click(); });
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
const boot = async () => {
  await page.goto(base + '/canvas_v10.html');
  await page.waitForFunction(() => window.__acad3dV350b && window.__a3dWorkflow && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
  await page.waitForSelector('#acad-qat [data-acad-ui="workflow"]', { timeout: 20000 });
};
const box = (id, x0, x1) => page.evaluate(([id, x0, x1]) => {
  const v = [[x0, 0, 0], [x1, 0, 0], [x1, 0, 2], [x0, 0, 2], [x0, 3, 0], [x1, 3, 0], [x1, 3, 2], [x0, 3, 2]];
  const o = { id, t: 'solid', name: id, col: '#8a8f96', pos: [0, 0, 0], mesh: { v, f: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] } };
  window.__a3dTestSetObjs(window.__a3dTestObjs().concat([o]));
}, [id, x0, x1]);
const probe = process.argv.includes('--probe');
console.log('V350b check, Chromium ' + browser.version());
await boot();
await page.evaluate(() => window.__a3dTestSetObjs([]));
await box('A', 0, 2);

// 1. the ISSUESET command opens the Records tab: three parts, nothing yet
await page.evaluate(() => window.__a3dRunCmd('wfrecords'));
await page.waitForSelector('#a3d-wf [data-wfform="point"]');
const t1 = await page.textContent('#a3d-wf .a3d-wf-body');
ck(/Restore points/.test(t1) && /Issue a set/.test(t1) && /Report binder/.test(t1) && /Nothing issued yet/.test(t1), 'the Records tab has restore points, issue a set and the report binder');

// 2. a restore point is made and listed
await page.fill('#a3d-wf [data-wfform="point"] input', 'One block');
await page.click('#a3d-wf [data-wfform="point"] button');
await page.waitForSelector('#a3d-wf [data-wfrestore]');
const pts = () => page.evaluate(() => [...document.querySelectorAll('#a3d-wf [data-wfrestore]')].map((b) => b.closest('li').querySelector('b').textContent));
ck(JSON.stringify(await pts()) === '["One block"]', 'a restore point is made (' + await pts() + ')');

// 3. the model changes, a second point; restoring the first brings the one block back
await box('B', 4, 6);
await page.fill('#a3d-wf [data-wfform="point"] input', 'Two blocks');
await page.click('#a3d-wf [data-wfform="point"] button');
await page.waitForFunction(() => document.querySelectorAll('#a3d-wf [data-wfrestore]').length === 2);
ck(JSON.stringify(await pts()) === '["Two blocks","One block"]', 'the newest point is first (' + await pts() + ')');
const objsBefore = await page.evaluate(() => window.__a3dTestObjs().length);
await page.click('#a3d-wf li:nth-child(2) [data-wfrestore]');
await page.waitForTimeout(300);
const objsAfter = await page.evaluate(() => window.__a3dTestObjs().length);
ck(objsBefore === 2 && objsAfter === 1, 'Restore brings back the model as it was (' + objsBefore + ' to ' + objsAfter + ' elements)');

// 4. Project history opens the full history
await page.click('#a3d-wf [data-wfhist]');
await page.waitForTimeout(300);
ck(await page.evaluate(() => !!document.querySelector('#a3d-propsbody [data-histmsg]')), 'Project history opens the history panel');

// 5. issue a set: a numbered zip, its README, and the issue in the log with its chip
await page.fill('#a3d-wf [data-wfform="issue"] input[name="title"]', 'For review');
await page.fill('#a3d-wf [data-wfform="issue"] input[name="to"]', 'The client');
const [dz] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }).catch(() => null), page.click('#a3d-wf [data-wfform="issue"] button')]);
const zname = dz ? dz.suggestedFilename() : '';
const zip = dz ? fs.readFileSync(await dz.path()) : Buffer.alloc(0);
ck(/ issue 01\.zip$/.test(zname) && zip.slice(0, 4).toString('hex') === '504b0304' && zip.includes('README.txt'), 'Issue a set saves a numbered zip with its README (' + zname + ', ' + zip.length + ' bytes)');
await page.waitForFunction(() => /Issue 01/.test(document.querySelector('#a3d-wf .a3d-wf-body').textContent));
const iss = await page.evaluate(() => [...document.querySelectorAll('#a3d-wf .a3d-wf-sec')][1].querySelector('li').textContent);
const chips = () => page.evaluate(() => [...document.querySelectorAll('#a3d-wf .a3d-wf-chip')].map((c) => c.textContent));
ck(/For review, to The client/.test(iss) && /\d+ files?/.test(iss) && /^Issued Issue 1, /.test((await chips())[5]), 'the issue is logged and its chip says so (' + iss + '; ' + (await chips())[5] + ')');
ck((await pts())[0] === 'Issue 1: For review', 'the issue kept the model as a restore point (' + (await pts())[0] + ')');

// 6. the report binder: one page with the project's reports
const [db] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }).catch(() => null), page.click('#a3d-wf [data-wfbinder]')]);
const bh = db ? fs.readFileSync(await db.path(), 'utf8') : '';
ck(/report binder\.html$/.test(db ? db.suggestedFilename() : '') && /<h2>Contents<\/h2>/.test(bh) && /Restore points/.test(bh) && /For review/.test(bh) && /Schedule: /.test(bh), 'the report binder gathers the reports (' + (db && db.suggestedFilename()) + ', ' + bh.length + ' chars)');
if (probe) await page.screenshot({ path: process.env.SHOT || '/tmp/350b.png' });

// 7. kept with the project: after a reload the log and the points are there; Home has the Issued card
await page.keyboard.press('Escape');
await page.waitForTimeout(2500);
await boot();
await page.evaluate(() => window.__a3dWorkflow('records'));
await page.waitForSelector('#a3d-wf [data-wfform="point"]');
ck(/Issue 01/.test(await page.textContent('#a3d-wf .a3d-wf-body')) && (await pts()).length === 3, 'after a reload the issue log and the points are kept (' + (await pts()).length + ' points)');
await page.keyboard.press('Escape');
await page.click('#acad-doctabs [data-dt="start"]'); await page.waitForSelector('#acad-start.show .hm');
await unfold(); await page.click('#acad-start .hm-flowcard[data-k="records"]');
await page.waitForSelector('#a3d-wf');
ck(await page.evaluate(() => document.querySelector('#a3d-wf [data-wftab="records"]').classList.contains('on')), 'Home\'s Issue a set card opens the Records tab');

ck(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
