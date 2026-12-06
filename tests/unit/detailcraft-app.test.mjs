// V344: DETAIL, DetailCraft's whole browser edition in a frame (detail/detailcraft-app.js): its addresses, our steel columns
// and beams as its members (applied here through DetailCraft's own model code), the link that updates them in place, the
// hub's detail domain and the ribbon's Detail tab
import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const V = /detailcraft-app\/([^/]+)\//.exec(E.detailCraftAppUrl('https:', ''))[1];
const root = new URL('../../runtime/detailcraft-app/' + V + '/', import.meta.url);
const C = fs.readdirSync(new URL('../../runtime/detailcraft-app/' + V + '/assets/apps/detailcraft/', import.meta.url))[0];   // the edition's core folder (0.12.1 named it by the version, 0.13.0 by major.minor)
const app = new URL('assets/apps/detailcraft/' + C + '/', root);
const page = fs.readFileSync(new URL('index.html', root), 'utf8');
const IN = 0.0254;
const W8 = { shape: 'ibeam', d: 8 * IN, bf: 8 * IN, tf: 0.435 * IN, tw: 0.285 * IN };
const model = [
  { id: 'c1', name: 'Column_1', bim: { type: 'column', width: 0.2, depth: 0.2, height: 4, baseY: 0, center: [0, 0], rotation: 0, section: W8, typeId: 'ct-w8x31' } },
  { id: 'c2', name: 'Column_2', bim: { type: 'column', width: 0.2, depth: 0.2, height: 4, baseY: 0, center: [6, 0], rotation: 0, section: { shape: 'hss', B: 0.2, H: 0.25, t: 0.01 } } },
  { id: 'b1', name: 'Beam_1', bim: { type: 'beam', p1: [0, 0], p2: [6, 0], topY: 4, depth: 0.3, width: 0.15, section: { shape: 'ibeam', d: 0.3, bf: 0.15, tw: 0.007, tf: 0.01 } } },
  { id: 'k1', name: 'Concrete', bim: { type: 'column', width: 0.4, depth: 0.4, height: 4, baseY: 0, center: [3, 3] } },
  { id: 'w1', name: 'Wall', bim: { type: 'wall', thickness: 0.2 } },
];
const typeName = (o) => (o.bim.typeId === 'ct-w8x31' ? 'W8x31' : '');

