/* SPDX-License-Identifier: Apache-2.0 */
/**
 * setup.js - the settings of the Rolling and Forging add-on as plain data (kept in the part file, part.addonData['rolling-forging'].setup) and the reader that checks them.
 * DOM-free, imports nothing (the app carries nothing for this add-on, so it runs in a released World BIM Platform).
 *
 * PANEL UNITS: mm, mm3, MPa, kN, kNm, kW, kJ, degrees C, %, s, degrees. The engines get SI and kelvin; study.js buildJob is the only converter.
 *
 * null means "take it from elsewhere", and buildJob fills it:
 *   heat.startT / finishT      the material's forging window (Tmax / Tmin)
 *   heat.furnace.T             startT + 50 degC
 *   losses.scalePct            the grade's typical percent per heat for the furnace kind
 *   forging.friction.m / mu    the lubricant class
 *   stock.size                 picked from the size list
 *   part.parting               the engine's choice
 *
 *   setup = { v:1, step, part, route, material:{id, over}, stock, losses, rolling, reducer, forging, heat, finish:[...], program, sim, solver, cost, plot, saved }
 * Spec: docs/FORMING-ADDON-SPEC.md section 5.1.
 */
export const FILE_KEY = 'rolling-forging';
export const STEPS = ['part', 'material', 'stock', 'rolling', 'forging', 'heat', 'finish', 'run'];
export const ROUTES = ['closed-die', 'open-die', 'upset', 'roll-only'];
export const PREFORMS = ['none', 'cogging', 'reducer-roll', 'upset'];
export const SEQUENCES = ['auto', 'flat', 'box', 'diamond-square', 'square-oval-square', 'round-oval-round'];
export const SECTION_FORMS = ['round', 'square', 'rect'];
export const FINISH_KINDS = ['trim', 'pierce', 'cut', 'grind', 'spotweld', 'weld', 'heat-treat', 'shot-blast', 'machine', 'inspect', 'note'];
export const DIALECT_IDS = ['generic', 'linuxcnc', 'pause'];
export const MACHINE_KINDS = ['hydraulic', 'mechanical', 'screw', 'hammer'];
export const DIE_KINDS = ['flat', 'v', 'swage', 'impression'];
export const FURNACE_KINDS = ['gas', 'electric', 'induction'];
export const LUBRICANT_IDS = ['dry', 'graphite-water', 'graphite-oil', 'glass'];
export const FLASH_RULES = ['neuberger', 'vieregge', 'brukhanov', 'manual'];

/** Every solver setting: [key, group, unit, default, min, max, kind]; kind number | int. The finite element settings are setup.sim.fem. */
export const SOLVER_PARAMS = [
  ['hAir', 'heat', 'W/m2K', 15, 1, 500, 'number'],
  ['hcDie', 'heat', 'W/m2K', 10000, 100, 100000, 'number'],
  ['hcRoll', 'heat', 'W/m2K', 20000, 100, 100000, 'number'],
  ['contactFraction', 'heat', '', 0.5, 0.05, 1, 'number'],
  ['beta', 'heat', '', 0.9, 0.85, 0.95, 'number'],
  ['slices', 'geometry', '', 200, 20, 2000, 'int'],
  ['cell', 'geometry', 'mm', 0, 0, 100, 'number'],   // 0 = chosen from the part's size
];
/** The finite element settings (setup.sim.fem): [key, unit, default, min, max, kind]. u0 is a fraction of the die speed. */
export const FEM_PARAMS = [
  ['nr', '', 48, 6, 96, 'int'],
  ['nz', '', 24, 4, 64, 'int'],
  ['steps', '', 40, 5, 400, 'int'],
  ['penalty', '', 100000, 1000, 10000000, 'number'],
  ['u0', '', 0.01, 0.001, 0.1, 'number'],
];
export const solverDefaults = () => { const o = {}; for (const [k, , , d] of SOLVER_PARAMS) setPath(o, k, d); return o; };
/** Cost rates, the person's own; nothing is a quote. overhead is a fraction of machine and labor cost. */
export const newCost = () => ({ currency: 'USD', materialPrice: 1.5, energyPrice: 0.12, furnaceEff: 0.3, machineRate: 80, laborRate: 35, overhead: 0.15, dieCost: 5000, dieLife: 10000, setupHours: 2, quantity: 1000 });

