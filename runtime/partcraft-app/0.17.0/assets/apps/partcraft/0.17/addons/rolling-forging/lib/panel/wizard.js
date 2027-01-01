/* SPDX-License-Identifier: Apache-2.0 */
/** wizard.js - Setup: one step open at a time (part, material, stock, rolling, forging, heat, finish, run). Each change is one undo step. view(c) -> nodes. */
import { wizardSteps } from './app.js';
import { ROUTES, PREFORMS, SEQUENCES, SECTION_FORMS, FINISH_KINDS, MACHINE_KINDS, DIE_KINDS, FURNACE_KINDS, LUBRICANT_IDS, FLASH_RULES } from '../forming/setup.js';

const fin = (v) => typeof v === 'number' && Number.isFinite(v);
export const round = (v, d = 1) => (fin(v) ? +v.toFixed(d) : '-');
export function progressView(t, p) { const pct = Math.round(((p && p.overall) || 0) * 100); return { pct, text: (p && p.step ? t('stage.' + p.step) + ' ' : '') + pct + ' %' }; }
export function progressBar(c) {
  const { S, t, ui } = c;
  if (!S.progress) return [];
  const v = progressView(t, S.progress);
  return [ui.el('progress', { class: 'rf-progress', max: 100, value: v.pct, 'aria-label': t('run.progress') }), ui.el('p', { class: 'rf-note rf-progress-note', textContent: v.text })];
}

