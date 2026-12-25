/* e01: from an empty project to a report by the five steps, by mouse and keyboard alone; presses, waits and refusals counted. node e01-path.mjs "<address>" */
import { open, facts, toasts, w } from './common.mjs';
const addr = process.argv[2] || '1901 Vine Street, Philadelphia', tag = process.argv[3] || 'phl';
const { page, errs, shot, close } = await open({}, true); let presses = 0, keys = 0; const T0 = Date.now(); await toasts(page);
const card = () => page.evaluate(() => { const c = document.getElementById('a3d-pacard'); return c && c.getClientRects().length ? c.innerText.replace(/\s+/g, ' ').slice(0, 420) : ''; });
const press = async (l) => { presses++; await l.click({ timeout: 8000 }); };
const step = (k) => press(page.locator('#a3d-path [data-pa="' + k + '"]'));
const btn = (t) => page.locator('#a3d-pacard button', { hasText: t }).first();
const until = async (f, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return Date.now() - t; await w(100); } return -1; };
const say = async (n, ms, extra = '') => { const F = await facts(page); console.log(`${n} | presses ${presses}, keys ${keys}, ${((Date.now() - T0) / 1000).toFixed(1)} s | waited ${ms} ms | ${extra}`); console.log('   facts', JSON.stringify(F.d), JSON.stringify(F.p)); console.log('   card ', await card()); await shot('e01-' + tag + '-' + n.replace(/\W+/g, '-')); };
try {
  await step('site'); await w(300); const i = page.locator('#a3d-pacard input[type=search]'); await i.click(); presses++; await page.keyboard.type(addr); keys += addr.length; await page.keyboard.press('Enter'); keys++;
  let t = await until(async () => (await facts(page)).p.place || (await page.evaluate(() => { const s = window.__a3dLots.state(); return s.n > 0 || !!s.err; })), 20000); await w(2500); await say('address', t, JSON.stringify(await page.evaluate(() => window.__a3dLots.state())));
  const btns = await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length && /lot/i.test(b.innerText)).map((b) => b.innerText.trim())); console.log('   buttons about a lot:', JSON.stringify(btns));
  const use = page.locator('button:visible', { hasText: /Use this lot/i }).first();
  if (await use.count()) { await press(use); t = await until(async () => (await facts(page)).p.lot, 10000); await say('lot', t); await w(12000); await say('surroundings', 12000, JSON.stringify(await page.evaluate(() => window.__a3dZn && (({ far, maxH, cover, district }) => ({ far, maxH, cover, district }))(window.__a3dZn())))); }
  else console.log('   NO "Use this lot"');
  if (!(await btn('Draw a mass').isVisible().catch(() => false))) { await step('mass'); await w(300); }
  await press(btn('Draw a mass')); t = await until(async () => (await facts(page)).p.masses > 0, 8000); await w(800); await say('mass', t);
  const plus = page.locator('#a3d-pacard button', { hasText: '+' }).first(); if (await plus.isVisible().catch(() => false)) { const a = (await facts(page)).d.storeys, q = Date.now(); await press(plus); t = await until(async () => (await facts(page)).d.storeys !== a, 4000); await say('one more storey', t); }
  await step('building'); await w(300); const mk = btn('Make building'); if (!(await mk.isVisible().catch(() => false))) { await step('building'); await w(300); } await press(mk);
  t = await until(() => page.evaluate(() => window.__a3dBuilding.state().bytes > 0), 60000); await w(1500); await say('building', t);
  for (const [k, l] of [['analyze', 'Analyze design'], ['present', 'Present design']]) {
    if (!(await btn(l).isVisible().catch(() => false))) { await step(k); await w(400); } if (!(await btn(l).isVisible().catch(() => false))) { await step(k); await w(400); }
    await press(btn(l)); t = await until(async () => { const p = (await facts(page)).p; return k === 'analyze' ? p.study === 'ok' : p.sheets > 0; }, k === 'analyze' ? 8000 : 30000);
    const z = page.locator('#a3d-pacard input[type=number]').first(); if (k === 'analyze' && t < 0 && await z.isVisible().catch(() => false)) { await say('analyze refused', 12000); await press(z); await page.keyboard.type(tag === 'aus' ? '-6' : '-5'); keys += 2; await page.keyboard.press('Enter'); keys++; await w(300); if (await btn('Analyze design').isVisible().catch(() => false)) await press(btn('Analyze design')); t = await until(async () => (await facts(page)).p.study === 'ok', 50000); }
    if (k === 'analyze' && t < 0) { const more = await until(async () => (await facts(page)).p.study === 'ok', 45000); t = more < 0 ? -1 : 8000 + more; }
    await w(2000); await say(k, t); if (k === 'analyze') console.log('   options menu', await page.evaluate(() => (document.querySelector('[id*=option],[class*=popt]') || {}).innerText || ''));
  }
} catch (e) { console.log('STOPPED', String(e).split('\n')[0]); await say('stopped', 0); }
console.log('steps', await page.evaluate(() => [...document.querySelectorAll('.a3d-pasteps button')].map((b) => b.getAttribute('aria-label')).join(' | ')));
console.log('messages', JSON.stringify(await toasts(page))); console.log('page errors', errs); await close();
