/* e01: every main state of the interface pictured and measured: where controls stand, how many carry an icon, how many sizes, colours, corners and text
   sizes are in use. Reads only. SHOTS=<folder> keeps pictures. node e01-look.mjs [w] [h] [light] */
import { open, w } from '../giraffe-snaptrude/common.mjs';
import { town } from '../../../../tests/e2e/helpers/masses.mjs';
const [W, H] = [+process.argv[2] || 1440, +process.argv[3] || 900], light = process.argv[4] === 'light';
const { page: p, errs, shot, close } = await open({ viewport: { width: W, height: H } }); p.setDefaultTimeout(8000);
const tag = (light ? 'L-' : 'D-') + W + '-';
const measure = () => p.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || r.top >= innerHeight) return false; const t = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.x + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.y + r.height / 2))); return !!t && (t === e || e.contains(t)); };
  const C = [...document.querySelectorAll('button,a[href],input,select,textarea,[role=button],[role=tab],[role=menuitem]')].filter(vis), B = C.filter((e) => /BUTTON|A/.test(e.tagName) || e.getAttribute('role'));
  const count = (L, f) => { const m = {}; L.forEach((e) => { const k = f(e); if (k !== null) m[k] = (m[k] || 0) + 1; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const zone = (e) => { const z = e.closest('#a3d-cbar,#a3d-ctools,#a3d-rail,#a3d-leftpanel,#a3d-statusbar,#a3d-ribbon,#a3d-path,#a3d-pacard,#a3d-cnums,#a3d-right,.a3d-right,#a3d-assist,#acad-doctabs,#a3d-cmenu'); return z ? z.id || z.className.split(' ')[0] : 'other:' + (e.parentElement.id || String(e.parentElement.className).split(' ')[0]); };
  const T = [...document.querySelectorAll('body *')].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && vis(e));
  let free = 0, all = 0; for (let x = 5; x < innerWidth; x += 10) for (let y = 5; y < innerHeight; y += 10) { all++; const e = document.elementFromPoint(x, y); if (e && e.id === 'a3d-canvas') free++; }
  const cs = (k) => (e) => getComputedStyle(e)[k];
  return { controls: C.length, zones: count(C, zone), icon: B.filter((e) => e.querySelector('svg,img')).length, iconAndWord: B.filter((e) => e.querySelector('svg,img') && e.textContent.trim()).length, wordOnly: B.filter((e) => !e.querySelector('svg,img') && e.textContent.trim().length > 1).length, noName: B.filter((e) => !e.textContent.trim() && !e.title && !e.getAttribute('aria-label')).length,
    under24: C.filter((e) => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height) < 24; }).length, drawing: Math.round(100 * free / all), heights: count(B, (e) => Math.round(e.getBoundingClientRect().height)), radii: count(B, cs('borderRadius')), fonts: count(T, cs('fontSize')), weights: count(T, cs('fontWeight')), families: count(T, (e) => cs('fontFamily')(e).split(',')[0]), textColours: count(T, cs('color')).length, backs: count(B, cs('backgroundColor')).length };
});
const out = {}; const snap = async (n) => { await w(700); await shot(tag + n); const m = await measure(); out[n] = m; console.log('\n## ' + n + '\n' + Object.entries(m).map(([k, v]) => k + ': ' + JSON.stringify(v)).join('\n')); };
const tryit = async (n, f) => { try { await f(); await snap(n); } catch (e) { console.log('\n## ' + n + ' NOT REACHED ' + String(e).slice(0, 160)); } };
const esc = async () => { await p.keyboard.press('Escape'); await w(250); };
if (light) { await p.evaluate(() => { const b = document.querySelector('#a3d-cbar [data-cs="light"], #a3d-cbar .a3d-clight, #a3d-cbar [data-cs="cs:light"]'); if (b) b.click(); else document.body.classList.add('light-theme'); });   /* since V404 the look is in Settings */ await w(500); }
await snap('01-empty');
await town(p, [[0, 0, 30, 16, 12.4], [40, 0, 24, 20, 18.6]]); await w(500);
for (const s of ['site', 'mass', 'building', 'analyze', 'present']) { await tryit('02-' + s, async () => { await p.locator('#a3d-path [data-pa="' + s + '"]').click(); await w(900); }); await esc(); }
await tryit('03-mass-nocard', async () => { await p.locator('#a3d-path [data-pa="mass"]').click(); await w(500); await esc(); });
await tryit('04-selected', async () => { await p.keyboard.press('Control+a'); });
await tryit('05-rightclick', async () => { const b = await p.locator('#a3d-canvas').boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2, { button: 'right' }); }); await esc(); await esc();
await tryit('06-menu', async () => { await p.locator('#a3d-cbar [data-cs="menu"]').click(); }); await esc();
await tryit('07-find', async () => { await p.locator('#a3d-cbar [data-cs="find"]').click(); await w(300); await p.keyboard.type('wall'); }); await esc(); await esc();
await tryit('08-alltools', async () => { await p.locator('#a3d-ctools [data-cs="all"]').click(); }); await esc();
await tryit('09-assistant', async () => { await p.locator('#a3d-cbar [data-cs="assist"]').click(); }); await p.locator('#a3d-cbar [data-cs="assist"]').click().catch(() => 0);
for (const t of ['browser', 'layers', 'assets', 'analyze', 'presentation']) await tryit('10-panel-' + t, async () => { await p.locator('#a3d-rail .a3d-railbtn[data-tab="' + t + '"]').click(); });
await tryit('11-full', async () => { const set = p.locator('#a3d-rail [data-cs="settings"]'); await ((await set.count()) ? set : p.locator('#a3d-cbar [data-cs="menu"]')).click(); await w(300); await p.locator('[data-csm="cs:full"]').click(); });
console.log('\nerrors ' + JSON.stringify(errs)); await close();
