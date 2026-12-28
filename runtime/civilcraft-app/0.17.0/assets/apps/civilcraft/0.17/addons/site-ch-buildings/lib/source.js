/* SPDX-License-Identifier: Apache-2.0 */
/* i18n-ignore-file: registry data and request text for one open-data service; no sentence a person reads. */
/**
 * Swiss federal geodata service (api3.geo.admin.ch), identify with a box, layer ch.swisstopo.vec25-gebaeude: building outlines round the point, in ONE GET
 * request, WGS84 (sr=4326), GeoJSON geometry. This is VECTOR25 (the buildings of the 1:25,000 national map, data of 1998 to 2006): it is the layer that
 * answers an identify request with outlines (read live 2026-12-23); newer buildings are missing and no heights come with it. At most 200 per request: no
 * second page (one request per press), the window says when the limit was reached. Terms read 2026-12-23: free, no registration, fair use; "© Data:
 * swisstopo". No key; cross-origin allowed. The box is reduced to the circle: outlines with no corner inside the radius are left out.
 */
export const URL_IDENTIFY = 'https://api3.geo.admin.ch/rest/services/all/MapServer/identify';
export const LAYER = 'ch.swisstopo.vec25-gebaeude';
export const LIMIT = 200;
export const covers = (lat, lon) => lat >= 45.8 && lat <= 47.85 && lon >= 5.9 && lon <= 10.55;
const M_PER_DEG = 111320;
const radiusOf = (radius) => Math.min(2000, Math.max(10, Number(radius) || 150));

export const SOURCE = {
  id: 'ch-buildings', name: 'Buildings (Switzerland, map of 1998–2006)', licence: '© Data: swisstopo (VECTOR25 buildings, 1998–2006; free of charge, fair use, terms of geo.admin.ch)', where: 'https://www.swisstopo.admin.ch/en', kinds: ['buildings'], needs: 'point', covers,
  request: ({ lat, lon, radius }) => {
    if (!covers(lat, lon)) throw new Error('point');
    const r = radiusOf(radius), dLat = r / M_PER_DEG, dLon = r / (M_PER_DEG * Math.cos((lat * Math.PI) / 180));
    const q = new URLSearchParams({ geometry: [lon - dLon, lat - dLat, lon + dLon, lat + dLat].map((v) => v.toFixed(6)).join(','), geometryType: 'esriGeometryEnvelope', layers: 'all:' + LAYER, tolerance: '0', sr: '4326', geometryFormat: 'geojson', returnGeometry: 'true', limit: String(LIMIT), lang: 'en' });
    return { url: URL_IDENTIFY + '?' + q };
  },
  parse(text, ctx) {
    const j = JSON.parse(text);
    if (!j || !Array.isArray(j.results)) throw new Error('bad answer');
    const r = radiusOf(ctx.radius), mx = M_PER_DEG * Math.cos((ctx.lat * Math.PI) / 180);
    const near = ([x, y]) => Math.hypot((x - ctx.lon) * mx, (y - ctx.lat) * M_PER_DEG) <= r;
    const corners = (g) => (g.type === 'Polygon' ? g.coordinates.flat() : g.coordinates.flat(2));
    const features = j.results.filter((f) => /Polygon$/.test(f?.geometry?.type || '') && corners(f.geometry).some(near))
      .map((f) => ({ type: 'Feature', geometry: f.geometry, properties: { area_m2: Math.round(Number(f.properties?.area) || 0) } }));
    return { geojson: JSON.stringify({ type: 'FeatureCollection', features }), kind: 'buildings', name: 'Swiss buildings', note: j.results.length >= LIMIT ? 'capped' : features.length ? '' : 'nobuildings' };
  },
};
