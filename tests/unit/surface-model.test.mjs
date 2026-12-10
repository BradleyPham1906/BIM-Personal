// V202 part C, the surface model: GEM-15's DSM and DTM, levelled to the local ground, and heights from them
// (docs/work-orders/v202/SPEC.md, part C). The pure functions of WO-24 to WO-26, in src/js/engine/map/surface-model.js.
//
//   node --test docs/work-orders/v202/v202-surface.test.mjs
//
// V202C_IMPL=<path to an .mjs exporting the functions> runs the same tests against another implementation
// (Claude checked these tests that way against a reference, 2026-11-21).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const F = loadEngine();
const B = 'https://storage.googleapis.com/climate-and-sustainability/gem-15/';

// ---- WO-24 bimGemCell ---- (names read from GEM-15's STAC catalog, 2026-11-21)
test('WO-24 the cell and its two files at 30th Street Station', () => {
  assert.deepEqual(F.bimGemCell(-75.1822, 39.9557), {
    group: 'p30_m80', cell: 'wm76s39', dsm: B + 'p30_m80/wm76s39/dsm/zall/mosaic.tif', dtm: B + 'p30_m80/wm76s39/dtm/zall/mosaic.tif' });
});
test('WO-24 the names in every quarter of the globe', () => {
  const c = (lon, lat) => { const r = F.bimGemCell(lon, lat); return r && r.group + '/' + r.cell; };
  assert.equal(c(-9.5, 51.2), 'p50_m10/wm10s51');
  assert.equal(c(0.3, 50.5), 'p50_p0/w0s50');
  assert.equal(c(172.4, -34.2), 'm40_p170/w172sm35');
  assert.equal(c(-70.5, -0.5), 'm10_m80/wm71sm1');
  assert.equal(c(-70, 10), 'p10_m70/wm70s10', 'a whole degree starts its own cell');
});
test('WO-24 null outside 61 S to 84 N, off the globe or for bad input', () => {
  assert.equal(F.bimGemCell(0, 84), null);
  assert.equal(F.bimGemCell(0, -61.5), null);
  assert.notEqual(F.bimGemCell(0, -61), null);
  assert.equal(F.bimGemCell(180, 10), null);
  assert.equal(F.bimGemCell(NaN, 10), null);
});

// ---- WO-25 bimSurfaceOffset ----
const open = (ref, dtm) => ({ ref, dtm, dsm: dtm + 0.2, std: 0.3 });
test('WO-25 the median offset over open ground, and its spread', () => {
  const r = F.bimSurfaceOffset([open(10, 12), open(11, 13.5), open(12, 13.6), open(9, 11), open(10, 12.4)]);
  assert.deepEqual(r, { offset: -2, n: 5, mad: 0.4 });
});
test('WO-25 cells under buildings or trees, or with missing values, are left out', () => {
  const p = [open(10, 12), open(10, 12), open(10, 12), open(10, 12), open(10, 13),
    { ref: 10, dtm: 30, dsm: 46, std: 0.5 }, { ref: 10, dtm: 30, dsm: 30.5, std: 3.2 }, { ref: null, dtm: 1, dsm: 1, std: 0 }, { ref: 5, dtm: NaN, dsm: 1, std: 0 }, null];
  assert.deepEqual(F.bimSurfaceOffset(p), { offset: -2, n: 5, mad: 0 });
});
test('WO-25 null with fewer than five open cells', () => {
  assert.equal(F.bimSurfaceOffset([open(1, 2), open(1, 2), open(1, 2), open(1, 2)]), null);
  assert.equal(F.bimSurfaceOffset(null), null);
});
test('WO-25 an even count takes the mean of the middle two', () => {
  assert.equal(F.bimSurfaceOffset([open(0, 1), open(0, 2), open(0, 3), open(0, 4), open(0, 5), open(0, 6)]).offset, -3.5);
});

// ---- WO-26 bimFootprintHeight ----
test('WO-26 the median of the 95th percentiles over the footprint, above the ground', () => {
  const cells = [{ p95: 47.2 }, { p95: 46.8 }, { p95: 47.6 }, { p95: 45.1 }, { p95: 47.0 }];
  assert.deepEqual(F.bimFootprintHeight(cells, 13.2), { h: 33.8, n: 5, spread: 0.2, from: 'gem15' });
});
test('WO-26 null with under three cells, nothing standing (under 2 m), or no ground', () => {
  assert.equal(F.bimFootprintHeight([{ p95: 20 }, { p95: 20 }], 5), null);
  assert.equal(F.bimFootprintHeight([{ p95: 6 }, { p95: 6.5 }, { p95: 6.9 }], 5), null);
  assert.equal(F.bimFootprintHeight([{ p95: 20 }, { p95: 20 }, { p95: 20 }], NaN), null);
  assert.equal(F.bimFootprintHeight(null, 5), null);
});
test('WO-26 missing values are skipped; an even count takes the mean of the middle two', () => {
  const r = F.bimFootprintHeight([{ p95: 10 }, { p95: NaN }, { p95: 12 }, {}, { p95: 14 }, { p95: 16 }], 2);
  assert.deepEqual(r, { h: 11, n: 4, spread: 2, from: 'gem15' });
});

