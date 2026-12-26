// V392 (docs/work-orders/v392/SPEC.md): Program, the room table, and the Areas panel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine(), near = (a, b, t = 1e-6) => assert.ok(Math.abs(a - b) <= t, `${a} is not ${b}`);
document.getElementById = () => null; document.querySelector = () => null; document.querySelectorAll = () => [];
const rect = (x, z, l, w) => [[x, z], [x + l, z], [x + l, z + w], [x, z + w]];
const item = (use, count, area, group = '', more = {}) => ({ id: 'p-' + use, use, count, area, areaMin: null, areaMax: null, group, ...more });
const live = (id, use, area, more = {}) => ({ id, use, name: use, number: '', dept: '', levelId: 'l1', area, type: 'net', ...more });
const room = (id, name, l, w, more = {}) => ({ id, t: 'room', name, pos: [0, 0, 0], pts: rect(0, 0, l, w), y: 0, area: l * w, levelId: 'l1', layer: 'model', ...more });
const setup = (objs, items = []) => {
  E.A3D.objs = objs; E.A3D.levels = [{ id: 'l1', name: 'Level 0', elev: 0, height: 3, buildingId: 'b1' }, { id: 'l2', name: 'Level 1', elev: 3, height: 3, buildingId: 'b1' }];
  E.A3D.buildings = [{ id: 'b1', name: 'House', programme: { items, relations: [] } }]; E.A3D.activeBuilding = 'b1'; E.A3D.activeLevel = 'l1'; E.A3D.sel = null; E.A3D.selSet = [];
  E.UNDO_STACK.length = 0;
};
const table = () => E.bimRtNow(true), line = (n) => table().rows.find((r) => r.name === n), brief = () => E.bimIntProgOf(E.A3D.buildings[0]).items;

