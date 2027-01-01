/* SPDX-License-Identifier: Apache-2.0 */
/**
 * schema.js - the contract of the Injection Molding Simulation add-on (spec section 5). Written by lane E1 because it was absent when E1
 * started; the lead owns it and may replace it. SI inside the engine: m, kg, s, Pa, K, W (temperatures are KELVIN in a Job).
 *
 * @typedef {Object} Shell
 * @property {Float64Array} nodes      3n coordinates [m]
 * @property {Uint32Array}  tris       3m node indices
 * @property {Float64Array} thickness  m, wall thickness per triangle [m]
 * @property {Uint16Array}  regionOf   m, region id per triangle
 * @property {Float64Array} area       m, triangle area [m2]
 *
 * @typedef {Object} CrossWLF  eta = eta0 / (1 + (eta0*gdot/tauStar)^(1-n)), eta0 = D1 exp(-A1 (T-T*) / (A2 + T-T*)), T* = D2 + D3 P, A2 = A2t + D3 P
 * @property {number} n @property {number} tauStar [Pa] @property {number} D1 [Pa s] @property {number} D2 [K] @property {number} D3 [K/Pa] @property {number} A1 @property {number} A2t [K]
 *
 * @typedef {Object} PvT  two-domain modified Tait: v = v0 (1 - 0.0894 ln(1 + P/B)) + vt;  v0 = b1 + b2 (T-b5), B = b3 exp(-b4 (T-b5)); Tt = b5 + b6 P
 *                        (melt above Tt uses b1m..b4m, vt=0; solid below uses b1s..b4s and vt = b7 exp(b8 (T-b5) - b9 P)); v in m3/kg, T in K, P in Pa
 *
 * @typedef {Object} Material
 * @property {string} id @property {string} name @property {string} family @property {'thermoplastic'|'thermoset'} kind
 * @property {CrossWLF} crossWLF @property {PvT} pvT
 * @property {Array<[number,number]>} cp  [T K, J/(kg K)] table  @property {Array<[number,number]>} k  [T K, W/(m K)] table
 * @property {number} ejectionT [K] @property {number} noFlowT [K] @property {number} transitionT [K]
 * @property {Array<[number,number,number,number]>} modulus [T K, E1 Pa, E2 Pa, nu] @property {{alpha1:number,alpha2:number}} cte [1/K]
 * @property {Object} [shrinkage] @property {Object} [fiber] @property {Object} [cure]
 *
 * @typedef {Object} Gate  { pos:[x,y,z], nodeIndex, kind:'open'|'valve', openTime [s], closeTime [s], diameter [m] }
 * @typedef {Object} Runner { a:[x,y,z], b:[x,y,z], d [m], shape:'round'|'circular'|'trapezoid'|'rectangular'|'half-round' }
 * @typedef {Object} Process { meltT, moldT, fillTime|flowRate, packProfile:[{t,p}], coolTime, ejectT, ambient }
 * @typedef {Object} Job { shell, material, gates, runners, cooling, process, mold, sequence, solver }
 * @typedef {Object} Result { fill, pack, cool, warp, defects:[{kind,pos,severity,text}], cycle, cost, warnings:[{code,severity,text}] }
 * Every engine module exports run(job, onProgress) -> partial Result, deterministic.
 */

import { SOLVER_PARAMS } from './setup.js';

// ============================================================================================================================================
// THE CONTRACT BETWEEN THE LANES (lane INT, 2026-12-18). One place; test/integration.mjs checks every line against a real run.
// ============================================================================================================================================
/**
 * Ids. Mold materials: ONE canonical list (materials.js MOLD_MATERIALS: steel-p20, steel-h13, stainless-420, aluminum-7075, aluminum-qc7, beryllium-copper,
 * copper-alloy, laminate-steel-copper); the older names are aliases that every reader resolves with materials.js canonicalMoldId().
 * Process kinds (processes.js PROCESSES): coinjection, gasassist, foam, compression, injcomp, overmold, multibarrel; the parameters of kind K sit at
 * job.process[ENGINE_KEY[K]] (setup.js): gasassist -> process.gas, every other kind -> process.<kind>; injcomp falls back to process.compression.
 * Material.fiber (materials.js GF): { massFraction | Vf, aspect, ci, Ef?, nuf?, alphaf?, rhoF?, matrix?: { E, nu, alpha } } (unfilled grades have none; fiber.js then returns fiber: null).
 * Sequence parameters: job.seqParams[step] (setup.js SEQUENCE_PARAMS). Solver settings: job.solver.<group>.<name> in PANEL units (mm, MPa, degC, kN): see SOLVER_SETTINGS.
 */
