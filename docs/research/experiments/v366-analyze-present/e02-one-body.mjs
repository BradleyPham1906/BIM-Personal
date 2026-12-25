/* e02-one-body.mjs -- V366: the building's levels as closed bodies (each level's outline from BimCraft's own core, run up to the
   next level), its faces cut to a cell size, cells against another body left out, through the app's own solar and wind code.
   Against the masses it was made from, its 45 parts, and the areas by hand (facade 2614 m2, roof 1200 m2).
     node docs/research/experiments/v366-analyze-present/e02-one-body.mjs */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
import { engineSource } from '../../../../tests/unit/helpers/engine.mjs';
import { installBrowser } from '../../../../tests/unit/helpers/browser.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..'), r1 = (v) => Math.round(v * 10) / 10;
installBrowser(globalThis); const src = engineSource(), all = [...new Set([...src.names, ...src.testNames, 'bimSolarObject', 'bimSolarOccluders', 'bimSolarYear', 'bimSolarFaces', 'bimWindSetup'])], X = new Function(src.code + '\nreturn {' + all.map((n) => n + ':' + n).join(',') + '};')();
const RT = path.join(ROOT, 'runtime/bimcraft'), f = fs.readdirSync(RT).map((d) => path.join(RT, d, 'bim-craft.min.js')).find((p) => fs.existsSync(p));
vm.runInThisContext(fs.readFileSync(f, 'utf8') + '\n;globalThis.BIMCRAFT=typeof BIMCRAFT!=="undefined"?BIMCRAFT:globalThis.BIMCRAFT;', { filename: f });
const C = globalThis.BIMCRAFT, box = (x, z, w, d) => [[x, z], [x + w, z], [x + w, z + d], [x, z + d]];
const solid = (id, ring, y, h, usage) => ({ id, t: 'solid', name: id, layer: 'l0', pos: [0, 0, 0], mesh: X.padMesh(X.sketchCCW(ring), y, h), usage });
const load = async (text) => { const eng = await C.ifcModel.IfcModel.create(C.ifc); await eng.load(new TextEncoder().encode(text), () => {}, { worker: false }); return new C.ifcEdit.IfcEditor(C.ifc, eng); };
// runs of levels with the same outline, one body each: {ring (app metres), y0, y1}
const bodiesOf = (ed) => { const lv = C.modelOps.snapshotModel(ed).levels.slice().sort((a, b) => a.elevation - b.elevation), out = []; let open = [];
  lv.forEach((l, i) => { const L = C.modelOps.loopsOf(ed, l.id), y0 = l.elevation / 1000, y1 = i + 1 < lv.length ? lv[i + 1].elevation / 1000 : y0 + l.height / 1000, now = [];
    for (const o of (L.outlines || [])) { const ring = o.poly.map((p) => [Math.round(p[0]) / 1000, -Math.round(p[1]) / 1000]), key = ring.map(String).sort().join(';'), prev = open.find((b) => b.key === key);
      if (prev) { prev.y1 = y1; now.push(prev); } else { const b = { ring, y0, y1, key }; out.push(b); now.push(b); } } open = now; });
  return out; };
// every face as triangles, the longest edge halved until none is over s: the area is kept exactly
const cut = (o, s) => { const v = o.mesh.v.slice(), F = [], len = (a, b) => Math.hypot(v[a][0] - v[b][0], v[a][1] - v[b][1], v[a][2] - v[b][2]);
  const split = (a, b, c) => { const L = [len(a, b), len(b, c), len(c, a)], k = L.indexOf(Math.max(...L)); if (L[k] <= s) { F.push([a, b, c]); return; }
    const [p, q, r] = k === 0 ? [a, b, c] : k === 1 ? [b, c, a] : [c, a, b]; v.push([0, 1, 2].map((i) => (v[p][i] + v[q][i]) / 2)); const m = v.length - 1; split(p, m, r); split(m, q, r); };
  for (const f of o.mesh.f) for (let i = 1; i + 1 < f.length; i++) split(f[0], f[i], f[i + 1]);
  return { ...o, mesh: { v, f: F } }; };
