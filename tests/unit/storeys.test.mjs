// V391 (docs/work-orders/v391/SPEC.md): the storeys list, a floor copied up or down, linked copies, the storey under the plan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine(), A = E.A3D;
document.getElementById = () => null; document.querySelector = () => null; document.querySelectorAll = () => [];   /* an empty page */
const lv = (id, elev, height = 3, b = 'b') => ({ id, name: id, elev, height, buildingId: b });
const prism = (x, z, w, d, y0, y1) => { const R = [[x, z], [x, z + d], [x + w, z + d], [x + w, z]], n = 4; return { v: [...R.map((p) => [p[0], y0, p[1]]), ...R.map((p) => [p[0], y1, p[1]])], f: [[3, 2, 1, 0], [4, 5, 6, 7], ...R.map((_, i) => [i, (i + 1) % n, (i + 1) % n + n, i + n])] }; };
const box = (o) => E.objBBox(o), near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, `${m || ''} ${a} is not ${b}`);
function fresh(levels = [lv('L0', 0), lv('L1', 3), lv('L2', 6)]) {
  A.objs = []; A.levels = levels; A.buildings = [{ id: 'b', name: 'B' }]; A.activeBuilding = 'b'; A.activeLevel = levels[0].id; A.sel = null; A.selSet = []; A.sk = null; A.face = null; E.UNDO_STACK.length = 0;
}
function room4() {
  E.buildWallSolid([[0, 0], [8, 0]], 0, 3, 0.2, 'center', false); const wall = A.objs[A.objs.length - 1];
  const door = E.buildDoorOpening(wall, [2, 0], 0.9, 2.1);
  const room = { id: 'r1', t: 'room', name: 'Kitchen', pos: [0, 0, 0], pts: [[0, 0], [8, 0], [8, 5], [0, 5]], y: 0, area: 40, levelId: 'L0', number: '101', layer: wall.layer }; A.objs.push(room);
  return { wall, door, room };
}
const byId = (id) => E.objById(id), walls = () => A.objs.filter((o) => o.bim && o.bim.type === 'wall'), rooms = () => A.objs.filter((o) => o.t === 'room'), doors = () => A.objs.filter((o) => o.t === 'opening');

