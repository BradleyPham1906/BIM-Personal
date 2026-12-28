/* bim_phase350c_apps_check.mjs -- V350c's browser check: the Workflow panel's Apps tab (workflow/wf-apps.js): each item the sister apps keep
   opens its app and arrives at its place: a clash check, the office standard, Quick Kits, site instructions, BCF topics, the review link.
     node tests/e2e/bim_phase350c_apps_check.mjs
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
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 300)); });
const probe = process.argv.includes('--probe');
console.log('V350c check, Chromium ' + browser.version());
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__acad3dV350c && window.__a3dWorkflow && window.__a3dRunCmd, null, { timeout: 60000 });
await page.evaluate(() => window.__a3dEnter());
await page.waitForSelector('#acad-qat [data-acad-ui="workflow"]', { timeout: 20000 });

// 1. the WFAPPS command opens the Apps tab: eight items, each with Open
await page.evaluate(() => window.__a3dRunCmd('wfapps'));
await page.waitForSelector('#a3d-wf [data-wfapp]');
const items = await page.evaluate(() => [...document.querySelectorAll('#a3d-wf [data-wfapp]')].map((b) => b.getAttribute('data-wfapp') + (b.disabled ? '-off' : '')));
ck(items.join() === 'clash,steelclash,interference,office,kits,instructions,bcf,review', 'the Apps tab lists the eight items, each can open (' + items + ')');
if (probe) await page.screenshot({ path: process.env.SHOT || '/tmp/350c.png' });

// each item: Open, then wait until its app shows it (its frame's document answers the test)
const frameOf = { bimcraft: '__a3dBimCraft', detailcraft: '__a3dDetailCraft', partcraft: '__a3dPartCraft', cadcraft: '__a3dCadCraft', takeoffcraft: '__a3dTakeoffCraft', markupcraft: '__a3dMarkupCraft' };
const open = async (k, hook, test, label) => {
  await page.evaluate(() => { if (!document.getElementById('a3d-wf')) window.__a3dWorkflow('apps'); });
  await page.click('#a3d-wf [data-wfapp="' + k + '"]');
  const ok = await page.waitForFunction(([h, t]) => { const st = window[h].state(); let d = null; try { d = st.frame && st.frame.contentDocument; } catch (e) { d = null; }
    return !!(st.open && st.ready && d && new Function('d', 'w', 'return (' + t + ')')(d, st.frame.contentWindow)); }, [hook, test], { timeout: 90000, polling: 300 }).then(() => true, () => false);
  ck(ok, label);
};
await open('steelclash', frameOf.detailcraft, "d.querySelector('[data-tab=\"clashes\"]').getAttribute('aria-selected')==='true'", 'Steel clashes opens Detail on its Clashes report');
await open('instructions', frameOf.takeoffcraft, "d.querySelector('details[data-issues-details]').open", 'Site instructions opens Takeoff with its issue history unfolded');
await open('bcf', frameOf.markupcraft, "!d.getElementById('mc-pane-list').hidden", 'BCF topics opens Markup on its markups list, where BCF goes in and out');
const toast = () => page.evaluate(() => [...document.querySelectorAll('#a3d-toast')].map((t) => t.textContent).join(' | '));
await page.evaluate(() => { if (!document.getElementById('a3d-wf')) window.__a3dWorkflow('apps'); });
await page.click('#a3d-wf [data-wfapp="review"]');
const saidSheet = await page.waitForFunction(() => /Client review link: Markup offers it once a sheet is open/.test([...document.querySelectorAll('#a3d-toast')].map((t) => t.textContent).join(' | ')), null, { timeout: 30000 }).then(() => true, () => false);
ck(saidSheet, 'Client review link with no sheet in Markup says it needs one (' + (await toast()).slice(0, 120) + ')');
/* V373: a project with nothing drawn has no plan to send, so something is drawn first */
await page.evaluate(() => window.__a3dColumnAt([0, 0]));
await page.evaluate(() => window.__a3dMarkupCraft.send());
await page.waitForFunction(() => { const f = window.__a3dMarkupCraft.state().frame; return f && f.contentWindow.markupcraft && f.contentWindow.markupcraft.files.length; }, null, { timeout: 60000 }).catch(() => {});
await open('review', frameOf.markupcraft, "[...d.querySelectorAll('dialog[open]')].some((x)=>/client review link/i.test(x.textContent))", 'Client review link opens Markup\'s review link dialog');
await page.keyboard.press('Escape');
await open('office', frameOf.cadcraft, "/office standard/i.test(d.body.innerText)", 'Office standard runs CAD\'s OFFICESTANDARD');
await page.keyboard.press('Escape');
await page.evaluate(() => { if (!document.getElementById('a3d-wf')) window.__a3dWorkflow('apps'); });
await page.click('#a3d-wf [data-wfapp="clash"]');
const saidModel = await page.waitForFunction(() => { const st = window.__a3dBimCraft.state(), d = st.frame && st.frame.contentDocument, x = d && d.querySelector('details[data-clash-details]');
  return (x && x.open && !x.closest('[hidden]')) || /Clash check: BIM shows it once a building model is open/.test([...document.querySelectorAll('#a3d-toast')].map((t) => t.textContent).join(' | ')); }, null, { timeout: 90000 }).then(() => true, () => false);
ck(saidModel, 'Clash check opens BIM\'s clash check, or says it needs a building model (' + (await toast()).slice(0, 120) + ')');
await page.keyboard.press('Escape');

ck(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
