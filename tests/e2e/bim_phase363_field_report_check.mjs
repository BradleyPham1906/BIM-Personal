import { chromium, devices } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http'; import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
// V363: field reports with the live model (docs/work-orders/v363/SPEC.md). Ann (an inspector, desktop) pins an item to the
// fixture frame's beam, fills it in with a photo, works the structure out with a site load, writes the daily report and
// sends the report; Bob (an engineer, a touch screen the size of an iPad) receives it, changes it at the same time as Ann,
// and sends it back; Ann merges it, and a BCF 3.0 file from another tool; the project file carries the report and its
// photos to a third browser; a phone places a pin by touch. The photo is drawn here, not a project photo.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + srv.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v363-'));
let pass = 0, fail = 0;
const ck = (ok, msg) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const errs = [], warns = [];
const IFC = fs.readFileSync(path.join(root, 'tests/fixtures/ifc/v363_frame.ifc'), 'utf8');
const C1 = '1Fr3630000000000000008', B1 = '1Fr363000000000000000E';
const S = (s) => '#a3d-frp ' + s;
const near3 = (a, b, e) => a && b && a.every((v, k) => Math.abs(v - b[k]) <= e);

// a zip read here, stored or deflated; and one written deflated, as other BCF tools write theirs
const unzip = (u) => { let e = u.length - 22; while (e >= 0 && u.readUInt32LE(e) !== 0x06054b50) e--;
  const n = u.readUInt16LE(e + 10), out = {}; let p = u.readUInt32LE(e + 16);
  for (let i = 0; i < n; i++) { const meth = u.readUInt16LE(p + 10), csz = u.readUInt32LE(p + 20), nl = u.readUInt16LE(p + 28), xl = u.readUInt16LE(p + 30), cl = u.readUInt16LE(p + 32), lo = u.readUInt32LE(p + 42);
    const name = u.toString('utf8', p + 46, p + 46 + nl), at = lo + 30 + u.readUInt16LE(lo + 26) + u.readUInt16LE(lo + 28), d = u.subarray(at, at + csz);
    out[name] = meth === 8 ? zlib.inflateRawSync(d) : Buffer.from(d); p += 46 + nl + xl + cl; }
  return out; };
const zipDeflate = (files) => { const parts = [], cds = []; let off = 0;
  for (const f of files) { const data = Buffer.from(f.text, 'utf8'), def = zlib.deflateRawSync(data), name = Buffer.from(f.name, 'utf8'), crc = zlib.crc32(data);
    const lh = Buffer.alloc(30), cd = Buffer.alloc(46);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(def.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(name.length, 26);
    cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(20, 4); cd.writeUInt16LE(20, 6); cd.writeUInt16LE(8, 10); cd.writeUInt32LE(crc, 16); cd.writeUInt32LE(def.length, 20); cd.writeUInt32LE(data.length, 24); cd.writeUInt16LE(name.length, 28); cd.writeUInt32LE(off, 42);
    parts.push(lh, name, def); cds.push(cd, name); off += 30 + name.length + def.length; }
  const cdb = Buffer.concat(cds), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cdb.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cdb, end]); };

async function open(who, opts, withModel) {
  const ctx = await browser.newContext({ acceptDownloads: true, ...opts });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errs.push(who + ': ' + String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'warning' && /\[Field\]/.test(m.text())) warns.push(who + ': ' + m.text().slice(0, 300)); });
  await page.goto(base + '/canvas_v10.html');
  await page.waitForFunction(() => window.__acad3dV363 && window.__a3dFieldReport && window.__a3dRunCmd && window.__a3dBuilding, null, { timeout: 60000 });
  await page.evaluate((w) => { localStorage.setItem('a3d-fr-me', w); window.__a3dEnter(); window.__a3dTestSetObjs([]); }, who);
  if (withModel !== false) {
    await page.evaluate((t) => window.__a3dBuilding.commit(t, 'frame'), IFC);
    await page.waitForFunction(() => window.__a3dBuilding.state().objs >= 13, null, { timeout: 90000 });
  }
  await page.evaluate(() => window.__a3dRunCmd('3d'));
  return { ctx, page };
}
const R = (page) => page.evaluate(() => window.__a3dFieldReport.state());
const UI = (page) => page.evaluate(() => window.__a3dFieldReport.ui());
const setField = async (page, sel, v) => { await page.fill(S(sel), v); await page.press(S(sel), 'Tab'); };
const waitSolve = (page) => page.waitForFunction(() => ['done', 'error', 'idle'].includes(window.__a3dFieldReport.struct().st), null, { timeout: 120000 });
const download = async (page, sel) => { const [d] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.click(S(sel))]);
  const f = path.join(tmp, d.suggestedFilename()); await d.saveAs(f); return f; };

