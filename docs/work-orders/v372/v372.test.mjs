/* V372's work-order tests (docs/work-orders/v372/SPEC.md part 4): the pure functions of src/js/engine/hub/press-wait.js,
   src/js/engine/site/site-zone.js and src/js/engine/sheets/plan-sheet.js. Outside tests/unit/ while the work orders are open:
     node --test docs/work-orders/v372/v372.test.mjs
     node --test --test-name-pattern="WO-01" docs/work-orders/v372/v372.test.mjs
   A function not built yet fails its own cases and no others. Expected values are worked by hand from the spec. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const FILES = ['hub/press-wait.js', 'site/site-zone.js', 'sheets/plan-sheet.js'];
const NAMES = ['bimPwNext', 'bimSzRead', 'bimSzKeep', 'bimPlSheet', 'bimPlMeasure'];
function load() {
  let src = FILES.map((f) => path.join(ROOT, 'src/js/engine', f)).filter((f) => fs.existsSync(f))
    .map((f) => fs.readFileSync(f, 'utf8').replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\n$/, '\n')).join('\n');
  if (process.env.V372_REF) src += fs.readFileSync(process.env.V372_REF, 'utf8');
  return new Function(src + '\nreturn {' + NAMES.map((n) => n + ':typeof ' + n + "==='function'?" + n + ':undefined').join(',') + '};')();
}
const X = load();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is not built yet'); return X[n]; };
const same = (f, ...a) => { const b = JSON.stringify(a), r = f(...a); assert.equal(JSON.stringify(a), b, 'the input was changed'); return r; };

/* ---- WO-01 ---- */
const st = (o) => Object.assign({ ready: true, open: false, building: false, started: false, there: true, off: 'Open an IFC first.', ms: 0, max: 30000 }, o);
test('WO-01 bimPwNext: a tool that is on is pressed', () => {
  const f = fn('bimPwNext');
  assert.equal(same(f, st({ open: true, building: true, off: '' })), 'press');
  assert.equal(f(st({ open: true, off: '', ms: 30000 })), 'press', 'on at the last moment is still pressed');
});
test('WO-01 bimPwNext: while the building loads it waits, and never says to open an IFC', () => {
  const f = fn('bimPwNext');
  assert.equal(f(st({ ready: false, building: true })), 'wait');
  assert.equal(f(st({ building: true, ms: 750 })), 'wait', 'the page is ready before the building is open');
  assert.equal(f(st({ open: true, building: true, there: false, off: '' })), 'wait', 'its tab is still being drawn');
});
test('WO-01 bimPwNext: with no building one is started, once', () => {
  const f = fn('bimPwNext');
  assert.equal(f(st({ ready: false })), 'wait', 'not before the page is ready');
  assert.equal(f(st({})), 'new');
  assert.equal(f(st({ started: true })), 'wait');
});
test('WO-01 bimPwNext: a tool off for a reason of its own stops at once; time runs out', () => {
  const f = fn('bimPwNext');
  assert.equal(f(st({ open: true, building: true, off: 'Select an element in the active view.' })), 'stop');
  assert.equal(f(st({ building: true, ms: 30000 })), 'stop');
  assert.equal(f(st({ ready: false, ms: 30000 })), 'stop');
});

/* ---- WO-02 ---- */
test('WO-02 bimSzRead: the zone and its offset', () => {
  const f = fn('bimSzRead');
  assert.deepEqual(same(f, { utc_offset_seconds: -18000, timezone: 'America/New_York' }), { tz: -5, zone: 'America/New_York' });
  assert.deepEqual(f({ utc_offset_seconds: 20700, timezone: ' Asia/Kathmandu ' }), { tz: 5.75, zone: 'Asia/Kathmandu' });
  assert.deepEqual(f({ utc_offset_seconds: 0 }), { tz: 0, zone: '' }, 'zero is an offset');
});
test('WO-02 bimSzRead: what is not an answer is null', () => {
  const f = fn('bimSzRead');
  for (const x of [null, undefined, 'x', {}, { utc_offset_seconds: '3600' }, { utc_offset_seconds: NaN }, { utc_offset_seconds: 50401 }, { utc_offset_seconds: -43201 }]) assert.equal(f(x), null);
});