export const MOLD_MATERIAL_ALIASES = { 'steel-420': 'stainless-420', 'aluminum-qc10': 'aluminum-qc7', 'copper': 'copper-alloy' };

/**
 * What each step leaves in the result and what it reads from the steps before it. Names are the REAL names of the code. Arrays are Float64Array.
 * n = shell nodes, m = shell triangles. A field marked [n] is per node, [m] per triangle, [16m] 16 through-thickness values per triangle.
 * study.js runs the steps in STEP_ORDER and hands each module run(job, onProgress, result, { step }); job.result is the same object.
 */
export const RESULT_FLOW = {
  degrade: { reads: ['job.bio', 'job.material.bio', 'cycle.total'], writes: {}, note: 'optional step, only when job.bio is present: degrade.viscosityFactor, Mn, tRes before fill; degrade.service and degrade.compost after cycle (checked by test/e4.mjs)' },
  fill: { reads: ['job.solver.numerics|physics|fill|pack'], writes: { 'fill.frontTime': 'n', 'fill.pressure': 'n', 'fill.pressureMax': 'n', 'fill.temp': 'n', 'fill.shear': 'm', 'fill.stress': 'm', 'fill.volShrink': 'n', 'fill.summary.fillTime': 1, 'fill.summary.pressureMax': 1, 'fill.summary.clampForce': 1, 'fill.summary.volShrinkMax': 1 } },
  pack: { reads: ['fill'], writes: { 'pack.time': 'steps', 'pack.pressure': 'n', 'pack.shrinkVol': 'n', 'pack.gateFreezeTime': 'gates', 'pack.summary.packTime': 1, 'pack.summary.gateFreezeTime': 1, 'pack.summary.volShrinkMax': 1 }, note: 'written by fill.js; there is no pack.pressureLossTime: sink.js uses pack.summary.gateFreezeTime' },
  cool: { reads: ['job.cooling', 'job.mold'], writes: { 'cool.wallTop': 'm', 'cool.wallBot': 'm', 'cool.tEject': 'm', 'cool.ejectProfile': '16m', 'cool.profileN': 1, 'cool.ejectT': 1, 'cool.summary.coolTime': 1, 'cool.summary.inMoldTime': 1 } },
  crystal: { reads: ['cool.wallTop', 'cool.wallBot'], writes: { 'crystal.alpha': 'm', 'crystal.degree': 'm', 'crystal.shrinkVol': 'm', 'crystal.shrinkLin': 'm' } },
  cure: { reads: [], writes: { 'cure.alpha': 'm', 'cure.shrinkLin': 'm' }, note: 'thermosets only; thermoplastics get cure: null' },
  fiber: { reads: ['fill.frontTime', 'fill.shear', 'job.material.fiber'], writes: { 'fiber.a11': 'm', 'fiber.Eflow': 'm', 'fiber.orientation.a11': 'm', 'fiber.orientation.a12': 'm', 'fiber.flowDir': '3m', 'fiber.stiffness': '36m' }, note: 'fiber.a11..a33 are in the local flow frame (1 flow, 2 cross, 3 thickness); fiber.orientation.* is the global tensor warp.js reads; stiffness is the global 6x6 D (xx yy zz xy yz zx); null for an unfilled grade' },
  birefringence: { reads: ['fill.stress', 'cool.ejectProfile', 'job.material.modulus'], writes: { 'birefringence.flowRetardation': 'm', 'birefringence.fringeOrder': 'm' } },
  sink: { reads: ['cool.wallTop', 'cool.wallBot', 'pack.summary.gateFreezeTime'], writes: { 'sink.depth': 'm', 'sink.voidFrac': 'm' } },
  warp: { reads: ['fill.volShrink', 'cool.ejectProfile', 'cool.ejectT', 'fiber.orientation', 'fiber.stiffness', 'fiber.cte', 'crystal.shrinkVol', 'cure.shrinkLin'], writes: { 'warp.disp': '3n', 'warp.mag': 'n', 'warp.summary.maxDeflection': 1 } },
  cycle: { reads: ['fill.summary.fillTime', 'cool.summary.coolTime'], writes: { 'cycle.total': 1, 'cycle.cool': 1 } },
  cost: { reads: ['cycle.total'], writes: { 'cost.perPart.total': 1 } },
};

