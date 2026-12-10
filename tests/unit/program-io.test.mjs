// V234 WO-08: a programme sheet read from CSV (RFC 4180) and the bubble diagram written as SVG (bim/program-io.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();

test('RFC 4180: quoted commas, line breaks and doubled quotes; CRLF or LF; a blank last line is not a row', () => {
  assert.deepEqual(E.bimPgCsv('a,b\r\n"x, y","say ""hi"""\r\n"two\nlines",3\r\n'), [['a', 'b'], ['x, y', 'say "hi"'], ['two\nlines', '3']]);
  assert.deepEqual(E.bimPgCsv('﻿a,b\nc,'), [['a', 'b'], ['c', '']]);
  assert.deepEqual(E.bimPgCsv(''), []);
});

test('a sheet\'s rows as programme items: named columns, the area, numeric extra columns as parameters', () => {
  const r = E.bimPgCsvItems(E.bimPgCsv('Room,Count,Area (m2),Group,Privacy,Noise,Notes\nOffice,4,12,Work,3,1,quiet\nLobby,,40,Public,1,5,\n,2,10,,,,\nMeeting,1.7,abc,Work,,2,'));
  assert.equal(r.items.length, 3);
  assert.deepEqual(r.items[0], { use: 'Office', count: 4, areaMin: 12, areaMax: 12, params: { Privacy: 3, Noise: 1 }, group: 'Work', rationale: 'quiet' });
  assert.equal(r.items[1].count, 1);
  assert.deepEqual([r.items[2].count, r.items[2].areaMin, r.items[2].params], [1, null, { Noise: 2 }]);
  assert.deepEqual(r.skipped, [{ row: 4, why: 'no use' }]);
  assert.deepEqual(r.params, ['Privacy', 'Noise']);
  assert.equal(E.bimPgCsvItems(E.bimPgCsv('a,b\n1,2')).items.length, 0);
});

test('the diagram as SVG: a circle per building and room, a line per link, text escaped', () => {
  const s = E.bimPgSvg({ parents: [{ name: 'A & B', cx: 0, cy: 0, R: 10 }], links: [{ a: [0, 0], b: [3, 0], strength: 1, suggested: true }],
    nodes: [{ label: '<Office>', x: 0, y: 0, r: 2 }, { label: 'Lobby', x: 3, y: 0, r: 2, pinned: true }] }, 10);
  assert.match(s, /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="240" height="240"/);
  assert.equal((s.match(/<circle/g) || []).length, 3);
  assert.equal((s.match(/<line/g) || []).length, 1);
  assert.match(s, /stroke-width="4" stroke-dasharray="5 4"/);
  assert.match(s, /A &amp; B/); assert.match(s, /&lt;Office&gt;/);
});
