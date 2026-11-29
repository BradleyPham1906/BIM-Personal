/* bim_phase325_selection_check.mjs -- V325's browser check: Revit's selection toggles at the status bar's end
   (ui/revit-dock.js, layers/layer-rules.js): links, underlay and pinned, each refusing only its own, kept per browser.
     node tests/e2e/bim_phase325_selection_check.mjs
   Uses the Playwright and Chromium preinstalled in the container (/opt/node-tools, /opt/pw-browsers). */
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let pass = 0, fail = 0;
const ck = (ok, msg) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const errs = [];
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
await page.goto('file://' + path.join(root, 'canvas_v10.html'));
await page.waitForFunction(() => window.__a3dRunCmd && window.__a3dColumnAt, null, { timeout: 60000 });
await page.evaluate(() => { try { localStorage.removeItem('a3dSelToggles'); } catch (e) {} window.__a3dEnter(); window.__a3dTestSetObjs([]); });
await page.waitForTimeout(800);
// three objects: a plain column, a pinned one, a link (an xref)
await page.evaluate(() => { for (let i = 0; i < 3; i++) window.__a3dColumnAt([i * 3, 0], 0, 0.4, 0.4, 3);
  const o = window.__a3dState().objs; o[1].locked = true; o[2].xref = { id: 'x1', name: 'Linked' }; o[2].locked = true; window.__a3dTestSetObjs(o); });
const bar = await page.evaluate(() => [...document.querySelectorAll('#a3d-statusbar #a3d-selt [data-selt]')].map((b) => [b.getAttribute('data-selt'), b.getAttribute('aria-pressed'), b.getBoundingClientRect().width > 0]));
ck(bar.length === 3 && bar.every((b) => b[1] === 'true' && b[2]), 'three toggles at the status bar\'s end, all on (' + JSON.stringify(bar) + ')');
const selAll = () => page.evaluate(() => { window.__a3dRunCmd('selAll'); return window.__a3dSelSet().length; });
const n0 = await selAll();
await page.click('#a3d-selt [data-selt="pinned"]');
const n1 = await selAll();
await page.click('#a3d-selt [data-selt="pinned"]'); await page.click('#a3d-selt [data-selt="links"]');
const n2 = await selAll();
ck(n0 === 3 && n1 === 2 && n2 === 2, 'Select All takes all three; pinned off leaves the pinned one out; links off leaves the link out (' + [n0, n1, n2] + ')');
await page.reload(); await page.waitForTimeout(2300);
const kept = await page.evaluate(() => [...document.querySelectorAll('#a3d-selt [data-selt]')].map((b) => b.getAttribute('aria-pressed')).join(','));
ck(kept === 'false,true,true', 'kept across a reload: links off, underlay and pinned on (' + kept + ')');
await page.click('#a3d-selt [data-selt="links"]');
await page.click('#a3d-rail .a3d-railbtn[data-tab="bimcraft"]'); await page.waitForTimeout(800);
const bim = await page.evaluate(() => getComputedStyle(document.getElementById('a3d-selt')).display);
ck(bim === 'none', 'in the BIM mode they give way (BimCraft has no such filter)');
ck(errs.length === 0, 'no page errors (' + errs.slice(0, 3).join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close();
process.exit(fail ? 1 : 0);
