/* e04-roof.mjs -- V366: can BimCraft's own core close the top of a made building, and does its floor area stay? Lists the core's
   roof operations, then tries a flat roof on the podium and tower of e01 and measures the levels again.
     node docs/research/experiments/v366-analyze-present/e04-roof.mjs */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
import { loadEngine } from '../../../../tests/unit/helpers/engine.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..'), X = loadEngine();
const RT = path.join(ROOT, 'runtime/bimcraft'), f = fs.readdirSync(RT).map((d) => path.join(RT, d, 'bim-craft.min.js')).find((p) => fs.existsSync(p));
vm.runInThisContext(fs.readFileSync(f, 'utf8') + '\n;globalThis.BIMCRAFT=typeof BIMCRAFT!=="undefined"?BIMCRAFT:globalThis.BIMCRAFT;', { filename: f });
const C = globalThis.BIMCRAFT;
for (const k of Object.keys(C)) { const v = C[k]; if (v && typeof v === 'object') { const n = Object.keys(v).filter((x) => /roof/i.test(x)); if (n.length || /roof/i.test(k)) console.log(k, n.map((x) => x + (typeof v[x] === 'function' ? '/' + v[x].length : '')).join(' ')); } }
export { C, X };
if (process.argv[2] === 'src') console.log(String(C.modelSlabs.addRoof).slice(0, 3500), '\n----\n', String(C.modelOps.placeRoof).slice(0, 1800));
const box = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]], solid = (id, ring, y, h, usage) => ({ id, t: 'solid', name: id, layer: 'l0', pos: [0, 0, 0], mesh: X.padMesh(X.sketchCCW(ring), y, h), usage });
if (process.argv[2] === 'src') console.log(String(C.modelSlabs.addFloor).slice(0, 1500));
const load = async (text) => { const eng = await C.ifcModel.IfcModel.create(C.ifc); const m = await eng.load(new TextEncoder().encode(text), () => {}, { worker: false }); return { eng, m, ed: new C.ifcEdit.IfcEditor(C.ifc, eng) }; };
X.A3D.objs = [solid('p', box(0, 0, 40, 30), 0, 4.5, 'use-ret'), solid('t', box(5, 5, 20, 20), 4.5, 24.8, 'use-res')]; X.A3D.meshes = {};
const W = await X.bimMbWrite(C, null, 'B', X.A3D.objs.map(X.bimMbFloors), null);
const read = (ed) => { const lv = C.modelOps.snapshotModel(ed).levels; return X.bimBldLevelAreas(lv, lv.map((l) => C.modelOps.loopsOf(ed, l.id))).map((l) => [l.name, l.elev, l.gross]); };
const P = [[20000, -2000], [15000, -15000]];   // seeds: the podium beside the tower, the tower
const slab = (w, s, seed, offset) => C.modelSlabs.addFloor(w, { storey: s, seed, mode: 'building', kind: 'concrete', thickness: 200, offset });
const tries = {
  'as made today': () => {},
  'roof, pitch 0': (w, st) => { C.modelSlabs.addRoof(w, { storey: st[0], seed: P[0], pitch: 0, overhang: 0, thickness: 200 }); },
  'a slab at the walls\' top': (w, st) => { slab(w, st[0], P[0], 4500); slab(w, st[8], P[1], 3100); } };
for (const [name, fn] of Object.entries(tries)) { try {
  const { ed, eng } = await load(W.text), g = C.modelOps.snapshotModel(ed).levels.sort((a, b) => a.elevation - b.elevation).map((l) => l.guid);
  ed.modelChange(C.modelOps.op((w) => { const st = g.map((x) => w.byGuid(x)); fn(w, st); C.modelOps.settleFor(w, st); return { id: null, ids: [] }; }));
  const text = new TextDecoder().decode(ed.save()), b = await load(text), T = C.resViews.modelTriangles(b.m, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const tops = T.filter((p) => p.cls === 'IfcSlab').map((p) => { const r = X.bimBldPart(p.tris, null), ys = []; for (let i = 1; i < r.pos.length; i += 3) ys.push(r.pos[i]); return [Math.min(...ys).toFixed(2), Math.max(...ys).toFixed(2)]; });
  console.log(name, '| levels', JSON.stringify(read(b.ed)), '| slabs [bottom, top]', JSON.stringify(tops));
} catch (e) { console.log(name, 'FAILED', String(e.message || e).slice(0, 200)); } }
