import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();
const close = (actual, expected, tolerance = 1e-12) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);
function currentSun(tz) {
  const local = new Date(Date.now() + tz * 3600000).toISOString();
  return { lat: 40, lon: -75, tz, date: local.slice(0, 10), time: local.slice(11, 16) };
}

test('weather codes, rates, visibility and cloud layers map to bounded values', () => {
  assert.deepEqual(E.bimWxWmo(45), { kind: 'none', intensity: 0, fog: true, thunder: false, known: true });
  assert.deepEqual(E.bimWxWmo(99), { kind: 'hail', intensity: 1, fog: false, thunder: true, known: true });
  assert.equal(E.bimWxWmo('61').known, false);
  close(E.bimWxRate(1), 1 / Math.log10(500));
  assert.equal(E.bimWxRate(0.05), 0);
  close(E.bimWxFog(0).vis, 20, 0);
  close(E.bimWxFog(null).vis, 50000, 0);
  close(E.bimWxClouds({ cloud_cover_low: 50, cloud_cover_mid: 50, cloud_cover_high: 50 }).coverage, 0.875);
});

test('the sample state combines precipitation, wind, fog and snow depth', () => {
  const state = E.bimWxState({ weather_code: 73, precipitation: 1.4, snowfall: 1, rain: 0,
    visibility: 1200, wind_speed_10m: 8, wind_gusts_10m: 12, wind_direction_10m: 225, snow_depth: 0.02 }, 1);
  assert.equal(state.precipKind, 'snow');
  close(state.precipIntensity, 0.6);
  close(state.snowCover, 0.4);
  close(state.gust, 12);
  close(state.windFrom, 225);
  assert.equal(E.bimWxState({ weather_code: 3, precipitation: 1, snowfall: 0.5 }, 1).precipKind, 'snow');
});

test('weather blends use short-angle turns and keep state fields from the new sample', () => {
  const from = E.bimWxState({ weather_code: 0, visibility: 40000, wind_direction_10m: 350 }, 1);
  const to = E.bimWxState({ weather_code: 63, precipitation: 4, visibility: 2000, wind_direction_10m: 30 }, 1);
  const half = E.bimWxBlendState(from, to, Math.log(2), 1);
  close(half.windFrom, 10);
  close(half.precipIntensity, to.precipIntensity / 2);
  close(half.vis, Math.log(20) / half.fogSigma);
  assert.equal(half.precipKind, 'rain');
  close(E.bimWxBlend(0, 1, Math.log(2), 1), 0.5);
  close(E.bimWxAngleBlend(350, 10, Math.log(2), 1), 0);
  close(E.bimWxWetness(0, 0.6, 900), 1 - Math.exp(-0.9));
});

test('weather requests, samples, cache timing and source order are stable', () => {
  const response = { minutely_15: { time: [0, 900], precipitation: [0, 1], rain: [0, 1], snowfall: [0, 0],
    weather_code: [3, 61], visibility: [10000, 8000], wind_speed_10m: [2, 4],
    wind_direction_10m: [350, 30], wind_gusts_10m: [3, 5] },
    hourly: { time: [0, 3600], cloud_cover: [40, 80], cloud_cover_low: [20, 60],
      cloud_cover_mid: [0, 0], cloud_cover_high: [10, 10], snow_depth: [0, 0] } };
  const sample = E.bimWxSample(response, 450);
  close(sample.wind_direction_10m, 10);
  close(sample.cloud_cover, 45);
  assert.equal(sample.weather_code, 3);
  assert.equal(E.bimWxSample(response, 1801), null);
  assert.match(E.bimWxUrl(51.507351, -0.127758), /latitude=51\.5074&longitude=-0\.1278/);
  assert.equal(E.bimWxUrl(91, 0), null);
  assert.equal(E.bimWxDue({ fetchedAt: 0 }, 3600000), true);
  assert.equal(E.bimWxDue({ fetchedAt: 0, retryAt: 1000 }, 999), false);
  assert.equal(E.bimWxSource({ metAccepted: false, metOk: true, cacheCovers: true }), 'cache');
  assert.equal(E.bimWxSource({ omOk: true, cacheCovers: true }), 'open-meteo');
  const archiveUrl = E.bimWxArchiveUrl(51.507351, -0.127758, '2026-01-15');
  assert.match(archiveUrl, /archive-api\.open-meteo\.com.*start_date=2026-01-15&end_date=2026-01-15/);
  assert.match(archiveUrl, /timeformat=unixtime&wind_speed_unit=ms&timezone=GMT/);
  assert.equal(E.bimWxArchiveUrl(40, -75, '2026-02-30'), null);
  const archived = E.bimWxArchiveSample({ hourly: { time: [0, 3600], precipitation: [0, 1], rain: [0, 1],
    snowfall: [0, 0], weather_code: [61, 63], visibility: [10000, 8000], wind_speed_10m: [2, 4],
    wind_direction_10m: [350, 30], wind_gusts_10m: [3, 5], cloud_cover: [40, 80],
    cloud_cover_low: [20, 60], cloud_cover_mid: [0, 0], cloud_cover_high: [10, 10], snow_depth: [0, 0] } }, 1800);
  close(archived.precipitation, 0.5);
  close(archived.wind_direction_10m, 10);
  assert.equal(archived.stepHours, 1);
});

