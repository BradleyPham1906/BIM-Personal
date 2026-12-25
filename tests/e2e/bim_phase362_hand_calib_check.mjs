import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + srv.address().port;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let pass = 0, fail = 0;
const ck = (ok, msg) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const errs = [];
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
const page = await ctx.newPage();
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
// V362: the user's own hand, calibrated and fitted (docs/work-orders/v362/SPEC.md). No camera here: a synthetic hand is
// placed in front of the camera, turned, and fed as MediaPipe's answer would be (its image points and its world points).
const W8 = (ms) => page.waitForTimeout(ms);
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__a3dEnter && window.__a3dHands && window.__a3dProjectEnvelope, null, { timeout: 60000 });
await page.evaluate(() => {
  localStorage.removeItem('acad3dHandsV1');
  const KN = { 5: [0.025, 0.085], 9: [0.005, 0.090], 13: [-0.013, 0.085], 17: [-0.030, 0.075] };
  const PH = { 5: [0.040, 0.024, 0.020], 9: [0.044, 0.028, 0.022], 13: [0.041, 0.027, 0.022], 17: [0.032, 0.020, 0.019] };
  const hand = (curl) => { const p = []; p[0] = [0, 0, 0];
    p[1] = [0.020, 0.025, -0.005]; p[2] = [0.045, 0.050, -0.010]; p[3] = [0.060, 0.075, -0.012]; p[4] = [0.070, 0.095, -0.012];
    for (const k of [5, 9, 13, 17]) { let x = KN[k][0], y = KN[k][1], z = 0, a = 0; p[k] = [x, y, z];
      for (let s = 0; s < 3; s++) { a += curl; y += PH[k][s] * Math.cos(a); z -= PH[k][s] * Math.sin(a); p[k + s + 1] = [x, y, z]; } }
    return p; };
  window.__hand = hand(0.15);
  // the hand at depth z, turned deg about its long axis; pinch: the thumb tip on the index tip
  window.__mk = (deg, z, pinch, side) => {
    const t = deg * Math.PI / 180, f = window.__a3dHands.focal(), s = window.__hand.map((q) => q.slice());
    if (pinch) s[4] = [s[8][0] + 0.004, s[8][1], s[8][2]];
    const P = s.map((q) => { const x = q[0], y = q[1] - 0.045, zz = q[2];   /* the user's left hand, its palm to the camera: MediaPipe's 'right' (V372 D1; it was turned 180 degrees, palm to the user) */
      return [Math.cos(t) * x + Math.sin(t) * zz, y, -Math.sin(t) * x + Math.cos(t) * zz + z]; });
    const m = [0, 0, 0]; for (const k of [0, 5, 9, 13, 17]) for (let i = 0; i < 3; i++) m[i] += P[k][i] / 5;
    return { hand: side || 'right', score: 0.95, img: P.map((q) => [0.5 + f * q[0] / q[2] / 640, 0.5 - f * q[1] / q[2] / 480]),
      wld: P.map((q) => [q[0] - m[0], -(q[1] - m[1]), q[2] - m[2]]), zTrue: m[2] };
  };
  window.__t = 1000;
  window.__feed = (hands, n) => { let r; for (let i = 0; i < (n || 12); i++) { window.__t += 33; r = window.__a3dHands.feed(hands, window.__t); } return r; };
  window.__a3dEnter(); window.__a3dTestSetObjs([]); window.__a3dRunCmd('3d');
});
await W8(300);
await page.evaluate(() => window.__a3dHands.start());
await page.waitForFunction(() => window.__a3dHands.physics().world, null, { timeout: 60000 });

// 1. the depth while the hand turns: from all 21 points, not the knuckle span (research E1, E3)
const turns = await page.evaluate(() => [0, 30, 60, 85].map((d) => { const h = window.__mk(d, 0.45); const st = window.__feed([h], 20); return { d, z: st.right.z, zTrue: h.zTrue }; }));
ck(turns.every((r) => Math.abs(r.z - r.zTrue) < 0.02), 'the depth stays within 2 cm while the hand turns 0 to 85 degrees (' +
  turns.map((r) => r.d + ': ' + (r.z - r.zTrue).toFixed(3)).join(', ') + '; the span rule was 0.3 to 1 m off at 60 to 85)');
