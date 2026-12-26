// V377: the browser checks from before the clean screen start on the full one (every tool in view), as they were written.
//   node --import ./tests/e2e/full_screen/full_screen.mjs tests/e2e/<an older check>.mjs
// A check that sets the screen itself keeps what it set.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const at = '/opt/node-tools/node_modules/playwright';
const { chromium } = createRequire(import.meta.url)(fs.existsSync(at) ? at : 'playwright');
// It answers the app's own question and never touches localStorage itself: sitecustomize.py says why.
const setFull = () => { const get = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { const v = get.apply(this, arguments); return v !== null ? v : k === 'a3dScreen' ? '{"mode":"full"}' : k === 'a3dUserInterface' ? '{"tabs":true}' : v; }; };
const launch = chromium.launch.bind(chromium);
chromium.launch = async (...a) => {
  const browser = await launch(...a), newContext = browser.newContext.bind(browser);
  browser.newContext = async (...b) => { const context = await newContext(...b); await context.addInitScript(setFull); return context; };
  return browser;
};
