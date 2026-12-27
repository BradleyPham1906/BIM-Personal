/* bim_phase403_one_look_check.mjs -- V403 (docs/work-orders/v403/SPEC.md): the same few sizes, corners and greys in every main state, dark and light, and words
   that can be read: each word on the screen against the ground under it. SHOTS=dir keeps the pictures; BASE=file writes the counts, and AGAINST=file compares with them.
     node tests/e2e/bim_phase403_one_look_check.mjs [dark light phone tablet ...] */
import { open, w, devices } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { town } from './helpers/masses.mjs';
import fs from 'node:fs';
const measure = (p) => p.evaluate(() => {
  const C = (s) => { const m = s.match(/[\d.]+/g); return m ? [+m[0], +m[1], +m[2], m.length > 3 ? +m[3] : 1] : [0, 0, 0, 0]; }, L = (c) => { const f = (v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3])).concat(1), low = {}, size = {}, corner = {}, cut = {}; let words = 0;
  for (const e of document.querySelectorAll('body *')) {
    const t = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent.trim()).join(' '), r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.right <= 0 || r.top >= innerHeight || r.left >= innerWidth) continue;
    const s = getComputedStyle(e); if (s.visibility === 'hidden') continue; if (e.closest('.a3d-clb,.a3d-sheetview,.a3d-slideshow,svg')) continue;
    if (s.borderTopLeftRadius !== '0px' && (s.borderTopWidth !== '0px' || C(s.backgroundColor)[3])) corner[s.borderTopLeftRadius] = (corner[s.borderTopLeftRadius] || 0) + 1;
    if (!t || e.tagName === 'OPTION') continue; const at = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2))); if (!at || !(e.contains(at) || at.contains(e))) continue;
    words++; size[s.fontSize] = (size[s.fontSize] || 0) + 1; const S = [], who = (e.closest('[id]') || {}).id + ' ' + (e.className && e.className.baseVal === undefined ? '.' + String(e.className).trim().replace(/\s+/g, '.') : e.tagName) + ' "' + t.slice(0, 22) + '"';
    let q = e, seen = false, op = 1; while (q) { const z = getComputedStyle(q), c = C(z.backgroundColor); op *= +z.opacity; if (z.backgroundImage !== 'none') { seen = false; break; } if (c[3]) S.push(c); if (c[3] === 1) { seen = true; break; } q = q.parentElement; }
    if (e.scrollWidth > e.clientWidth + 1 && s.overflow !== 'visible' && s.textOverflow !== 'ellipsis' && /^(BUTTON|TH|LABEL)$/.test(e.tagName)) cut[who] = 1;
    if (!seen || op < .75 || e.closest(':disabled,[aria-disabled="true"]')) continue; let g = S.pop(); while (S.length) g = over(S.pop(), g); const k = over(C(s.color), g), a = L(k), b = L(g), R = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
    const big = parseFloat(s.fontSize) >= 24 || parseFloat(s.fontSize) >= 18.6 && +s.fontWeight >= 700; if (R < (big ? 3 : 4.5)) low[who] = Math.round(R * 100) / 100;
  }
  return { words, low, size, corner, cut };
});
const PARTS = {}, ctx = { dark: {}, light: {}, 'dark-panels': {}, 'light-panels': {}, phone: devices['iPhone 13'], 'phone-light': devices['iPhone 13'], tablet: devices['iPad (gen 7)'] };
const states = (n) => async (p, snap) => {
  const act = async (k, f) => { try { await f(); await w(450); await snap(k); } catch (e) { await snap(k, String(e).slice(0, 140)); } }, esc = async () => { await p.keyboard.press('Escape'); await w(120); };
  if (/light/.test(n)) await p.evaluate(() => { window.__a3dCommandRun('cmd:LIGHTLOOK'); }); await w(300);
  if (/phone|tablet/.test(n)) { await act('first', async () => {}); await act('steps', () => p.locator('#a3d-path [data-pa="all"]').click()); await esc(); await act('menu', () => p.locator('#a3d-cbar [data-cs="menu"]').click()); await esc(); await act('find', () => p.evaluate(() => window.openPalette())); return; }
  await act('empty', async () => {}); await town(p, [[0, 0, 30, 16, 12.4], [40, 0, 24, 20, 18.6]]);
  if (/panels/.test(n)) {
    for (const t of ['layers', 'assets', 'analyze', 'presentation']) await act('panel-' + t, () => p.locator('#a3d-rail .a3d-railbtn[data-tab="' + t + '"]').click());
    await p.locator('#a3d-rail .a3d-railbtn[data-tab="browser"]').click(); await act('assistant', () => p.locator('#a3d-cbar [data-cs="assist"]').click()); await p.locator('#a3d-cbar [data-cs="assist"]').click();
    await act('program', () => p.locator('#a3d-path [data-pa="program"]').click()); await esc(); await act('settings', () => p.locator('#a3d-cset').click()); await esc(); await act('areas', async () => { if (!(await p.evaluate(() => document.body.classList.contains('a3d-cs-props')))) await p.locator('#a3d-cbar [data-cs="props"]').click(); await p.locator('#a3d-right button', { hasText: /^Areas$/ }).first().click(); });
    await act('workflow', () => p.evaluate(() => window.__a3dCommandRun('cmd:WORKFLOW'))); await esc(); await act('home', () => p.evaluate(() => { document.querySelector('#a3d-cbar [data-cs="menu"]').click(); document.querySelector('#a3d-cmenu [data-csm="cs:home"]').click(); })); return;
  }
  await act('selected', async () => { const b = await p.locator('#a3d-canvas').boundingBox(); await p.mouse.click(b.x + b.width * .45, b.y + b.height * .6); await p.keyboard.press('Control+a'); });
  await act('rightclick', () => p.keyboard.press('Shift+F10')); await esc(); await esc();
  for (const s of ['site', 'mass', 'building', 'analyze', 'present']) await act('card-' + s, () => p.locator('#a3d-path [data-pa="' + s + '"]').click()); await esc();
  await act('menu', () => p.locator('#a3d-cbar [data-cs="menu"]').click()); await esc(); await act('find', async () => { await p.locator('#a3d-cbar [data-cs="find"]').click(); await w(200); await p.keyboard.type('wall'); }); await esc(); await esc();
  await act('alltools', () => p.locator('#a3d-ctools [data-cs="all"]').click()); await esc(); await act('units', () => p.locator('#a3d-cunit').click()); await esc();
  await act('full', () => p.evaluate(() => window.__a3dScreen('full')));
};
for (const n in ctx) PARTS[n] = states(n);
const pick = process.argv.slice(2), todo = Object.keys(PARTS).filter((n) => !pick.length || pick.includes(n)), ALL = {}, old = process.env.AGAINST ? JSON.parse(fs.readFileSync(process.env.AGAINST)) : null; let bad = 0, n0 = 0;
const SIZES = ['0px', '11px', '12px', '13px', '15px', '16px', '20px'];
const run = async (n) => {
  const { page, errs, shot, close } = await open(ctx[n]), out = [], ok = (v, t, x) => { n0++; if (!v) bad++; if (!v || process.env.ALL) out.push((v ? '  ok   ' : '  FAIL ') + t + (v || x === undefined ? '' : '  ' + JSON.stringify(x))); }; page.setDefaultTimeout(5000);
  try { await PARTS[n](page, async (k, err) => { await shot(n + '-' + k); if (err) { ok(false, k + ' was reached', err); return; } const m = ALL[n + '-' + k] = await measure(page); if (process.env.BASE) return;
    ok(!Object.keys(m.low).length, k + ': every word can be read, 4.5 to 1', m.low); const odd = Object.keys(m.size).filter((s) => !SIZES.includes(s)); ok(!odd.length, k + ': the six text sizes', odd.map((s) => s + ' x' + m.size[s])); const oc = Object.keys(m.corner).filter((s) => !['4px', '8px', '12px', '50%'].includes(s)); ok(!oc.length, k + ': the three corners', oc.map((s) => s + ' x' + m.corner[s]));
    const o = old && old[n + '-' + k]; const nc = Object.keys(m.cut).filter((c) => !o || !o.cut[c]); ok(!nc.length, k + ': no button\'s words cut', nc); }); } catch (e) { ok(false, 'ran to the end', String(e).slice(0, 300)); }
  ok(!errs.length, 'no page errors', errs); await close(); console.log(n + '\n' + out.join('\n'));
};
await Promise.all([0, 1, 2].map(async () => { while (todo.length) await run(todo.shift()); }));
if (process.env.BASE) { fs.writeFileSync(process.env.BASE, JSON.stringify(ALL)); const s = Object.values(ALL).reduce((a, m) => a + Object.keys(m.low).length, 0); console.log('states ' + Object.keys(ALL).length + ', words too faint ' + s); }
console.log((n0 - bad) + ' of ' + n0 + ' pass'); process.exit(bad ? 1 : 0);
