/* philadelphia.mjs -- V375: eight real Philadelphia lots, one a district, with the lots around them, their zoning and their overlays, as
   the City's services answered on 2026-12-25 (tests/fixtures/data/v375-philadelphia.json.gz; City of Philadelphia, OpenDataPhilly).
   answer(url) gives what the service said for the recorded lot nearest the place asked about; null for any other address. */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const file = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'fixtures', 'data', 'v375-philadelphia.json.gz');
export const LOTS = JSON.parse(zlib.gunzipSync(fs.readFileSync(file))).lots;

export function answer(url) {
  const m = /\/services\/(PWD_PARCELS|Zoning_BaseDistricts|Zoning_Overlays)\/FeatureServer\/0\/query\?/.exec(String(url));
  if (!m) return null;
  const g = (new URL(url).searchParams.get('geometry') || '').split(',').map(Number);
  if (g.length < 2 || g.some((v) => !Number.isFinite(v))) return null;
  const x = g.length === 4 ? (g[0] + g[2]) / 2 : g[0], y = g.length === 4 ? (g[1] + g[3]) / 2 : g[1];
  const l = LOTS.map((q) => ({ q, d: Math.hypot((q.at[1] - x) * 0.766, q.at[0] - y) })).sort((a, b) => a.d - b.d)[0];
  return l.d < 0.0015 ? JSON.stringify(l.q[m[1]]) : null;
}
/* fetch, from the recording: off names the services that do not answer */
export function serve(g, off = []) {
  const asked = [];
  g.fetch = async (url) => {
    asked.push(String(url));
    const a = off.some((n) => String(url).includes(n)) ? null : answer(url);
    if (a === null) throw new TypeError('Failed to fetch');
    return { ok: true, status: 200, text: async () => a, json: async () => JSON.parse(a) };
  };
  return asked;
}
