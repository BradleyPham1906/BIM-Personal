/* SPDX-License-Identifier: Apache-2.0 */
/* i18n-ignore-file: registry data and request text for one open-data service; the class words are the publisher's own layer names. */
/**
 * Swiss federal geodata service: is a point inside the mapped surface runoff area or a mapped flood area?
 *   One GET per 2 m cell to https://wms.geo.admin.ch/ (WMS GetFeatureInfo, plain text, Swiss grid LV95) for all five maps at once; the answer lists the
 *   layers whose area holds the point. Before them, one GET to api3.geo.admin.ch (identify, national boundaries) says whether the place is in Switzerland or
 *   Liechtenstein, so a place with no map never reads as "outside every area". The maps carry no depth and no class of their own at a point, only the area:
 *   the class here is which map holds the point, ordered from the rarest to the most frequent event.
 * Terms read 2026-12-24 (geo.admin.ch terms of the federal spatial data infrastructure): free of charge, no registration, fair use, cite the source. No key;
 * cross-origin allowed.
 *
 *   classAt(points, opts) → one answer per point. point = { e, n } (LV95 metres) or { lat, lon }.
 *     answer = { state: 'mapped' | 'none' | 'outside' | 'unanswered', class: 0..5 | null, layers: [id], label, source, asked (ISO date) }   (no `depth`: the maps give none)
 */
export const URL_MAPS = 'https://wms.geo.admin.ch/';
export const URL_IDENTIFY = 'https://api3.geo.admin.ch/rest/services/all/MapServer/identify';
export const COUNTRY_LAYER = 'ch.swisstopo.swissboundaries3d-land-flaeche.fill';
export const HOSTS = ['wms.geo.admin.ch', 'api3.geo.admin.ch'];
export const CREDIT = '© Data: Federal Office for the Environment FOEN, via the federal geodata service of swisstopo (free of charge, fair use, terms of geo.admin.ch)';
export const CELL_M = 2, PAUSE_MS = 200;

/** The five maps, in rising order of how often the water comes; `class` is the rank (1…5). Names are the publisher's (English). */
export const LAYERS = [
  { id: 'ch.bafu.gefaehrdungskarte-oberflaechenabfluss', class: 1, label: 'Surface runoff hazard map (overland flow)' },
  { id: 'ch.bafu.aquaprotect_500', class: 2, label: 'Flood area Aquaprotect, 500-year event' },
  { id: 'ch.bafu.aquaprotect_250', class: 3, label: 'Flood area Aquaprotect, 250-year event' },
  { id: 'ch.bafu.aquaprotect_100', class: 4, label: 'Flood area Aquaprotect, 100-year event' },
  { id: 'ch.bafu.aquaprotect_050', class: 5, label: 'Flood area Aquaprotect, 50-year event' },
];

/** A rectangle round Switzerland: a point outside it is not sent to the service at all. */
export const covers = (lat, lon) => lat >= 45.8 && lat <= 47.85 && lon >= 5.9 && lon <= 10.55;
export const coversLv95 = (e, n) => e >= 2480000 && e <= 2840000 && n >= 1070000 && n <= 1300000;

/** WGS84 → Swiss grid LV95, swisstopo's approximate formulas (about 1 m). */
export function toLv95(lat, lon) {
  const p = (lat * 3600 - 169028.66) / 10000, l = (lon * 3600 - 26782.5) / 10000;
  const e = 2600072.37 + 211455.93 * l - 10938.51 * l * p - 0.36 * l * p * p - 44.54 * l * l * l;
  const n = 1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p * p * p;
  return [e, n];
}

/** The grid position of a point, or null when it is outside the rectangle (nothing is sent for it). */
export function lv95Of(pt) {
  if (Number.isFinite(pt?.e) && Number.isFinite(pt?.n)) return coversLv95(pt.e, pt.n) ? [pt.e, pt.n] : null;
  return Number.isFinite(pt?.lat) && Number.isFinite(pt?.lon) && covers(pt.lat, pt.lon) ? toLv95(pt.lat, pt.lon) : null;
}

