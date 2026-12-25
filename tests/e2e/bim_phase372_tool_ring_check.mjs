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
const OUT = process.env.OUT || '.';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let pass = 0, fail = 0;
const ck = (ok, msg) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); };
const errs = [];
const ctx = await browser.newContext({ viewport: { width: 1600, height: 900 } });
const page = await ctx.newPage();
page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
// V372: the tool ring (docs/work-orders/v372/SPEC.md). No camera here: a synthetic hand (the user's left, palm to the
// camera, which MediaPipe calls 'right') is fed as MediaPipe's answer would be, its image points and its world points.
const W8 = (ms) => page.waitForTimeout(ms);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
await page.goto(base + '/canvas_v10.html');
await page.waitForFunction(() => window.__a3dEnter && window.__a3dHands && window.__a3dRing, null, { timeout: 60000 });
await page.evaluate(() => {
  localStorage.removeItem('acad3dHandsV1');
  const KN = { 5: [0.025, 0.085], 9: [0.005, 0.090], 13: [-0.013, 0.085], 17: [-0.030, 0.075] };
  const PH = { 5: [0.040, 0.024, 0.020], 9: [0.044, 0.028, 0.022], 13: [0.041, 0.027, 0.022], 17: [0.032, 0.020, 0.019] };
  const hand = (curl) => { const p = []; p[0] = [0, 0, 0];
    p[1] = [0.020, 0.025, -0.005]; p[2] = [0.045, 0.050, -0.010]; p[3] = [0.060, 0.075, -0.012]; p[4] = [0.070, 0.095, -0.012];
    for (const k of [5, 9, 13, 17]) { let x = KN[k][0], y = KN[k][1], z = 0, a = 0; p[k] = [x, y, z];
      for (let s = 0; s < 3; s++) { a += curl; y += PH[k][s] * Math.cos(a); z -= PH[k][s] * Math.sin(a); p[k + s + 1] = [x, y, z]; } }
    return p; };
  // o: x, y (metres across and up from the picture's middle), z (depth), curl (each finger joint, radians: 1.35 a fist),
  // pinch (the thumb tip on the index tip), deg (turned about the hand's long axis)
  window.__mk = (o) => {
    o = o || {};
    const s = hand(o.curl == null ? 0.08 : o.curl).map((q) => q.slice()), t = (o.deg || 0) * Math.PI / 180, f = window.__a3dHands.focal(), z = o.z || 0.45;
    if (o.pinch) s[4] = [s[8][0] + 0.004, s[8][1], s[8][2]];
    const P = s.map((q) => { const x = q[0], y = q[1] - 0.045, zz = q[2];
      return [Math.cos(t) * x + Math.sin(t) * zz + (o.x || 0), y + (o.y || 0), -Math.sin(t) * x + Math.cos(t) * zz + z]; });
    const m = [0, 0, 0]; for (const k of [0, 5, 9, 13, 17]) for (let i = 0; i < 3; i++) m[i] += P[k][i] / 5;
    return { hand: o.side || 'right', score: 0.95, img: P.map((q) => [0.5 + f * q[0] / q[2] / 640, 0.5 - f * q[1] / q[2] / 480]),
      wld: P.map((q) => [q[0] - m[0], -(q[1] - m[1]), q[2] - m[2]]) };
  };
  window.__t = 1000;
  window.__feed = (hands, n) => { let r; for (let i = 0; i < (n || 12); i++) { window.__t += 33; r = window.__a3dHands.feed(hands, window.__t); } return r; };
  window.__a3dEnter(); window.__a3dTestSetObjs([]); window.__a3dRunCmd('3d');
});
await W8(300);
await page.evaluate(() => window.__a3dHands.start());
await page.waitForFunction(() => window.__a3dHands.physics().world, null, { timeout: 60000 });

// 1. the gesture: a fist, its thumb on the index (a pinch in a closed hand, E5), opened flat toward the screen and held
await page.evaluate(() => { window.__ev = []; const cv = document.getElementById('a3d-canvas');
  ['mousedown', 'mouseup', 'click'].forEach((t) => cv.addEventListener(t, () => window.__ev.push(t))); });
