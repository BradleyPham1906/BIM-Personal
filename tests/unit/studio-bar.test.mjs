import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();

test('V349f: the status bar names the view, the model\'s selection and what is going on', () => {
  const h = E.bimSbarHtml({ view: 'Project model', own: true, split: false, sel: 3, note: '' });
  assert.match(h, />Project model</);
  assert.match(h, />3 selected</);
  assert.match(h, />Ready</);
  assert.match(E.bimSbarHtml({ view: 'Project model', own: true, sel: 1 }), />1 selected</);
  assert.match(E.bimSbarHtml({ view: 'Project model', own: true, sel: 0 }), />Nothing selected</);
});

test('V349f: another view: no model selection, Split named, loading shown', () => {
  const h = E.bimSbarHtml({ view: '2D drawing', own: false, split: true, sel: 5, note: 'Starting up...' });
  assert.match(h, />2D drawing \| Project model</);
  assert.doesNotMatch(h, /selected/);
  assert.match(h, /busy" role="status"[^>]*>Starting up\.\.\.</);
  assert.match(E.bimSbarHtml({ view: 'A<b', own: false }), /A&lt;b/);
});

test('V349f: the prompt line: the model\'s prompt, a plain next step, or where another view\'s tools are', () => {
  assert.equal(E.bimSbarPrompt(true, 'Project model', ' LINE Specify first point: '), 'LINE Specify first point:');
  assert.equal(E.bimSbarPrompt(true, 'Project model', ''), 'Pick something in a view, or choose a tool from the ribbon');
  assert.equal(E.bimSbarPrompt(true, 'Project model', 'Ready'), 'Pick something in a view, or choose a tool from the ribbon');
  assert.equal(E.bimSbarPrompt(false, 'Site', 'ignored'), 'Site: its tools are on the ribbon, its panels in the docks');
});
