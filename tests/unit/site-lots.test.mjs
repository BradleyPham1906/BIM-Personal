/* site-lots.test.mjs -- V370: the lot an address is in (src/js/engine/map/site-lots.js) and the owners' names that are never kept
   (properties/map-address-site-data.js). The cases of docs/work-orders/v370/SPEC.md part 4, and C-12's. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();
const fn = (n) => X[n];
const same = (f, ...a) => { const b = JSON.stringify(a), r = f(...a); assert.equal(JSON.stringify(a), b, 'the input was changed'); return r; };

const T = [{ id: 'us', box: [-125, 24, -66, 50] }, { id: 'phl', box: [-75.29, 39.86, -74.95, 40.14] }, { id: 'nl', box: [3.3, 50.7, 7.3, 53.6] }];
const sq = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]];
const lot = (i, ...r) => ({ i, rings: r.map((p, k) => ({ pts: p, hole: k > 0 })) });

test('WO-01 bimSlFor: the services that cover a place, the most local first', () => {
  const f = fn('bimSlFor'); assert.deepEqual(same(f, T, 39.95, -75.16).map((s) => s.id), ['phl', 'us']); assert.deepEqual(f(T, 52.37, 4.895).map((s) => s.id), ['nl']);
});
test('WO-01 bimSlFor: an edge counts, nowhere and no place give none', () => {
  const f = fn('bimSlFor'); assert.deepEqual(f(T, 39.86, -75.29).map((s) => s.id), ['phl', 'us']); assert.deepEqual(f(T, -33.87, 151.2), []); assert.deepEqual(f(T, null, undefined), []); assert.deepEqual(f([], 40, -75), []);
});
test('WO-02 bimSlPick: the lot the point is in, the smaller of two', () => {
  const f = fn('bimSlPick'), L = [lot(4, sq(-50, -50, 100, 100)), lot(7, sq(-5, -5, 20, 20)), lot(9, sq(60, 0, 10, 10))];
  assert.deepEqual(same(f, L, [0, 0], 30), { i: 7, d: 0 }); assert.deepEqual(f(L, [-20, 0], 30), { i: 4, d: 0 });
});
test('WO-02 bimSlPick: in the street, the nearest within reach', () => {
  const f = fn('bimSlPick'), L = [lot(1, sq(10, 0, 20, 20)), lot(2, sq(-40, 0, 20, 20))];
  assert.deepEqual(f(L, [0, 10], 30), { i: 1, d: 10 }); assert.equal(f(L, [0, 10], 9.9), null); assert.equal(f([], [0, 0], 30), null);
  const c = f([lot(1, sq(3, 4, 10, 10))], [0, 0], 30); assert.equal(c.i, 1); assert.ok(Math.abs(c.d - 5) < 1e-9, 'to the corner: ' + c.d);
});
test('WO-02 bimSlPick: a hole is not the lot', () => {
  const f = fn('bimSlPick'), L = [lot(3, sq(0, 0, 30, 30), sq(10, 10, 10, 10))]; const r = f(L, [15, 14], 30); assert.equal(r.i, 3); assert.ok(Math.abs(r.d - 4) < 1e-9); assert.equal(f(L, [15, 14], 3), null); assert.equal(f(L, [5, 5], 0).d, 0);
});
const PH = { keep: { id: 'parcelid', address: 'address', area: 'gross_area' }, limits: { district: 'long_code' } };
const NY = { keep: { id: 'BBL', address: 'Address', area: 'LotArea' }, limits: { district: 'ZoneDist1', farRes: 'ResidFAR', far: 'CommFAR' } };
test('WO-03 bimSlKeep: only the number, the address and the area; never an owner', () => {
  const f = fn('bimSlKeep'), p = { parcelid: 12345, address: '  1234   MARKET ST ', gross_area: 36839, owner1: 'A NAME', owner2: 'ANOTHER', bldg_desc: 'OFF' };
  assert.deepEqual(same(f, p, PH), { id: '12345', address: '1234 MARKET ST', area: '36839' }); assert.equal(JSON.stringify(f(p, PH)).includes('NAME'), false);
});
test('WO-03 bimSlKeep: what is empty or missing is left out', () => {
  const f = fn('bimSlKeep'); assert.deepEqual(f({ parcelid: 0, address: ' ', gross_area: null }, PH), { id: '0' }); assert.deepEqual(f(null, PH), {}); assert.deepEqual(f({ address: 'X' }, {}), {}); assert.equal(f({ address: 'A'.repeat(300) }, PH).address.length, 120);
});
test('WO-04 bimSlLimits: homes read the residential ratio, the rest the commercial', () => {
  const f = fn('bimSlLimits'), p = { ZoneDist1: 'C5-3', ResidFAR: 10, CommFAR: 15 };
  assert.deepEqual(same(f, p, NY, 100), { district: 'C5-3', far: 10, maxH: null, missing: ['maxH'] }); assert.equal(f(p, NY, 50).far, 10); assert.equal(f(p, NY, 49).far, 15); assert.equal(f({ ResidFAR: 0, CommFAR: 2 }, NY, 100).far, 2);
});
test('WO-04 bimSlLimits: a district alone gives no numbers, and says so', () => {
  const f = fn('bimSlLimits'); assert.deepEqual(f({ long_code: 'CMX-5' }, PH, 100), { district: 'CMX-5', far: null, maxH: null, missing: ['far', 'maxH'] }); assert.deepEqual(f({}, PH, 100), { district: '', far: null, maxH: null, missing: ['district', 'far', 'maxH'] });
});
test('WO-04 bimSlLimits: a height in feet is metres; text and zero are no limit', () => {
  const f = fn('bimSlLimits'), S = { limits: { district: 'z', far: 'f', maxH: 'h', feet: true } }; assert.equal(f({ h: 100 }, S, 100).maxH, 30.48); assert.equal(f({ h: '1,000' }, S, 0).maxH, 304.8);
  assert.equal(f({ f: 'none', h: 0 }, S, 0).far, null); assert.equal(f({ f: 'none', h: 0 }, S, 0).maxH, null); assert.equal(f({ h: 25 }, { limits: { maxH: 'h' } }, 0).maxH, 25);
});
const OWN = { parcelid: 7, address: '1 MADE UP ST', owner1: 'NOBODY', OWNER_NAME: 'NOBODY', MAIL_ADDR: 'NOBODY', market_value: 1, AssessTot: 2, sale_price: 3, LotArea: 9, zone_code: 'C1', value: 60, town: 'Leeds', landuse: 'Shop' };
const PUBLIC = { parcelid: 7, address: '1 MADE UP ST', LotArea: 9, zone_code: 'C1', value: 60, town: 'Leeds', landuse: 'Shop' };
test('C-12 a layer loaded by hand loses names, mail and money, and keeps the rest', () => {
  assert.equal(JSON.stringify(same(X.bimGeoCleanProps, OWN)), JSON.stringify(PUBLIC));
});
test('C-12 a project from before: its layers, its lot and the versions of its history, which still find their objects', () => {
  const lot = { id: 'p', t: 'property', dataSource: { layer: 'L', props: { ...OWN } } }, wall = { id: 'w', t: 'solid', name: 'owner' };
  const a = X.bimCanon(lot), b = X.bimCanon(wall), ha = X.bimHash(a), hb = X.bimHash(b);
  const st = X.bimGeoPublicState({ objs: [JSON.parse(a), wall], dataFeatures: { d: [{ g: 1, p: { ...OWN } }] }, history: { v: 1, head: 'c', blobs: { [ha]: a, [hb]: b }, commits: [{ id: 'c', tree: [['o:p', ha], ['o:w', hb]] }] } });
  assert.equal(JSON.stringify(st).includes('NOBODY'), false); assert.equal(st.dataFeatures.d[0].p.LotArea, 9);
  const [k, w] = st.history.commits[0].tree; assert.equal(k[1], X.bimHash(X.bimCanon(st.objs[0])), 'the version holds the object as it is now'); assert.ok(st.history.blobs[k[1]]); assert.equal(w[1], hb); assert.equal(st.history.blobs[hb], b);
});
test('C-12 a project with nothing to drop is left as it is', () => {
  const st = { objs: [{ id: 'a', geo: { props: { name: 'x' } } }], history: null }; assert.equal(JSON.stringify(X.bimGeoPublicState(JSON.parse(JSON.stringify(st)))), JSON.stringify(st)); assert.equal(X.bimGeoPublicState(null), null);
});
test('C-13 the Site step with a lot and no limits is done, and says so', () => {
  const s = X.bimPaSteps({ place: true, lot: true, limits: false, masses: 0 })[0]; assert.equal(s.state, 'done'); assert.equal(s.say, 'No zoning limits yet');
});
