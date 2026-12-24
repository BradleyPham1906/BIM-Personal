// V364 e02: e01 again with every level's walls and slab written in ONE of BimCraft's operations (model-ops.js op, addWall,
// writeDrawnFloor, settleFor), the walls' outside face on the mass's edge. How much faster than e01, are the results the same,
// and does Add to an existing building keep it? Also the areas a floor-area reader gets from the file. Data, not a suite.
//   node e02-one-write.mjs <repo root> <floors>
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const D = path.join(path.resolve(process.argv[2] || '.'), 'vendor/bimcraft/app');
const imp = (p) => import(pathToFileURL(path.join(D, p)).href);
const W = await imp('ifc/api.js'), { IfcModel } = await imp('ifc-model.js'), { IfcEditor } = await imp('ifc-edit.js'), { ModelWriter } = await imp('model-write.js');
const OPS = await imp('model-ops.js'), FL = await imp('model-floors.js'), NM = await imp('new-model.js'), RV = await imp('res-views.js'), MW = await imp('model-walls.js');
const open = async (bytes) => { const eng = await IfcModel.create(W); const model = await eng.load(bytes, () => {}, { worker: false }); return { model, ed: new IfcEditor(W, eng) }; };
const area = (p) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2) / 1e6;
const L = [[100000, 50000], [130000, 50000], [130000, 62000], [112000, 62000], [112000, 80000], [100000, 80000]];
const n = Number(process.argv[3] || 5), ftf = 3600;
for (const just of ['ext-face', 'finish-ext', 'exterior', 'center']) {
  if (just !== 'center' && !(MW.JUSTIFICATIONS || []).some((j) => (j.key || j) === just)) continue;
  const t0 = performance.now();
  const S = await open(new TextEncoder().encode(NM.newBuilding({ name: 'Mass', siteName: 'Site', levels: NM.stackLevels(n, ftf, (i) => 'Level ' + (i + 1)), now: new Date(0) })));
  const lv = OPS.snapshotModel(S.ed).levels;
  const all = (levels, poly) => OPS.op((w) => {
    const made = new Map(), st = [];
    for (const l of levels) {
      const id = w.byGuid(l.guid); st.push(id);
      poly.forEach((a, i) => { const r = MW.addWall(w, { storey: id, a, b: poly[(i + 1) % poly.length], typeKey: 'generic-200', height: ftf, extSide: 'right', justification: just }); made.set(r.guid, r.id); });
      FL.writeDrawnFloor(w, { storey: l.guid, points: poly, kind: 'concrete', use: 'floor', thickness: 200 });
    }
    OPS.settleFor(w, st);
    return { id: null, ids: [...made.values()], made };
  });
  S.ed.modelChange(all(lv, L));
  const bytes = S.ed.save(), ms = Math.round(performance.now() - t0), A = await open(bytes), s = OPS.snapshotModel(A.ed);
  const box = [1e9, 1e9, -1e9, -1e9], M = A.ed.api.GetCoordinationMatrix(A.ed.mid);
  for (const p of RV.modelTriangles(A.model, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])) if (p.cls === 'IfcWall') for (let i = 0; i < p.tris.length; i += 3) { const x = p.tris[i] - M[12], z = p.tris[i + 2] - M[14]; box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], z); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], z); }
  const F = FL.readDrawnFloors(new ModelWriter(W, A.ed.api, A.ed.mid));
  console.log(`${n} floors, justification ${just}: ${ms} ms, ${bytes.length} bytes; walls ${s.walls.length}, slabs ${F.length}, rooms ${s.derived.spaces.length}, slab total ${F.reduce((t, f) => t + area(f.points), 0)} m2; walls' plan box ${box.map((v) => v.toFixed(3)).join(' ')}; one undo leaves ${(S.ed.undo(), OPS.snapshotModel(S.ed).walls.length)} walls`);
}
console.log('justifications:', JSON.stringify(MW.JUSTIFICATIONS || null));
