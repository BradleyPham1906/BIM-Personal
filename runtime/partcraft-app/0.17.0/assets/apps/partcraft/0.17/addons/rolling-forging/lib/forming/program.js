/* SPDX-License-Identifier: Apache-2.0 */
/**
 * program.js - the neutral machine program `cadcraft-forge-program` v1: the source of truth for every exported machine file.
 *
 *   toProgram(result, job, meta) -> Program     meta = { part, material?, version }
 *   programCsv(program) -> text · programJson(program) -> text · readProgram(text) -> Program (checked)
 *   overLimits(program) -> [sentence] · assertSafe(program) throws · headerLines(program) -> [text] · clean(text, max)
 *
 * A program moves a press or a mill with hot metal, so: it carries its units and the entered machine limits (program.limits), every
 * writer and the reader re-check every pass and hit against them and refuse, and a value that cannot be checked counts as refused.
 * A pass's `turn` is relative to the pass before, so `a` accumulates it; `torque` is the drive torque of both rolls (2 x per roll).
 * Units in the program: mm, deg, degC, kN, kNm, kW, kJ, s, mm/s. Nothing here reads a clock.
 */
export const FORMAT = 'cadcraft-forge-program';
export const UNITS = { length: 'mm', angle: 'deg', temperature: 'degC', force: 'kN', energy: 'kJ', time: 's', speed: 'mm/s' };
export const STANDING = 'Results are predictions. A qualified person reviews the plan before metal is heated or a machine is run.';
export const REVIEW = 'DRY RUN AND REVIEW BEFORE USE. Not tested on any machine or control.';
export const CSV_COLUMNS = ['n', 'i', 'station', 'op', 'x', 'a', 'gap', 'groove', 'speed', 'force', 'torque', 'power', 'energy', 'blows', 'tempMin', 'tempTarget', 'soak', 'dwell', 'note'];
const NUMERIC = ['x', 'a', 'gap', 'speed', 'force', 'torque', 'power', 'energy', 'blows', 'tempMin', 'tempTarget', 'soak', 'dwell'];
const SIGNED = ['x', 'a', 'tempMin', 'tempTarget'];

