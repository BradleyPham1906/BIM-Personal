// V337: CIVIL, CivilCraft's whole browser edition in a frame (civil/civilcraft-app.js): its addresses, the hub's civil domain
import { test } from 'node:test';
import assert from 'node:assert';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const V = /civilcraft-app\/([^/]+)\//.exec(E.civilCraftAppUrl('https:', ''))[1];   // the pinned edition (tools/upstream_update.py moves it)

test('the edition opens only over http(s), under the runtime', () => {
  assert.strictEqual(E.civilCraftAppUrl('file:', 'https://x/runtime/'), null);
  assert.strictEqual(E.civilCraftAppUrl('https:', 'https://h/r/'), 'https://h/r/civilcraft-app/' + V + '/index.html');
});
test('CivilCraft\'s LandXML writer is found beside its page, in the core of the pinned version', () => {
  assert.strictEqual(E.civilCraftAppAgentUrl('http://h/runtime/civilcraft-app/' + V + '/index.html?x=1'),
    'http://h/runtime/civilcraft-app/' + V + '/assets/apps/civilcraft/' + V + '/civil-agent.js');
});
test('what is sent is named after the project, as a file name can be', () => {
  assert.strictEqual(E.civilCraftAppName('Main St'), 'Main St.xml');
  assert.strictEqual(E.civilCraftAppName('a/b:c'), 'a b c.xml');
  assert.strictEqual(E.civilCraftAppName(''), 'site.xml');
});
test('the civil domain is CivilCraft\'s alone: every line can be pressed and none collides', () => {
  const C = E.HUB_MANIFESTS.filter((m) => m.domain === 'civil');
  assert.ok(C.length >= 20, 'its tools are listed');
  for (const m of C) { assert.strictEqual(m.block, 'civilcraft', m.cap); assert.match(m.press, /^\[data-cmd="[a-z0-9-]+"\]$/, m.cap); }
  assert.deepStrictEqual(E.hubCollisions(E.HUB_MANIFESTS).filter((c) => c.domain === 'civil'), []);
  assert.strictEqual(E.hubPick(E.HUB_MANIFESTS, E.HUB_WINNERS, 'measure.length', 'civil'), 'civilcraft');
  assert.strictEqual(E.hubPick(E.HUB_MANIFESTS, E.HUB_WINNERS, 'measure.length', 'site'), 'app', 'the site stays the app\'s');
});
test('every pressed control is in the vendored page', async () => {
  const fs = await import('node:fs');
  const page = fs.readFileSync(new URL('../../runtime/civilcraft-app/' + V + '/index.html', import.meta.url), 'utf8');
  for (const m of E.HUB_MANIFESTS.filter((x) => x.block === 'civilcraft')) assert.ok(page.includes(m.press.slice(1, -1)), m.press);
  assert.ok(page.includes('data-help-open') && page.includes('data-settings-open'));
});
