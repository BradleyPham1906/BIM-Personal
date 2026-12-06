// V338: CAD, CadCraft's whole browser edition in a frame (cad/cadcraft-app.js): its addresses, the DXF that comes back,
// the hub's cad domain and the ribbon's CAD tab
import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const V = /cadcraft-app\/([^/]+)\//.exec(E.cadCraftAppUrl('https:', ''))[1];   // the pinned edition (tools/upstream_update.py moves it)

// a small DXF as a writer gives it: a header, then the entities (one LWPOLYLINE, two LINEs, a POLYLINE with its vertices)
const ent = (h, type, rest) => ['0', type, '5', h, '330', '1F', '8', '0'].concat(rest);
const dxf = (ents) => ['0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '6', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES']
  .concat(...ents, ['0', 'ENDSEC', '0', 'EOF']).join('\n');
const A = ent('A1', 'LINE', ['10', '0', '20', '0', '11', '5', '21', '0']);
const B = ent('A2', 'LINE', ['10', '0', '20', '0', '11', '0', '21', '5']);
const P = ent('A3', 'POLYLINE', ['66', '1']).concat(['0', 'VERTEX', '5', 'A4', '10', '1', '20', '1', '0', 'VERTEX', '5', 'A5', '10', '2', '20', '2', '0', 'SEQEND', '5', 'A6']);

test('the edition opens only over http(s), under the runtime', () => {
  assert.strictEqual(E.cadCraftAppUrl('file:', 'https://x/runtime/'), null);
  assert.strictEqual(E.cadCraftAppUrl('https:', 'https://h/r/'), 'https://h/r/cadcraft-app/' + V + '/index.html');
});
test('what is sent is named after the project, as a file name can be', () => {
  assert.strictEqual(E.cadCraftAppName('Main St'), 'Main St.dxf');
  assert.strictEqual(E.cadCraftAppName('a/b:c'), 'a b c.dxf');
  assert.strictEqual(E.cadCraftAppName(''), 'drawing.dxf');
});
test('the same text has the same signature, another text another', () => {
  assert.strictEqual(E.cadCraftAppSig('abc'), E.cadCraftAppSig('abc'));
  assert.notStrictEqual(E.cadCraftAppSig('abc'), E.cadCraftAppSig('abd'));
});
test('a DXF\'s entities are split one by one, a polyline\'s vertices with it', () => {
  const d = E.cadCraftAppDxfSplit(dxf([A, B, P]));
  assert.strictEqual(d.ents.length, 3);
  assert.strictEqual(d.ents[2].filter((x) => x === 'VERTEX').length, 2);
  assert.strictEqual(E.cadCraftAppDxfSplit('0\nSECTION\n2\nHEADER\n0\nENDSEC\n0\nEOF'), null, 'no entities section');
});
test('what comes back is only what is new or changed since the drawing was sent, whatever its handles', () => {
  const base = E.cadCraftAppBase(dxf([A, B, P]));
  assert.strictEqual(E.cadCraftAppNewOnly(dxf([A, B, P]), base), null, 'nothing changed');
  const renumbered = [A, B, P].map((e) => e.map((x) => /^A\d$/.test(x) ? 'F' + x : x));
  assert.strictEqual(E.cadCraftAppNewOnly(dxf(renumbered), base), null, 'handles written anew are not a change');
  const C = ent('B1', 'CIRCLE', ['10', '3', '20', '3', '40', '1']);
  const moved = A.map((x, i) => (i === 13 ? '6' : x));   // the first line's end moved
  const r = E.cadCraftAppNewOnly(dxf([moved, B, P, C]), base);
  assert.strictEqual(r.count, 2, 'the moved line and the new circle');
  const back = E.cadCraftAppDxfSplit(r.text);
  assert.deepStrictEqual(back.ents.map((e) => e[1]), ['LINE', 'CIRCLE']);
  assert.ok(r.text.startsWith('0\nSECTION\n2\nHEADER') && r.text.endsWith('0\nEOF'), 'the rest of the file is kept');
  const twice = E.cadCraftAppNewOnly(dxf([A, A, B, P]), base);
  assert.strictEqual(twice.count, 1, 'a copy of a line sent once is new');
});
test('the cad domain is CadCraft\'s: every line of it can be pressed in its vendored page', () => {
  const page = fs.readFileSync(new URL('../../runtime/cadcraft-app/' + V + '/index.html', import.meta.url), 'utf8');
  const C = E.HUB_MANIFESTS.filter((m) => m.block === 'cadcraft');
  assert.ok(C.length >= 10, 'its tools are listed');
  for (const m of C) {
    assert.strictEqual(m.domain, 'cad', m.cap);
    assert.match(m.press, /^\[data-cmd="[A-Z0-9 .]+"\]$/, m.cap);
    assert.ok(page.includes(m.press.slice(1, -1)), m.press);
    assert.strictEqual(E.hubPick(E.HUB_MANIFESTS, E.HUB_WINNERS, m.cap, 'cad'), 'cadcraft', m.cap);
  }
  assert.ok(page.includes('data-help-open') && page.includes('data-settings-open') && page.includes('data-file'));
  assert.ok(page.includes('class="cc-tools"') && page.includes('class="cc-tool-group"'), 'the toolbar the ribbon reads');
  assert.strictEqual(E.hubCollisions(E.HUB_MANIFESTS).filter((x) => x.domain === 'cad').length, 0);
});
test('CAD is a tab of the app\'s ribbon after Civil, its panels CadCraft\'s', () => {
  const model = E.hubRibbonModel([{ id: 'arch', name: 'Architecture', panels: [] }], E.HUB_MANIFESTS, E.HUB_CRAFTS);
  const cad = model.find((t) => t.id === 'cad');
  assert.ok(cad && cad.craft.rail === 'cadcraft' && cad.craft.block === 'cadcraft');
  assert.deepStrictEqual(model.map((t) => t.id), ['arch', 'civil', 'cad', 'parts', 'takeoff', 'markup', 'model', 'detail']);
  assert.deepStrictEqual(cad.panels.map((p) => p.title), ['File', 'Draw', 'Modify', 'Annotate', 'Blocks', 'Sheets']);
  for (const t of cad.panels.flatMap((p) => p.big)) assert.match(t.id, /^hub:[a-z.]+@cad$/);
});
test('leaving a sister app\'s tab goes back to the app\'s tab it came from, never to another mode', () => {
  assert.strictEqual(E.bimRibPrev('layers'), 'layers');
  assert.strictEqual(E.bimRibPrev('civilcraft'), 'browser');
  assert.strictEqual(E.bimRibPrev('cadcraft'), 'browser');
  assert.strictEqual(E.bimRibPrev('bimcraft'), 'browser');
  assert.strictEqual(E.bimRibPrev(''), 'browser');
});
