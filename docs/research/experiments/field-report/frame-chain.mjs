/* frame-chain.mjs -- V363: can BimCraft's own analysis chain run with no page (so in a Web Worker)? Imports its IFC
   engine (ifc/api.js), its frame reader (analysis-bim.js), the solver and the member checks, unchanged, from the
   vendored browser edition, and runs them on tests/fixtures/ifc/v363_frame.ifc: elements, frame, first-order solve,
   AISC 360 checks, per element (GlobalId) the largest utilisation. Then one site edit (a 150 kN point load at the
   middle of beam B1, its own case added to the strength combination) solved again, timed.
     node docs/research/experiments/field-report/frame-chain.mjs */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
const B = path.join(root, 'runtime/bimcraft-app/0.13.0/assets/apps/bimcraft/0.13/');
const imp = (p) => import('file://' + B + p);
const W = await imp('ifc/api.js');
const { readFrameElements, frameOfElements, readAnalysis } = await imp('analysis-bim.js');
const { solveFrame, memberExtremes } = await imp('frame/frame-solve.js');
const { checkFrame, cleanDesign } = await imp('frame/frame-design.js');
const bytes = new Uint8Array(fs.readFileSync(path.join(root, 'tests/fixtures/ifc/v363_frame.ifc')));
const api = new W.IfcAPI(); await api.Init();
const mid = api.OpenModel(bytes, { COORDINATE_TO_ORIGIN: true });
const r = readFrameElements(W, api, mid);
console.log('elements ' + r.elements.length + ', skipped ' + r.skipped.length + (r.skipped.length ? ' ' + JSON.stringify(r.skipped.slice(0, 3)) : '') + ', unit ' + JSON.stringify(r.unit));
const A = readAnalysis(W, api, mid);
console.log('settings: cases ' + A.cases.map((c) => c.id).join(',') + ', combos ' + A.combos.map((c) => c.id).join(',') + ', design ' + A.design.code + ' ' + A.design.grade);
const frame = frameOfElements(r.elements, A, { name: 'v363', slabs: r.slabs, walls: r.walls });
const M = frame.model;
console.log('frame: nodes ' + M.nodes.length + ', members ' + M.members.length + ', supports ' + M.supports.length + ', cases ' + M.cases.length + ', combos ' + M.combos.length + ', notes ' + JSON.stringify(frame.notes) + ', warnings ' + JSON.stringify(frame.warnings));
console.log('member ids ' + M.members.map((m) => m.id).join(' '));
let t0 = performance.now();
const sol = solveFrame(M);
const tSolve = performance.now() - t0;
console.log('solve ok ' + sol.ok + (sol.error ? ' ' + JSON.stringify(sol.error) : '') + ', sets ' + Object.keys(sol.results).join(',') + ', ' + tSolve.toFixed(1) + ' ms');
t0 = performance.now();
const des = checkFrame(M, sol, cleanDesign(A.design));
console.log('first member: why ' + JSON.stringify(des.members[0].why) + ', section shape ' + JSON.stringify(M.sections[0].shape) + ', keys ' + Object.keys(des).join(',') + ', m0 ' + JSON.stringify(des.members[0]).slice(0, 300));
console.log('design ok ' + des.ok + ', code ' + des.code + ' ' + des.edition + ', max ' + JSON.stringify(des.max) + ', ' + (performance.now() - t0).toFixed(1) + ' ms');
const byG = new Map();
des.members.forEach((m, k) => { const g = String(M.members[k].id).replace(/\.\d+$/, ''); const u = m.util; if (u !== null && u !== undefined) byG.set(g, Math.max(byG.get(g) ?? 0, u)); else if (!byG.has(g)) byG.set(g, null); });
for (const [g, u] of byG) console.log('  ' + g + ' util ' + (u === null ? 'not checked' : u.toFixed(3)));
const k0 = M.members.findIndex((m) => String(m.id).replace(/\.\d+$/, '') === '1Fr363000000000000000E');
const ex = memberExtremes(sol.prep, sol.results['combo:S1'], k0);
console.log('B1 under S1: My max ' + (ex.My.max / 1e6).toFixed(1) + ' kNm, min ' + (ex.My.min / 1e6).toFixed(1) + ' kNm, Vz ' + (Math.max(Math.abs(ex.Vz.max), Math.abs(ex.Vz.min)) / 1e3).toFixed(1) + ' kN, deflection L/' + Math.round(ex.defl.ratio));
// a site edit: 150 kN down at the middle of B1, its own case, added at 1.0 to S1
const ids = M.members.filter((m) => String(m.id).replace(/\.\d+$/, '') === '1Fr363000000000000000E');
const M2 = JSON.parse(JSON.stringify(M));
const piece = ids[0];
const nI = M.nodes.find((n) => n.id === piece.i), nJ = M.nodes.find((n) => n.id === piece.j);
const Lp = Math.hypot(nJ.x - nI.x, nJ.y - nI.y, nJ.z - nI.z);
M2.cases.push({ id: 'SITE', name: 'Site edit', kind: 'other', selfWeight: 0, loads: [{ type: 'point', member: piece.id, dir: 'Z', P: -150000, a: Lp / 2 }] });
M2.combos.forEach((c) => { if (c.limit === 'strength') c.factors.push({ case: 'SITE', f: 1 }); });
t0 = performance.now();
const sol2 = solveFrame(M2);
const t2 = performance.now() - t0;
const des2 = checkFrame(M2, sol2, cleanDesign(A.design));
const u2 = des2.members[k0].util;
console.log('site edit: B1 piece ' + piece.id + ' L ' + Lp.toFixed(0) + ' mm, solve ' + t2.toFixed(1) + ' ms, B1 util ' + byG.get('1Fr363000000000000000E').toFixed(3) + ' -> ' + (u2 === null ? 'not checked' : u2.toFixed(3)) + ' (' + des2.members[k0].status + ', governs ' + JSON.stringify(des2.members[k0].check) + ')');
const C = api.GetCoordinationMatrix(mid);
console.log('coordination matrix ' + JSON.stringify(Array.from(C).map((v) => Math.round(v * 1e6) / 1e6)));
console.log('model json bytes ' + JSON.stringify(M).length);