const g = await page.evaluate(() => {
  window.__feed([window.__mk({})], 30);
  const alone = window.__a3dRing.state().open;
  window.__a3dHands.clear(); window.__ev.length = 0;
  const fist = window.__feed([window.__mk({ curl: 1.35, pinch: true })], 10).right;
  let opened = -1, form = null; const prog = [];
  for (let i = 0; i < 40 && opened < 0; i++) {
    window.__feed([window.__mk({})], 1);
    const s = window.__a3dRing.state(); prog.push(s.prog.right);
    if (i === 12) { const f = document.querySelector('.a3d-ringform'); form = !!(f && !f.hidden); }
    if (s.open) opened = i;
  }
  return { alone, fist: { closed: fist.closed, pinch: fist.pinch, open: fist.open }, opened, form, prog, st: window.__a3dRing.state(),
    log: window.__a3dHands.log().filter((e) => e.src === 'hand').map((e) => e.type), ev: window.__ev.slice() };
});
ck(!g.alone, 'an open palm held toward the screen with no fist before it does not open the ring');
ck(g.fist.closed && g.fist.pinch && !g.fist.open, 'the fist reads closed, and its thumb on the index reads as a pinch (E5: ' + JSON.stringify(g.fist) + ')');
ck(g.opened >= 24 && g.opened <= 28, 'opened flat toward the screen and held, the ring opens at 0.8 s (frame ' + g.opened + ' at 33 ms)');
ck(g.st.by === 'gesture' && g.st.side === 'right', 'by the gesture, for that hand (' + g.st.by + ', ' + g.st.side + ')');
ck(g.form && g.prog.some((p) => p > 0.3 && p < 0.9), 'the outline shows and grows while the gesture is held');
ck(g.log.indexOf('press') < 0 && g.log.indexOf('click') < 0 && g.ev.length === 0, 'the fist\'s pinch pressed nothing: no press, no click (' + g.log + '; ' + g.ev + ')');
ck(same(g.st.slots, ['select', 's:rect', 's:line', 's:circle', 'm:del', 'bim:dim', 'undo', 'pan']), 'with no tool running, the eight of D7 (' + g.st.slots + ')');
const geo = await page.evaluate(() => { const r = document.getElementById('a3d-canvas').getBoundingClientRect(); return { w: r.width, h: r.height }; });
ck(g.st.R >= 120 && g.st.R <= 0.4 * Math.min(geo.w, geo.h) + 1e-6, 'its radius is within 120 px and 0.4 of the view (' + Math.round(g.st.R) + ' px)');
// 2. the palm moved right lights Line; a pinch let go runs it
const pick = await page.evaluate(() => {
  window.__feed([window.__mk({ x: 0.09 })], 30);
  const s = window.__a3dRing.state(), b = document.querySelector('.a3d-ringb.lit');
  return { lit: s.lit, id: s.lit >= 0 ? s.slots[s.lit] : null, dom: b ? b.getAttribute('data-id') : null, open: s.open };
});
ck(pick.open && pick.id === 's:line' && pick.dom === 's:line', 'the palm moved right lights Line, on the screen too (' + JSON.stringify(pick) + ')');
const ran = await page.evaluate(() => {
  window.__ev.length = 0;
  window.__feed([window.__mk({ x: 0.09, pinch: true })], 8);
  const mid = window.__a3dRing.state().open;
  window.__feed([window.__mk({ x: 0.09 })], 8);
  const s = window.__a3dRing.state(), st = window.__a3dState();
  return { mid, open: s.open, last: s.log[s.log.length - 1], tool: st.sk ? st.sk.tool : null, ev: window.__ev.slice() };
});
ck(ran.mid && !ran.open && ran.last.what === 's:line by pinch', 'pinching keeps the ring; letting go runs the lit tool and closes it (' + JSON.stringify(ran.last) + ')');
ck(ran.tool === 'line', 'the Line tool is running (' + ran.tool + ')');
ck(ran.ev.indexOf('mousedown') < 0 && ran.ev.indexOf('click') < 0, 'the pinch that chose did not also click the drawing (' + ran.ev + ')');
// 3. with a tool running the key opens its options, around the hand in view; Escape closes the ring, not the command
await page.keyboard.press('Backquote');
const opt = await page.evaluate(() => window.__a3dRing.state());
ck(opt.open && opt.by === 'key' && opt.side === 'right', 'the key opens the ring around the hand in view (' + opt.by + ', ' + opt.side + ')');
ck(same(opt.slots, ['finish', null, null, null, 'cancel', null, null, null]), 'Line running with no point yet: Finish and Cancel (' + opt.slots + ')');
await page.keyboard.press('Escape');
const esc = await page.evaluate(() => ({ open: window.__a3dRing.state().open, sk: window.__a3dState().sk }));
ck(!esc.open && esc.sk && esc.sk.tool === 'line', 'Escape closes the ring and only the ring: Line still runs');
await page.keyboard.press('Escape');
// 4. a gesture's ring closes when the palm turns away; closing runs nothing
const turned = await page.evaluate(() => {
  window.__feed([window.__mk({ curl: 1.35 })], 8); window.__feed([window.__mk({})], 30);
  const a = window.__a3dRing.state().open;
  window.__feed([window.__mk({ deg: 80 })], 12);
  const s = window.__a3dRing.state();
  return { a, open: s.open, last: s.log[s.log.length - 1], runs: s.log.filter((e) => e.type === 'run').length, sk: window.__a3dState().sk };
});
ck(turned.a && !turned.open && turned.last.what === 'turned' && !turned.sk, 'the palm turned 80 degrees from the screen closes it, running nothing (' + JSON.stringify(turned.last) + ')');
await page.evaluate(() => window.__feed([window.__mk({})], 10));
// 5. the gesture off: the same motion opens nothing
await page.evaluate(() => document.querySelector('.a3d-hands [data-hv="rgg"]').click());
const off = await page.evaluate(() => { window.__feed([window.__mk({ curl: 1.35 })], 8); window.__feed([window.__mk({})], 35); const s = window.__a3dRing.state(); return { open: s.open, gesture: s.gesture }; });
ck(!off.gesture && !off.open, 'with "Fist opens the tool ring" off, the gesture opens nothing');
await page.evaluate(() => document.querySelector('.a3d-hands [data-hv="rgg"]').click());
// 6. hold still to choose: the palm up, held, runs Select
await page.evaluate(() => document.querySelector('.a3d-hands [data-hv="rgd"]').click());
const dw = await page.evaluate(() => {
  window.__feed([window.__mk({})], 10); window.__feed([window.__mk({ curl: 1.35 })], 8); window.__feed([window.__mk({})], 30);
  const a = window.__a3dRing.state().open;
  window.__feed([window.__mk({ y: 0.09 })], 30);
  const s = window.__a3dRing.state();
  return { a, open: s.open, last: s.log[s.log.length - 1] };
});
ck(dw.a && !dw.open && dw.last.what === 'select by dwell', 'with "Hold still to choose" on, Select lit and held runs it (' + JSON.stringify(dw.last) + ')');
await page.evaluate(() => document.querySelector('.a3d-hands [data-hv="rgd"]').click());
// 7. no hand: the key opens the eight at the mouse pointer; a click chooses; a running tool's options; outside closes
await page.evaluate(() => window.__feed([], 15));
await page.evaluate(() => window.__a3dSetPlanView()); await W8(400);
const box = await page.evaluate(() => { const r = document.getElementById('a3d-canvas').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
const cx = box.x + box.w / 2, cy = box.y + box.h / 2;
await page.mouse.move(cx + 100, cy); await page.keyboard.press('Backquote');
const k = await page.evaluate(() => { const s = window.__a3dRing.state(), a = document.activeElement;
  return { s, focus: a && a.getAttribute ? a.getAttribute('data-id') : null,
    items: [...document.querySelectorAll('.a3d-ringb')].map((b) => ({ id: b.getAttribute('data-id'), svg: !!b.querySelector('svg path,svg rect,svg circle'), name: b.querySelector('span').textContent })) }; });
ck(k.s.open && k.s.by === 'key' && !k.s.side && Math.abs(k.s.c[0] - (box.w / 2 + 100)) < 2 && Math.abs(k.s.c[1] - box.h / 2) < 2,
  'with no hand in view the key opens the ring at the mouse pointer (' + JSON.stringify(k.s.c) + ')');
ck(k.s.R === 140, 'for the mouse, 140 px (' + k.s.R + ')');
ck(k.items.length === 8 && k.items.every((i) => i.svg && i.name), 'eight items, each with its icon and its name (' + k.items.map((i) => i.name).join(', ') + ')');
ck(k.focus === 'select', 'the first item has the focus, for Tab and Enter (' + k.focus + ')');
await page.screenshot({ path: path.join(OUT, 'v372_ring.png') });
await page.keyboard.press('ArrowRight');
const ar = await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-id'));
ck(ar === 's:rect', 'an arrow key moves round the ring (' + ar + ')');
await page.click('.a3d-ringb[data-id="s:line"]');
const ln = await page.evaluate(() => ({ open: window.__a3dRing.state().open, sk: window.__a3dState().sk }));
ck(!ln.open && ln.sk && ln.sk.tool === 'line', 'a click on Line runs it and closes the ring');
for (const [dx, dy] of [[-260, -120], [60, -180], [200, 140]]) { await page.mouse.click(cx + dx, cy + dy); await W8(120); }
const p3 = await page.evaluate(() => window.__a3dState().sk);
ck(p3 && p3.pts === 3, 'three points drawn (' + JSON.stringify(p3) + ')');
await page.mouse.move(cx, cy); await page.keyboard.press('Backquote');
const o2 = await page.evaluate(() => ({ slots: window.__a3dRing.state().slots, drawn: [...document.querySelectorAll('.a3d-ringb')].map((b) => b.getAttribute('data-id')) }));
ck(same(o2.slots, ['finish', 'close', null, null, 'cancel', null, 'undopt', null]), 'three points down: Finish, Close, Cancel, Undo point (' + o2.slots + ')');
ck(o2.drawn.join() === 'finish,close,cancel,undopt', 'an empty place draws nothing (' + o2.drawn + ')');
await page.click('.a3d-ringb[data-id="undopt"]');
const p2 = await page.evaluate(() => ({ open: window.__a3dRing.state().open, sk: window.__a3dState().sk }));
ck(!p2.open && p2.sk && p2.sk.pts === 2, 'Undo point takes the last point back (' + JSON.stringify(p2.sk) + ')');
await page.keyboard.press('Backquote');
const o3 = await page.evaluate(() => window.__a3dRing.state().slots);
ck(same(o3, ['finish', null, null, null, 'cancel', null, 'undopt', null]), 'two points: Close is not offered (' + o3 + ')');
await page.mouse.click(cx - 450, cy + 280);
const outside = await page.evaluate(() => ({ open: window.__a3dRing.state().open, last: window.__a3dRing.state().log.slice(-1)[0], sk: window.__a3dState().sk }));
ck(!outside.open && outside.last.what === 'outside' && outside.sk && outside.sk.pts === 2, 'a click outside closes the ring and does nothing else (' + JSON.stringify(outside.sk) + ')');
const n0 = await page.evaluate(() => window.__a3dState().objs.length);
await page.keyboard.press('Backquote');
await page.click('.a3d-ringb[data-id="finish"]');
const fin = await page.evaluate(() => ({ sk: window.__a3dState().sk, n: window.__a3dState().objs.length }));
ck(!fin.sk && fin.n > n0, 'Finish ends the line and keeps it (' + n0 + ' -> ' + fin.n + ' objects)');
await page.keyboard.press('Backquote');
const tw = await page.evaluate(() => window.__a3dRing.state().open);
await page.keyboard.press('Backquote');
const tw2 = await page.evaluate(() => window.__a3dRing.state().open);
ck(tw && !tw2, 'the key again closes it');
// 10. the hands panel, cleaner (C-09, the owner, 2026-12-25: "it block certain stuff and i cant hide it")
const panel = () => page.evaluate(() => { const p = document.querySelector('.a3d-hands'); if (!p) return null;
  const r = p.getBoundingClientRect(), cam = p.querySelector('.a3d-hands-cam'), cr = cam.getBoundingClientRect(), set = p.querySelector('.a3d-hands-set');
  return { min: p.classList.contains('min'), h: Math.round(r.height), l: Math.round(r.left), r: Math.round(r.right), vw: innerWidth,
    t: p.querySelector('.a3d-hands-t').textContent, st: p.querySelector('.a3d-hands-st').textContent, dot: p.querySelector('.a3d-hands-dot').className,
    cam: cam.classList.contains('open'), camW: Math.round(cr.width), camShown: getComputedStyle(cam).display !== 'none', video: !!cam.querySelector('video') || null,
    set: !set.hidden, ring: getComputedStyle(p.querySelector('[data-hv="ringbar"]')).display !== 'none',
    kept: JSON.parse(localStorage.getItem('acad3dHandsV1') || '{}') }; });
const restart = async () => { await page.evaluate(() => window.__a3dHands.stop()); await page.evaluate(() => window.__a3dHands.start());
  await page.waitForFunction(() => window.__a3dHands.physics().world && document.querySelector('.a3d-hands'), null, { timeout: 60000 }); await W8(150); };
const track = (ms) => page.evaluate(async (ms) => { const t0 = performance.now();
  while (performance.now() - t0 < ms) { window.__feed([window.__mk({})], 1); await new Promise((r) => setTimeout(r, 30)); } }, ms);
await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('acad3dHandsV1') || '{}'); delete s.panelMin; delete s.panelSet; localStorage.setItem('acad3dHandsV1', JSON.stringify(s)); });
await restart();
const pa = await panel();
ck(pa && !pa.min && pa.cam && pa.camW > 100 && !pa.set && pa.t === 'Hands' && pa.st === 'Show your hand to the camera' && /idle/.test(pa.dot),
  'turned on, the panel opens with the camera and says what to do; Settings stay closed (' + JSON.stringify(pa) + ')');