const inside = (P, x, z) => { let c = false; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; }); return c; };
const solar = (objs, bodies, s) => { X.A3D.objs = objs; X.A3D.meshes = {}; const t = performance.now(), yr = X.bimSolarYear(2026), occ = X.bimSolarOccluders(), R = { cells: 0, fa: 0, fk: 0, ra: 0, rk: 0 };
  for (const o of objs) { const q = s ? cut(o, s) : o, keep = [];
    if (s) { const F = X.bimSolarFaces(q); F.forEach((c) => { const p = c.c.map((x, k) => x + 0.05 * c.n[k]); if (!bodies.some((b) => p[1] > b.y0 && p[1] < b.y1 && inside(b.ring, p[0], p[2]))) keep.push(q.mesh.f[c.i]); }); q.mesh.f = keep; }
    const r = X.bimSolarObject(q, yr, occ, false); R.cells += r.faces.length; R.fa += r.facade.area; R.fk += r.facade.kwh; R.ra += r.roof.area; R.rk += r.roof.kwh; }
  return `cells ${R.cells}, facade ${r1(R.fa)} m2 at ${r1(R.fk / R.fa)}, roof ${r1(R.ra)} m2 at ${r1(R.rk / R.ra)} = ${r1(R.rk / 1000)} MWh, ${Math.round(performance.now() - t)} ms`; };
const windCells = (objs) => { X.A3D.objs = objs; X.A3D.meshes = {}; const S = X.bimWindSetup(objs, 270, 5, 1.5, 0, 0); return S.error || `${S.blocks.length} blocks, ${S.solids.reduce((a, b) => a + b, 0)} solid cells of ${r1(S.dom.dx)} m`; };
X.bimSetSun('lat', '40'); X.bimSetSun('lon', '-75'); X.bimSetSun('tz', '-5');
const run = async (name, masses, sizes) => {
  X.A3D.objs = masses; X.A3D.meshes = {}; const W = await X.bimMbWrite(C, null, 'B', masses.map(X.bimMbFloors), null), ed = await load(W.text), B = bodiesOf(ed);
  console.log('\n' + name + ': ' + B.length + ' bodies ' + JSON.stringify(B.map((b) => [b.ring.length + ' pts', r1(b.y0), r1(b.y1)])) + ', kept as ' + JSON.stringify(B.map(({ ring, y0, y1 }) => ({ ring, y0, y1 }))).length + ' characters');
  const own = masses.map((m) => { const F = X.bimMbFloors(m).floors; return { ring: F[0].ring, y0: F[0].y, y1: F[F.length - 1].y + F[F.length - 1].h }; }), objs = B.map((b, i) => solid('b' + i, b.ring, b.y0, b.y1 - b.y0));
  console.log(' the masses as today        ', solar(masses, own, 0));
  for (const s of sizes) { console.log(' the masses, cells of ' + s + ' m  ', solar(masses, own, s)); console.log(' the bodies, cells of ' + s + ' m  ', solar(objs, B, s)); }
  console.log(' wind, masses:', windCells(masses)); console.log(' wind, bodies:', windCells(objs)); };
await run('podium and tower', [solid('p', box(0, 0, 40, 30), 0, 4.5, 'use-ret'), solid('t', box(5, 5, 20, 20), 4.5, 24.8, 'use-res')], [6, 3, 1.5, 0.75]);
await run('40 storeys', [solid('t', box(0, 0, 24, 24), 0, 124, 'use-res')], [3]);
await run('an L of 8 storeys', [solid('l', [[0, 0], [30, 0], [30, 12], [12, 12], [12, 30], [0, 30]], 0, 24.8, 'use-res')], [3]);
