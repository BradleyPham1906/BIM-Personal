/* e03-phone.mjs -- V374: what a person on site meets at 390 px, and BimCraft's own ribbon, which Find a tool does not list.
     SHOTS=<folder> node docs/research/experiments/v374-work-by-role/e03-phone.mjs > e03-result.txt */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium, devices } = createRequire('/opt/node-tools/node_modules/')('playwright'), root = path.resolve(import.meta.dirname, '../../../..'), S = process.env.SHOTS;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' }, w = (n) => new Promise((r) => setTimeout(r, n));
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0);
const b = await chromium.launch(), url = 'http://127.0.0.1:' + srv.address().port + '/canvas_v10.html';
const small = () => { const L = [...document.querySelectorAll('button,a[href],input,select')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.height && r.top < innerHeight && r.bottom > 0 && getComputedStyle(e).visibility !== 'hidden'; }); return { shown: L.length, under44: L.filter((e) => { const r = e.getBoundingClientRect(); return r.height < 44; }).length, pageHeight: document.querySelector('.hm')?.scrollHeight || 0, screen: innerHeight }; };
async function phone() {
  const c = await b.newContext({ ...devices['iPhone 13'] }), p = await c.newPage(), out = []; await p.goto(url); await w(2500); if (S) await p.screenshot({ path: S + '/v374-first.png' }); out.push('phone, the first visit (Home is ' + (await p.locator('.hm:visible').count() ? '' : 'not ') + 'shown): ' + JSON.stringify(await p.evaluate(small)));
  await p.getByText('Workflow', { exact: true }).first().click(); await w(900); if (S) await p.screenshot({ path: S + '/v374-workflow.png' }); out.push('phone, Workflow: ' + JSON.stringify(await p.evaluate(() => (document.querySelector('.a3d-wf,[class*="wf"]')?.innerText || '').replace(/\s+/g, ' ').slice(0, 260))));
  await p.reload(); await w(2000); await p.getByText('Home', { exact: true }).first().click(); await w(900); if (S) await p.screenshot({ path: S + '/v374-home.png' }); out.push('phone, Home: ' + JSON.stringify(await p.evaluate(small)));
  await p.reload(); await w(2000);
  await p.evaluate(() => document.querySelector('#a3d-rail .a3d-railbtn[data-tab="markupcraft"]')?.click()); await w(6000); if (S) await p.screenshot({ path: S + '/v374-markup.png' });
  const f = p.frames().find((x) => /markupcraft-app/.test(x.url())); out.push('phone, Markup: ' + JSON.stringify(f ? await f.evaluate(() => ({ records: [...document.querySelectorAll('button,[role=menuitem],[role=tab]')].filter((e) => /record|punch|rfi|log/i.test((e.textContent || '') + (e.title || '') + (e.getAttribute('aria-label') || ''))).map((e) => (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 40) + (e.getClientRects().length ? '' : ' (hidden)')).slice(0, 14) })) : 'no page')); await c.close(); return out.join('\n');
}
async function ribbon() {
  const c = await b.newContext({ viewport: { width: 1600, height: 950 } }), p = await c.newPage(); await p.goto(url); await w(2000);
  await p.evaluate(() => document.querySelector('#a3d-rail .a3d-railbtn[data-tab="bimcraft"]').click()); await w(6000);
  const f = p.frames().find((x) => /bimcraft-app/.test(x.url())), out = [], n = await f.evaluate(() => document.querySelectorAll('[data-ws-tab]').length), all = new Set();
  for (let i = 0; i < n; i++) { const r = await f.evaluate((k) => { const t = document.querySelectorAll('[data-ws-tab]')[k]; t.click(); return new Promise((ok) => setTimeout(() => ok({ tab: t.textContent.trim(), tools: [...document.querySelectorAll('section.ws-group [data-ws-command]')].map((x) => [x.getAttribute('data-ws-command'), (x.getAttribute('aria-label') || x.textContent).trim()]) }), 250)); }, i); r.tools.forEach((t) => all.add(t[0])); out.push('  ' + r.tab + ' (' + r.tools.length + '): ' + r.tools.map((t) => t[1]).join(', ')); }
  await c.close(); return 'BimCraft\'s ribbon, ' + all.size + ' tools\n' + out.join('\n');
}
(await Promise.all([phone(), ribbon()])).forEach((t) => console.log(t)); await b.close(); srv.close();
