// V341: TAKEOFF, TakeoffCraft's whole browser edition in a frame (takeoff/takeoffcraft-app.js): its addresses, our model's
// quantities as a TakeoffCraft quantities file (linked by key), the hub's takeoff domain and the ribbon's Takeoff tab
import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const V = /takeoffcraft-app\/([^/]+)\//.exec(E.takeoffCraftAppUrl('https:', ''))[1];
const C = fs.readdirSync(new URL('../../runtime/takeoffcraft-app/' + V + '/assets/apps/takeoffcraft/', import.meta.url))[0];   // the edition's core folder (0.12.1 named it by the version, 0.13.0 by major.minor)
const page = fs.readFileSync(new URL('../../runtime/takeoffcraft-app/' + V + '/index.html', import.meta.url), 'utf8');

// a box from (x0, y0, z0) to (x1, y1, z1) in our axes (metres, Y up), its faces turned out
function box(x0, y0, z0, x1, y1, z1) {
  return { v: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
    f: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] };
}
const model = [
  { id: 'w1', mesh: box(0, 0, 0, 4, 3, 0.2), bim: { type: 'wall', thickness: 0.2, height: 3, centerline: [[0, 0.1], [4, 0.1]], closed: false } },
  { id: 'w2', mesh: box(0, 0, 0, 0.2, 3, 2), bim: { type: 'wall', thickness: 0.2, height: 3, centerline: [[0.1, 0], [0.1, 2]], closed: false } },
  { id: 'f1', mesh: box(0, -0.2, 0, 5, 0, 4), bim: { type: 'floor', thickness: 0.2, profile: [] } },
  { id: 'c1', mesh: box(0, 0, 0, 0.3, 3, 0.3), bim: { type: 'column', width: 0.3, depth: 0.3, height: 3 } },
  { id: 'd1', bim: { type: 'door', width: 0.9, height: 2.1 } },
  { id: 'd2', bim: { type: 'door', width: 0.9, height: 2.1 } },
  { id: 'n1', mesh: box(0, 0, 0, 1, 1, 1), t: 'solid' },
];