test('audit 2026-12-08: null is not a number', () => {
  assert.equal(F.bimGemCell(null, 39.9), null);
  assert.equal(F.bimGemCell(-75.2, null), null);
  const cells = [{ p95: 47.2 }, { p95: null }, { p95: 46.8 }, { p95: 47.6 }];
  assert.equal(F.bimFootprintHeight(cells, null), null);
  assert.equal(F.bimFootprintHeight(cells, 13.2).n, 3);
  const pairs = [0, 1, 2, 3].map(() => ({ ref: 10, dtm: 12, dsm: 12.2, std: 0.3 })).concat([{ ref: null, dtm: 12, dsm: 12, std: 0 }]);
  assert.equal(F.bimSurfaceOffset(pairs), null);
});

// WO-29: a synthetic GEM-15 tile in UTM zone 18, 15 m nodes, around 30th Street
function synth(fill) {
  const lon = -75.1822, lat = 39.9557, q = F.bimUtmFwd(lon, lat, 18, false), w = 21, h = 21;
  const grid = { w, h, x0: q[0] - 150, y0: q[1] + 150, dx: 15, dy: -15 };
  const T = { ok: true, cell: 'wm76s39', zone: 18, south: false, grid, dtm: new Float32Array(w * h), mean: new Float32Array(w * h),
    p5: new Float32Array(w * h), p50: new Float32Array(w * h), p95: new Float32Array(w * h), std: new Float32Array(w * h) };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) fill(T, j * w + i, i, j);
  return { G: { ok: true, tiles: [T], shift: 1.2, to: 'navd88', offset: 0, level: null }, lon, lat, q };
}

test('WO-29: the cells an area touches, each once', () => {
  const c = F.bimGemCells({ w: -75.19, s: 39.95, e: -75.17, n: 39.96 });
  assert.equal(c.length, 1);
  assert.equal(c[0].cell, 'wm76s39');
  assert.equal(F.bimGemCells({ w: -76.01, s: 39.99, e: -75.99, n: 40.01 }).length, 4);
  assert.equal(F.bimGemCells({ w: 0, s: 85, e: 1, n: 86 }).length, 0);
});

test('WO-29: a node sampled, on the project datum and levelled', () => {
  const { G, lon, lat } = synth((T, k) => { T.dtm[k] = 10; T.mean[k] = 10.2; T.p95[k] = 10.5; T.std[k] = 0.2; });
  const v = F.bimGemSample(G, lon, lat);
  assert.ok(Math.abs(v.dtm - 11.2) < 1e-6 && Math.abs(v.p95 - 11.7) < 1e-6);
  assert.equal(F.bimGemSample(G, lon + 0.1, lat), null);
  const L = F.bimGemLevel(G, () => 8.0); // the local ground 3.2 m under GEM-15's shifted terrain
  assert.equal(L.offset, -3.2);
  assert.ok(Math.abs(F.bimGemSample(G, lon, lat).dtm - 8.0) < 1e-6);
});

test('WO-29: a footprint\'s height is its median p95 less its median ground', () => {
  const { G, lon, lat } = synth((T, k, i, j) => { T.dtm[k] = 12; T.mean[k] = 12; T.std[k] = 0.1;
    T.p95[k] = (i >= 8 && i <= 12 && j >= 8 && j <= 12) ? 46 : 12; });
  const d = 30 / 111320, dl = 30 / (111320 * Math.cos(lat * Math.PI / 180));
  const ring = [[lon - dl, lat - d], [lon + dl, lat - d], [lon + dl, lat + d], [lon - dl, lat + d]];
  const r = F.bimGemFootprint(G, ring);
  assert.equal(r.h, 34);
  assert.equal(r.from, 'gem15');
  assert.ok(r.n >= 9);
  assert.equal(F.bimGemFootprint(G, ring.slice(0, 2)), null);
});

test('WO-29: the toast says the shift, the levelling and the heights', () => {
  const t = F.bimGemToastText({ ok: true, to: 'navd88', shift: 1.208, level: { offset: -3.38, n: 412 } }, 5, 2);
  assert.match(t, /GEM-15 moved from EGM96 to NAVD88 \(GEOID18\) \(\+1\.21 m here\)/);
  assert.match(t, /levelled to 3DEP by -3\.38 m over 412 open cells/);
  assert.match(t, /5 building heights from GEM-15; 2 tree heights from GEM-15/);
  assert.match(F.bimGemToastText({ ok: true, to: 'egm96', shift: 0, level: null }, 0, 0), /^GEM-15 not levelled$/);
  assert.match(F.bimGemToastText({ ok: false, err: 'timeout' }), /not read \(timeout\)/);
});
