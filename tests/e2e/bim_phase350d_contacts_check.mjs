/* bim_phase350d_contacts_check.mjs -- V350d's browser check: the Workflow panel's Contacts tab (workflow/wf-people.js): contacts added,
   Email and Call links for the person's own programs, a call logged, all kept with the project; Home's New contact card.
     node tests/e2e/bim_phase350d_contacts_check.mjs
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
  await page.waitForFunction(() => window.__acad3dV350d && window.__a3dWorkflow && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
  await page.waitForSelector('#acad-qat [data-acad-ui="workflow"]', { timeout: 20000 });
};
const chips = () => page.evaluate(() => [...document.querySelectorAll('#a3d-wf .a3d-wf-chip')].map((c) => c.textContent));
const probe = process.argv.includes('--probe');
console.log('V350d check, Chromium ' + browser.version());
await boot();

// 1. the CONTACTS command opens the tab: nothing yet, no call form
await page.evaluate(() => window.__a3dRunCmd('wfpeople'));
await page.waitForSelector('#a3d-wf [data-wfform="contact"]');
ck(/No contacts yet/.test(await page.textContent('#a3d-wf .a3d-wf-body')) && !(await page.$('#a3d-wf [data-wfform="call"]')), 'the Contacts tab opens empty, without the call form');

// 2. two contacts: one with an email, one with a phone; sorted by name
const add = async (o) => { for (const k of Object.keys(o)) await page.fill('#a3d-wf [data-wfform="contact"] input[name="' + k + '"]', o[k]); await page.click('#a3d-wf [data-wfform="contact"] button'); };
await add({ name: 'Zoe Tran', role: 'Structural engineer', org: 'Beam and Co', email: 'zoe@firm.example' });
await add({ name: 'Ann Diaz', phone: '+1 215 555 0100' });
const names = await page.evaluate(() => [...document.querySelectorAll('#a3d-wf .a3d-wf-list li b')].map((b) => b.textContent));
ck(names.join() === 'Ann Diaz,Zoe Tran', 'contacts are added, sorted by name (' + names + ')');
const links = await page.evaluate(() => [...document.querySelectorAll('#a3d-wf a.a3d-btn')].map((a) => a.textContent + ' ' + a.getAttribute('href')));
ck(links.length === 2 && links.includes('Call tel:+12155550100') && links.some((l) => /^Email mailto:zoe@firm\.example\?subject=/.test(l)), 'Email and Call are links for one\'s own programs (' + links + ')');
ck(/^Contacts 2$/.test((await chips())[4]), 'the chip counts them (' + (await chips())[4] + ')');

// 3. a call logged with Zoe
await page.selectOption('#a3d-wf [data-wfform="call"] select[name="contact"]', { label: 'Zoe Tran' });
await page.selectOption('#a3d-wf [data-wfform="call"] select[name="dir"]', 'in');
await page.fill('#a3d-wf [data-wfform="call"] input[name="min"]', '12');
await page.fill('#a3d-wf [data-wfform="call"] input[name="note"]', 'Beam sizes for level 2');
await page.click('#a3d-wf [data-wfform="call"] button');
const log = await page.evaluate(() => { const l = [...document.querySelectorAll('#a3d-wf .a3d-wf-list')]; return l.length > 1 ? l[1].textContent : ''; });
ck(/Zoe Tran/.test(log) && /called in, 12 min/.test(log) && /Beam sizes for level 2/.test(log) && /^Contacts 2, 1 call$/.test((await chips())[4]), 'a call is logged (' + log.slice(0, 80) + '; ' + (await chips())[4] + ')');
if (probe) await page.screenshot({ path: process.env.SHOT || '/tmp/350d.png' });

// 4. kept with the project; Home's New contact card opens the tab
await page.keyboard.press('Escape');
await page.waitForTimeout(2500);
await boot();
await page.evaluate(() => window.__a3dWorkflow('people'));
await page.waitForSelector('#a3d-wf [data-wfform="contact"]');
ck(/Zoe Tran/.test(await page.textContent('#a3d-wf .a3d-wf-body')) && /^Contacts 2, 1 call$/.test((await chips())[4]), 'after a reload the contacts and the call are kept');
await page.keyboard.press('Escape');
await page.click('#acad-doctabs [data-dt="start"]'); await page.waitForSelector('#acad-start.show .hm');
await unfold(); await page.click('#acad-start .hm-flowcard[data-k="people"]');
await page.waitForSelector('#a3d-wf');
ck(await page.evaluate(() => document.querySelector('#a3d-wf [data-wftab="people"]').classList.contains('on')), 'Home\'s New contact card opens the Contacts tab');

ck(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
