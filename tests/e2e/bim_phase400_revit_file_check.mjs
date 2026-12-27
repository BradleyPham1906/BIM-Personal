/* bim_phase400_revit_file_check.mjs -- V400's browser check: a Revit file dropped on the app opens its own window (what the file says of itself, the way
   to an IFC), not Takeoff; the IFC chosen there comes in; a damaged and a cut file are said to be so; the same on a phone. The Revit files are made by
   tests/unit/helpers/revit.mjs. Run: node tests/e2e/bim_phase400_revit_file_check.mjs  (SHOTS=<folder> keeps pictures) */
import zlib from 'node:zlib'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { open, w, devices } from '../../docs/research/experiments/giraffe-snaptrude/common.mjs';
import { revit } from '../unit/helpers/revit.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
let pass = 0, fail = 0; const ck = (ok, m) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + m); };
const png = (n) => { const raw = Buffer.alloc((n * 3 + 1) * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) raw.set([90 + x, 130, 90 + y], y * (n * 3 + 1) + 1 + x * 3);
  const crc = (b) => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; };
  const ch = (t, d) => { const o = Buffer.alloc(12 + d.length); o.writeUInt32BE(d.length, 0); o.write(t, 4, 'latin1'); d.copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length); return o; };
  const h = Buffer.alloc(13); h.writeUInt32BE(n, 0); h.writeUInt32BE(n, 4); h[8] = 8; h[9] = 2;
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), ch('IHDR', h), ch('IDAT', zlib.deflateSync(raw)), ch('IEND', Buffer.alloc(0))]); };
const F = revit({ release: 2024, project: { 'Project Name': 'Mill Street Flats', 'Client Name': 'Owner', 'Project Address': '12 Mill Street', 'Project Number': '24-07' }, links: 1, png: png(96) });
const drop = (page, name, bytes) => page.evaluate(([name, b]) => { const u = Uint8Array.from(atob(b), (c) => c.charCodeAt(0)), dt = new DataTransfer(); dt.items.add(new File([u], name));
  const t = document.getElementById('a3d-canvas') || document.body; for (const k of ['dragover', 'drop']) t.dispatchEvent(new DragEvent(k, { dataTransfer: dt, bubbles: true, cancelable: true })); }, [name, Buffer.from(bytes).toString('base64')]);
const card = async (page) => { await page.waitForSelector('.a3d-rvt', { timeout: 20000 }); await w(300); return page.evaluate(() => { const d = document.querySelector('.a3d-rvt'), r = d.getBoundingClientRect(), i = d.querySelector('img');
  return { text: d.innerText, rows: [...d.querySelectorAll('dt')].map((t) => t.textContent + '=' + t.nextElementSibling.textContent), img: i ? i.naturalWidth : 0, cut: !!d.querySelector('.a3d-rvt-cut'), focus: document.activeElement.dataset.rvt || '',
    fits: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && d.scrollWidth <= d.clientWidth, small: [...d.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().height < 31).length }; }); };
const count = (page) => page.evaluate(() => document.getElementById('a3d-count').textContent);

{ const { page, errs, shot, close } = await open(), away = [];
  page.on('request', (q) => { if (!/^(http:\/\/127\.0\.0\.1|data:|blob:)/.test(q.url())) away.push(q.url()); });
  await drop(page, 'Mill Street.rvt', F); let c = await card(page); await shot('revit_desktop');
  ck(c.rows.join('|') === 'Kind=Project|Saved in=Revit 2024|Project=Mill Street Flats|Number=24-07|Address=12 Mill Street|Linked files=1, to export on its own', 'the release and the project are read, Revit\'s own filler is not: ' + c.rows.join(', '));
  ck(c.img === 96, 'the picture saved in the file is shown'); ck(/File, Export, IFC/.test(c.text) && c.focus === 'ifc' && c.fits, 'the steps are given, the main button is ready, the window fits');
  ck(!(await page.evaluate(() => [...document.querySelectorAll('iframe')].some((f) => /takeoffcraft/.test(f.src) && f.offsetParent))), 'Takeoff is not opened');
  await page.keyboard.press('Escape'); ck(await page.locator('.a3d-rvt').count() === 0, 'Escape closes it');
  const n0 = await count(page); await drop(page, 'Mill Street.rvt', F); await card(page);
  const [ch] = await Promise.all([page.waitForEvent('filechooser'), page.click('[data-rvt="ifc"]')]); await ch.setFiles(path.join(root, 'tests/fixtures/ifc/v363_frame.ifc'));
  let n1 = n0; for (let i = 0; i < 60 && n1 === n0; i++) { await w(500); n1 = await count(page); }
  ck(n1 !== n0 && await page.locator('.a3d-rvt').count() === 0, 'the IFC chosen there comes in: ' + n0 + ', then ' + n1);
  await drop(page, 'Cut.rvt', F.subarray(0, F.length - 512)); c = await card(page); await shot('revit_cut'); ck(c.cut, 'a file cut short says that part of it is missing'); await page.click('[data-rvt="close"]');
  await drop(page, 'Door.rfa', Buffer.from('not a Revit file at all')); c = await card(page); ck(c.rows.join() === 'Kind=Family' && /could not be read/.test(c.text) && /load the family/.test(c.text), 'one that cannot be read says so, and still what to do'); await page.click('[data-rvt="close"]');
  await page.setInputFiles('#a3d-filein', { name: 'B.rvt', mimeType: '', buffer: Buffer.from(F) }); c = await card(page); ck(c.rows[1] === 'Saved in=Revit 2024', 'Import takes a Revit file too');
  ck(!away.length, 'nothing is sent anywhere' + (away.length ? ': ' + away[0] : '')); ck(!errs.length, 'no page errors' + (errs.length ? ': ' + errs[0] : '')); await close(); }
{ const { page, errs, shot, close } = await open({ ...devices['iPhone 13'] });
  await drop(page, 'Mill Street.rvt', F); const c = await card(page); await shot('revit_phone'); ck(c.fits && !c.small && c.img === 96, 'phone: the window fits, its buttons are large enough'); ck(!errs.length, 'phone: no page errors' + (errs.length ? ': ' + errs[0] : '')); await close(); }
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