await page.screenshot({ path: path.join(OUT, 'v372_panel_open.png') });
await track(2400);
const pm = await panel();
ck(pm.min && pm.h <= 48 && /^Left hand, \d+ cm/.test(pm.t) && /\bon\b/.test(pm.dot) && pm.ring && pm.kept.panelMin === true && pm.camShown && pm.camW >= 1,
  'a hand tracked for 2 s: it shrinks itself to one line, the hand and its distance, the camera still drawn for the tracker (' + JSON.stringify(pm) + ')');
await page.screenshot({ path: path.join(OUT, 'v372_panel_min.png') });
await page.click('.a3d-hands [data-hv="ringbar"]');
const pr = await page.evaluate(() => window.__a3dRing.state());
await page.keyboard.press('Escape');
const pr2 = await page.evaluate(() => window.__a3dRing.state().open);
ck(pr.open && !pr2, 'the one line\'s Ring opens the tool ring; Escape closes it');
await page.click('.a3d-hands [data-hv="min"]');
await track(2400);
const pe = await panel();
ck(!pe.min && !pe.cam && !pe.set && pe.h < pa.h && pe.st.indexOf('Left hand') === 0 && pe.kept.panelMin === false,
  'opened again it stays open while the hand is tracked, the camera and Settings closed (' + pe.h + ' px against ' + pa.h + ')');
