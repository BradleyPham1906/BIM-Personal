/* bim_phase405_toolbar_check.mjs -- V405 (docs/work-orders/v405/SPEC.md): the toolbar of every step, an icon over a name and a line between the groups, by mouse, keys and
   finger, at the four edges and six widths; another way of a tool chosen, used, and still on top after a reload. SHOTS=dir keeps pictures.
     node tests/e2e/bim_phase405_toolbar_check.mjs [steps ways keys edges widths tablet phone] */
import { open, w, devices } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { town } from './helpers/masses.mjs';
const pick = process.argv.slice(2), STEPS = ['site', 'mass', 'building', 'analyze', 'present'];
const step = async (p, s) => { await p.evaluate((x) => { const a = document.querySelector('#a3d-path [data-pa="' + x + '"]') || document.querySelector('#a3d-path [data-pa="all"]'); a.click(); }, s); await w(250); if (await p.locator('#a3d-pacard [data-paact="step:' + s + '"]').count()) await p.locator('#a3d-pacard [data-paact="step:' + s + '"]').first().click(); await w(250); await p.keyboard.press('Escape'); await w(250); };
/* what the bar draws, and what is wrong with it */
const bar = (p) => p.evaluate(() => {
  const seen = (e) => e.getClientRects().length > 0, T = document.getElementById('a3d-ctools'), t = T.getBoundingClientRect(), v = document.querySelector('#acad3d .a3d-vp').getBoundingClientRect(), up = t.height > t.width, bad = [];
  const kids = [...T.children].filter(seen), slots = kids.filter((e) => e.matches('.a3d-ct')), main = slots.map((e) => e.querySelector('[data-csm]'));
  if (t.left < v.left - 1 || t.right > v.right + 1 || t.top < v.top - 1 || t.bottom > v.bottom + 1) bad.push('out of the drawing');
  kids.forEach((e, i) => { const r = e.getBoundingClientRect(); if (r.left < t.left - 1 || r.right > t.right + 1 || r.top < t.top - 1 || r.bottom > t.bottom + 1) bad.push('cut: ' + e.textContent); const n = kids[i + 1]; if (!n) return; const q = n.getBoundingClientRect(); if (up ? q.top < r.bottom - 1 : q.left < r.right - 1) bad.push('over the next: ' + e.textContent); });
  const line = kids.map((e) => e.matches('.a3d-cline')); line.forEach((x, i) => { if (x && (line[i + 1] || i === kids.length - 1 || !i || kids[i - 1].matches('.a3d-cgrip'))) bad.push('a line with nothing on one side'); });
  main.concat([...T.querySelectorAll('[data-cs="all"],[data-cs="more"]')].filter(seen)).forEach((b) => { const r = b.getBoundingClientRect(), g = b.querySelector('svg'), s = b.querySelector('span'); if (r.height < 44 || r.width < 44) bad.push('small: ' + b.textContent + ' ' + r.width + 'x' + r.height); if (!g || g.getBoundingClientRect().width !== 20) bad.push('no icon: ' + b.textContent); else if (s.getBoundingClientRect().top < g.getBoundingClientRect().bottom) bad.push('name not under the icon: ' + b.textContent); if (s.scrollWidth > s.clientWidth + 1 && s.clientWidth) bad.push('name cut: ' + b.textContent); });
  T.querySelectorAll('.a3d-ctv').forEach((b) => { if (seen(b) && b.getBoundingClientRect().width < 24) bad.push('small arrow'); });
  const N = [...document.querySelectorAll('#a3d-navbar,#a3d-cnums,#a3d-lots,#a3d-rail,#a3d-statusbar,#a3d-leftpanel')].filter(seen).filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.left < t.right - 1 && r.right > t.left + 1 && r.top < t.bottom - 1 && r.bottom > t.top + 1; }).map((e) => e.id);
  if (N.length) bad.push('over ' + N);
  return { bad, tools: main.map((b) => b.textContent), stops: [...T.querySelectorAll('button')].filter((b) => seen(b) && b.tabIndex === 0 && !b.matches('.a3d-cgrip')).length, lines: line.filter(Boolean).length };
});
const menu = (p) => p.evaluate(() => { const m = document.querySelector('.a3d-ctmenu'); if (!m) return null; const r = m.getBoundingClientRect(), t = document.getElementById('a3d-ctools').getBoundingClientRect(); return { names: [...m.children].map((b) => b.textContent), inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, clear: r.right <= t.left || r.left >= t.right || r.bottom <= t.top || r.top >= t.bottom, near: Math.min(Math.abs(r.bottom - t.top), Math.abs(r.top - t.bottom), Math.abs(r.left - t.right), Math.abs(r.right - t.left)) < 24, on: document.activeElement.textContent, icons: m.querySelectorAll('svg').length }; });
const slot = (id) => '#a3d-ctools [data-slot="' + id + '"]', focus = (p) => p.evaluate(() => document.activeElement.textContent), tool = (p) => p.evaluate(() => { const s = window.__a3dState(); return s.sk ? s.sk.tool : ''; });
const PARTS = {
  steps: async (p, ok) => {
    await town(p, [[0, 0, 30, 16, 12.4]]);
    for (const s of STEPS) { await step(p, s); const B = await bar(p); ok(!B.bad.length, s + ': an icon over its name, nothing cut or covered', B.bad); ok(B.tools.length > 5 && B.tools.length <= 9 && B.lines >= 3 && B.stops === 1, s + ': its tools in groups, one Tab stop', B); }
    await step(p, 'building'); const tip = await p.locator(slot('cmd:WALL') + ' [data-csm]').getAttribute('title'); ok(/^Wall \(WA\): draw a wall/.test(tip), 'a tooltip says the name, the key and what it does', tip);
    await p.locator(slot('cmd:DIST') + ' [data-csm]').click(); await w(300); ok(await p.evaluate(() => document.querySelector('#a3d-ctools .on span').textContent) === 'Measure', 'the tool in use is lit'); await p.keyboard.press('Escape'); await w(200);
    await p.evaluate(() => { document.querySelector('#a3d-path [data-pa="program"]').click(); }); await w(500); const half = p.locator('#a3d-rtable button', { hasText: /beside|half/i }).first(); if (await half.count()) { await half.click(); await w(400); } const B = await bar(p); ok(!(await p.locator('#a3d-ctools').isVisible()) || B.tools.includes('Relations'), 'Program: its own tools beside the table', B.tools);
  },
  ways: async (p, ok, shot) => {
    await town(p, [[0, 0, 30, 16, 12.4]]); await step(p, 'mass'); const b = slot('path:mass');
    await p.locator(b + ' .a3d-ctv').click(); await w(200); let M = await menu(p); ok(M && M.names.join() === 'Draw a mass,Box,Homes,Mixed use,Industrial' && M.icons === 5, 'the arrow opens the other ways', M); ok(M.inside && M.clear && M.near, 'beside the bar', M); await shot('ways');
    await p.locator(b + ' .a3d-ctv').click(); await w(200); ok(!(await menu(p)), 'the arrow again shuts them');
    await p.locator(b + ' .a3d-ctv').click(); await w(200); await p.locator('.a3d-ctmenu button', { hasText: 'Box' }).click(); await w(500); ok(await p.locator(b + ' span').textContent() === 'Box', 'the one chosen is on the button'); const D = await p.locator('.a3d-dlg:visible, [role="dialog"]:visible').count(); ok(D > 0, 'and it ran'); await p.keyboard.press('Escape'); await w(300);
    const r = await p.locator(b + ' [data-csm]').boundingBox(); await p.mouse.move(r.x + 20, r.y + 20); await p.mouse.down(); await w(600); M = await menu(p); ok(!!M && M.on === 'Box', 'a held press opens them, on the one in use', M); await p.mouse.up(); await w(200); ok(!!(await menu(p)), 'and does not run the tool'); await p.keyboard.press('Escape'); await w(150); ok(!(await menu(p)), 'Escape shuts them');
    await p.locator(b + ' [data-csm]').click({ button: 'right' }); await w(200); ok((await menu(p) || { names: [] }).names.length === 5, 'a right click too'); await p.keyboard.press('Escape');
    await step(p, 'site'); await p.locator(slot('cmd:DIST') + ' .a3d-ctv').click(); await w(150); await p.locator('.a3d-ctmenu button', { hasText: 'Measure area' }).click(); await w(400); ok(await tool(p) === 'inqarea', 'Measure area measures an area', await tool(p)); ok(await p.locator(slot('cmd:DIST') + ' .on').count() === 1, 'and is lit'); await p.keyboard.press('Escape');
    await p.reload(); await p.waitForFunction(() => window.__acad3dV405 && window.__a3dPath); await p.evaluate(() => window.__a3dEnter()); await w(1200); const skip = p.locator('#a3d-startw [data-sw="skip"]'); if (await skip.count()) await skip.click();
    await step(p, 'mass'); ok(await p.locator(b + ' span').textContent() === 'Box', 'after a reload it is still on top'); ok(await p.locator(slot('cmd:DIST') + ' span').textContent() === 'Measure area', 'in every step that has it');
  },
  keys: async (p, ok) => {
    await town(p, [[0, 0, 30, 16, 12.4]]); await step(p, 'building'); await p.locator('#a3d-ctools .a3d-cgrip').focus(); await p.keyboard.press('Tab'); ok(await focus(p) === 'Select', 'Tab goes to the tools, once', await focus(p));
    await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); ok(await focus(p) === 'Window', 'the arrows go along them, over the lines', await focus(p));
    await p.keyboard.press('ArrowDown'); await w(200); let M = await menu(p); ok(M && M.on === 'Window' && M.names.length === 3, 'Down opens the other ways', M); await p.keyboard.press('ArrowDown'); ok(await focus(p) === 'Facade openings', 'and goes along them'); await p.keyboard.press('Escape'); await w(100); ok(await focus(p) === 'Window', 'Escape goes back to the tool', await focus(p));
    await p.keyboard.press('End'); ok(await focus(p) === 'All tools', 'End'); await p.keyboard.press('ArrowRight'); ok(await focus(p) === 'Select', 'round to the first'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('Enter'); await w(400); ok(await tool(p) === 'inqdist', 'Enter runs it', await tool(p)); await p.keyboard.press('Escape'); await w(200);
    await p.locator(slot('cmd:DIST') + ' [data-csm]').focus(); await p.keyboard.press('Space'); await w(400); ok(await tool(p) === 'inqdist', 'Space too', await tool(p)); await p.keyboard.press('Escape'); await w(200);
    await p.keyboard.press('Control+a'); await w(200); const sel = () => p.evaluate(() => JSON.stringify([window.__a3dState().sel, window.__a3dState().objs.map((o) => o.pos)])), was = await sel(); await p.locator(slot('cmd:DOOR') + ' [data-csm]').focus(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowDown'); await w(200); await p.keyboard.press('Escape'); await w(200); ok(await focus(p) === 'Window' && !(await menu(p)) && await sel() === was, 'with something selected the keys on the bar move nothing and keep it selected', [await focus(p), was, await sel()]);
    await p.locator(slot('cmd:WALL') + ' [data-csm]').focus(); await p.keyboard.press('Tab'); ok(!(await p.evaluate(() => !!document.activeElement.closest('#a3d-ctools'))), 'one more Tab leaves the bar', await focus(p));
  },
  edges: async (p, ok, shot) => {
    await town(p, [[0, 0, 30, 16, 12.4]]);
    for (const [k, key] of [['left', 'ArrowLeft'], ['right', 'ArrowRight'], ['top', 'ArrowUp'], ['foot', 'ArrowDown']]) {
      await p.locator('#a3d-ctools .a3d-cgrip').press(key); await w(500);
      for (const s of ['mass', 'building']) { await step(p, s); const B = await bar(p); ok(!B.bad.length && B.stops === 1, 'at the ' + k + ', ' + s + ': nothing cut or covered', B); }
      await p.locator(slot('cmd:WINDOW') + ' .a3d-ctv').click(); await w(200); const M = await menu(p); ok(M && M.inside && M.clear && M.near, 'at the ' + k + ' the other ways open beside it', M); await shot('edge-' + k); await p.keyboard.press('Escape');
      if (k === 'left') { await p.locator(slot('cs:select') + ' [data-csm]').focus(); await p.keyboard.press('ArrowDown'); ok(await focus(p) === 'Wall', 'upright, Down goes along the tools', await focus(p)); await p.keyboard.press('End'); await p.keyboard.press('Home'); }
    }
  },
  widths: async (p, ok, shot) => {
    await town(p, [[0, 0, 30, 16, 12.4]]); await step(p, 'building');
    for (const W of [1920, 1440, 1180, 1024, 860, 760]) { await p.setViewportSize({ width: W, height: 800 }); await w(500); const B = await bar(p); ok(!B.bad.length && B.stops === 1, W + ' px: nothing cut or covered', B); }
    await shot('narrow'); const m = p.locator('#a3d-ctools [data-cs="more"]'); if (!(await m.isVisible())) { await p.setViewportSize({ width: 700, height: 800 }); await w(500); } ok(await m.isVisible(), 'where they do not all fit, More'); const T = (await bar(p)).tools; await m.click(); await w(200); const M = await menu(p); ok(M && M.inside && !M.names.some((x) => T.includes(x)) && M.names.includes('Measure area'), 'the rest are there, with their other ways', M); await p.locator('.a3d-ctmenu button', { hasText: 'Measure area' }).click(); await w(400); ok(await tool(p) === 'inqarea', 'and run', await tool(p)); ok((await bar(p)).tools.includes('Measure area'), 'the tool in use comes to the bar'); await p.keyboard.press('Escape'); await p.setViewportSize({ width: 1440, height: 900 });
    await p.evaluate(() => { document.body.classList.add('light-theme'); }); await w(200); await shot('light');
  },
  tablet: async (p, ok) => {
    await town(p, [[0, 0, 30, 16, 12.4]]);
    for (const s of ['site', 'mass', 'building']) { await step(p, s); const B = await bar(p); ok(!B.bad.length, s + ': nothing cut or covered', B); }
    await p.locator(slot('cmd:WINDOW') + ' .a3d-ctv').tap(); await w(250); const M = await menu(p); ok(M && M.inside && M.names.length === 3, 'the arrow by a finger', M); ok(await p.evaluate(() => [...document.querySelectorAll('.a3d-ctmenu button')].every((b) => b.getBoundingClientRect().height >= 44)), 'its rows are 44 px'); await p.locator('.a3d-ctmenu button').first().tap(); await w(300); ok(await tool(p) === 'window' || !(await menu(p)), 'and one chosen');
  },
  phone: async (p, ok, shot) => {
    await town(p, [[0, 0, 30, 16, 12.4]]);
    for (const s of ['mass', 'building']) { await step(p, s); const B = await bar(p); ok(!B.bad.length && B.tools.length >= 3, s + ': the first that fit, whole', B); await shot('phone-' + s); }
    await p.locator('#a3d-ctools [data-cs="more"]').tap(); await w(250); const M = await menu(p); ok(M && M.inside && M.names.length > 3, 'the rest under More', M); await p.locator('.a3d-ctmenu button', { hasText: /^Measure$/ }).tap(); await w(400); ok(await tool(p) === 'inqdist', 'Measure from there', await tool(p)); ok((await bar(p)).tools.includes('Measure'), 'and on the bar while it is in use'); await p.setViewportSize({ width: 320, height: 640 }); await w(500); const B = await bar(p); ok(!B.bad.length, '320 px: nothing cut', B);
  }
};
const CTX = { tablet: devices['iPad (gen 7)'], phone: devices['iPhone 13'] }, todo = Object.keys(PARTS).filter((n) => !pick.length || pick.includes(n)); let bad = 0, n0 = 0;
const run = async (n) => {
  const { page, errs, shot, close } = await open(CTX[n] || {}), out = [], ok = (v, t, x) => { n0++; if (!v) bad++; out.push((v ? '  ok   ' : '  FAIL ') + t + (v || x === undefined ? '' : '  ' + JSON.stringify(x))); }; page.setDefaultTimeout(5000);
  try { await PARTS[n](page, ok, shot); } catch (e) { ok(false, 'ran to the end', String(e).slice(0, 400)); } await shot(n); ok(!errs.length, 'no page errors', errs); await close(); console.log(n + '\n' + out.join('\n'));
};
await Promise.all([0, 1, 2].map(async () => { while (todo.length) await run(todo.shift()); }));
console.log((n0 - bad) + ' of ' + n0 + ' pass'); process.exit(bad ? 1 : 0);