export function getPath(o, p) { let v = o; for (const k of String(p).split('.')) { if (v === null || v === undefined) return undefined; v = v[k]; } return v; }
export function setPath(o, p, val) {
  const ks = String(p).split('.');
  if (ks.some((k) => k === '__proto__' || k === 'constructor' || k === 'prototype')) return o;
  let v = o;
  for (let i = 0; i < ks.length - 1; i++) { if (typeof v[ks[i]] !== 'object' || v[ks[i]] === null) v[ks[i]] = {}; v = v[ks[i]]; }
  v[ks[ks.length - 1]] = val;
  return o;
}

export const newSetup = () => ({
  v: 1, step: 'part',
  part: { axis: 'auto', parting: null, machining: 2, draft: 7, cornerR: 3 },
  route: { kind: 'closed-die', preform: 'none' },
  material: { id: '1045', over: {} },
  stock: { form: 'round', size: null, sizes: 'metric', custom: [], barLength: 6000, kerf: 3, endLoss: 20, cut: 'saw', tong: 0, slug: 0, slender: 2.5 },
  losses: { scaleModel: 'percent', scalePct: null, flash: { rule: 'neuberger', t: 3, w: 9, gutter: 0.5 } },
  rolling: { on: false, from: { form: 'round', size: [60, 60] }, mill: { rollDia: 300, barrel: 500, rpm: 60, maxForce: 1000, maxTorque: 50, maxPower: 200, rollT: 100, mu: 0.35 },
    sequence: 'auto', maxElong: null, interpass: 5, passes: [] },
  reducer: { rollDia: 400, maxPasses: 8, sections: 4, maxElong: null },
  forging: {
    machine: { kind: 'hydraulic', force: 10000, energy: 50, stroke: 400, speed: 50, crank: { r: 150, l: 900, rated: 8 }, blowEff: 0.6, perMin: 30 },
    dies: { kind: 'flat', width: 100, T: 250, material: 'H13' },
    friction: { model: 'shear', m: null, mu: null, lubricant: 'graphite-water' },
    manip: { feedMax: 100, rotStep: 90, biteRatio: [0.4, 0.8], overlap: 10 },
    hits: [],
  },
  heat: { furnace: { kind: 'gas', T: null, eps: 0.8, h: 30, power: 500 }, startT: null, finishT: null, ambient: 20, transfer: 5, soak: 60, maxHeats: 5, reheats: [], noReheatAfter: [] },
  finish: [{ id: 'trim', kind: 'trim', text: '', minutes: 0.5 }, { id: 'inspect', kind: 'inspect', text: '', minutes: 2 }],
  program: { dialect: 'generic', custom: [], dryRun: true, stations: ['mill', 'press'] },
  sim: { tier: 't1', fem: Object.fromEntries(FEM_PARAMS.map(([k, , d]) => [k, d])), thermalNodes: 21, compare: true },
  solver: solverDefaults(), cost: newCost(),
  plot: { field: 'strain', scheme: 'heat', bands: 6, lo: null, hi: null, frames: 120, speed: 1 },
  saved: null,   // the share bundle of the last run as text (share.js), kept in the drawing; at most MAX_SAVED characters
});

export const MAX_SAVED = 6e6;
export const SCHEMES = ['rainbow', 'viridis', 'heat', 'gray', 'bluered'];

function bad(msg) { throw new Error(msg); }
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const num = (v, lo, hi, what) => { if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi) bad(what + ': a number from ' + lo + ' to ' + hi); return v; };
const nd = (v, d, lo, hi, what) => num(v === undefined || v === null ? d : v, lo, hi, what);
const int = (v, d, lo, hi, what) => Math.round(nd(v, d, lo, hi, what));
const opt = (v, lo, hi, what) => (v === null || v === undefined ? null : num(v, lo, hi, what));
const text = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n);
const oneOf = (v, d, list, what) => { const x = v === undefined || v === null || v === '' ? d : v; if (!list.includes(x)) bad(what + ': one of ' + list.join(', ')); return x; };
const arr = (v, max, what) => { if (v === undefined || v === null) return []; if (!Array.isArray(v) || v.length > max) bad(what + ': a list of at most ' + max); return v; };
const pair = (v, d, lo, hi, what) => { const a = v === undefined || v === null ? d : v; if (!Array.isArray(a) || a.length !== 2) bad(what + ': two numbers'); return a.map((x) => num(x, lo, hi, what)); };
const flag = (v, d) => (v === undefined || v === null ? d : v === true || v === 1 || v === 'true');

