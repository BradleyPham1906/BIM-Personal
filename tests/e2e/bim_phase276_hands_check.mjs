import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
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
// V276: the input layer and the simulated hand (docs/work-orders/v276/SPEC.md). No camera here: the tracker's answers
// are made below and fed as MediaPipe's would be; MediaPipe itself runs once on a blank frame from runtime/.
const W8 = (ms) => page.waitForTimeout(ms);
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__a3dEnter && window.__a3dHands && window.__a3dCurvedWall, null, { timeout: 60000 });
await page.evaluate(() => {
  // the user's right hand, which MediaPipe calls 'left' in the app's mirrored picture (V362 H7, V372 E4): MediaPipe's
  // world points (metres, x right, y down, z away), the fingers up, the thumb toward -x, the palm to the camera
  const P = [[0,0,0],[-0.03,-0.02,0],[-0.045,-0.04,0],[-0.055,-0.06,0],[-0.06,-0.08,0],[-0.025,-0.09,0],[-0.026,-0.13,0],[-0.027,-0.155,0],[-0.028,-0.175,0],
    [0,-0.092,0],[0,-0.135,0],[0,-0.162,0],[0,-0.184,0],[0.022,-0.088,0],[0.023,-0.128,0],[0.024,-0.152,0],[0.025,-0.172,0],[0.042,-0.08,0],[0.044,-0.11,0],[0.045,-0.128,0],[0.046,-0.145,0]];
  // a hand with its middle at image (cx, cy), depth z metres, focal f px; pinch: the thumb tip on the index tip; flip: palm to the user
  window.__mk = (side, cx, cy, z, pinch, flip) => {
    // V372 D1: the label matches the geometry, as MediaPipe's does: 'right' is P mirrored across x (the user's left hand).
    // Turned 180 degrees about up (the palm to the user), x changes sign and the fingertips curl away from the camera.
    let w = P.map((p) => [(side === 'right') !== !!flip ? -p[0] : p[0], p[1], 0]);
    w = w.map((p, i) => [p[0], p[1], (i % 4 === 0 && i ? (flip ? 0.012 : -0.012) : 0)]);   // the fingertips a little toward the palm's side
    if (pinch) w[4] = [w[8][0] + 0.004, w[8][1], w[8][2]];
    const f = window.__a3dHands.focal(), m = [0, 5, 9, 13, 17].reduce((a, i) => [a[0] + w[i][0] / 5, a[1] + w[i][1] / 5], [0, 0]);
    const img = w.map((p) => [cx + (p[0] - m[0]) * f / z / 640, cy + (p[1] - m[1]) * f / z / 480]);
    return { hand: side, img, wld: w };
  };
  window.__t = 1000;
  window.__feed = (hands, n) => { let r; for (let i = 0; i < (n || 12); i++) { window.__t += 33; r = window.__a3dHands.feed(hands, window.__t); } return r; };
});
const ids = await page.evaluate(() => {
  window.__a3dEnter(); window.__a3dTestSetObjs([]); window.__a3dRunCmd('3d');
  const a = window.__a3dCurvedWall([[-3, 0], [3, 0]], [0], 0.3, 3, 'center', false);
  window.__a3dSelectFor([]);
  window.__a3dRunCmd('zoomextents');
  return { a };
});
await W8(300);
// HANDS is a command
const started = await page.evaluate(() => window.__a3dHands.start());
await page.waitForFunction(() => window.__a3dHands.physics().world, null, { timeout: 60000 });
ck(started === true, 'hands start: three.js and Jolt loaded from runtime/ (' + JSON.stringify(await page.evaluate(() => window.__a3dHands.physics())) + ')');
// MediaPipe from runtime/: a worker, a delegate, one blank frame answered with no hands
const tr = await page.evaluate(() => window.__a3dHands.tracker());
ck(tr.mode === 'worker' && (tr.delegate === 'GPU' || tr.delegate === 'CPU'), 'MediaPipe runs from runtime/ in a worker (' + JSON.stringify(tr) + ')');
const bl = await page.evaluate(() => window.__a3dHands.blank());
ck(bl.answered && bl.hands === 0, 'a blank frame: answered, no hands (' + JSON.stringify(bl) + ')');
// an open right hand: the skeleton in the model at the view's focus, the skinned hand drawn
let st = await page.evaluate(() => window.__feed([window.__mk('right', 0.5, 0.5, 0.45, false, false)]));
ck(st.right && !st.right.pinch && !st.right.palm, 'an open hand, palm to the camera: no pinch (' + JSON.stringify({ z: st.right && st.right.z, palm: st.right && st.right.palm }) + ')');
ck(Math.abs(st.right.z - 0.45) < 0.01, 'its depth from its span: ' + st.right.z.toFixed(3) + ' m');
await page.waitForFunction(() => window.__a3dHands.bones('right') === 25, null, { timeout: 30000 });
await W8(200);
ck(await page.evaluate(() => window.__a3dHands.visible('right')), 'the generic right hand loaded from runtime/webxr-hands, 25 bones, drawn');
const near = await page.evaluate(() => window.__a3dHands.joints('right').length);
ck(near === 25, 'the skeleton has WebXR\'s 25 joints');
await page.screenshot({ path: '/tmp/claude-0/s/898102060378/scratchpad/v276_hand.png' });
// the physics hand: 24 capsules
ck((await page.evaluate(() => window.__a3dHands.physics())).right === 24, 'the physics hand: a capsule on each of the 24 bones');
// palm to the user: a pinch never counts
st = await page.evaluate(() => window.__feed([window.__mk('right', 0.5, 0.5, 0.45, true, true)]));
ck(st.right.palm && !st.right.pinch, 'palm to the user: the tips together do not pinch (' + JSON.stringify({ palm: st.right.palm, d: st.right.d }) + ')');
// the pinch as a click: aimed at the wall's middle on the screen
await page.evaluate(() => { window.__ev = []; const cv = document.getElementById('a3d-canvas'); ['mousedown', 'mouseup', 'click'].forEach((t) => cv.addEventListener(t, (e) => window.__ev.push([t, e.clientX, e.clientY]))); });
await page.evaluate(() => { window.__aim = (id) => {
  const want = window.__a3dExplode.at(id);
  let cx = 0.5, cy = 0.5, s;
  for (let k = 0; k < 6; k++) {
    window.__feed([window.__mk('right', cx, cy, 0.45, false, false)], 20);
    s = window.__a3dHands.screen('right');
    window.__feed([window.__mk('right', cx + 0.02, cy + 0.02, 0.45, false, false)], 20);
    const s2 = window.__a3dHands.screen('right');
    cx += (want[0] - s[0]) * 0.02 / (s2[0] - s[0]); cy += (want[1] - s[1]) * 0.02 / (s2[1] - s[1]);
  }
  window.__feed([window.__mk('right', cx, cy, 0.45, false, false)], 20);
  return { want: want.slice(0, 2), got: window.__a3dHands.screen('right'), cx, cy };
}; });
const aim = await page.evaluate((id) => window.__aim(id), ids.a);
await page.evaluate(() => { window.__a3dHands.clear(); window.__ev.length = 0; });
await page.evaluate((a) => { window.__feed([window.__mk('right', a.cx, a.cy, 0.45, true, false)], 20); window.__feed([window.__mk('right', a.cx, a.cy, 0.45, false, false)], 20); }, aim);
const log = await page.evaluate(() => window.__a3dHands.log().filter((e) => e.src === 'hand').map((e) => e.type));
const ev = await page.evaluate(() => window.__ev.map((e) => e[0]));
ck(log.join() === 'press,release,click', 'a pinch and release: press, release, click through the one pointer (' + log + ')');
ck(ev.join() === 'mousedown,mouseup,click', 'the canvas gets the mouse\'s own events (' + ev + ')');
const anySel = JSON.stringify(await page.evaluate(() => window.__a3dHands.sel()));
ck(anySel.indexOf(ids.a) >= 0, 'the pinch selected the wall it was aimed at (' + anySel.slice(0, 120) + ', aimed ' + JSON.stringify(aim.want.map(Math.round)) + ' got ' + JSON.stringify(aim.got.map(Math.round)) + ')');
// the mouse goes through the same pointer
await page.evaluate(() => window.__a3dHands.clear());
const box = await page.evaluate(() => { const r = document.getElementById('a3d-canvas').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
await page.mouse.move(box[0] + 40, box[1] + 40); await page.mouse.down(); await page.mouse.move(box[0] + 90, box[1] + 60, { steps: 3 }); await page.mouse.up();
const mlog = await page.evaluate(() => window.__a3dHands.log().filter((e) => e.src === 'mouse').map((e) => e.type));
ck(mlog[0] === 'press' && mlog.indexOf('dragstart') > 0 && mlog[mlog.length - 1] === 'dragend', 'the mouse through the same pointer: press, drag, release (' + mlog + ')');
// the physics: Move by hand, a pinch on the selected wall picks it up, the hand carries it, it falls back down
await page.evaluate((id) => { window.__feed([], 1); window.__a3dSelectFor([id]); window.__a3dHands.movable(true); }, ids.a);
await W8(1200);
const pos0 = await page.evaluate((id) => window.__a3dExplode.pos(id), ids.a);
const aim2 = await page.evaluate((id) => window.__aim(id), ids.a);
const grab = await page.evaluate((a) => {
  window.__feed([window.__mk('right', a.cx, a.cy, 0.45, false, false)], 10);
  window.__feed([window.__mk('right', a.cx, a.cy, 0.45, true, false)], 10);
  const h = window.__a3dHands.physics().holding.slice();
  window.__feed([window.__mk('right', a.cx + 0.08, a.cy - 0.05, 0.45, true, false)], 30);
  return h;
}, aim2);
const pos1 = await page.evaluate((id) => window.__a3dExplode.pos(id), ids.a);
ck(grab.indexOf('right') >= 0, 'with Move by hand on, a pinch on the selected wall picks it up (' + JSON.stringify(grab) + ')');
ck(pos1 !== pos0, 'the hand carried the wall');
await page.evaluate((a) => { window.__feed([window.__mk('right', a.cx + 0.08, a.cy - 0.05, 0.45, false, false)], 5); }, aim2);
await page.evaluate(async () => { for (let i = 0; i < 400 && window.__a3dHands.physics().falling; i++) { window.__feed([], 1); await new Promise((r) => setTimeout(r, 16)); } });
const pos2 = JSON.parse(await page.evaluate((id) => window.__a3dExplode.pos(id), ids.a)).pos || [0, 0, 0];
ck(Math.abs(pos2[1]) < 0.05, 'let go, the wall fell back onto the ground (y ' + pos2[1].toFixed(3) + ')');
// V372, the owner, 2026-12-25: "Drop on release". It kept the hand's speed and the hand's capsules shoved it: 167.76 m
const p1 = JSON.parse(pos1).pos || [0, 0, 0], settled = await page.evaluate(() => window.__a3dHands.physics().falling === 0);
const drift = Math.hypot(pos2[0] - p1[0], pos2[2] - p1[2]);
ck(settled && drift < 0.3, 'and it dropped where it was let go, not thrown (' + drift.toFixed(3) + ' m from there, settled ' + settled + ')');
await page.evaluate(() => window.__a3dRunCmd('undo'));
const pos3 = await page.evaluate((id) => window.__a3dExplode.pos(id), ids.a);
ck(pos3 === pos0, 'the whole move is one undo step');
// two hands pinching: apart scales the view, the model turns with the bar
await page.evaluate(() => window.__feed([], 1));
await W8(400);
await page.evaluate(() => window.__feed([], 1));
const two = await page.evaluate(() => {
  window.__feed([window.__mk('left', 0.4, 0.5, 0.45, true, false), window.__mk('right', 0.6, 0.5, 0.45, true, false)], 20);
  const before = window.__a3dHands.camera();
  window.__feed([window.__mk('left', 0.3, 0.5, 0.45, true, false), window.__mk('right', 0.7, 0.5, 0.45, true, false)], 30);
  return { before, after: window.__a3dHands.camera(), log: window.__a3dHands.log().filter((e) => e.src === 'hands').map((e) => e.type).slice(0, 2) };
});
ck(two.before && two.after && two.after.dist < two.before.dist * 0.75, 'two hands pinching and moving apart bring the model closer (' + JSON.stringify(two) + ')');
// the calibration is V362's (its own check calibrates a turning hand); since V362 the first one asks first, and Cancel keeps nothing
const cal = await page.evaluate(async () => {
  document.querySelector('.a3d-hands [data-hv="cal"]').click();
  await new Promise((r) => setTimeout(r, 100));
  const ask = !document.querySelector('.a3d-hands .a3d-hands-ask').hidden;
  document.querySelector('.a3d-hands [data-hv="no"]').click();
  await new Promise((r) => setTimeout(r, 100));
  return { ask, hand: window.__a3dHands.calib().hand, st: window.__a3dHands.calibState().st };
});
ck(cal.ask && !cal.hand && cal.st !== 'consent', 'Calibrate asks before the first calibration, and Cancel keeps nothing (' + JSON.stringify(cal) + ')');
// the panel fits and Off stops everything
for (const [w, h] of [[390, 844], [820, 1180], [1600, 900]]) {
  await page.setViewportSize({ width: w, height: h }); await W8(300);
  const r = await page.evaluate(() => { const b = document.querySelector('.a3d-hands').getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, W: innerWidth, H: innerHeight }; });
  ck(r.l >= 0 && r.r <= r.W && r.t >= 0 && r.b <= r.H, 'the hands panel fits at ' + w + 'x' + h + ' (' + JSON.stringify(r) + ')');
}
const off = await page.evaluate(() => window.__a3dHands.stop());
ck(off === false && !(await page.evaluate(() => window.__a3dHands.physics().world)), 'Off stops the tracker and frees the physics');
ck(errs.length === 0, 'no page errors (' + errs.join(' | ') + ')');
console.log(pass + '/' + (pass + fail) + ' passed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
