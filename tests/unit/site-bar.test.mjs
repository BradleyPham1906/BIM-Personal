import { test } from 'node:test';
import assert from 'node:assert';
import { loadEngine } from './helpers/engine.mjs';

const F = loadEngine();

test('the Site bar shows in the Site workspace; the place card there and in All tools', () => {
  assert.equal(F.bimSbrShown('site'), true);
  assert.equal(F.bimSbrShown('all'), false);
  assert.equal(F.bimSbrCardShown('all'), true);
  assert.equal(F.bimSbrCardShown('build'), false);
});

test('facing north is the inverse of the compass', () => {
  for (const tn of [0, 30, -45, 170]) {
    const c = F.bimCompass(F.bimSbrNorthYaw(tn), tn);
    assert.ok(c.heading < 1e-9 || c.heading > 360 - 1e-9, 'heading ' + c.heading);
    assert.equal(c.letter, 'N');
  }
  assert.equal(F.bimSbrNorthYaw(NaN), -0);
});

test('a zoom step is 80% in, 125% out, held from 2 m to 200 km', () => {
  assert.equal(F.bimSbrZoom(100, 1), 80);
  assert.equal(F.bimSbrZoom(100, -1), 125);
  assert.equal(F.bimSbrZoom(2.1, 1), 2);
  assert.equal(F.bimSbrZoom(190000, -1), 200000);
  assert.equal(F.bimSbrZoom(NaN, 1), 40);
});

test('the place card is for context objects only', () => {
  assert.equal(F.bimSbrCardFor(null), null);
  assert.equal(F.bimSbrCardFor({ name: 'Wall 1' }), null);
  const f = F.bimSbrCardFor({ name: 'B', context: { kind: 'buildings', height: 12, heightFrom: 'city', tags: { name: 'City Hall' } } });
  assert.equal(f.title, 'City Hall');
  assert.equal(f.kind, 'Building');
  assert.deepEqual(f.rows[0], ['Height', '12 m (measured)']);
});

test('the dialog counts the layers chosen', () => {
  assert.equal(F.bimSbrPicked([{ on: true }, { on: false }]), '1 layer selected');
  assert.equal(F.bimSbrPicked([{ on: true }, { on: true }]), '2 layers selected');
  assert.equal(F.bimSbrPicked(null), '0 layers selected');
});

test('the dialog, the menus and the card escape what they show', () => {
  const cards = F.bimCtxCards(['buildings', 'terrain'], { buildings: 'Buildings', terrain: 'Terrain' }, { kinds: { buildings: true } }, { buildings: 7 });
  const h = F.bimSbrLayersHtml(cards, { radius: 150, overpass: 'https://x/"a', onGround: true });
  assert.match(h, /data-sbr-kind="buildings" checked/);
  assert.match(h, /7 last time/);
  assert.match(h, /1 layer selected/);
  assert.match(h, /https:\/\/x\/&quot;a/);
  const m = F.bimSbrMenuHtml('basemap', { style: 'street', styles: [['off', 'Off'], ['street', 'Street']], edges: false });
  assert.match(m, /data-sbr="map:street" class="on"/);
  assert.match(m, /data-sbr="edges">/);
  const c = F.bimSbrCardHtml({ title: '<b>', kind: 'Road', rows: [['Width', '6 m']], credit: null, osmUrl: 'https://www.openstreetmap.org/way/1' });
  assert.match(c, /&lt;b&gt;/);
  assert.match(c, /Open in OpenStreetMap/);
});
