/* SPDX-License-Identifier: Apache-2.0 */
/* i18n-ignore-file: registry data and request text for one open-data service; no sentence a person reads. */
/**
 * USGS 3D Elevation Program, elevation image service (getSamples): the heights at a grid of points round the site, asked in ONE POST request as a list of points
 * (so the positions are ours and the answer's locationId says which is which). Values are meters (NAVD 88 in the lower 48 states); "NoData" = outside the data.
 * Public domain (U.S. Geological Survey): credit the source. No key.
 * A grid has at most 31 × 31 = 961 points (the service answers up to 1000 samples a request, and the answer stays under the 24 h cache's size limit), so a larger
 * radius gives a coarser spacing, which is stated.
 *   layout({ lat, lon, radius }) → { n, radius, spacing (m), west, south, dlon, dlat }     node (i, j): i east from the west edge, j south from the NORTH edge
 *   parse(text, ctx) → { kind: 'terrain', grid: { cols, rows, spacing, west, north, dlon, dlat, z: number|null[] (row 0 = north), points, datum }, info }
 */
export const URL_SAMPLES = 'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/getSamples';
export const MAX_SIDE = 31, MIN_SIDE = 5, BEST_SPACING = 5;
const M_PER_DEG = 111320;   // the same flat-earth rule as site-context.js, so the grid sits under the buildings and roads of the same site

export function layout({ lat, lon, radius = 150 }) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 85 || Math.abs(lon) > 180) throw new Error('point');
  const r = Math.min(5000, Math.max(10, Number(radius) || 150));
  const n = Math.min(MAX_SIDE, Math.max(MIN_SIDE, Math.floor((2 * r) / BEST_SPACING + 1e-9) + 1)), spacing = (2 * r) / (n - 1);
  const mx = M_PER_DEG * Math.cos((lat * Math.PI) / 180), dlon = spacing / mx, dlat = spacing / M_PER_DEG;
  return { n, radius: r, spacing, west: lon - r / mx, north: lat + r / M_PER_DEG, dlon, dlat };
}

export const SOURCE = {
  id: 'usgs-3dep-grid', name: 'USGS 3DEP ground surface', licence: 'U.S. Geological Survey, 3D Elevation Program (public domain)', where: 'https://www.usgs.gov/3d-elevation-program', kinds: ['terrain'], needs: 'point',
  request: (ctx) => {
    const g = layout(ctx), points = [];
    for (let j = 0; j < g.n; j++) for (let i = 0; i < g.n; i++) points.push([Number((g.west + i * g.dlon).toFixed(7)), Number((g.north - j * g.dlat).toFixed(7))]);
    const body = new URLSearchParams({ f: 'json', geometryType: 'esriGeometryMultipoint', geometry: JSON.stringify({ points, spatialReference: { wkid: 4326 } }), returnFirstValueOnly: 'true', interpolation: 'RSP_BilinearInterpolation' });
    return { url: URL_SAMPLES, method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString() };
  },
  parse(text, ctx) {
    const j = JSON.parse(text);
    if (!j || !Array.isArray(j.samples)) throw new Error('bad answer');
    const g = layout(ctx), z = new Array(g.n * g.n).fill(null);
    let points = 0;
    for (const s of j.samples) {
      const k = Number(s?.locationId), v = typeof s?.value === 'string' && !s.value.trim() ? NaN : Number(s?.value ?? NaN);
      if (!Number.isInteger(k) || k < 0 || k >= z.length || !Number.isFinite(v) || v < -500 || v > 9000) continue;   // "NoData" and the service's fill numbers
      if (z[k] === null) points++;
      z[k] = v;
    }
    const info = points ? [{ key: 'spacing', value: Math.round(g.spacing * 100) / 100 }, { key: 'points', value: points }] : [{ key: 'usonly' }];
    return { kind: 'terrain', grid: { cols: g.n, rows: g.n, spacing: g.spacing, west: g.west, north: g.north, dlon: g.dlon, dlat: g.dlat, z, points, datum: 'NAVD 88' }, info };
  },
};
