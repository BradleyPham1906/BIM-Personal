/* bim_phase417_polish_check.mjs -- V417's browser check: the polish update (docs/work-orders/v417/SPEC.md).
     node tests/e2e/bim_phase417_polish_check.mjs [part ...]      SHOTS=dir also writes screenshots. The parts run side by side. */
import { w, devices } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { town, runParts } from './helpers/masses.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; };
const said = (p) => p.evaluate(() => (document.getElementById('a3d-toast') || {}).textContent || '');
const step = (p) => p.evaluate(() => [...document.querySelectorAll('#a3d-path .a3d-pa')].filter((e) => e.getAttribute('aria-current')).map((e) => e.textContent.trim()).join());
const box = (p, s) => p.evaluate((q) => { const e = document.querySelector(q), r = e && e.getBoundingClientRect(); return r && r.width ? { x: r.x, y: r.y, w: r.width, h: r.height, b: r.bottom } : null; }, s);
/* how many pixels of a patch of the drawing are dark: a shadow's black over the ground */
const px = (p, x, y) => p.evaluate(([x, y]) => { const c = document.getElementById('a3d-canvas'), q = c.getBoundingClientRect(), k = document.createElement('canvas'); k.width = k.height = 1; const g = k.getContext('2d'); g.drawImage(c, (x - q.x) * c.width / q.width, (y - q.y) * c.height / q.height, 1, 1, 0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data]; }, [x, y]);
const full = async (p) => { await p.evaluate(() => localStorage.setItem('a3dScreen', '{"mode":"full"}')); await w(1500); await p.reload(); await p.waitForFunction(() => window.__a3dMass && window.__a3dPresent && window.__a3dPath); await p.evaluate(() => window.__a3dEnter()); await w(1500); };

