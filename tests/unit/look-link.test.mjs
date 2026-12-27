/* V401: a design as a link to look at (src/js/engine/io/look-link.js): what is packed, how small, that it reads back, and what stays out of it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine(), plain = (o) => JSON.parse(JSON.stringify(o));
const box = (w, h, d) => ({ v: [[0, 0, 0], [w, 0, 0], [w, 0, d], [0, 0, d], [0, h, 0], [w, h, 0], [w, h, d], [0, h, d]], f: [[0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]] });
const part = (B, p, x = {}) => ({ ...B, p, col: '#88aacc', name: 'Mass', use: 'Homes', ...x });
const unpack = (t) => JSON.parse(zlib.inflateRawSync(Buffer.from(t.split('.')[1], 'base64url')).toString());

test('a design is packed about its own middle, in whole centimetres; the same shape is kept once', () => {
  const B = box(20, 9, 10), D = plain(E.bimLnkPack([part(B, [486000, 0, 4420000]), part(B, [486030, 9, 4420000], { name: 'Tower' })], { name: 'Mill', lot: [[[486000, 4420000], [486050, 4420000], [486050, 4420010]]] }));
  assert.equal(D.m.length, 1); assert.deepEqual(D.o.map((o) => o.slice(0, 7)), [[0, -2500, 0, -500, 0, 'Mass', 'Homes'], [0, 500, 900, -500, 0, 'Tower', 'Homes']]);
  assert.deepEqual(D.lot, [[-2500, -500, 2500, -500, 2500, 500]]); assert.doesNotMatch(JSON.stringify(D), /486|4420/); assert.deepEqual(D.m[0][1].slice(0, 5), [4, 0, 1, 2, 3]);
});
test('a neighbour is marked and does not move the middle; nothing drawn, or only neighbours, gives no link', () => {
  const B = box(10, 3, 10), D = plain(E.bimLnkPack([part(B, [0, 0, 0]), part(B, [90, 0, 0], { near: true, name: '', use: '' })], {}));
  assert.equal(D.o[0][1], -500); assert.equal(D.o[1][7], 1); assert.equal(D.o[0].length, 7);
  assert.equal(E.bimLnkPack([], {}), null); assert.equal(E.bimLnkPack([part(B, [0, 0, 0], { near: true })], {}), null);
});
test('faces that fall to nothing at a centimetre are dropped, and a colour that is not one is grey', () => {
  const D = plain(E.bimLnkPack([part({ v: [[0, 0, 0], [5, 0, 0], [5, 0, 5], [5, 0, 5.001]], f: [[0, 1, 2, 3], [1, 2, 3], [0, 1]] }, [0, 0, 0], { col: 'red;x' })], {}));
  assert.deepEqual(D.m[0][1], [3, 0, 1, 2]); assert.deepEqual(D.c, ['#b8c0c8']); assert.equal(D.tris, 1);
});
test('the text is what an address may hold and reads back whole; a town of forty masses is a short link', async () => {
  const L = []; for (let i = 0; i < 40; i++) L.push(part(box(12 + i % 7, 9 + i % 5, 14), [i % 8 * 25, 0, Math.floor(i / 8) * 30], { name: 'Mass ' + (i + 1) }));
  const D = E.bimLnkPack(L, { name: 'Town \u2014 <b>x</b>', nums: [['Homes', '120', '']] }), t = await E.bimLnkText(D), back = unpack(t);
  assert.match(t, /^1\.[A-Za-z0-9_-]+$/); assert.equal(back.tris, undefined); assert.equal(back.n, 'Town \u2014 <b>x</b>'); assert.equal(back.o.length, 40); assert.deepEqual(back.k, [['Homes', '120', '']]);
  assert.ok(t.length < 2500, 'letters: ' + t.length); assert.equal(E.bimLnkFit('x'.repeat(8000)), 'good'); assert.equal(E.bimLnkFit('x'.repeat(8001)), 'long'); assert.equal(E.bimLnkFit('x'.repeat(60001)), 'file');
});
test('the page kept in the app is the page published, it may reach nothing, and it takes a design as one file', () => {
  const page = fs.readFileSync(new URL('../../src/look/look.html', import.meta.url), 'utf8'), kept = E.BIM_LNK_PAGE;
  assert.equal(kept, page); assert.match(page, /default-src 'none'/); assert.doesNotMatch(page, /\binnerHTML\b|\bfetch\(|https?:\/\//);
  const f = E.bimLnkFile(page, '1.abc-_'); assert.ok(f.includes('type="text/plain">1.abc-_</script>')); assert.equal(f.length, page.length + 7);
  assert.throws(() => E.bimLnkFile(page, '</script><script>alert(1)')); assert.throws(() => E.bimLnkFile('', '1.a'));
});
test('the window says what a link is, and when it is long, too big or cannot be', () => {
  const h = (o) => E.bimLnkHtml({ st: 'ready', nums: true, near: false, has: false, len: 2140, fit: 'good', share: true, ...o }, E.bimEsc);
  assert.match(h({}), /The link is ready/); assert.match(h({}), /anyone who has the link can see it/); assert.match(h({}), /data-lnk="share"/); assert.doesNotMatch(h({}), /data-lnktick="near"/);
  assert.match(h({ fit: 'long', len: 31000 }), /31,000 letters/); assert.doesNotMatch(h({ fit: 'file' }), /data-lnk="copy"/); assert.match(h({ st: 'none' }), /Draw a mass first/); assert.doesNotMatch(h({ st: 'none' }), /data-lnk="copy"/);
  assert.match(h({ st: 'wait' }), /data-lnk="copy" disabled/); assert.doesNotMatch(h({ st: 'bad', why: '<img src=x>' }), /<img/); assert.match(h({ has: true, near: true }), /can show where it is/);
});
