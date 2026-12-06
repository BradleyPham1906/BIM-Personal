// V339: PARTS, PartCraft's whole browser edition in a frame (parts/partcraft-app.js): its addresses, the STL both ways in
// PartCraft's axes, the hub's parts domain and the ribbon's Parts tab
import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const V = /partcraft-app\/([^/]+)\//.exec(E.partCraftAppUrl('https:', ''))[1];

// a unit cube in our axes (metres, Y up), as quads
const cube = { v: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]],
  f: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] };

test('the edition opens only over http(s), under the runtime', () => {
  assert.strictEqual(E.partCraftAppUrl('file:', 'https://x/runtime/'), null);
  assert.strictEqual(E.partCraftAppUrl('https:', 'https://h/r/'), 'https://h/r/partcraft-app/' + V + '/index.html');
  assert.strictEqual(E.partCraftAppName('Bracket'), 'Bracket.stl');
  assert.strictEqual(E.partCraftAppName(''), 'part.stl');
});
test('our solids go as one binary STL in PartCraft\'s axes: millimetres, Z up', () => {
  const buf = E.partCraftAppStl([{ v: cube.v, f: cube.f, off: [10, 2, -3] }]);
  const dv = new DataView(buf), n = dv.getUint32(80, true);
  assert.strictEqual(n, 12, 'six quads as twelve triangles');
  assert.strictEqual(buf.byteLength, 84 + 50 * n);
  const xs = [], ys = [], zs = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const o = 84 + i * 50 + 12 + j * 12; xs.push(dv.getFloat32(o, true)); ys.push(dv.getFloat32(o + 4, true)); zs.push(dv.getFloat32(o + 8, true)); }
  assert.deepStrictEqual([Math.min(...xs), Math.max(...xs)], [10000, 11000], 'x in mm');
  assert.deepStrictEqual([Math.min(...zs), Math.max(...zs)], [2000, 3000], 'our up (y) is its Z');
  assert.deepStrictEqual([Math.min(...ys), Math.max(...ys)], [2000, 3000], 'our z is its -Y');
});
test('PartCraft\'s STL comes back as our mesh where it was, its corners welded', () => {
  const back = E.partCraftAppFromStl(E.partCraftAppStl([{ v: cube.v, f: cube.f, off: [10, 2, -3] }]));
  assert.strictEqual(back.v.length, 8, 'eight corners, welded');
  assert.strictEqual(back.f.length, 12);
  const lo = [0, 1, 2].map((k) => Math.min(...back.v.map((p) => p[k]))), hi = [0, 1, 2].map((k) => Math.max(...back.v.map((p) => p[k])));
  assert.deepStrictEqual(lo.map((x) => Math.round(x * 1e6) / 1e6), [10, 2, -3]);
  assert.deepStrictEqual(hi.map((x) => Math.round(x * 1e6) / 1e6), [11, 3, -2]);
  assert.deepStrictEqual(E.partCraftAppFromStl(new ArrayBuffer(10)), { v: [], f: [] }, 'too short');
});
test('the same bytes have the same signature, other bytes another', () => {
  const a = new Uint8Array([1, 2, 3]), b = new Uint8Array([1, 2, 4]);
  assert.strictEqual(E.partCraftAppSig(a), E.partCraftAppSig(new Uint8Array([1, 2, 3]).buffer));
  assert.notStrictEqual(E.partCraftAppSig(a), E.partCraftAppSig(b));
  assert.strictEqual(E.partCraftAppSig(null), '');
});
test('the parts domain is PartCraft\'s: every line of it can be pressed in its vendored page', () => {
  const page = fs.readFileSync(new URL('../../runtime/partcraft-app/' + V + '/index.html', import.meta.url), 'utf8');
  const C = E.HUB_MANIFESTS.filter((m) => m.block === 'partcraft');
  assert.ok(C.length >= 12, 'its tools are listed');
  for (const m of C) {
    assert.strictEqual(m.domain, 'parts', m.cap);
    assert.ok(page.includes(m.press.slice(1, -1)), m.press);
    assert.strictEqual(E.hubPick(E.HUB_MANIFESTS, E.HUB_WINNERS, m.cap, 'parts'), 'partcraft', m.cap);
  }
  assert.ok(page.includes('data-help-open') && page.includes('data-settings-open') && page.includes('data-file'));
  assert.ok(page.includes('class="pc-tools"') && page.includes('class="pc-tool-group"'), 'the toolbar the ribbon reads');
  assert.strictEqual(E.hubCollisions(E.HUB_MANIFESTS).filter((x) => x.domain === 'parts').length, 0);
});
test('Parts is a tab of the app\'s ribbon after CAD, and leaving it goes back to the app\'s tab', () => {
  const model = E.hubRibbonModel([{ id: 'arch', name: 'Architecture', panels: [] }], E.HUB_MANIFESTS, E.HUB_CRAFTS);
  const p = model.find((t) => t.id === 'parts');
  assert.ok(p && p.craft.rail === 'partcraft');
  assert.deepStrictEqual(p.panels.map((x) => x.title), ['File', 'Sketch', 'Features', 'Drawing', 'Assembly']);
  assert.strictEqual(E.bimRibPrev('partcraft'), 'browser');
});
