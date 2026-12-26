/* bim_phase387_start_window_check.mjs -- V387 (docs/work-orders/v387/SPEC.md): the small window a new project starts with.
     node tests/e2e/bim_phase387_start_window_check.mjs [part ...]      SHOTS=dir keeps the pictures. The answers are recorded ones: no internet. */
import { w, devices, toasts } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { runParts } from './helpers/masses.mjs';
import { LOTS, answer } from '../unit/helpers/philadelphia.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; }, W = '#a3d-startw', PHONE = { ...devices['iPhone 13'], defaultBrowserType: undefined };
/* the address search: a Philadelphia lot, Austin, nothing, or no answer */
const net = async (p, say = {}) => { const asked = []; await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, async (r) => {
  const u = r.request().url(), cors = { 'access-control-allow-origin': '*' }, js = (x) => r.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: JSON.stringify(x) });
  if (/nominatim/.test(u)) { const q = decodeURIComponent(u).toLowerCase(); asked.push(q); if (say.wait) await w(say.wait); if (say.down) return r.abort(); return js(/nowhere/.test(q) ? [] : /austin/.test(q) ? [{ lat: '30.2672', lon: '-97.7431', display_name: 'Austin, Texas, United States', address: { country_code: 'us', state: 'Texas', city: 'Austin' } }] : [{ lat: String(LOTS[0].at[0]), lon: String(LOTS[0].at[1]), display_name: 'Philadelphia, Pennsylvania, United States', address: { country_code: 'us', state: 'Pennsylvania', city: 'Philadelphia' } }]); }
  const b = await Promise.resolve(answer(u)).catch(() => null); return b ? r.fulfill({ status: 200, contentType: 'application/json', headers: cors, body: typeof b === 'string' ? b : JSON.stringify(b) }) : r.abort();
}); return asked; };
const up = (p, s = W) => p.locator(s).first().isVisible().catch(() => false), f = (p, n) => p.locator(W + ' [name="' + n + '"]'), press = (p, t) => p.locator(W + ' button', { hasText: t }).click(), says = (p) => p.locator(W + ' p').innerText();
const st = (p) => p.evaluate(() => { const s = window.__a3dSite(); return { name: window.__a3dTitleBlockGet().project, units: window.__a3dUnits().key, at: s.sun && s.sun.lat, n: window.__a3dDocs.list().length }; });
const plus = async (p) => { await p.evaluate(() => document.querySelector('#acad-doctabs [data-dt="new"]').click()); await w(500); }, home = async (p) => { await p.evaluate(() => document.querySelector('#acad-doctabs [data-dt="start"]').click()); await p.waitForSelector('#acad-start.show .hm'); await w(300); };
const lots = async (p) => { await p.waitForSelector('#a3d-lots', { timeout: 9000 }); await w(900); return p.locator('#a3d-lots').innerText(); };

