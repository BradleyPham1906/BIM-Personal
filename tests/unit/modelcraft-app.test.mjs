// V343: MODEL, ModelCraft's whole browser edition in a frame (model/modelcraft-app.js): its addresses, the STL our solids go
// as (ModelCraft's own axes and units, read here by its own reader), the hub's model domain and the ribbon's Model tab
import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const V = /modelcraft-app\/([^/]+)\//.exec(E.modelCraftAppUrl('https:', ''))[1];
const root = new URL('../../runtime/modelcraft-app/' + V + '/', import.meta.url);
const C = fs.readdirSync(new URL('../../runtime/modelcraft-app/' + V + '/assets/apps/modelcraft/', import.meta.url))[0];   // the edition's core folder (0.12.1 named it by the version, 0.13.0 by major.minor)
const page = fs.readFileSync(new URL('index.html', root), 'utf8');

// a box from (x0, y0, z0) to (x1, y1, z1) in our axes (metres, Y up), its faces turned out
function box(x0, y0, z0, x1, y1, z1) {
  return { v: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
    f: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] };
}

test('the edition opens only over http(s), under the runtime', () => {
  assert.strictEqual(E.modelCraftAppUrl('file:', 'https://x/runtime/'), null);
  assert.strictEqual(E.modelCraftAppUrl('https:', 'https://h/r/'), 'https://h/r/modelcraft-app/' + V + '/index.html');
  assert.ok(fs.existsSync(new URL('assets/apps/modelcraft/' + C + '/io/stl.js', root)), 'the STL module the mode loads in its page');
});
test('our solids go as an STL ModelCraft\'s own reader takes, in its millimetres, Z up, and come back the same', async () => {
  const { readStl } = await import(new URL('assets/apps/modelcraft/' + C + '/io/stl.js', root));
  const b = box(0, 0, 0, 2, 3, 1);
  const stl = new Uint8Array(E.partCraftAppStl([{ v: b.v, f: b.f, off: [1, 0, 0] }]));
  assert.strictEqual(E.modelCraftAppTris(stl), 12, 'six faces of four corners, two triangles each');
  const r = readStl(stl);
  assert.strictEqual(r.triangles, 12);
  let mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < r.positions.length; i += 3) for (let k = 0; k < 3; k++) mx[k] = Math.max(mx[k], r.positions[i + k]);
  assert.deepStrictEqual(mx.map((x) => Math.round(x) + 0), [3000, 0, 3000], 'our x is its x, our up (y) is its z, both in mm');
  const back = E.partCraftAppFromStl(stl);
  assert.strictEqual(back.v.length, 8);
  assert.strictEqual(back.f.length, 12);
  assert.deepStrictEqual(back.v.reduce((a, p) => [Math.max(a[0], p[0]), Math.max(a[1], p[1]), Math.max(a[2], p[2])], [-9, -9, -9]).map((x) => Math.round(x * 1000) / 1000), [3, 3, 1]);
  assert.strictEqual(E.modelCraftAppTris(null), 0);
  assert.strictEqual(E.modelCraftAppTris(new Uint8Array(10)), 0);
  assert.strictEqual(E.modelCraftAppName('Wall: A/B'), 'Wall  A B.stl');
  assert.strictEqual(E.modelCraftAppName(''), 'model.stl');
});
test('the model domain is ModelCraft\'s: every line of it can be pressed in its vendored page', () => {
  const C = E.HUB_MANIFESTS.filter((m) => m.block === 'modelcraft');
  assert.ok(C.length >= 12, 'its tools are listed');
  for (const m of C) {
    assert.strictEqual(m.domain, 'model', m.cap);
    assert.ok(page.includes(m.press.slice(1, -1)), m.press);
    assert.strictEqual(E.hubPick(E.HUB_MANIFESTS, E.HUB_WINNERS, m.cap, 'model'), 'modelcraft', m.cap);
  }
  assert.ok(page.includes('data-help-open') && page.includes('data-settings-open') && page.includes('data-file-import'));
  assert.ok(page.includes('class="mc-tools"') && page.includes('class="mc-tool-group"') && page.includes('class="mc-tool-row"'), 'the toolbar the ribbon reads');
  assert.strictEqual(E.hubCollisions(E.HUB_MANIFESTS).filter((x) => x.domain === 'model').length, 0);
  assert.strictEqual(E.modelCraftAppSel('tool:push'), '.mc-tools [data-tool="push"]');
  assert.strictEqual(E.modelCraftAppSel('export:stl'), '.mc-tools [data-export="stl"]');
  assert.strictEqual(E.modelCraftAppSel('other:x'), null);
});
test('Model is a tab of the app\'s ribbon after Takeoff, and leaving it goes back to the app\'s tab', () => {
  const m = E.hubRibbonModel([{ id: 'arch', name: 'Architecture', panels: [] }], E.HUB_MANIFESTS, E.HUB_CRAFTS);
  const t = m.find((x) => x.id === 'model');
  assert.ok(t && t.craft.rail === 'modelcraft');
  const ids = m.map((x) => x.id);
  assert.strictEqual(ids.indexOf('model'), ids.indexOf('takeoff') + 1);
  assert.deepStrictEqual(t.panels.map((x) => x.title), ['File', 'Modify', 'Organize']);
  assert.strictEqual(E.bimRibPrev('modelcraft'), 'browser');
});
