/* SPDX-License-Identifier: Apache-2.0 */
/** studies.js - studies over many runs: material comparison (A8), process window (A9), DOE and optimizer (B4). Each view(c) -> nodes. */
import { FACTOR_PATHS, METRICS } from '../mold/setup.js';
import { progressBar } from './wizard.js';
import { linspace } from '../mold/batch.js';

const f4 = (v) => (typeof v === 'number' ? +v.toPrecision(4) : '-');
export function compareView(c) {
  const { app, S, t, ui, s } = c, { el, btn, chk, table } = ui, kids = [], list = app.materials();
  kids.push(el('p', { textContent: t('compare.intro') }));
  if (!list.length) { kids.push(el('p', { class: 'im-note', textContent: t('material.none') })); return kids; }
  kids.push(el('div', {}, ...list.map((m) => chk(s.compare.materials.includes(m.id), m.name || m.id, (on) => app.setCompare(on ? [...s.compare.materials, m.id] : s.compare.materials.filter((x) => x !== m.id)), { data: { imMat: m.id } }))));
  kids.push(el('div', { class: 'im-row' }, btn(t('compare.run'), 'compare', () => app.compareMaterials(), { primary: true, disabled: S.busy || !s.compare.materials.length || S.readOnly }), btn(t('act.cancel'), 'cancel', () => app.cancel(), { disabled: !S.busy, danger: true })));
  kids.push(...progressBar(c));
  if (S.compare) {
    const head = [t('compare.material'), ...['fillTime', 'pressure', 'clamp', 'cycle', 'warp', 'shrinkage', 'cost'].map((m) => t('metric.' + m))];
    kids.push(table(head, S.compare.map((r) => [(app.materialOf(r.label) && app.materialOf(r.label).name) || r.label, ...['fillTime', 'pressure', 'clamp', 'cycle', 'warp', 'shrinkage', 'cost'].map((m) => (r.metrics ? (m === 'fillTime' && r.metrics.shortShot ? t('metric.short') : f4(r.metrics[m])) : t('compare.failed')))]), { 'data-im-compare': '1' }));
    kids.push(el('p', { class: 'im-note', textContent: t('compare.units') }));
  }
  return kids;
}
export function windowView(c) {
  const { app, S, t, ui, s } = c, { el, btn, num, row, grid } = ui, w = s.window, kids = [];
  kids.push(el('p', { textContent: t('window.intro') }));
  const rng = (key, label) => row(label, ...w[key].map((v, i) => num(v, (x) => x !== null && app.set('window.' + key + '.' + i, i === 2 ? Math.round(x) : x), { style: 'width:4.5rem', title: t(['window.from', 'window.to', 'window.steps'][i]), min: i === 2 ? 2 : undefined, max: i === 2 ? 9 : undefined })));
  kids.push(grid(rng('meltT', t('window.melt')), rng('fillTime', t('window.fill'))));
  kids.push(el('div', { class: 'im-row' }, btn(t('window.run'), 'window', () => app.processWindow(), { primary: true, disabled: S.busy || S.readOnly }), btn(t('act.cancel'), 'cancel', () => app.cancel(), { disabled: !S.busy, danger: true })));
  kids.push(...progressBar(c));
  if (S.window) {
    const W = S.window, cell = (m, f) => W.cells.find((x) => x.melt === m && x.fill === f);
    kids.push(ui.table([t('window.melt_fill'), ...W.fills.map((f) => +f.toPrecision(3))], W.melts.map((m) => [+m.toPrecision(4), ...W.fills.map((f) => { const q = cell(m, f); return el('td', { class: 'im-cell im-' + q.status, title: t('window.s.' + q.status), textContent: t('window.sym.' + q.status) }); })]), { 'data-im-window': '1' }));
    kids.push(el('p', { class: 'im-note', textContent: t('window.summary', { ok: W.okCount, n: W.cells.length, limit: W.limit }) }));
    kids.push(el('p', { class: 'im-note', textContent: t('window.legend') }));
  }
  return kids;
}
export function doeView(c) {
  const { app, S, t, ui, s } = c, { el, btn, num, sel, row, grid, table } = ui, d = s.doe, kids = [];
  kids.push(el('p', { textContent: t('doe.intro') }));
  kids.push(el('h4', { textContent: t('doe.factors') }));
  d.factors.forEach((f, i) => kids.push(el('div', { class: 'im-row', data: { imFactor: String(i) } },
    sel(FACTOR_PATHS.map((p) => [p, t('doe.f.' + p)]), f.path, (v) => app.set('doe.factors.' + i + '.path', v)), num(f.lo, (v) => v !== null && app.set('doe.factors.' + i + '.lo', v), { style: 'width:5rem' }), num(f.hi, (v) => v !== null && app.set('doe.factors.' + i + '.hi', v), { style: 'width:5rem' }),
    btn(t('act.remove'), 'factor-remove', () => app.set('doe.factors', d.factors.filter((_, j) => j !== i))))));
  kids.push(el('div', { class: 'im-row' }, btn(t('doe.add_factor'), 'factor-add', () => app.set('doe.factors', [...d.factors, { path: FACTOR_PATHS.find((p) => !d.factors.some((f) => f.path === p)) || 'process.meltT', lo: 0, hi: 1 }]), { disabled: d.factors.length >= 6 })));
  kids.push(el('h4', { textContent: t('doe.goals') }));
  d.goals.forEach((g, i) => kids.push(el('div', { class: 'im-row' }, sel(METRICS.map((m) => [m, t('metric.' + m)]), g.metric, (v) => app.set('doe.goals.' + i + '.metric', v)), sel([['min', t('doe.min')], ['max', t('doe.max')], ['target', t('doe.target')]], g.goal, (v) => app.set('doe.goals.' + i + '.goal', v)),
    num(g.weight, (v) => v !== null && app.set('doe.goals.' + i + '.weight', v), { style: 'width:4rem', min: 0 }), btn(t('act.remove'), 'goal-remove', () => app.set('doe.goals', d.goals.filter((_, j) => j !== i))))));
  kids.push(el('div', { class: 'im-row' }, btn(t('doe.add_goal'), 'goal-add', () => app.set('doe.goals', [...d.goals, { metric: 'cost', goal: 'min', weight: 1 }]), { disabled: d.goals.length >= 8 })));
  kids.push(grid(row(t('doe.kind'), sel([['full', t('doe.full')], ['lhs', t('doe.lhs')]], d.kind, (v) => app.set('doe.kind', v))), row(t('doe.levels'), num(d.levels, (v) => v >= 2 && app.set('doe.levels', Math.round(v)), { min: 2, max: 7 })), row(t('doe.rounds'), num(d.rounds, (v) => v >= 1 && app.set('doe.rounds', Math.round(v)), { min: 1, max: 4 }))));
  const nrun = d.kind === 'lhs' ? Math.max(4, d.levels ** 2) : d.levels ** d.factors.length;
  kids.push(el('p', { class: 'im-note', textContent: t('doe.count', { n: nrun * d.rounds }) }));
  kids.push(el('div', { class: 'im-row' }, btn(t('doe.run'), 'doe', () => app.runDoe(), { primary: true, disabled: S.busy || S.readOnly || !d.factors.length || !d.goals.length }), btn(t('act.cancel'), 'cancel', () => app.cancel(), { disabled: !S.busy, danger: true })));
  kids.push(...progressBar(c));
  if (S.doe) {
    const D = S.doe, b = D.best;
    if (b) {
      kids.push(el('h4', { textContent: t('doe.best') }));
      kids.push(table(null, [...D.factors.map((p, i) => [t('doe.f.' + p), +b.point[i].toPrecision(5)]), ...METRICS.filter((m) => b.metrics && typeof b.metrics[m] === 'number').map((m) => [t('metric.' + m), f4(b.metrics[m])])], { 'data-im-best': '1' }));
      kids.push(el('div', { class: 'im-row' }, btn(t('doe.apply'), 'doe-apply', () => app.applyBest())));
    } else kids.push(el('p', { class: 'im-note', textContent: t('doe.no_feasible') }));
    kids.push(table([t('doe.run_no'), ...D.factors.map((p) => t('doe.f.' + p)), t('doe.score')], D.runs.slice(0, 40).map((r, i) => [i + 1, ...r.point.map((x) => +x.toPrecision(4)), Number.isFinite(r.score) ? +r.score.toPrecision(3) : t('doe.infeasible')])));
  }
  return kids;
}
export { linspace };
