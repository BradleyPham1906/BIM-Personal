// V346: one search over every tool (hub/craft-search.js): every sister app's toolbar in the command catalogue, each tool
// pressed by its own control in its app's page, and why one cannot run now
import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const page = (app) => { const d = new URL('../../runtime/' + app + '-app/', import.meta.url); const v = fs.readdirSync(d).filter((x) => /^\d/.test(x)).sort().pop(); return fs.readFileSync(new URL(v + '/index.html', d), 'utf8'); };
const APP = { civil: 'civilcraft', cad: 'cadcraft', parts: 'partcraft', takeoff: 'takeoffcraft', markup: 'markupcraft', model: 'modelcraft', detail: 'detailcraft' };

test('every sister app\'s toolbar is in the index, each tool a control of its own page', () => {
  const by = {};
  for (const r of E.HUB_CRAFT_TOOLS) (by[r[0]] = by[r[0]] || []).push(r);
  assert.deepStrictEqual(Object.keys(by).sort(), Object.keys(APP).sort());
  // at least the tools the editions had when the index was made (Detail 45, V344; Model 106, V343): a new edition adds
  // tools (ModelCraft 0.13.0 has 128), and each one is still checked against its page below
  assert.ok(by.detail.length >= 45, 'Detail: at least 45 (' + by.detail.length + ')');
  assert.ok(by.model.length >= 106, 'Model: at least 106 (' + by.model.length + ')');
  for (const tab of Object.keys(by)) {
    const html = page(APP[tab]);
    for (const r of by[tab]) {
      const [kind, v] = [r[2].slice(0, r[2].indexOf(':')), r[2].slice(r[2].indexOf(':') + 1)];
      assert.ok(html.includes('data-' + kind + '="' + v + '"'), tab + ' ' + r[2]);
      assert.ok(r[3] && r[1], tab + ' ' + r[2] + ' has a label and a group');
    }
  }
});
test('a tool is pressed by the same control as its ribbon button', () => {
  assert.strictEqual(E.hubCraftToolSel('detail', 'act:tool:beam'), E.detailCraftAppSel('act:tool:beam'));
  assert.strictEqual(E.hubCraftToolSel('model', 'export:stl'), E.modelCraftAppSel('export:stl'));
  assert.strictEqual(E.hubCraftToolSel('markup', 'tool:cloud'), '.mc-tools [data-tool="cloud"]');
  assert.strictEqual(E.hubCraftToolSel('cad', 'cmd:FILLET'), '.cc-tools [data-cmd="FILLET"]');
  assert.strictEqual(E.hubCraftToolSel('cad', 'other:x'), null);
  assert.strictEqual(E.hubCraftToolSel('bim', 'act:x'), null);
});
test('the catalogue has them after the app\'s own commands, named where they are', () => {
  const items = E.hubCraftToolItems();
  assert.strictEqual(items.length, new Set(E.HUB_CRAFT_TOOLS.map((r) => r[0] + r[2])).size);
  const plate = items.filter((x) => x.craft.tab === 'detail' && /plate/i.test(x.name + x.desc));
  assert.ok(plate.length, 'a Detail plate tool');
  assert.ok(plate[0].where[0].startsWith('Detail › '));
  assert.ok(plate[0].id.startsWith('craft:detail:'));
});
test('why a tool cannot run: an app\'s edition is not served from a file', () => {
  const off = E.hubCraftToolOff('detail', 'act:new');
  assert.ok(off === '' || /served over the web/.test(off), off);
  assert.match(E.hubCraftToolOff('detail', 'bad'), /not a tool/);
});
test('a tool in two groups of its app is one entry, with both places', () => {
  const er = E.hubCraftToolItems().filter((x) => x.id === 'craft:cad:cmd:ERASE');
  assert.strictEqual(er.length, 1);
  assert.deepStrictEqual(er[0].where.sort(), ['CAD › Edit', 'CAD › Modify']);
});