// 2. the bones keep their length while it turns
const lens = await page.evaluate(() => [0, 40, 80].map((d) => { window.__feed([window.__mk(d, 0.45)], 20); const j = window.__a3dHands.joints('right');
  return Math.hypot(j[7][0] - j[6][0], j[7][1] - j[6][1], j[7][2] - j[6][2]); }));
const spread = (Math.max(...lens) - Math.min(...lens)) / Math.min(...lens);
ck(spread < 0.02, 'the index proximal bone keeps its length while the hand turns (spread ' + (spread * 100).toFixed(2) + ' percent)');
// 3. the label stays with the tracked hand when MediaPipe changes its mind, and the user's own hand is named
const lab = await page.evaluate(() => { window.__feed([window.__mk(0, 0.45, false, 'right')], 5); const st = window.__feed([window.__mk(5, 0.45, false, 'left')], 1);
  return { right: !!st.right, left: !!st.left, user: st.right && st.right.user }; });
ck(lab.right && !lab.left && lab.user === 'left', 'MediaPipe calls the tracked hand the other side for a frame: it keeps its side; the mirrored frame\'s right is the user\'s left (' + JSON.stringify(lab) + ')');

// 4. how the hand looks: see-through with an outline (the default), solid, fingertips, hidden
await page.waitForFunction(() => window.__a3dHands.bones('right') === 25, null, { timeout: 30000 });
await page.evaluate(() => window.__feed([window.__mk(20, 0.45)], 5)); await W8(80);
let lk = await page.evaluate(() => window.__a3dHands.look('right'));
ck(lk.look === 'clear' && lk.mesh && Math.abs(lk.meshOpacity - 0.35) < 1e-6 && lk.line && !lk.tips, 'the default look: a see-through hand with an outline (' + JSON.stringify(lk) + ')');
await page.screenshot({ path: path.join(process.env.OUT || '.', 'v362_clear.png') });
// V372 C-09: the panel shrinks itself once a hand has been tracked for 2 s, and Look and the rest are under Settings,
// so open both as a user would
const openSettings = async () => {
  if (await page.evaluate(() => document.querySelector('.a3d-hands').classList.contains('min'))) await page.click('.a3d-hands [data-hv="min"]');
  if (await page.getAttribute('.a3d-hands [data-hv="set"]', 'aria-expanded') !== 'true') await page.click('.a3d-hands [data-hv="set"]');
};
await openSettings();
const pick = async (v) => { await page.selectOption('.a3d-hands [data-hv="look"]', v); await page.evaluate(() => window.__feed([window.__mk(20, 0.45)], 2)); await W8(80);
  return page.evaluate(() => window.__a3dHands.look('right')); };
lk = await pick('solid'); ck(lk.mesh && lk.meshOpacity === 1 && !lk.line && !lk.tips, 'Solid: an opaque hand, no outline');
lk = await pick('tips'); ck(!lk.root && lk.tips, 'Fingertips: five dots, no hand');
await page.screenshot({ path: path.join(process.env.OUT || '.', 'v362_tips.png') });
lk = await pick('hidden'); ck(!lk.root && !lk.tips, 'Hidden: nothing drawn');
lk = await pick('clear');
ck(await page.evaluate(() => window.__a3dHands.calib().look) === 'clear', 'the look is kept in this browser');
// 5. a pinch brightens the outline
await page.evaluate(() => window.__feed([window.__mk(20, 0.45, true)], 8)); await W8(80);
lk = await page.evaluate(() => window.__a3dHands.look('right'));
ck(Math.abs(lk.lineOpacity - 0.95) < 1e-6, 'a pinch brightens the outline (' + lk.lineOpacity + ')');
// 6. a hand the tracker stops updating fades out, never frozen
await page.evaluate(() => window.__feed([window.__mk(20, 0.45)], 4)); await W8(60);
const fadeA = await page.evaluate(() => window.__a3dHands.look('right').root);
await W8(650);
const fadeB = await page.evaluate(() => window.__a3dHands.look('right').root);
ck(fadeA && !fadeB, 'a hand with no new frame fades out within half a second (' + fadeA + ' then ' + fadeB + ')');

