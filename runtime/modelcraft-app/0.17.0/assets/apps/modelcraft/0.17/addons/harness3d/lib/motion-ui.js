/* SPDX-License-Identifier: Apache-2.0 */
/**
 * motion-ui.js — the panel's part for cables on moving parts (0.14 MW.433): the route check along a motion study (table, chart of length over the
 * motion, the cut length), and the list of held connectors and clips. Only where the host has moving joints (host.joints). The maths is motion.js.
 *
 * motionUI(c) → { fold(open), heldRows(), cut() → Map(bundle key → cut length) or null when there is no current check, cancel() }
 * c = { host, t(key, vars), state() → the panel's state, save(), say(text, bad), draw(), routeAt(pose) → { result, tris, clips } }
 */
import * as M from './motion.js';
import { el, fold, field, grid, table, note, button, sv } from './ui.js';

const f1 = (v) => (Number.isFinite(v) ? String(Math.round(v * 10) / 10) : '–');
export const MAX_STEPS = 200;

export function motionUI(c) {
  const { host, t } = c;
  let running = null;   // { i, n, stop }
  const unitOf = (joint, key) => (host.joints().find((j) => j.id === joint)?.values.find((v) => v.key === key)?.unit === 'deg' ? '°' : ' mm');
  const nameOf = (id) => host.parts().find((p) => p.id === id)?.name || id;

  /** What the check was made of; positions held on parts count by their place in the part, so a moved joint does not make it old. */
  function signature(spec) {
    const s = c.state();
    const row = (r) => (r.on ? [r.id, r.on, r.lx, r.ly, r.lz, r.size || 0, r.bundle || ''] : [r.id, r.x, r.y, r.z, r.size || 0, r.bundle || '']);
    const text = JSON.stringify([spec.joint, spec.key, spec.from, spec.to, spec.steps, s.connectors.map(row), s.via.map(row), s.wires.map((w) => [w.id, w.from, w.to, w.od, w.mm2]), s.routes, s.boxes, s.options, s.open ? s.openCell : -1]);
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return String(h >>> 0) + ':' + text.length;
  }

  function spec() {
    const s = c.state(), joints = host.joints();
    if (!joints.length) return null;
    const m = s.motion && joints.some((j) => j.id === s.motion.joint) ? s.motion : null;
    if (m) return m;
    const st = host.studies()[0];
    if (st) return { study: st.name || '1', joint: st.joint, key: st.key, from: st.from, to: st.to, steps: Math.min(MAX_STEPS, st.steps || 12) };
    const j = joints[0], v = j.values[0];
    return { study: '', joint: j.id, key: v.key, from: v.min ?? 0, to: v.max ?? (v.unit === 'deg' ? 90 : 100), steps: 12 };
  }
  const setSpec = (patch) => { c.state().motion = { ...spec(), ...patch }; c.save(); c.draw(); };

  async function run() {
    if (running) return;
    const sp = spec();
    if (!sp) return;
    const steps = Math.max(1, Math.min(MAX_STEPS, Math.round(Number(sp.steps) || 12)));
    const values = Array.from({ length: steps + 1 }, (_, i) => (i === steps ? Number(sp.to) : Number(sp.from) + ((Number(sp.to) - Number(sp.from)) * i) / steps));
    const job = running = { i: 0, n: values.length, stop: false };
    c.draw();
    try {
      const poses = host.posesAt(sp.joint, sp.key, values).map((p) => new Map(p.map((x) => [x.id, x.world])));
      const out = [];
      const o = c.state().options;
      for (let i = 0; i < values.length; i++) {
        await new Promise((r) => setTimeout(r, 0));
        if (job.stop) { c.say(t('mo.cancelled')); return; }
        job.i = i + 1;
        const bar = document.querySelector('[data-ecp-mo-progress]');
        if (bar) { bar.value = job.i; bar.nextSibling.textContent = ' ' + t('mo.progress', { i: job.i, n: job.n }); }
        const at = c.routeAt(poses[i]);
        out.push({ value: values[i], bundles: M.stepStats(at.result, at.tris, { bendFactor: o.bendFactor, clearance: o.clearance, clips: at.clips }) });
      }
      c.state().check = { sig: signature(sp), spec: sp, steps: out };
      c.save(); c.keep?.();
      const bad = summary().reduce((n, b) => n + b.failed.length, 0);
      c.say(bad ? t('mo.done_bad', { n: values.length, bad }) : t('mo.done', { n: values.length }), !!bad);
    } catch (e) {
      c.say(String((e && e.message) || e), true);
    } finally {
      running = null;
      c.draw();
    }
  }

  const summary = () => { const k = c.state().check; return k && Array.isArray(k.steps) ? M.summarize(k.steps, c.state().options) : []; };
  const current = () => { const k = c.state().check; return !!k && !!k.spec && k.sig === signature(k.spec); };
  const go = (i) => {
    const k = c.state().check, row = k?.steps?.[i];
    if (!row) return;
    try { host.goTo(k.spec.joint, k.spec.key, row.value); c.say(t('mo.at', { step: i + 1, value: f1(row.value) + unitOf(k.spec.joint, k.spec.key) })); }
    catch (e) { c.say(String((e && e.message) || e), true); }
  };
  const stepButton = (i, text, bad = false) => { const b = button(text, () => go(i), { data: 'mo.step' }); b.setAttribute('data-ecp-step', String(i)); if (bad) { b.style.color = '#b91c1c'; b.style.borderColor = '#b91c1c'; b.setAttribute('data-ecp-bad', ''); } return b; };

  function chart(list, k) {
    const all = k.steps.flatMap((s) => s.bundles.map((b) => b.length)).filter(Number.isFinite);
    if (!all.length) return null;
    const lo = Math.min(...all), hi = Math.max(...all), span = hi - lo || 1, W = 320, H = 150, L = 46, B = 22, n = k.steps.length;
    const x = (i) => L + (n < 2 ? 0 : (i / (n - 1)) * (W - L - 8)), y = (v) => 8 + (1 - (v - lo) / span) * (H - 8 - B);
    const g = sv('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', role: 'img', 'aria-label': t('mo.chart'), 'data-ecp-mo-chart': '' });
    g.style.background = '#fff';
    g.append(sv('path', { d: `M${L} 8V${H - B}H${W - 8}`, fill: 'none', stroke: '#64748b' }),
      sv('text', { x: 2, y: 14, 'font-size': 9, fill: '#111' }, f1(hi)), sv('text', { x: 2, y: H - B, 'font-size': 9, fill: '#111' }, f1(lo)),
      sv('text', { x: L, y: H - 8, 'font-size': 9, fill: '#111' }, f1(k.steps[0].value) + unitOf(k.spec.joint, k.spec.key)),
      sv('text', { x: W - 8, y: H - 8, 'font-size': 9, fill: '#111', 'text-anchor': 'end' }, f1(k.steps[n - 1].value) + unitOf(k.spec.joint, k.spec.key)));
    const colors = ['#c2410c', '#1f6fd0', '#2e9a48', '#7d4bc2', '#b45309', '#0e7490'];
    list.forEach((b, bi) => {
      const pts = k.steps.map((s, i) => [i, s.bundles.find((q) => q.key === b.key)?.length]).filter((p) => Number.isFinite(p[1]));
      g.append(sv('polyline', { points: pts.map(([i, v]) => x(i) + ',' + y(v)).join(' '), fill: 'none', stroke: colors[bi % colors.length], 'stroke-width': 1.5 }));
      const bad = new Set(b.failed.map((f) => f.step));
      for (const [i, v] of pts) {
        const dot = sv('circle', { cx: x(i), cy: y(v), r: bad.has(i) ? 4 : 3, fill: bad.has(i) ? '#dc2626' : colors[bi % colors.length], tabindex: 0, 'data-ecp-dot': i });
        dot.style.cursor = 'pointer';
        dot.addEventListener('click', () => go(i));
        dot.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(i); });
        dot.append(sv('title', {}, b.key.replace('|', ' - ') + ': ' + f1(v) + ' mm'));
        g.append(dot);
      }
    });
    return g;
  }

  function results() {
    const k = c.state().check;
    if (!k || !k.spec) return [note(t('mo.none'))];
    const list = summary(), unit = unitOf(k.spec.joint, k.spec.key);
    const at = (r) => (r ? stepButton(r.step, t('mo.stepat', { step: r.step + 1, value: f1(r.value) + unit })) : '');
    return [
      current() ? null : note(t('mo.old'), 'warn'),
      ...list.map((b) => {
        const tight = b.bend && b.bend.v < b.min - 1e-9;
        return el('div', { 'data-ecp-mo-bundle': b.key }, el('h4', {}, b.key.replace('|', ' - ')),
          table([
            [t('mo.longest'), b.longest ? f1(b.longest.v) + ' mm' : '–', at(b.longest)],
            [t('mo.shortest'), b.shortest ? f1(b.shortest.v) + ' mm' : '–', at(b.shortest)],
            { cls: tight ? 'ecp-err' : '', cells: [t('mo.bend'), b.bend ? t('mo.bendof', { r: f1(b.bend.v), min: f1(b.min) }) : t('mo.straight'), at(b.bend)] },
            [t('mo.gap'), b.gap ? f1(b.gap.v) + ' mm' : '–', at(b.gap)],
            [t('mo.cut'), b.cut === null ? '–' : Math.round(b.cut) + ' mm', ''],
            [t('mo.slack'), b.slack === null ? '–' : f1(b.slack) + ' mm', ''],
          ], [t('rep.item'), t('rep.value'), t('mo.step')]),
          b.failed.length ? el('div', { className: 'ecp-row', 'data-ecp-mo-failed': String(b.failed.length) }, el('span', { className: 'ecp-err' }, t('mo.failed')),
            ...b.failed.slice(0, 40).map((f) => stepButton(f.step, t('mo.fail.' + f.why, { step: f.step + 1, value: f1(f.value) + unit }), true))) : el('p', { className: 'ecp-note ecp-ok' }, t('mo.allfit')));
      }),
      chart(list, k),
      el('div', { className: 'ecp-row' }, button(t('mo.back'), () => { host.goBack(); c.say(t('mo.backsaid')); }, { icon: 'arrow-counterclockwise', data: 'mo.back' })),
    ];
  }

  /** The held connectors and clips, with what each is on. */
  function heldRows() {
    const s = c.state(), rows = [...s.connectors, ...s.via].filter((r) => r.on);
    return rows.map((r) => el('div', { className: 'ecp-row', 'data-ecp-held': r.id }, el('span', {}, t('mo.heldon', { id: r.id, part: nameOf(r.on) })),
      button(t('mo.release'), () => { M.release(r); c.save(); c.keep?.(); c.draw(); }, { icon: 'x-circle', data: 'mo.release' })));
  }

  function panel(open) {
    const joints = host.joints(), sp = spec();
    if (!sp) return fold('motion', t('sec.motion'), open, note(t('mo.nojoint')));
    const studies = host.studies(), j = joints.find((x) => x.id === sp.joint) || joints[0];
    const num = (key, name, unit) => field({ label: t(name), unit, value: sp[key], data: 'mo.' + key, onchange: (v) => { if (v !== '') setSpec({ [key]: v, study: '' }); } });
    const unit = unitOf(sp.joint, sp.key).trim();
    return fold('motion', t('sec.motion'), open, note(t('mo.intro')),
      grid(
        studies.length ? field({ label: t('mo.study'), type: 'select', value: sp.study || '', data: 'mo.study', options: [['', t('mo.own')], ...studies.map((q, i) => [q.name || String(i + 1), q.name || t('mo.studyn', { n: i + 1 })])],
          onchange: (v) => { const i = studies.findIndex((q, n) => (q.name || String(n + 1)) === v); if (i < 0) setSpec({ study: '' }); else { const q = studies[i]; setSpec({ study: v, joint: q.joint, key: q.key, from: q.from, to: q.to, steps: Math.min(MAX_STEPS, q.steps || 12) }); } } }) : null,
        field({ label: t('mo.joint'), type: 'select', value: sp.joint + ' ' + sp.key, data: 'mo.joint', options: joints.flatMap((q) => q.values.map((v) => [q.id + ' ' + v.key, q.values.length > 1 ? q.name + ' · ' + v.key : q.name])),
          onchange: (v) => { const [joint, key] = v.split(' '); const q = joints.find((x) => x.id === joint).values.find((x) => x.key === key); setSpec({ study: '', joint, key, from: q.min ?? 0, to: q.max ?? (q.unit === 'deg' ? 90 : 100) }); } }),
        num('from', 'mo.from', unit), num('to', 'mo.to', unit), num('steps', 'mo.steps', '')),
      j ? null : note(t('mo.nojoint')),
      el('div', { className: 'ecp-row' }, button(t('mo.run'), run, { icon: 'play', data: 'mo.run' }),
        running ? button(t('mo.cancel'), () => { running.stop = true; }, { icon: 'x-circle', data: 'mo.cancel' }) : null),
      running ? el('div', {}, el('progress', { max: running.n, value: running.i, 'data-ecp-mo-progress': '' }), el('span', {}, ' ' + t('mo.progress', { i: running.i, n: running.n }))) : null,
      el('div', { 'data-ecp-out': 'motion' }, ...results()));
  }

  return {
    fold: panel, heldRows,
    cut: () => (current() ? new Map(summary().filter((b) => b.cut !== null).map((b) => [b.key, b.cut])) : null),
    cancel: () => { if (running) running.stop = true; },
  };
}
