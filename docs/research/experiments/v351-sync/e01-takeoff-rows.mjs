// V351 e01: does Takeoff follow model changes? Runs the app's own quantity writer (takeoffCraftAppQty) and
// TakeoffCraft's own import (vendored fixedqty.js) on a stand-in for TakeoffCraft's model state (H2, H3, H4, H5).
// Data, not a suite; its output is e01-result.txt beside it. Run from any folder:
//   node e01-takeoff-rows.mjs <repo root>
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.argv[2];
const { loadEngine } = await import(pathToFileURL(path.join(root, 'tests/unit/helpers/engine.mjs')).href);
const TC = await import(pathToFileURL(path.join(root, 'runtime/takeoffcraft-app/0.13.0/assets/apps/takeoffcraft/0.13/fixedqty.js')).href);
const E = loadEngine();

function box(x0, y0, z0, x1, y1, z1) {
  return { v: [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
    f: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] };
}
// a stand-in for TakeoffCraft's model: its state and the two calls importQuantities makes
function takeoff() {
  const S = { items: [] };
  let n = 0;
  return { S, change(label, fn) { return fn(S); }, nextId(p) { return p + (++n); } };
}
function send(tc, objs, project) {
  const q = E.takeoffCraftAppQty(objs, project, '2026-12-08T10:00:00Z');
  const f = TC.readQuantities(q);
  if (!f.ok) throw new Error('TakeoffCraft refused the file: ' + f.error);
  return { sent: q.items.map((i) => i.key), result: TC.importQuantities(tc, f) };
}
function rows(tc) {
  return tc.S.items.map((it) => '    ' + it.name + ': ' + (it.type === 'count' ? it.given : it.qty) + ' ' + it.unit);
}

console.log('A. Drawn in the app: two 200 mm walls (4 m + 2 m, 3 m high) and two 900 x 2100 doors');
const wall = (id, t, L) => ({ id, mesh: box(0, 0, 0, L, 3, t), bim: { type: 'wall', thickness: t, height: 3, centerline: [[0, t / 2], [L, t / 2]], closed: false } });
const door = (id) => ({ id, bim: { type: 'door', width: 0.9, height: 2.1 } });
const tcA = takeoff();
send(tcA, [wall('w1', 0.2, 4), wall('w2', 0.2, 2), door('d1'), door('d2')], 'House');
console.log('  Takeoff after the first send:\n' + rows(tcA).join('\n'));
console.log('  Then: the walls changed to 250 mm and both doors deleted; the tab shown again');
const r2 = send(tcA, [wall('w1', 0.25, 4), wall('w2', 0.25, 2)], 'House');
console.log('  sent keys: ' + r2.sent.join(', '));
console.log('  Takeoff now:\n' + rows(tcA).join('\n'));

console.log('\nB. The same project saved under a new name, sent again');
const tcB = takeoff();
send(tcB, [wall('w1', 0.2, 4)], 'House');
send(tcB, [wall('w1', 0.2, 4)], 'House v2');
console.log(rows(tcB).join('\n'));

console.log('\nC. A building from the BIM mode, as bim-model.js bimBldShow draws it into the app');
const bld = (cls, kind, mesh) => ({ id: cls, t: 'solid', mesh, locked: true,
  bim: { type: kind, imported: true, building: true, ifcType: cls, guid: 'g-' + cls, storey: 'Level 1', file: 'Building (BIM)', psets: [] } });
const tcC = takeoff();
const rC = send(tcC, [
  bld('IFCWALL', 'wall', box(0, 0, 0, 4, 3, 0.2)),
  bld('IFCDOOR', 'door', box(0, 0, 0, 0.9, 2.1, 0.05)),
  bld('IFCSLAB', 'floor', box(0, -0.2, 0, 5, 0, 4)),
  bld('IFCCOVERING', 'ifc', box(0, 2.9, 0, 5, 3, 4)),
  bld('IFCFOOTING', 'ifc', box(0, -1, 0, 1, -0.5, 1)),
  bld('IFCCURTAINWALL', 'ifc', box(0, 0, 0, 3, 3, 0.1)),
], 'House');
console.log('  sent keys: ' + rC.sent.join(', '));
console.log(rows(tcC).join('\n'));

console.log('\nD. As A, but the vanished keys sent again with 0 (a possible fix on our side only)');
const tcD = takeoff();
const q1 = E.takeoffCraftAppQty([wall('w1', 0.2, 4), wall('w2', 0.2, 2), door('d1'), door('d2')], 'House', '2026-12-08T10:00:00Z');
TC.importQuantities(tcD, TC.readQuantities(q1));
const q2 = E.takeoffCraftAppQty([wall('w1', 0.25, 4), wall('w2', 0.25, 2)], 'House', '2026-12-08T10:05:00Z');
const now = new Set(q2.items.map((i) => i.key));
q1.items.forEach((i) => { if (!now.has(i.key)) q2.items.push(Object.assign({}, i, { qty: 0 })); });
TC.importQuantities(tcD, TC.readQuantities(q2));
console.log(rows(tcD).join('\n'));
