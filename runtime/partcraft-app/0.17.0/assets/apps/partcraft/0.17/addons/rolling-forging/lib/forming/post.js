/* SPDX-License-Identifier: Apache-2.0 */
/**
 * post.js - word-address G-code from a cadcraft-forge-program through data-driven dialects (ISO 6983 style as a carrier only).
 * No dialect is for a named control and none has run on a machine. Strike, blow, pass, reheat and temperature-wait codes are not
 * standardized: they are mapped, editable entries.
 *
 *   DIALECTS { generic, linuxcnc, pause } · readDialect(json | object) -> Dialect (throws a plain sentence)
 *   gcode(program, dialect | id, { dryRun, stations }) -> { text, ext, lines: [string] }
 *
 * Refuses (throws) any pass or hit over the entered capacity. A dry run writes no strike, blow, pass, reheat or temperature-wait code
 * and no die gap; handling moves and pauses stay.
 */
import { assertSafe, clean, headerLines } from './program.js';

const CODE_KEYS = ['move', 'rapid', 'dwell', 'strike', 'blow', 'pass', 'rollsOn', 'rollsOff', 'reheat', 'waitTemp', 'pause', 'end'];
const STRIKING = ['strike', 'blow', 'pass'];
const WORD_KEYS = ['x', 'a', 'gap', 'speed', 'temp', 'time', 'groove'];
const base = { lineNumbers: { on: false, step: 10 }, decimals: 2, comment: ['(', ')'], dryRunSkips: STRIKING };

export const DIALECTS = {
  generic: {
    ...base, id: 'generic', name: 'Generic word address with your own codes', ext: 'nc', lineNumbers: { on: true, step: 10 },
    header: ['G21', 'G90'], footer: [],
    words: { x: 'X', a: 'A', gap: 'Z', speed: 'F', temp: 'S', time: 'P', groove: 'T' },
    codes: { move: 'G1', rapid: 'G0', dwell: 'G4', strike: 'M101', blow: 'M102', pass: 'M103', rollsOn: 'M105', rollsOff: 'M106', reheat: 'M107', waitTemp: 'M104', pause: 'M0', end: 'M30' },
    waitTemp: { mode: 'code' },
  },
  linuxcnc: {
    ...base, id: 'linuxcnc', name: 'User M codes M101 to M107 with a wait on a digital input', ext: 'ngc',
    header: ['G21', 'G90'], footer: [],
    words: { x: 'X', a: 'A', gap: 'P', speed: 'Q', temp: 'P', time: 'P', groove: '' },
    codes: { move: 'G1', rapid: 'G0', dwell: 'G4', strike: 'M101', blow: 'M102', pass: 'M103', rollsOn: 'M105', rollsOff: 'M106', reheat: 'M107', waitTemp: 'M66', pause: 'M0', end: 'M2' },
    waitTemp: { mode: 'input', input: 0, timeout: 600, onTimeout: ['o{n} if [#5399 LT 0]', 'M0', 'o{n} endif'] },
  },
  pause: {
    ...base, id: 'pause', name: 'Manual stations: every step is a pause with its instruction', ext: 'nc',
    header: [], footer: [],
    words: { x: 'X', a: 'A', gap: 'Z', speed: 'F', temp: 'S', time: 'P', groove: 'T' },
    codes: { move: '', rapid: '', dwell: '', strike: '', blow: '', pass: '', rollsOn: '', rollsOff: '', reheat: '', waitTemp: '', pause: 'M0', end: 'M30' },
    waitTemp: { mode: 'pause' },
  },
};

