/* bim_phase215_flows_check.mjs -- V215 browser check: Manage, Automate (commands/flows-panel.js): a flow on an object
   drives its parameter, unknown inputs and cycles are refused, an app on another origin talks only through checked messages.
     node tests/e2e/bim_phase215_flows_check.mjs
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
/* the app: a page on a second origin (another port) that asks for a snapshot, selects the first object, then tries a command not on the list */
const appHtml = `<!doctype html><title>Test app</title><script>
var step=0;window.addEventListener('message',function(ev){var d=ev.data;
 if(d.id===1){parent.postMessage({id:2,cmd:'select',args:{ids:[d.result.objects[0].id]}},'*');}
 else if(d.id===2){parent.postMessage({id:3,cmd:'delete',args:{}},'*');}
 else if(d.id===3){parent.postMessage({id:4,cmd:'toast',args:{text:'Hello from the app'}},'*');}
});
parent.postMessage({id:1,cmd:'snapshot',args:{fields:['objects']}},'*');
</script>`;
const app = http.createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(appHtml); });
await new Promise((r) => app.listen(0, '127.0.0.1', r));
const appUrl = 'http://127.0.0.1:' + app.address().port + '/app.html';
const boot = async () => {
  await page.goto(base + '/canvas_v10.html');
  await page.waitForFunction(() => window.__a3dFlw && window.__a3dAdd && window.__a3dSelectFor && window.__a3dRunAct && window.__a3dRunCmd, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter());
};
console.log('V215 check, Chromium ' + browser.version());
await boot();
const F = (f, ...a) => page.evaluate(([f, a]) => window.__a3dFlw[f](...a), [f, a]);

// 1. the ribbon opens the panel on the Flow tab
await page.evaluate(() => window.__a3dRunAct('bim:flows'));
ck(await page.locator('#a3d-flw').isVisible(), 'Manage, Flows opens the panel');
ck(/Select one object/.test(await page.locator('#a3d-flw').innerText()), 'with nothing selected it asks for an object');

// 2. a flow on a box drives its Height: a = 1.5, b = 2, h = a * b = 3 m
const id = await page.evaluate(() => { var o = window.__a3dAdd('box', { Length: 4, Width: 4, Height: 2 }); return o && o.id ? o.id : window.__a3dState().objs.slice(-1)[0].id; });
await page.evaluate((id) => { window.__a3dSelectFor([id]); }, id);
await F('open', 'flow');
await F('addNode', 'a', 'value'); await F('set', 'value:a', '1.5');
await F('addNode', 'b', 'value'); await F('set', 'value:b', '2');
await F('addNode', 'h', 'mul'); await F('set', 'in:h', 'a, b');
await F('set', 'out', 'h'); await F('set', 'prop', 'Height');
ck((await page.locator('#a3d-flw [data-flwres="h"]').innerText()).trim() === '3', 'the panel shows h = 3');
const h0 = await page.evaluate((id) => window.__a3dState().objs.find((o) => o.id === id).prm.Height, id);
ck(await F('apply') === true, 'Apply runs');
const h1 = await page.evaluate((id) => window.__a3dState().objs.find((o) => o.id === id).prm.Height, id);
ck(Math.abs(h1 * 0.35 - 3) < 1e-9 && h1 !== h0, 'the box is 3 m tall (' + h0 + ' to ' + h1 + ' in parameter units)');
await page.evaluate(() => window.__a3dRunCmd('undo'));
const h2 = await page.evaluate((id) => window.__a3dState().objs.find((o) => o.id === id).prm.Height, id);
ck(h2 === h0, 'one undo puts the height back');

// 3. unknown and cyclic flows are refused, never applied
await page.evaluate((id) => { window.__a3dSelectFor([id]); }, id);
ck(/"out":"h"/.test(await F('saved')), 'the flow came back with the object after undo');
await F('set', 'value:a', '');
ck((await page.locator('#a3d-flw [data-flwres="h"]').innerText()).trim() === 'Unknown', 'an empty input makes h unknown, not 0');
ck(await F('apply') === false && await page.evaluate((id) => window.__a3dState().objs.find((o) => o.id === id).prm.Height, id) === h0, 'an unknown output is not applied');
await F('set', 'value:a', '1.5');
await F('set', 'op:a', 'sum'); await F('set', 'in:a', 'h');
ck(/cycle/.test(await page.locator('#a3d-flw .a3d-flw-err').innerText()), 'a cycle is shown and refused');

// 4. an app on another origin: snapshot, select, a refused command, a toast
await page.evaluate(() => window.__a3dSelectFor([]));
ck(await F('addApp', 'Bad', 'javascript:alert(1)') === false, 'a script address is refused as an app');
ck(await F('addApp', 'Own', base + '/x.html') === false, "this app's own origin is refused (the sandbox could be escaped)");
ck(await F('addApp', 'Test app', appUrl) === true, 'an app on another origin is added');
await F('run', 0);
await page.waitForFunction(() => { var r = window.__a3dFlw.last(); return r && r.id === 4; }, null, { timeout: 15000 });
ck(await page.evaluate(() => window.__a3dState().sel) === id, 'the app read the snapshot and selected the box');
const forged = await F('handle', { cmd: 'snapshot' }, 'http://127.0.0.1:1');
ck(forged.ok === false && forged.why === 'origin not allowed', 'a message from an origin not on the list is refused');
const del = await F('handle', { cmd: 'delete', args: {} }, new URL(appUrl).origin);
ck(del.ok === false && /unknown command delete/.test(del.why), 'a command not on the list is refused');
ck(await page.locator('#a3d-flw iframe[sandbox="allow-scripts allow-same-origin"]').count() === 1, 'the app runs in a sandboxed frame');

// 5. kept with the project
const saved = await F('saved');
ck(saved.includes(appUrl) && /"out":"h"/.test(saved), 'the apps and the flow are in the saved project');

// 6. phone, tablet, desktop: it fits
for (const [w, h, nm] of [[390, 844, 'phone'], [820, 1180, 'tablet'], [1600, 900, 'desktop']]) {
  await page.setViewportSize({ width: w, height: h });
  const b = await page.locator('#a3d-flw').boundingBox();
  ck(b && b.x >= 0 && b.x + b.width <= w + 1, 'the panel fits on ' + nm + ' (' + Math.round(b.x) + ',' + Math.round(b.width) + ',' + w + ')');
}
await F('close');
ck(await page.locator('#a3d-flw').count() === 0, 'Close removes the panel and stops the app');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
await browser.close(); srv.close(); app.close();
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