/* ---- WO-03 ---- */
const NY = { tz: -4, zone: 'America/New_York' };
test('WO-03 bimSzKeep: a site with no offset gets the zone and its standard time', () => {
  const f = fn('bimSzKeep');
  assert.deepEqual(same(f, { lat: 39.95, lon: -75.16 }, NY, -5), { lat: 39.95, lon: -75.16, tz: -5, tzAuto: true, zone: 'America/New_York' });
  assert.equal(f({ lat: 1, lon: 1 }, NY, null).tz, -4, 'no standard time known: the offset answered');
  assert.equal(f({ tz: 0, tzAuto: true, zone: 'Europe/London' }, NY, -5).tz, -5, 'an automatic zero is replaced');
});
test('WO-03 bimSzKeep: an offset typed by the owner stays, zero too', () => {
  const f = fn('bimSzKeep');
  assert.deepEqual(f({ lat: 1, tz: 0 }, NY, -5), { lat: 1, tz: 0, zone: 'America/New_York' });
  assert.equal(f({ tz: 3 }, NY, -5).tz, 3);
});
test('WO-03 bimSzKeep: a new place with no answer never keeps the last place\'s zone', () => {
  const f = fn('bimSzKeep');
  assert.deepEqual(same(f, { lat: 52.4, lon: 4.9, tz: -5, tzAuto: true, zone: 'America/New_York' }, null, null), { lat: 52.4, lon: 4.9 });
  assert.deepEqual(f({ lat: 52.4, tz: -5, zone: 'America/New_York' }, null, null), { lat: 52.4, tz: -5 }, 'typed stays, the zone goes');
});

/* ---- WO-04 ---- */
test('WO-04 bimPlSheet: the largest standard scale that fits an A3', () => {
  const f = fn('bimPlSheet');
  assert.deepEqual(f(20, 20), { den: 100, W: 420, H: 297 });
  assert.deepEqual(f(20, 13.8), { den: 50, W: 420, H: 297 }, '400 x 276 mm fits 400 x 277');
  assert.deepEqual(f(20, 13.9), { den: 100, W: 420, H: 297 });
});
test('WO-04 bimPlSheet: turned upright only when that gives a larger scale', () => {
  const f = fn('bimPlSheet');
  assert.deepEqual(f(80, 150), { den: 500, W: 297, H: 420 }, '160 x 300 mm: not on its side at 1:500');
  assert.deepEqual(f(50, 60), { den: 200, W: 297, H: 420 }, '250 x 300 mm: upright beats 1:250 on its side');
  assert.deepEqual(f(50, 50), { den: 200, W: 420, H: 297 }, '250 x 250 mm fits both ways: on its side');
});
test('WO-04 bimPlSheet: too large, or no size', () => {
  const f = fn('bimPlSheet');
  assert.deepEqual(f(2000, 1385), { den: 5000, W: 420, H: 297 });
  for (const a of [[2001, 1385], [0, 5], [5, -1], [NaN, 5], [5, Infinity], ['5', 5]]) assert.equal(f(...a), null);
});

/* ---- WO-05 ---- */
const num = (s, k) => { const m = new RegExp('/' + k + ' \\[<< [^\\]]*?/U \\(([^)]*)\\) /C ([0-9.]+)').exec(s); return m && [m[1], Number(m[2])]; };
test('WO-05 bimPlMeasure: the scale a PDF reader measures by', () => {
  const s = fn('bimPlMeasure')({ den: 100, W: 1190.55, H: 841.89, unit: 'm' });
  assert.match(s, /^\/VP \[<< \/Type \/Viewport \/BBox \[0 0 1190\.55 841\.89\] /);
  assert.match(s, /\/Measure << \/Type \/Measure \/Subtype \/RL \/R \(1:100\) /);
  const x = num(s, 'X'); assert.equal(x[0], 'm'); assert.ok(Math.abs(x[1] - 0.0352777778) < 1e-9, 'a point is 25.4/72 mm on paper, 100 times that on site');
  assert.deepEqual(num(s, 'D'), ['m', 1]); assert.deepEqual(num(s, 'A'), ['sq m', 1]);
  assert.equal((s.match(/<</g) || []).length, (s.match(/>>/g) || []).length); assert.equal((s.match(/\[/g) || []).length, (s.match(/\]/g) || []).length);
});
test('WO-05 bimPlMeasure: feet, and nothing without a scale', () => {
  const f = fn('bimPlMeasure');
  const x = num(f({ den: 200, W: 100, H: 100, unit: 'ft' }), 'X'); assert.equal(x[0], 'ft'); assert.ok(Math.abs(x[1] - 0.2314814815) < 1e-9);
  assert.deepEqual(num(f({ den: 200, W: 100, H: 100, unit: 'ft' }), 'A'), ['sq ft', 1]);
  for (const d of [0, null, NaN, -100]) assert.equal(f({ den: d, W: 100, H: 100, unit: 'm' }), '');
});