test('a row holds what is asked for beside what the model has, by department', () => {
  const T = E.bimRtBuild([item('Office', 4, 10, 'Work'), item('Kitchen', 1, 12, 'Shared')], [live('a', 'office', 10), live('b', 'Office', 9), live('c', 'Store', 6, { dept: 'Shared' })], {});
  assert.deepEqual(T.depts.map((d) => [d.name, d.ask, d.have]), [['Shared', 12, 6], ['Work', 40, 19]]);
  const o = T.rows[0]; assert.deepEqual([o.each, o.count, o.avg, o.n, o.ask, o.have, o.d, o.f], [10, 4, 9.5, 2, 40, 19, -21, 'under']);
  assert.equal(T.rows[2].item, null); assert.equal(T.rows[2].ask, null); assert.equal(T.rows[2].f, '');
  assert.equal(T.short, 3); assert.equal(T.ask, 52); assert.equal(T.have, 25);
});
test('orange under, red over, neither inside the deviation', () => {
  const f = (a, dev) => E.bimRtDiff(a, 100, dev).f;
  assert.deepEqual([94.9, 95, 100, 105, 105.1].map((a) => f(a)), ['under', '', '', '', 'over']);
  assert.equal(f(99, 0), 'under'); assert.equal(f(80, 0.2), ''); assert.equal(E.bimRtDiff(5, null).f, '');
});
test('rooms that count as gross, or not at all, stay in the row and out of its area', () => {
  const r = E.bimRtBuild([item('Hall', 1, 20)], [live('a', 'Hall', 20), live('b', 'Hall', 30, { type: 'gross' }), live('c', 'Hall', 5, { type: 'out' })], {}).rows[0];
  assert.deepEqual([r.rooms.length, r.n, r.have, r.f], [3, 1, 20, '']);
});
test('the search reads names, numbers, departments and storeys; the sort leaves the blanks last', () => {
  const I = [item('Office', 1, 10, 'Work'), item('Lobby', 1, null), item('Bath', 2, 4)], R = [live('a', 'Office', 9, { number: '204' })], n = (o) => E.bimRtBuild(I, R, o).depts.flatMap((d) => d.rows.map((r) => r.name));
  assert.deepEqual(n({ find: '204' }), ['Office']); assert.deepEqual(n({ find: 'level 1', level: () => 'Level 1' }), ['Office']); assert.deepEqual(n({ find: 'work off' }), ['Office']); assert.deepEqual(n({ find: 'zzz' }), []);
  I[0].group = '';
  assert.deepEqual(n({ sort: 'each' }), ['Bath', 'Office', 'Lobby']); assert.deepEqual(n({ sort: 'each', down: true }), ['Office', 'Bath', 'Lobby']); assert.deepEqual(n({ sort: 'name' }), ['Bath', 'Lobby', 'Office']);
});
test('a typed area keeps the width, a typed width keeps the area, a typed length keeps the width; turned rooms too', () => {
  for (const a of [0, 0.4, 1.3, 2.9]) {
    const c = Math.cos(a), s = Math.sin(a), P = rect(2, 3, 6, 4).map(([x, z]) => [x * c - z * s, x * s + z * c]), size = (Q) => { const q = E.bimRtSize(Q); return [q.l, q.w].sort((x, y) => y - x); };
    let q = size(E.bimRtResize(P, 'area', 32, 24)); near(q[0], 8); near(q[1], 4);
    q = size(E.bimRtResize(P, 'w', 3, 24)); near(q[0], 8); near(q[1], 3);
    q = size(E.bimRtResize(P, 'l', 9, 24)); near(q[0], 9); near(q[1], 4);
  }
  assert.equal(E.bimRtResize(rect(0, 0, 6, 4), 'area', -1, 24), null);
});
test('new rooms stand beside the building, clear of it and of one another, with the areas asked for', () => {
  const A = [10, 10, 10, 40, 2, 120, 7, 7, 7, 7], P = E.bimRtPlace(A, { x0: 0, z0: 0, x1: 20, z1: 10 }), B = P.map((p) => [p[0][0], p[0][1], p[2][0], p[2][1]]);
  B.forEach((b, i) => { near((b[2] - b[0]) * (b[3] - b[1]), A[i], 1e-6); assert.ok(b[0] >= 23);
    B.slice(i + 1).forEach((d) => assert.ok(b[2] <= d[0] || d[2] <= b[0] || b[3] <= d[1] || d[3] <= b[1])); });
});
test('rows are read from a sheet with a header or without one, in its own unit', () => {
  const T = E.bimRtTabs('Room\tDepartment\tNSF\tQty\r\nOffice\tWork\t"1,200"\t3\r\n\r\nLobby\t\t300 sf\t\r\n'), R = E.bimRtRead(T, false);
  assert.equal(R.length, 2); assert.equal(R[0].use, 'Office'); near(R[0].area, 1200 * E.BIM_RT_FT2); assert.deepEqual([R[0].count, R[0].group, R[1].count], [3, 'Work', 1]);
  assert.deepEqual(E.bimRtRead([['Office', '12', '3', 'Work'], ['Bath', '4']], false), [{ use: 'Office', area: 12, count: 3, group: 'Work' }, { use: 'Bath', area: 4, count: 1, group: '' }]);
  near(E.bimRtRead([['Office', '100']], true)[0].area, 100 * E.BIM_RT_FT2); assert.deepEqual(E.bimRtRead([], true), []);
});
test('the file it writes is read back the same, and no cell of it is a formula', () => {
  const T = E.bimRtBuild([item('=Office, "A"', 3, 12.5, 'Work'), item('Bath', 2, 4)], [], {}), t = E.bimRtCsv(T, { name: 'm2', k: 1 }), R = E.bimRtRead(E.bimPgCsv(t), true);
  assert.ok(t.includes("'=Office")); assert.deepEqual(R.filter((r) => r.use !== 'Total').map((r) => [r.area, r.count, r.group]).sort(), [[12.5, 3, 'Work'], [4, 2, '']]);
});
test('the table changes the model: rename, count up, count down, size, each one step back', () => {
  setup([room('a', 'Office', 4, 3), room('b', 'Office', 5, 3), room('c', 'Room_7', 2, 2)], [item('Office', 4, 12, 'Work')]);
  assert.deepEqual(table().rows.map((r) => [r.name, r.n]), [['Office', 2], ['Room', 1]]);
  assert.ok(E.bimRtRow(line('Office'), 'use', 'Studio')); assert.deepEqual(E.A3D.objs.map((o) => o.name), ['Studio', 'Studio', 'Room_7']); assert.equal(brief()[0].use, 'Studio'); assert.equal(E.UNDO_STACK.length, 1);
  assert.ok(E.bimRtRow(line('Studio'), 'have', '4')); assert.equal(line('Studio').n, 4); near(line('Studio').rooms[3].area, 12, 0.01); assert.equal(E.UNDO_STACK.length, 2);
  assert.equal(E.A3D.objs[3].dept, 'Work'); assert.ok(E.bimRtRow(line('Studio'), 'have', '1')); assert.deepEqual(line('Studio').rooms.map((r) => r.id), ['a']);
  assert.ok(E.bimRtRoom('a', 'area', '20')); near(E.objById('a').area, 20); near(E.bimRtRooms()[0].w, 3);
  assert.ok(E.bimRtRow(line('Room'), 'use', 'Store')); assert.equal(E.objById('c').name, 'Store');
  E.doUndo(); assert.equal(E.objById('c').name, 'Room_7'); E.doUndo(); near(E.objById('a').area, 12);
});
test('what cannot be done says so and leaves no step behind', () => {
  setup([room('a', 'Office', 4, 3, { locked: true }), room('b', 'Bath', 2, 2)], [item('Office', 1, 12), item('Bath', 1, 4)]);
  assert.equal(E.bimRtRow(line('Office'), 'use', 'bath'), false); assert.equal(E.bimRtRow(line('Office'), 'each', 'big'), false); assert.equal(E.bimRtRow(line('Office'), 'count', '0'), false);
  assert.equal(E.bimRtRow(line('Office'), 'have', '0'), false); assert.equal(E.bimRtRoom('a', 'area', '9'), false); assert.equal(E.bimRtRoom('b', 'area', '-2'), false);
  assert.equal(E.UNDO_STACK.length, 0); assert.equal(E.A3D.objs.length, 2);
});
test('an area asked for is kept with the brief, with the range the layouts read; a range typed since puts it aside', () => {
  setup([], []); assert.ok(E.bimRtAdd([{ use: 'Office', area: 20, count: 3, group: 'Work' }]));
  let i = brief()[0]; assert.equal(i.area, 20); near(i.areaMin, 19); near(i.areaMax, 21); assert.equal(line('Office').ask, 60);
  assert.equal(E.bimIntProgramItem({ ...i, areaMin: 30, areaMax: 40 }).area, null); assert.equal(E.bimRtAsk(E.bimIntProgramItem({ ...i, areaMin: 30, areaMax: 40 })), 35);
  assert.ok(E.bimRtAdd([{ use: 'office', area: null, count: 5, group: '' }])); assert.deepEqual([brief().length, brief()[0].count, brief()[0].area, brief()[0].group], [1, 5, 20, 'Work']);
});
test('Make draws the missing rooms on the storey in use, chosen, in one step', () => {
  setup([], [item('Office', 3, 12, 'Work'), item('Lobby', 1, null)]); E.A3D.activeLevel = 'l2';
  assert.ok(E.bimRtMake(table().rows.map((r) => ({ r, n: r.count - r.n }))));
  assert.deepEqual(E.A3D.objs.map((o) => [o.name, o.levelId, o.y]), Array(3).fill(['Office', 'l2', 3])); assert.equal(E.A3D.selSet.length, 3); assert.equal(new Set(E.A3D.objs.map((o) => o.number)).size, 3);
  E.doUndo(); assert.equal(E.A3D.objs.length, 0); assert.equal(E.bimRtMake([{ r: line('Lobby'), n: 1 }]), false);
});
test('a room called what the brief calls it is that room, whatever its usage', () => {
  setup([room('a', 'Office', 4, 3)], [item('office', 1, 12)]); assert.equal(E.bimIntLiveRooms('b1').rooms[0].use, 'office');
});
const en = (id, name, net, more = {}) => ({ id, name, dept: '', use: '', levelId: 'l1', level: 'Level 0', elev: 0, net, gross: 0, out: 0, gfa: 0, n: 1, ...more });
test('the areas add up by department, name or storey, against what is asked for', () => {
  const L = [en('a', 'Office', 10, { dept: 'Work' }), en('b', 'Office', 12, { dept: 'Work' }), en('c', 'Bath', 4, { levelId: 'l2', level: 'Level 1', elev: 3 })], asks = [{ name: 'Office', dept: 'Work', count: 3, ask: 30 }, { name: 'Gym', dept: 'Shared', count: 1, ask: 50 }];
  let S = E.bimArSum(L, { view: 'net', by: 'dept', asks }); assert.deepEqual(S.rows.map((r) => [r.name, r.v, r.t, r.f]), [['Work', 22, 30, 'under'], ['No department', 4, null, ''], ['Shared', 0, 50, 'under']]); assert.equal(S.v, 26); assert.equal(S.t, 80);
  S = E.bimArSum(L, { view: 'count', by: 'name', asks }); assert.deepEqual(S.rows.map((r) => [r.name, r.v, r.t]), [['Office', 2, 3], ['Bath', 1, null], ['Gym', 0, 1]]);
  S = E.bimArSum(L, { view: 'net', by: 'level', asks }); assert.equal(S.targets, false); assert.deepEqual(S.rows.map((r) => r.name), ['Level 1', 'Level 0']);
  S = E.bimArSum(L, { view: 'net', by: 'name', asks, level: 'l1' }); assert.equal(S.targets, false); assert.equal(S.v, 22);
  S = E.bimArSum([en('m', 'Tower', 0, { gross: 100, gfa: 90, use: 'Homes' })], { view: 'far', by: 'use', site: 45 }); assert.equal(S.v, 2); assert.equal(S.by, 'use');
  assert.equal(E.bimArSum(L, { view: 'far', by: 'level', site: null }).rows.length, 0);
});
test('the ring closes, one part or many, and the ninth and after are one part', () => {
  const rows = Array.from({ length: 11 }, (_, i) => ({ key: 'k' + i, name: 'n' + i, v: 11 - i, ids: [] })), F = E.bimArFold(rows, 8);
  assert.equal(F.length, 9); assert.equal(F[8].v, 6); assert.equal(F[8].name, '3 more'); assert.equal(E.bimArRing(F, 90, 86, 58).length, 9);
  assert.equal(E.bimArRing([{ key: 'a', v: 1 }], 90, 86, 58).length, 1); assert.ok(!/NaN/.test(E.bimArRing(rows, 90, 86, 58).map((p) => p.d).join('')));
});
test('a room left out leaves the areas by use as well', () => {
  setup([room('a', 'Office', 4, 3, { usage: 'office' }), room('b', 'Shaft', 2, 2, { usage: 'office', areaType: 'out' })]);
  const u = E.bimUsages()[0].id; E.A3D.objs.forEach((o) => { o.usage = u; }); assert.equal(E.bimUsageSummary(null).total.count, 1);
  const L = E.bimArEntries(); assert.deepEqual(L.map((e) => [e.net, e.out]), [[12, 0], [0, 4]]);
});
test('every command the words people type point to is one that can be typed', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../../src/js/shell/shell.js', import.meta.url), 'utf8'), known = new Set([...src.matchAll(/\['([A-Z0-9_]+)',\[/g)].map((m) => m[1]));
  const miss = E.BIM_WORDS.flatMap((x) => x[1]).filter((id) => /^cmd:/.test(id) && !known.has(id.slice(4))); assert.deepEqual([...new Set(miss)], []);
});
