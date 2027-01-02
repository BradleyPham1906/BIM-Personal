// V416 (docs/work-orders/v416/SPEC.md): the faults the old browser checks found, the parts that need no page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine(), read = (f) => fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const names = (q, n) => E.bimCmdSearch(q, n || 5).map((r) => r.name);

test('an older project is read once every file is ready, not in the middle of the start', () => {
  const s = read('src/js/engine/core/state.js');
  assert.ok(!/^\s*(\}else )?bimApplyStoredState\(/m.test(s.slice(s.indexOf('var A3D_BOOT_V2=null'))), 'nothing is read while the files are still being set up');
  assert.match(E.bimStoreStart.toString(), /^function bimStoreStart\(\)\s*\{\s*bimStoreOld\(\);/);
});

test('the search puts our own command before a sister app\'s that fits as well', () => {
  assert.equal(names('export pdf')[0], 'EXPORTPDF');
  assert.ok(E.bimCmdRank({ craft: { tab: 'cad' } }, 4) > E.bimCmdRank({}, 5), 'by a step');
  assert.ok(E.bimCmdRank({ craft: { tab: 'cad' } }, 0) < E.bimCmdRank({}, 4), 'and its whole name still leads our loose match');
});

test('a slip of the keys in one of our names is offered, though an app\'s tool has those letters somewhere', () => {
  const ours = { it: {}, s: 8, typo: true }, loose = { it: { craft: {} }, s: 9 }, close = { it: { craft: {} }, s: 5 };
  assert.deepEqual(E.bimCmdDirect([loose, ours], 1), [ours]); assert.deepEqual(E.bimCmdDirect([close, ours], 1), [close]);
  assert.equal(E.bimCmdSearch('filet', 5)[0].name, 'FILLET');
});

test('a sister app\'s tool is still found by its own name', () => {
  assert.ok(E.bimCmdSearch('sheet metal', 8).some((r) => /metal/i.test(r.name)));
});

test('DONUT is listed once', () => {
  assert.equal(read('src/js/shell/shell.js').split("['DONUT',").length - 1, 1);
});

test('the time zone of the place comes back after an undo to a state kept before it was found', () => {
  E.A3D.site = { name: 'Site', lat: 39.95, lon: -75.16, sun: {} };
  E.A3D_STU.have = { key: E.bimStuKey(), g: { tz: -5, zone: 'America/New_York' }, h: -5 };
  assert.equal(E.bimStuZoneBack(), true); assert.equal(E.A3D.site.sun.tz, -5);
  assert.equal(E.bimStuZoneBack(), false, 'one that is there is left alone');
  E.A3D.site.sun = {}; E.A3D_STU.have.key = 'elsewhere';
  assert.equal(E.bimStuZoneBack(), false, 'and another place\'s is not used');
});

test('the pinned tools are a panel of the ribbon, and none pinned is no panel', () => {
  assert.equal(E.bimRibPinned([], String, String, true), '');
  const h = E.bimRibPinned(['bim:wall'], () => 'Wall', () => '', true);
  assert.match(h, /data-ribact="bim:wall"/); assert.match(h, />Pinned</);
});

test('the guide names no command the app has not got', () => {
  const have = new Set(JSON.parse(read('docs/data/catalog.json')).commands.map((c) => c.name));
  for (const n of ['TRIBAREA', 'LOAD', 'SUPPORT', 'ANALYZEOFF']) assert.ok(have.has(n) || !read('docs/src/bim.md').includes('`' + n + '`'), n);
});