// ===== Ann, at a desk =====
const { page: pa } = await open('Ann (inspector)', { viewport: { width: 1600, height: 900 } });
ck(await pa.evaluate(() => window.__a3dToolActions().includes('bim:fieldreport')), 'Field report is one of the ribbon\'s tools (Site)');
ck(await pa.evaluate(() => window.__a3dRunCmd('fieldreport')), 'the command FIELDREPORT runs');
const b0 = await pa.locator('#a3d-frp').boundingBox();
ck(b0 && b0.x > 800 && b0.x + b0.width <= 1600, 'it opens at the right of a wide screen, the model in view (x ' + Math.round(b0.x) + ' to ' + Math.round(b0.x + b0.width) + ')');
const tabs = await pa.$$eval(S('[role="tab"]'), (b) => b.map((x) => x.textContent));
ck(tabs.join('|') === 'Items (0)|Daily report|Structure|Send and receive', 'its four pages: ' + tabs.join(', '));

// 1. a pin on the beam B1, at mid-span
await pa.evaluate(() => window.__a3dCamSet({ tx: 3, ty: 3.5, tz: 0, dist: 10, yaw: 0.5, pitch: 0.3 }));
await pa.click(S('[data-fract="additem"]'));
const placing = await UI(pa), bm = await pa.locator('#a3d-frp').boundingBox();
ck(placing.placing && bm.height < 70 && /Tap the model where the pin goes/.test(await pa.textContent('#a3d-frp')),
  'while a pin is placed the panel is one line (' + Math.round(bm.height) + ' px) asking for the tap');
const cv = await pa.locator('#a3d-canvas').boundingBox();
await pa.mouse.click(cv.x + cv.width / 2, cv.y + cv.height / 2);
await pa.waitForFunction(() => window.__a3dFieldReport.state().items.length === 1, null, { timeout: 10000 }).catch(() => {});
let r = await R(pa); const it1 = r.items[0] && r.items[0].id; const pin = r.items[0] && r.items[0].pin;
ck(pin && pin.guid === B1 && pin.name === 'Beam B1', 'the tap made an item pinned to Beam B1 by its GlobalId (' + (pin && pin.guid) + ', ' + (pin && pin.name) + ')');
const w1 = await pa.evaluate((id) => window.__a3dFieldReport.world(id), it1);
ck(w1 && w1[0] > 2.5 && w1[0] < 3.5 && w1[1] > 3.29 && w1[1] < 3.71 && Math.abs(w1[2]) < 0.08, 'the pin is on the beam at mid-span (' + (w1 || []).map((v) => v.toFixed(3)).join(', ') + ')');
ck(pin && /^h[0-9a-f]{16}$/.test(pin.snap) && pin.cam && Math.abs(pin.cam.yaw - 0.5) < 1e-9 && /^[0-9a-f-]{36}$/.test(pin.vp), 'it keeps the view it was placed from and its snapshot');
let ui = await UI(pa);
ck(!ui.placing && ui.item === it1 && ui.hits.length === 1 && Math.abs(ui.hits[0].x - cv.width / 2) < 2, 'the item opens and its pin is drawn where the tap was');

