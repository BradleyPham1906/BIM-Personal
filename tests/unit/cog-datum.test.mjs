// V202 part C, heights on one datum (docs/work-orders/v202/SPEC.md, part C).
// The pure functions of WO-22 and WO-23, in src/js/engine/map/cog-datum.js.
//
//   node --test docs/work-orders/v202/v202-datum.test.mjs
//   node --test --test-name-pattern="WO-22" docs/work-orders/v202/v202-datum.test.mjs
//
// V202C_IMPL=<path to an .mjs exporting the functions> runs the same tests against another implementation
// (Claude checked these tests that way against a reference, 2026-11-21).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const F = loadEngine();
const near = (a, b, e, msg) => assert.ok(Math.abs(a - b) <= (e || 1e-9), (msg || '') + ' ' + a + ' vs ' + b);

// ---- WO-22 bimGeoidAt ----
// a 3 x 2 grid of nodes: x0 230, y0 58 (the first node, north-west), 1 degree apart, rows from the north
const GRID = { w: 3, h: 2, x0: 230, y0: 58, dx: 1, dy: -1, data: new Float32Array([0, 1, 2, 10, 11, 12]) };
test('WO-22 bilinear between nodes; longitudes taken round to the grid', () => {
  near(F.bimGeoidAt(GRID, 230, 58), 0);
  near(F.bimGeoidAt(GRID, -130, 58), 0, 1e-9, '-130 is 230');
  near(F.bimGeoidAt(GRID, 230.5, 58), 0.5);
  near(F.bimGeoidAt(GRID, -129.5, 57.5), 5.5);
  near(F.bimGeoidAt(GRID, 232, 57), 12, 1e-9, 'the last node');
  near(F.bimGeoidAt(GRID, 231.25, 57.75), 3.75);
});
test('WO-22 NaN off the grid, at a NaN node or for bad input', () => {
  assert.ok(Number.isNaN(F.bimGeoidAt(GRID, 233, 58)));
  assert.ok(Number.isNaN(F.bimGeoidAt(GRID, 231, 59)));
  assert.ok(Number.isNaN(F.bimGeoidAt(GRID, 231, 56.5)));
  const g2 = { ...GRID, data: new Float32Array([0, NaN, 2, 10, 11, 12]) };
  assert.ok(Number.isNaN(F.bimGeoidAt(g2, 230.5, 57.5)));
  near(F.bimGeoidAt(g2, 231.5, 57), 11.5, 1e-9, 'the NaN node is not one of the four');
  assert.ok(Number.isNaN(F.bimGeoidAt(GRID, NaN, 58)));
  assert.ok(Number.isNaN(F.bimGeoidAt(null, 230, 58)));
});

// ---- WO-23 bimDatumShift ----
// measured at 30th Street Station, 2026-11-21: N EGM96 -34.274, EGM2008 -33.843, GEOID18 (NAVD88) -32.979
const N = { egm96: -34.274, egm2008: -33.843, navd88: -32.979 };
test('WO-23 a height moved between datums at 30th Street Station', () => {
  near(F.bimDatumShift(10, 'egm96', 'navd88', N), 8.705, 1e-9, 'an EGM96 height reads 1.295 m high against NAVD88');
  near(F.bimDatumShift(10, 'navd88', 'egm96', N), 11.295, 1e-9);
  near(F.bimDatumShift(10, 'egm2008', 'navd88', N), 9.136, 1e-9);
  near(F.bimDatumShift(10, 'navd88', 'navd88', N), 10);
  near(F.bimDatumShift(10, 'ellipsoid', 'navd88', N), 42.979, 1e-9);
  near(F.bimDatumShift(10, 'egm96', 'ellipsoid', N), -24.274, 1e-9);
});
test('WO-23 NaN for an unknown datum, a missing N or a bad height', () => {
  assert.ok(Number.isNaN(F.bimDatumShift(10, 'navd29', 'navd88', N)));
  assert.ok(Number.isNaN(F.bimDatumShift(10, 'egm96', 'navd88', { egm96: -34 })));
  assert.ok(Number.isNaN(F.bimDatumShift(NaN, 'egm96', 'navd88', N)));
  assert.ok(Number.isNaN(F.bimDatumShift(10, 'egm96', 'navd88', null)));
});

