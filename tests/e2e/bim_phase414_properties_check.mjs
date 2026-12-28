/* V414: Properties, short: a line a group, a search, one Look in drawings (docs/work-orders/v414/SPEC.md).
   node tests/e2e/bim_phase414_properties_check.mjs [part ...]; SHOTS=<folder> keeps pictures. */
import { open, w, devices } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { town, on } from './helpers/masses.mjs';
let bad = 0;
const ok = (c, m, x) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m + (!c && x !== undefined ? '  ' + JSON.stringify(x) : '')); };
const B = '#a3d-propsbody ';
const groups = (p) => p.evaluate((B) => Array.from(document.querySelectorAll(B + '.a3d-pgrp')).filter((e) => e.getClientRects().length).map((e) => ({ key: e.dataset.a3dpgrp, name: e.querySelector('.a3d-pgname').textContent, sum: e.querySelector('.a3d-pgsum').textContent, open: e.getAttribute('aria-expanded') === 'true', body: !!(e.nextElementSibling && e.nextElementSibling.matches('.a3d-pgbody')), h: Math.round(e.getBoundingClientRect().height) })), B);
const pick = async (p, id) => { await p.evaluate((i) => { window.__a3dSelectFor(i ? [i] : []); window.__a3dRefreshProps(); }, id); await w(400); };
const show = async (p) => { if (!(await p.locator('#a3d-propsbody').isVisible())) { await p.locator('#a3d-cbar [data-cs="props"]').click(); await w(500); } };
const of = (L, k) => L.find((g) => g.key === k) || {};
const head = (p, k) => p.locator(B + '[data-a3dpgrp="' + k + '"]');
const labels = (p) => p.evaluate((B) => Array.from(document.querySelectorAll(B + '.a3d-prow')).filter((e) => e.getClientRects().length).map((e) => e.querySelector('.a3d-plabel').textContent), B);
const find = async (p, t) => { await p.locator(B + '[data-psq]').fill(t); await w(300); };
const size = (p) => p.evaluate(() => { const e = document.getElementById('a3d-propsbody'); return { tall: e.scrollHeight, over: e.scrollWidth - e.clientWidth }; });
const parts = {
  async thing() {
    const { page: p, errs, shot, close } = await open(), [a] = await town(p, [[0, 0, 18, 12, 9]]);
    await p.evaluate(() => window.__a3dColumnAt([20, 0], 0, 0.5, 0.5, 3)); await w(300);
    const c = await p.evaluate(() => window.__a3dState().objs.slice(-1)[0].id);
    await pick(p, a); await show(p); let g = await groups(p); await shot('mass');
    ok(g[0].key === 'Use' && g[0].open && g.slice(1).every((x) => !x.open && !x.body), 'a mass: its use open, the rest a line each', g);
    ok(g.every((x) => x.open || x.sum), 'each line says what it holds', g);
    ok(of(g, 'Constraints').name === 'Position' && of(g, 'Graphics').sum === 'Model' && of(g, 'Materials and Finishes').sum === 'None' && of(g, 'Look in drawings').sum === 'As its type' && of(g, 'Identity Data').sum === 'Mass 1', 'in plain words', g);
    ok((await size(p)).tall < 800, 'all of it on one screen', await size(p));
    await pick(p, c); g = await groups(p); await shot('column'); ok(of(g, 'Dimensions').open && of(g, 'Constraints').sum === 'Level 0' && !of(g, 'Constraints').open, 'a column: its sizes open', g);
    await head(p, 'Constraints').click(); await w(300); const f = p.locator(B + '[data-propf="posy"]'); ok(await f.count() === 1, 'a press opens a group'); await f.fill('1\''); await f.press('Tab'); await w(400);
    ok(await p.evaluate((i) => Math.abs(window.__a3dObjSnapshot(i).pos[1] - 0.3048) < 0.01 || Math.abs((window.__a3dObjSnapshot(i).bim || {}).baseY - 0.3048) < 0.01, c), 'a value typed is applied', await p.evaluate((i) => window.__a3dObjSnapshot(i), c));
    await pick(p, a); ok(of(await groups(p), 'Constraints').open, 'open for the next thing too'); await pick(p, c);
    await head(p, 'Constraints').focus(); await p.keyboard.press('Enter'); await w(300); ok(!of(await groups(p), 'Constraints').open && await p.evaluate(() => document.activeElement.dataset.a3dpgrp === 'Constraints'), 'Enter shuts it, the focus stays');
    await head(p, 'Look in drawings').click(); await w(300); let L = await labels(p); await shot('look');
    ok(L.some((x) => /^Line Weight/.test(x)) && !L.includes('Opacity'), 'Look in drawings: one look, Opacity under More', L);
    await p.locator(B + '[data-psmore="Look in drawings"]').click(); await w(300); L = await labels(p); ok(L.includes('Opacity') && L.includes('Shadow'), 'More shows them', L);
    await p.locator(B + '[data-pslook="presentation"]').click(); await w(300); ok(await p.locator(B + '[data-propgfx="presentation:lineWeight"]').count() === 1 && await p.locator(B + '[data-propgfx="technical:lineWeight"]').count() === 0, 'the other look, in the same place');
    const lw = p.locator(B + '[data-propgfx="presentation:lineWeight"]'); await lw.fill('0.5'); await lw.press('Tab'); await w(400); await head(p, 'Look in drawings').click(); await w(300); ok(of(await groups(p), 'Look in drawings').sum === '1 change', 'a change is said', await groups(p));
    await p.locator(B + '[data-pslet]').click(); await w(400); ok(await p.evaluate(() => !window.__a3dState().sel && !(window.__a3dState().selSet || []).length), 'the cross lets go of it');
    ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async model() {
    const { page: p, errs, shot, close } = await open(); await town(p, [[0, 0, 18, 12, 9]]); await pick(p, null); await show(p);
    await p.locator(B + '[data-ptabbtn="site"]').click(); await w(300); let g = await groups(p); await shot('site');
    ok(of(g, 'Location').open && ['Map', 'Site Context', 'Data Layers', 'Standards'].every((k) => !of(g, k).open && of(g, k).sum), 'the site: its place open, the rest a line each', g);
    ok(of(g, 'Map').sum === 'Off' && of(g, 'Site Context').name === 'Surroundings' && /^150 m, /.test(of(g, 'Site Context').sum) && of(g, 'Data Layers').sum === 'None' && of(g, 'Standards').sum === 'Place not set', 'and says what it holds', g);
    await head(p, 'Standards').click(); await w(400); let L = await labels(p); ok(L.length < 14 && await p.locator(B + '[data-psmore="Standards"]').count() === 1, 'Standards: the place and the date, the list under More', L); await head(p, 'Standards').click(); await w(300);
    await find(p, 'radius'); g = await groups(p); ok(g.length === 1 && g[0].key === 'Site Context' && g[0].sum === 'Site' && (await labels(p)).join() === 'Radius (m)', 'a search: the one row', [g, await labels(p)]);
    ok(await p.evaluate(() => document.activeElement.hasAttribute('data-psq')), 'typing goes on in it');
    await find(p, 'client'); g = await groups(p); await shot('search'); ok(g.length === 1 && g[0].sum === 'Project', 'found on another tab, which it names', g);
    await find(p, 'zebra'); ok(!(await groups(p)).length && await p.getByText('No property has that name.').isVisible(), 'nothing found says so');
    await find(p, 'walker'); await head(p, 'View').click(); await w(400); g = await groups(p); ok(g.length === 1 && g[0].key === 'View' && g[0].open && await p.locator(B + '[data-psq]').inputValue() === '', 'a press on what was found goes there', g);
    await find(p, 'units'); await p.keyboard.press('Escape'); await w(300); ok(await p.locator(B + '[data-psq]').inputValue() === '' && await p.locator('#a3d-propsbody').isVisible(), 'Escape ends the search');
    await p.locator(B + '[data-ptabbtn="project"]').click(); await w(300); g = await groups(p); await shot('project'); ok(of(g, 'Identity Data').name === 'Project details' && of(g, 'Identity Data').open && of(g, 'Statistics').sum === '1 object' && g.every((x) => x.open || x.sum), 'the project', g);
    await head(p, 'Statistics').click(); await w(300); await p.reload(); await p.waitForFunction(() => window.__a3dMass && window.__a3dPresent); await p.evaluate(() => window.__a3dEnter && window.__a3dEnter()); await w(1200);
    const s = p.locator('#a3d-startw [data-sw="skip"]'); if (await s.count()) await s.click(); await show(p); ok(of(await groups(p), 'Statistics').open, 'what was opened is remembered', await groups(p));
    ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async nothing_lost() {
    /* every row and field of the full screen's panel is on the clean screen's, once its groups and More are open */
    const { page: p, errs, close } = await open(), [a] = await town(p, [[0, 0, 18, 12, 9]]);
    const names = () => p.evaluate((B) => Array.from(document.querySelectorAll(B + '.a3d-pval *,' + B + '.a3d-hist *')).filter((e) => /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.nodeName)).map((e) => Array.from(e.attributes).filter((x) => x.name.startsWith('data-')).map((x) => x.name + '=' + x.value).join()).filter(Boolean), B);
    const all = async () => { for (let k = 0; k < 40; k++) { const h = await p.evaluate((B) => { const g = Array.from(document.querySelectorAll(B + '.a3d-pgrp')).find((e) => !(e.nextElementSibling && e.nextElementSibling.matches('.a3d-pgbody'))); if (g) g.click(); return !!g; }, B); if (!h) return; } };
    for (const [id, t] of [[null, 'the model'], [a, 'a mass']]) {
      await pick(p, id); await all(); let short = await names(); if (id) { await p.locator(B + '[data-pslook="presentation"]').click(); await w(200); short = short.concat(await names()); }
      await p.evaluate(() => window.__a3dScreen('full')); await w(600); await pick(p, id); await all(); const full = await names(), miss = full.filter((x) => !short.includes(x));
      ok(full.length > 15 && !miss.length, t + ': all ' + full.length + ' fields of the full panel are there', miss); await p.evaluate(() => window.__a3dScreen('clean')); await w(600);
    }
    ok(!errs.length, 'no errors on the page', errs); await close();
  },
  async light() {
    const { page: p, errs, shot, close } = await open(), [a] = await town(p, [[0, 0, 18, 12, 9]]); await p.evaluate(() => document.body.classList.add('light-theme')); await pick(p, a); await show(p); await head(p, 'Look in drawings').click(); await w(300); await shot('light');
    ok(!errs.length, 'no errors in the light look', errs); await close();
  },
  async phone() {
    const { page: p, errs, shot, close } = await open({ ...devices['Pixel 7'] }), [a] = await town(p, [[0, 0, 18, 12, 9]]);
    await pick(p, a); if (!(await p.locator('#a3d-propsbody').isVisible()) || await p.evaluate(() => { const r = document.getElementById('a3d-propsbody').getBoundingClientRect(); return r.left >= innerWidth || r.top >= innerHeight; })) { await p.locator('.a3d-rdrawerbtn').first().click(); await w(600); }
    const g = await groups(p), s = await size(p); await shot('phone'); ok(g.length > 5 && g.every((x) => x.h >= 44) && s.over <= 0, 'on a phone: a line for a finger, nothing wider than the panel', { g, s });
    await p.locator(B + '[data-psq]').fill('offset'); await w(400); await shot('phone-search'); ok((await labels(p)).every((x) => /offset/i.test(x)) && (await labels(p)).length === 1, 'the search', await labels(p));
    ok(!errs.length, 'no errors on the page', errs); await close();
  },
};
const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(parts);
await Promise.all([0, 1].map(async () => { while (want.length) { const n = want.shift(); try { await parts[n](); } catch (e) { bad++; console.log('FAIL ' + n + ' stopped: ' + String(e.message).slice(0, 300)); } } }));
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