test('the edition opens only over http(s), under the runtime', () => {
  assert.strictEqual(E.detailCraftAppUrl('file:', 'https://x/runtime/'), null);
  assert.strictEqual(E.detailCraftAppUrl('https:', 'https://h/r/'), 'https://h/r/detailcraft-app/' + V + '/index.html');
  assert.ok(fs.existsSync(new URL('profiles.js', app)), 'the catalogue the mode loads in its page');
});
test('our steel columns and beams are DetailCraft members, in its millimetres, Z up; a concrete column stays out', async () => {
  const P = await import(new URL('profiles.js', app));
  const isCat = (n) => { const p = P.getProfile(n); return p && p.source !== 'custom' ? p.name : ''; };
  const L = E.detailCraftAppMembers(model, typeName, isCat);
  assert.deepStrictEqual(L.map((m) => m.key), ['c1', 'c2', 'b1']);
  const [c1, c2, b1] = L;
  assert.strictEqual(c1.profile.toUpperCase(), 'W8X31', 'a type DetailCraft\'s catalogue has goes by its catalogue name');
  assert.strictEqual(c1.custom, null);
  assert.deepStrictEqual([c1.start, c1.end], [[0, 0, 0], [0, 0, 4000]]);
  assert.deepStrictEqual(c2.custom, { kind: 'RHS', h: 250, b: 200, t: 10, name: 'WBP RHS 250x200x10' });
  assert.deepStrictEqual([b1.start, b1.end, b1.position], [[0, 0, 4000], [6000, 0, 4000], 'top']);
  assert.strictEqual(b1.custom.kind, 'I');
  for (const m of L) if (m.custom) assert.ok(P.cleanCustom(m.custom).ok, m.custom.name + ': ' + P.cleanCustom(m.custom).error);
});
test('applied through DetailCraft\'s own model: added once, then updated in place with their connections kept, and removed', async () => {
  const M = await import(new URL('model.js', app));
  const P = await import(new URL('profiles.js', app));
  const isCat = (n) => { const p = P.getProfile(n); return p && p.source !== 'custom' ? p.name : ''; };
  const dc = new M.Model(M.emptyState('Test')), map = {};
  const r1 = E.detailCraftAppApply(dc, E.detailCraftAppMembers(model, typeName, isCat), map);
  assert.deepStrictEqual(r1, { added: 3, updated: 0, removed: 0 });
  assert.strictEqual(dc.state.members.length, 3);
  assert.strictEqual(dc.undoStack ? dc.undoStack.length <= 1 : true, true, 'one step of its Undo');
  const base = dc.change('base plate', (tx) => tx.addConnection({ type: 'baseplate', column: map.c1 }));
  assert.ok(base, 'a connection detailed there');
  const n0 = dc.state.connections.length;
  const longer = model.map((o) => (o.id === 'b1' ? { ...o, bim: { ...o.bim, p2: [7, 0] } } : o)).filter((o) => o.id !== 'c2');
  const r2 = E.detailCraftAppApply(dc, E.detailCraftAppMembers(longer, typeName, isCat), map);
  assert.deepStrictEqual(r2, { added: 0, updated: 2, removed: 1 });
  assert.deepStrictEqual(dc.state.members.find((m) => m.id === map.b1).end, [7000, 0, 4000], 'the same member, longer');
  assert.strictEqual(dc.state.connections.length, n0, 'the base plate on the column stays');
  assert.deepStrictEqual(Object.keys(map).sort(), ['b1', 'c1']);
  assert.ok(E.detailCraftAppSig(E.detailCraftAppMembers(longer, typeName, isCat)) !== E.detailCraftAppSig(E.detailCraftAppMembers(model, typeName, isCat)));
});
test('the detail domain is DetailCraft\'s: every line of it can be pressed in its vendored page', () => {
  const C = E.HUB_MANIFESTS.filter((m) => m.block === 'detailcraft');
  assert.ok(C.length >= 12, 'its tools are listed');
  for (const m of C) {
    assert.strictEqual(m.domain, 'detail', m.cap);
    assert.ok(page.includes(m.press.slice(1, -1)), m.press);
    assert.strictEqual(E.hubPick(E.HUB_MANIFESTS, E.HUB_WINNERS, m.cap, 'detail'), 'detailcraft', m.cap);
  }
  assert.ok(page.includes('data-help-open') && page.includes('data-settings-open'));
  assert.ok(page.includes('class="dc-tools"') && page.includes('class="dc-tool-group"') && page.includes('class="dc-tool-row"'), 'the toolbar the ribbon reads');
  assert.strictEqual(E.hubCollisions(E.HUB_MANIFESTS).filter((x) => x.domain === 'detail').length, 0);
  assert.strictEqual(E.detailCraftAppSel('act:tool:beam'), '.dc-tools [data-act="tool:beam"]');
  assert.strictEqual(E.detailCraftAppSel('act:nc'), '.dc-tools [data-act="nc"]');
  assert.strictEqual(E.detailCraftAppSel('other:x'), null);
});
test('Detail is a tab of the app\'s ribbon after Model, and leaving it goes back to the app\'s tab', () => {
  const m = E.hubRibbonModel([{ id: 'arch', name: 'Architecture', panels: [] }], E.HUB_MANIFESTS, E.HUB_CRAFTS);
  const t = m.find((x) => x.id === 'detail');
  assert.ok(t && t.craft.rail === 'detailcraft');
  const ids = m.map((x) => x.id);
  assert.strictEqual(ids.indexOf('detail'), ids.indexOf('model') + 1);
  assert.deepStrictEqual(t.panels.map((x) => x.title), ['File', 'Place', 'Connect', 'Output']);
  assert.strictEqual(E.bimRibPrev('detailcraft'), 'browser');
});
