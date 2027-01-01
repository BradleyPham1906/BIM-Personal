/* SPDX-License-Identifier: Apache-2.0 */
/**
 * cost.js - an estimate per part from the person's own rates; not a quote. Money in the rates' own currency.
 *   run(job, result) -> { rows: [{ id, value, unit }], perPart, currency, note }
 * job.cost: { currency, materialPrice per kg, energyPrice per kWh, furnaceEff 0..1, machineRate per h, laborRate per h,
 *             overhead fraction (on machine and labor), dieCost, dieLife parts, setupHours, quantity }
 *   material = billet mass x (cut length + kerf) / cut length x price
 *   energy   = mass x integral of cp dT (ambient to start; finish to start for each reheat) / furnace efficiency
 */
export const DEFAULT_COST = { currency: 'USD', materialPrice: 0, energyPrice: 0, furnaceEff: 0.3, machineRate: 0, laborRate: 0, overhead: 0, dieCost: 0, dieLife: 10000, setupHours: 0, quantity: 100 };
export const NOTE = 'An estimate from editable rates, not a quote.';

function at(tab, T) {
  if (!tab || !tab.length) return 0;
  if (T <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) if (T <= tab[i][0]) return tab[i - 1][1] + ((tab[i][1] - tab[i - 1][1]) * (T - tab[i - 1][0])) / (tab[i][0] - tab[i - 1][0]);
  return tab[tab.length - 1][1];
}
export function enthalpy(cp, T0, T1, steps = 200) {
  if (!(T1 > T0)) return 0;
  let h = 0;
  const d = (T1 - T0) / steps;
  for (let i = 0; i < steps; i++) h += at(cp, T0 + (i + 0.5) * d) * d;
  return h;
}

export function run(job, result) {
  const c = { ...DEFAULT_COST, ...(job.cost || {}) }, st = result.stock || {}, heat = job.heat || {};
  const cut = st.cutLength || 0, kerf = (job.stock && job.stock.kerf) || 0;
  const mass = (st.mass || 0) * (cut > 0 ? (cut + kerf) / cut : 1);
  const heats = (result.thermal && result.thermal.heats) || 1;
  const cp = (job.material && job.material.cp) || [];
  const ambient = heat.ambientT ?? heat.ambient ?? 293.15;
  const joules = (st.mass || 0) * (enthalpy(cp, ambient, heat.startT) + (heats - 1) * enthalpy(cp, heat.finishT, heat.startT)) / Math.max(0.01, c.furnaceEff);
  const tl = result.timeline || [];
  const sum = (f) => tl.filter(f).reduce((a, s) => a + (s.dt || 0), 0);
  const machineH = sum((s) => s.station === 'mill' || s.station === 'press') / 3600;
  const laborH = sum((s) => s.kind !== 'cool' && s.kind !== 'heat' && s.kind !== 'reheat') / 3600;
  const qty = Math.max(1, c.quantity);
  const material = mass * c.materialPrice, energy = (joules / 3.6e6) * c.energyPrice;
  const machine = machineH * c.machineRate, labor = laborH * c.laborRate;
  const setup = (c.setupHours * (c.machineRate + c.laborRate)) / qty;
  const die = c.dieCost > 0 ? (c.dieCost * Math.max(1, Math.ceil(qty / Math.max(1, c.dieLife)))) / qty : 0;
  const overhead = (machine + labor + setup) * c.overhead;
  const perPart = material + energy + machine + labor + setup + die + overhead;
  const cur = c.currency;
  const row = (id, value, unit = cur) => ({ id, value, unit });
  return {
    rows: [row('material_mass', mass, 'kg'), row('material', material), row('heat_energy', joules / 3.6e6, 'kWh'), row('energy', energy), row('machine_time', machineH, 'h'),
      row('machine', machine), row('labor_time', laborH, 'h'), row('labor', labor), row('setup', setup), row('die', die), row('overhead', overhead), row('total', perPart)],
    perPart, currency: cur, note: NOTE,
  };
}
