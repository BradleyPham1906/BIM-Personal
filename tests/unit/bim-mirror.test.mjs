// V319: the panel mirror (bim/bim-mirror.js): what a copy keeps and what it stands in for
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();

test('a copy keeps attributes but not handlers, ids or autofocus', () => {
  assert.ok(E.bimMirAttrOk('class') && E.bimMirAttrOk('data-ws-command') && E.bimMirAttrOk('aria-selected') && E.bimMirAttrOk('value'));
  assert.ok(!E.bimMirAttrOk('onclick') && !E.bimMirAttrOk('ONLOAD') && !E.bimMirAttrOk('id') && !E.bimMirAttrOk('for') && !E.bimMirAttrOk('autofocus'));
});
test('scripts and styles are left out, media stand in as a blank, the rest copied', () => {
  assert.equal(E.bimMirKind('SCRIPT'), 'skip'); assert.equal(E.bimMirKind('style'), 'skip');
  assert.equal(E.bimMirKind('CANVAS'), 'media'); assert.equal(E.bimMirKind('iframe'), 'media');
  assert.equal(E.bimMirKind('DIV'), 'copy'); assert.equal(E.bimMirKind('select'), 'copy');
});