/* the question the app asks before anything is sent (its own since V417): h.asked counts them, h.answer(k) presses a button */
function weatherHarness(fetchImpl) {
  const globals = {
    fetch: globalThis.fetch,
    createElement: globalThis.document.createElement,
    requestAnimationFrame: globalThis.requestAnimationFrame,
    cancelAnimationFrame: globalThis.cancelAnimationFrame,
    visibilityState: globalThis.document.visibilityState,
  };
  const oldSite = E.A3D.site;
  const oldRv = Object.assign({}, E.A3D_RV);
  const frames = [];
  globalThis.fetch = fetchImpl;
  const h = { asked: 0, frames };
  globalThis.document.createElement = () => { h.asked++; return {
    style: {}, setAttribute() {}, querySelector: () => ({ textContent: '', focus() {} }), querySelectorAll: () => [],
    addEventListener(t, f) { if (t === 'click') h.answer = (k) => f({ target: { closest: () => ({ getAttribute: () => k }) } }); } }; };
  globalThis.requestAnimationFrame = (callback) => { frames.push(callback); return frames.length; };
  globalThis.cancelAnimationFrame = () => {};
  globalThis.document.visibilityState = 'visible';
  Object.assign(E.A3D_RV, { on: true, weather: null, weatherRaf: 0, weatherLast: 0,
    weatherFetch: false, weatherSource: '', weatherError: '' });
  return Object.assign(h, {
    restore() {
      globalThis.fetch = globals.fetch;
      globalThis.document.createElement = globals.createElement;
      globalThis.requestAnimationFrame = globals.requestAnimationFrame;
      globalThis.cancelAnimationFrame = globals.cancelAnimationFrame;
      if (globals.visibilityState === undefined) delete globalThis.document.visibilityState;
      else globalThis.document.visibilityState = globals.visibilityState;
      E.A3D.site = oldSite;
      Object.keys(E.A3D_RV).forEach((key) => { if (!(key in oldRv)) delete E.A3D_RV[key]; });
      Object.assign(E.A3D_RV, oldRv);
    },
  });
}

test('declining weather consent leaves live weather off and sends no request', () => {
  const h = weatherHarness(() => { throw new Error('fetch must not run'); });
  try {
    E.A3D.site = { sun: currentSun(-5) };
    assert.equal(E.bimRvProp('rvweather', '1'), false);
    assert.equal(h.asked, 1);
    h.answer('cancel');
    assert.equal(E.A3D.site.weatherConsent, undefined);
    assert.equal(E.A3D.site.liveWeather, undefined);
    assert.equal(h.frames.length, 0);
  } finally { h.restore(); }
});

test('a studied past date uses and caches that day from the Open-Meteo archive', async () => {
  const start = Date.UTC(2026, 0, 15, 17) / 1000;
  const response = { hourly: { time: [start, start + 3600], precipitation: [2, 4], rain: [2, 4], snowfall: [0, 0],
    weather_code: [61, 63], visibility: [9000, 7000], wind_speed_10m: [3, 5],
    wind_direction_10m: [350, 30], wind_gusts_10m: [4, 6], cloud_cover: [30, 50],
    cloud_cover_low: [10, 30], cloud_cover_mid: [0, 0], cloud_cover_high: [10, 10], snow_depth: [0, 0] } };
  let requests = 0;
  const h = weatherHarness(async (url) => {
    requests++;
    assert.match(url, /archive-api\.open-meteo\.com.*start_date=2026-01-15/);
    return { ok: true, status: 200, json: async () => response };
  });
  try {
    E.A3D.site = { sun: { lat: 40, lon: -75, tz: -5, date: '2026-01-15', time: '12:00' },
      weatherConsent: true, liveWeather: true };
    E.bimRvWeatherFrame(1000);
    await new Promise((resolve) => setImmediate(resolve));
    E.bimRvWeatherFrame(2000);
    assert.equal(requests, 1);
    assert.equal(E.A3D.site.weather.archive['2026-01-15'].answer, response);
    assert.equal(E.A3D_RV.weather.precipKind, 'rain');
    assert.equal(E.A3D_RV.weather.windSpeed, 3);
    assert.equal(E.A3D_RV.weatherSource, 'open-meteo');
  } finally { h.restore(); }
});

