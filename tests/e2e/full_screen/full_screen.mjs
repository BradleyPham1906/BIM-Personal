// V377: the browser checks from before the clean screen start on the full one (every tool in view), as they were written.
//   node --import ./tests/e2e/full_screen/full_screen.mjs tests/e2e/<an older check>.mjs
// A check that sets the screen itself keeps what it set.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const at = '/opt/node-tools/node_modules/playwright';
const { chromium } = createRequire(import.meta.url)(fs.existsSync(at) ? at : 'playwright');
const setFull = () => { try { if (!localStorage.getItem('a3dScreen')) localStorage.setItem('a3dScreen', '{"mode":"full"}'); } catch { /* a page without storage */ } };
const launch = chromium.launch.bind(chromium);
chromium.launch = async (...a) => {
  const browser = await launch(...a), newContext = browser.newContext.bind(browser);
  browser.newContext = async (...b) => { const context = await newContext(...b); await context.addInitScript(setFull); return context; };
  return browser;
};