test('audit 2026-12-08: null is not a number', () => {
  const g = { w: 2, h: 2, x0: 0, y0: 1, dx: 1, dy: -1, data: [1, 2, 3, 4] };
  assert.ok(Number.isNaN(F.bimGeoidAt(g, null, 0.5)));
  assert.ok(Number.isNaN(F.bimGeoidAt(g, 0.5, null)));
  assert.ok(Number.isNaN(F.bimGeoidAt({ ...g, data: [1, null, 3, 4] }, 0.5, 0.5)));
  assert.ok(Number.isNaN(F.bimDatumShift(null, 'egm96', 'navd88', { egm96: -34.274, navd88: -32.979 })));
  assert.ok(Number.isNaN(F.bimDatumShift(10, 'egm96', 'navd88', { egm96: null, navd88: -32.979 })));
  assert.equal(F.bimDatumShift(10, 'ellipsoid', 'ellipsoid', {}), 10);
});

test('the registry names each datum and its grid', () => {
  const d = F.bimGeoDatums();
  assert.equal(d.navd88.epsg, 5703);
  assert.equal(d.egm96.grid, 'https://cdn.proj.org/us_nga_egm96_15.tif');
  assert.match(d.navd88.credit, /NGS/);
});

test('WO-28: the project datum by place, and each source\'s datum', () => {
  assert.equal(F.bimProjectDatum(39.9545, -75.18), 'navd88');
  assert.equal(F.bimProjectDatum(51.5, -0.12), 'egm96');
  assert.equal(F.bimProjectDatum(21.3, -157.8), 'egm96'); // Hawaii: GEOID12B, not GEOID18
  assert.equal(F.bimProjectDatum(null, -75), 'egm96');
  assert.equal(F.bimSourceDatum('3dep'), 'navd88');
  assert.equal(F.bimSourceDatum('city'), 'navd88');
  assert.equal(F.bimSourceDatum('gem15'), 'egm96');
  assert.equal(F.bimSourceDatum('terrarium', 39.95, -75.18), 'navd88');
  assert.equal(F.bimSourceDatum('terrarium', 48.85, 2.35), 'egm96');
  assert.equal(F.bimSourceDatum('osm'), null);
});

test('WO-28: a COG window holds the box and a node all round, clamped', () => {
  // GEOID18-like: 1 arc-minute, first node 24 N 230 E, rows from the north (y0 the north edge)
  const g = { w: 4201, h: 2041, x0: 230, y0: 58, dx: 1 / 60, dy: -1 / 60 };
  const win = F.bimCogWindow(g, [284.8, 39.9, 284.85, 39.96], 1);
  const node = (i, j) => [g.x0 + i * g.dx, g.y0 + j * g.dy];
  assert.ok(node(win[0], 0)[0] < 284.8 - g.dx / 2 && node(win[2] - 1, 0)[0] > 284.85 + g.dx / 2);
  assert.ok(node(0, win[1])[1] > 39.96 && node(0, win[3] - 1)[1] < 39.9);
  assert.deepEqual(F.bimCogWindow(g, [229, 57.99, 229.5, 59], 1), null);
  assert.deepEqual(F.bimCogWindow({ w: 3, h: 3, x0: 0, y0: 2, dx: 1, dy: -1 }, [-5, -5, 5, 5], 1), [0, 0, 3, 3]);
  assert.equal(F.bimCogWindow({ w: 3, h: 3, x0: 0, y0: 2, dx: 1, dy: 1 }, [0, 0, 1, 1], 0), null);
});
