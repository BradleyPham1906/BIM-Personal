/* site-zone.test.mjs -- V395: where a site's time zone comes from (src/js/engine/site/site-zone.js, zone-table.js; docs/work-orders/v395/SPEC.md) */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();
const std = (z) => X.bimSunZoneStd(z, 2026);
const home = (cc, lon) => X.bimSzHome(cc, lon, std);

test('a country that keeps one time all over needs no service', () => {
  assert.equal(home('vn', 105.83), 'Asia/Ho_Chi_Minh'); assert.equal(home('GB', -0.13), 'Europe/London', 'either case');
  assert.equal(home('in', 77.2), 'Asia/Kolkata'); assert.equal(home('np', 85.3), 'Asia/Kathmandu');
  assert.equal(home('ar', -58.4), 'America/Argentina/Buenos_Aires', 'a name of three parts');
  assert.equal(home('to', -175.2), 'Pacific/Tongatapu', 'over the date line: UTC+13 at 175 degrees west');
});
test('a country of several times is never guessed', () => {
  for (const c of ['us', 'ca', 'mx', 'br', 'au', 'ru', 'es', 'pt', 'id', 'cl', 'nz', 'cn']) assert.equal(home(c, 0), '', c);
  for (const c of ['', null, undefined, 'xx', 'v', 'usa', '..']) assert.equal(home(c, 0), '', String(c));
  assert.equal(home('fr', NaN), '');
});
test('land far from the country\'s own hours is left to a service', () => {
  assert.equal(home('fr', 2.35), 'Europe/Paris'); assert.equal(home('fr', -4.49), 'Europe/Paris', 'Brest');
  assert.equal(home('fr', 55.45), '', 'Reunion'); assert.equal(home('fr', -61.53), '', 'Guadeloupe'); assert.equal(home('fr', 45.23), '', 'Mayotte');
  assert.equal(home('nl', -68.27), '', 'Bonaire'); assert.equal(X.bimSzHome('fr', 2.35, () => null), '', 'a zone this browser does not know');
});
test('every zone in the table is one the browser knows, and no country is there twice', () => {
  const seen = new Set();
  for (const r of X.BIM_SZ_ONE) {
    const at = r.indexOf('/');
    for (const p of r.slice(at + 1).split(' ')) {
      const c = p.slice(0, 2), z = r.slice(0, at + 1) + p.slice(2);
      assert.ok(!seen.has(c), c); seen.add(c); assert.equal(typeof std(z), 'number', z);
    }
  }
  assert.equal(seen.size, 223);
});
test('the National Weather Service is asked about the United States only', () => {
  const hosts = (...a) => X.bimSzAsks(...a).map((q) => q.host).join(' '), om = 'api.open-meteo.com air-quality-api.open-meteo.com';
  assert.equal(hosts(39.9526, -75.1652, 'us'), om + ' api.weather.gov'); assert.equal(hosts(39.9526, -75.1652, ''), om + ' api.weather.gov');
  assert.equal(hosts(61.2, -149.9, ''), om + ' api.weather.gov', 'Anchorage'); assert.equal(hosts(21.3, -157.86, ''), om + ' api.weather.gov', 'Honolulu');
  assert.equal(hosts(43.65, -79.38, 'ca'), om, 'Toronto, known to be in Canada'); assert.equal(hosts(40.4, -3.7, ''), om, 'Madrid');
  assert.equal(X.bimSzAsks(39.9526, -75.1002, 'us')[2].url, 'https://api.weather.gov/points/39.953,-75.1', 'three places and no last zero, which it would redirect');
});
test('its answer is the zone, in standard time', () => {
  assert.deepEqual({ ...X.bimSzReadGov({ properties: { timeZone: 'America/New_York' } }, std) }, { tz: -5, zone: 'America/New_York' });
  for (const j of [null, {}, { properties: {} }, { properties: { timeZone: 5 } }, { properties: { timeZone: '' } }, { properties: { timeZone: 'Mars/Base' } }]) assert.equal(X.bimSzReadGov(j, std), null, JSON.stringify(j));
});

/* ask(name) by a plan: {ms, ok} */
const run = async (plan, wait) => {
  const asked = [], t0 = Date.now();
  const ask = (n) => { asked.push(n); const p = plan[n]; return new Promise((res, rej) => { if (p.ms !== undefined) setTimeout(() => (p.ok ? res(n) : rej(n + ' no')), p.ms); }); };
  const r = await X.bimSzFirst(Object.keys(plan), ask, wait).then((v) => ({ v }), (e) => ({ e: [...e] }));
  return { ...r, asked: asked.join(''), ms: Date.now() - t0 };
};
test('one good answer: nobody else is asked', async () => {
  const r = await run({ a: { ms: 5, ok: true }, b: { ms: 1, ok: true } }, 60);
  assert.equal(r.v, 'a'); await new Promise((f) => setTimeout(f, 90)); assert.equal(r.asked, 'a');
});
test('a failure asks the next at once, silence after the wait', async () => {
  const f = await run({ a: { ms: 1 }, b: { ms: 1, ok: true } }, 5000); assert.equal(f.v, 'b'); assert.ok(f.ms < 1000, String(f.ms));
  const s = await run({ a: {}, b: {}, c: { ms: 1, ok: true } }, 40); assert.equal(s.v, 'c'); assert.equal(s.asked, 'abc'); assert.ok(s.ms >= 70, String(s.ms));
});
test('a slow first answer still counts, and the first good one wins', async () => {
  assert.equal((await run({ a: { ms: 60, ok: true }, b: { ms: 400, ok: true } }, 20)).v, 'a');
  assert.equal((await run({ a: { ms: 400, ok: true }, b: { ms: 5, ok: true } }, 20)).v, 'b');
});
test('none: every error, in the order asked', async () => {
  assert.deepEqual((await run({ a: { ms: 60 }, b: { ms: 1 }, c: { ms: 1 } }, 10)).e, ['a no', 'b no', 'c no']);
});
