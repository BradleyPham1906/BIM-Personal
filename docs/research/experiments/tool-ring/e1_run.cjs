/* e1_run.cjs -- V372 (V368 while written) research experiment E1 (data, not a suite): runs e1_render.html in headless Chromium.
   node docs/research/experiments/tool-ring/e1_run.cjs [out.json] [quick|repro]
   Serves the repository over http on a free port, renders the generic hands through the turns of CFG below, gives each
   mirrored, noisy frame to the vendored MediaPipe 1.2.3, and writes the raw answers (default
   docs/research/experiments/tool-ring/e1-raw.json). 'quick' runs a two-pose smoke test instead; 'repro' runs the first set
   again (the right hand's yaw holds, the same seed: the noise starts the same) and compares it with e1-raw.json. */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const OUT = process.argv[2] || path.join(__dirname, 'e1-raw.json');
const QUICK = process.argv[3] === 'quick', REPRO = process.argv[3] === 'repro';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.task': 'application/octet-stream' };
const CFG = QUICK ? { seed: 368, sigma: 4, hold: 2, hands: ['right'], sets: [{ set: 'yaw', from: 0, to: 90, step: 90, mode: 'hold' }] } :
  REPRO ? { seed: 368, sigma: 4, hold: 8, curl: 0.15, hands: ['right'], sets: [{ set: 'yaw', from: 0, to: 180, step: 10, mode: 'hold' }] } : {
  seed: 368, sigma: 4, hold: 8, curl: 0.15, hands: ['right', 'left'],
  sets: [
    { set: 'yaw', from: 0, to: 180, step: 10, mode: 'hold' },
    { set: 'pitchP', from: -90, to: 90, step: 15, mode: 'hold' },
    { set: 'pitchB', from: -90, to: 90, step: 15, mode: 'hold' },
    { set: 'roll', from: -90, to: 90, step: 15, mode: 'hold' },
    { set: 'yaw', from: 0, to: 180, step: 6, mode: 'sweep', back: true },
    { set: 'roll', from: -90, to: 90, step: 6, mode: 'sweep' },
    { set: 'pitchB', from: -90, to: 90, step: 6, mode: 'sweep' }
  ] };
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
    if (REPRO) {
      const ref = JSON.parse(fs.readFileSync(path.join(__dirname, 'e1-raw.json'), 'utf8')).frames.filter((f) => f.hand === 'right' && f.set === 'yaw' && f.mode === 'hold');
      let maxImg = 0, maxW = 0, n = 0, same = 0;
      out.frames.forEach((f, i) => { const g = ref[i]; if (!g || g.angle !== f.angle || g.k !== f.k) return; n++;
        if (f.mp.length !== g.mp.length) return; if (!f.mp.length) { same++; return; } same++;
        f.mp[0].img.forEach((p, j) => { for (let c = 0; c < p.length; c++) maxImg = Math.max(maxImg, Math.abs(p[c] - g.mp[0].img[j][c])); for (let c = 0; c < 3; c++) maxW = Math.max(maxW, Math.abs(f.mp[0].wld[j][c] - g.mp[0].wld[j][c])); }); });
      console.log('repro: frames compared', n, 'of', out.frames.length, 'same detection', same, 'max |img diff|', maxImg, 'max |world diff| m', maxW);
    }
    console.log('frames', out.frames.length, 'found', found, 'signs', JSON.stringify(out.signs), 'page ms', out.ms, 'total s', Math.round((Date.now() - t0) / 1000), '->', OUT);
  } finally { await b.close(); srv.close(); }
});