test('the edition opens only over http(s), under the runtime', () => {
  assert.strictEqual(E.takeoffCraftAppUrl('file:', 'https://x/runtime/'), null);
  assert.strictEqual(E.takeoffCraftAppUrl('https:', 'https://h/r/'), 'https://h/r/takeoffcraft-app/' + V + '/index.html');
});
test('our model\'s quantities are a TakeoffCraft quantities file, one key per kind and size', () => {
  const q = E.takeoffCraftAppQty(model, 'House', '2026-12-06T10:00:00.123Z');
  assert.strictEqual(q.format, 'cadcraft-quantities');
  assert.strictEqual(q.version, 1);
  assert.strictEqual(q.project, 'House');
  assert.strictEqual(q.made, '2026-12-06T10:00:00Z', 'the time as TakeoffCraft reads it');
  const by = Object.fromEntries(q.items.map((i) => [i.key, i]));
  assert.strictEqual(by['wall:200mm:length'].qty, 6, 'two walls, 4 and 2 m');
  assert.strictEqual(by['wall:200mm:area'].qty, 18, 'length by height');
  assert.strictEqual(by['wall:200mm:area'].unit, 'm²');
  assert.strictEqual(by['wall:200mm:volume'].qty, 3.6, 'the solids\' own volume');
  assert.strictEqual(by['floor:200mm:area'].qty, 20, 'plan area of the slab');
  assert.strictEqual(by['floor:200mm:volume'].qty, 4);
  assert.strictEqual(by['column:volume'].qty, 0.27);
  assert.deepStrictEqual([by['column:count'].qty, by['column:count'].as, by['column:count'].unit], [1, 'count', 'EA']);
  assert.deepStrictEqual([by['door:900x2100'].qty, by['door:900x2100'].as], [2, 'count'], 'doors counted by size');
  assert.ok(!q.items.some((i) => /solid/.test(i.key)), 'a plain solid is not a building element');
});
test('every key and unit is one TakeoffCraft\'s own reader takes', () => {
  const q = E.takeoffCraftAppQty(model, 'House');
  const src = fs.readFileSync(new URL('../../runtime/takeoffcraft-app/' + V + '/assets/apps/takeoffcraft/' + C + '/units.js', import.meta.url), 'utf8');
  const fixed = JSON.parse(/fixed: (\[[^\]]+\])/.exec(src)[1].replace(/'/g, '"'));
  for (const i of q.items) {
    assert.match(i.key, /^[a-z0-9][a-z0-9:._-]{0,79}$/i, i.key);
    assert.ok(fixed.includes(i.unit), i.unit);
    assert.ok(i.qty > 0 && Number.isFinite(i.qty));
    if (i.as) assert.ok(Number.isInteger(i.qty));
  }
  assert.strictEqual(E.takeoffCraftAppKey('Family: Chair, Oak!'), 'family:-chair-oak');
  assert.strictEqual(E.takeoffCraftAppKey('---'), 'item');
});
test('the same model sends the same signature, a changed model another (the link updates in place)', () => {
  const a = E.takeoffCraftAppQty(model, 'House', '2026-12-06T10:00:00Z'), b = E.takeoffCraftAppQty(model, 'House', '2026-12-07T10:00:00Z');
  assert.strictEqual(E.takeoffCraftAppSig(a), E.takeoffCraftAppSig(b), 'only the time differs');
  const longer = model.map((o) => (o.id === 'w2' ? { ...o, bim: { ...o.bim, centerline: [[0.1, 0], [0.1, 3]] } } : o));
  const c = E.takeoffCraftAppQty(longer, 'House');
  assert.notStrictEqual(E.takeoffCraftAppSig(a), E.takeoffCraftAppSig(c));
  assert.deepStrictEqual(c.items.map((i) => i.key), a.items.map((i) => i.key), 'the same keys: the same rows, updated');
});
test('the takeoff domain is TakeoffCraft\'s: every line of it can be pressed in its vendored page', () => {
  const C = E.HUB_MANIFESTS.filter((m) => m.block === 'takeoffcraft');
  assert.ok(C.length >= 12, 'its tools are listed');
  for (const m of C) {
    assert.strictEqual(m.domain, 'takeoff', m.cap);
    assert.ok(page.includes(m.press.slice(1, -1)), m.press);
    assert.strictEqual(E.hubPick(E.HUB_MANIFESTS, E.HUB_WINNERS, m.cap, 'takeoff'), 'takeoffcraft', m.cap);
  }
  assert.ok(page.includes('data-help-open') && page.includes('data-settings-open'));
  assert.ok(page.includes('class="tc-tools"') && page.includes('class="tc-tool-group"') && page.includes('class="tc-tool-row"'), 'the toolbar the ribbon reads');
  assert.strictEqual(E.hubCollisions(E.HUB_MANIFESTS).filter((x) => x.domain === 'takeoff').length, 0);
  assert.strictEqual(E.takeoffCraftAppSel('act:export-xlsx'), '.tc-tools [data-act="export-xlsx"]');
  assert.strictEqual(E.takeoffCraftAppSel('tool:count'), '.tc-tools [data-tool="count"]');
  assert.strictEqual(E.takeoffCraftAppSel('other:x'), null);
});
test('Takeoff is a tab of the app\'s ribbon after Parts, and leaving it goes back to the app\'s tab', () => {
  const m = E.hubRibbonModel([{ id: 'arch', name: 'Architecture', panels: [] }], E.HUB_MANIFESTS, E.HUB_CRAFTS);
  const t = m.find((x) => x.id === 'takeoff');
  assert.ok(t && t.craft.rail === 'takeoffcraft');
  const ids = m.map((x) => x.id);
  assert.strictEqual(ids.indexOf('takeoff'), ids.indexOf('parts') + 1);
  assert.deepStrictEqual(t.panels.map((x) => x.title), ['File', 'Measure', 'Count', 'Export']);
  assert.strictEqual(E.bimRibPrev('takeoffcraft'), 'browser');
});
test('a wall\'s area is net of the doors and windows cut into it, as its volume is', () => {
  const m = [
    { id: 'w1', mesh: box(0, 0, 0, 10, 3, 0.2), bim: { type: 'wall', thickness: 0.2, height: 3, centerline: [[0, 0.1], [10, 0.1]], closed: false } },
    { id: 'w2', mesh: box(0, 0, 0, 0.2, 3, 2), bim: { type: 'wall', thickness: 0.2, height: 3, centerline: [[0.1, 0], [0.1, 2]], closed: false } },
    { id: 'd1', t: 'opening', bim: { type: 'door', hostWallId: 'w1', width: 0.9, height: 2.1 } },
    { id: 'k1', t: 'opening', bim: { type: 'window', hostWallId: 'w1', width: 1.2, height: 1.2 } },
    { id: 'k2', t: 'opening', bim: { type: 'window', hostWallId: 'gone', width: 1, height: 1 } },
  ];
  const by = Object.fromEntries(E.takeoffCraftAppQty(m, 'House', '2026-12-10T10:00:00Z').items.map((x) => [x.key, x]));
  assert.strictEqual(by['wall:200mm:area'].qty, 36 - 1.89 - 1.44, '30 + 6 m², less a 0.9 x 2.1 door and a 1.2 x 1.2 window');
  assert.strictEqual(by['wall:200mm:length'].qty, 12, 'the length stays the centreline\'s');
  assert.strictEqual(by['window:1200x1200'].qty, 1, 'an opening whose wall is gone is still counted');
});
