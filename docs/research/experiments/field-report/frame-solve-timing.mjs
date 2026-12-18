// V363 research experiment (data, never a suite): times BimCraft 0.13's frame solver, loaded standalone in Node
// from the vendored copy, on realistic frames. Run: node docs/research/experiments/field-report/frame-solve-timing.mjs
// It reads the vendored files only; it writes nothing.
import { performance } from 'node:perf_hooks';
const base = new URL('../../../../runtime/bimcraft-app/0.13.0/assets/apps/bimcraft/0.13/frame/', import.meta.url);
const { cleanFrame, STEEL } = await import(new URL('frame-model.js', base));
const { solveFrame, diagram, memberExtremes } = await import(new URL('frame-solve.js', base));
const { resultGeometry } = await import(new URL('frame-draw.js', base));

const W = { id: 'w', name: 'W460x74', A: 9450, Iy: 333e6, Iz: 16.6e6, J: 0.52e6 };   // approx. W18x50 class
const C = { id: 'c', name: 'W310x97', A: 12300, Iy: 222e6, Iz: 72.4e6, J: 0.91e6 };
const mat = { id: 's', name: 'S355', ...STEEL };
const rigid = { i: [false, false, false, false, false, false], j: [false, false, false, false, false, false] };

// A: an n-storey, bx-by-by bay steel moment frame, 6 m bays, 3.5 m storeys, beams with a UDL, a lateral node load.
function building(storeys, bx, by, seg = 1) {
  const nodes = [], members = [], supports = [], loads = [], wind = [];
  const id = (i, j, k) => `n${i}_${j}_${k}`;
  for (let k = 0; k <= storeys; k++) for (let i = 0; i <= bx; i++) for (let j = 0; j <= by; j++) {
    nodes.push({ id: id(i, j, k), x: i * 6000, y: j * 6000, z: k * 3500 });
    if (k === 0) supports.push({ node: id(i, j, k), fix: [true, true, true, true, true, true] });
    else if (i === 0) wind.push({ type: 'node', node: id(i, j, k), F: [15000, 0, 0, 0, 0, 0] });
  }
  let m = 0;
  const add = (a, b, s) => { members.push({ id: 'm' + m, i: a, j: b, section: s, material: 's', roll: 0, rel: rigid }); return 'm' + m++; };
  for (let k = 1; k <= storeys; k++) for (let i = 0; i <= bx; i++) for (let j = 0; j <= by; j++) {
    add(id(i, j, k - 1), id(i, j, k), 'c');
    if (i < bx) loads.push({ type: 'udl', member: add(id(i, j, k), id(i + 1, j, k), 'w'), dir: 'Z', w: -20 });
    if (j < by) loads.push({ type: 'udl', member: add(id(i, j, k), id(i, j + 1, k), 'w'), dir: 'Z', w: -20 });
  }
  return { format: 'cadcraft-frame', version: 1, name: 'bldg', nodes, materials: [mat], sections: [W, C], members, supports,
    cases: [{ id: 'D', name: 'Dead', kind: 'dead', selfWeight: 1, loads }, { id: 'L', name: 'Live', kind: 'live', selfWeight: 0, loads: loads.map((l) => ({ ...l, w: -10 })) },
            { id: 'Wx', name: 'Wind X', kind: 'wind', selfWeight: 0, loads: wind }],
    combos: [{ id: 'c1', name: '1.2D+1.6L', factors: [{ case: 'D', f: 1.2 }, { case: 'L', f: 1.6 }] }, { id: 'c2', name: '1.2D+1.0W+L', factors: [{ case: 'D', f: 1.2 }, { case: 'Wx', f: 1 }, { case: 'L', f: 1 }] }] };
}
// B: a three-span continuous girder line 30-40-30 m, split into 1 m members, pinned/roller supports.
function girder(segPerM = 1) {
  const spans = [30000, 40000, 30000], nodes = [], members = [], supports = [], loads = [];
  let x = 0, n = 0; nodes.push({ id: 'g0', x: 0, y: 0, z: 0 });
  const supAt = new Set([0]);
  for (const L of spans) { const k = Math.round(L / 1000 * segPerM); for (let s = 1; s <= k; s++) { n++; nodes.push({ id: 'g' + n, x: x + L * s / k, y: 0, z: 0 }); } x += L; supAt.add(n); }
  const G = { id: 'g', name: 'plate girder', A: 60000, Iy: 6.0e10, Iz: 5.0e8, J: 2.0e7 };
  for (let i = 0; i < n; i++) { members.push({ id: 'e' + i, i: 'g' + i, j: 'g' + (i + 1), section: 'g', material: 's', roll: 0, rel: rigid }); loads.push({ type: 'udl', member: 'e' + i, dir: 'Z', w: -30 }); }
  for (const s of supAt) supports.push({ node: 'g' + s, fix: s === 0 ? [true, true, true, true, false, false] : [false, true, true, true, false, false] });
  return { format: 'cadcraft-frame', version: 1, name: 'girder', nodes, materials: [mat], sections: [G], members, supports,
    cases: [{ id: 'D', name: 'Dead', kind: 'dead', selfWeight: 1, loads }, { id: 'P', name: 'Truck', kind: 'live', selfWeight: 0, loads: [{ type: 'point', member: 'e45', dir: 'Z', P: -325000, a: 500 }] }],
    combos: [{ id: 'c1', name: '1.25D+1.75P', factors: [{ case: 'D', f: 1.25 }, { case: 'P', f: 1.75 }] }] };
}
function time(label, raw, runs = 7) {
  const { model, warnings } = cleanFrame(raw);
  let best = Infinity, all = [], sol;
  for (let r = 0; r < runs; r++) { const t0 = performance.now(); sol = solveFrame(model); const dt = performance.now() - t0; all.push(dt); best = Math.min(best, dt); }
  if (!sol.ok) { console.log(label, 'FAILED', JSON.stringify(sol.error)); return; }
  const key = Object.keys(sol.results).at(-1);
  let t0 = performance.now(); const g1 = resultGeometry(sol, key, { mode: 'deflected' }); const tD = performance.now() - t0;
  t0 = performance.now(); const g2 = resultGeometry(sol, key, { mode: 'My' }); const tM = performance.now() - t0;
  t0 = performance.now(); for (let k = 0; k < model.members.length; k++) memberExtremes(sol.prep, sol.results[key], k); const tE = performance.now() - t0;
  const med = all.slice().sort((a, b) => a - b)[Math.floor(all.length / 2)];
  console.log(JSON.stringify({ label, nodes: model.nodes.length, members: model.members.length, dofs: sol.dofs, band: sol.band, sets: Object.keys(sol.results).length,
    solveMs: { first: +all[0].toFixed(1), best: +best.toFixed(1), median: +med.toFixed(1) }, deflectedGeomMs: +tD.toFixed(1), momentGeomMs: +tM.toFixed(1), extremesAllMembersMs: +tE.toFixed(1),
    momentTris: g2.tris.length / 9, lineSegs: g1.lines.length / 6, autoDeflScale: +g1.scale.toPrecision(3), maxDeflMm: +g1.max.toPrecision(3), warnings: warnings.length }));
}
console.log('node', process.version, process.arch);
time('girder 3-span 30-40-30 m, 1 m elements', girder(1));
time('girder 3-span, 0.25 m elements', girder(4));
time('5-storey 3x3 bays', building(5, 3, 3));
time('10-storey 5x5 bays', building(10, 5, 5));
time('20-storey 6x6 bays', building(20, 6, 6), 3);
// The "edit on site" case: one load changed, only that case re-solved (prepare + factorise + one set).
for (const [label, raw] of [['5-storey 3x3, one case', building(5, 3, 3)], ['10-storey 5x5, one case', building(10, 5, 5)]]) {
  const { model } = cleanFrame(raw); model.cases[0].loads[0].w = -35;
  const all = []; for (let r = 0; r < 7; r++) { const t0 = performance.now(); solveFrame(model, { sets: [{ id: 'D', kind: 'case' }] }); all.push(performance.now() - t0); }
  all.sort((a, b) => a - b); console.log(JSON.stringify({ label, oneSetMs: { best: +all[0].toFixed(1), median: +all[3].toFixed(1) } }));
}
// Second order (K + K_G(N), members split in 4), as BimCraft's panel runs it when the box is ticked (frame-panel.js:196).
for (const [label, raw] of [['5-storey 3x3, second order', building(5, 3, 3)], ['girder 1 m, second order', girder(1)]]) {
  const { model } = cleanFrame(raw); const all = [];
  for (let r = 0; r < 5; r++) { const t0 = performance.now(); const s = solveFrame(model, { secondOrder: true }); all.push(performance.now() - t0); if (!s.ok) console.log(label, s.error); }
  all.sort((a, b) => a - b); console.log(JSON.stringify({ label, secondOrderMs: { best: +all[0].toFixed(1), median: +all[2].toFixed(1) } }));
}
