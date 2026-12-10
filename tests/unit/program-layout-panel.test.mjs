// V236 WO-09: the Layout view's plan (bim/program-layout-panel.js): the programme to bands, corridors, stair, entrance, scorecard
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const it = (use, a, c) => ({ use, areaMin: a, areaMax: a, count: c || 1 });
const ITEMS = [it('Lobby', 30), it('Office', 12, 3), it('Meeting', 20), it('WC', 4), it('Store', 5), it('Kitchen', 10)];
const REL = [{ a: 'Lobby', b: 'Meeting', strength: 1, kind: 'required', rel: 'next', status: 'approved' },
  { a: 'WC', b: 'Store', strength: 1, kind: 'desired', rel: 'next', status: 'approved' }];
const SET = { depth: 6, corridor: 1.8, order: 'programme', growth: 0, x: 0, z: 0 };

test('betweenness: the middle of a chain carries the most shortest paths', () => {
  assert.deepEqual(E.bimLyBetween(['a', 'b', 'c', 'd'], [{ a: 'a', b: 'b' }, { a: 'b', b: 'c' }, { a: 'c', b: 'd' }]), { a: 0, b: 2, c: 2, d: 0 });
  assert.deepEqual(E.bimLyBetween(['a'], []), { a: 0 });
});

test('a programme laid out: copies, small rooms clustered, two bands, the entrance by name, a stair on the corridor', () => {
  const p = E.bimLyPlan(ITEMS, REL, [], SET, null);
  assert.ok(!p.error);
  assert.deepEqual(p.rects.map((r) => r.id).sort(), ['Kitchen', 'Lobby', 'Meeting', 'Office #1', 'Office #2', 'Office #3', 'Store', 'WC']);
  assert.ok(p.units.some((u) => u.ids.join() === 'WC,Store'), 'the WC and the store are one unit');
  assert.ok(p.bay.bay >= 3 && p.bay.bay <= 9);
  for (const r of p.rects) assert.ok(r.y + r.h <= 6 + 1e-9 || r.y >= 7.8 - 1e-9, r.id + ' in a band, off the corridor');
  assert.equal(p.entrance.id, 'Lobby'); assert.equal(p.entrance.why, 'its name');
  assert.ok(p.stair && p.stair.sum > 0);
  assert.equal(p.corr, null, 'no user paths: a straight corridor');
  assert.deepEqual(p.noDoor, ['Store'], 'the store sits behind the WC: reported');
  assert.ok(Math.abs(p.floor - p.length * 13.8) < 1e-9);
  assert.equal(p.score.required, 1);
});

test('user paths routed into corridors; growth bays left empty; the order follows the diagram', () => {
  const p = E.bimLyPlan(ITEMS, REL, [{ rooms: ['Lobby', 'Office #3', 'Kitchen'], freq: 'primary' }], { ...SET, growth: 2 }, null);
  assert.ok(p.corr && p.corr.failed.length === 0);
  assert.ok(Object.keys(p.corr.edges).length > 0);
  assert.ok(!p.rects.some((r) => r.id === 'Growth') && p.bands.rooms.some((r) => r.id === 'Growth'), 'growth is drawn, never made a room');
  const ord = { Kitchen: 0, Lobby: 9 };
  const q = E.bimLyPlan(ITEMS, REL, [], { ...SET, order: 'diagram' }, ord);
  assert.equal(q.units[0].ids[0], 'Kitchen', 'the diagram\'s order first');
  assert.equal(E.bimLyPlan([], [], [], SET, null).error, 'No programme to lay out: add uses first');
});

test('with no room named as an entrance, the one most paths pass', () => {
  const p = E.bimLyPlan([it('A', 10), it('B', 10), it('C', 10)], [{ a: 'A', b: 'B', strength: 1 }, { a: 'B', b: 'C', strength: 1 }], [], SET, null);
  assert.deepEqual(p.entrance, { id: 'B', why: 'the most paths between rooms pass it' });
});
