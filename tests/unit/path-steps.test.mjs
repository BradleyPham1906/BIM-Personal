/* path-steps.test.mjs -- V368 (docs/work-orders/v368/SPEC.md): the path's pure functions, and the wiring that needs no browser: a
   building's record of its masses. Expected values are worked by hand. The boards kept on a restore (C-10) redraw the page, so
   tests/e2e/bim_phase368_path_check.mjs has them. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const X = loadEngine();
const fn = (n) => { assert.equal(typeof X[n], 'function', n + ' is missing'); return X[n]; };

const F = { place: true, lot: true, masses: 0, building: false, changed: false, study: 'none', sheets: 0, missing: 0 };
const st = (f) => fn('bimPaSteps')(Object.assign({}, F, f));
const states = (f) => st(f).map((s) => s.state).join(' ');

test('WO-01 bimPaSteps: five steps in order, each with its words and its action', () => {
  const s = st({ place: false, lot: false });
  assert.deepEqual(s.map((x) => x.id), ['site', 'mass', 'building', 'analyze', 'present']); assert.deepEqual(s.map((x) => x.name), ['Site', 'Mass', 'Building', 'Analyze', 'Present']);
  assert.deepEqual(s.map((x) => x.state), ['todo', 'todo', 'todo', 'todo', 'todo']); assert.deepEqual([s[0].say, s[0].act], ['Set the location', 'location']);
  assert.deepEqual([s[1].say, s[1].act], ['Draw a mass', 'mass']); assert.deepEqual(s.slice(2).map((x) => [x.say, x.act]), [['Draw a mass first', ''], ['Draw a mass first', ''], ['Draw a mass first', '']]);
  assert.deepEqual([st({ lot: false })[0].say, st({ lot: false })[0].act], ['Draw the property line', 'property']);
});
test('WO-01 bimPaSteps: one step is next: the first that is not done', () => {
  const next = (f) => st(f).filter((s) => s.next).map((s) => s.id).join();
  assert.equal(next({ place: false }), 'site'); assert.equal(next({}), 'mass'); assert.equal(next({ masses: 2 }), 'building'); assert.equal(next({ masses: 2, study: 'ok' }), 'building');
  assert.equal(next({ building: true }), 'analyze'); assert.equal(next({ building: true, study: 'ok' }), 'present'); assert.equal(next({ building: true, study: 'ok', sheets: 6 }), '');
});
test('WO-01 bimPaSteps: a building is a design with no mass left to count; a step may be done before the one ahead of it', () => {
  assert.equal(states({ building: true }), 'done done done todo todo'); assert.equal(states({ masses: 2, study: 'ok', sheets: 6 }), 'done done todo done done'); assert.equal(states({ place: false, building: true }), 'todo done done todo todo');
});
test('WO-01 bimPaSteps: out of date is not done, and says what to do', () => {
  const s = st({ building: true, changed: true, study: 'old', sheets: 6, missing: 1 });
  assert.deepEqual(s.map((x) => x.state), ['done', 'done', 'old', 'old', 'part']); assert.equal(s[2].next, true);
  assert.deepEqual([s[2].say, s[2].act], ['A mass has changed: update the building', 'makebuilding']); assert.deepEqual([s[3].say, s[3].act], ['The design has changed: analyze it again', 'analyzedesign']);
  assert.deepEqual([s[4].say, s[4].act], ['1 sheet still misses something', 'presentdesign']); assert.equal(st({ building: true, sheets: 6, missing: 2 })[4].say, '2 sheets still miss something');
  assert.deepEqual(st({ building: true, study: 'ok', sheets: 6 }).map((x) => x.say), ['The location and the property line are set', 'Drawn', 'Made', 'Up to date', '6 sheets']); assert.equal(st({ masses: 1, sheets: 1 })[4].say, '1 sheet');
});
test('WO-02 bimPaChips: the numbers in one order, what is not known left out, the limit and whether it is passed', () => {
  const f = fn('bimPaChips'), D = { gfa: 4020, gfaMax: 12000, far: 1.34, farMax: 4, units: 30, height: 29.3, heightMax: 25, cover: 40, coverMax: 70, storeys: 9 }, w = () => 50;
  const a = f(D, 10000, w); assert.deepEqual(a.map((c) => c.k), ['gfa', 'far', 'units', 'height', 'cover', 'storeys']); assert.deepEqual(a.map((c) => c.over), [false, false, false, true, false, false]);
  assert.deepEqual(a.map((c) => c.max), [12000, 4, null, 25, 70, null]); assert.deepEqual(a.map((c) => c.label), ['GFA', 'FAR', 'Homes', 'Height', 'Coverage', 'Storeys']);
  assert.deepEqual(f({ gfa: 4020, far: null, units: NaN, height: 0, storeys: 9 }, 10000, w).map((c) => c.k), ['gfa', 'storeys']); assert.deepEqual(f({}, 10000, w), []); assert.deepEqual(f(null, 10000, w), []);
});
test('WO-02 bimPaChips: a number at its limit is not over it, nor by a rounding', () => {
  const f = fn('bimPaChips'), w = () => 1; assert.equal(f({ far: 4, farMax: 4 }, 99, w)[0].over, false); assert.equal(f({ far: 4.0000004, farMax: 4 }, 99, w)[0].over, false); assert.equal(f({ far: 4.01, farMax: 4 }, 99, w)[0].over, true);
});
test('WO-02 bimPaChips: in a narrow row the ones over a limit stay, then the first ones; the order on screen does not change', () => {
  const f = fn('bimPaChips'), D = { gfa: 4020, far: 1.34, units: 30, height: 29.3, heightMax: 25, storeys: 9 }, wide = { gfa: 90, far: 60, units: 60, height: 80, storeys: 60 }, k = (W) => f(D, W, (c) => wide[c.k]).map((c) => c.k).join();
  assert.equal(k(350), 'gfa,far,units,height,storeys'); assert.equal(k(349), 'gfa,far,units,height'); assert.equal(k(170), 'gfa,height'); assert.equal(k(169), 'height', 'gfa does not fit, and nothing after it takes its place'); assert.equal(k(79), '');
});
const M = (id, x, h, usage) => ({ id, usage, ftf: 3.1, v: [[x, 0, 0], [x + 20, 0, 0], [x + 20, h, 20], [x, h, 20]] });
test('WO-03 bimPaSig: the same masses, in any order, have one signature; a name or a colour is not in it', () => {
  const f = fn('bimPaSig'), a = [M('t', 5, 24.8, 'res'), M('p', 0, 4.5, 'ret')]; assert.equal(typeof f(a), 'string'); assert.equal(f(a), f(a.slice().reverse()));
  assert.equal(f(a), f([Object.assign({ name: 'Tower', col: '#fff' }, a[0]), a[1]])); assert.equal(f([]), ''); assert.equal(f(a), f([Object.assign({}, a[0], { v: a[0].v.map((p) => [p[0] + 0.0002, p[1], p[2]]) }), a[1]]), 'under half a millimetre is no change');
});
test('WO-03 bimPaSig: moved, taller, another usage, another floor height, one more mass: each is a change', () => {
  const f = fn('bimPaSig'), a = M('t', 5, 24.8, 'res'), s = f([a]);
  [M('t', 5.002, 24.8, 'res'), M('t', 5, 31, 'res'), M('t', 5, 24.8, 'off'), Object.assign({}, a, { ftf: 4 }), M('u', 5, 24.8, 'res')].forEach((b, i) => assert.notEqual(f([b]), s, 'case ' + i)); assert.notEqual(f([a, M('p', 0, 4.5, 'ret')]), s);
  assert.equal(f([Object.assign({}, a, { v: [[-0.0001, 0, 0]] })]), f([Object.assign({}, a, { v: [[0, 0, 0]] })]), 'no minus zero'); assert.notEqual(f([{ id: 'a', usage: 'b|c', ftf: 1, v: [] }]), f([{ id: 'a|b', usage: 'c', ftf: 1, v: [] }]), 'a mark in a name mixes nothing up');
});
test('WO-04 bimPaRemake: nothing changed, changed and untouched, changed and drawn on in BIM', () => {
  const f = fn('bimPaRemake'), made = { sig: 's1', text: 't1', fresh: true };
  assert.equal(f({ made, sig: 's1', text: 't1' }), 'same'); assert.equal(f({ made, sig: 's2', text: 't1' }), 'replace'); assert.equal(f({ made, sig: 's2', text: 't2' }), 'ask'); assert.equal(f({ made, sig: 's1', text: 't2' }), 'same', 'BIM work alone is no reason to make it again');
});
test('WO-04 bimPaRemake: added to a building that was there already always asks; with no record there is nothing to say', () => {
  const f = fn('bimPaRemake'); assert.equal(f({ made: { sig: 's1', text: 't1', fresh: false }, sig: 's2', text: 't1' }), 'ask');
  assert.equal(f({ made: null, sig: 's2', text: 't1' }), 'none'); assert.equal(f({ made: { sig: 's1' }, sig: 's2', text: 't1' }), 'none'); assert.equal(f(null), 'none'); assert.equal(f({ made: { sig: 's1', text: 't1', fresh: true }, sig: '', text: 't1' }), 'none', 'every mass is gone: the building stays');
});

/* ---- the wiring ---- */
const box = (id, x, z, w, d, y, h, usage) => ({ id, t: 'solid', name: id, layer: 'l0', pos: [0, 0, 0], usage, mesh: X.padMesh(X.sketchCCW([[x, z], [x + w, z], [x + w, z + d], [x, z + d]]), y, h) });
const W = (text, names, usages) => ({ text, names, guids: names, levels: usages.map((usage) => ({ usage })) });
const put = (objs, b) => { X.A3D.objs = objs; X.A3D.meshes = {}; X.A3D.bimModel = b; };
test('C-11 a building knows its masses: the same, one taller, one drawn on in BIM, one moved after it is kept', () => {
  const T = box('t', 5, 5, 20, 20, 4.5, 24.8, 'use-res'), P = box('p', 0, 0, 40, 30, 0, 4.5, 'use-ret'), text = 'ISO-10303-21;a';
  put([P, T], null);
  const made = X.bimMbRecord([P, T], W(text, ['Level 1', 'Level 2'], ['use-ret', 'use-res']), null, false), b = { ifc: text, name: 'B', rev: 1, made };
  assert.deepEqual([made.ids, made.fresh, made.us], [['p', 't'], true, { '$Level 1': 'use-ret', '$Level 2': 'use-res' }]);
  put([P, T], b); assert.equal(X.bimMbNow(), 'same'); assert.equal(X.bimMbPlain(b), true);
  put([P, box('t', 5, 5, 20, 20, 4.5, 31, 'use-res')], b); assert.equal(X.bimMbNow(), 'replace');
  put([P], b); assert.equal(X.bimMbNow(), 'replace', 'a mass deleted');
  const drawn = Object.assign({}, b, { ifc: text + 'b' }); put([P], drawn); assert.equal(X.bimMbNow(), 'ask'); assert.equal(X.bimMbPlain(drawn), false);
  put([P, T], drawn); assert.equal(X.bimMbNow(), 'same'); put([], b); assert.equal(X.bimMbNow(), 'none'); put([P], { ifc: text, name: 'B', rev: 1 }); assert.equal(X.bimMbNow(), 'none', 'saved before V368');
  put([], null);
});
test('C-11 a second mass added to an untouched building is one of its masses; added to another one, the building is not only theirs', () => {
  const P = box('p', 0, 0, 40, 30, 0, 4.5, 'use-ret'), N = box('n', 60, 0, 10, 10, 0, 4.5, 'use-ret'), text = 'ISO-10303-21;a';
  put([P, N], null);
  const b = { ifc: text, name: 'B', rev: 1, made: X.bimMbRecord([P], W(text, ['Level 1'], ['use-ret']), null, false) };
  const two = X.bimMbRecord([N], W(text + '2', ['Level 1'], ['use-ret']), b, false); assert.deepEqual([two.ids, two.fresh], [['p', 'n'], true]);
  assert.equal(X.bimMbRecord([N], W(text + '2', ['Level 1'], ['use-ret']), Object.assign({}, b, { ifc: 'ISO-10303-21;z' }), false).fresh, false);
  assert.equal(X.bimMbRecord([P, N], W('ISO-10303-21;n', ['Level 1'], ['use-ret']), Object.assign({}, b, { ifc: 'ISO-10303-21;z' }), true).fresh, true, 'made anew');
  put([], null);
});
test('C-11 made anew, a level keeps the usage the user gave it since, found by name; the rest follow the masses', () => {
  const b = { made: { us: { '$Level 1': 'use-ret', '$Level 2': 'use-res' } }, use: { all: '', lv: { g1: 'use-off', g2: 'use-res' } }, levels: [{ guid: 'g1', name: 'Level 1' }, { guid: 'g2', name: 'Level 2' }] };
  assert.deepEqual(X.bimMbUseKept(W('', ['Level 1', 'Level 2', 'Level 3'], ['use-ret', 'use-hot', 'use-hot']), b).map((l) => l.usage), ['use-off', 'use-hot', 'use-hot']);
});