export function view(c) {
  const { app, S, t, ui, s } = c, { el, btn, num, txt, sel, chk, row, grid, table, fold } = ui, kids = [];
  const steps = wizardSteps(s), idx = Math.max(0, steps.indexOf(s.step)), st = steps[idx];
  kids.push(el('div', { class: 'rf-row', role: 'tablist' }, ...steps.map((x, i) => el('button', { type: 'button', class: 'btn-link-cc', textContent: (i + 1) + '. ' + t('step.' + x), 'aria-current': i === idx ? 'step' : undefined, 'aria-pressed': i === idx ? 'true' : 'false', data: { rfStep: x }, onclick: () => app.setStep(x) }))));
  const n = (path, label, extra = {}) => row(label, num(path.split('.').reduce((o, k) => o[k], s), (v) => (v === null && !extra.nullable ? null : app.set(path, v)), { min: extra.min, max: extra.max, placeholder: extra.nullable ? t('auto') : undefined, 'data-rf-path': path }));
  const pick = (path, label, list, prefix) => row(label, sel(list.map((v) => [v, t(prefix + v)]), path.split('.').reduce((o, k) => o[k], s), (v) => app.set(path, v), { 'data-rf-path': path }));
  kids.push(el('p', { textContent: t('intro.' + st) }));
  if (st === 'part') {
    kids.push(grid(row(t('setup.route'), sel(ROUTES.map((r) => [r, t('route.' + r)]), s.route.kind, (v) => app.setRoute(v, s.route.preform), { 'data-rf-route': '' })),
      row(t('setup.preform'), sel(PREFORMS.map((r) => [r, t('preform.' + r)]), s.route.preform, (v) => app.setRoute(s.route.kind, v), { 'data-rf-preform': '' })),
      pick('part.axis', t('part.axis'), ['auto', 'x', 'y', 'z'], 'axis.'), n('part.parting', t('part.parting'), { nullable: true }), n('part.machining', t('part.machining'), { min: 0 }), n('part.draft', t('part.draft'), { min: 0, max: 30 }), n('part.cornerR', t('part.corner'), { min: 0 })));
    if (s.route.kind !== 'roll-only') kids.push(chk(s.rolling.on, t('setup.roll_first'), (v) => app.set('rolling.on', v)));
    kids.push(el('div', { class: 'rf-row' }, btn(t('act.measure'), 'measure', () => app.measureNow(), { disabled: S.busy })));
    const g = S.geom;
    if (g) kids.push(el('p', { data: { rfPart: '1' }, textContent: t('part.info', { volume: round(g.volume * 1e6, 1), length: round(g.length * 1e3, 1), area: round(g.projArea * 1e6, 0), section: round(g.maxSection.area * 1e6, 0) }) }));
  } else if (st === 'material') {
    const list = app.materials(), m = app.materialOf(s.material.id);
    if (!list.length) kids.push(el('p', { textContent: t('msg.loading') }));
    else kids.push(grid(row(t('setup.material'), sel(list.map((x) => [x.id, x.name]), s.material.id, (v) => app.setMaterial(v), { 'data-rf-material': '' }))));
    if (m) {
      kids.push(el('p', { class: 'rf-note', textContent: t('material.typical') + '. ' + t('material.check.' + (m.check === 'confirmed' ? 'confirmed' : 'partial')) }));
      kids.push(el('p', { class: 'rf-note', textContent: (/our fit/.test(m.cite || '') ? t('material.fitted') + ' ' : '') + t('material.source', { cite: m.cite || '-' }) + (m.note ? ' ' + m.note : '') }));
      const f = (key, label, def) => row(label, num(s.material.over[key] ?? def, (v) => app.setMaterialField(key, v)));
      kids.push(fold(t('material.edit'), false, grid(f('window.Tmax', t('material.tmax'), round(m.window.Tmax - 273.15, 0)), f('window.Tmin', t('material.tmin'), round(m.window.Tmin - 273.15, 0)), f('window.Toverheat', t('material.overheat'), round(m.window.Toverheat - 273.15, 0)), f('eps', t('material.eps'), m.eps))));
    }
  } else if (st === 'stock') {
    kids.push(grid(pick('stock.form', t('stock.form'), SECTION_FORMS, 'form.'), pick('stock.sizes', t('stock.sizes'), ['metric', 'inch', 'custom'], 'sizes.'),
      row(t('stock.size'), num(s.stock.size && s.stock.size[0], (v) => app.set('stock.size', v === null ? null : [v, s.stock.size ? s.stock.size[1] : v]), { placeholder: t('auto') }), num(s.stock.size && s.stock.size[1], (v) => app.set('stock.size', v === null ? null : [s.stock.size ? s.stock.size[0] : v, v]), { placeholder: t('auto') })),
      ...(s.stock.sizes === 'custom' ? [row(t('stock.custom'), txt(s.stock.custom.join(', '), (v) => app.set('stock.custom', v.split(/[\s,;]+/).filter(Boolean).map(Number))))] : []),
      n('stock.barLength', t('stock.bar'), { min: 10 }), n('stock.kerf', t('stock.kerf'), { min: 0 }), n('stock.endLoss', t('stock.end'), { min: 0 }), pick('stock.cut', t('stock.cut'), ['saw', 'shear', 'abrasive'], 'cut.'),
      n('stock.tong', t('stock.tong'), { min: 0 }), n('stock.slug', t('stock.slug'), { min: 0 }), n('stock.slender', t('stock.slender'), { min: 1, max: 3 }), n('losses.scalePct', t('losses.scale'), { nullable: true, min: 0, max: 20 })));
    if (s.route.kind === 'closed-die') kids.push(grid(pick('losses.flash.rule', t('flash.rule'), FLASH_RULES, 'flash.'), ...(s.losses.flash.rule === 'manual' ? [n('losses.flash.t', t('flash.t')), n('losses.flash.w', t('flash.w'))] : []), n('losses.flash.gutter', t('flash.gutter'), { min: 0, max: 1 })));
    const stock = app.stockPreview();
    if (!stock) kids.push(el('p', { class: 'rf-note', textContent: t('stock.measure_first') }), el('div', { class: 'rf-row' }, btn(t('act.measure'), 'measure', () => app.measureNow(), { disabled: S.busy })));
    else {
      kids.push(table([t('col.item'), t('col.volume'), t('col.rule')], stock.rows.map((r) => [t('stock.row.' + r.id), round(r.volume * 1e6, 2), r.rule]), { 'data-rf-balance': '1' }));
      kids.push(el('p', { textContent: t('stock.billet', { a: round(stock.billet.a * 1e3, 1), b: round(stock.billet.b * 1e3, 1), length: round(stock.cutLength * 1e3, 1), mass: round(stock.mass, 3), pieces: stock.bar.pieces, yield: round(stock.bar.yield * 100, 1) }) }));
    }
  } else if (st === 'rolling') {
    kids.push(el('h4', { textContent: t('rolling.from') }), grid(pick('rolling.from.form', t('stock.form'), SECTION_FORMS, 'form.'),
      row(t('rolling.size'), num(s.rolling.from.size[0], (v) => v > 0 && app.set('rolling.from.size', [v, s.rolling.from.size[1]])), num(s.rolling.from.size[1], (v) => v > 0 && app.set('rolling.from.size', [s.rolling.from.size[0], v])))));
    kids.push(el('h4', { textContent: t('rolling.mill') }), grid(...[['rollDia', 'mill.dia'], ['barrel', 'mill.barrel'], ['rpm', 'mill.rpm'], ['maxForce', 'mill.force'], ['maxTorque', 'mill.torque'], ['maxPower', 'mill.power'], ['rollT', 'mill.temp'], ['mu', 'mill.mu']].map(([k, key]) => n('rolling.mill.' + k, t(key), { min: 0 })),
      pick('rolling.sequence', t('rolling.sequence'), SEQUENCES, 'seq.'), n('rolling.maxElong', t('rolling.elong'), { nullable: true, min: 1.01, max: 3 }), n('rolling.interpass', t('rolling.interpass'), { min: 0 })));
    if (s.route.preform === 'reducer-roll') kids.push(el('h4', { textContent: t('reducer.title') }), grid(n('reducer.rollDia', t('mill.dia'), { min: 50 }), n('reducer.maxPasses', t('reducer.passes'), { min: 2, max: 20 }), n('reducer.sections', t('reducer.sections'), { min: 2, max: 8 }), n('reducer.maxElong', t('rolling.elong'), { nullable: true, min: 1.01, max: 3 })));
  } else if (st === 'forging') {
    const mc = s.forging.machine;
    kids.push(el('h4', { textContent: t('machine.title') }), grid(pick('forging.machine.kind', t('machine.kind'), MACHINE_KINDS, 'machine.'), n('forging.machine.force', t('machine.force')),
      ...(mc.kind === 'hydraulic' ? [] : [n('forging.machine.energy', t('machine.energy'))]), n('forging.machine.stroke', t('machine.stroke')), n('forging.machine.speed', t('machine.speed')), n('forging.machine.perMin', t('machine.per_min')),
      ...(mc.kind === 'mechanical' ? [n('forging.machine.crank.r', t('machine.crank_r')), n('forging.machine.crank.l', t('machine.crank_l')), n('forging.machine.crank.rated', t('machine.rated'))] : []), ...(mc.kind === 'hammer' ? [n('forging.machine.blowEff', t('machine.blow_eff'))] : [])));
    kids.push(el('h4', { textContent: t('dies.title') }), grid(pick('forging.dies.kind', t('dies.kind'), DIE_KINDS, 'die.'), n('forging.dies.width', t('dies.width')), n('forging.dies.T', t('dies.temp')),
      pick('forging.friction.lubricant', t('friction.lube'), LUBRICANT_IDS, 'lube.'), pick('forging.friction.model', t('friction.model'), ['shear', 'coulomb'], 'friction.'),
      ...(s.forging.friction.model === 'coulomb' ? [n('forging.friction.mu', t('friction.mu'), { nullable: true, min: 0, max: 1 })] : [n('forging.friction.m', t('friction.m'), { nullable: true, min: 0, max: 1 })])));
    kids.push(el('h4', { textContent: t('manip.title') }), grid(n('forging.manip.feedMax', t('manip.feed')), n('forging.manip.rotStep', t('manip.rot')), n('forging.manip.overlap', t('manip.overlap')),
      row(t('manip.bite'), num(s.forging.manip.biteRatio[0], (v) => v > 0 && app.set('forging.manip.biteRatio', [v, s.forging.manip.biteRatio[1]])), num(s.forging.manip.biteRatio[1], (v) => v > 0 && app.set('forging.manip.biteRatio', [s.forging.manip.biteRatio[0], v])))));
  } else if (st === 'heat') {
    const fu = s.heat.furnace;
    kids.push(grid(pick('heat.furnace.kind', t('heat.furnace'), FURNACE_KINDS, 'furnace.'), ...(fu.kind === 'induction' ? [n('heat.furnace.power', t('heat.power'))] : [n('heat.furnace.T', t('heat.furnaceT'), { nullable: true }), n('heat.furnace.h', t('heat.h')), n('heat.furnace.eps', t('material.eps'))]),
      n('heat.startT', t('heat.startT'), { nullable: true }), n('heat.finishT', t('heat.finishT'), { nullable: true }), n('heat.ambient', t('heat.ambient')), n('heat.transfer', t('heat.transfer')), n('heat.soak', t('heat.soak')), n('heat.maxHeats', t('heat.max'), { min: 1, max: 30 })));
    kids.push(el('p', { class: 'rf-note', textContent: t('heat.auto_note') }));
  } else if (st === 'finish') {
    kids.push(...finishEditor(c));
  } else {
    kids.push(grid(pick('sim.tier', t('run.tier'), ['t1', 't2'], 'tier.')));
    kids.push(el('div', { class: 'rf-row' }, btn(t('run.plan'), 'run', () => app.oneClick(), { primary: true, disabled: S.busy || S.readOnly }), btn(t('act.cancel'), 'cancel', () => app.cancel(), { disabled: !S.busy })));
    kids.push(...progressBar(c));
  }
  kids.push(el('div', { class: 'rf-row' }, idx > 0 ? btn(t('act.back'), 'back', () => app.setStep(steps[idx - 1])) : null, idx < steps.length - 1 ? btn(t('act.next'), 'next', () => app.setStep(steps[idx + 1]), { primary: true }) : null));
  return kids;
}
/** The downstream steps the person lists (also used by the Traveler tab). */
export function finishEditor(c) {
  const { app, t, ui, s } = c, { el, btn, num, txt, sel } = ui, kids = [];
  s.finish.forEach((f, k) => kids.push(el('div', { class: 'rf-item', data: { rfFinish: f.id } }, el('div', { class: 'rf-row' },
    sel(FINISH_KINDS.map((x) => [x, t('finish.' + x)]), f.kind, (v) => app.editFinish(k, { kind: v })), txt(f.text, (v) => app.editFinish(k, { text: v }), { placeholder: t('finish.text'), maxLength: 200 }),
    num(f.minutes, (v) => v !== null && app.editFinish(k, { minutes: v }), { min: 0, 'aria-label': t('finish.minutes'), title: t('finish.minutes') }),
    btn(t('act.up'), 'up', () => app.moveFinish(k, -1), { disabled: k === 0 }), btn(t('act.down'), 'down', () => app.moveFinish(k, 1), { disabled: k === s.finish.length - 1 }), btn(t('act.remove'), 'remove', () => app.removeFinish(k), { danger: true })))));
  kids.push(el('div', { class: 'rf-row' }, sel([['', t('finish.add')], ...FINISH_KINDS.map((x) => [x, t('finish.' + x)])], '', (v) => v && app.addFinish(v), { 'data-rf-add-finish': '' })));
  return kids;
}
