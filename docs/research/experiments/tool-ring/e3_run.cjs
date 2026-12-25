/* e3_run.cjs -- V370 (V368 while written) research experiment E3, its measured part (data, not a suite): runs e1_render.html in headless
   Chromium over six hand shapes, each turned through yaw and both pitch sets, and writes MediaPipe's raw answers.
   node docs/research/experiments/tool-ring/e3_run.cjs [out.json]      (default docs/research/experiments/tool-ring/e3-raw.json)
   The shapes are bends of the generic hand's joints (e1_render.html's setPose2, forward kinematics: radians per joint,
   toward the palm): flat, relaxed, half closed, fist, pointing with the index, and a grip with the index bent and the
   others loose (the thumb bends toward the palm but does not swing across to the index, so its tip stays 71 to 74 mm
   from the index tip: a hand on its way into a pinch, not a closed pinch). Same camera, noise and seed scheme as E1. */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const OUT = process.argv[2] || path.join(__dirname, 'e3-raw.json');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.task': 'application/octet-stream' };
const SHAPES = {
  flat: { thumb: 0, index: 0, middle: 0, ring: 0, pinky: 0 },
  relaxed: { thumb: 0.15, index: 0.3, middle: 0.3, ring: 0.3, pinky: 0.3 },
  half: { thumb: 0.4, index: 0.7, middle: 0.7, ring: 0.7, pinky: 0.7 },
  fist: { thumb: 0.9, index: 1.4, middle: 1.4, ring: 1.4, pinky: 1.4 },
  point: { thumb: 0.8, index: 0, middle: 1.4, ring: 1.4, pinky: 1.4 },
  grip: { thumb: 0.9, index: 0.75, middle: 0.35, ring: 0.3, pinky: 0.3 }
};
const sets = [];
for (const [name, pose] of Object.entries(SHAPES)) {
  sets.push({ name, pose, set: 'yaw', from: 0, to: 180, step: 30, mode: 'hold' });
  sets.push({ name, pose, set: 'pitchP', from: -60, to: 60, step: 30, mode: 'hold' });
  sets.push({ name, pose, set: 'pitchB', from: -60, to: 60, step: 30, mode: 'hold' });
}
const CFG = { seed: 3683, sigma: 4, hold: 4, hands: ['right', 'left'], sets };
const srv = http.createServer((q, r) => {
  const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!p.startsWith(ROOT)) { r.writeHead(403); r.end(); return; }
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
});
srv.listen(0, '127.0.0.1', async () => {
  const port = srv.address().port, t0 = Date.now();
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const pg = await b.newPage();
    pg.on('console', (m) => { if (m.type() === 'error') console.error('console:', m.text()); });
    pg.on('pageerror', (e) => console.error('pageerror:', String(e)));
    await pg.goto('http://127.0.0.1:' + port + '/docs/research/experiments/tool-ring/e1_render.html');
    await pg.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
    const out = await pg.evaluate(async (cfg) => window.__run(cfg), CFG);
    out.env = { node: process.version, chromium: b.version(), date: new Date().toISOString().slice(0, 10) };
    fs.writeFileSync(OUT, JSON.stringify(out));
    const found = out.frames.filter((f) => f.mp.length).length;
    console.log('frames', out.frames.length, 'found', found, 'signs', JSON.stringify(out.signs), 'page ms', out.ms, 'total s', Math.round((Date.now() - t0) / 1000), '->', OUT);
  } finally { await b.close(); srv.close(); }
});
