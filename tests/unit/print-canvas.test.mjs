/* 2026-12-27: a plan took 10 s to print on GitHub's machines, all of it in toDataURL: the picture was fetched back from
   the graphics side. The canvases a print is made on ask for their pixels in memory, from their first getContext on. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

test('the canvas pictures are drawn on keeps its pixels in memory, and is made once', () => {
  const E = loadEngine(), was = document.createElement, asked = [];
  document.createElement = function (t) {
    return t === 'canvas' ? { width: 0, height: 0, getContext: (k, o) => { asked.push([k, o]); return {}; } } : was.apply(document, arguments);
  };
  try {
    const a = E.bimGetScratchCanvas(30, 20), b = E.bimGetScratchCanvas(40, 20);
    assert.deepEqual(asked, [['2d', { willReadFrequently: true }]]);
    assert.equal(a, b); assert.equal(b.width, 40); assert.equal(b.height, 20);
  } finally { document.createElement = was; }
});