await page.click('.a3d-hands [data-hv="cam"]');
const pc = await panel();
await page.click('.a3d-hands [data-hv="cam"]');
const pc2 = await panel();
ck(pc.cam && pc.camW > 100 && !pc2.cam, 'Camera opens the picture and closes it');
await page.click('.a3d-hands [data-hv="set"]');
const ps = await panel(), lookShown = await page.isVisible('.a3d-hands [data-hv="look"]'), info = await page.textContent('.a3d-hands .a3d-hands-info');
ck(ps.set && lookShown && /^Tracker: /.test(info) && ps.kept.panelSet === true, 'Settings holds the look and the rest, and the tracker\'s numbers (' + info + ')');
await restart();
const pk = await panel();
ck(!pk.min && pk.set, 'turned off and on, it opens as it was left');
await page.click('.a3d-hands [data-hv="min"]');
await restart();
const pk2 = await panel();
ck(pk2.min && pk2.h <= 48, 'and shrunk, it starts shrunk');
await page.setViewportSize({ width: 390, height: 844 }); await W8(300);
await page.click('.a3d-hands [data-hv="min"]'); await W8(150);
const pp = await panel(), edge = await page.evaluate(() => { const t = document.getElementById('a3d-tpal');
  return t && t.getClientRects().length && t.getAttribute('data-side') === 'r' ? Math.round(t.getBoundingClientRect().left) - 8 : innerWidth - 8; });