/** Check untrusted settings; returns a clean copy or throws Error(plain message). Missing parts take the defaults; unknown keys are dropped. */
export function readSetup(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) bad('settings: an object');
  const r = raw, d = newSetup(), o = newSetup();
  o.step = STEPS.includes(r.step) ? r.step : d.step;

  const p = obj(r.part);
  o.part = { axis: oneOf(p.axis, 'auto', ['auto', 'x', 'y', 'z'], 'part axis'), parting: opt(p.parting, -1e5, 1e5, 'parting plane'),
    machining: nd(p.machining, d.part.machining, 0, 100, 'machining allowance'), draft: nd(p.draft, d.part.draft, 0, 30, 'draft'), cornerR: nd(p.cornerR, d.part.cornerR, 0, 500, 'corner radius') };

  const ro = obj(r.route);
  o.route = { kind: oneOf(ro.kind, d.route.kind, ROUTES, 'route'), preform: oneOf(ro.preform, d.route.preform, PREFORMS, 'preform') };

  const ma = obj(r.material);
  o.material = { id: text(ma.id ?? d.material.id, 60) || d.material.id, over: {} };
  for (const [k, v] of Object.entries(obj(ma.over)).slice(0, 40)) {
    if (!/^[A-Za-z0-9_.]{1,40}$/.test(k) || k.split('.').some((s) => s === '__proto__' || s === 'constructor' || s === 'prototype')) bad('material: a field name');
    if (typeof v === 'number' && Number.isFinite(v)) o.material.over[k] = v;
  }

  const s = obj(r.stock), ds = d.stock, form = oneOf(s.form, ds.form, SECTION_FORMS, 'billet section');
  o.stock = { form, size: s.size === undefined || s.size === null ? null : pair(s.size, null, 1, 5000, 'billet size'), sizes: oneOf(s.sizes, ds.sizes, ['metric', 'inch', 'custom'], 'size list'),
    custom: arr(s.custom, 200, 'custom sizes').map((x) => num(x, 1, 5000, 'custom size')), barLength: nd(s.barLength, ds.barLength, 10, 100000, 'bar length'), kerf: nd(s.kerf, ds.kerf, 0, 100, 'kerf'),
    endLoss: nd(s.endLoss, ds.endLoss, 0, 2000, 'end loss'), cut: oneOf(s.cut, ds.cut, ['saw', 'shear', 'abrasive'], 'cut'), tong: nd(s.tong, ds.tong, 0, 2000, 'tong hold'),
    slug: nd(s.slug, ds.slug, 0, 1e9, 'pierce slug volume'), slender: nd(s.slender, ds.slender, 1, 3, 'slenderness limit') };

  const lo = obj(r.losses), f = obj(lo.flash), df = d.losses.flash;
  o.losses = { scaleModel: oneOf(lo.scaleModel, 'percent', ['percent', 'parabolic'], 'scale model'), scalePct: opt(lo.scalePct, 0, 20, 'scale percent'),
    flash: { rule: oneOf(f.rule, df.rule, FLASH_RULES, 'flash rule'), t: nd(f.t, df.t, 0.1, 100, 'flash thickness'), w: nd(f.w, df.w, 0.1, 500, 'flash width'), gutter: nd(f.gutter, df.gutter, 0, 1, 'gutter fill') } };

  const rl = obj(r.rolling), dr = d.rolling, from = obj(rl.from), mill = obj(rl.mill), dm = dr.mill;
  const seen = new Set();
  o.rolling = {
    on: flag(rl.on, dr.on),
    from: { form: oneOf(from.form, dr.from.form, SECTION_FORMS, 'starting bar'), size: pair(from.size, dr.from.size, 1, 5000, 'starting bar size') },
    mill: { rollDia: nd(mill.rollDia, dm.rollDia, 20, 3000, 'roll diameter'), barrel: nd(mill.barrel, dm.barrel, 20, 5000, 'roll barrel'), rpm: nd(mill.rpm, dm.rpm, 1, 2000, 'roll speed'),
      maxForce: nd(mill.maxForce, dm.maxForce, 1, 1e6, 'mill force'), maxTorque: nd(mill.maxTorque, dm.maxTorque, 0.1, 1e5, 'mill torque'), maxPower: nd(mill.maxPower, dm.maxPower, 0.1, 1e5, 'mill power'),
      rollT: nd(mill.rollT, dm.rollT, 0, 800, 'roll temperature'), mu: nd(mill.mu, dm.mu, 0.02, 1, 'roll friction') },
    sequence: oneOf(rl.sequence, dr.sequence, SEQUENCES, 'pass sequence'), maxElong: opt(rl.maxElong, 1.01, 3, 'elongation per pass'), interpass: nd(rl.interpass, dr.interpass, 0, 600, 'time between passes'),
    passes: arr(rl.passes, 200, 'locked passes').map((x) => {
      const q = obj(x), i = int(q.i, 0, 0, 1000, 'pass number');
      if (seen.has(i)) bad('two locks on one pass');
      seen.add(i);
      return { i, locked: flag(q.locked, true), gap: opt(q.gap, 0.1, 5000, 'roll gap'), turn: opt(q.turn, 0, 360, 'turn') };
    }),
  };

  const re = obj(r.reducer), dre = d.reducer;
  o.reducer = { rollDia: nd(re.rollDia, dre.rollDia, 50, 3000, 'reducer roll diameter'), maxPasses: int(re.maxPasses, dre.maxPasses, 2, 20, 'reducer passes'),
    sections: int(re.sections, dre.sections, 2, 8, 'preform sections'), maxElong: opt(re.maxElong, 1.01, 3, 'reducer elongation') };

  const fg = obj(r.forging), dfg = d.forging, mc = obj(fg.machine), dmc = dfg.machine, ck = obj(mc.crank), die = obj(fg.dies), fr = obj(fg.friction), mn = obj(fg.manip);
  const hitSeen = new Set();
  o.forging = {
    machine: { kind: oneOf(mc.kind, dmc.kind, MACHINE_KINDS, 'machine'), force: nd(mc.force, dmc.force, 1, 1e7, 'press force'), energy: nd(mc.energy, dmc.energy, 0.01, 1e6, 'press energy'),
      stroke: nd(mc.stroke, dmc.stroke, 1, 10000, 'stroke'), speed: nd(mc.speed, dmc.speed, 0.1, 20000, 'ram speed'),
      crank: { r: nd(ck.r, dmc.crank.r, 1, 5000, 'crank radius'), l: nd(ck.l, dmc.crank.l, 2, 20000, 'rod length'), rated: nd(ck.rated, dmc.crank.rated, 0.1, 500, 'rated distance') },
      blowEff: nd(mc.blowEff, dmc.blowEff, 0.05, 1, 'blow efficiency'), perMin: nd(mc.perMin, dmc.perMin, 1, 1000, 'strokes per minute') },
    dies: { kind: oneOf(die.kind, dfg.dies.kind, DIE_KINDS, 'die set'), width: nd(die.width, dfg.dies.width, 1, 10000, 'die width'), T: nd(die.T, dfg.dies.T, 0, 800, 'die temperature'), material: text(die.material ?? dfg.dies.material, 40) },
    friction: { model: oneOf(fr.model, 'shear', ['shear', 'coulomb'], 'friction model'), m: opt(fr.m, 0, 1, 'friction factor'), mu: opt(fr.mu, 0, 1, 'friction coefficient'),
      lubricant: oneOf(fr.lubricant, dfg.friction.lubricant, LUBRICANT_IDS, 'lubricant') },
    manip: { feedMax: nd(mn.feedMax, dfg.manip.feedMax, 1, 5000, 'largest feed'), rotStep: nd(mn.rotStep, dfg.manip.rotStep, 1, 180, 'rotation step'),
      biteRatio: pair(mn.biteRatio, dfg.manip.biteRatio, 0.1, 2, 'bite ratio').sort((a, b) => a - b), overlap: nd(mn.overlap, dfg.manip.overlap, 0, 60, 'bite overlap') },
    hits: arr(fg.hits, 2000, 'locked hits').map((x) => {
      const q = obj(x), i = int(q.i, 0, 0, 5000, 'hit number');
      if (hitSeen.has(i)) bad('two locks on one hit');
      hitSeen.add(i);
      return { i, locked: flag(q.locked, true), x: opt(q.x, 0, 1e5, 'feed position'), a: opt(q.a, -360, 360, 'rotation'), gap: opt(q.gap, 0.1, 5000, 'die gap') };
    }),
  };
  if (o.forging.machine.crank.l <= o.forging.machine.crank.r) bad('rod length: longer than the crank radius');

  const h = obj(r.heat), dh = d.heat, fu = obj(h.furnace), dfu = dh.furnace;
  o.heat = {
    furnace: { kind: oneOf(fu.kind, dfu.kind, FURNACE_KINDS, 'furnace'), T: opt(fu.T, 100, 1600, 'furnace temperature'), eps: nd(fu.eps, dfu.eps, 0.05, 1, 'emissivity'), h: nd(fu.h, dfu.h, 1, 1000, 'furnace heat transfer'),
      power: nd(fu.power, dfu.power, 1, 100000, 'induction power') },
    startT: opt(h.startT, 100, 1500, 'start temperature'), finishT: opt(h.finishT, 50, 1500, 'finish temperature'), ambient: nd(h.ambient, dh.ambient, -40, 60, 'ambient'),
    transfer: nd(h.transfer, dh.transfer, 0, 600, 'transfer time'), soak: nd(h.soak, dh.soak, 0, 36000, 'soak'), maxHeats: int(h.maxHeats, dh.maxHeats, 1, 30, 'number of heats'),
    reheats: arr(h.reheats, 100, 'reheats').map((x) => ({ after: int(obj(x).after, 0, 0, 1e6, 'reheat place'), locked: flag(obj(x).locked, true) })),
    noReheatAfter: arr(h.noReheatAfter, 500, 'no reheat places').map((x) => Math.round(num(x, 0, 1e6, 'no reheat place'))),
  };
  if (o.heat.startT !== null && o.heat.finishT !== null && o.heat.finishT >= o.heat.startT) bad('finish temperature: below the start temperature');

  const ids = new Set();
  o.finish = r.finish === undefined ? d.finish : arr(r.finish, 40, 'finish steps').map((x, k) => {
    const q = obj(x);
    let id = text(q.id, 24).replace(/[^A-Za-z0-9_-]/g, '') || 'f' + (k + 1);
    while (ids.has(id)) id += '-' + (k + 1);
    ids.add(id);
    return { id, kind: oneOf(q.kind, 'note', FINISH_KINDS, 'finish step'), text: text(q.text, 200), minutes: nd(q.minutes, 0, 0, 10000, 'minutes') };
  });

  const pg = obj(r.program);
  const custom = arr(pg.custom, 8, 'dialects').map((x) => {
    const q = obj(x), id = text(q.id, 24);
    if (!/^[a-z][a-z0-9-]{0,23}$/.test(id)) bad('dialect: a short id');
    return { id, name: text(q.name, 80), json: String(q.json ?? '').slice(0, 8000) };
  });
  const dialect = text(pg.dialect ?? 'generic', 40);
  if (!DIALECT_IDS.includes(dialect) && !custom.some((c) => dialect === 'custom:' + c.id)) bad('dialect: one of ' + DIALECT_IDS.join(', ') + ', or one of your own');
  o.program = { dialect, custom, dryRun: flag(pg.dryRun, true), stations: pg.stations === undefined ? d.program.stations : arr(pg.stations, 4, 'stations').map((x) => oneOf(x, undefined, ['saw', 'furnace', 'mill', 'press', 'bench'], 'station')) };

  const sm = obj(r.sim), fem = obj(sm.fem);
  o.sim = { tier: oneOf(sm.tier, 't1', ['t1', 't2'], 'model tier'), fem: {}, thermalNodes: int(sm.thermalNodes, 21, 5, 101, 'thermal nodes'), compare: flag(sm.compare, true) };
  for (const [k, , def, mn2, mx, kind] of FEM_PARAMS) o.sim.fem[k] = kind === 'int' ? int(fem[k], def, mn2, mx, k) : nd(fem[k], def, mn2, mx, k);

  o.solver = solverDefaults();
  for (const [k, , , def, mn2, mx, kind] of SOLVER_PARAMS) { const v = getPath(obj(r.solver), k); if (v !== undefined && v !== null) setPath(o.solver, k, kind === 'int' ? int(v, def, mn2, mx, k) : num(v, mn2, mx, k)); }

  const c = obj(r.cost), dc = newCost();
  o.cost = { ...dc };
  for (const k of Object.keys(dc)) { if (c[k] === undefined || c[k] === null) continue; o.cost[k] = typeof dc[k] === 'string' ? text(c[k], 8) : num(c[k], 0, 1e12, 'cost ' + k); }

  const pl = obj(r.plot), dp = d.plot;
  o.plot = { field: text(pl.field ?? dp.field, 40), scheme: oneOf(pl.scheme, dp.scheme, SCHEMES, 'color scale'), bands: int(pl.bands, dp.bands, 2, 32, 'bands'), lo: opt(pl.lo, -1e18, 1e18, 'range low'),
    hi: opt(pl.hi, -1e18, 1e18, 'range high'), frames: int(pl.frames, dp.frames, 2, 600, 'frames'), speed: nd(pl.speed, dp.speed, 0.1, 20, 'speed') };
  o.saved = typeof r.saved === 'string' && r.saved.length <= MAX_SAVED && r.saved.startsWith('{') ? r.saved : null;
  o.v = 1;
  return o;
}