/** Text that is safe inside a G-code comment or a CSV cell: one line, no comment or parameter characters. */
export function clean(v, max = 120) {
  return String(v ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').replace(/[()[\];%#<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}
const fin = (v) => typeof v === 'number' && Number.isFinite(v);
const r4 = (v) => (fin(v) ? Math.round(v * 1e4) / 1e4 + 0 : null);
const sc = (v, k) => (fin(v) ? r4(v * k) : v === undefined || v === null ? null : NaN);
const degC = (k) => (fin(k) ? r4(k - 273.15) : null);
const above = (v, lim) => v > lim * (1 + 1e-9) + 1e-4;

export function overLimits(program) {
  const out = [], L = program.limits || {}, P = L.press, M = L.mill;
  for (const s of program.steps || []) {
    const at = 'Step ' + s.n + ' (' + s.op + ')';
    for (const k of NUMERIC) if (s[k] !== null && s[k] !== undefined && (!fin(s[k]) || (!SIGNED.includes(k) && s[k] < 0))) out.push(at + ': ' + k + ' is not a usable number.');
    const need = (label, v, lim, unit) => {
      if (!fin(v)) out.push(at + ': the ' + label + ' is unknown, so it cannot be checked against the machine.');
      else if (above(v, lim)) out.push(at + ': ' + label + ' ' + v + ' ' + unit + ' exceeds the entered machine capacity of ' + lim + ' ' + unit + '.');
    };
    if (s.op === 'hit') {
      if (!P) { out.push(at + ': no press capacity was entered.'); continue; }
      if (!(s.gap > 0)) out.push(at + ': the die gap must be greater than zero.');
      if (P.kind !== 'hammer') {
        if (!(P.force > 0)) out.push(at + ': no press force capacity was entered.'); else need('force', s.force, P.force, 'kN');
      }
      if (P.kind === 'hammer' || P.kind === 'screw') {
        if (!(P.energy > 0)) out.push(at + ': no press energy capacity was entered.');
        else need('energy per blow', P.kind === 'hammer' && s.blows >= 1 && fin(s.energy) ? s.energy / s.blows : s.energy, P.energy, 'kJ');
        if (P.kind === 'hammer' && !(Number.isInteger(s.blows) && s.blows >= 1 && s.blows <= 200)) out.push(at + ': the number of blows must be from 1 to 200.');
      }
    }
    if (s.op === 'pass') {
      if (!M) { out.push(at + ': no mill capacity was entered.'); continue; }
      if (!(s.gap > 0)) out.push(at + ': the roll gap must be greater than zero.');
      if (!(M.force > 0)) out.push(at + ': no mill force capacity was entered.'); else need('roll force', s.force, M.force, 'kN');
      if (M.torque > 0) need('roll torque', s.torque, M.torque, 'kNm');
      if (M.power > 0) need('mill power', s.power, M.power, 'kW');
    }
  }
  return out;
}

export function assertSafe(program) {
  if (!program || program.format !== FORMAT || program.version !== 1) throw new Error('This is not a ' + FORMAT + ' version 1 program.');
  for (const [k, v] of Object.entries(UNITS)) if (!program.units || program.units[k] !== v) throw new Error('The program units must be ' + Object.values(UNITS).join(', ') + '.');
  if (!Array.isArray(program.steps)) throw new Error('The program has no steps.');
  if (!program.limits || typeof program.limits !== 'object') throw new Error('The program does not state the machine limits, so it cannot be checked.');
  const bad = overLimits(program);
  if (bad.length) throw new Error('Export refused. ' + bad.slice(0, 5).join(' ') + (bad.length > 5 ? ' And ' + (bad.length - 5) + ' more.' : ''));
}

export function toProgram(result, job, meta = {}) {
  if (!result || !Array.isArray(result.timeline) || !result.timeline.length) throw new Error('Plan the job first: there is no timeline.');
  if (result.stubs && result.stubs.length) throw new Error('Export refused: parts of this plan came from test stand-ins, not from the engines.');
  const heat = job.heat || {}, mach = (job.forging && job.forging.machine) || {}, mill = (job.rolling && job.rolling.mill) || {};
  const hasHit = result.timeline.some((s) => s.kind === 'hit'), hasPass = result.timeline.some((s) => s.kind === 'pass');
  const limits = {
    press: hasHit ? { kind: clean(mach.kind, 20), force: sc(mach.force, 1e-3), energy: sc(mach.energy, 1e-3), stroke: sc(mach.stroke, 1e3) } : null,
    mill: hasPass ? { force: sc(mill.maxForce, 1e-3), torque: sc(mill.maxTorque, 1e-3), power: sc(mill.maxPower, 1e-3) } : null,
  };
  const over = [];
  let turned = 0;
  const steps = result.timeline.map((s, n) => {
    if (s.kind === 'hit' || s.kind === 'pass') for (const [k, v] of Object.entries(s.check || {})) if (v === 'over') over.push('Step ' + (n + 1) + ' (' + s.kind + '): ' + k + ' is over the machine limit.');
    const g = s.groove && typeof s.groove === 'object' ? s.groove.kind : s.groove;
    const hot = s.kind === 'hit' || s.kind === 'pass';
    if (s.kind === 'pass' && fin(s.turn)) turned = (turned + s.turn) % 360;
    return {
      n: n + 1, i: s.i, station: s.station, op: s.kind,
      x: sc(s.x, 1e3), a: s.kind === 'pass' ? r4(turned) : sc(s.a, 1), gap: sc(s.gap, 1e3), groove: g ? clean(g, 24) : null, speed: sc(s.speed, 1e3),
      force: sc(s.force, 1e-3), torque: sc(s.torque, s.kind === 'pass' ? 2e-3 : 1e-3), power: sc(s.power, 1e-3), energy: sc(s.energy, 1e-3), blows: fin(s.blows) ? s.blows : null,
      tempMin: hot ? degC(heat.finishT) : null, tempTarget: hot || s.kind === 'heat' || s.kind === 'reheat' ? degC(heat.startT) : null,
      soak: fin(s.soak) ? r4(s.soak) : null, dwell: s.kind === 'heat' || s.kind === 'reheat' ? r4(s.dt) : null,
      note: clean([s.op, s.finishKind, s.note].filter(Boolean).join(' '), 160),
    };
  });
  if (over.length) throw new Error('Export refused. ' + over.slice(0, 5).join(' '));
  const b = (result.stock && result.stock.billet) || result.timeline[0].shape || {};
  const program = {
    format: FORMAT, version: 1, units: { ...UNITS },
    generator: 'World BIM Platform Rolling and Forging ' + clean(meta.version || '', 20),
    part: clean(meta.part || 'part', 80), material: clean(meta.material || (job.material && job.material.name) || '', 80),
    billet: { form: clean(b.kind, 12), a: sc(b.a, 1e3), b: sc(b.b, 1e3), length: sc(b.length, 1e3) },
    notice: REVIEW + ' ' + STANDING, limits,
    stations: [...new Set(steps.map((s) => s.station))].map((id) => ({ id, kind: id, name: id === 'press' ? 'Press: ' + (limits.press ? limits.press.kind : '') : id })),
    steps,
  };
  assertSafe(program);
  refuseImpossible(result);
  return program;
}

/** A plan with an error-level flag (the rolls will not bite, the piece buckles, the furnace cannot reach the temperature, ...) has no machine program. */
export function refuseImpossible(result) {
  const found = new Map();
  const add = (w, n) => { if (w && w.severity === 'error' && !found.has(w.code)) found.set(w.code, clean(w.text || w.code, 200) + (n ? ' (step ' + n + ')' : '')); };
  (result.timeline || []).forEach((s, k) => (s.warnings || []).forEach((w) => add(w, k + 1)));
  (result.warnings || []).forEach((w) => add(w, 0));
  const all = [...found.values()];
  if (all.length) throw new Error('Export refused. This plan cannot be done as set: ' + all.slice(0, 5).map((t) => (/[.)]$/.test(t) ? t : t + '.')).join(' ') + (all.length > 5 ? ' And ' + (all.length - 5) + ' more.' : ''));
}

export function headerLines(p) {
  const L = p.limits || {}, v = (x, u) => (fin(x) && x > 0 ? x + ' ' + u : 'not entered');
  const b = p.billet || {};
  const out = [
    'World BIM Platform forge program, format ' + FORMAT + ' version 1',
    REVIEW,
    STANDING,
    'Part: ' + clean(p.part, 80),
    'Material: ' + clean(p.material, 80) + ', typical values',
    'Billet: ' + clean(b.form, 12) + ' ' + b.a + ' x ' + b.b + ' x ' + b.length + ' mm',
    'Units: mm, deg, degC, kN, kNm, kW, kJ, s, mm/s',
  ];
  if (L.press) out.push('Press limits: ' + clean(L.press.kind, 20) + ', force ' + v(L.press.force, 'kN') + ', energy ' + v(L.press.energy, 'kJ') + ', stroke ' + v(L.press.stroke, 'mm'));
  if (L.mill) out.push('Mill limits: force ' + v(L.mill.force, 'kN') + ', torque ' + v(L.mill.torque, 'kNm') + ', power ' + v(L.mill.power, 'kW'));
  out.push('Generated by ' + clean(p.generator || 'World BIM Platform Rolling and Forging', 80));
  return out;
}

const csvCell = (v) => {
  if (v === null || v === undefined) return '';
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+([.,]\d+)?([eE][+-]?\d+)?$/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
export function programCsv(program) {
  assertSafe(program);
  const out = headerLines(program).map((l) => csvCell('# ' + l));
  out.push(CSV_COLUMNS.join(','));
  for (const s of program.steps) out.push(CSV_COLUMNS.map((c) => csvCell(s[c])).join(','));
  return out.join('\n') + '\n';
}
export function programJson(program) { assertSafe(program); return JSON.stringify(program, null, 1) + '\n'; }

export function readProgram(text) {
  if (typeof text !== 'string' || text.length > 5e6) throw new Error('The program file is too large or not text.');
  let p;
  try { p = JSON.parse(text); } catch { throw new Error('The program file is not valid JSON.'); }
  if (p && Array.isArray(p.steps)) {
    if (p.steps.length > 20000) throw new Error('The program has too many steps.');
    if (p.steps.some((s) => !s || typeof s !== 'object' || typeof s.op !== 'string' || typeof s.station !== 'string' || !Number.isInteger(s.n))) throw new Error('A program step is damaged.');
  }
  assertSafe(p);
  p.notice = REVIEW + ' ' + STANDING;
  return p;
}
