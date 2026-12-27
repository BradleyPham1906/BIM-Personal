/* The guide's picture of the screen, its six parts numbered (docs/src/index.md names them in the same order). Taken from the build, so
   run it again when the screen changes, then tools/build_docs.py:   node tools/guide_picture.mjs */
import fs from 'node:fs'; import path from 'node:path';
import { open, w } from '../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { town } from '../tests/e2e/helpers/masses.mjs';
const out = path.join(import.meta.dirname, '..', 'docs', 'src', 'img', 'screen.webp');
const { page: p, errs, close } = await open({ viewport: { width: 1440, height: 860 }, deviceScaleFactor: 1.5 });
await town(p, [[0, 0, 30, 16, 12.4], [38, 6, 18, 24, 18.6]]); await w(500);
await p.locator('#a3d-path [data-pa="mass"]').click(); await w(300); await p.keyboard.press('Escape'); await w(300);
const c = await p.locator('#a3d-canvas').boundingBox(); await p.mouse.click(c.x + c.width * 0.42, c.y + c.height * 0.55); await w(1300);   /* a real press: Properties shows what was pressed */
if (!/^Mass/.test(await p.evaluate(() => document.getElementById('a3d-propsbody').innerText.trim()))) throw new Error('the block was not pressed');
await p.evaluate(() => {
  const say = ['#a3d-cbar', '#a3d-leftpanel', '#a3d-ctools', '#a3d-navbar', '#a3d-right', '#a3d-statusbar'];
  say.forEach((s, i) => { const r = document.querySelector(s).getBoundingClientRect(), n = document.createElement('div'), at = [[r.left + 700, r.bottom], [r.right, r.top + 330], [r.left, r.top], [r.left, r.top], [r.left, r.top + 330], [r.left + 340, r.top]][i];
    n.textContent = i + 1; n.style.cssText = 'position:fixed;z-index:2147483647;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:#fff;color:#14304f;border:3px solid #2f6fd6;font:700 17px/28px Inter,sans-serif;text-align:center;left:' + at[0] + 'px;top:' + at[1] + 'px'; document.body.appendChild(n); });
});
await w(300); const png = (await p.screenshot()).toString('base64');
const webp = await p.evaluate(async (b) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', 0.82).split(',')[1]; }, png);
fs.writeFileSync(out, Buffer.from(webp, 'base64')); console.log(out, fs.statSync(out).size, 'bytes', errs.length ? errs : ''); await close();
