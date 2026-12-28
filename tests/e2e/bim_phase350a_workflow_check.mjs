/* bim_phase350a_workflow_check.mjs -- V350a's browser check: the Workflow panel (workflow/wf-panel.js): notes, tasks, timer and
   calendar, kept with the project, and Home's workflow tools. V350b added the chip Issued, V350d Contacts.
     node tests/e2e/bim_phase350a_workflow_check.mjs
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
  await page.waitForFunction(() => window.__acad3dV350a && window.__a3dWorkflow && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
  await page.waitForSelector('#acad-qat [data-acad-ui="workflow"]', { timeout: 20000 });
};
const chips = () => page.evaluate(() => [...document.querySelectorAll('#a3d-wf .a3d-wf-chip')].map((c) => c.textContent));
const tab = async (t) => { await page.click('#a3d-wf [data-wftab="' + t + '"]'); };
const probe = process.argv.includes('--probe');
console.log('V350a check, Chromium ' + browser.version());
await boot();

// 1. the top bar's Workflow opens the panel: four chips, none yet
await page.click('#acad-qat [data-acad-ui="workflow"]');
await page.waitForSelector('#a3d-wf');
ck(JSON.stringify(await chips()) === JSON.stringify(['Tasks none yet', 'Time none yet', 'Events none yet', 'Notes none yet', 'Contacts none yet', 'Issued none yet']), 'Workflow opens with six chips, none yet (' + await chips() + ')');

// 2. a task added, then done
await tab('tasks');
await page.fill('#a3d-wf [data-wfform="tasks"] input[name="title"]', 'Send the survey');
await page.press('#a3d-wf [data-wfform="tasks"] input[name="title"]', 'Enter');
ck((await chips())[0] === 'Tasks 1 open of 1' && await page.evaluate(() => document.querySelectorAll('#a3d-wf .a3d-wf-list li').length) === 1, 'a task is added (' + (await chips())[0] + ')');
await page.click('#a3d-wf [data-wfdone]');
ck((await chips())[0] === 'Tasks 0 open of 1', 'and ticked done');

// 3. a note
await tab('notes');
await page.fill('#a3d-wf [data-wfform="notes"] input[name="title"]', 'Site visit');
await page.fill('#a3d-wf [data-wfform="notes"] textarea', 'The gate is on the east side');
await page.click('#a3d-wf [data-wfform="notes"] button');
ck((await chips())[3] === 'Notes 1' && /gate is on the east/.test(await page.textContent('#a3d-wf .a3d-wf-list')), 'a note is added');

// 4. the timer: start, run, stop into a time entry; time added by hand
await tab('timer');
await page.click('#a3d-wf [data-wft="start"]');
await page.waitForTimeout(2200);
const clock = await page.textContent('#a3d-wf [data-wfclock]');
ck(/^0:00:0[1-3]$/.test(clock) && /running/.test((await chips())[1]), 'the timer runs (' + clock + ', ' + (await chips())[1] + ')');
await page.click('#a3d-wf [data-wft="stop"]');
await page.fill('#a3d-wf [data-wfform="time"] input[name="min"]', '45');
await page.fill('#a3d-wf [data-wfform="time"] input[name="note"]', 'Call with the client');
await page.click('#a3d-wf [data-wfform="time"] button');
ck(await page.evaluate(() => document.querySelectorAll('#a3d-wf .a3d-wf-list li').length) === 2 && (await chips())[1] === 'Time 45 min', 'stopping keeps the time; 45 minutes added by hand (' + (await chips())[1] + ')');

// 5. an event, and the .ics for one's own calendar
await tab('events');
await page.fill('#a3d-wf [data-wfform="events"] input[name="title"]', 'Design review');
await page.fill('#a3d-wf [data-wfform="events"] input[name="day"]', '2099-01-15');
await page.fill('#a3d-wf [data-wfform="events"] input[name="time"]', '10:30');
await page.click('#a3d-wf [data-wfform="events"] button');
ck((await chips())[2] === 'Events 1 coming', 'an event is added (' + (await chips())[2] + ')');
const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }).catch(() => null), page.click('#a3d-wf [data-wfics]')]);
const ics = dl ? fs.readFileSync(await dl.path(), 'utf8') : '';
ck(/^BEGIN:VCALENDAR/.test(ics) && /SUMMARY:Design review/.test(ics) && /DTSTART:20990115T103000/.test(ics) && /\.ics$/.test(dl.suggestedFilename()), 'the events download as an .ics file (' + (dl && dl.suggestedFilename()) + ')');
if (probe) await page.screenshot({ path: process.env.SHOT || '/tmp/350a.png' });

// 6. kept with the project: after a reload it is all there
await page.keyboard.press('Escape');
ck(!(await page.$('#a3d-wf')), 'Escape closes the panel');
await page.waitForTimeout(2500);
await boot();
await page.evaluate(() => window.__a3dRunCmd('workflow'));
await page.waitForSelector('#a3d-wf');
const c6 = await chips();
ck(JSON.stringify(c6) === JSON.stringify(['Tasks 0 open of 1', 'Time 45 min', 'Events 1 coming', 'Notes 1', 'Contacts none yet', 'Issued none yet']), 'after a reload the project keeps it all; the WORKFLOW command opens it (' + c6 + ')');
await page.keyboard.press('Escape');

// 7. Home: the workflow tools, each opening its tab
await page.click('#acad-doctabs [data-dt="start"]'); await page.waitForSelector('#acad-start.show .hm');
const cards = await page.evaluate(() => [...document.querySelectorAll('#acad-start .hm-flowcard')].map((c) => c.getAttribute('data-k') + ':' + c.querySelector('.hm-wsd').textContent));
ck(cards.length === 6 && cards[0] === 'tasks:0 open of 1', 'Home has the six workflow tools with what the project holds (' + cards + ')');
await unfold(); await page.click('#acad-start .hm-flowcard[data-k="events"]');
await page.waitForSelector('#a3d-wf');
ck(await page.evaluate(() => document.querySelector('#a3d-wf [data-wftab="events"]').classList.contains('on') && !document.getElementById('acad-start').classList.contains('show')), 'a card leaves Home and opens its tab');

ck(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
