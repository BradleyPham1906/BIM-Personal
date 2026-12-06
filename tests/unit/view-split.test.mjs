import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();

test('V349e: the page tab that is on follows the view, a sheet and a schedule', () => {
  assert.equal(E.bimPageTabOf('own', false, false), 'model');
  assert.equal(E.bimPageTabOf('own', true, true), 'sheets');
  assert.equal(E.bimPageTabOf('own', false, true), 'schedules');
  assert.equal(E.bimPageTabOf('quantities', false, false), 'takeoff');
  assert.equal(E.bimPageTabOf('sheets', true, false), 'markup');
  assert.equal(E.bimPageTabOf('drawing', false, false), '');
});

test('V349e: five page tabs, the current one marked', () => {
  const h = E.bimPageTabsHtml('schedules');
  assert.deepEqual([...h.matchAll(/data-pt="([a-z]+)"/g)].map((m) => m[1]), ['model', 'sheets', 'schedules', 'takeoff', 'markup']);
  assert.match(h, /class="a3d-pt on"[^>]*data-pt="schedules"/);
  assert.equal((h.match(/ on"/g) || []).length, 1);
});

test('V349e: Split is offered only beside another view, and says whether it is on', () => {
  assert.equal(E.bimSplitBtnHtml('own', false), '');
  assert.equal(E.bimSplitBtnHtml('', false), '');
  assert.match(E.bimSplitBtnHtml('drawing', false), /aria-pressed="false" data-ribview="split"/);
  assert.match(E.bimSplitBtnHtml('site', true), /a3d-vt-split on" aria-pressed="true"/);
});

test('V349e: the model keeps half of the drawing area, whatever margin it has now', () => {
  assert.equal(E.bimSplitMargin(1200, 0), 600);
  assert.equal(E.bimSplitMargin(600, 600), 600);
  assert.equal(E.bimSplitMargin(0, 0), 0);
});

test('V349e: the views row carries the switch before the loading note', () => {
  const h = E.bimViewsRowHtml(['own', 'drawing'], 'drawing', 'All tools', 'Starting up...', '<b id="x"></b>');
  assert.ok(h.indexOf('<b id="x">') > h.indexOf('data-ribview="drawing"') && h.indexOf('<b id="x">') < h.indexOf('Starting up'));
});
