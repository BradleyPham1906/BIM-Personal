/* V227 WO-06: the capture planner (src/js/engine/site/drone-panel.js). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, a + ' is not ' + b);
const P = () => X.bimDrnClean({});

test('the settings: the research\'s camera, 1 cm a pixel, 80 and 70 percent; nonsense falls back', () => {
  assert.deepEqual(P(), { sw: 13.2, sh: 8.8, f: 8.8, iw: 5472, gsd: 1, fo: 0.8, so: 0.7 });
  const c = X.bimDrnClean({ sw: 'x', gsd: -1, fo: 1, so: 0.5, iw: 4000.4 });
  assert.equal(c.sw, 13.2); assert.equal(c.gsd, 1); assert.equal(c.fo, 0.8); assert.equal(c.so, 0.5); assert.equal(c.iw, 4000);
});

test('a 60 x 12 m deck at 8 m: height, spacing, lines along its length, back and forth', () => {
  const box = { minX: 0, maxX: 60, minZ: -6, maxZ: 6, top: 8 };
  const p = X.bimDrnPlan(box, P());
  near(p.height, 8.8 * 5472 / 1320, 1e-9);            /* 36.48 m */
  near(p.alt, 8 + p.height, 1e-9);
  near(p.gsd, 1, 1e-12);
  near(p.fp.w, 13.2 * p.height / 8.8, 1e-9);
  near(p.fwd, p.fp.h * 0.2, 1e-9); near(p.side, p.fp.w * 0.3, 1e-9);
  assert.equal(p.along, 'x');
  assert.equal(p.count, X.bimDpLines(12, p.side));
  const m = X.bimDpLines(60, p.fwd);
  assert.equal(p.photos, p.count * m);
  /* the first line runs +x, the second back */
  assert.ok(p.wps[1].x > p.wps[0].x);
  if (p.count > 1) assert.ok(p.wps[m + 1].x < p.wps[m].x);
  /* centred on the deck */
  const xs = p.wps.map((w) => w.x);
  near((Math.min(...xs) + Math.max(...xs)) / 2, 30, 1e-9);
});

test('a footprint longer in z runs its lines along z; no selection, no plan', () => {
  const p = X.bimDrnPlan({ minX: 0, maxX: 10, minZ: 0, maxZ: 80, top: 0 }, P());
  assert.equal(p.along, 'z');
  assert.ok(p.wps.every((w) => Math.abs(w.x - 5) <= p.side * p.count));
  assert.match(X.bimDrnPlan(null, P()).error, /Select/);
  assert.match(X.bimDrnPlan({ minX: 0, maxX: 5000, minZ: 0, maxZ: 5000, top: 0 }, X.bimDrnClean({ gsd: 0.05, fo: 0.95, so: 0.95 })).error, /20000/);
});

test('the waypoints as CSV, with the site\'s place when it has one', () => {
  const p = X.bimDrnPlan({ minX: 0, maxX: 20, minZ: 0, maxZ: 4, top: 2 }, P());
  const L = X.bimDrnCsv(p, null).trim().split('\n');
  assert.equal(L[0], 'line,photo,x_m,z_m,altitude_m,latitude,longitude');
  assert.equal(L.length, p.photos + 1);
  assert.match(L[1], /^1,1,[-0-9.]+,[-0-9.]+,[0-9.]+,,$/);
  const G = X.bimDrnCsv(p, { lat: 40, lon: -75 }).trim().split('\n');
  const f = G[1].split(',');
  assert.ok(Math.abs(+f[5] - 40) < 0.001 && Math.abs(+f[6] + 75) < 0.001, G[1]);
});
