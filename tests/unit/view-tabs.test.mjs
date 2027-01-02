import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();

test('V349b: the view on screen follows the tab and BimCraft', () => {
  assert.equal(E.bimViewOfTab('civil', false), 'site');
  assert.equal(E.bimViewOfTab('markup', false), 'own', 'V426: no Markup view');
  assert.equal(E.bimViewOfTab('arch', false), 'own');
  assert.equal(E.bimViewOfTab('civil', true), 'building');
});

test('V349b: a workspace\'s views, in order; All tools has every view', () => {
  assert.deepEqual(E.bimViewsFor({ id: 'build', tabs: ['arch', 'struct', 'detail'] }), ['own', 'building', 'steel']);
  assert.deepEqual(E.bimViewsFor({ id: 'issue', tabs: ['cad', 'markup', 'a3dview'] }), ['own', 'drawing']);
  assert.equal(E.bimViewsFor({ id: 'all', tabs: null }).length, 8);
  assert.equal(E.bimViewsFor(null).length, 8);
});

test('V349b: the row names the workspace, marks the view, adds one outside the workspace, and says when it loads', () => {
  const h = E.bimViewsRowHtml(['own', 'site'], 'quantities', 'Site', 'Starting up...');
  assert.match(h, /a3d-vt-ws">Site</);
  assert.match(h, /class="a3d-vt on" aria-selected="true" data-ribview="quantities">Quantities/);
  assert.match(h, /data-ribview="own">Project model/);
  assert.match(h, /Starting up\.\.\./);
  assert.match(E.bimViewsRowHtml(['own'], 'own', 'A<b', ''), /A&lt;b</);
});
