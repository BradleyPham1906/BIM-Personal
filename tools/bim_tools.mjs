#!/usr/bin/env node
/* bim_tools.mjs -- V374: BimCraft's ribbon, as data, for the one search (Ctrl+K). BimCraft draws its ribbon as it runs, so the page is run: the
   built app is opened, a tool is pressed in an empty project so that a building is open (its titles say "Open an IFC first" until then), and every
   tab is read. What BimCraft says is not built, not in this version, or cannot act with a building open, is left out. Writes src/js/engine/hub/bim-tools.js: HUB_BIM_TOOLS
   {from: the edition read, rows: [tab, tab's name, group, command, label, its own button, 1 when Draw is on first]}. tools/craft_tools.py --check fails when another edition is
   vendored and this was not run again. Needs Playwright and its Chromium.
     node tools/bim_tools.mjs */
import { pathToFileURL } from 'node:url';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(fs.existsSync('/opt/node-tools/node_modules/playwright') ? '/opt/node-tools/node_modules/playwright' : 'playwright');
const root = path.resolve(import.meta.dirname, '..'), out = path.join(root, 'src/js/engine/hub/bim-tools.js'), w = (n) => new Promise((r) => setTimeout(r, n));
const from = fs.readdirSync(path.join(root, 'runtime/bimcraft-app')).filter((x) => /^\d/.test(x)).sort().pop();
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); }).listen(0, '127.0.0.1');
const b = await chromium.launch({ channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await b.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto('http://127.0.0.1:' + srv.address().port + '/canvas_v10.html'); await w(2000);
await page.evaluate(() => window.__a3dCommandRun('cmd:WALL'));
const frame = () => page.frames().find((f) => f.url().includes('bimcraft-app'));
/* a building is open when it can be closed: 0.16 keeps Wall on with nothing open, and the view buttons off until there is a building */
const open = () => { const x = document.querySelector('[data-ws-block="ribbon"][data-ws-command="wall"]'), c = document.querySelector('[data-close-model]'); return !!x && x.getAttribute('aria-disabled') !== 'true' && !!c && !c.disabled; };
let ok = false; for (let i = 0; i < 120 && !ok; i++) { await w(250); ok = !!frame() && await frame().evaluate(open).catch(() => false); }
if (!ok) { console.error('bim_tools: no building came open, so nothing was written'); process.exit(1); }
await w(1000);
const f = frame(), rows = [], tabs = await f.evaluate(() => [...document.querySelectorAll('.ws-ribbon-tabs [role="tab"][data-ws-tab]')].map((t) => [t.dataset.wsTab, t.textContent.trim()]));
for (const [id, name] of tabs) {
  await f.evaluate((t) => document.querySelector('.ws-ribbon-tabs [data-ws-tab="' + t + '"]').click(), id); await w(200);
  rows.push(...await f.evaluate(([i, n]) => { const s = (x) => String(x || '').replace(/\s+/g, ' ').trim(); return [...document.querySelectorAll('.ws-ribbon[data-ws-tab-id="' + i + '"] .ws-group')].flatMap((g) => [...g.querySelectorAll('[data-ws-block="ribbon"][data-ws-command]')].map((x) => [i, n, s((g.querySelector('.ws-group-title') || {}).textContent), x.dataset.wsCommand, s(x.getAttribute('aria-label') || x.textContent), s(x.title)])); }, [id, name]));
}
/* each tool's own button, for a phone, where BimCraft builds no ribbon: from its workspace/engine.js (ENGINE) and its command list (input-bimcraft.js, C) */
const app = path.join(root, 'runtime/bimcraft-app', from, 'assets/apps/bimcraft', from.split('.').slice(0, 2).join('.')), { ENGINE } = await import(pathToFileURL(path.join(app, 'workspace/engine.js')).href);
const own = {}; for (const m of fs.readFileSync(path.join(app, 'input-bimcraft.js'), 'utf8').matchAll(/^\s*C\('([^']+)', '[^']*', '[^']*', '([^']+)'(.*)$/gm)) own[m[1]] = [m[2], /draw: true/.test(m[3]) ? 1 : 0];
for (const [k, s] of Object.entries(ENGINE)) if (s.tool || s.sel || s.rtab) own[k] = [s.tool ? '[data-mtool="' + s.tool + '"]' : s.sel || '[data-rtab="' + s.rtab + '"]', s.tool || s.draw ? 1 : 0];
await b.close(); srv.close();
/* one row per tool: the same command on a second tab, or a second button of the same name in the same group, is the first one's */
const seen = new Set(), keep = rows.filter((r) => { const k = [r[3], r[0] + '|' + r[2] + '|' + r[4]]; if (k.some((x) => seen.has(x)) || /Not built in|not in this version|cannot act right now/i.test(r[5])) return false; k.forEach((x) => seen.add(x)); return true; }).map((r) => [...r.slice(0, 5), ...(own[r[3]] || [])]);
if (!keep.length || !keep.some((r) => r[3] === 'wall')) throw new Error('BimCraft ribbon missing its Wall command');
fs.writeFileSync(out, '/* bim-tools.js -- V374, written by tools/bim_tools.mjs from BimCraft\'s running page (never edited by hand): every tool of its\n   ribbon that is built, [tab, the tab\'s name, group, command, label, its own button for a phone, 1 when Draw is on first], for the\n   one search (Ctrl+K). from: the edition read. */\n' +
  'var HUB_BIM_TOOLS={from:\'' + from + '\',rows:[\n' + keep.map((r) => '  ' + JSON.stringify(r)).join(',\n') + '\n]};\n');
console.log(rows.length + ' buttons on ' + tabs.length + ' tabs; ' + keep.length + ' tools kept, from BimCraft ' + from);
