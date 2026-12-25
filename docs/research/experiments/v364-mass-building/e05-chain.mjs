// V364 e05: V365's whole chain on the shipped core: a mass's floors through the pure functions (bimMbRing, bimMbStack, bimMbFit,
// bimMbInset, bimMbSeed) into one BimCraft change, then the saved file read back with V364's area functions. A podium with a
// tower on it, its base 12.5 m up. Are GBA, place and levels the mass's? The functions come from src/ once built, or a file.
//   node e05-chain.mjs <repo root> [file with the functions]
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const root = path.resolve(process.argv[2] || '.'), R = path.join(root, 'runtime/bimcraft');
const core = fs.readdirSync(R).map((d) => path.join(R, d, 'bim-craft.min.js')).find((p) => fs.existsSync(p));
vm.runInThisContext(fs.readFileSync(core, 'utf8') + '\n;globalThis.BIMCRAFT=typeof BIMCRAFT!=="undefined"?BIMCRAFT:globalThis.BIMCRAFT;', { filename: core });
const C = globalThis.BIMCRAFT;
const files = process.argv.length > 3 ? process.argv.slice(3) : ['src/js/engine/bim/building-areas.js', 'src/js/engine/site-tools/mass-building.js'].map((f) => path.join(root, f));
const src = files.map((f) => fs.readFileSync(f, 'utf8').replace(/^import \{[^}]*\} from '[^']+';\n/gm, '').replace(/\nexport \{[^}]*\};\n?$/, '\n')).join('\n');
const F = new Function(src + '\nreturn {bimMbRing,bimMbInset,bimMbSeed,bimMbStack,bimMbFit,bimMbSaid,bimBldLevelAreas,bimBldUseGroups};')();
const open = async (b) => { const eng = await C.ifcModel.IfcModel.create(C.ifc); const model = await eng.load(b, () => {}, { worker: false }); return { model, ed: new C.ifcEdit.IfcEditor(C.ifc, eng) }; };
const P1 = [[0, 0], [40, 0], [40, -30], [0, -30]], P2 = [[5, -5], [25, -5], [25, -25], [5, -25]], base = 12.5;
const want = 1200 + 8 * 400, t0 = performance.now();
const r = F.bimMbStack([{ id: 'podium', usage: 'use-ret', floors: [{ y: base, h: 4.5, ring: P1, holes: 0 }] }, { id: 'tower', usage: 'use-res', floors: Array.from({ length: 8 }, (_, i) => ({ y: base + 4.5 + i * 3.1, h: 3.1, ring: P2, holes: 0 })) }]);
if (r.error) throw new Error(F.bimMbSaid(r));
const fit = F.bimMbFit([], r.levels);
const S = await open(new TextEncoder().encode(C.newModel.newBuilding({ name: 'Building', siteName: 'Site', levels: fit.add, now: new Date(0) })));
const lv = C.modelOps.snapshotModel(S.ed).levels;
S.ed.modelChange(C.modelOps.op((w) => {
  const st = lv.map((l) => w.byGuid(l.guid));
  const rings = r.levels.map((l) => l.parts.map((p) => ({ ring: F.bimMbRing(p.ring), h: Math.round(p.h * 1000) })));
  rings.forEach((A, i) => A.forEach((p) => { const Q = F.bimMbInset(p.ring, 100); Q.forEach((a, k) => C.modelWalls.addWall(w, { storey: st[i], a, b: Q[(k + 1) % Q.length], typeKey: 'generic-200', height: p.h, extSide: 'right' })); }));
  C.modelOps.settleFor(w, st);
  rings.forEach((A, i) => A.forEach((p) => C.modelSlabs.addFloor(w, { storey: st[i], seed: F.bimMbSeed(p.ring), mode: 'building', kind: 'concrete', thickness: 200 })));
  C.modelOps.settleFor(w, st);
  return { id: null, ids: [] };
}));
const bytes = S.ed.save(), ms = Math.round(performance.now() - t0), A = await open(bytes), s = C.modelOps.snapshotModel(A.ed);
const areas = F.bimBldLevelAreas(s.levels, s.levels.map((l) => C.modelOps.loopsOf(A.ed, l.id)));
const use = { all: 'use-res', lv: { [areas[0].guid]: 'use-ret' } }, M = A.ed.api.GetCoordinationMatrix(A.ed.mid), box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
for (const p of C.resViews.modelTriangles(A.model, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])) for (let i = 0; i < p.tris.length; i++) { const v = p.tris[i] - M[12 + (i % 3)], k = i % 3; box[k] = Math.min(box[k], v); box[3 + k] = Math.max(box[3 + k], v); }
console.log(`${ms} ms, ${bytes.length} bytes; levels ${s.levels.map((l) => l.name + ' ' + l.elevation).join(', ')}`);
console.log('walls', s.walls.length, '; GBA', areas.reduce((t, a) => t + a.gross, 0), 'm2, the mass has', want);
for (const g of F.bimBldUseGroups(areas, use)) console.log(' ', g.usage, 'levels', g.levels, 'GBA', g.GBA, 'net inside the walls', g.net.toFixed(2), 'height', g.height.toFixed(2));
console.log('box (x, up, z), m:', box.map((v) => v.toFixed(3)).join(' '), '; the mass: 0 12.5 -30 40 41.8 0, the lowest slab 0.2 m under its level');