// 2. its fields, a bridge element's condition states, a comment and a photo, from the panel
await setField(pa, '[data-fri="title"]', 'Crack at the bottom flange');
await pa.selectOption(S('[data-fri="status"]'), 'In progress');
await pa.selectOption(S('[data-fri="priority"]'), 'High');
await setField(pa, '[data-fri="assignee"]', 'Bob (engineer)');
await pa.selectOption(S('[data-frel="pick"]'), '107');
await pa.selectOption(S('[data-frel="unit"]'), 'ft');
await setField(pa, '[data-frel="cs0"]', '40'); await setField(pa, '[data-frel="cs1"]', '8'); await setField(pa, '[data-frel="cs3"]', '1');
await pa.fill(S('[data-frcomment]'), 'Seen from the access platform, about 0.3 mm wide.'); await pa.click(S('[data-fract="comment"]'));
const png = await pa.evaluate(() => { const c = document.createElement('canvas'); c.width = 3000; c.height = 2000; const g = c.getContext('2d');
  g.fillStyle = '#6d7a86'; g.fillRect(0, 0, 3000, 2000); g.fillStyle = '#b9a47a'; g.fillRect(300, 700, 2400, 420);
  g.strokeStyle = '#1d1d1d'; g.lineWidth = 10; g.beginPath(); g.moveTo(1400, 1120); g.lineTo(1480, 960); g.lineTo(1450, 820); g.stroke();
  return c.toDataURL('image/png').split(',')[1]; });
// a picker stays open for seconds: the panel is drawn again meanwhile, and the photo arrives on the input it replaced
await pa.evaluate(() => { window.__inp = document.querySelector('#a3d-frp [data-frphoto="item"]'); });
await pa.fill(S('[data-frcomment]'), 'Half written');
await pa.selectOption(S('[data-fri="kind"]'), 'Inspection');
await pa.waitForFunction(() => !window.__inp.isConnected, null, { timeout: 2000 }).catch(() => {});   // V374e: the redraw waits for the next field's focus, some 30 ms
ck(!(await pa.evaluate(() => window.__inp.isConnected)) && await pa.inputValue(S('[data-frcomment]')) === 'Half written', 'a redraw keeps a comment not yet added (the old photo input is out of the page now)');
await pa.fill(S('[data-frcomment]'), '');
await pa.evaluate((b64) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const dt = new DataTransfer(); dt.items.add(new File([u], 'flange.png', { type: 'image/png' })); window.__inp.files = dt.files; window.__inp.dispatchEvent(new Event('change')); }, png);
await pa.waitForFunction(() => window.__a3dFieldReport.state().items[0].photos.length === 1, null, { timeout: 20000 }).catch(() => {});
r = await R(pa); let it = r.items[0];
ck(it.title === 'Crack at the bottom flange' && it.status === 'In progress' && it.priority === 'High' && it.assignee === 'Bob (engineer)', 'title, status, priority and assignee are kept');
ck(it.elem && it.elem.no === 107 && it.elem.unit === 'ft' && it.elem.cs.join(',') === '40,8,0,1', 'the SNBI element 107 and its condition states (' + JSON.stringify(it.elem) + ')');
ck(it.comments.length === 1 && it.comments[0].by === 'Ann (inspector)', 'the comment is kept, signed with the name in this browser');
ck(it.photos.length === 1 && it.photos[0].w === 2048 && it.photos[0].hgt === 1365, 'a 3000 x 2000 photo, chosen while the panel was drawn again, is kept, at 2048 x 1365 (D10)');
ck(await pa.locator(S('img[alt="Site photo"]')).count() === 1, 'the photo shows in the item');
ck(/Condition state 4 often calls for a structural review/.test(await pa.textContent('#a3d-frp')), 'condition state 4 brings the member\'s structure into view (D7)');

// 3. a tap on its pin opens it; Hide keeps the pins in reach
await pa.click(S('[data-fract="back"]'));
ui = await UI(pa);
await pa.mouse.click(cv.x + ui.hits[0].x, cv.y + ui.hits[0].y);
ck((await UI(pa)).item === it1, 'a tap on the pin opens its item');
await pa.click(S('[data-fract="mini"]'));
const bh = await pa.locator('#a3d-frp').boundingBox();
ck(bh.height < 70 && (await UI(pa)).min, 'Hide shrinks the panel to one line (' + Math.round(bh.height) + ' px)');
await pa.click(S('[data-fract="back"]')).catch(() => {});
ui = await UI(pa);
await pa.mouse.click(cv.x + ui.hits[0].x, cv.y + ui.hits[0].y);
ui = await UI(pa);
ck(!ui.min && ui.item === it1, 'a tap on a pin while it is hidden opens the item and the panel again');
await pa.uncheck(S('[data-frshow]'));
ck((await UI(pa)).hits.length === 0, 'Pins shown, unticked, hides them');
await pa.check(S('[data-frshow]'));