const CODE_RE = /^[GM]\d{1,4}(\.\d)?( [A-FH-LP-Z]-?\d+(\.\d+)?)*$/;
const PLAIN_RE = /^(%|[A-MP-Z]-?\d+(\.\d+)?( [A-MP-Z]-?\d+(\.\d+)?)*)$/;
const TIMEOUT_RE = /^(o\{n\} (if \[#\d{1,5} (LT|GT|EQ|NE|LE|GE) -?\d+\]|endif)|M0|M1|M2|M30)$/;
const wordsOf = (line) => (String(line).match(/[A-Z]-?\d+(\.\d+)?/g) || []).map((w) => w[0] + Number(w.slice(1)));
const fail = (m) => { throw new Error('Dialect: ' + m); };

export function readDialect(json) {
  let d = json;
  if (typeof json === 'string') { if (json.length > 20000) fail('the text is too long.'); try { d = JSON.parse(json); } catch { fail('this is not valid JSON.'); } }
  if (!d || typeof d !== 'object' || Array.isArray(d)) fail('a dialect must be a JSON object.');
  if (typeof d.id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,30}$/.test(d.id)) fail('"id" must be lowercase letters, digits and hyphens.');
  const name = clean(d.name, 80) || fail('"name" is missing.');
  if (typeof d.ext !== 'string' || !/^[a-z0-9]{1,6}$/i.test(d.ext)) fail('"ext" must be 1 to 6 letters or digits.');
  if (!Array.isArray(d.comment) || !((d.comment[0] === '(' && d.comment[1] === ')') || (d.comment[0] === ';' && d.comment[1] === ''))) fail('"comment" must be ["(", ")"] or [";", ""].');
  const decimals = d.decimals ?? 2;
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 4) fail('"decimals" must be a whole number from 0 to 4.');
  const ln = d.lineNumbers || { on: false, step: 10 };
  if (!Number.isInteger(ln.step) || ln.step < 1 || ln.step > 100) fail('"lineNumbers.step" must be from 1 to 100.');
  const words = {}, codes = {};
  for (const k of WORD_KEYS) {
    const w = d.words && d.words[k];
    if (typeof w !== 'string' || !/^[A-FH-LP-Z]?$/.test(w)) fail('"words.' + k + '" must be one letter (not G, M, N or O) or empty.');
    words[k] = w;
  }
  if (!words.gap || !words.temp) fail('"words.gap" and "words.temp" cannot be empty.');
  if (words.gap === words.speed || words.gap === words.groove || (words.speed && words.speed === words.groove)) fail('gap, speed and groove need different letters.');
  if (words.x && words.x === words.a) fail('x and a need different letters.');
  for (const k of CODE_KEYS) {
    const c = d.codes && d.codes[k];
    if (typeof c !== 'string' || (c !== '' && !CODE_RE.test(c))) fail('"codes.' + k + '" must be a G or M code such as M101, or empty.');
    codes[k] = c;
  }
  const striking = new Set(STRIKING.flatMap((k) => wordsOf(codes[k]).slice(0, 1)));
  if ([...striking].some((w) => ['G0', 'G1', 'G4', 'M0', 'M2', 'M30', 'G20', 'G21', 'G90', 'G91'].includes(w))) fail('a strike, blow or pass code cannot be a motion, pause, end or units code.');
  const lines = {};
  for (const k of ['header', 'footer']) {
    const a = d[k] || [];
    if (!Array.isArray(a) || a.length > 40 || a.some((l) => typeof l !== 'string' || l.length > 80 || !PLAIN_RE.test(l))) fail('"' + k + '" must be a list of plain code lines such as "G21".');
    if (a.some((l) => wordsOf(l).some((w) => w === 'G20' || w === 'G91'))) fail('the program is in millimetres and absolute positions: G20 and G91 are not allowed.');
    lines[k] = a.slice();
  }
  for (const c of [...CODE_KEYS.filter((k) => !STRIKING.includes(k)).map((k) => codes[k]), ...lines.header, ...lines.footer]) {
    if (wordsOf(c).some((w) => striking.has(w))) fail('a strike, blow or pass code is also used elsewhere, so a dry run could not be safe.');
  }
  const wt = d.waitTemp || {};
  if (!['code', 'input', 'pause'].includes(wt.mode)) fail('"waitTemp.mode" must be code, input or pause.');
  const waitTemp = { mode: wt.mode };
  if (wt.mode === 'input') {
    if (!Number.isInteger(wt.input) || wt.input < 0 || wt.input > 63) fail('"waitTemp.input" must be a whole number from 0 to 63.');
    waitTemp.input = wt.input;
    waitTemp.timeout = Number.isFinite(wt.timeout) && wt.timeout > 0 && wt.timeout <= 100000 ? wt.timeout : 600;
    const ot = wt.onTimeout || ['M0'];
    if (!Array.isArray(ot) || ot.length > 6 || ot.some((l) => typeof l !== 'string' || !TIMEOUT_RE.test(l))) fail('"waitTemp.onTimeout" has a line that is not allowed.');
    if (!ot.some((l) => /^(M0|M1|M2|M30)$/.test(l))) fail('"waitTemp.onTimeout" must stop the program (M0, M1, M2 or M30).');
    waitTemp.onTimeout = ot.slice();
  }
  if (wt.mode === 'code' && !codes.waitTemp && (codes.strike || codes.blow || codes.pass)) fail('"codes.waitTemp" is needed with mode code.');
  return { id: d.id, name, ext: d.ext, lineNumbers: { on: !!ln.on, step: ln.step }, decimals, comment: d.comment.slice(), ...lines, words, codes, waitTemp, dryRunSkips: STRIKING.slice() };
}

export function gcode(program, dialect, { dryRun = false, stations = null } = {}) {
  assertSafe(program);
  const src = typeof dialect === 'string' ? DIALECTS[dialect] : dialect;
  if (!src) throw new Error('Dialect: there is no dialect called ' + clean(dialect, 40) + '.');
  const d = readDialect(src);
  const C = d.codes, W = d.words, manual = d.id === 'pause' || CODE_KEYS.every((k) => k === 'pause' || k === 'end' || !C[k]);
  const out = [];
  const com = (t) => out.push(d.comment[0] + clean(t, 200) + d.comment[1]);
  const val = (letter, v) => (letter && Number.isFinite(v) ? letter + (v.toFixed(d.decimals).replace(/^-(0(\.0+)?)$/, '$1')) : '');
  const line = (code, ...w) => { if (code) out.push([code, ...w].filter(Boolean).join(' ')); };
  const pause = () => line(C.pause);
  let n0 = 0;
  const gate = (s) => {
    com('Temperature gate: at least ' + s.tempMin + ' degC at the work before the next step');
    if (d.waitTemp.mode === 'pause') pause();
    else if (dryRun) return;
    else if (d.waitTemp.mode === 'code') line(C.waitTemp, val(W.temp, s.tempMin));
    else {
      com('Digital input ' + d.waitTemp.input + ' must be wired to go on when the work is hot enough');
      line(C.waitTemp, 'P' + d.waitTemp.input, 'L3', 'Q' + d.waitTemp.timeout);
      n0 += 100;
      for (const l of d.waitTemp.onTimeout) out.push(l.replace('{n}', n0));
    }
  };

  for (const h of headerLines(program)) com(h);
  com('Dialect: ' + d.name);
  if (dryRun) com('DRY RUN: no strike, blow or pass codes');
  out.push(...d.header);

  const want = stations && stations.length ? new Set(stations) : null;
  const rolls = !dryRun;
  let rolling = false, lastA = null, lastX = null;
  const rollsOff = () => { if (rolling) line(C.rollsOff); rolling = false; };
  const position = (s) => {
    const x = s.x !== null && s.x !== lastX ? val(W.x, s.x) : '', a = s.a !== null && s.a !== lastA ? val(W.a, s.a) : '';
    if (x || a) line(C.rapid, x, a);
    if (s.x !== null) lastX = s.x;
    if (s.a !== null) lastA = s.a;
  };
  for (const s of program.steps) {
    if (want && !want.has(s.station) && s.op !== 'heat' && s.op !== 'reheat') continue;
    if (s.op !== 'pass' && !(s.op === 'move' && s.station === 'mill')) rollsOff();
    com('Step ' + s.n + ' ' + s.station + ' ' + s.op + (s.note ? ': ' + s.note : ''));
    if (s.op === 'hit') {
      com('Die gap ' + s.gap + ' mm, force ' + (s.force ?? '-') + ' kN, energy ' + (s.energy ?? '-') + ' kJ' + (s.blows ? ', blows ' + s.blows : ''));
      if (!manual) position(s);
      gate(s);
      if (manual && d.waitTemp.mode !== 'pause') pause();
      else if (!manual && !dryRun) {
        const hammer = program.limits.press.kind === 'hammer';
        if (hammer) {
          if (!C.blow) throw new Error('Dialect: it has no blow code, which a hammer needs.');
          for (let i = 0; i < s.blows; i++) line(C.blow, val(W.gap, s.gap));
        } else {
          if (!C.strike) throw new Error('Dialect: it has no strike code.');
          line(C.strike, val(W.gap, s.gap), val(W.speed, s.speed));
        }
      }
    } else if (s.op === 'pass') {
      com('Roll gap ' + s.gap + ' mm' + (s.groove ? ', groove ' + s.groove : '') + ', force ' + s.force + ' kN');
      if (!manual) { position(s); if (rolls && !rolling) { line(C.rollsOn); rolling = true; } }
      gate(s);
      if (manual && d.waitTemp.mode !== 'pause') pause();
      else if (!manual && !dryRun) {
        if (!C.pass) throw new Error('Dialect: it has no pass code.');
        const groove = s.groove ? val(W.groove, grooveNo(program, s.groove)) : '';
        line(C.pass, val(W.gap, s.gap), groove, val(W.speed, s.speed));
      }
    } else if (s.op === 'heat' || s.op === 'reheat') {
      com('Heat to ' + s.tempTarget + ' degC, about ' + Math.round(s.dwell || 0) + ' s including soak ' + Math.round(s.soak || 0) + ' s');
      if (!manual && !dryRun) line(C.reheat, val(W.temp, s.tempTarget), W.time !== W.temp ? val(W.time, s.dwell) : '');
      com('Return the work to the station, then start');
      pause();
    } else if (s.op === 'move' || s.op === 'turn') {
      if (manual) pause(); else position(s);
    } else {
      pause();
    }
  }
  rollsOff();
  out.push(...d.footer);
  line(C.end);

  let k = 0;
  const lines = out.map((l) => (d.lineNumbers.on && /^[A-MP-Z]-?\d/.test(l) ? 'N' + (k += d.lineNumbers.step) + ' ' + l : l));
  return { text: lines.join('\n') + '\n', ext: d.ext, lines };
}

function grooveNo(program, name) {
  const all = [...new Set(program.steps.map((s) => s.groove).filter(Boolean))];
  return all.indexOf(name) + 1;
}
