/* V218 WO-04: a tileset read into the model's frame (src/js/engine/map/tiles3d-layer.js). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, a + ' is not ' + b);
const D = Math.PI / 180;

test('an Earth-centred point lands east, north and up of the site', () => {
  const F = X.bimTilFrame(true, { lat: 40, lon: -75 }, 0);
  const O = X.bimTilEcef(-75 * D, 40 * D, 0);
  let p = X.bimTilToModel(F, X.bimTilEcef(-75 * D, 40 * D, 100));
  near(p[0], 0, 1e-6); near(p[1], 100, 1e-6); near(p[2], 0, 1e-6);
  /* a small step east along the parallel: +x; north: -z (bimGeoToModel's convention) */
  p = X.bimTilToModel(F, X.bimTilEcef((-75 + 0.001) * D, 40 * D, 0));
  assert.ok(p[0] > 80 && Math.abs(p[2]) < 0.5, 'east ' + p);
  p = X.bimTilToModel(F, X.bimTilEcef(-75 * D, 40.001 * D, 0));
  assert.ok(p[2] < -100 && Math.abs(p[0]) < 0.5, 'north ' + p);
  /* true north turns the plan */
  const F2 = X.bimTilFrame(false, null, 90);
  p = X.bimTilToModel(F2, [10, 0, 0]);
  near(p[0], 0, 1e-9); near(p[2], 10, 1e-9);
  assert.equal(X.bimTilFrame(true, null, 0), null);
});

test('sphere, box and region volumes become spheres; transforms apply', () => {
  const F = X.bimTilFrame(false, null, 0);
  const T = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 5, 6, 7, 1];
  assert.deepEqual(X.bimTilVolume({ sphere: [1, 2, 3, 4] }, T, F), [6, 10, -8, 4]);
  const b = X.bimTilVolume({ box: [0, 0, 0, 3, 0, 0, 0, 4, 0, 0, 0, 0] }, X.BIM_TIL_I || [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], F);
  near(b[3], 5);
  const FE = X.bimTilFrame(true, { lat: 0, lon: 0 }, 0);
  const r = X.bimTilVolume({ region: [-0.0001, -0.0001, 0.0001, 0.0001, 0, 20] }, null, FE);
  near(r[1], 10, 1e-3); near(r[0], 0, 1e-3);
  assert.ok(r[3] > 880 && r[3] < 920, 'region radius ' + r[3]);
  assert.equal(X.bimTilVolume({ region: [0, 0, 1, 1, 0, 1] }, null, F), null);
});

test('the tree resolves addresses, keeps refinement and marks external tilesets', () => {
  const F = X.bimTilFrame(false, null, 0), S = { id: 's', meta: {} };
  const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const t = X.bimTilTree({ geometricError: 50, refine: 'add', boundingVolume: { sphere: [0, 0, 0, 10] }, content: { uri: 'a/root.glb' },
    children: [{ geometricError: 0, boundingVolume: { sphere: [0, 0, 0, 5] }, content: { url: '../more/tileset.json' } }] }, 'https://x.example/t/tileset.json', I, F, S, 0);
  assert.equal(t.refine, 'ADD');
  assert.equal(t.content.uri, 'https://x.example/t/a/root.glb');
  assert.equal(t.children[0].content.uri, 'https://x.example/more/tileset.json');
  assert.ok(S.meta['https://x.example/more/tileset.json'].ext === t.children[0]);
  assert.throws(() => X.bimTilTree({ boundingVolume: { region: [0, 0, 1, 1, 0, 1] } }, 'https://x/', I, F, S, 0), /Earth-centred/);
});

test('a b3dm gives its glb and RTC_CENTER; other bytes are refused', () => {
  const ft = Buffer.from(JSON.stringify({ BATCH_LENGTH: 0, RTC_CENTER: [1, 2, 3] }) + '  ');
  const glb = Buffer.from('glTF\x02\x00\x00\x00rest');
  const h = Buffer.alloc(28); h.write('b3dm', 0); h.writeUInt32LE(1, 4); h.writeUInt32LE(28 + ft.length + glb.length, 8); h.writeUInt32LE(ft.length, 12);
  const all = Buffer.concat([h, ft, glb]), ab = all.buffer.slice(all.byteOffset, all.byteOffset + all.length);
  const B = X.bimTilGlb(ab);
  assert.deepEqual(B.rtc, [1, 2, 3]);
  assert.equal(Buffer.from(B.glb).toString('latin1', 0, 4), 'glTF');
  assert.throws(() => X.bimTilGlb(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]).buffer), /Not a glb or b3dm/);
});

test('stored sources keep http(s) addresses only', () => {
  assert.deepEqual(X.bimTilClean([{ id: 'a', url: 'https://x/tileset.json', credit: 'C', hOff: 'x' }, { url: 'file:///etc' }, 5]),
    [{ id: 'a', url: 'https://x/tileset.json', credit: 'C', on: true, hOff: null }]);
});