// 4. the structure, worked out in the browser from the model's own analysis settings
await pa.click(S('[data-fract="tab:struct"]'));
let t0 = Date.now();
await pa.click(S('[data-fract="srun"]'));
await waitSolve(pa);
let s = await pa.evaluate(() => window.__a3dFieldReport.struct());
const n1 = s.res ? Object.keys(s.res.m).length : 0;
ck(s.st === 'done' && n1 === 13 && !s.res.site && !s.res.so, 'the structure is worked out in a worker in ' + (Date.now() - t0) + ' ms: ' + s.msg + ' (' + n1 + ' elements kept)');
const u0 = await pa.evaluate((g) => window.__a3dFieldReport.structOf(g), B1);
ck(u0 && typeof u0.u === 'number' && u0.u > 0 && u0.My[0] !== null && !u0.stale, 'Beam B1: utilisation ' + (u0 && u0.u !== null ? u0.u.toFixed(3) : '-') + ', largest moment ' + (u0 && u0.My[0] !== null ? u0.My[0].toFixed(1) : '-') + ' kNm, ' + (u0 && u0.code));
await pa.click(S('[data-fract="tab:items"]'));
ck((await pa.textContent('#a3d-frp')).includes(u0.u.toFixed(2) + ' of its capacity'), 'the item shows the member\'s stored result (D8)');
await pa.fill(S('[data-frload]'), '40');
await pa.click(S('[data-fract="loadpt"]'));
r = await R(pa);
ck(r.edits.length === 1 && r.edits[0].kind === 'point' && r.edits[0].P === 40 && r.edits[0].guid === B1, 'a 40 kN site load is added at the pin');
t0 = Date.now();
await pa.click(S('[data-fract="solve"]'));
await waitSolve(pa);
const u1 = await pa.evaluate((g) => window.__a3dFieldReport.structOf(g), B1);
s = await pa.evaluate(() => window.__a3dFieldReport.struct());
ck(s.st === 'done' && s.res.site && u1.u > u0.u && u1.My[0] > u0.My[0] + 1, 'worked out again with it (' + (Date.now() - t0) + ' ms): B1\'s utilisation ' + u0.u.toFixed(3) + ' to ' + u1.u.toFixed(3) +
  ', moment ' + u0.My[0].toFixed(1) + ' to ' + u1.My[0].toFixed(1) + ' kNm (40 kN x 6 m / 4 = 60 kNm more if simply supported; less, the ends held)');
ck((await pa.textContent('#a3d-frp')).includes('site edit, not checked'), 'the result is marked "site edit, not checked"');
await pa.click(S('[data-fract="tab:struct"]'));
await pa.evaluate(() => { window.__sawProg = false; new MutationObserver(() => { if (document.querySelector('#a3d-frp progress')) window.__sawProg = true; }).observe(document.body, { subtree: true, childList: true }); });
t0 = Date.now();
await pa.click(S('[data-fract="srun2"]'));
await waitSolve(pa);
s = await pa.evaluate(() => window.__a3dFieldReport.struct());
const u2 = await pa.evaluate((g) => window.__a3dFieldReport.structOf(g), B1);
ck(s.st === 'done' && s.res.so && await pa.evaluate(() => window.__sawProg), 'second order, a combination at a time with its progress, in ' + (Date.now() - t0) + ' ms (B1 ' + (u2 && u2.u !== null ? u2.u.toFixed(3) : '-') + ')');
await pa.evaluate(() => { document.querySelector('#a3d-frp [data-fract="srun2"]').click(); document.querySelector('#a3d-frp [data-fract="sstop"]').click(); });
s = await pa.evaluate(() => window.__a3dFieldReport.struct());
ck(s.st === 'idle' && s.msg === 'Stopped.' && s.res.so, 'Stop ends a run and keeps the stored results');

