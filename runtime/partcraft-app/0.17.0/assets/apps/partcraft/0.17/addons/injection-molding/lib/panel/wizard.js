/* SPDX-License-Identifier: Apache-2.0 */
/** wizard.js - the guided wizard (G1: part, material, gates, cooling, process, run), the automated mold creator (G3) and the process picker (B5). view(c) -> nodes. */
import { WIZARD } from './app.js';
import { PROCESS_KINDS, PROCESS_PARAMS, MOLD_MATERIALS } from '../mold/setup.js';

export function view(c) {
  const { app, S, t, ui, s } = c, { el, btn, num, sel, row, grid, chk } = ui, kids = [];
  const idx = Math.max(0, WIZARD.indexOf(s.step));
  kids.push(el('div', { class: 'im-steps', role: 'tablist' }, ...WIZARD.map((st, i) => el('button', { type: 'button', class: 'im-step btn-link-cc' + (i === idx ? ' is-on' : i < idx ? ' is-done' : ''), textContent: (i + 1) + '. ' + t('step.' + st), data: { imStep: st }, onclick: () => app.setStep(st) }))));
  const nav = () => el('div', { class: 'im-row' }, idx > 0 ? btn(t('act.back'), 'back', () => app.setStep(WIZARD[idx - 1])) : null, idx < WIZARD.length - 1 ? btn(t('act.next'), 'next', () => app.setStep(WIZARD[idx + 1]), { primary: true }) : null);
  const st = WIZARD[idx];
  if (st === 'part') {
    kids.push(el('p', { textContent: t('part.intro') }));
    kids.push(el('div', { class: 'im-row' }, btn(t('act.mesh'), 'mesh', () => app.mesh(), { primary: true, disabled: S.busy })));
    kids.push(grid(row(t('mesh.h'), num(s.mesh.h, (v) => app.set('mesh.h', v), { min: 0, placeholder: t('mesh.auto') }))));
    if (S.shell) {
      const b = S.bounds;
      kids.push(el('p', { data: { imMesh: '1' }, textContent: t('mesh.info', { tris: S.shell.tris.length / 3, nodes: S.shell.nodes.length / 3, x: +b.size[0].toFixed(1), y: +b.size[1].toFixed(1), z: +b.size[2].toFixed(1) }) }));
      const si = S.surfaceInfo || {};
      if (si.mode) {
        kids.push(el('p', { class: 'im-note', data: { imMeshWhy: si.mode }, textContent: si.mode === 'manual' ? t(si.retried ? 'mesh.used_manual_finer' : 'mesh.used_manual', { h: si.h }) : t(si.why === 'budget' ? 'mesh.used_budget' : 'mesh.used_auto', { h: si.h, wall: si.wall, cap: si.cap || 12000 }) }));
        if (si.retried && si.mode !== 'manual') kids.push(el('p', { class: 'im-note', textContent: t('mesh.retried') }));
      }
      for (const w of S.shellWarnings || []) kids.push(el('p', { class: 'im-note', textContent: app.wording(w) }));
    }
    kids.push(...moldCreator(c));
  } else if (st === 'material') {
    const list = app.materials(), m = list.find((x) => x.id === s.material.id);
    kids.push(el('p', { textContent: t('material.intro') }));
    if (!list.length) kids.push(el('p', { class: 'im-note', textContent: t('material.none') }));
    else {
      kids.push(grid(row(t('material.label'), sel([['', t('material.choose')], ...list.map((x) => [x.id, x.name || x.id])], s.material.id, (v) => app.setMaterial(v), { 'data-im-material': '' }))));
      if (m) {
        kids.push(el('p', { class: 'im-note', textContent: t('material.typical', { family: m.family || '', kind: m.kind || '' }) }));
        kids.push(ui.fold(t('material.edit'), false, grid(...[['ejectionT', t('material.ejectT'), -273.15], ['noFlowT', t('material.noflowT'), -273.15]].map(([k, label, off]) => row(label + ' (degC)', num(k in s.material.over ? s.material.over[k] + off : (m[k] ?? 0) + off, (v) => app.setMaterialField(k, v === null ? null : v - off)))))));
      }
    }
  } else if (st === 'gates') {
    kids.push(el('p', { textContent: t('gates.intro') }));
    for (const g of s.gates) {
      kids.push(el('div', { class: 'im-item', data: { imGate: g.id } }, el('div', { class: 'im-row' }, el('strong', { textContent: g.id }), el('span', { textContent: g.ref.name + ' (' + g.ref.at.map((x) => +x.toFixed(1)).join(', ') + ')' }), btn(t('act.remove'), 'remove', () => app.removeGate(g.id))),
        grid(row(t('gate.kind'), sel([['open', t('gate.open')], ['valve', t('gate.valve')]], g.kind, (v) => app.editGate(g.id, { kind: v }))), row(t('gate.diameter'), num(g.diameter, (v) => v > 0 && app.editGate(g.id, { diameter: v }), { min: 0.1 })),
          ...(g.kind === 'valve' ? [...row(t('gate.open_time'), num(g.openTime, (v) => v !== null && app.editGate(g.id, { openTime: v }), { min: 0 })), ...row(t('gate.close_time'), num(g.closeTime, (v) => app.editGate(g.id, { closeTime: v }), { min: 0, placeholder: t('gate.never') }))] : []))));
    }
    kids.push(el('div', { class: 'im-row' }, btn(S.picking === 'gate' ? t('act.done') : t('gate.add'), 'add-gate', () => (S.picking === 'gate' ? app.stopPick() : app.addGate())), btn(t('gate.suggest'), 'suggest-gate', () => app.gateSuggest(), { disabled: S.busy })));
    if (S.gating) kids.push(...gateList(c));
    kids.push(...runnerBlock(c));
  } else if (st === 'cooling') {
    kids.push(el('p', { textContent: t('cooling.intro') }));
    const cl = s.cooling, adv = app.suggestCooling();
    kids.push(grid(row(t('cooling.mode'), sel([['auto', t('cooling.auto')], ['custom', t('cooling.custom')], ['none', t('cooling.none')]], cl.mode, (v) => app.set('cooling.mode', v), { 'data-im-cooling': '' })),
      row(t('cooling.diameter'), num(cl.diameter, (v) => v > 0 && app.set('cooling.diameter', v), { min: 1 })), row(t('cooling.pitch'), num(cl.pitch, (v) => v > 0 && app.set('cooling.pitch', v), { min: 2 })),
      row(t('cooling.offset'), num(cl.offset, (v) => v > 0 && app.set('cooling.offset', v), { min: 1 })), row(t('cooling.coolantT'), num(cl.coolantT, (v) => v !== null && app.set('cooling.coolantT', v))), row(t('cooling.flow'), num(cl.flow, (v) => v > 0 && app.set('cooling.flow', v), { min: 0.1 }))));
    kids.push(el('div', { class: 'im-row' }, btn(t('cooling.advice', adv), 'cool-advice', () => app.applyCoolingAdvice()), el('span', { class: 'im-note', textContent: t('cooling.channels', { n: cl.mode === 'auto' ? app.coolingChannels().length : cl.channels.length }) })));
  } else if (st === 'process') {
    const p = s.process;
    kids.push(el('p', { textContent: t('process.intro') }));
    kids.push(grid(row(t('process.kind'), sel(PROCESS_KINDS.map((k) => [k, t('process.k.' + k)]), p.kind, (v) => app.setProcess({ kind: v }), { 'data-im-process': '' })),
      row(t('process.meltT'), num(p.meltT, (v) => v !== null && app.setProcess({ meltT: v }))), row(t('process.moldT'), num(p.moldT, (v) => v !== null && app.setProcess({ moldT: v }))),
      row(t('process.fillTime'), num(p.fillTime, (v) => v > 0 && app.setProcess({ fillTime: v }), { min: 0.01 })), row(t('process.coolTime'), num(p.coolTime, (v) => app.setProcess({ coolTime: v }), { min: 0.1, placeholder: t('process.auto') })),
      row(t('process.ejectT'), num(p.ejectT, (v) => v !== null && app.setProcess({ ejectT: v })))));
    kids.push(el('h4', { textContent: t('process.pack') }));
    kids.push(ui.table([t('process.pack_t'), t('process.pack_p')], p.packProfile.map((q, i) => [num(q.t, (v) => v !== null && app.setPack(p.packProfile.map((x, j) => (j === i ? { ...x, t: v } : x))), { min: 0 }), num(q.p, (v) => v !== null && app.setPack(p.packProfile.map((x, j) => (j === i ? { ...x, p: v } : x))), { min: 0 })].map((i2) => el('td', {}, i2)))));
    kids.push(el('div', { class: 'im-row' }, btn(t('process.pack_add'), 'pack-add', () => app.setPack([...p.packProfile, { t: (p.packProfile.at(-1)?.t || 0) + 2, p: p.packProfile.at(-1)?.p || 30 }]), { disabled: p.packProfile.length >= 12 }),
      btn(t('act.remove'), 'pack-remove', () => app.setPack(p.packProfile.slice(0, -1)), { disabled: p.packProfile.length < 1 })));
    if (PROCESS_PARAMS[p.kind].length) kids.push(ui.fold(t('process.extra'), true, grid(...PROCESS_PARAMS[p.kind].map(([k, unit, def, lo, hi]) => row(t('pp.' + p.kind + '.' + k) + (unit ? ' (' + unit + ')' : ''), num(p.extra[k] ?? def, (v) => v !== null && app.setProcess({ extra: { [k]: v } }), { min: lo, max: hi }))))));
  } else {
    kids.push(el('p', { textContent: t('run.intro') }));
    const probs = app.problemsOfSetup();
    if (probs.length) kids.push(el('ul', { class: 'im-warn' }, ...probs.map((code) => el('li', { class: 'is-warn', textContent: t('w.' + code) }))));
    kids.push(el('div', { class: 'im-row' }, btn(t('run.one_click'), 'run', () => app.oneClick(), { primary: true, disabled: S.busy || S.readOnly }), btn(t('act.cancel'), 'cancel', () => app.cancel(), { disabled: !S.busy, danger: true })));
    kids.push(...progressBar(c));
    kids.push(...runnerBlockNote(c));
  }
  kids.push(nav());
  return kids;
}
/** What the bar and the line under it say for a progress report p ({overall 0..1, step?}) and the seconds the run has taken. */
export function progressView(t, p, secs = 0) {
  const pct = Math.round(((p && p.overall) || 0) * 100);
  const lead = p && p.step ? t('run.progress', { step: t('seq.' + p.step), pct }) : pct + ' %';
  const m = Math.floor(secs / 60), s = String(Math.floor(secs % 60)).padStart(2, '0');
  return { pct, text: lead + ' · ' + m + ':' + s };   // the time running, so a slow first step (meshing) still shows that it is alive
}
export function progressBar(c) {
  const { S, t, ui } = c, p = S.progress;
  if (!p) return [];
  const v = progressView(t, p, S.runStart ? (Date.now() - S.runStart) / 1000 : 0);
  return [ui.el('div', { class: 'im-bar', role: 'progressbar', 'aria-valuenow': v.pct }, ui.el('i', { style: 'width:' + v.pct + '%' })), ui.el('p', { class: 'im-note im-progress-note', textContent: v.text })];
}
/** G3: block size from the part bounds, margin, material, click/drag size as numbers, and the block drawn in the view. */
export function moldCreator(c) {
  const { app, S, t, ui, s } = c, { el, btn, num, sel, row, grid } = ui, m = s.mold, kids = [];
  kids.push(el('h4', { textContent: t('mold.title') }));
  kids.push(grid(row(t('mold.margin'), num(m.margin, (v) => v !== null && app.setMold({ margin: v }), { min: 0 })), row(t('mold.material'), sel(Object.keys(MOLD_MATERIALS).map((k) => [k, t('mold.m.' + k)]), m.material, (v) => app.setMold({ material: v }))),
    ...['X', 'Y', 'Z'].map((a, i) => row(t('mold.size', { axis: a }), num(m.size[i] || null, (v) => app.setMold({ size: m.size.map((x, j) => (j === i ? v || 0 : x)) }), { min: 0, placeholder: t('mold.auto') })))));
  kids.push(el('div', { class: 'im-row' }, btn(t('mold.auto_btn'), 'mold-auto', () => app.autoMold(), { disabled: !S.bounds }), btn(t('mold.show'), 'mold-show', () => app.showMold(), { disabled: !S.bounds }), btn(t('mold.clear'), 'mold-clear', () => app.clearMold())));
  if (m.size.some((x) => x > 0)) kids.push(el('p', { class: 'im-note', textContent: t('mold.size_now', { x: m.size[0], y: m.size[1], z: m.size[2] }) }));
  return kids;
}
/** A7: gate candidates from the gating module, each with a button to use it. */
export function gateList(c) {
  const { app, S, t, ui } = c, { el, btn } = ui, cand = (S.gating && S.gating.candidates) || [];
  if (!cand.length) return [el('p', { class: 'im-note', textContent: t('gate.none') })];
  return [el('h4', { textContent: t('gate.candidates') }), ui.table([t('gate.rank'), t('gate.pos'), t('gate.score'), ''], cand.slice(0, 5).map((g, i) => [i + 1, g.pos.map((x) => +(x * 1e3).toFixed(1)).join(', '), typeof g.score === 'number' ? +g.score.toPrecision(3) : '', el('td', {}, btn(t('gate.use'), 'use-gate', () => app.useCandidate(i)))]))];
}
function runnerBlock(c) {
  const { app, S, t, ui, s } = c, { el, btn, num, sel, row, grid } = ui, r = s.runner;
  return [el('h4', { textContent: t('runner.title') }), grid(row(t('runner.cavities'), num(r.cavities, (v) => v >= 1 && app.set('runner.cavities', Math.round(v)), { min: 1, max: 128 })), row(t('runner.layout'), sel([['balanced', t('runner.balanced')], ['naturel', t('runner.natural')], ['custom', t('runner.custom')]], r.layout, (v) => app.set('runner.layout', v))),
    row(t('runner.d'), num(r.d, (v) => v > 0 && app.set('runner.d', v), { min: 0.5 })), row(t('runner.shape'), sel([['round', t('runner.round')], ['trapezoid', t('runner.trapezoid')], ['half-round', t('runner.half')]], r.shape, (v) => app.set('runner.shape', v)))),
    el('div', { class: 'im-row' }, btn(t('runner.balance'), 'runner-balance', () => app.runnerBalance(), { disabled: S.busy })), ...runnerResult(c)];
}
/** G6: the runner balance result as a table (branch, diameter, pressure drop, fill time) and the imbalance. */
export function runnerResult(c) {
  const { S, t, ui } = c, r = S.runnerRes; if (!r) return [];
  const rows = (r.branches || r.runners || []).map((b, i) => [b.id ?? i + 1, b.d !== undefined ? +(b.d * 1e3).toPrecision(3) : '', b.dp !== undefined ? +(b.dp * 1e-6).toPrecision(3) : (b.pressureDrop !== undefined ? +(b.pressureDrop * 1e-6).toPrecision(3) : ''), b.fillTime !== undefined ? +b.fillTime.toPrecision(3) : '']);
  const out = [ui.table([t('runner.branch'), t('runner.col_d'), t('runner.col_dp'), t('runner.col_t')], rows, { 'data-im-runner': '1' })];
  const imb = r.imbalance ?? (r.summary && r.summary.imbalance);
  if (typeof imb === 'number') out.push(ui.el('p', { textContent: t('runner.imbalance', { v: +(imb * 100).toPrecision(3) }) }));
  return out;
}
function runnerBlockNote() { return []; }