ck(!pp.min && pp.l >= 6 && pp.l <= 10 && Math.abs(pp.r - edge) <= 2, 'on a phone it opens across the bottom, up to the tool palette when it is docked there (' + pp.l + ' to ' + pp.r + ', edge ' + edge + ' of ' + pp.vw + ')');
await page.screenshot({ path: path.join(OUT, 'v372_panel_phone.png') });
await page.click('.a3d-hands [data-hv="off"]');
const po = await page.evaluate(() => ({ panel: !!document.querySelector('.a3d-hands'), world: window.__a3dHands.physics().world }));
ck(!po.panel && !po.world, 'its X turns the hands and the camera off');
// 8. a tablet: the palette's Tool ring button, by touch
const tctx = await browser.newContext({ viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true });
const tp = await tctx.newPage();
tp.on('pageerror', (e) => errs.push('tablet: ' + String(e).slice(0, 300)));
await tp.goto(base + '/canvas_v10.html');
await tp.waitForFunction(() => window.__a3dEnter && window.__a3dRing, null, { timeout: 60000 });
await tp.evaluate(() => { window.__a3dEnter(); window.__a3dTestSetObjs([]); });
await tp.waitForTimeout(600);
const btn = await tp.evaluate(() => { const b = document.querySelector('.a3d-tpb[data-tpact="x:ring"]'); if (!b) return null; const r = b.getBoundingClientRect();
  return { w: r.width, h: r.height, label: b.getAttribute('aria-label'), vis: getComputedStyle(b).visibility, disp: getComputedStyle(b.closest('.a3d-tpal') || b).display }; });
