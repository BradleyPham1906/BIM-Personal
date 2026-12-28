/* bim_phase420_view_layers_check.mjs -- V420 (docs/work-orders/v420/SPEC.md): the layers one view on a sheet shows, a set of them under a name, and the
   same given to other views.
     node tests/e2e/bim_phase420_view_layers_check.mjs [part ...]      SHOTS=dir keeps the pictures. */
import { w, devices } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { go } from './helpers/places.mjs';
import { town, runParts } from './helpers/masses.mjs';
const PARTS = {}, part = (n, f, ctx) => { PARTS[n] = { f, ctx }; };
const rec = (p, i) => p.evaluate((i) => window.__a3dBrdRecord(i || window.__a3dLdr().id), i), maps = async (p, i) => (await rec(p, i)).objs.filter((n) => n.t === 'map');
const id = (p) => p.evaluate(() => window.__a3dLdr().id), undo = (p) => p.evaluate(() => window.__a3dUndoDepth());
const at = (p, x, y) => p.evaluate(([x, y]) => { const s = window.__a3dLdr(), r = document.querySelector('.a3d-ldr-stage').getBoundingClientRect(), k = s.z * 96 / 25.4; return [r.left + s.x + x * k, r.top + s.y + y * k]; }, [x, y]);
const pick = async (p, n, add) => { const q = await at(p, n.x + 6, n.y + 6); if (add) await p.keyboard.down('Shift'); await p.mouse.click(...q); if (add) await p.keyboard.up('Shift'); await w(350); };
const place = async (p, s) => { await p.evaluate((x) => window.__a3dVd.place(x), s); await w(900); };
const pr = (p, s) => p.locator('#a3d-propsbody ' + s);
/* the marks (pixels that are not near white) in each picture of a page: on the screen, or in its print */
const marks = (p, print) => p.evaluate(async (print) => {
  let L; if (print) { const d = document.createElement('div'); d.innerHTML = window.__a3dLayoutSvg(window.__a3dLdr().id).svg; L = [...d.querySelectorAll('image')].map((i) => i.getAttribute('href')); } else L = [...document.querySelectorAll('.a3d-ldr-stage .a3d-clb-dmap img')].map((i) => i.src);
  const out = []; for (const s of L) { const i = new Image(); i.src = s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const D = x.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 0; k < D.length; k += 4) if (D[k] + D[k + 1] + D[k + 2] < 690) n++; out.push(Math.round(n / (D.length / 4) * 10000)); } return out;
}, !!print);
/* two masses, one on Furniture; a sheet with two plans of them */
const start = async (p) => {
  const ids = await town(p, [[0, 0, 24, 16, 12], [40, 6, 14, 14, 6]]); const f = await p.evaluate((o) => { const l = window.__a3dLayerNew({ name: 'Furniture' }); window.__a3dObjSetLayer(o, l); return l; }, ids[1]);
  await go(p, 'tab:presentation'); await w(500); const src = await p.locator('#a3d-leftpanel [data-vdsrc]').first().getAttribute('data-vdsrc'); await place(p, src); await place(p, src); return { f, src, ids };
};
part('hide', async (p, ok, shot) => {
  const { f, ids } = await start(p); let M = await maps(p); const m0 = await marks(p), r0 = await marks(p, true), u = await undo(p);
  await pick(p, M[0]); ok(await pr(p, '.a3d-vl').count() === 1 && /Furniture/.test(await pr(p, '.a3d-vl').innerText()), 'a view\'s Properties lists the layers', await pr(p, '').innerText().catch(() => '')); await shot('panel');
  await pr(p, `[data-vlt="${f}"]`).click(); await w(700); M = await maps(p); const m1 = await marks(p), r1 = await marks(p, true);
  ok(M[0].vh && M[0].vh[0] === f && !M[1].vh && await undo(p) === u + 1, 'its eye hides it in this view, one undo step', M);
  ok(m1[0] < m0[0] && m1[1] === m0[1], 'gone from this view, not the other', { m0, m1 }); ok(r1.length === r0.length && r1[0] < r0[0] && r1[1] === r0[1], 'the same in print', { r0, r1 });
  ok(await p.evaluate((o) => window.__a3dLayerQ(o).shown, ids[1]) && (await p.evaluate(() => window.__a3dLayers())).every((l) => l.visible !== false), 'and the model shows it still');
  ok(await pr(p, '.a3d-vlr.dim').count() === 1, 'the row is dimmed, the view still selected'); await shot('hidden');
  await pr(p, '[data-vla="all"]').click(); await w(600); ok(!(await maps(p))[0].vh && (await marks(p))[0] === m0[0], 'Show all has it back'); await p.keyboard.press('Control+z'); await w(600); ok((await maps(p))[0].vh.length === 1, 'undo');
  await p.evaluate((l) => window.__a3dLayerSet(l, 'visible', false), f); await w(500); await pick(p, M[1]); ok(/Off in the model/.test(await pr(p, '.a3d-vl').innerText()), 'a layer off in the model says so'); await shot('off');
});
part('sets', async (p, ok, shot) => {
  const { f, src } = await start(p), one = await id(p); let M = await maps(p); await pick(p, M[0]); await pr(p, `[data-vlt="${f}"]`).click(); await w(500);
  await pr(p, '[data-vla="save"]').click(); await w(300); await p.locator('#a3d-filedlg input').fill('Client plan'); await p.keyboard.press('Enter'); await w(700); M = await maps(p); ok(M[0].vs === 'ls1' && !M[0].vh, 'saved under a name, and used', M[0]); await shot('set');
  await p.evaluate(() => document.activeElement && document.activeElement.blur()); await pick(p, M[1]); await pr(p, '[data-vls]').selectOption('ls1'); await w(700); const m = await marks(p); M = await maps(p); ok(M[1].vs === 'ls1' && m[0] === m[1], 'chosen for another view, it shows the same', { M, m });
  await pr(p, `[data-vlt="${f}"]`).click(); await w(600); M = await maps(p); ok(!M[1].vs && !M[1].vh && M[0].vs === 'ls1', 'a change makes that view\'s own; the set stays');
  await pr(p, '[data-vla="save"]').click(); await w(300); await p.locator('#a3d-filedlg input').fill('client plan'); await p.keyboard.press('Enter'); await w(400); ok(/1 other view using it/.test(await p.locator('#a3d-filedlg').innerText()), 'the same name asks first', await p.locator('#a3d-filedlg').innerText()); await p.locator('#a3d-filedlg button', { hasText: 'Replace' }).click(); await w(700);
  ok((await marks(p))[0] > m[0] && (await maps(p)).every((n) => n.vs === 'ls1'), 'and changes every view that uses it'); await p.keyboard.press('Control+z'); await w(700); ok((await marks(p))[0] === m[0], 'undone in one step');
  /* to a view on another sheet */
  await p.locator('.a3d-prp [data-prpact="layout"]').click(); await w(300); await p.locator('#a3d-ltmenu button').first().click(); await w(1200); const two = await id(p); await place(p, src); await place(p, 'elevation:front'); M = await maps(p, two);
  await pick(p, M[0]); await pr(p, `[data-vlt="${f}"]`).click(); await w(500); await pr(p, '[data-vla="copy"]').click(); await w(400); ok(await pr(p, '[data-vlc]').count() === 3 && await pr(p, '.a3d-vlh').count() === 2, 'Copy to lists the views of every sheet'); await shot('copy');
  await pr(p, `[data-vlc="${one}/${(await maps(p, one))[1].id}"]`).check(); await pr(p, `[data-vlc="${two}/${M[1].id}"]`).check(); await pr(p, '[data-vla="put"]').click(); await w(700); ok((await maps(p, one))[1].vh[0] === f && (await maps(p, one))[0].vs === 'ls1' && (await maps(p, two))[1].vh[0] === f, 'copied to the two ticked, not the third');
  /* several at once */
  M = await maps(p); await pick(p, M[0]); await pick(p, M[1], true); ok(/Layers in these views/i.test(await pr(p, '').innerText().catch(async () => p.locator('#a3d-propsbody').innerText())), 'two selected, one list'); await pr(p, `[data-vlt="${f}"]`).click(); await w(500); ok((await maps(p)).every((n) => !n.vh), 'and one press for both');
  /* deleted, and opened again */
  await p.locator('.a3d-ltab, [data-lyid], [data-ltid]').first().count(); await w(2500); const P0 = JSON.stringify(await maps(p, one)); await p.reload(); await p.waitForFunction(() => window.__a3dTb && window.__a3dPresent && window.__a3dPath, null, { timeout: 30000 }); await w(1500); ok(JSON.stringify(await maps(p, one)) === P0 && /ls1/.test(P0), 'opened again, it is all there', P0);
});
part('phone', async (p, ok, shot) => {
  const { f } = await start(p); const M = await maps(p); await pick(p, M[0]); await p.setViewportSize({ width: 390, height: 844 }); await w(900); await shot('phone');
  await p.locator('.a3d-ldr-pr').click(); await w(600); await pr(p, `[data-vlt="${f}"]`).scrollIntoViewIfNeeded(); await shot('phone_open'); const b = await pr(p, `[data-vlt="${f}"]`).boundingBox(); ok(b && b.x >= 0 && b.x + b.width <= 391, 'Properties opens over the sheet, the eye on the screen', b);
  await pr(p, `[data-vlt="${f}"]`).click(); await w(500); ok((await maps(p))[0].vh[0] === f, 'and it hides');
});
await runParts(PARTS);
