/* SPDX-License-Identifier: Apache-2.0 */
/**
 * eng-panel.js — the engineering sections of the Intersections panel: grading, design checks, turning vehicles, sight triangles, quantities.
 * engineering(o) → [nodes]   o = { ctx, cur, def, look (panel look()), el, sec, field, pickSel, btn, on (definition changed), render, say }
 * `[data-ixa]` grading, runchecks, checkscsv, runsweep, addsweep, addsight, runq, qcsv, addpoint, droppoint; `[data-ixa-check-row]`,
 * `[data-ixa-sweep]`, `[data-ixa-sight]`, `[data-ixa-q]`. Results are dropped when the intersection changes (stamp).
 */
import { MODES, gradingOf, pointPlace, MAX_POINTS } from './grading.js';
import { runChecks } from './checks.js';
import { movements, pathOf, clearance } from './sweep.js';
import { sightOf, triangles } from './sight.js';
import { quantities, csv } from './quantities.js';

const NS = 'http://www.w3.org/2000/svg';
const sv = (n, a = {}) => { const e = document.createElementNS(NS, n); for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v)); return e; };
const round = (v, d = 2) => Number(v.toFixed(d));
const OWN = { car: 'car', rigid: 'su', bus: 'bus', semi: 'semi' };   // def.vehicle → the app's vehicle

function plan(ring, lines, label, cls) {
  if (!ring?.length) return '';
  const all = [...ring, ...lines.flat()], xs = all.map((p) => p.x), ys = all.map((p) => p.y), x0 = Math.min(...xs), y1 = Math.max(...ys), size = Math.max(Math.max(...xs) - x0, y1 - Math.min(...ys), 1e-6), pad = size * 0.04;
  const pts = (L) => L.map((p) => p.x.toFixed(2) + ',' + (-p.y).toFixed(2)).join(' ');
  const svg = sv('svg', { viewBox: [x0 - pad, -(y1 + pad), Math.max(...xs) - x0 + 2 * pad, y1 - Math.min(...ys) + 2 * pad].join(' '), class: 'ixa-pic', role: 'img', 'aria-label': label });
  svg.append(sv('polygon', { points: pts(ring), class: 'ixa-pave' }), sv('polygon', { points: pts(ring), class: 'ixa-l', 'stroke-width': size / 300 }));
  for (const L of lines) svg.append(sv('polyline', { points: pts(L), class: 'ixa-l ' + cls, 'stroke-width': size / 260 }));
  return svg;
}
function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv' })); a.download = name.replace(/[^\p{L}\p{N} _.-]+/gu, '_'); document.body.append(a); a.click(); a.remove();
}

