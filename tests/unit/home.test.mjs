import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();

test('V349a: the greeting follows the hour', () => {
  assert.equal(E.bimHomeGreeting(5), 'Good morning');
  assert.equal(E.bimHomeGreeting(11), 'Good morning');
  assert.equal(E.bimHomeGreeting(12), 'Good afternoon');
  assert.equal(E.bimHomeGreeting(17), 'Good afternoon');
  assert.equal(E.bimHomeGreeting(18), 'Good evening');
  assert.equal(E.bimHomeGreeting(2), 'Good evening');
});

test('V349a: only the page sections, folded, are kept', () => {
  assert.deepEqual(E.bimHomeFoldParse('{"ws":true,"quick":false,"x":true}'), { ws: true });
  assert.deepEqual(E.bimHomeFoldParse('not json'), {});
  assert.deepEqual(E.bimHomeFoldParse(null), {});
});

test('V349a: a card per workspace but All tools, numbered, with each chip once', () => {
  const cards = E.bimHomeWsCards([
    { id: 'all', name: 'All tools', tabs: null },
    { id: 'build', name: 'Design and build', tabs: ['arch', 'struct', 'a3dview', 'detail'] },
    { id: 'price', name: 'Report and price', tabs: ['takeoff', 'a3dview'] }
  ], 'price');
  assert.equal(cards.length, 2);
  assert.deepEqual(cards.map((c) => c.n), [1, 2]);
  assert.deepEqual(cards[0].chips, ['Building', 'Detail']);
  assert.equal(cards[0].cur, false);
  assert.equal(cards[1].cur, true);
  assert.ok(cards[0].text.length > 10);
});

test('V349a: the apps with work kept come from the project record', () => {
  assert.deepEqual(E.bimHomeAppsWith({ v: 1, apps: { civil: {}, markup: {} }, links: {} }), ['Civil', 'Markup']);
  assert.deepEqual(E.bimHomeAppsWith(null), []);
});

test('V349a: the page escapes names and says when no project is open', () => {
  const h = E.bimHomeHtml({ now: new Date(2026, 11, 6, 9), fold: { help: true }, cards: '', active: null, apps: [], ws: [] });
  assert.match(h, /Good morning/);
  assert.match(h, /No project is open/);
  assert.match(h, /data-hmsec="help"[^>]*>/);
  assert.match(h, /hm-sec hm-folded" data-hmsec="help"/);
  assert.match(h, /New project in the drawing space/);
  const a = E.bimHomeHtml({ now: new Date(2026, 11, 6, 20), fold: {}, cards: '<i>c</i>', active: { name: 'A<b>', objs: 3, file: null }, apps: ['Civil'], ws: [] });
  assert.match(a, /A&lt;b&gt;/);
  assert.match(a, /<dd>Civil<\/dd>/);
  assert.match(a, /Open the drawing space/);
});
