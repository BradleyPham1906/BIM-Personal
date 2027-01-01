/* SPDX-License-Identifier: Apache-2.0 */
/**
 * cycle.js — cycle time breakdown of the Injection Molding Simulation add-on (lane E2). No imports, own code, SI (s, m, m/s).
 *
 *   cycle = fill + pack + cool + reset            reset = open + eject + close (+ a fixed dwell between cycles)
 *   fill    process.fillTime [s] (or the flow-rate fill from the fill solver result)
 *   pack    last time of process.packProfile [{ t, p }] (hold time), else process.packTime
 *   cool    process.coolTime, or the cooling time from the thermal solve (result.cool.summary.coolTime)
 *   open    machine.openTime, else clampStroke / openSpeed + accel     (accel 0.30 s: ramp up and down)
 *   close   machine.closeTime, else clampStroke / closeSpeed + accel + protectTime   (protectTime 0.5 s: slow mold-protect closing)
 *   eject   machine.ejectTime, else 1.0 s
 *   dwell   machine.dwell, else 0 s                (robot take-out, spray, sensor wait)
 *   Overlapped plasticizing (screw recovery) hides inside cooling unless the recovery is longer: cool_effective = max(cool, recovery - nothing else)
 *   machine.recoveryTime [s]: when larger than the cooling time the cycle waits for the screw; reported as a warning.
 *
 *   resetTime(machine) → { open, eject, close, dwell, total }
 *   cycleTimes(job, prev) → { fill, pack, cool, open, eject, close, dwell, reset, total, parts: [{ name, s, pct }], shotsPerHour }
 *   run(job, onProgress, prev) → { cycle, warnings }
 */
export const NOTE = 'Predictions: your molder confirms the machine times before quoting.';
const ACCEL = 0.30, PROTECT = 0.5, EJECT = 1.0;

export function resetTime(machine = {}) {
  const stroke = machine.clampStroke ?? 0.3;
  const open = machine.openTime ?? stroke / (machine.openSpeed ?? 0.5) + ACCEL;
  const close = machine.closeTime ?? stroke / (machine.closeSpeed ?? 0.4) + ACCEL + PROTECT;
  const eject = machine.ejectTime ?? EJECT;
  const dwell = machine.dwell ?? 0;
  return { open, eject, close, dwell, total: open + eject + close + dwell };
}

export function cycleTimes(job, prev = {}) {
  const p = job.process || {}, m = job.machine || {};
  const fill = p.fillTime ?? prev.fill?.summary?.fillTime ?? 0;
  let pack = p.packTime ?? 0;
  if (p.packProfile && p.packProfile.length) pack = p.packProfile[p.packProfile.length - 1].t;
  const cool = p.coolTime ?? prev.cool?.summary?.coolTime ?? 0;
  const r = resetTime(m);
  const total = fill + pack + cool + r.total;
  const mk = (name, s) => ({ name, s, pct: total > 0 ? 100 * s / total : 0 });
  return { fill, pack, cool, open: r.open, eject: r.eject, close: r.close, dwell: r.dwell, reset: r.total, total,
    parts: [mk('fill', fill), mk('pack', pack), mk('cool', cool), mk('open', r.open), mk('eject', r.eject), mk('close', r.close), mk('dwell', r.dwell)],
    shotsPerHour: total > 0 ? 3600 / total : 0 };
}

export function run(job, onProgress, prev = {}) {
  const c = cycleTimes(job, prev), warnings = [], m = job.machine || {};
  if (m.recoveryTime && m.recoveryTime > c.cool) warnings.push({ code: 'screw_recovery_long', severity: 'warn', text: `Screw recovery (${m.recoveryTime.toFixed(1)} s) is longer than the cooling time (${c.cool.toFixed(1)} s); the cycle waits for the screw.` });
  if (c.cool > 0 && c.cool / c.total > 0.85) warnings.push({ code: 'cooling_dominates', severity: 'info', text: `Cooling takes ${(100 * c.cool / c.total).toFixed(0)} % of the cycle; better cooling or a thinner wall pays most.` });
  if (!(c.total > 0)) warnings.push({ code: 'cycle_zero', severity: 'warn', text: 'The cycle time is zero: set the fill, pack and cooling times.' });
  if (onProgress) onProgress(1);
  return { cycle: c, warnings };
}