test('more storeys go on top or under the ground, each with a name of its own', () => {
  const L = [lv('Level 0', 0), lv('Level 1', 3)];
  assert.deepEqual(E.bimStMore(L, 'b', 2, 4), [{ name: 'Level 2', elev: 6, height: 4 }, { name: 'Level 3', elev: 10, height: 4 }]);
  assert.deepEqual(E.bimStMore(L, 'b', 2, 3, true), [{ name: 'Basement 2', elev: -6, height: 3 }, { name: 'Basement 1', elev: -3, height: 3 }]);
  assert.equal(E.bimStMore([...L, lv('x', 0, 3, 'c')], 'c', 1, 3)[0].elev, 3); assert.equal(E.bimStMore([], 'b', 1, 3)[0].name, 'Level 0');
  assert.equal(E.bimStMore([lv('Ground', 0), lv('Roof', 3)], 'b', 1, 3)[0].name, 'Level 2');
});
test('a height moves the storeys over it; a basement keeps its ceiling', () => {
  const L = [lv('B2', -6), lv('B1', -3), lv('L0', 0), lv('L1', 3), lv('L2', 6), lv('o', 6, 3, 'c')];
  assert.deepEqual(E.bimStMoves(L, 'L0', 4.5), { L1: 1.5, L2: 1.5 }); assert.deepEqual(E.bimStMoves(L, 'B1', 4), { B2: -1, B1: -1 }); assert.deepEqual(E.bimStMoves(L, 'L1', 3), {});
  assert.equal(E.bimStNext(L, 'L2', 1), null); assert.equal(E.bimStNext(L, 'L0', -1).id, 'B1');
});
test('the storey below lies under a plan until its eye is shut', () => {
  const L = [lv('L0', 0), lv('L1', 3), lv('L2', 6), lv('L3', 9)];
  assert.deepEqual(E.bimStFaint(L, 'L2', {}), { L1: 'below' }); assert.deepEqual(E.bimStFaint(L, 'L2', { L1: false, L3: true, L0: true }), { L0: 'under', L3: 'above' }); assert.deepEqual(E.bimStFaint(L, 'L0', {}), {});
});
test('a floor copied up is linked: walls with their doors, rooms with a number of their own', () => {
  fresh(); const { wall, room } = room4(), ids = E.bimFcCopy([wall.id, room.id], 1, true);
  assert.equal(ids.length, 2); assert.equal(walls().length, 2); assert.equal(doors().length, 2); assert.equal(rooms().length, 2);
  const w2 = walls()[1], r2 = rooms()[1], d2 = doors()[1];
  assert.equal(w2.bim.levelId, 'L1'); near(box(w2).mn[1], 3); near(box(w2).mx[1], 6); assert.equal(d2.bim.hostWallId, w2.id); assert.equal(r2.levelId, 'L1'); near(r2.y, 3); assert.equal(r2.name, 'Kitchen'); assert.notEqual(r2.number, room.number);
  assert.equal(E.UNDO_STACK.length > 0, true); assert.deepEqual([...A.selSet].sort(), [...ids].sort());
  A.selSet = [wall.id]; assert.equal(E.bimFcCopy([wall.id], 1, true), null, 'the storey above has it already');
});
test('a change to one linked copy changes the others, whichever it is, and nothing else', () => {
  fresh(); const { wall, room } = room4(); E.bimFcCopy([wall.id, room.id], 1, true);
  const w2 = walls()[1], r2 = rooms()[1], v1 = JSON.stringify(wall.mesh);
  E.saveSoon(); assert.equal(JSON.stringify(wall.mesh), v1, 'nothing changed, nothing moves');
  A.sel = w2.id; A.selSet = [w2.id]; E.bimRebuildWall(w2, 0.4, 3, 'center'); near(wall.bim.thickness, 0.4); near(box(wall).mn[1], 0); assert.equal(doors().length, 2);
  E.buildWindowOpening(wall, [6, 0], 1.2, 1.2, 0.9); assert.equal(doors().length, 4); assert.equal(doors().filter((d) => d.bim.hostWallId === w2.id).length, 2); near(E.bimMeshClosureCheck(wall.mesh).vol, E.bimMeshClosureCheck(w2.mesh).vol);
  r2.usage = 'flat'; r2.pts = r2.pts.map((p) => [p[0], p[1] * 1.2]); E.saveSoon(); assert.equal(room.usage, 'flat'); near(room.pts[2][1], 6); near(room.y, 0); assert.equal(room.number, '101');
  A.sel = wall.id; A.selSet = [wall.id]; wall.pos = [1, 0, 0]; E.saveSoon(); near(box(w2).mn[0], box(wall).mn[0], 'moved in plan together'); near(box(w2).mn[1], 3);
});
test('made unique, or copied with Alt, a copy goes its own way; an ordinary copy of a linked one is not linked', () => {
  fresh(); const { wall } = room4(); E.bimFcCopy([wall.id], 1, true); const w2 = walls()[1];
  assert.equal(E.bimTwOthers(wall).length, 1); assert.equal(E.bimTwFree([w2.id]), 1); E.bimRebuildWall(w2, 0.5, 3, 'center'); near(wall.bim.thickness, 0.2); assert.equal(E.bimTwOthers(wall).length, 0);
  E.bimFcCopy([w2.id], 1, false); assert.equal(walls().length, 3); assert.equal(walls()[2].twin, undefined);
  const m = { id: 'm', t: 'solid', name: 'Mass 1', pos: [0, 0, 0], mesh: prism(0, 0, 10, 10, 0, 6), layer: wall.layer }; A.objs.push(m); E.bimFcCopy(['m'], 1, true);
  const c = JSON.parse(JSON.stringify(m)); c.id = 'c'; c.pos = [50, 0, 0]; A.objs.push(c); E.saveSoon(); assert.equal(c.twin, undefined); near(m.pos[0], 0);
});
test('a mass is copied on top of what stands on it; the linked ones grow together and still stand on one another', () => {
  fresh([lv('L0', 0)]); const m = { id: 'm', t: 'solid', name: 'Mass 1', pos: [0, 0, 0], mesh: prism(0, 0, 10, 10, 0, 6), layer: 'model' }; A.objs.push(m);
  const a = byId(E.bimFcCopy(['m'], 1, true)[0]); near(box(a).mn[1], 6); near(box(a).mx[1], 12); assert.equal(a.name, 'Mass 2');
  const b = byId(E.bimFcCopy(['m'], 1, true)[0]); near(box(b).mn[1], 12);
  m.mesh = prism(0, 0, 12, 10, 0, 9); [a, b].forEach((o) => { o.pos = [0, 3, 0]; }); A.sel = 'm'; A.selSet = ['m']; E.saveSoon();
  near(box(a).mn[1], 9); near(box(a).mx[1], 18); near(box(b).mn[1], 18); near(box(b).mx[1], 27); near(box(b).mx[0], 12);
});
test('copied over the top storey, a storey is made; copied under the lowest, the reason is said', () => {
  fresh([lv('Level 0', 0, 4)]); A.activeLevel = 'Level 0'; E.buildWallSolid([[0, 0], [8, 0]], 0, 4, 0.2, 'center', false); const w = walls()[0];
  assert.equal(E.bimFcCopy([w.id], -1, true), null); assert.equal(A.levels.length, 1);
  E.bimFcCopy([w.id], 1, true); assert.equal(A.levels.length, 2); assert.equal(A.levels[1].name, 'Level 1'); near(A.levels[1].height, 4); near(box(walls()[1]).mn[1], 4);
});
test('a storey made higher: its walls fill it, what is over it moves, and a linked copy keeps the height of its own storey', () => {
  fresh(); const { wall, room } = room4(); E.bimFcCopy([wall.id, room.id], 1, true); const w2 = walls()[1], r2 = rooms()[1];
  A.objs.push({ id: 's', t: 'sketch', name: 'Sketch 1', pos: [0, 0, 0], pts: [[0, 0], [1, 0], [1, 1]], y: 3, closed: true, layer: wall.layer });
  assert.ok(E.bimStHeight('L0', 4.2)); near(A.levels[1].elev, 4.2); near(A.levels[2].elev, 7.2); near(box(wall).mx[1], 4.2); near(box(w2).mn[1], 4.2); near(box(w2).mx[1], 7.2); near(r2.y, 4.2); near(byId('s').y, 4.2);
  E.saveSoon(); near(w2.bim.height, 3); near(wall.bim.height, 4.2); A.sel = wall.id; A.selSet = [wall.id]; E.bimRebuildWall(wall, 0.35, 4.2, 'center'); near(w2.bim.thickness, 0.35); near(w2.bim.height, 3);
  assert.equal(E.bimStHeight('L0', 0.1), false); near(A.levels[0].height, 4.2);
});
test('moved to another storey, it stands on that one', () => {
  fresh(); const { wall } = room4(); assert.equal(E.bimFcMove([wall.id], 'L2'), 1); assert.equal(wall.bim.levelId, 'L2'); near(box(wall).mn[1], 6); assert.equal(E.bimFcMove([wall.id], 'L2'), 0);
});
test('the list: a mass by its storeys, highest first; a press makes them levels and opens the plan of one', () => {
  fresh([lv('Level 0', 0)]); A.objs.push({ id: 'm', t: 'solid', name: 'Mass 1', pos: [0, 0, 0], mesh: prism(0, 0, 10, 10, 0, 9), layer: 'model' });
  const L = E.bimStWhich(); assert.deepEqual(L.map((w) => w.kind), ['mass', 'levels']); const w = E.bimStNow(L), R = E.bimStRows(w); assert.equal(R.length, 3); near(R[0].elev, 6); near(R[0].area, 100); assert.equal(R[2].lv, 'Level 0'); assert.equal(R[0].lv, null);
  E.bimStGo(w, R, R[1]); assert.deepEqual(A.levels.map((l) => l.name), ['Level 0', 'Level 1', 'Level 2']); assert.equal(A.activeLevel, R[1].lv); assert.equal(E.A3D_VIEW.kind, 'plan');
});
test('its plan shows that storey alone, the mass cut there and the storey below, which a point can catch', () => {
  A.cam.pitch = 1.5607; A.flat = true; A.objs.push({ id: 'q0', t: 'room', name: 'A', pos: [0, 0, 0], pts: [[0, 0], [4, 0], [4, 4]], y: 0, levelId: 'Level 0' }, { id: 'q1', t: 'room', name: 'B', pos: [0, 0, 0], pts: [[1, 1], [4, 1], [4, 4]], y: 3, levelId: A.activeLevel });
  assert.ok(E.bimSpNow()); assert.equal(E.bimObjectVisibleOnLevel(byId('m')), false); assert.equal(E.bimObjectVisibleOnLevel(byId('q0')), false); assert.equal(E.bimObjectVisibleOnLevel(byId('q1')), true);
  const F = E.bimSpFaint(); assert.deepEqual(F.map((l) => l.how).sort(), ['below', 'here']); assert.equal(E.bimSpSnaps(3).length, 2); assert.equal(E.bimSpSnaps(0).length, 0);
  E.A3D_SP.only = false; assert.equal(E.bimObjectVisibleOnLevel(byId('m')), true); E.A3D_SP.only = true; A.flat = false; assert.equal(E.bimSpNow(), null); assert.equal(E.bimObjectVisibleOnLevel(byId('m')), true);
});
test('a storey taken away asks about what is on it', async () => {
  fresh(); room4(); assert.equal(await E.bimStLess('b'), true); assert.equal(A.levels.length, 2);
  fresh([lv('L0', 0)]); assert.equal(await E.bimStLess('b'), false);
});
test('the right-click menu offers it for what stands on a storey, and Ctrl with an arrow does it', () => {
  const k = (F) => E.bimOmRows({ n: 1, locked: 0, mass: false, face: true, ...F }).map((r) => r.k); assert.deepEqual(k({ up: true, twins: true }).slice(0, 6), ['clip', 'copy', 'up', 'down', 'unique', 'turn']); assert.ok(!k({}).includes('up'));
  fresh(); const { wall } = room4(); A.sel = wall.id; A.selSet = [wall.id]; const key = (key, m = {}) => E.bimFcKey({ key, ctrlKey: true, ...m });
  assert.equal(key('ArrowUp', { ctrlKey: false }), false); assert.equal(key('ArrowLeft'), false); assert.equal(key('ArrowUp'), true); assert.equal(walls().length, 2); assert.ok(walls()[1].twin); assert.equal(key('ArrowUp', { altKey: true }), true); assert.equal(walls().length, 3); assert.equal(walls()[2].twin, undefined);
});