// 7. Calibrate: asked first, then the hold and the half turn, the profile kept
await openSettings();
await page.click('.a3d-hands [data-hv="cal"]');
const ask = await page.evaluate(() => ({ st: window.__a3dHands.calibState().st, shown: !document.querySelector('.a3d-hands-ask').hidden }));
ck(ask.st === 'consent' && ask.shown, 'the first Calibrate asks before measuring (' + JSON.stringify(ask) + ')');
await page.click('.a3d-hands [data-hv="yes"]');
await page.evaluate(async () => {
  const step = (d) => { window.__t += 33; window.__a3dHands.feed([window.__mk(d, 0.4)], window.__t); };
  const t0 = performance.now();
  while (performance.now() - t0 < 1700) { step(0); await new Promise((r) => setTimeout(r, 30)); }
  for (let d = 0; d <= 165 && window.__a3dHands.calibState().st; d += 4) { step(d); await new Promise((r) => setTimeout(r, 40)); }
});
await page.waitForFunction(() => !window.__a3dHands.calibState().st, null, { timeout: 10000 });
const prof = await page.evaluate(() => window.__a3dHands.calib());
const lenTrue = Math.hypot(0.005, 0.090) + 0.044 + 0.028 + 0.022;
ck(prof.hand && prof.consent && Math.abs(prof.hand.len - lenTrue) / lenTrue < 0.05, 'calibrated: the hand\'s length ' + (prof.hand ? (prof.hand.len * 1000).toFixed(1) : '-') +
  ' mm against ' + (lenTrue * 1000).toFixed(1) + ' mm, ' + (prof.hand && prof.hand.frames) + ' frames, a ' + (prof.hand && prof.hand.turn) + ' degree turn');
const fitted = await page.evaluate(() => window.__feed([window.__mk(30, 0.4)], 40).right);   /* a second and more: the smoothing settles after the turn */
ck(fitted.fitted === true && Math.abs(fitted.z - 0.4) < 0.03, 'the tracked hand now uses the calibrated bones, its depth ' + fitted.z.toFixed(3) + ' m at 0.4');
// 8. a typed hand length sets the size at once
await openSettings();
await page.fill('.a3d-hands [data-hv="len"]', '20');
await page.dispatchEvent('.a3d-hands [data-hv="len"]', 'change');
const typed = await page.evaluate(() => window.__a3dHands.calib());
ck(Math.abs(typed.len - 0.2) < 1e-9 && Math.abs(typed.hand.len - 0.2) < 1e-9 && typed.hand.k > prof.hand.k, 'a typed length of 20 cm sets the hand\'s size (k ' + prof.hand.k.toFixed(3) + ' to ' + typed.hand.k.toFixed(3) + ')');
// 9. Save my hand with this project: in the project's file only when chosen
const env0 = await page.evaluate(() => !!JSON.parse(window.__a3dProjectEnvelope()).hand);
await page.check('.a3d-hands [data-hv="prj"]');
const env1 = await page.evaluate(() => JSON.parse(window.__a3dProjectEnvelope()).hand);
await page.uncheck('.a3d-hands [data-hv="prj"]');
const env2 = await page.evaluate(() => !!JSON.parse(window.__a3dProjectEnvelope()).hand);
ck(!env0 && env1 && env1.bones.length === 20 && !env2, 'the project file carries the hand only while Save my hand with this project is on');
// 10. Forget my hand
await page.click('.a3d-hands [data-hv="forget"]');
const gone = await page.evaluate(() => ({ s: window.__a3dHands.calib(), raw: localStorage.getItem('acad3dHandsV1') }));
ck(!gone.s.hand && !gone.s.consent && !gone.s.len && gone.s.withProjects.length === 0, 'Forget my hand removes the hand, the length, the answer and the projects (' + gone.raw + ')');
// 11. a project file's hand is used where this browser has none
const used = await page.evaluate((h) => { window.__a3dImportProject(JSON.stringify({ app: 'acad3d-project', formatVersion: 2, data: { objs: [] }, hand: h }), 'with-hand.acad3d.json');
  return window.__a3dHands.calib().hand; }, env1);
ck(used && used.fromProject && Math.abs(used.len - env1.len) < 1e-9, 'opening a project saved with a hand uses it on a browser with none');
// the phone: the panel fits a narrow view
await page.setViewportSize({ width: 390, height: 844 }); await W8(300);
const fits = await page.evaluate(() => { const p = document.querySelector('.a3d-hands').getBoundingClientRect(); return p.right <= window.innerWidth + 1 && p.left >= -1; });
ck(fits, 'the panel fits a phone-width view');
await page.screenshot({ path: path.join(process.env.OUT || '.', 'v362_phone.png') });
ck(errs.length === 0, 'no page errors (' + errs.join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
