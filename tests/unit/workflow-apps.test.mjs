import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();

test('V350c: the apps\' own items, each with its app and one way in', () => {
  const L = E.BIM_WF_APPS;
  assert.deepEqual(L.map((x) => x.k), ['clash', 'steelclash', 'interference', 'office', 'kits', 'instructions', 'bcf', 'review']);
  L.forEach((x) => {
    assert.equal([x.press, x.open, x.run].filter(Boolean).length, 1, x.k + ' has one way in');
    assert.ok(x.name && x.app && x.what && x.block, x.k);
  });
  assert.equal(L.find((x) => x.k === 'office').run, 'OFFICESTANDARD');
  assert.equal(L.find((x) => x.k === 'clash').open, 'details[data-clash-details]', 'BIM\'s clash check is a fold of its left panel');
  assert.match(L.find((x) => x.k === 'review').need, /sheet is open/);
});

test('V350c: an item opens only from a page served over the web, and not when its app failed', () => {
  const it = E.BIM_WF_APPS[0];
  assert.equal(E.bimWfAppOff(it, 'https:'), '');
  assert.equal(E.bimWfAppOff(it, 'http:'), '');
  assert.match(E.bimWfAppOff(it, 'file:'), /served over the web/);
  assert.match(E.bimWfAppOff(it, 'https:', true), /did not start/);
  assert.match(E.bimWfAppOff(null, 'https:'), /not an item/);
});

test('V350c: the Apps tab lists every item, greyed with why when it cannot open', () => {
  const on = E.bimWfAppsHtml(E.BIM_WF_APPS, () => '');
  assert.equal((on.match(/data-wfapp="/g) || []).length, 8);
  assert.doesNotMatch(on, /disabled/);
  assert.match(on, /<b>Site instructions<\/b> <small>Takeoff<\/small>/);
  const off = E.bimWfAppsHtml(E.BIM_WF_APPS.slice(0, 1), (x) => x.app + ' opens only <here>');
  assert.match(off, /data-wfapp="clash" disabled title="BIM opens only &lt;here&gt;"/);
  assert.match(off, /<p>BIM opens only &lt;here&gt;<\/p>/);
});