/**
 * Every solver setting: where it is read and what it does. effect 'result' = changes a number in the result of `engine` (proved by test/integration.mjs);
 * 'limit' = changes a limit or a flag, not the field (also proved). Defaults, units and ranges are the panel's (setup.js SOLVER_PARAMS), not repeated.
 * A setting that nothing reads is not listed and has no control.
 */
export const SOLVER_SETTINGS = {
  'numerics.tolerance': { engine: 'fill, thermal, warp', effect: 'result', text: 'relative residual of the pressure, mold conduction and warpage linear solves' },
  'numerics.maxIterations': { engine: 'fill, thermal, warp', effect: 'result', text: 'iteration cap of those solves and of the cooling outer loop' },
  'numerics.timeStepFactor': { engine: 'fill', effect: 'result', text: 'multiplies the fill time step' },
  'numerics.fillSteps': { engine: 'fill', effect: 'result', text: 'steps over the fill time' },
  'numerics.packSteps': { engine: 'fill', effect: 'result', text: 'steps over the pack time' },
  'numerics.coolSteps': { engine: 'thermal', effect: 'result', text: 'time steps of the through-thickness cooling solve' },
  'numerics.relaxation': { engine: 'thermal', effect: 'result', text: 'under-relaxation of the in-mold time between cooling iterations' },
  'numerics.thicknessLayers': { engine: 'fill', effect: 'result', text: 'layers through the half thickness' },
  'physics.viscosityModel': { engine: 'fill, runner', effect: 'result', text: 'Cross-WLF, power law or Newtonian' },
  'physics.pvtModel': { engine: 'fill', effect: 'result', text: 'two-domain Tait, expansion only, or constant density' },
  'physics.viscousHeating': { engine: 'fill', effect: 'result', text: 'shear heating of the melt' },
  'physics.compressibility': { engine: 'fill', effect: 'result', text: 'melt compressibility in the pack stage' },
  'physics.fountainFlow': { engine: 'fill', effect: 'result', text: 'fountain-flow front temperature' },
  'physics.interfaceH': { engine: 'fill', effect: 'result', text: 'melt to mold heat transfer coefficient' },
  'physics.coolantModel': { engine: 'thermal', effect: 'result', text: 'Dittus-Boelter, Gnielinski or a constant film coefficient' },
  'physics.coolantH': { engine: 'thermal', effect: 'result', text: 'film coefficient used when the model is constantH' },
  'fill.shortShotTol': { engine: 'fill', effect: 'limit', text: 'filled fraction below which the shot is short' },
  'fill.weldAngleMax': { engine: 'fill', effect: 'limit', text: 'weld lines meeting at a wider angle are not reported' },
  'fill.airTrapMinVolume': { engine: 'fill', effect: 'limit', text: 'smallest air trap reported' },
  'fill.hesitationRatio': { engine: 'fill', effect: 'limit', text: 'hesitation detection ratio' },
  'fill.jettingRatio': { engine: 'fill', effect: 'limit', text: 'gate to wall ratio under which jetting is flagged' },
  'fill.burnMargin': { engine: 'fill', effect: 'limit', text: 'melt temperature rise at the front over which burn risk is flagged' },
  'fill.shearRateLimit': { engine: 'fill', effect: 'limit', text: 'shear rate warning limit' },
  'fill.shearStressLimit': { engine: 'fill', effect: 'limit', text: 'wall shear stress warning limit' },
  'pack.gateFreezeFraction': { engine: 'fill', effect: 'result', text: 'frozen fraction at which a gate counts as closed' },
  'pack.pressureLimit': { engine: 'fill', effect: 'result', text: 'machine pressure limit in the pack stage' },
  'pack.clampTonnageLimit': { engine: 'gating', effect: 'limit', text: 'clamp force limit used when ranking gate locations' },
  'warp.cornerEffect': { engine: 'warp', effect: 'result', text: 'treat corner triangles as a separate cause' },
  'warp.orientation': { engine: 'warp', effect: 'result', text: 'use the fiber orientation and anisotropic stiffness' },
  'warp.postMoldingT': { engine: 'warp', effect: 'result', text: 'temperature the part cools to after ejection (fiber-filled parts bend as they cool)' },
  'warp.chunkyCheck': { engine: 'warp', effect: 'limit', unit: '', default: true, range: 'on | off', text: 'refuse a chunky part (mean wall over the ratio below times the part size); off runs the warp anyway and keeps a warning that the shell mid-surface model is unreliable there' },
  'warp.chunkyRatio': { engine: 'warp', effect: 'limit', unit: '', default: 0.2, range: '0.05 to 1', text: 'mean wall divided by part size above which a part counts as chunky' },
  'warp.crystalMode': { engine: 'warp', effect: 'result', unit: '', default: 'spread', range: 'spread | off | absolute', text: 'crystallinity shrinkage in the warp: spread = only the variation about the mean (the pvT law already holds the mean); off = none; absolute = the full crystallinity shrinkage on top of pvT (double counting risk)' },
  'warp.cureMode': { engine: 'warp', effect: 'result', unit: '', default: 'replace', range: 'replace | add | off', text: 'thermoset cure shrinkage in the warp: replace = cure shrinkage stands in for the pvT value; add = on top of pvT (double counting risk); off = pvT only' },
  'machine.clampStroke': { engine: 'cycle', effect: 'result', text: 'mold opening stroke' },
  'machine.openSpeed': { engine: 'cycle', effect: 'result', text: 'mold opening speed' },
  'machine.closeSpeed': { engine: 'cycle', effect: 'result', text: 'mold closing speed' },
  'machine.ejectTime': { engine: 'cycle', effect: 'result', text: 'ejection time' },
  'machine.dwell': { engine: 'cycle', effect: 'result', text: 'take-out dwell' },
  'machine.recoveryTime': { engine: 'cycle', effect: 'limit', text: 'screw recovery time (a warning when longer than cooling)' },
};
export const solverSettingNames = () => SOLVER_PARAMS.map((p) => p[0]);