test('a studied time beyond the forecast window uses the sky preset without requesting data', () => {
  const tz = -5;
  const local = new Date(Date.now() + tz * 3600000 + 30 * 3600000).toISOString();
  let requests = 0;
  const h = weatherHarness(() => { requests++; throw new Error('fetch must not run'); }, () => true);
  try {
    E.A3D.site = { sun: { lat: 40, lon: -75, tz, date: local.slice(0, 10), time: local.slice(11, 16) },
      weatherConsent: true, liveWeather: true };
    E.bimRvWeatherFrame(1000);
    assert.equal(requests, 0);
    assert.equal(E.A3D_RV.weather, null);
    assert.equal(E.A3D_RV.weatherSource, 'preset');
    assert.match(E.A3D_RV.weatherError, /outside the forecast window/);
  } finally { h.restore(); }
});

test('live weather asks once per project, stores the response and shows its credit', async () => {
  const now = Math.floor(Date.now() / 1000);
  const start = Math.floor(now / 3600) * 3600;
  const response = { minutely_15: { time: [now - 900, now + 900], precipitation: [0, 1], rain: [0, 1], snowfall: [0, 0],
    weather_code: [0, 61], visibility: [10000, 8000], wind_speed_10m: [2, 4],
    wind_direction_10m: [350, 30], wind_gusts_10m: [3, 5] },
    hourly: { time: [start, start + 3600], cloud_cover: [40, 80], cloud_cover_low: [20, 60],
      cloud_cover_mid: [0, 0], cloud_cover_high: [10, 10], snow_depth: [0, 0] } };
  let requests = 0;
  const h = weatherHarness(async (url) => {
    requests++;
    assert.match(url, /forecast_minutely_15=96/);
    return { ok: true, status: 200, json: async () => response };
  });
  try {
    E.A3D.site = { sun: currentSun(-5) };
    E.bimRvProp('rvweather', '1');
    assert.equal(E.A3D.site.weatherConsent, undefined);
    h.answer('yes');
    assert.equal(E.A3D.site.weatherConsent, true);
    assert.equal(E.A3D.site.liveWeather, true);
    assert.equal(h.asked, 1);
    h.frames.shift()(1000);
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(requests, 1);
    assert.equal(E.A3D.site.weather.answer, response);
    h.frames.shift()(2000);
    assert.equal(E.A3D_RV.weather.codeKnown, true);
    assert.match(E.bimRvPropsHtml(), /Weather data by Open-Meteo\.com/);
    E.bimRvProp('rvweather', '0');
    E.bimRvProp('rvweather', '1');
    assert.equal(h.asked, 1);
  } finally { h.restore(); }
});

test('live weather waits while the page is hidden and honors Retry-After without dropping cache', async () => {
  const now = Math.floor(Date.now() / 1000);
  const start = Math.floor(now / 3600) * 3600;
  const answer = { minutely_15: { time: [now - 900, now + 900], precipitation: [0, 0], rain: [0, 0], snowfall: [0, 0],
    weather_code: [0, 0], visibility: [10000, 10000], wind_speed_10m: [2, 2],
    wind_direction_10m: [0, 0], wind_gusts_10m: [3, 3] },
    hourly: { time: [start, start + 3600], cloud_cover: [20, 20], cloud_cover_low: [10, 10],
      cloud_cover_mid: [0, 0], cloud_cover_high: [0, 0], snow_depth: [0, 0] } };
  let requests = 0;
  const h = weatherHarness(async () => {
    requests++;
    return { ok: false, status: 429, headers: { get: () => '120' } };
  });
  try {
    E.A3D.site = { sun: currentSun(-5), weatherConsent: true, liveWeather: true,
      weather: { answer, fetchedAt: 0, source: 'open-meteo' } };
    globalThis.document.visibilityState = 'hidden';
    E.bimRvWeatherFrame(1000);
    assert.equal(requests, 0);
    globalThis.document.visibilityState = 'visible';
    E.bimRvWeatherFrame(2000);
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(requests, 1);
    assert.equal(E.A3D.site.weather.answer, answer);
    assert.ok(E.A3D.site.weather.retryAt > Date.now());
    E.bimRvWeatherFrame(3000);
    assert.equal(requests, 1);
  } finally { h.restore(); }
});

test('live weather clears an expired sample and falls back without another request during backoff', () => {
  let requests = 0;
  const h = weatherHarness(() => { requests++; throw new Error('fetch must not run'); }, () => true);
  try {
    E.A3D.site = { sun: currentSun(-5), weatherConsent: true, liveWeather: true,
      weather: { retryAt: Date.now() + 60000 } };
    E.A3D_RV.weather = E.bimWxState({ weather_code: 61, precipitation: 1 }, 0.25);
    E.bimRvWeatherFrame(1000);
    assert.equal(E.A3D_RV.weather, null);
    assert.equal(E.A3D_RV.weatherSource, 'preset');
    assert.equal(requests, 0);
  } finally { h.restore(); }
});
