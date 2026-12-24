// V364 e01: can BimCraft's core, as the app vendors it (vendor/bimcraft/app), turn a mass's floors into a building with no
// page: levels, joined exterior walls and a slab per floor? Are the slabs' areas the mass's, is the place kept, does the saved
// file open again, how long does it take, and what does a second building added to the same file do? Data, not a suite.
//   node e01-mass-to-building.mjs <repo root>
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const D = path.join(path.resolve(process.argv[2] || '.'), 'vendor/bimcraft/app');
const imp = (p) => import(pathToFileURL(path.join(D, p)).href);
globalThis.window = globalThis.window || undefined;
const W = await imp('ifc/api.js'), { IfcModel } = await imp('ifc-model.js'), { IfcEditor } = await imp('ifc-edit.js');
const OPS = await imp('model-ops.js'), FL = await imp('model-floors.js'), NM = await imp('new-model.js'), RV = await imp('res-views.js');
const open = async (bytes) => { const eng = await IfcModel.create(W); const model = await eng.load(bytes, () => {}, { worker: false }); return { eng, model, ed: new IfcEditor(W, eng) }; };
const TYPE = process.argv[3] || 'ext-2x6';
const area = (p) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2) / 1e6;
const ring = (p) => p.map((a, i) => ({ a, b: p[(i + 1) % p.length] }));
const L = [[100000, 50000], [130000, 50000], [130000, 62000], [112000, 62000], [112000, 80000], [100000, 80000]];
async function build(n, poly, ftf = 3600, inset = 0) {
  const t0 = performance.now();
  const levels = NM.stackLevels(n, ftf, (i) => 'Level ' + (i + 1));
  const S = await open(new TextEncoder().encode(NM.newBuilding({ name: 'Mass', siteName: 'Site', levels, now: new Date(0) })));
  const lv = OPS.snapshotModel(S.ed).levels;
  for (let i = 0; i < n; i++) {
    S.ed.modelChange(OPS.drawWalls({ storey: lv[i].guid, segs: ring(poly), typeKey: TYPE, height: ftf, extSide: 'right' }));
    S.ed.modelChange(FL.placeDrawnFloor({ storey: lv[i].guid, points: poly, kind: 'concrete', use: 'floor', thickness: 200 }));
  }
  const bytes = S.ed.save();
  return { S, bytes, ms: Math.round(performance.now() - t0) };
}
console.log('Node', process.version, '; L-shaped floor', area(L), 'm2');
for (const n of [5, 20, 40]) {
  const R = await build(n, L), T = performance.now(), A = await open(R.bytes), s = OPS.snapshotModel(A.ed);
  const w = A.ed.api, slabs = [...w.GetLineIDsWithType(A.ed.mid, W.IFCSLAB)];
  let by = {}, box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  const M = w.GetCoordinationMatrix(A.ed.mid);
  for (const p of RV.modelTriangles(A.model, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])) {
    by[p.cls] = (by[p.cls] || 0) + 1;
    for (let i = 0; i < p.tris.length; i += 3) for (let k = 0; k < 3; k++) { const v = p.tris[i + k] - (M[12 + k] || 0); box[k] = Math.min(box[k], v); box[3 + k] = Math.max(box[3 + k], v); }
  }
  console.log(`\n${n} floors: built in ${R.ms} ms, ${R.bytes.length} bytes, reopened in ${Math.round(performance.now() - T)} ms`);
  console.log('  levels', s.levels.length, '; walls', s.walls.length, '; slabs', slabs.length, '; drawn', JSON.stringify(by), '; rooms', s.derived.spaces.length);
  const F = FL.readDrawnFloors(new (await imp('model-write.js')).ModelWriter(W, w, A.ed.mid));
  console.log('  slab areas from the file (m2):', F.slice(0, 3).map((f) => area(f.points)).join(', '), '; total', F.reduce((t, f) => t + area(f.points), 0));
  console.log('  drawn box, app metres (x, up, z):', box.map((v) => v.toFixed(3)).join(' '));
  if (n === 5) {
    const inside = OPS.loopsOf(A.ed, s.levels[0].id); console.log('  room loops on level 1:', (inside.rooms || []).map((r) => (r.area / 1e6).toFixed(2)).join(', '), '; wall t', s.walls[0].t, '; axis on the edge:', JSON.stringify(s.walls[0].a));
    // a second mass on the same file: levels by elevation reused
    const L2 = [[140000, 50000], [150000, 50000], [150000, 60000], [140000, 60000]], t1 = performance.now();
    for (let i = 0; i < 2; i++) { A.ed.modelChange(OPS.drawWalls({ storey: s.levels[i].guid, segs: ring(L2), typeKey: TYPE, height: 3600, extSide: 'right' })); A.ed.modelChange(FL.placeDrawnFloor({ storey: s.levels[i].guid, points: L2, kind: 'concrete', use: 'floor', thickness: 200 })); }
    const z = OPS.snapshotModel(A.ed); console.log('  a second mass added in', Math.round(performance.now() - t1), 'ms: walls', z.walls.length, ', first mass\'s walls kept:', s.walls.every((q) => z.walls.some((r) => r.guid === q.guid)));
    const pre = z.walls.length; A.ed.undo(); console.log('  one undo: walls', OPS.snapshotModel(A.ed).walls.length, 'of', pre);
    try { A.ed.modelChange(FL.placeDrawnFloor({ storey: s.levels[0].guid, points: [[0, 0], [9000, 9000], [9000, 0], [0, 9000]] })); console.log('  a crossed outline: accepted'); } catch (e) { console.log('  a crossed outline: refused,', e.key || e.message); }
    // hole
    try { const g = F[0].guid; A.ed.modelChange(FL.addFloorOpening(g, [[103000, 53000], [106000, 53000], [106000, 56000], [103000, 56000]])); console.log('  a courtyard cut in the slab: accepted'); } catch (e) { console.log('  a courtyard cut: refused,', e.key || e.message); }
  }
}