export function engineering(o) {
  const { ctx, cur, def, look, el, sec, field, pickSel, btn, on, render, say } = o, { civil, t } = ctx;
  if (!look.real || !look.ok || !look.trial?.value?.approaches) return [el('p', { className: 'ixa-note', 'data-ixa-eng': 'none' }, t('eng.need'))];
  const v = look.trial.value, k = civil.metersPerUnit(), U = civil.units(), u = (m) => m / k;
  v.zones = v.zones.map((z) => ({ ...z, radiusU: u(z.radius) }));
  const pack = ctx.packs.find((p) => p.id === def.pack?.id) || ctx.packs[0];
  const stamp = JSON.stringify([cur.id, def, pack, civil.corridors().find((x) => x.id === cur.id)?.changed, look.trial.lines]);
  if (cur.eng?.stamp !== stamp) cur.eng = { stamp, move: cur.eng?.move || '', veh: cur.eng?.veh || '' };
  const E = cur.eng, note = (key, vars, attrs = {}) => el('p', { className: 'ixa-note', ...attrs }, t(key, vars));
  const disclaimer = () => note('disclaimer');
  const len = (m, d = 2) => round(u(m), d) + ' ' + U;
  const num = (label, value, set, data) => {
    const n = el('input', { type: 'text', inputMode: 'decimal', value: value === null ? '' : String(round(value, 3)), 'data-ixa-field': data });
    n.addEventListener('change', () => { const text = String(n.value).trim().replace(',', '.'), x = Number(text); if (text && !Number.isFinite(x)) { n.setAttribute('aria-invalid', 'true'); say(t('err.number', { what: label })); return; } set(text ? x : null); on(); });
    return field(label, n);
  };
  const analysis = () => (E.analysis ||= cur.id ? civil.analysis(cur.id) : null);
  const made = () => !!(cur.id && analysis());

  // ---------------------------------------------------------------- grading
  function grading() {
    const G = gradingOf(def), set = (patch) => { def.grading = { ...G, ...patch }; };
    const kids = [field(t('grade.mode'), pickSel(G.mode, MODES.map((m) => [m, t('grade.' + m)]), (m) => { set({ mode: m }); on(); }, 'grading')), note('grade.' + G.mode + '.note')];
    if (v.plan) kids.push(note('grade.noprofile'));
    if (G.mode !== 'all') kids.push(num(t('grade.blend') + ' (' + U + ')', u(G.blend), (x) => set({ blend: x > 0 ? x * k : undefined }), 'grading.blend'));
    if (G.mode === 'points') {
      const place = (q) => pointPlace({ line: civil.line }, v.approaches, q, u);
      G.points.forEach((q, i) => {
        const up = (patch) => set({ points: G.points.map((p, j) => (j === i ? { ...p, ...patch } : p)) });
        const P = place(q);
        kids.push(el('div', { className: 'ixa-grid ixa-zone-row', 'data-ixa-point': String(i) }, el('strong', {}, t('grade.point', { n: i + 1 }) + (P ? ': ' + t('grade.now', { z: round(P.z) + ' ' + U }) : '')),
          field(t('grade.leg'), pickSel(q.leg, v.approaches.map((a) => [a.key, a.key]), (x) => { up({ leg: x }); on(); }, 'pointleg' + i)),
          num(t('grade.d') + ' (' + U + ')', u(q.d), (x) => up({ d: Math.max(0, x || 0) * k }), 'point.' + i + '.d'),
          num(t('grade.off') + ' (' + U + ')', u(q.off), (x) => up({ off: (x || 0) * k }), 'point.' + i + '.off'),
          num(t('grade.z') + ' (' + U + ')', u(q.z), (x) => up({ z: (x || 0) * k }), 'point.' + i + '.z'),
          btn(t('grade.drop'), () => { set({ points: G.points.filter((_, j) => j !== i) }); on(); }, 'droppoint' + i, ' btn-danger')));
      });
      if (G.points.length < MAX_POINTS) kids.push(el('div', { className: 'ixa-row' }, btn(t('grade.add'), () => {
        const q = { leg: v.approaches[0].key, d: 0, off: 0, z: 0 }, P = place(q);
        if (!P) { say(t('grade.noprofile')); return; }
        set({ points: [...G.points, { ...q, z: P.z * k }] }); on();
      }, 'addpoint')));
    }
    return sec('grading', t('grade.title'), ...kids, disclaimer());
  }

  // ---------------------------------------------------------------- turning vehicles
  const fleet = () => [...civil.vehicles().map((q) => ({ id: q.key, name: q.name, v: q, placeholder: true })),
    ...(pack.vehicles || []).map((q, i) => { const s = (q.unit === 'ft' ? 0.3048 : 1) / k, m = (x) => x * s; return { id: 'pack' + i, name: q.name, placeholder: false, v: { ...q, width: m(q.width), front: m(q.front), wheelbase: m(q.wheelbase), rear: m(q.rear), track: m(q.track), trailers: (q.trailers || []).map((r) => ({ ...r, hitch: m(r.hitch), wheelbase: m(r.wheelbase), front: m(r.front), rear: m(r.rear), width: m(r.width), track: m(r.track) })) } }; })];
  const vehicleOf = () => fleet().find((q) => q.id === (E.veh || OWN[def.vehicle])) || null;
  function drive(vehicle, move, ring) {
    const path = pathOf(v, move, vehicle.v, 0), swept = civil.sweep(vehicle.v, path);
    if (!swept) return null;
    return { move, vehicle: vehicle.name, spec: vehicle.v, placeholder: vehicle.placeholder, path, loops: swept.loops, result: { ...clearance(v, move, ring, swept), stuck: swept.problems.some((p) => p.kind === 'steer' || p.kind === 'articulation') } };
  }
  function sweeps() {
    const veh = vehicleOf(), A = analysis();
    if (v.own || !veh || !A?.ring) return [];
    const list = movements(v).filter((m) => !E.move || m.id === E.move);
    return list.map((m) => drive(veh, m, A.ring)).filter(Boolean);
  }
  function turning() {
    const moves = movements(v), kids = [
      field(t('sweep.vehicle'), pickSel(vehicleOf()?.id || '', [['', t('choose')], ...fleet().map((q) => [q.id, q.name])], (x) => { E.veh = x; E.sweeps = null; E.checks = null; render(); }, 'sweepveh')),
      field(t('sweep.move'), pickSel(E.move, [['', t('sweep.all')], ...moves.map((m) => [m.id, t('turn.' + m.turn, { from: m.from, to: m.to })])], (x) => { E.move = x; E.sweeps = null; E.checks = null; render(); }, 'sweepmove')),
      note('sweep.note')];
    if (!made()) kids.push(note('eng.create'));
    else kids.push(el('div', { className: 'ixa-row' }, btn(t('sweep.run'), () => { if (!vehicleOf()) { say(t('sweep.pick')); return; } E.sweeps = sweeps(); E.checks = null; render(); }, 'runsweep')));
    if (E.sweeps) {
      kids.push(plan(analysis().ring, E.sweeps.flatMap((s) => s.loops.map((L) => [...L, L[0]])), t('sweep.title'), 'ixa-turn'));
      for (const s of E.sweeps) {
        const r = s.result, bad = r.stuck || r.wheels === null || r.wheels < 0;
        kids.push(el('div', { className: 'ixa-result', 'data-ixa-sweep': s.move.id }, el('p', { className: bad ? 'ixa-err' : 'ixa-note' },
          t('turn.' + s.move.turn, { from: s.move.from, to: s.move.to }) + ': ' + (r.wheels === null ? t('status.nc') : t('sweep.result', { wheels: round(r.wheels) + ' ' + U, body: round(r.body ?? 0) + ' ' + U })) + (r.over > u(0.05) ? ' ' + t('sweep.over', { d: round(r.over) + ' ' + U }) : '') + (r.stuck ? ' ' + t('why.stuck') : '')),
          btn(t('sweep.add'), () => { const name = def.name + ' ' + s.move.id + ' ' + s.vehicle; if (civil.addSwept(t('undo.sweep', { name }), name, s.spec, s.path)) say(t('sweep.added', { name })); }, 'addsweep' + s.move.id)));
      }
    }
    return sec('sweep', t('sweep.title'), ...kids, disclaimer());
  }

  // ---------------------------------------------------------------- sight triangles
  const speedUnit = U === 'm' ? 1 / 3.6 : 0.44704;   // km/h or mph → m/s
  const tris = () => (v.own ? [] : triangles(v, sightOf(def, pack), u, civil));
  function sight() {
    const S = sightOf(def, pack), set = (key, value) => { def.sight = { ...(def.sight || {}), [key]: value }; };
    const kids = [el('div', { className: 'ixa-grid' },
      num(t('sight.speed') + ' (' + t(U === 'm' ? 'sight.kmh' : 'sight.mph') + ')', S.speed === null ? null : S.speed / speedUnit, (x) => set('speed', x > 0 ? x * speedUnit : null), 'sight.speed'),
      ...(S.distances ? [] : [num(t('sight.gap'), S.gap, (x) => set('gap', x), 'sight.gap')]),
      num(t('sight.setback') + ' (' + U + ')', u(S.setback), (x) => set('setback', x > 0 ? x * k : null), 'sight.setback'),
      num(t('sight.eye') + ' (' + U + ')', u(S.eye), (x) => set('eye', x > 0 ? x * k : null), 'sight.eye'),
      num(t('sight.object') + ' (' + U + ')', u(S.object), (x) => set('object', x > 0 ? x * k : null), 'sight.object')),
      note(S.distances ? 'sight.note.table' : 'sight.note'), el('p', { className: 'ixa-note', 'data-ixa-sightsource': '' }, S.source || t('sight.illustrative'))];
    const T = tris();
    if (!S.speed) kids.push(note('why.nospeed'));
    else if (!T.length) kids.push(note('sight.none'));
    else {
      kids.push(plan(look.trial.edge, T.map((q) => [...q.pts, q.pts[0]]), t('sight.title'), 'ixa-turn'));
      for (const q of T) kids.push(el('p', { className: q.blocked ? 'ixa-err' : 'ixa-note', 'data-ixa-sight': q.id }, t('sight.row', { leg: q.leg, look: t('sight.' + q.look), toward: q.toward, d: round(q.distance) + ' ' + U }) + ' ' +
        t(q.blocked ? 'why.blocked' : q.short ? 'why.short' : q.blocked === null ? 'why.noground' : 'why.groundonly')));
      kids.push(el('div', { className: 'ixa-row' }, btn(t('sight.add'), () => { const ids = civil.addLines(t('undo.sight', { name: def.name }), T.map((q) => ({ name: t('sight.line', { name: def.name, leg: q.leg, toward: q.toward }), pts: q.pts, closed: true }))); say(t('sight.added', { n: ids.length })); }, 'addsight')));
    }
    return sec('sight', t('sight.title'), ...kids, disclaimer());
  }

  // ---------------------------------------------------------------- design checks
  function check() {
    const x = civil.corridors().find((q) => q.id === cur.id);
    const S = sightOf(def, pack);
    return runChecks({ def, value: v, analysis: analysis(), pack, k, unit: U, elevation: (line, sta) => civil.line(line)?.elevationAt(sta) ?? null,
      sweeps: E.sweeps || sweeps(), sight: tris(), sightSource: S.source || t('sight.illustrative'), stale: ctx.stale.get(cur.id) || (x?.changed ? ' ' : '') });
  }
  const shown = (c, val) => (val === null || val === undefined ? '' : c.kind === 'len' ? len(val) : c.kind === 'deg' ? round(val, 1) + '°' : c.kind === 'pct' ? round(val) + '%' : String(val));
  const limit = (c) => (!c.limit ? '' : [c.limit.min !== undefined && Number.isFinite(c.limit.min) ? t('ck.min', { v: shown(c, c.limit.min) }) : '', c.limit.max !== undefined && Number.isFinite(c.limit.max) ? t('ck.max', { v: shown(c, c.limit.max) }) : ''].filter(Boolean).join(', '));
  const whyText = (c) => (c.why ? t(c.why) : '') + (c.detail ? ' ' + c.detail : '');
  const srcText = (c) => (c.source === 'drawing' ? t('ck.fromdrawing') : c.source) + (c.level ? ' (' + t('level.' + c.level) + ')' : '') + (c.applies ? ' ' + t('ck.applies', { what: c.applies }) : '');
  function checks() {
    if (!made()) return sec('checks', t('ck.title'), note('eng.create'), disclaimer());
    const kids = [el('div', { className: 'ixa-row' }, btn(t('ck.run'), () => { E.analysis = null; E.checks = check(); render(); }, 'runchecks'))];
    if (E.checks) {
      const n = (s) => E.checks.filter((c) => c.status === s).length;
      kids.push(el('p', { className: 'ixa-note', 'data-ixa-summary': '' }, t('ck.summary', { pass: n('pass'), warn: n('warn'), fail: n('fail'), nc: n('nc') })));
      kids.push(el('ul', { className: 'ixa-checks' }, ...E.checks.map((c) => el('li', { 'data-ixa-check-row': c.id, 'data-status': c.status },
        el('strong', { className: 'ixa-st ixa-st-' + c.status }, t('status.' + c.status)), ' ', t(c.what) + ' — ' + c.element,
        el('div', { className: 'ixa-note' }, [shown(c, c.value), limit(c)].filter(Boolean).join('; ') + (whyText(c) ? ' ' + whyText(c) : '')),
        c.source ? el('div', { className: 'ixa-note ixa-src' }, t('ck.source', { source: srcText(c) })) : ''))));
      kids.push(el('div', { className: 'ixa-row' }, btn(t('ck.csv'), () => download(def.name + ' checks.csv', csv([[t('ck.col.check'), t('ck.col.element'), t('ck.col.status'), t('ck.col.value'), t('ck.col.limit'), t('ck.col.source'), t('ck.col.note')],
        ...E.checks.map((c) => [t(c.what), c.element, t('status.' + c.status), shown(c, c.value), limit(c), c.source ? srcText(c) : '', whyText(c)]), [t('disclaimer')]])), 'checkscsv')));
    }
    return sec('checks', t('ck.title'), ...kids, disclaimer());
  }

  // ---------------------------------------------------------------- quantities
  function amounts() {
    if (!made()) return sec('quant', t('q.title'), note('eng.create'));
    const kids = [el('div', { className: 'ixa-row' }, btn(t('q.run'), () => { E.analysis = null; E.q = quantities(analysis(), v); render(); }, 'runq'))];
    if (E.q) {
      const unit = (d) => U + (d === 2 ? '²' : d === 3 ? '³' : ''), name = (r) => t(r.key) + (r.name ? ': ' + r.name : '');
      kids.push(el('table', { className: 'ixa-table' }, el('tbody', {}, ...E.q.map((r) => el('tr', { 'data-ixa-q': r.key }, el('th', { scope: 'row' }, name(r)), el('td', {}, round(r.value, 2) + ' ' + unit(r.dim)))))));
      if (!E.q.some((r) => r.key === 'q.layer')) kids.push(note('q.nolayers'));
      if (!E.q.some((r) => r.key === 'q.cut' || r.key === 'q.fill')) kids.push(note('q.noearth'));
      kids.push(note('q.note'), el('div', { className: 'ixa-row' }, btn(t('q.csv'), () => download(def.name + ' quantities.csv', csv([[t('q.col.item'), t('q.col.value'), t('q.col.unit')], ...E.q.map((r) => [name(r), round(r.value, 3), unit(r.dim)]), [t('disclaimer')]])), 'qcsv')));
    }
    return sec('quant', t('q.title'), ...kids);
  }

  if (v.own) return [note('eng.own', {}, { 'data-ixa-eng': 'own' }), checks(), amounts()];   // a type with its own drawing: no grading modes, swept paths or sight triangles yet
  return [grading(), checks(), turning(), sight(), amounts()];
}