// 5. the daily report
await pa.click(S('[data-fract="tab:day"]'));
await pa.click(S('[data-fract="newday"]'));
await setField(pa, '[data-frd="sky"]', 'Overcast');
await setField(pa, '[data-frd="wind"]', 'NW 10 mph');
await pa.fill(S('[data-frtt]'), '07:00'); await pa.fill(S('[data-frtv]'), '28'); await pa.click(S('[data-fract="addtemp"]'));
await pa.fill(S('[data-frtt]'), '13:00'); await pa.fill(S('[data-frtv]'), '41'); await pa.click(S('[data-fract="addtemp"]'));
await pa.click(S('[data-fract="addrow:crews"]'));
await setField(pa, '[data-frrow^="crews:"][data-frrow$=":who"]', 'Keystone Steel');
await setField(pa, '[data-frrow^="crews:"][data-frrow$=":n"]', '6');
await setField(pa, '[data-frrow^="crews:"][data-frrow$=":hours"]', '8');
await pa.click(S('[data-fract="addrow:work"]'));
await setField(pa, '[data-frrow^="work:"][data-frrow$=":what"]', 'Bolts checked at the splice');
await pa.selectOption(S('[data-frrowpin]'), it1);
await setField(pa, '[data-frd="safety"]', 'Toolbox talk on working at height.');
const two = await pa.evaluate(() => [['#7a8a6d', 1200, 900], ['#8a6d7a', 900, 1200]].map(([c, w, h]) => { const k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d');
  g.fillStyle = c; g.fillRect(0, 0, w, h); g.fillStyle = '#ddd'; g.fillRect(w / 4, h / 4, w / 2, h / 8); return k.toDataURL('image/png').split(',')[1]; }));
