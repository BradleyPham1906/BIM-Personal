/* SPDX-License-Identifier: Apache-2.0 */
/* i18n-ignore-file: registry data and request text for one open-data service; no sentence a person reads. */
/**
 * Swiss federal geodata service (api3.geo.admin.ch), identify, layer ch.swisstopo-vd.amtliche-vermessung (official cadastral survey, open data): the parcel(s) at
 * the point, in ONE GET request, WGS84 (sr=4326), GeoJSON geometry. Properties read live 2026-12-23: number, ak (canton), bfsnr (municipality number),
 * egris_egrid. The service gives no area and no municipality name: the area is computed from the outline. Some cantons publish no parcels through the federal
 * service: the answer is then empty. Terms read 2026-12-23: free, no registration, fair use; cite the source (cadastral surveying, the cantons). No key;
 * cross-origin allowed.
 */
export const URL_IDENTIFY = 'https://api3.geo.admin.ch/rest/services/all/MapServer/identify';
export const LAYER = 'ch.swisstopo-vd.amtliche-vermessung';
export const covers = (lat, lon) => lat >= 45.8 && lat <= 47.85 && lon >= 5.9 && lon <= 10.55;

/** Area in square meters of a GeoJSON Polygon or MultiPolygon in longitude/latitude (flat earth at the outline; holes subtracted). */
export function areaM2(geometry) {
  const polys = geometry?.type === 'Polygon' ? [geometry.coordinates] : geometry?.type === 'MultiPolygon' ? geometry.coordinates : [];
  let total = 0;
  for (const rings of polys) rings.forEach((ring, k) => {
    const [x0, y0] = ring[0], mx = 111320 * Math.cos((y0 * Math.PI) / 180), my = 111320;
    let a = 0;
    for (let i = 0; i < ring.length; i++) { const [x1, y1] = ring[i], [x2, y2] = ring[(i + 1) % ring.length]; a += (x1 - x0) * mx * ((y2 - y0) * my) - (x2 - x0) * mx * ((y1 - y0) * my); }
    total += (k ? -1 : 1) * Math.abs(a / 2);
  });
  return total;
}

export const SOURCE = {
  id: 'ch-parcels', name: 'Parcel (Switzerland)', licence: '© Data: official cadastral surveying, the cantons, via swisstopo (free of charge, fair use, terms of geo.admin.ch)', where: 'https://www.cadastre.ch/en', kinds: ['parcels'], needs: 'point', covers,
  request: ({ lat, lon }) => {
    if (!covers(lat, lon)) throw new Error('point');
    const q = new URLSearchParams({ geometry: lon.toFixed(6) + ',' + lat.toFixed(6), geometryType: 'esriGeometryPoint', layers: 'all:' + LAYER, tolerance: '0', sr: '4326', geometryFormat: 'geojson', returnGeometry: 'true', limit: '10', lang: 'en' });
    return { url: URL_IDENTIFY + '?' + q };
  },
  parse(text) {
    const j = JSON.parse(text);
    if (!j || !Array.isArray(j.results)) throw new Error('bad answer');
    const found = j.results.filter((f) => /Polygon$/.test(f?.geometry?.type || '')).map((f) => ({ f, area: areaM2(f.geometry) })).sort((a, b) => a.area - b.area);
    if (!found.length) return { geojson: JSON.stringify({ type: 'FeatureCollection', features: [] }), kind: 'parcels', name: 'Swiss parcel', note: 'noparcel' };
    const features = found.map(({ f, area }) => ({ type: 'Feature', geometry: f.geometry, properties: { parcelnumber: String(f.properties?.number ?? ''), canton: f.properties?.ak ?? '', bfs_number: f.properties?.bfsnr ?? '', egrid: f.properties?.egris_egrid ?? '', area_m2: Math.round(area) } }));
    const p = features[0].properties;
    return { geojson: JSON.stringify({ type: 'FeatureCollection', features }), kind: 'parcels', name: 'Swiss parcel', note: 'parcel',
      info: [{ key: 'chparcel', value: p.parcelnumber }, { key: 'chmuni', value: [p.bfs_number, p.canton].filter((v) => v !== '').join(' ') }, { key: 'chparea', value: p.area_m2 }] };
  },
};
