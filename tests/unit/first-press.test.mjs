/* first-press.test.mjs -- V373: the first press works (src/js/engine/hub/press-wait.js, site/site-zone.js, sheets/plan-sheet.js; and the
   parts of bim/bim-press.js, sheets/plan-print.js, map/site-setup.js and terrain/terrain-tin.js that need no page). The cases of
   docs/work-orders/v373/SPEC.md part 4, worked by hand. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();
const fn = (n) => X[n];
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

test('a drawing tool that is on with no building open waits for one; one that needs none is pressed', () => {
  const off = fn('bimPwOff'), next = fn('bimPwNext');
  assert.equal(off('', true, false), 'Open an IFC first.', 'BimCraft 0.16: Wall is on with nothing open');
  assert.equal(next(st({ off: off('', true, false) })), 'new');
  assert.equal(next(st({ started: true, off: off('', true, false) })), 'wait');
  assert.equal(next(st({ open: true, off: off('', true, true) })), 'press');
  assert.equal(next(st({ off: off('', false, false) })), 'press', 'Settings');
  assert.equal(off('Select an element in the active view.', true, true), 'Select an element in the active view.', 'its own reason is kept');
});

test('which of BimCraft\'s tools draw: Wall, with no button of its own, is one', () => {
  const f = X.bimBprDraws, sel = (c) => '[data-ws-block="ribbon"][data-ws-command="' + c + '"]';
  assert.equal(f(sel('wall')), true); assert.equal(f('[data-ws-command="door"]'), true);
  assert.equal(f(sel('view.edges')), false); assert.equal(f('.ws-titlebar [data-ws-command="open"]'), false, 'Open IFC needs none');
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

/* ---- C-10 to C-13 ---- */
test('C-10 bimBprLevels: the project\'s levels in mm, the lowest first, each name once; never fewer than two', () => {
  const f = X.bimBprLevels;
  assert.deepEqual(same(f, [{ name: 'L2', elev: 3.5, height: 3 }, { name: 'L2', elev: 0, height: 3.5 }]), [{ name: 'L2', elevation: 0, height: 3500 }, { name: 'L2 (2)', elevation: 3500, height: 3000 }]);
  assert.deepEqual(f([]).map((l) => l.elevation), [0, 3000]);
  assert.deepEqual(f([{ name: 'Ground', elev: 1 }]).map((l) => [l.name, l.elevation]), [['Ground', 1000], ['Level 1', 4000]]);
});
test('C-10 bimBprBare: with no ribbon, on a phone, the tool\'s own button', () => {
  const f = X.bimBprBare, d = (phone, tabs) => ({ documentElement: { classList: { contains: () => phone } }, querySelector: () => (tabs ? {} : null) });
  assert.deepEqual(f(d(true, false), '[data-ws-command="wall"]'), ['[data-mtool="wall"]', 1]);
  assert.deepEqual(f(d(true, false), '[data-ws-command="analysis"]'), ['[data-rtab="analysis"]', 0]);
  assert.equal(f(d(false, false), '[data-ws-command="wall"]'), null, 'not a phone');
  assert.equal(f(d(true, true), '[data-ws-command="wall"]'), null, 'it has its ribbon');
  assert.equal(f(d(true, false), '[data-render-open]'), null, 'no ribbon tool');
});
test('C-13 bimStuSay: servers that failed alike are named together', () => {
  const f = X.bimStuSay;
  assert.equal(f(['a.org timed out', 'b.org timed out', 'c.org timed out']), 'OpenStreetMap: a.org, b.org and c.org timed out');
  assert.equal(f(['a.org timed out', 'b.org answered HTTP 504']), 'OpenStreetMap: a.org timed out; b.org answered HTTP 504');
  assert.equal(f(['a.org is busy', 'b.org timed out', 'c.org timed out']), 'OpenStreetMap: a.org is busy; b.org and c.org timed out');
  assert.equal(f([]), 'OpenStreetMap: no answer');
});
test('C-13 bimDelaunay: a kept triangulation is the same, and is not handed out to be changed', () => {
  const f = X.bimDelaunay, P = []; for (let i = 0; i < 24; i++) for (let j = 0; j < 24; j++) P.push([i * 5 + (j % 3) * 0.1, j * 5 + (i % 4) * 0.1]);
  const a = f(P), b = f(P); assert.deepEqual(a, b); b[0][0] = -1; assert.notEqual(f(P)[0][0], -1);
  P[30][0] += 2; const c = f(P); assert.deepEqual(c, X.bimDelaunayRun(P), 'moved points are triangulated again');
});
