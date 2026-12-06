// V337: CIVIL, CivilCraft's whole browser edition in a frame (civil/civilcraft-app.js): its addresses, the hub's civil domain
import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const V = /civilcraft-app\/([^/]+)\//.exec(E.civilCraftAppUrl('https:', ''))[1];   // the pinned edition (tools/upstream_update.py moves it)
const C = fs.readdirSync(new URL('../../runtime/civilcraft-app/' + V + '/assets/apps/civilcraft/', import.meta.url))[0];   // the edition's core folder (0.12.1 named it by the version, 0.13.0 by major.minor)

test('the edition opens only over http(s), under the runtime', () => {
  assert.strictEqual(E.civilCraftAppUrl('file:', 'https://x/runtime/'), null);
  assert.strictEqual(E.civilCraftAppUrl('https:', 'https://h/r/'), 'https://h/r/civilcraft-app/' + V + '/index.html');
});
test('CivilCraft\'s LandXML writer is found beside its page, in the core of the pinned version', () => {
  assert.strictEqual(E.civilCraftAppAgentUrl('http://h/runtime/civilcraft-app/' + V + '/index.html?x=1'),
    'http://h/runtime/civilcraft-app/' + V + '/assets/apps/civilcraft/' + C + '/civil-agent.js');
});
test('what is sent is named after the project, as a file name can be', () => {
  assert.strictEqual(E.civilCraftAppName('Main St'), 'Main St.xml');
  assert.strictEqual(E.civilCraftAppName('a/b:c'), 'a b c.xml');
  assert.strictEqual(E.civilCraftAppName(''), 'site.xml');
});
test('the civil domain is CivilCraft\'s: every line of it can be pressed, every overlap with the app chosen for it (V337b)', () => {
  const C = E.HUB_MANIFESTS.filter((m) => m.domain === 'civil' && m.block === 'civilcraft');
  assert.ok(C.length >= 20, 'its tools are listed');
  for (const m of C) assert.match(m.press, /^\[data-cmd="[a-z0-9-]+"\]$/, m.cap);
  const A = E.HUB_MANIFESTS.filter((m) => m.domain === 'civil' && m.block === 'app');
  assert.ok(A.length >= 9, 'the app\'s overlaps are listed');
  for (const m of A) { assert.ok(m.act || (m.cmds && m.cmds.length), m.cap); assert.strictEqual(E.hubPick(E.HUB_MANIFESTS, E.HUB_WINNERS, m.cap, 'civil'), 'civilcraft', m.cap); }
  for (const c of E.hubCollisions(E.HUB_MANIFESTS).filter((x) => x.domain === 'civil')) assert.ok(E.HUB_WINNERS[c.cap + '@civil'], c.cap);
  assert.strictEqual(E.hubPick(E.HUB_MANIFESTS, E.HUB_WINNERS, 'measure.length', 'civil'), 'civilcraft');
  assert.strictEqual(E.hubPick(E.HUB_MANIFESTS, E.HUB_WINNERS, 'measure.length', 'site'), 'app', 'the site stays the app\'s');
});
test('every pressed control is in the vendored page', async () => {
  const fs = await import('node:fs');
  const page = fs.readFileSync(new URL('../../runtime/civilcraft-app/' + V + '/index.html', import.meta.url), 'utf8');
  for (const m of E.HUB_MANIFESTS.filter((x) => x.block === 'civilcraft')) assert.ok(page.includes(m.press.slice(1, -1)), m.press);
  assert.ok(page.includes('data-help-open') && page.includes('data-settings-open'));
});
test('V337c: the same ground has the same signature whenever it is written', () => {
  const a = '<LandXML version="1.2" date="2026-12-05" time="10:00:00"><Surface name="G"/></LandXML>';
  const b = '<LandXML version="1.2" date="2027-01-01" time="11:11:11"><Surface name="G"/></LandXML>';
  assert.strictEqual(E.civilCraftAppSig(a), E.civilCraftAppSig(b));
  assert.notStrictEqual(E.civilCraftAppSig(a), E.civilCraftAppSig(a.replace('"G"', '"H"')));
});
test('V337c: Civil\'s existing ground, unchanged since it was sent, is left out of what comes back', () => {
  // a stand-in for the DOM: surfaces in order, each removable
  const doc = (n) => { const kids = []; const root = { removeChild: (c) => kids.splice(kids.indexOf(c), 1) };
    for (let i = 0; i < n; i++) kids.push({ name: 'S' + i, parentNode: root });
    return { getElementsByTagNameNS: () => kids.slice(), kids }; };
  let d = doc(2); const ser = (x) => x.kids.map((k) => k.name).join(',');
  assert.strictEqual(E.civilCraftAppDropFirst('x', true, () => d, ser), 'S1');
  d = doc(2); assert.strictEqual(E.civilCraftAppDropFirst('x', false, () => d, ser), 'S0,S1');
  d = doc(1); assert.strictEqual(E.civilCraftAppDropFirst('x', true, () => d, ser), null, 'nothing new');
});
test('V337c: Civil is a tab of the app\'s ribbon after the app\'s own, its tools in panels, each run by the hub', () => {
  const model = E.hubRibbonModel([{ id: 'arch', name: 'Architecture', panels: [] }, { id: 'struct', name: 'Structure', panels: [] }], E.HUB_MANIFESTS, E.HUB_CRAFTS);
  assert.deepStrictEqual(model.map((t) => t.name), ['Architecture', 'Structure', 'Civil', 'CAD', 'Parts', 'Takeoff', 'Markup', 'Model', 'Detail']);
  const civil = model[2];
  assert.deepStrictEqual(civil.panels.map((p) => p.title), ['Ground', 'Design', 'Networks', 'Water and Earth', 'Survey and GIS', 'View', 'Export']);
  const tools = civil.panels.flatMap((p) => p.big);
  assert.strictEqual(tools.length, E.HUB_MANIFESTS.filter((m) => m.block === 'civilcraft').length);
  for (const t of tools) assert.match(t.id, /^hub:[a-z0-9.]+@civil$/);
  assert.strictEqual(model[0].panels.length, 0, 'the app\'s own tabs get no Civil tool');
});