part('step', async (p, ok, shot) => {
  await p.keyboard.press('Shift+F10'); await w(300); await p.locator('#a3d-objmenu button', { hasText: 'Draw a mass' }).click(); await w(900);
  ok(await step(p) === 'Mass', 'a mass drawn makes Mass the step', await step(p)); await shot('step');
});
part('shadow', async (p, ok, shot) => {
  await town(p, [[0, 0, 24, 16, 31], [60, 0, 14, 14, 12]], { view: 'v:iso' });
  await p.evaluate(() => { const h = window.__a3dSetSun; h('lat', '39.96'); h('lon', '-75.17'); h('tz', '-5'); h('date', '2026-06-21'); h('time', '15:00'); });
  await p.locator('#a3d-path [data-pa="analyze"]').click(); await w(700);
  /* the sun is in the west at three: the ground just east of the tower */
  const at = await p.evaluate(() => { const q = document.getElementById('a3d-canvas').getBoundingClientRect(), s = window.__a3dWorldToScreen([20, 0, -2]); return [q.x + s[0], q.y + s[1]]; }), a = await px(p, ...at);
  await p.locator('#a3d-ctools button', { hasText: 'Shadows' }).click(); await w(700); const b = await px(p, ...at); await shot('shadow');
  ok(b[3] > a[3] || b[0] + b[1] + b[2] < a[0] + a[1] + a[2], 'Shadows draws them in the 3D view', { at, a, b });
});
part('ask', async (p, ok, shot) => {
  let grey = 0; p.on('dialog', (d) => { grey++; d.dismiss(); }); await town(p, [[0, 0, 24, 16, 31]], { view: 'v:iso' });
  await p.evaluate(() => window.__a3dCommandRun('act:bim:saveview')); await w(300); await shot('ask'); await p.keyboard.type('From the park'); await p.keyboard.press('Enter'); await w(400);
  ok((await said(p)).includes('From the park') && !(await p.locator('#a3d-filedlg').count()), 'a name typed and Enter saves the view', await said(p));
  await p.evaluate(() => window.__a3dCommandRun('act:bim:saveview')); await w(300); await p.keyboard.press('Tab'); await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
  ok(await p.evaluate(() => !!document.activeElement.closest('#a3d-filedlg')), 'Tab stays in the question'); await p.keyboard.press('Escape'); ok(!(await p.locator('#a3d-filedlg').count()), 'Escape closes it');
  let no = 0; await p.evaluate(() => { window.__no = 0; window.__a3dAsk('Delete it?', '', 'Delete', () => { window.__no = 9; }, () => { window.__no++; }); }); await p.locator('#a3d-filedlg [data-a3dfd="cancel"]').click(); no = await p.evaluate(() => window.__no); ok(no === 1, 'Cancel changes nothing', no);
  ok(!grey, 'no grey browser box', grey);
});
part('full', async (p, ok, shot) => {
  await town(p, [[0, 0, 24, 16, 31]], { view: 'v:iso' }); await full(p); await p.getByRole('tab', { name: 'View', exact: true }).first().click().catch(() => p.getByText('View', { exact: true }).first().click()); await w(400);
  ok(!(await box(p, '.a3d-xvbar')), 'Explode is out of the way until it is asked for'); await p.evaluate(() => window.__a3dToast('What just happened')); await w(300);
  const t = await box(p, '#a3d-toast'), c = await box(p, '#a3d-canvas'); ok(t.y >= c.y, 'a message is under the ribbon', { t, c });
  await p.getByText('Storeys Apart').first().click(); await w(500); await shot('apart'); ok(!!(await box(p, '.a3d-xvbar')), 'Storeys Apart on the View tab opens it');
});
part('bigger', async (p, ok, shot) => {
  await town(p, [[0, 0, 24, 16, 31]], { view: 'v:iso' }); await p.locator('#a3d-path [data-pa="analyze"]').click(); await w(900); await shot('tablet');
  const s = await p.evaluate(() => ['.a3d-panelcollapse', '.a3d-lpwbtn', '#a3d-ctools .a3d-cgrip'].map((q) => { const e = document.querySelector(q), r = e && e.getBoundingClientRect(); return r && r.width ? Math.round(Math.min(r.height, 99)) : null; })); ok(s.every((h) => h === null || h >= 36), 'what a finger presses is big enough', s);
  const o = await p.evaluate(() => [...document.querySelectorAll('#a3d-leftpanel button')].filter((b) => b.getClientRects().length && b.scrollWidth > b.clientWidth + 1 && getComputedStyle(b).overflowX === 'visible').map((b) => b.textContent.slice(0, 40))); ok(!o.length, 'no button\'s words run out of it', o);
}, devices['iPad (gen 7) landscape']);
part('phone', async (p, ok, shot) => {
  await town(p, [[0, 0, 24, 16, 31]], { view: 'v:iso' }); await shot('phone');
  const s = await p.evaluate(() => [...document.querySelectorAll('#a3d-snaps button,#a3d-cunit')].filter((e) => e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().height))); ok(s.every((h) => h >= 40), 'the bottom line is a finger high', s);
  ok(!(await box(p, '#a3d-sthint')), 'no cut-off hint');
}, devices['Pixel 7']);
part('building', async (p, ok, shot) => {
  await full(p); await p.click('#a3d-rail .a3d-railbtn[data-tab="bimcraft"]'); await p.waitForFunction(() => window.__a3dBimCraft.state().ready, null, { timeout: 40000 });
  const fr = () => p.frames().find((x) => /bimcraft-app\/[0-9.]+\//.test(x.url())); await fr().waitForSelector('[data-save]', { state: 'attached', timeout: 30000 }); await w(2000);
  await fr().locator('button:visible', { hasText: 'New building' }).first().click(); await fr().getByRole('button', { name: 'Create' }).click(); await p.waitForFunction(() => document.querySelector('#a3d-leftpanel .a3d-bim-left details'), null, { timeout: 30000 }); await w(1500);
  await p.locator('#a3d-leftpanel .a3d-bim-left details[data-pb-group="sheets"] > summary').click({ button: 'right' }); await p.locator('.a3d-uimenu [data-ctx]', { hasText: 'New sheet' }).click(); await w(1500); await shot('newsheet');
  const o = await fr().evaluate(() => { const r = document.querySelector('.bc-sh-src').getBoundingClientRect(), b = [...document.querySelectorAll('.bc-sh-src li button')]; return { n: b.length, out: b.filter((x) => x.getBoundingClientRect().right > r.right + 1).length }; }); ok(o.n > 5 && !o.out, 'every Add in the New sheet window is whole', o);
}, { viewport: { width: 1600, height: 900 } });
await runParts(PARTS);