const isNum = (x) => typeof x === 'number' && Number.isFinite(x);

/** Check a Job. Returns { ok, errors: [string], warnings: [string] }; never throws. */
export function validateJob(job) {
  const errors = [], warnings = [];
  const need = (c, m) => { if (!c) errors.push(m); };
  if (!job || typeof job !== 'object') return { ok: false, errors: ['job missing'], warnings };
  const s = job.shell;
  need(s && s.nodes && s.tris && s.thickness, 'shell needs nodes, tris, thickness');
  if (s && s.nodes && s.tris && s.thickness) {
    const nn = s.nodes.length / 3, nt = s.tris.length / 3;
    need(s.nodes.length % 3 === 0 && s.tris.length % 3 === 0, 'nodes/tris length not a multiple of 3');
    need(s.thickness.length === nt, 'thickness length must equal triangle count');
    if (s.area) need(s.area.length === nt, 'area length must equal triangle count');
    if (s.regionOf) need(s.regionOf.length === nt, 'regionOf length must equal triangle count');
    let bad = 0; for (let i = 0; i < s.tris.length; i++) if (!(s.tris[i] < nn)) bad++;
    need(bad === 0, 'triangle index out of range');
    let th = 0; for (let i = 0; i < s.thickness.length; i++) if (!(s.thickness[i] > 0)) th++;
    need(th === 0, th + ' triangles have no positive thickness');
    for (let i = 0; i < s.nodes.length; i++) if (!isNum(s.nodes[i])) { errors.push('non-finite node coordinate'); break; }
    for (const g of job.gates || []) need(Number.isInteger(g.nodeIndex) && g.nodeIndex >= 0 && g.nodeIndex < nn, 'gate nodeIndex out of range');
  }
  const m = job.material;
  need(m && m.id, 'material missing');
  if (m) {
    const c = m.crossWLF;
    need(m.visc || (c && [c.n, c.tauStar, c.D1, c.D2, c.A1, c.A2t].every(isNum)), 'material needs crossWLF or a visc override');
    need(m.pvT && isNum(m.pvT.b1m) && isNum(m.pvT.b5), 'material needs pvT');
    need(isNum(m.ejectionT) && isNum(m.noFlowT), 'material needs ejectionT and noFlowT');
  }
  const p = job.process;
  need(p && isNum(p.meltT) && isNum(p.moldT), 'process needs meltT and moldT [K]');
  if (p) {
    if (isNum(p.meltT) && (p.meltT < 350 || p.meltT > 900)) warnings.push('meltT looks like it is not in kelvin');
    need(isNum(p.fillTime) || isNum(p.flowRate) || isNum(p.injPressure), 'process needs fillTime, flowRate or injPressure');
  }
  need(Array.isArray(job.gates) && job.gates.length > 0, 'at least one gate');
  if (job.sequence && !Array.isArray(job.sequence)) errors.push('sequence must be an array');
  return { ok: errors.length === 0, errors, warnings };
}