await pa.setInputFiles(S('[data-frphoto="day"]'), two.map((b64, k) => ({ name: 'deck-' + k + '.png', mimeType: 'image/png', buffer: Buffer.from(b64, 'base64') })));
await pa.waitForFunction(() => window.__a3dFieldReport.state().days[0].photos.length === 2, null, { timeout: 20000 }).catch(() => {});
await pa.click(S('[data-fract="sign"]'));
r = await R(pa); let d = r.days[0];
ck(d.photos.length === 2 && d.photos.map((p) => p.w + 'x' + p.hgt).join(',') === '1200x900,900x1200', 'two photos chosen at once are both added, in order (' + d.photos.map((p) => p.w + 'x' + p.hgt).join(', ') + ')');
ck(d && d.sky === 'Overcast' && d.wind === 'NW 10 mph' && d.temps.map((x) => x.time + ' ' + x.t).join(', ') === '07:00 28, 13:00 41', 'the day\'s weather with timed temperatures (' + (d && d.tu) + ')');
ck(d.crews.length === 1 && d.crews[0].who === 'Keystone Steel' && d.crews[0].n === 6 && d.crews[0].hours === 8, 'a crew with its workers and hours');
ck(d.work.length === 1 && d.work[0].item === it1 && /^Item #1 Crack at the bottom flange, Beam B1$/.test(d.work[0].where), 'work done, where: tied to the pin (' + d.work[0].where + ')');
ck(d.sign && d.sign.name === 'Ann (inspector)', 'signed by Ann');
const depth = await pa.evaluate(() => window.__a3dUndoDepth());
await pa.evaluate(() => window.__a3dRunCmd('undo'));
r = await R(pa);
ck(!r.days[0].sign && await pa.locator(S('[data-fract="sign"]')).count() === 1, 'Undo takes the signature back, and the panel shows it (undo depth ' + depth + ')');
await pa.click(S('[data-fract="sign"]'));
const csvFile = await download(pa, '[data-fract="csv"]');
const csv = fs.readFileSync(csvFile, 'utf8');
ck(/-daily-report-\d{4}-\d\d-\d\d\.csv$/.test(csvFile) && csv.includes('Daily report,Sky,Overcast') && csv.includes('Temperature at 07:00 (' + d.tu + '),28') && csv.includes('Keystone Steel'),
  'the CSV for the agency (' + path.basename(csvFile) + ', ' + csv.split('\n').length + ' lines' + (csv.includes('Temperature at 07:00 (' + d.tu + '),28') && csv.includes('Keystone Steel') && csv.includes('Daily report,Sky,Overcast') ? '' : ': ' + csv.split('\n').slice(0, 14).join(' / ')) + ')');

// 6. sent: a BCF 2.1 file, made before the tap (D1, D2)
await pa.click(S('[data-fract="tab:share"]'));
await pa.waitForSelector(S('[data-fract="download"]:not([disabled])'), { timeout: 20000 });
ck(/1 item, 4 images, /.test(await pa.textContent('#a3d-frp')), 'the file is ready before Send is pressed: ' + (await pa.textContent('#a3d-frp')).match(/1 item.*?\.bcfzip/)?.[0]);
const zipFile = await download(pa, '[data-fract="send"]');
const z = unzip(fs.readFileSync(zipFile)), names = Object.keys(z);
r = await R(pa); it = r.items[0];
ck(/-field-report-\d{4}-\d\d-\d\d\.bcfzip$/.test(zipFile), 'with no share sheet here, Send downloads ' + path.basename(zipFile));
ck(['bcf.version', 'project.bcfp', it1 + '/markup.bcf', it1 + '/viewpoint.bcfv', it1 + '/snapshot.png', it.photos[0].h + '.jpg', 'field-report.json'].every((n) => names.includes(n)),
  'its parts: ' + names.map((n) => n.replace(it1, '<topic>').replace(it.photos[0].h, '<photo>')).join(', '));
const mk = z[it1 + '/markup.bcf'].toString(), vp = z[it1 + '/viewpoint.bcfv'].toString();
ck(/TopicStatus="In progress"/.test(mk) && mk.includes('<Title>Crack at the bottom flange</Title>') && mk.includes('<Labels>SNBI element 107</Labels>') && /condition state 4 1\./.test(mk),
  'the topic carries the item, its element and condition states');
ck(vp.includes('<Component IfcGuid="' + B1 + '"/>') && /<StartPoint>.*<\/StartPoint><EndPoint>/.test(vp), 'the viewpoint selects B1 and marks the pin as a line of no length (D6)');
ck(z[it1 + '/snapshot.png'].subarray(1, 4).toString() === 'PNG' && z[it.photos[0].h + '.jpg'][0] === 0xff, 'the snapshot is a PNG, the photo a JPEG');

// ===== Bob, a touch screen the size of an iPad in landscape =====
const { page: pb } = await open('Bob (engineer)', { viewport: { width: 1180, height: 820 }, hasTouch: true });
await pb.evaluate(() => window.__a3dRunCmd('fieldreport'));
const bb = await pb.locator('#a3d-frp').boundingBox();
ck(bb.x + bb.width <= 1180 && bb.x > 590, 'on the tablet it stands at the right too (x ' + Math.round(bb.x) + ' to ' + Math.round(bb.x + bb.width) + ')');
await pb.click(S('[data-fract="tab:share"]'));
await pb.setInputFiles(S('[data-frrecv]'), zipFile);
await pb.waitForFunction(() => window.__a3dFieldReport.state().items.length === 1, null, { timeout: 20000 }).catch(() => {});
let rb = await R(pb);
ck(rb.items.length === 1 && rb.items[0].title === 'Crack at the bottom flange' && rb.items[0].pin.guid === B1, 'Bob receives the item, pinned to B1');
const wb = await pb.evaluate((id) => window.__a3dFieldReport.world(id), it1);
ck(near3(wb, w1, 1e-6), 'the pin is on the same point of B1 in Bob\'s copy of the model');
ck(rb.days.length === 1 && rb.days[0].sign && rb.edits.length === 1 && rb.struct && rb.struct.site && rb.struct.so, 'and the daily report, the site load and the stored results, from the file\'s sidecar');
await pb.click(S('[data-fract="tab:items"]'));
await pb.click(S('[data-fropen="' + it1 + '"]'));
await pb.waitForSelector(S('img[alt="Site photo"]'), { timeout: 10000 }).catch(() => {});
ck(await pb.locator(S('img[alt="Site photo"]')).count() === 1, 'the photo came with it');
// Ann and Bob change the title at the same time, neither seeing the other's
await pa.click(S('[data-fract="tab:items"]'));
await setField(pa, '[data-fri="title"]', 'Crack, 0.3 mm, bottom flange');
await pa.waitForTimeout(20);
await setField(pb, '[data-fri="title"]', 'Crack at the bottom flange near the splice');
await pb.selectOption(S('[data-fri="status"]'), 'Resolved');
await pb.fill(S('[data-frcomment]'), 'Checked against the drawings: within tolerance.'); await pb.click(S('[data-fract="comment"]'));
await pb.click(S('[data-fract="tab:share"]'));
await pb.waitForSelector(S('[data-fract="download"]:not([disabled])'), { timeout: 20000 });
const zipBob = await download(pb, '[data-fract="download"]');

// ===== Ann merges Bob's file (D3) =====
await pa.click(S('[data-fract="tab:share"]'));
await pa.setInputFiles(S('[data-frrecv]'), zipBob);
await pa.waitForFunction(() => { const r = window.__a3dFieldReport.state(); return r.merge && r.items[0].comments.length === 2; }, null, { timeout: 20000 }).catch(() => {});
r = await R(pa); it = r.items[0];
ck(it.title === 'Crack at the bottom flange near the splice' && it.status === 'Resolved' && it.comments.length === 2, 'the later change wins: Bob\'s title and status, both comments');
ck(r.merge && r.merge.conflicts.length === 1 && r.merge.conflicts[0].field === 'title' && r.merge.conflicts[0].lost === 'Crack, 0.3 mm, bottom flange',
  'Ann\'s title, changed without seeing Bob\'s, is listed, not lost (' + JSON.stringify(r.merge && r.merge.conflicts.map((c) => c.field + ': ' + c.lost)) + ')');
const shareText = await pa.textContent('#a3d-frp');
ck(shareText.includes('not kept: Crack, 0.3 mm, bottom flange') && shareText.includes('0 new, 1 changed'), 'the page lists it under Last received');
await pa.setInputFiles(S('[data-frrecv]'), zipBob);
await pa.waitForTimeout(800);
r = await R(pa);
ck(r.items.length === 1 && r.items[0].comments.length === 2 && r.merge.added + r.merge.changed === 0, 'the same file received twice changes nothing more');

// a BCF 3.0 file from another tool: a topic that selects Column C1 and gives no point
const g = 'b6f1c7a2-3d4e-4f50-8a1b-2c3d4e5f6a7b', vg = 'c7e2d8b3-4e5f-4061-9b2c-3d4e5f6a7b8c';
const foreign = zipDeflate([{ name: 'bcf.version', text: '<?xml version="1.0" encoding="UTF-8"?><Version VersionId="3.0"/>' },
  { name: g + '/markup.bcf', text: '<?xml version="1.0" encoding="UTF-8"?><Markup><Topic Guid="' + g + '" TopicType="Fault" TopicStatus="Open"><Title>Rebar exposed at the column base</Title>' +
    '<CreationDate>2026-12-20T10:00:00Z</CreationDate><CreationAuthor>pat@example.org</CreationAuthor><Comments><Comment Guid="' + vg.replace('c7', 'd8') + '"><Date>2026-12-20T10:05:00Z</Date>' +
    '<Author>pat@example.org</Author><Comment>Cover spalled.</Comment></Comment></Comments><Viewpoints><ViewPoint Guid="' + vg + '"><Viewpoint>' + vg + '.bcfv</Viewpoint></ViewPoint></Viewpoints></Topic></Markup>' },
  { name: g + '/' + vg + '.bcfv', text: '<?xml version="1.0" encoding="UTF-8"?><VisualizationInfo Guid="' + vg + '"><Components><Selection><Component IfcGuid="' + C1 + '"/></Selection>' +
    '<Visibility DefaultVisibility="true"/></Components><PerspectiveCamera><CameraViewPoint><X>-8</X><Y>-8</Y><Z>4</Z></CameraViewPoint><CameraDirection><X>1</X><Y>1</Y><Z>-0.3</Z></CameraDirection>' +
    '<CameraUpVector><X>0</X><Y>0</Y><Z>1</Z></CameraUpVector><FieldOfView>60</FieldOfView><AspectRatio>1.5</AspectRatio></PerspectiveCamera></VisualizationInfo>' }]);
fs.writeFileSync(path.join(tmp, 'other-tool.bcfzip'), foreign);
await pa.setInputFiles(S('[data-frrecv]'), path.join(tmp, 'other-tool.bcfzip'));
await pa.waitForFunction(() => window.__a3dFieldReport.state().items.length === 2, null, { timeout: 20000 }).catch(() => {});
r = await R(pa);
const it2 = r.items.find((x) => x.id === g);
const w2 = it2 ? await pa.evaluate((id) => window.__a3dFieldReport.world(id), g) : null;
ck(it2 && it2.title === 'Rebar exposed at the column base' && it2.kind === 'Issue' && it2.comments.length === 1 && it2.pin.guid === C1, 'another tool\'s BCF 3.0 topic comes in as an item on Column C1');
ck(near3(w2, [0, 1.75, 0], 0.01), 'with no point given, its pin is put on the column\'s centre (' + (w2 || []).map((v) => v.toFixed(3)).join(', ') + ')');
const route = await pa.evaluate(() => window.__a3dFieldReport.route('site.bcfzip'));
ck(route.includes('field') && route.includes('markup'), 'a BCF file opened from the app goes to the Field report or Markup, as chosen (' + route.join(', ') + ')');

// ===== the project file carries the report and its images to another browser =====
const env = JSON.parse(await pa.evaluate(() => window.__a3dProjectEnvelope()));
const fr = env.data && env.data.freport;
const i1 = r.items.find((x) => x.id === it1);
ck(fr && fr.items.length === 2 && fr.days.length === 1 && env.imgs && env.imgs[i1.photos[0].h] && env.imgs[i1.pin.snap] && fr.days[0].photos.every((p) => env.imgs[p.h]), 'the project file holds the report, its photos and its snapshot');
const { page: pc } = await open('Cy (owner)', { viewport: { width: 1366, height: 1024 } }, false);
await pc.evaluate((t) => window.__a3dImportProject(t, 'bridge.acad3d.json'), JSON.stringify(env));
await pc.waitForFunction(() => window.__a3dFieldReport.state().items.length === 2, null, { timeout: 20000 }).catch(() => {});
await pc.evaluate((id) => { window.__a3dRunCmd('fieldreport'); document.querySelector('#a3d-frp [data-fropen="' + id + '"]').click(); }, it1);
await pc.waitForSelector(S('img[alt="Site photo"]'), { timeout: 10000 }).catch(() => {});
ck((await R(pc)).items.length === 2 && await pc.locator(S('img[alt="Site photo"]')).count() === 1, 'opened in a fresh browser, the project shows the report and its photo');

// ===== a phone: the panel fits, and a pin is placed by touch =====
const { page: pp } = await open('Dee (site)', { ...devices['iPhone 13'] });
await pp.evaluate(() => window.__a3dRunCmd('fieldreport'));
const bp = await pp.locator('#a3d-frp').boundingBox();
const over = await pp.evaluate(() => { const e = document.querySelector('#a3d-frp'); return e.scrollWidth - e.clientWidth; });
ck(bp.x >= 0 && bp.x + bp.width <= 390 && over <= 1, 'on a phone the panel fits the screen (x ' + Math.round(bp.x) + ' to ' + Math.round(bp.x + bp.width) + ', ' + over + ' px over)');
await pp.evaluate(() => window.__a3dCamSet({ tx: 3, ty: 3.5, tz: 0, dist: 10, yaw: 0.5, pitch: 0.3 }));
await pp.tap(S('[data-fract="additem"]'));
const cvp = await pp.locator('#a3d-canvas').boundingBox();
await pp.touchscreen.tap(cvp.x + cvp.width / 2, cvp.y + cvp.height / 2);
await pp.waitForFunction(() => window.__a3dFieldReport.state().items.length === 1, null, { timeout: 10000 }).catch(() => {});
const rp = await R(pp);
ck(rp.items.length === 1 && rp.items[0].pin && rp.items[0].pin.guid === B1, 'a tap of a finger places the pin on B1 (' + (rp.items[0] && rp.items[0].pin ? rp.items[0].pin.name : 'no pin') + ')');

ck(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
ck(warns.length === 0, 'no field report warnings' + (warns.length ? ': ' + warns.join(' | ') : ''));
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(fail ? 1 : 0);