export function mapsUrl(e, n) {
  const names = LAYERS.map((l) => l.id).join(',');
  const q = new URLSearchParams({ SERVICE: 'WMS', VERSION: '1.3.0', REQUEST: 'GetFeatureInfo', LAYERS: names, QUERY_LAYERS: names, STYLES: '', FORMAT: 'image/png', CRS: 'EPSG:2056',
    BBOX: [e - 50.5, n - 50.5, e + 50.5, n + 50.5].map((v) => v.toFixed(1)).join(','), WIDTH: '101', HEIGHT: '101', I: '50', J: '50', INFO_FORMAT: 'text/plain', FEATURE_COUNT: '20', LANG: 'en' });
  return URL_MAPS + '?' + q;
}
export function countryUrl(e, n) {
  const q = new URLSearchParams({ geometry: e.toFixed(1) + ',' + n.toFixed(1), geometryType: 'esriGeometryPoint', layers: 'all:' + COUNTRY_LAYER, tolerance: '0', sr: '2056', returnGeometry: 'false', limit: '5', lang: 'en' });
  return URL_IDENTIFY + '?' + q;
}

/** The layers that hold the point, from the plain-text answer. Anything that is not that answer (an error page, a service exception) throws. */
export function parseMaps(text) {
  if (!/^\s*GetFeatureInfo results:/.test(text)) throw new Error('bad answer');
  const found = [...text.matchAll(/Layer '([^']+)'\s*\n\s*Feature /g)].map((m) => m[1]);
  return LAYERS.filter((l) => found.includes(l.id));
}
export function parseCountry(text) {
  const j = JSON.parse(text);
  if (!j || !Array.isArray(j.results)) throw new Error('bad answer');
  return j.results.length > 0;
}

const cellKey = (e, n) => Math.floor(e / CELL_M) + ':' + Math.floor(n / CELL_M);
const session = new Map(), countries = new Map();   // answers of this session, per 2 m cell; nothing is written to disk
export function clearCache() { session.clear(); countries.clear(); }

async function getText(url, fetchFn) {
  const r = await fetchFn(url, { method: 'GET', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error' });
  if (!r.ok) throw new Error('http ' + r.status);
  return r.text();
}

export async function classAt(points, { fetchFn = globalThis.fetch.bind(globalThis), onProgress = () => {}, pause = PAUSE_MS, now = () => new Date() } = {}) {
  const day = () => now().toISOString().slice(0, 10);
  const blank = (state) => ({ state, class: null, layers: [], label: '', source: CREDIT, asked: day() });
  const at = points.map((p) => lv95Of(p));
  const need = new Map();
  for (const q of at) if (q) { const k = cellKey(q[0], q[1]); if (!session.has(k) && !need.has(k)) need.set(k, q); }
  const first = at.find(Boolean);
  if (!first) return points.map(() => blank('outside'));
  const ck = Math.floor(first[0] / 1000) + ':' + Math.floor(first[1] / 1000);
  let inCountry = countries.get(ck);
  const total = need.size + (inCountry === undefined ? 1 : 0);
  let sent = 0;
  const step = async () => { if (sent && pause) await new Promise((r) => setTimeout(r, pause)); sent++; onProgress(sent, total); };
  if (inCountry === undefined) {
    await step();
    try { inCountry = parseCountry(await getText(countryUrl(first[0], first[1]), fetchFn)); countries.set(ck, inCountry); } catch { return points.map((p, i) => blank(at[i] ? 'unanswered' : 'outside')); }
  }
  if (!inCountry) return points.map(() => blank('outside'));
  let down = 0;
  for (const [k, q] of need) {
    if (down >= 2) break;   // two failures in a row: the service is not asked further, the rest read "not answered"
    await step();
    try {
      const hits = parseMaps(await getText(mapsUrl(q[0], q[1]), fetchFn)), top = hits.length ? Math.max(...hits.map((h) => h.class)) : 0;
      session.set(k, { state: hits.length ? 'mapped' : 'none', class: top, layers: hits.map((h) => h.id), label: hits.map((h) => h.label).join(' · '), source: CREDIT, asked: day() });
      down = 0;
    } catch { down++; }
  }
  return at.map((q) => (!q ? blank('outside') : session.has(cellKey(q[0], q[1])) ? { ...session.get(cellKey(q[0], q[1])) } : blank('unanswered')));
}

export const SOURCE = {
  id: 'ch-flood', name: 'Flood maps (Switzerland)', licence: CREDIT, where: 'https://www.bafu.admin.ch/en/surface-runoff', kinds: ['chflood'], needs: 'point', covers, hosts: HOSTS, layers: LAYERS, classAt,
  // the one-request shape of the registry (the site window asks classAt for several points instead)
  request: ({ lat, lon }) => { if (!covers(lat, lon)) throw new Error('point'); return { url: mapsUrl(...toLv95(lat, lon)) }; },
  parse(text) { const hits = parseMaps(text); return { kind: 'chflood', name: 'Swiss flood maps', info: [{ key: 'chflood', value: hits.map((h) => h.label).join(' · ') }] }; },
};
