/* SPDX-License-Identifier: Apache-2.0 */
/* i18n-ignore-file: registry data and request text for one open-data service; no sentence a person reads. */
/**
 * Swiss federal geodata service (api3.geo.admin.ch), height profile service: the heights at a grid of points round the site, asked in ONE POST request as one line
 * that runs east along the first row, west along the next, and so on, with every grid node a vertex (distinct_points=True returns each vertex).
 * The service takes the Swiss grid only (sr=2056, LV95), so the nodes (regular in longitude/latitude, as the drawing needs them) are converted with swisstopo's
 * published approximate formulas (about 1 m), and the answer is matched back to the node by its easting/northing. Heights: the combined terrain model ("COMB",
 * swissALTI3D where it covers), meters, LN02. Read on 2026-12-23: docs.geo.admin.ch (get elevation profile) and the terms of the federal spatial data
 * infrastructure (free, no registration, fair use; credit "© Data: swisstopo"). No key; cross-origin allowed.
 * A grid has at most 31 × 31 = 961 points (the line takes 5000; the answer, about 100 KB, stays under the 24 h cache's size limit).
 *   layout({ lat, lon, radius }) → { n, radius, spacing (m), west, north, dlon, dlat }     node (i, j): i east from the west edge, j south from the NORTH edge
 *   parse(text, ctx) → { kind: 'terrain', grid: { cols, rows, spacing, west, north, dlon, dlat, z (row 0 = north), points, datum, empty }, info }
 */
export const URL_PROFILE = 'https://api3.geo.admin.ch/rest/services/profile.json';
export const MAX_SIDE = 31, MIN_SIDE = 5, BEST_SPACING = 5;
const M_PER_DEG = 111320;   // the same flat-earth rule as site-context.js, so the grid sits under the parcels and buildings of the same site

/** A rectangle round Switzerland: a point outside it is not sent to the service at all. */
export const covers = (lat, lon) => lat >= 45.8 && lat <= 47.85 && lon >= 5.9 && lon <= 10.55;

/** WGS84 → Swiss grid LV95, swisstopo's approximate formulas. */
export function toLv95(lat, lon) {
  const p = (lat * 3600 - 169028.66) / 10000, l = (lon * 3600 - 26782.5) / 10000;
  const e = 2600072.37 + 211455.93 * l - 10938.51 * l * p - 0.36 * l * p * p - 44.54 * l * l * l;
  const n = 1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p * p * p;
  return [e, n];
}

export function layout({ lat, lon, radius = 150 }) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || !covers(lat, lon)) throw new Error('point');
  const r = Math.min(5000, Math.max(10, Number(radius) || 150));
  const n = Math.min(MAX_SIDE, Math.max(MIN_SIDE, Math.floor((2 * r) / BEST_SPACING + 1e-9) + 1)), spacing = (2 * r) / (n - 1);
  const mx = M_PER_DEG * Math.cos((lat * Math.PI) / 180), dlon = spacing / mx, dlat = spacing / M_PER_DEG;
  return { n, radius: r, spacing, west: lon - r / mx, north: lat + r / M_PER_DEG, dlon, dlat };
}

/** The grid nodes in line order (row by row, direction alternating) as [k, easting, northing]; k = j * n + i. Coordinates to 0.1 m. */
export function nodes(g) {
  const out = [];
  for (let j = 0; j < g.n; j++) for (let m = 0; m < g.n; m++) {
    const i = j % 2 ? g.n - 1 - m : m;
    const [e, n] = toLv95(g.north - j * g.dlat, g.west + i * g.dlon);
    out.push([j * g.n + i, Number(e.toFixed(1)), Number(n.toFixed(1))]);
  }
  return out;
}
const key = (e, n) => Number(e).toFixed(1) + ',' + Number(n).toFixed(1);

export const SOURCE = {
  id: 'ch-terrain', name: 'Ground (Switzerland)', licence: '© Data: swisstopo (swissALTI3D terrain model; free of charge, fair use, terms of geo.admin.ch)', where: 'https://www.swisstopo.admin.ch/en/height-model-swissalti3d', kinds: ['terrain'], needs: 'point', covers,
  request: (ctx) => {
    const line = { type: 'LineString', coordinates: nodes(layout(ctx)).map(([, e, n]) => [e, n]) };
    const body = new URLSearchParams({ geom: JSON.stringify(line), sr: '2056', nb_points: '2', distinct_points: 'True' });
    return { url: URL_PROFILE, method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString() };
  },
  parse(text, ctx) {
    const j = JSON.parse(text);
    if (!Array.isArray(j)) throw new Error('bad answer');
    const g = layout(ctx), at = new Map(nodes(g).map(([k, e, n]) => [key(e, n), k])), z = new Array(g.n * g.n).fill(null);
    let points = 0;
    for (const s of j) {
      const k = at.get(key(s?.easting, s?.northing)), v = Number(s?.alts?.COMB ?? NaN);
      if (k === undefined || !Number.isFinite(v) || v < 100 || v > 5000) continue;   // no height in Switzerland is outside this
      if (z[k] === null) points++;
      z[k] = v;
    }
    const info = points ? [{ key: 'spacing', value: Math.round(g.spacing * 100) / 100 }, { key: 'points', value: points }] : [];
    return { kind: 'terrain', grid: { cols: g.n, rows: g.n, spacing: g.spacing, west: g.west, north: g.north, dlon: g.dlon, dlat: g.dlat, z, points, datum: 'LN02', empty: 'chonly' }, info };
  },
};
