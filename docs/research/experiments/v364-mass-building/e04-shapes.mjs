// V364 e04: e03's way (walls half a wall inside the edge, a floor that follows them) on the shapes a mass can have: a courtyard,
// a 24-sided drum, two towers on one level, and a tower added to a building already saved. For each level: the slab's area as
// drawn, BimCraft's own building outline (modelOps.loopsOf outlines), its rooms. Data, not a suite.
//   node e04-shapes.mjs <repo root>
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const root = path.resolve(process.argv[2] || '.'), R = path.join(root, 'runtime/bimcraft');
const f = fs.readdirSync(R).map((d) => path.join(R, d, 'bim-craft.min.js')).find((p) => fs.existsSync(p));
vm.runInThisContext(fs.readFileSync(f, 'utf8') + '\n;globalThis.BIMCRAFT=typeof BIMCRAFT!=="undefined"?BIMCRAFT:globalThis.BIMCRAFT;', { filename: f });
const C = globalThis.BIMCRAFT, T = 200;
const signed = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2, m2 = (p) => Math.abs(signed(p)) / 1e6;
const inset = (P, d) => P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], u = (q, r) => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]); return [(r[0] - q[0]) / l, (r[1] - q[1]) / l]; };
  const e = u(a, p), g = u(p, b), n = [-e[1], e[0]], m = [-g[1], g[0]], k = d / (1 + n[0] * m[0] + n[1] * m[1]); return [p[0] + (n[0] + m[0]) * k, p[1] + (n[1] + m[1]) * k]; });
const sq = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const drum = Array.from({ length: 24 }, (_, i) => [50000 + 12000 * Math.cos(i * Math.PI / 12), 50000 + 12000 * Math.sin(i * Math.PI / 12)]);
const open = async (b) => { const eng = await C.ifcModel.IfcModel.create(C.ifc); const model = await eng.load(b, () => {}, { worker: false }); return { model, ed: new C.ifcEdit.IfcEditor(C.ifc, eng) }; };
const fresh = (n) => open(new TextEncoder().encode(C.newModel.newBuilding({ name: 'M', siteName: 'Site', levels: C.newModel.stackLevels(n, 3600, (i) => 'Level ' + (i + 1)), now: new Date(0) })));
// shapes: [{outer (counter-clockwise), holes [clockwise], seed}]
function write(S, levels, shapes) {
  S.ed.modelChange(C.modelOps.op((w) => {
    const st = levels.map((l) => w.byGuid(l.guid));
    for (const id of st) for (const s of shapes) for (const ring of [s.outer, ...(s.holes || [])]) { const P = inset(ring, T / 2); P.forEach((a, i) => C.modelWalls.addWall(w, { storey: id, a, b: P[(i + 1) % P.length], typeKey: 'generic-200', height: 3600, extSide: 'right' })); }
    C.modelOps.settleFor(w, st);
    for (const id of st) for (const s of shapes) C.modelSlabs.addFloor(w, { storey: id, seed: s.seed, mode: 'building', kind: 'concrete', thickness: 200 });
    C.modelOps.settleFor(w, st);
    return { id: null, ids: [] };
  }));
}
async function report(name, S, want) {
  const A = await open(S.ed.save()), s = C.modelOps.snapshotModel(A.ed), slabs = [];
  for (const p of C.resViews.modelTriangles(A.model, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])) if (p.cls === 'IfcSlab') { let a = 0; const t = p.tris; for (let i = 0; i < t.length; i += 9) a += ((t[i + 3] - t[i]) * (t[i + 8] - t[i + 2]) - (t[i + 5] - t[i + 2]) * (t[i + 6] - t[i])) / 2 > 0 ? Math.abs((t[i + 3] - t[i]) * (t[i + 8] - t[i + 2]) - (t[i + 5] - t[i + 2]) * (t[i + 6] - t[i])) / 2 : 0; slabs.push(a.toFixed(2)); }
  const L = C.modelOps.loopsOf(A.ed, s.levels[0].id), o = L.outlines || [];
  console.log(`${name}: want ${want.toFixed(2)} m2 a floor; levels ${s.levels.length}, walls ${s.walls.length}; slabs ${slabs.join(' ')}; level 1 outlines ${o.map((q) => { const p = q.poly || q; return m2(p).toFixed(2) + (q.holes && q.holes.length ? ' less ' + q.holes.map((h) => m2(h).toFixed(2)).join('+') : ''); }).join(' ')} (keys ${Object.keys(o[0] || {}).slice(0, 5).join(',')}); rooms ${(L.rooms || []).map((r) => (r.area / 1e6).toFixed(2)).join(' ')}`);
  return A;
}
const run = async (name, want, shapes) => { try { const S = await fresh(2); write(S, C.modelOps.snapshotModel(S.ed).levels, shapes); return await report(name, S, want); } catch (e) { console.log(name, 'refused:', e.key || e.message); return null; } };
await run('courtyard', 30 * 30 - 100, [{ outer: sq(0, 0, 30000, 30000), holes: [sq(10000, 10000, 10000, 10000).reverse()], seed: [5000, 5000] }]);
await run('drum of 24', m2(drum), [{ outer: drum, seed: [50000, 50000] }]);
const A = await run('two towers', 200, [{ outer: sq(0, 0, 10000, 10000), seed: [5000, 5000] }, { outer: sq(20000, 0, 10000, 10000), seed: [25000, 5000] }]);
if (A) { const lv = C.modelOps.snapshotModel(A.ed).levels; A.ed.modelChange(C.modelOps.newLevel({ name: 'Level 3', elevation: 7200, height: 3600 })); write(A, C.modelOps.snapshotModel(A.ed).levels, [{ outer: sq(40000, 0, 10000, 10000), seed: [45000, 5000] }]); await report('a third tower, 3 floors, added to the saved two', A, 300); }
