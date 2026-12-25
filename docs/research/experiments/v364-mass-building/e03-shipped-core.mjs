// V364 e03: the same on the core the app ships (runtime/bimcraft/<rev>/bim-craft.min.js), through its BIMCRAFT global: which of
// the calls e02 used can the app reach, does a floor given its outline (modelSlabs.addFloor loop) or following the walls
// (mode building) keep the mass's area after a save, and what rooms does the file hold? Data, not a suite.
//   node e03-shipped-core.mjs <repo root>
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const R = path.resolve(process.argv[2] || '.', 'runtime/bimcraft');
const f = fs.readdirSync(R).map((d) => path.join(R, d, 'bim-craft.min.js')).find((p) => fs.existsSync(p));
vm.runInThisContext(fs.readFileSync(f, 'utf8') + '\n;globalThis.BIMCRAFT=typeof BIMCRAFT!=="undefined"?BIMCRAFT:globalThis.BIMCRAFT;', { filename: f });
const C = globalThis.BIMCRAFT;
console.log(path.relative(path.resolve(process.argv[2] || '.'), f), fs.statSync(f).size, 'bytes');
console.log('modules:', Object.keys(C).join(' '));
for (const [m, k] of [['modelOps', 'op'], ['modelOps', 'settleFor'], ['modelOps', 'newLevel'], ['modelWalls', 'addWall'], ['modelSlabs', 'addFloor'], ['modelFloors', 'writeDrawnFloor'], ['newModel', 'newBuilding'], ['modelWrite', 'ModelWriter']]) console.log('  ', m + '.' + k, typeof (C[m] || {})[k]);
const area = (p) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2) / 1e6;
const L = [[100000, 50000], [130000, 50000], [130000, 62000], [112000, 62000], [112000, 80000], [100000, 80000]];
// the walls' axis half a wall inside the edge (counter-clockwise ring)
const inset = (P, d) => P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], u = (q, r) => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]); return [(r[0] - q[0]) / l, (r[1] - q[1]) / l]; };
  const e = u(a, p), g = u(p, b), n = [-e[1], e[0]], m = [-g[1], g[0]], k = d / (1 + n[0] * m[0] + n[1] * m[1]); return [p[0] + (n[0] + m[0]) * k, p[1] + (n[1] + m[1]) * k]; });
const open = async (b) => { const eng = await C.ifcModel.IfcModel.create(C.ifc); const model = await eng.load(b, () => {}, { worker: false }); return { model, ed: new C.ifcEdit.IfcEditor(C.ifc, eng) }; };
for (const how of ['outline', 'building']) {
  const S = await open(new TextEncoder().encode(C.newModel.newBuilding({ name: 'M', siteName: 'Site', levels: C.newModel.stackLevels(5, 3600, (i) => 'Level ' + (i + 1)), now: new Date(0) })));
  const lv = C.modelOps.snapshotModel(S.ed).levels, P = inset(L, 100);
  try {
    S.ed.modelChange(C.modelOps.op((w) => {
      const st = lv.map((l) => w.byGuid(l.guid));
      st.forEach((id) => P.forEach((a, i) => C.modelWalls.addWall(w, { storey: id, a, b: P[(i + 1) % P.length], typeKey: 'generic-200', height: 3600, extSide: 'right' })));
      C.modelOps.settleFor(w, st);
      st.forEach((id) => C.modelSlabs.addFloor(w, { storey: id, seed: [106000, 56000], mode: 'building', kind: 'concrete', thickness: 200, ...(how === 'outline' ? { loop: L } : {}) }));
      C.modelOps.settleFor(w, st);
      return { id: null, ids: [] };
    }));
  } catch (e) { console.log(how, 'refused:', e.key || e.message); continue; }
  const A = await open(S.ed.save()), M = A.ed.api.GetCoordinationMatrix(A.ed.mid), by = {};
  for (const p of C.resViews.modelTriangles(A.model, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])) {
    const b = by[p.cls] || (by[p.cls] = { n: 0, box: [1e9, 1e9, -1e9, -1e9], top: 0 }); b.n++;
    for (let i = 0; i < p.tris.length; i += 3) { const x = p.tris[i] - M[12], z = p.tris[i + 2] - M[14]; b.box = [Math.min(b.box[0], x), Math.min(b.box[1], z), Math.max(b.box[2], x), Math.max(b.box[3], z)]; }
    if (p.cls === 'IfcSlab') for (let i = 0; i < p.tris.length; i += 9) { const t = p.tris, ax = t[i + 3] - t[i], az = t[i + 5] - t[i + 2], bx = t[i + 6] - t[i], bz = t[i + 8] - t[i + 2]; b.top += Math.abs(ax * bz - az * bx) / 4; }
  }
  console.log(how + ':', Object.entries(by).map(([k, b]) => `${k} ${b.n} box ${b.box.map((v) => v.toFixed(2)).join(' ')}${b.top ? ' area ' + b.top.toFixed(2) + ' m2 over all' : ''}`).join('; '));
  const s = C.modelOps.snapshotModel(A.ed);
  console.log('  rooms', s.derived.spaces.length, '; loop area', (C.modelOps.loopsOf(A.ed, s.levels[0].id).rooms || []).map((r) => (r.area / 1e6).toFixed(2)).join(), '; net should be', area(inset(L, 200)).toFixed(2));
  const t = performance.now(), all = s.levels.map((l) => (C.modelOps.loopsOf(A.ed, l.id).rooms || []).reduce((q, r) => q + r.area / 1e6, 0));
  console.log('  room areas by level (m2):', all.map((v) => v.toFixed(2)).join(' '), '; read in', Math.round(performance.now() - t), 'ms; storeys the drawing names:', (A.model.storeys || []).map((q) => q.name).join(', '));
}
