// V345: one project file (io/craft-docs.js): the crafts record, its links, the documents by hash in the project file,
// and what is kept out of the undo steps
import { test } from 'node:test';
import assert from 'node:assert';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const h = (s) => E.bimBimgHash(s);

test('the seven sister apps each have their document and their links', () => {
  assert.deepStrictEqual(E.CRAFT_DOCS.map((c) => c.id), ['civil', 'cad', 'parts', 'takeoff', 'markup', 'model', 'detail']);
  assert.deepStrictEqual(E.CRAFT_DOCS.map((c) => c.app), ['civilcraft', 'cadcraft', 'partcraft', 'takeoffcraft', '', 'modelcraft', 'detailcraft']);
  assert.ok(E.bimCraftDocEntry('detail').links.includes('map'), 'Detail\'s member map is kept: members are not added twice');
  assert.ok(E.bimCraftDocEntry('parts').links.includes('sentIds'));
  assert.strictEqual(E.bimCraftDocEntry('bim'), null);
});
test('a record takes one app at a time and leaves the old one as it was', () => {
  const a = E.bimCraftsPut(null, 'detail', [{ h: h('AAAA'), name: 'Untitled.detailcraft', n: 3 }], { map: { o1: 'm1' }, sent: 'x' }, '2026-12-06T00:00:00Z');
  assert.ok(E.bimCraftsValid(a));
  assert.deepStrictEqual(a.links.detail.map, { o1: 'm1' });
  const b = E.bimCraftsPut(a, 'cad', [{ h: h('BBBB'), name: 'Drawing1.dwg', n: 3 }], {}, 'x');
  assert.deepStrictEqual(Object.keys(b.apps).sort(), ['cad', 'detail']);
  assert.deepStrictEqual(Object.keys(a.apps), ['detail'], 'a new object');
  assert.deepStrictEqual(E.bimCraftsHashes(b).sort(), [h('AAAA'), h('BBBB')].sort());
  assert.strictEqual(E.bimCraftsSig(b, 'detail'), h('AAAA'));
  assert.strictEqual(E.bimCraftsSig(b, 'model'), '');
  const c = E.bimCraftsPut(b, 'cad', [], {}, 'x');
  assert.ok(!c.apps.cad, 'an app with nothing saved has no document');
  assert.ok(!E.bimCraftsValid(E.bimCraftsPut(null, 'nope', [{ h: h('C'), name: 'x' }], {})).apps?.nope);
});
test('a damaged record is not taken', () => {
  assert.ok(!E.bimCraftsValid(null));
  assert.ok(!E.bimCraftsValid({ v: 2, apps: {}, links: {} }));
  assert.ok(!E.bimCraftsValid({ v: 1, apps: { detail: { files: [{ h: 'bad', name: 'x' }] } }, links: {} }));
  assert.ok(!E.bimCraftsValid({ v: 1, apps: { other: { files: [{ h: h('x'), name: 'x' }] } }, links: {} }));
  assert.ok(E.bimCraftsValid({ v: 1, apps: {}, links: {} }));
});
test('only an app\'s own link keys are kept, copied', () => {
  const st = { map: { a: 'b' }, sent: 's', frame: {}, ready: true, prof: { big: 1 } };
  const L = E.bimCraftsLinks('detail', st);
  assert.deepStrictEqual(L, { map: { a: 'b' }, sent: 's' });
  st.map.a = 'c';
  assert.strictEqual(L.map.a, 'b');
});
test('the project file carries each document once by its hash, and a wrong hash is refused', () => {
  const doc = Buffer.from('{"model":1}').toString('base64');
  const k = h(doc);
  assert.strictEqual(E.bimCraftDocsFromFile({ [k]: doc, hdeadbeefdeadbeef: 'eA==' }), 1);
  const st = E.A3D;
  st.crafts = E.bimCraftsPut(null, 'model', [{ h: k, name: 'Untitled.modelcraft', n: 11 }], {}, 'x');
  assert.deepStrictEqual(E.bimCraftDocsForFile(), { [k]: doc });
  const env = JSON.parse(E.bimBuildProjectEnvelope());
  assert.deepStrictEqual(env.crafts, { [k]: doc });
  assert.deepStrictEqual(env.data.crafts, st.crafts, 'the record is in the project');
  const back = E.bimParseProjectEnvelope(JSON.stringify(env));
  assert.deepStrictEqual(back.crafts, { [k]: doc });
  st.crafts = null;
  assert.strictEqual(E.bimCraftDocsForFile(), null);
});
test('V426: a project with work from the Markup tab, which is gone, opens whole and keeps it', () => {
  const c = { v: 1, apps: { markup: { files: [{ h: 'h0123456789abcdef', name: 'plans (marked up).pdf', n: 9 }], at: '2026-12-02T10:00:00Z' } }, links: { markup: { sent: 1 } } };
  assert.ok(E.bimCraftsValid(c));
  const d = E.bimCraftsPut(c, 'civil', [{ h: 'hfedcba9876543210', name: 'site.json', n: 2 }], {}, '2027-01-02T00:00:00Z');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(d.apps.markup)), c.apps.markup);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(E.bimCraftsHashes(d))), ['h0123456789abcdef', 'hfedcba9876543210']);
});
