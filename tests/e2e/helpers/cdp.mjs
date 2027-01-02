/* cdp.mjs -- what the two V174 checks start from: a fresh Chromium of their own with its DevTools port open, on the full screen and in metres, as they were written (V425: they asked for an Edge
   started by hand). */
import { createRequire } from 'node:module';
import fs from 'node:fs';
const at = '/opt/node-tools/node_modules/playwright', { chromium } = createRequire(import.meta.url)(fs.existsSync(at) ? at : 'playwright');
export const PORT = 9300 + process.pid % 600;
const browser = await chromium.launch({ args: ['--remote-debugging-port=' + PORT] });
const start = () => { const get = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { const v = get.apply(this, arguments); return v !== null ? v : k === 'a3dScreen' ? '{"mode":"full"}' : k === 'a3dUserInterface' ? '{"tabs":true}' : v; }; Object.defineProperty(Navigator.prototype, 'language', { get: () => 'en-GB' }); Object.defineProperty(Navigator.prototype, 'languages', { get: () => ['en-GB'] }); };
export const asWritten = async (send) => { await send('Page.enable'); await send('Page.addScriptToEvaluateOnNewDocument', { source: '(' + start + ')()' }); };
/* the check ends with process.exit: the browser goes with it */
process.on('exit', () => { browser.close().catch(() => {}); });
