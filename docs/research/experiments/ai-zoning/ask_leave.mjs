/* node ask_leave.mjs: V398. What Chrome does when a page from the internet asks a program on this computer: this computer's own page is marked as a public address (a Chrome switch made for such tests). */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import http from 'node:http'; import { claude, pair } from '../../../../tests/e2e/helpers/claude.mjs';
const { chromium } = createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright'), html = fs.readFileSync(new URL('../../../../canvas_v10.html', import.meta.url)), w = (n) => new Promise((r) => setTimeout(r, n));
const srv = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end(html); }); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ip-address-space-overrides=127.0.0.1:' + port + '=public', '--enable-features=LocalNetworkAccessChecks:LocalNetworkAccessChecksWarn/false'] }); console.log('Chromium', b.version());
for (const leave of ['', 'loopback-network', 'local-network-access']) {
  const c = await b.newContext(); if (leave) { try { await c.grantPermissions([leave], { origin: 'http://127.0.0.1:' + port }); } catch (e) { console.log(leave, 'cannot be given here:', String(e).split('\n')[0]); await c.close(); continue; } }
  const p = await c.newPage(), said = []; p.on('console', (m) => { if (/local network|loopback|address space|CORS/i.test(m.text())) said.push(m.text().slice(0, 220)); }); await p.goto('http://127.0.0.1:' + port + '/'); await p.waitForFunction(() => window.__a3dClaude); await w(1000);
  const st = () => p.evaluate(() => navigator.permissions.query({ name: 'loopback-network' }).then((x) => x.state, (e) => 'no such permission: ' + e.message)), L = await pair(p), C = claude(L), before = await st(); await p.evaluate(() => window.__a3dClaude.on()); await w(4500);
  console.log(leave || 'nothing given', '| permission before:', before, '| after:', await st(), '| app:', JSON.stringify(await p.evaluate(() => { const s = window.__a3dClaude.st(); return [s.st, s.say]; })), '|', said[0] || ''); await C.stop(); await c.close();
}
await b.close(); srv.close();
