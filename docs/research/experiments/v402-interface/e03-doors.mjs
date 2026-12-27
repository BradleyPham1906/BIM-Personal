/* e03: on the clean screen, in how many places one thing can be done or opened, by the words on the buttons and by known ids; what covers what when Properties is open; what Ctrl+A does. node e03-doors.mjs */
import { open, w } from '../giraffe-snaptrude/common.mjs';
import { town } from '../../../../tests/e2e/helpers/masses.mjs';
const { page: p, errs, shot, close } = await open(); p.setDefaultTimeout(6000);
await town(p, [[0, 0, 30, 16, 12.4], [40, 0, 24, 20, 18.6]]); await w(500);
const names = {};
const read = async (where, sel) => { const L = await p.evaluate((s) => [...new Set([...document.querySelectorAll(s)].filter((e) => e.getClientRects().length).map((e) => (e.getAttribute('aria-label') || e.title || e.textContent).trim().replace(/\s+/g, ' ').slice(0, 60)))], sel); L.forEach((n) => { (names[n] = names[n] || []).push(where); }); return L; };
const out = {};
out.bar = await read('bar', '#a3d-cbar button'); out.rail = await read('rail', '#a3d-rail button'); out.nav = await read('zoom', '#a3d-navbar button'); out.line = await read('line', '#a3d-statusbar button');
for (const s of ['site', 'mass', 'building', 'analyze', 'present']) { await p.locator('#a3d-path [data-pa="' + s + '"]').click(); await w(500); out['card ' + s] = await read('card ' + s, '#a3d-pacard button,#a3d-pacard select'); await p.keyboard.press('Escape'); await w(200); out['tools ' + s] = await read('tools ' + s, '#a3d-ctools button'); }
await p.locator('#a3d-path [data-pa="mass"]').click(); await p.keyboard.press('Escape');
await p.locator('#a3d-cbar [data-cs="menu"]').click(); await w(300); out.menu = await read('menu', '#a3d-cmenu button'); await p.keyboard.press('Escape');
await p.locator('#a3d-rail .a3d-railbtn[data-tab="browser"]').click(); await w(300); out.browser = await read('browser', '#a3d-leftpanel button,#a3d-leftpanel [role=treeitem],#a3d-leftpanel .a3d-pbrow');
await p.locator('#a3d-ctools [data-cs="all"]').click(); await w(400); out.ribbon = await read('ribbon', '#a3d-ribbon button'); await p.keyboard.press('Escape'); await w(200);
for (const [k, v] of Object.entries(out)) console.log(k + ' (' + v.length + '): ' + v.join(' | '));
console.log('\nin two places or more:'); Object.entries(names).filter((x) => x[1].length > 1 && x[0]).sort((a, b) => b[1].length - a[1].length).forEach((x) => console.log('  ' + x[1].length + '  ' + x[0] + ': ' + x[1].join(', ')));
/* a side panel open, at three widths: what covers what. The boxes are measured, then the point in the middle of each toolbar button is asked what is on top */
await p.locator('#a3d-rail .a3d-railbtn[data-tab="analyze"]').click(); await w(500);
for (const W of [1280, 1440, 1920]) { await p.setViewportSize({ width: W, height: 900 }); await w(900);
  const r = await p.evaluate(() => { const box = (s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); if (!e) return null; const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map(Math.round); }; const L = { tools: box('#a3d-ctools'), zoom: box('#a3d-navbar'), side: box('#a3d-right') }, z = L.zoom, t = L.tools; return { ...L, overlap: z && t ? Math.max(0, Math.min(z[2], t[2]) - Math.max(z[0], t[0])) + ' px wide' : '', shown: [...document.querySelectorAll('#a3d-ctools button')].filter((e) => e.getClientRects().length).length, covered: [...document.querySelectorAll('#a3d-ctools button')].filter((e) => { const q = e.getBoundingClientRect(); const x = document.elementFromPoint(q.right - 4, q.top + q.height / 2); return e.getClientRects().length && !(x && (x === e || e.contains(x))); }).map((e) => e.textContent.trim()) }; });
  console.log('\nside panel open at ' + W + ' ' + JSON.stringify(r)); await shot('E3-side-' + W); }
await p.setViewportSize({ width: 1440, height: 900 }); await p.keyboard.press('Escape'); await w(300);
await p.locator('#a3d-canvas').focus().catch(() => 0); await p.keyboard.press('Control+a'); await w(400);
console.log('Ctrl+A with the drawing in focus: letters of the page selected ' + (await p.evaluate(() => String(getSelection()).length)) + '; Properties shows ' + JSON.stringify(await p.evaluate(() => { const e = document.querySelector('#a3d-propsbody'); return e ? e.textContent.trim().slice(0, 40) : null; })));
console.log('errors ' + JSON.stringify(errs)); await close();
