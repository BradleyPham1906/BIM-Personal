

  /* ================= __acad3dV304: Live weather, the pure part =================
     docs/research/research-world-look.md (part 4.2) and docs/research/research-world-look/weather-sky.md (4.3, 4.6, 7);
     docs/work-orders/v304/SPEC.md. WMO 4677 codes, precipitation intensity, fog from visibility (WMO-No. 8), clouds,
     the WeatherState, frame-rate independent blending, wetness, the Open-Meteo request, sampling the cached answer at a
     moment, when to fetch, and the fallback order. Each function is a work order, added below as it is built; none uses
     another file's names. */

  var BIM_WX_WMO = {
    0: ['none', 0, false, false], 1: ['none', 0, false, false],
    2: ['none', 0, false, false], 3: ['none', 0, false, false],
    45: ['none', 0, true, false], 48: ['none', 0, true, false],
    51: ['drizzle', 0.15, false, false], 53: ['drizzle', 0.25, false, false],
    55: ['drizzle', 0.35, false, false], 56: ['freezing', 0.2, false, false],
    57: ['freezing', 0.4, false, false], 61: ['rain', 0.3, false, false],
    63: ['rain', 0.6, false, false], 65: ['rain', 0.9, false, false],
    66: ['freezing', 0.4, false, false], 67: ['freezing', 0.8, false, false],
    71: ['snow', 0.3, false, false], 73: ['snow', 0.6, false, false],
    75: ['snow', 0.9, false, false], 77: ['snow', 0.2, false, false],
    80: ['rain', 0.4, false, false], 81: ['rain', 0.7, false, false],
    82: ['rain', 1, false, false], 85: ['snow', 0.4, false, false],
    86: ['snow', 0.9, false, false], 95: ['rain', 0.8, false, true],
    96: ['hail', 0.8, false, true], 97: ['rain', 1, false, true],
    99: ['hail', 1, false, true]
  };
  function bimWxWmo(code) {
    var entry;
    if (typeof code !== 'number' || !isFinite(code) || !Object.prototype.hasOwnProperty.call(BIM_WX_WMO, code)) {
      return { kind: 'none', intensity: 0, fog: false, thunder: false, known: false };
    }
    entry = BIM_WX_WMO[code];
    return { kind: entry[0], intensity: entry[1], fog: entry[2], thunder: entry[3], known: true };
  }
  function bimWxRate(mmh) {
    if (typeof mmh !== 'number' || !isFinite(mmh) || mmh <= 0) return 0;
    return Math.max(0, Math.min(1, Math.log(mmh / 0.1) / Math.log(500)));
  }
  function bimWxFog(vis) {
    var V = typeof vis === 'number' && isFinite(vis) ? vis : 50000;
    var L = Math.log(20);
    if (V < 20) V = 20;
    if (V > 100000) V = 100000;
    return { vis: V, sigma: L / V, exp2: Math.sqrt(L) / V };
  }
  function bimWxClouds(v) {
    var total, low, mid, high, coverage; v = v || {};
    total = typeof v.cloud_cover === 'number' && isFinite(v.cloud_cover) ? v.cloud_cover : null;
    low = typeof v.cloud_cover_low === 'number' && isFinite(v.cloud_cover_low) ? v.cloud_cover_low : total;
    mid = typeof v.cloud_cover_mid === 'number' && isFinite(v.cloud_cover_mid) ? v.cloud_cover_mid : 0;
    high = typeof v.cloud_cover_high === 'number' && isFinite(v.cloud_cover_high) ? v.cloud_cover_high : 0;
    low = Math.max(0, Math.min(1, (low === null ? 0 : low) / 100));
    mid = Math.max(0, Math.min(1, mid / 100));
    high = Math.max(0, Math.min(1, high / 100));
    coverage = total === null ? 1 - (1 - low) * (1 - mid) * (1 - high) : total / 100;
    coverage = Math.max(0, Math.min(1, coverage));
    return { coverage: coverage, low: low, mid: mid, high: high,
      density: Math.max(0, Math.min(1, 0.3 + 0.6 * low)),
      overcast: Math.max(0, Math.min(1, (coverage - 0.6) / 0.4)) };
  }
  function bimWxState(v, stepHours) {
    var w, f, c, step, rate, intensity, snowy, windSpeed, windFrom, gust, snowDepth;
    v = v || {};
    step = typeof stepHours === 'number' && isFinite(stepHours) && stepHours > 0 ? stepHours : 1;
    w = bimWxWmo(v.weather_code);
    f = bimWxFog(v.visibility);
    c = bimWxClouds(v);
    rate = typeof v.precipitation === 'number' && isFinite(v.precipitation) && v.precipitation > 0 ? v.precipitation / step : 0;
    intensity = Math.max(w.intensity * (rate > 0 || !w.known ? 1 : 0.6), bimWxRate(rate));
    snowy = w.kind === 'snow' || (typeof v.snowfall === 'number' && isFinite(v.snowfall) && v.snowfall > 0 &&
      !(typeof v.rain === 'number' && isFinite(v.rain) && v.rain > 0));
    windSpeed = typeof v.wind_speed_10m === 'number' && isFinite(v.wind_speed_10m) ? v.wind_speed_10m : 0;
    windFrom = typeof v.wind_direction_10m === 'number' && isFinite(v.wind_direction_10m) ? v.wind_direction_10m : 0;
    gust = typeof v.wind_gusts_10m === 'number' && isFinite(v.wind_gusts_10m) ? v.wind_gusts_10m : windSpeed;
    snowDepth = typeof v.snow_depth === 'number' && isFinite(v.snow_depth) ? v.snow_depth : 0;
    return { cloudCoverage: c.coverage, cloudLow: c.low, cloudMid: c.mid, cloudHigh: c.high, cloudDensity: c.density,
      overcast: c.overcast, vis: f.vis, fogSigma: f.sigma, fogExp2: f.exp2, fog: w.fog,
      precipKind: intensity === 0 ? 'none' : snowy ? 'snow' : w.kind === 'none' ? 'rain' : w.kind,
      precipIntensity: intensity, thunder: w.thunder, windSpeed: windSpeed, windFrom: windFrom, gust: gust,
      snowCover: Math.max(0, Math.min(1, snowDepth / 0.05)), codeKnown: w.known };
  }
  function bimWxBlend(x, target, dt, tau) {
    if (tau <= 0) return target;
    return x + (target - x) * (1 - Math.exp(-dt / tau));
  }
  function bimWxAngleBlend(a, b, dt, tau) {
    var factor = tau <= 0 ? 1 : 1 - Math.exp(-dt / tau);
    var delta = ((b - a) % 360 + 540) % 360 - 180;
    return ((a + delta * factor) % 360 + 360) % 360;
  }
  function bimWxBlendState(s, t, dt, tau) {
    var out = {}, key, fields = ['cloudCoverage', 'cloudLow', 'cloudMid', 'cloudHigh', 'cloudDensity', 'overcast',
      'fogSigma', 'precipIntensity', 'windSpeed', 'gust', 'snowCover'], i;
    for (key in t) if (Object.prototype.hasOwnProperty.call(t, key)) out[key] = t[key];
    if (s) {
      for (i = 0; i < fields.length; i++) {
        key = fields[i];
        if (typeof s[key] === 'number' && isFinite(s[key]) && typeof t[key] === 'number' && isFinite(t[key])) {
          out[key] = bimWxBlend(s[key], t[key], dt, tau);
        }
      }
      if (typeof s.windFrom === 'number' && isFinite(s.windFrom) && typeof t.windFrom === 'number' && isFinite(t.windFrom)) {
        out.windFrom = bimWxAngleBlend(s.windFrom, t.windFrom, dt, tau);
      }
      out.vis = Math.log(20) / out.fogSigma; out.fogExp2 = Math.sqrt(Math.log(20)) / out.vis;
    }
    return out;
  }
  function bimWxWetness(wet, intensity, dt) {
    var goal = intensity > 0 ? 1 : 0;
    var tau = intensity > 0 ? 600 / Math.max(intensity, 0.1) : 10800;
    return wet + (goal - wet) * (1 - Math.exp(-dt / tau));
  }
  function bimWxUrl(lat, lon) {
    if (typeof lat !== 'number' || !isFinite(lat) || lat < -90 || lat > 90 ||
        typeof lon !== 'number' || !isFinite(lon) || lon < -180 || lon > 180) return null;
    return 'https://api.open-meteo.com/v1/forecast?latitude=' + String(Math.round(lat * 1e4) / 1e4) +
      '&longitude=' + String(Math.round(lon * 1e4) / 1e4) +
      '&minutely_15=precipitation,rain,snowfall,weather_code,visibility,wind_speed_10m,wind_direction_10m,wind_gusts_10m' +
      '&hourly=cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,snow_depth' +
      '&past_minutely_15=8&forecast_minutely_15=96&forecast_days=2&timeformat=unixtime&wind_speed_unit=ms';
  }
  function bimWxArchiveUrl(lat, lon, date) {
    var match;
    if (typeof lat !== 'number' || !isFinite(lat) || lat < -90 || lat > 90 ||
        typeof lon !== 'number' || !isFinite(lon) || lon < -180 || lon > 180 ||
        typeof date !== 'string' || !(match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)) || +match[1] < 100 ||
        new Date(Date.UTC(+match[1], +match[2] - 1, +match[3])).toISOString().slice(0, 10) !== date) return null;
    return 'https://archive-api.open-meteo.com/v1/archive?latitude=' + String(Math.round(lat * 1e4) / 1e4) +
      '&longitude=' + String(Math.round(lon * 1e4) / 1e4) + '&start_date=' + date + '&end_date=' + date +
      '&hourly=precipitation,rain,snowfall,weather_code,visibility,wind_speed_10m,wind_direction_10m,wind_gusts_10m' +
      ',cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high,snow_depth&timeformat=unixtime&wind_speed_unit=ms&timezone=GMT';
  }
  function bimWxSample(resp, t) {
    var minute, times, i, hourly, hourTimes, h = -1, result;
    if (!resp || !resp.minutely_15 || typeof t !== 'number' || !isFinite(t)) return null;
    minute = resp.minutely_15; times = minute.time;
    if (!Array.isArray(times) || !times.length || typeof times[0] !== 'number' || !isFinite(times[0]) ||
        typeof times[times.length - 1] !== 'number' || !isFinite(times[times.length - 1]) ||
        t < times[0] || t > times[times.length - 1]) return null;
    i = 0; while (i + 1 < times.length && times[i + 1] <= t) i++;
    hourly = resp.hourly; hourTimes = hourly && hourly.time;
    if (Array.isArray(hourTimes) && hourTimes.length && typeof hourTimes[0] === 'number' &&
        isFinite(hourTimes[0]) && typeof hourTimes[hourTimes.length - 1] === 'number' &&
        isFinite(hourTimes[hourTimes.length - 1]) && t >= hourTimes[0] && t <= hourTimes[hourTimes.length - 1]) {
      h = 0; while (h + 1 < hourTimes.length && hourTimes[h + 1] <= t) h++;
    }
    function sample(values, sampleTimes, index, angle) {
      var a, b, fraction, delta;
      if (!Array.isArray(values) || index < 0 || index >= values.length || index >= sampleTimes.length) return null;
      a = values[index]; if (typeof a !== 'number' || !isFinite(a)) return null;
      if (t === sampleTimes[index] || index === sampleTimes.length - 1) return a;
      b = values[index + 1];
      if (typeof b !== 'number' || !isFinite(b) || typeof sampleTimes[index + 1] !== 'number' ||
          !isFinite(sampleTimes[index + 1]) || sampleTimes[index + 1] <= sampleTimes[index]) return null;
      fraction = (t - sampleTimes[index]) / (sampleTimes[index + 1] - sampleTimes[index]);
      if (angle) {
        delta = ((b - a) % 360 + 540) % 360 - 180;
        return ((a + delta * fraction) % 360 + 360) % 360;
      }
      return a + (b - a) * fraction;
    }
    result = { precipitation: sample(minute.precipitation, times, i), rain: sample(minute.rain, times, i),
      snowfall: sample(minute.snowfall, times, i), visibility: sample(minute.visibility, times, i),
      wind_speed_10m: sample(minute.wind_speed_10m, times, i), wind_direction_10m: sample(minute.wind_direction_10m, times, i, true),
      wind_gusts_10m: sample(minute.wind_gusts_10m, times, i),
      cloud_cover: sample(hourly && hourly.cloud_cover, hourTimes, h), cloud_cover_low: sample(hourly && hourly.cloud_cover_low, hourTimes, h),
      cloud_cover_mid: sample(hourly && hourly.cloud_cover_mid, hourTimes, h), cloud_cover_high: sample(hourly && hourly.cloud_cover_high, hourTimes, h),
      snow_depth: sample(hourly && hourly.snow_depth, hourTimes, h),
      weather_code: Array.isArray(minute.weather_code) && typeof minute.weather_code[i] === 'number' && isFinite(minute.weather_code[i]) ? minute.weather_code[i] : null,
      stepHours: 0.25 };
    return result;
  }
  function bimWxArchiveSample(resp, t) {
    var hourly = resp && resp.hourly, sample;
    if (!hourly || !Array.isArray(hourly.time)) return null;
    sample = bimWxSample({ minutely_15: hourly, hourly: hourly }, t);
    if (sample) sample.stepHours = 1;
    return sample;
  }
  function bimWxDue(cache, nowMs) {
    if (cache && typeof cache.retryAt === 'number' && isFinite(cache.retryAt) && cache.retryAt > nowMs) return false;
    if (!cache || typeof cache.fetchedAt !== 'number' || !isFinite(cache.fetchedAt)) return true;
    return nowMs - cache.fetchedAt >= 3600000;
  }
  function bimWxSource(o) {
    if (o && o.omOk) return 'open-meteo';
    if (o && o.metAccepted && o.metOk) return 'met-norway';
    if (o && o.cacheCovers) return 'cache';
    if (o && o.hasNormals) return 'normals';
    return 'preset';
  }
export {
  bimWxArchiveSample, bimWxArchiveUrl, bimWxBlend, bimWxBlendState, bimWxDue, bimWxSample, bimWxSource,
  bimWxState, bimWxUrl
};
