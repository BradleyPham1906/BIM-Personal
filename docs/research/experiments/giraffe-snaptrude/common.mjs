/* Shared by the comparison's experiments: the shipped build served from here, Chromium without a graphics card, the network through the environment's proxy. Reads and measures; changes nothing. */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const { chromium, devices } = createRequire(import.meta.url)(fs.existsSync('/opt/node-tools/node_modules/playwright') ? '/opt/node-tools/node_modules/playwright' : 'playwright');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
export const w = (n) => new Promise((r) => setTimeout(r, n));
export const SHOTS = process.env.SHOTS || '';
export { devices };
/* ctx.start: stay on the window a first visit opens with (V387); otherwise it is skipped, as a person can */
export const noSpeech = (c) => c.addInitScript(() => { for (const R of [self.SpeechRecognition, self.webkitSpeechRecognition]) if (R && R.available) R.available = async () => 'unavailable'; });
export async function open({ start = false, ...ctx } = {}, net = false) {
  const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(root)) { r.writeHead(404); return r.end(); } fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'], ...(net && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1' } } : {}) });
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', ignoreHTTPSErrors: false, ...ctx }), page = await c.newPage(), errs = [];
  /* the sister apps 0.16 ask whether speech can be recognised on the device: Playwright's headless shell crashes on that question, a full Chromium answers it (measured 2026-12-27) */
  await noSpeech(c);
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await page.goto('http://127.0.0.1:' + srv.address().port + '/canvas_v10.html');
  await page.waitForFunction(() => window.__a3dMass && window.__a3dPresent && window.__a3dPath, null, { timeout: 60000 });
  await page.evaluate(() => window.__a3dEnter && window.__a3dEnter()); await w(1200);
  if (!start) { const skip = page.locator('#a3d-startw [data-sw="skip"]'); if (await skip.count()) await skip.click(); }
  return { page, errs, shot: (n) => (SHOTS ? page.screenshot({ path: path.join(SHOTS, n + '.png') }) : null), close: async () => { await b.close(); srv.close(); } };
}
export const facts = (page) => page.evaluate(() => window.__a3dPath.facts());
export const toasts = (page) => page.evaluate(() => { const L = window.__tl = window.__tl || []; if (!window.__to) { window.__to = new MutationObserver(() => document.querySelectorAll('[class*="toast"],[id*="toast"]').forEach((e) => { const s = e.innerText.trim(); if (s && !L.includes(s)) L.push(s); })); window.__to.observe(document.body, { childList: true, subtree: true, characterData: true }); } return L.slice(); });