part('first', async (p, ok, shot) => {
  await net(p); await toasts(p); ok(await up(p), 'a first visit starts with the window'); ok(!(await up(p, '#a3d-role')), 'and with that question alone'); ok(await p.evaluate(() => document.activeElement.name) === 'address', 'the address is ready to type'); await shot('first');
  const b = await p.locator(W).boundingBox(); ok(b.width <= 420 && b.height <= 340, 'it is small', b); ok(await f(p, 'units').inputValue() === 'ft-in', 'feet and inches in a US browser');
  await p.keyboard.press('Enter'); await w(200); ok(/Type the address first/.test(await says(p)), 'no address: it says so', await says(p)); await press(p, 'Draw the lot'); ok(/drawn over its map/.test(await says(p)), 'nor can a lot be drawn');
  await p.keyboard.press('Escape'); await w(700); ok(!(await up(p)), 'Esc closes it'); ok(await up(p, '#a3d-role'), 'then What do you do? is asked'); const x = await st(p); ok(x.n === 1, 'the project is still there', x);
  await p.reload(); await p.waitForFunction(() => window.__a3dPath); await p.evaluate(() => window.__a3dEnter()); await w(1800); ok(!(await up(p)), 'a second visit is not asked again');
}, { start: true });
part('found', async (p, ok, shot) => {
  await net(p); await toasts(p); const n0 = (await st(p)).n; await plus(p); ok(await up(p) && (await st(p)).n === n0 + 1, 'the plus makes a project and opens the window'); await f(p, 'units').selectOption('m'); await f(p, 'address').fill('1234 Market Street, Philadelphia'); await shot('typed'); await f(p, 'address').press('Enter');
  const t = await lots(p); await shot('lots'); const x = await st(p); ok(!(await up(p)) && /lot/i.test(t), 'the lots there come next', t.slice(0, 200)); ok(x.name === '1234 Market Street' && x.units === 'm' && Math.abs(x.at - LOTS[0].at[0]) < 1e-4, 'named by its address, in metres, at its place', x);
  ok(await p.evaluate(() => [...document.querySelectorAll('#acad-doctabs .dt-name')].some((e) => e.textContent === '1234 Market Street')), 'the tab has the name');
  await plus(p); await f(p, 'project').fill('Mill yard'); await f(p, 'address').fill('1234 Market Street, Philadelphia'); await w(700); await press(p, 'Find the lot'); await lots(p); ok((await st(p)).name === 'Mill yard', 'a name typed stays', await st(p)); 
});
part('draw', async (p, ok, shot) => {
  await net(p); await toasts(p); await plus(p); await f(p, 'address').fill('Austin, TX'); await press(p, 'Draw the lot'); await p.waitForSelector('#a3d-lots', { timeout: 9000 }); await w(700); const t = await p.locator('#a3d-lots').innerText(); await shot('draw'); ok(/^Austin/.test(await p.locator('#a3d-cbar .a3d-cname').innerText()), 'the top bar has the new name at once');
  ok(!(await up(p)) && /corner/i.test(t), 'the corners can be pressed', t); const x = await st(p); ok(x.name === 'Austin' && Math.abs(x.at - 30.2672) < 1e-4, 'on the map of the place', x); ok(await p.evaluate(() => window.__a3dMapSettings().style) === 'satellite', 'over the satellite picture');
});
part('wrong', async (p, ok, shot) => {
  await net(p); await plus(p); await f(p, 'address').fill('Nowhere at all'); await press(p, 'Find the lot'); await w(600); ok(await up(p) && /Nothing was found for Nowhere at all/.test(await says(p)), 'not found: the window stays and says so', await says(p)); await shot('nothing'); ok(!(await f(p, 'address').isDisabled()), 'and can be typed in again');
  await f(p, 'project').fill('Kept'); await f(p, 'units').selectOption('mm'); await press(p, 'Skip'); await w(300); let x = await st(p); ok(!(await up(p)) && x.name === 'Kept' && x.units === 'mm' && x.at === undefined, 'Skip keeps the name and the unit', x);
  await p.locator('#a3d-path [data-pa="site"]').click(); await w(300); ok(await p.locator('#a3d-pacard input[type="search"]').inputValue() === 'Nowhere at all', 'and the address waits in the Site step'); await p.keyboard.press('Escape');
  await plus(p); ok(await f(p, 'address').inputValue() === '', 'the next project starts clean'); await f(p, 'project').fill('Beside'); const c = await p.locator('#a3d-canvas').boundingBox(); await p.mouse.click(c.x + 40, c.y + c.height - 160); await w(300); x = await st(p); ok(!(await up(p)) && x.name === 'Beside', 'a press beside it closes it, nothing lost', x);
});
part('offline', async (p, ok, shot) => {
  await net(p, { down: true }); await plus(p); await f(p, 'address').fill('Austin'); await press(p, 'Find the lot'); await w(900); ok(await up(p) && /did not answer/.test(await says(p)), 'no internet: it says so', await says(p)); await shot('offline'); await press(p, 'Skip'); await w(200); ok(!(await up(p)), 'and can be skipped');
});
part('slow', async (p, ok) => {
  await net(p, { wait: 1500 }); await plus(p); await f(p, 'address').fill('Austin'); await press(p, 'Find the lot'); await w(200); ok(/Finding/.test(await says(p)) && await f(p, 'address').isDisabled(), 'it says it is looking'); await press(p, 'Skip'); await w(2200); ok(!(await up(p)) && !(await up(p, '#a3d-lots')), 'skipped while looking: no lots card comes up');
});
part('ways', async (p, ok, shot) => {
  await net(p); await toasts(p); await home(p); await p.locator('#acad-start [data-st="new"]').first().click(); await w(600); ok(await up(p) && !(await up(p, '#acad-start')), 'Home\'s New project opens it'); await p.keyboard.press('Escape'); await p.evaluate(() => window.__a3dRunCmd('newProject')); await w(500); ok(await up(p), 'so does the command'); await p.keyboard.press('Escape');
  await home(p); await p.locator('#acad-start [data-home="kind"]').nth(1).click(); await w(700); ok(/From the template Mixed use/.test(await p.locator(W).innerText()), 'a template says its name'); await shot('template'); await p.keyboard.press('Escape');
  const n = (await st(p)).n; await p.evaluate(() => window.__a3dDocs.create()); await w(500); ok(!(await up(p)) && (await st(p)).n === n + 1, 'a project the app makes for itself does not ask');
  await p.evaluate(() => window.__a3dCommandRun('act:v:iso')); await plus(p); await p.evaluate(() => document.body.classList.add('light-theme')); await w(200); await shot('light');
});
part('phone', async (p, ok, shot) => {
  await net(p); await toasts(p); await w(400); ok(await up(p), 'a first visit on a phone'); await shot('phone'); const m = await p.evaluate(() => { const e = document.getElementById('a3d-toast'), a = e && e.getBoundingClientRect(), b = document.getElementById('a3d-startw').getBoundingClientRect(); return a ? [a.top, b.bottom] : null; }); ok(!m || m[0] >= m[1], 'no message over it', m); const V = p.viewportSize(), b = await p.locator(W).boundingBox(); ok(b.x >= 0 && b.x + b.width <= V.width && b.y + b.height <= V.height, 'it fits', [b, V]); const s = await p.evaluate(() => [...document.querySelectorAll('#a3d-startw input,#a3d-startw select,#a3d-startw button')].map((e) => [Math.round(e.getBoundingClientRect().height), parseFloat(getComputedStyle(e).fontSize), e.tagName])); ok(s.every((x) => x[0] >= 40 && (x[2] === 'BUTTON' || x[1] >= 16)), 'a finger\'s size', s);
  ok(await p.evaluate(() => document.activeElement === document.body), 'no keyboard over it'); await f(p, 'address').fill('1234 Market Street, Philadelphia'); await press(p, 'Find the lot'); await lots(p); await shot('phone-lots'); ok(!(await up(p)) && (await st(p)).name === '1234 Market Street', 'and goes on to the lots');
}, { ...PHONE, start: true });
runParts(PARTS);