ck(btn && btn.w > 30 && btn.label === 'Tool ring', 'the palette has a Tool ring button on a tablet (' + JSON.stringify(btn) + ')');
await tp.tap('.a3d-tpb[data-tpact="x:ring"]');
await tp.waitForTimeout(200);
const ts = await tp.evaluate(() => { const s = window.__a3dRing.state(), r = document.getElementById('a3d-canvas').getBoundingClientRect();
  return { s, w: r.width, h: r.height, vw: innerWidth, vh: innerHeight,
    items: [...document.querySelectorAll('.a3d-ringb')].map((b) => { const q = b.getBoundingClientRect(), n = b.querySelector('span').getBoundingClientRect(); return [Math.min(q.left, n.left), q.top, Math.max(q.right, n.right), n.bottom]; }) }; });
ck(ts.s.open && ts.s.by === 'button' && Math.abs(ts.s.c[0] - ts.w / 2) < 2 && Math.abs(ts.s.c[1] - ts.h / 2) < 2, 'a tap on it opens the ring at the view\'s centre (' + JSON.stringify(ts.s.c) + ' in ' + ts.w + ' x ' + ts.h + ')');
ck(ts.items.length === 8 && ts.items.every((q) => q[0] >= 0 && q[1] >= 0 && q[2] <= ts.vw && q[3] <= ts.vh), 'all eight items and their names are on the screen');
await tp.screenshot({ path: path.join(OUT, 'v372_tablet.png') });
await tp.tap('.a3d-ringb[data-id="s:rect"]');
await tp.waitForTimeout(200);
const tr = await tp.evaluate(() => ({ open: window.__a3dRing.state().open, sk: window.__a3dState().sk }));
ck(!tr.open && tr.sk && tr.sk.tool === 'rect', 'a tap on Rectangle runs it (' + JSON.stringify(tr.sk) + ')');
// 9. a phone: the ring fits
await tp.keyboard.press('Escape');
await tp.setViewportSize({ width: 390, height: 844 }); await tp.waitForTimeout(500);
await tp.evaluate(() => window.__a3dRing.open({ by: 'button' }));
const ph = await tp.evaluate(() => ({ s: window.__a3dRing.state(), vw: innerWidth, vh: innerHeight,
  items: [...document.querySelectorAll('.a3d-ringb')].map((b) => { const q = b.getBoundingClientRect(), n = b.querySelector('span').getBoundingClientRect(); return [Math.min(q.left, n.left), q.top, Math.max(q.right, n.right), n.bottom]; }) }));
ck(ph.s.open && ph.items.length === 8 && ph.items.every((q) => q[0] >= 0 && q[1] >= 0 && q[2] <= ph.vw && q[3] <= ph.vh), 'on a phone the ring and its names fit the screen (R ' + Math.round(ph.s.R) + ')');
await tp.screenshot({ path: path.join(OUT, 'v372_phone.png') });
ck(errs.length === 0, 'no page errors (' + errs.join(' | ') + ')');
console.log(pass + ' passed, ' + fail + ' failed');
await browser.close(); srv.close();
process.exit(fail ? 1 : 0);
