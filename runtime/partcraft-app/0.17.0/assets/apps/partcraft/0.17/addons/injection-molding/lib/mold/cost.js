/* SPDX-License-Identifier: Apache-2.0 */
/**
 * cost.js — cost per part (lane E2). No imports, own code, SI for physical inputs; money in one currency (the rates' own unit).
 *
 * Inputs (job.cost, every number editable; nothing is a quote):
 *   rates { materialPrice [per kg], machineRate [per hour, press + operator share], laborRate [per hour], overhead [fraction on molding cost],
 *           energyRate [per kWh] (optional, with machine.power kW), currency }
 *   part { volume [m3] (else the shell's area x thickness), density [kg/m3] }
 *   mold { cost [mold build cost], cavities, lifeShots [shots before rebuild], maintenancePerShot, rebuildCost, hotRunner: bool }
 *   runner { volume [m3] cold runner + sprue per shot (0 with a hot runner), regrindReuse [0..1 share of runner scrap re-used], regrindValue [fraction of virgin price] }
 *   order { quantity [good parts], scrapRate [0..1 rejected parts], setupHours, lotSize }
 *   post { trimSeconds, inspectSeconds, packSeconds, secondaryPerPart [any extra per part, e.g. insert, print] }
 *
 * Per good part (every term divided by the good-part yield g = 1 - scrapRate):
 *   partMass    = volume * density
 *   runnerLoss  = runnerMass * (1 - regrindReuse)           kg per shot paid for (a re-used runner is free; a hot runner has none)
 *   usage       = partMass + runnerLoss / cavities           kg per part
 *   material    = usage * materialPrice / g
 *   moldUse     = cycle / 3600 / cavities * machineRate / g  (the press and operator time this part occupies)
 *   molding     = moldUse * (1 + overhead) + energy + setupHours * machineRate / quantity
 *   mold        = (moldCost + rebuilds + maintenance) / quantity, moldsNeeded = ceil(quantity / g / (lifeShots * cavities))
 *   post        = (trim + inspect + pack seconds) / 3600 * laborRate + secondaryPerPart
 *   total       = material + molding + mold + post
 *
 *   partCost(job, prev) → { perPart: { material, moldUse, molding, mold, post, total }, usage { partMass, runnerLoss, shotMass, perPart }, mold { moldsNeeded, partsPerMold, totalCost }, order {...}, currency }
 *   run(job, onProgress, prev) → { cost, warnings }
 */
import { cycleTimes } from './cycle.js';
export const NOTE = 'An estimate from editable rates, not a quote.';

export const DEFAULT_RATES = { materialPrice: 3.0, machineRate: 60, laborRate: 30, overhead: 0.15, energyRate: 0.12, currency: 'USD' };

function volumeOf(job) {
  const c = job.cost || {};
  if (c.part && c.part.volume) return c.part.volume;
  const s = job.shell;
  if (!s) return 0;
  let v = 0;
  for (let t = 0; t < s.tris.length / 3; t++) v += (s.area ? s.area[t] : triArea(s, t)) * s.thickness[t];
  return v;
}
function triArea(s, t) {
  const N = s.nodes, T = s.tris, a = T[3 * t], b = T[3 * t + 1], c = T[3 * t + 2];
  const u = [N[3 * b] - N[3 * a], N[3 * b + 1] - N[3 * a + 1], N[3 * b + 2] - N[3 * a + 2]], w = [N[3 * c] - N[3 * a], N[3 * c + 1] - N[3 * a + 1], N[3 * c + 2] - N[3 * a + 2]];
  return 0.5 * Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]);
}

export function partCost(job, prev = {}) {
  const c = job.cost || {}, R = { ...DEFAULT_RATES, ...(c.rates || {}) }, M = c.mold || {}, Rn = c.runner || {}, O = c.order || {}, P = c.post || {};
  const cav = Math.max(1, M.cavities || 1);
  const rho = (c.part && c.part.density) || (job.material && job.material.rho) || 1000;
  const cyc = c.cycleTime ?? cycleTimes(job, prev).total;
  const g = 1 - (O.scrapRate || 0), qty = O.quantity || 1;
  const partMass = volumeOf(job) * rho;
  const runnerMass = (M.hotRunner ? 0 : (Rn.volume || 0)) * rho;
  const runnerLoss = runnerMass * (1 - (Rn.regrindReuse || 0));
  const shotMass = cav * partMass + runnerMass;
  const material = (partMass + runnerLoss / cav) * R.materialPrice / g;
  const moldUse = cyc / 3600 / cav * R.machineRate / g;
  const energy = (c.power || 0) * cyc / 3600 / cav * R.energyRate / g;
  const setup = (O.setupHours || 0) * R.machineRate / qty;
  const molding = moldUse * (1 + R.overhead) + energy + setup;
  const life = M.lifeShots || Infinity, partsPerMold = life * cav;
  const moldsNeeded = Math.max(1, Math.ceil(qty / g / partsPerMold));
  const shots = qty / g / cav;
  const maintenance = (M.maintenancePerShot || 0) * shots;
  const rebuilds = (moldsNeeded - 1) * (M.rebuildCost ?? M.cost ?? 0);
  const moldTotal = (M.cost || 0) + rebuilds + maintenance;
  const moldPer = moldTotal / qty;
  const post = ((P.trimSeconds || 0) + (P.inspectSeconds || 0) + (P.packSeconds || 0)) / 3600 * R.laborRate + (P.secondaryPerPart || 0);
  const total = material + molding + moldPer + post;
  return { perPart: { material, moldUse, molding, mold: moldPer, post, total },
    usage: { partMass, runnerMass, runnerLoss, shotMass, perPart: partMass + runnerLoss / cav, goodYield: g },
    mold: { moldsNeeded, partsPerMold, totalCost: moldTotal, shots },
    order: { quantity: qty, cycleTime: cyc, cavities: cav, totalCost: total * qty }, currency: R.currency };
}

export function run(job, onProgress, prev = {}) {
  const cost = partCost(job, prev), warnings = [];
  const pp = cost.perPart, c = job.cost || {};
  if (!c.rates) warnings.push({ code: 'cost_default_rates', severity: 'info', text: 'Cost uses the default rates; enter your own material price and machine rate.' });
  if (pp.total > 0 && pp.mold / pp.total > 0.5) warnings.push({ code: 'mold_cost_dominates', severity: 'info', text: `Mold cost is ${(100 * pp.mold / pp.total).toFixed(0)} % of the part cost at this order size; a larger order or a cheaper mold lowers it.` });
  if (cost.mold.moldsNeeded > 1) warnings.push({ code: 'mold_rebuild', severity: 'info', text: `The order outlasts one mold; the cost includes ${cost.mold.moldsNeeded - 1} rebuild(s).` });
  if (onProgress) onProgress(1);
  return { cost, warnings };
}
