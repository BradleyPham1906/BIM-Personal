/* SPDX-License-Identifier: Apache-2.0 */
/**
 * print-light-ui.js — 0.16 MW.1640: Use less filament on World BIM Platform's print stage: what the window and the assistant tools share
 * (the places on the bed, the plan, the two slices, Apply and Put it back) and the window. The arithmetic is print-light.js's.
 *
 *   mountPrintLight(ctx) → { places(), refusal(), plan(opts), workOut(opts), apply(opts), putBack(), status(), follow(), open(), dispose() }
 *   ctx = { el, pc, view, stage, panel, offsets (Map body src → { c, lo, hi } in printer coordinates), choice(), setChoice(next, label),
 *           load(key), save(key, value), redraw(), say(text, error) }
 *   opts = { level: 'light' | 'lighter' | { walls, infill }, margin, off: [place id], picks: [{ src, point, normal }] }
 * Kept with the model: choice.extras (the regions) and choice.light (before and after, what was unticked and picked, and where the
 * bodies lay, so a later move shows the regions as out of date: they do not move by themselves).
 */
import { lightPlaces, lightPlan, pickedPlace, saving, levelOf, MARGIN, MAX_REGIONS } from './print-light.js';
import { lightWord as w } from './print-light-words.js';
import { toPrinter } from './addons/print3d/bodies.js';
import { checkPlate } from './addons/print3d/printstage/ps-arrange.js';
import { cleanJob } from './addons/print3d/printstage/ps-profiles.js';
import { applyMat } from './vec.js';
import { locale } from './i18n.js';

const nf = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString(locale() === 'en-XA' ? 'en' : locale());
const clock = (s) => { const m = Math.max(1, Math.round(s / 60)); return m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : m + ' min'; };
const HELD = 'light.held';

export function mountPrintLight(ctx) {
  const { el, pc, stage, panel, offsets } = ctx;
  const P = () => panel.light;
  const record = () => ctx.choice()?.light || null;
  const bodies = () => stage.objects().filter((o) => o.src?.kind === 'body' && offsets.has(o.src.id));

  // ---- between a part's space and the bed
  /** The assembly's matrix of a copy as { R (columns), o }, or the identity. */
  function worldOf(src) {
    const m = pc.mode === 'assembly' && src.startsWith('i:') ? pc.asmPlace?.world?.get(src.slice(2)) : null;
    if (!m) return { o: [0, 0, 0], R: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] };
    const o = applyMat(m, [0, 0, 0]);
    return { o, R: [0, 1, 2].map((k) => { const e = [0, 0, 0]; e[k] = 1; return applyMat(m, e).map((v, i) => v - o[i]); }) };
  }
  function mapsOf(obj) {
    const src = obj.src.id, { m, t } = stage.placement(obj.id), { c } = offsets.get(src), { o, R } = worldOf(src);
    const s2 = m[0][0] ** 2 + m[1][0] ** 2 + m[2][0] ** 2 || 1;
    const world = (p) => [0, 1, 2].map((i) => o[i] + R[0][i] * p[0] + R[1][i] * p[1] + R[2][i] * p[2]);
    const laid = (p) => { const q = toPrinter(world(p)); return [0, 1, 2].map((i) => m[i][0] * (q[0] - c[0]) + m[i][1] * (q[1] - c[1]) + m[i][2] * (q[2] - c[2]) + t[i]); };
    // a point (or with `dir`, a direction) on the bed, back in the part's space
    const back = (b, dir = false) => {
      const d = dir ? b : b.map((v, i) => v - t[i]);
      const q = [0, 1, 2].map((i) => (m[0][i] * d[0] + m[1][i] * d[1] + m[2][i] * d[2]) / s2 + (dir ? 0 : c[i]));
      const world3 = [q[0], q[2], -q[1]], r = dir ? world3 : world3.map((v, i) => v - o[i]);
      return R.map((col) => col[0] * r[0] + col[1] * r[1] + col[2] * r[2]);
    };
    return { laid, back, world };
  }

  /** Every place there is on a body that lies on the bed, each with the way to the bed. */
  function places(picks = record()?.picks || []) {
    const list = bodies(), out = [];
    if (!list.length) return out;
    const add = (p, obj, id) => out.push({ ...p, id, src: obj.src.id, body: obj.name, laid: mapsOf(obj).laid, within: { min: obj.min, max: obj.max } });
    if (pc.mode === 'assembly') {
      for (const obj of list) {
        const inst = (pc.asm?.instances || []).find((i) => 'i:' + i.id === obj.src.id);
        if (!inst) continue;
        for (const p of lightPlaces(pc.asm.parts?.[inst.part]?.part, pc.asmBuilds?.get(inst.part))) add(p, obj, inst.id + '/' + p.id);
      }
    } else {
      // a part of several bodies: a place goes with the smallest body whose box holds its middle
      const boxes = list.map((obj) => ({ obj, ...offsets.get(obj.src.id) }));
      for (const p of lightPlaces(pc.part, pc.regen)) {
        const q = toPrinter(p.box.c);
        const away = (b) => Math.hypot(...[0, 1, 2].map((k) => Math.max(0, b.lo[k] - q[k], q[k] - b.hi[k])));
        const size = (b) => (b.hi[0] - b.lo[0]) * (b.hi[1] - b.lo[1]) * (b.hi[2] - b.lo[2]);
        add(p, boxes.slice().sort((a, b) => (away(a) > 1 || away(b) > 1 ? away(a) - away(b) : size(a) - size(b)))[0].obj, p.id);
      }
    }
    for (const k of picks) { const obj = list.find((o) => o.src.id === k.src); if (obj) { const p = pickedPlace(k.point, k.normal); add(p, obj, k.src + '/' + p.id); } }
    return out;
  }

  /** Where the bodies lie and what they are, as one text: when it changes the regions are out of date. */
  function signature() {
    const r = (v) => Math.round(v * 50) / 50;
    return bodies().map((o) => { const { m, t } = stage.placement(o.id), b = offsets.get(o.src.id); return [o.src.id, ...m.flat(), ...t, ...b.lo, ...b.hi].map((v) => (typeof v === 'number' ? r(v) : v)).join(); }).sort().join(';').slice(0, 4000);
  }

  function refusal() {
    if (P().resin()) return w('no.resin');
    if (P().extras().vase) return w('no.vase');
    const objs = stage.objects();
    if (!objs.length) return w('no.bed');
    const off = checkPlate(objs, P().job().bed).off;
    return off.length ? w('no.off', { names: off.map((i) => objs[i].name).slice(0, 3).join(', ') }) : null;
  }

  /** The job as it was before this step: what the regions carry. */
  function baseJob() {
    const job = P().job(), rec = record();
    if (!rec) return job;
    const walls = rec.before.walls ?? cleanJob({ ...job, walls: undefined }).walls;
    return { ...job, walls, infill: rec.before.infill };
  }
  const ownRegions = () => P().extras().regions.filter((r) => !r.light);

  function plan(opts = {}) {
    const rec = record(), off = new Set(opts.off ?? rec?.off ?? []), picks = opts.picks ?? rec?.picks ?? [];
    const all = places(picks), base = baseJob();
    const result = lightPlan(all.filter((p) => !off.has(p.id)), { job: base, level: opts.level ?? (rec ? rec.after : 'light'), margin: opts.margin ?? rec?.margin ?? MARGIN, max: MAX_REGIONS - ownRegions().length });
    return { ...result, base, places: all, off: [...off], picks, margin: opts.margin ?? rec?.margin ?? MARGIN };
  }

  async function workOut(opts = {}) {
    const no = refusal();
    if (no) return { ok: false, why: no };
    const p = plan(opts), extras = P().extras(), own = ownRegions();
    const run = async (job, regions) => {
      const r = await P().slice({ job: { walls: job.walls, infill: job.infill }, extras: { ...extras, regions } }, { signal: opts.signal });
      if (!r.ok) throw new Error(r.detail || r.error || 'slicer');
      return r.stats;
    };
    try {
      const before = await run(p.base, own), after = p.already ? before : await run(p.job, [...own, ...p.regions]);
      return { ok: true, plan: p, saving: saving(before, after, ctx.choice()?.material || null) };
    } catch (e) { if (e?.name === 'AbortError') throw e; console.error(e); return { ok: false, why: w('failed', { why: String(e.message || e) }) }; }
  }

  // ---- changing: the model keeps the regions and the record in one write; the walls and infill are the card's own
  const snapshot = () => ({ walls: P().ownWalls(), infill: P().job().infill, extras: ctx.choice()?.extras || null, light: record(), held: ctx.load(HELD) || null });
  function restore(s, label) {
    const next = { ...(ctx.choice() || {}) };
    if (s.extras) next.extras = s.extras; else delete next.extras;
    if (s.light) next.light = s.light; else delete next.light;
    ctx.save(HELD, s.held);   // before the model changes, so follow() sees the two agree
    P().setJob({ walls: s.walls, infill: s.infill });
    ctx.setChoice(next, label);
    ctx.redraw();
  }
  function change(label, fn) {
    const was = snapshot();
    fn();
    const now = snapshot();
    stage.note(label, () => restore(was, label), () => restore(now, label));
    ctx.redraw();
  }
  const withRegions = (regions) => {
    const x = P().extras(), stored = ctx.choice()?.extras || {};
    const bodiesMarked = x.regions.filter((r) => r.kind === 'body');
    const boxes = regions.filter((r) => r.kind === 'box');
    const marks = (stored.regions || []).filter((r) => r.kind === 'body').slice(0, bodiesMarked.length);
    const out = { ...(x.vase ? { vase: true } : {}), ...(x.pauses.length ? { pauses: x.pauses } : {}), ...(marks.length || boxes.length ? { regions: [...marks, ...boxes] } : {}) };
    return Object.keys(out).length ? out : null;
  };

  function apply(opts = {}) {
    const no = refusal();
    if (no) return { ok: false, why: no };
    const p = plan(opts);
    if (p.already) return { ok: false, why: w('already', p.now), plan: p };
    const prior = record();
    const before = prior ? prior.before : { walls: P().ownWalls(), infill: P().job().infill };
    const light = { before, after: p.job, sig: signature(), margin: p.margin, off: p.off, picks: p.picks };
    change(w('undo'), () => {
      const next = { ...(ctx.choice() || {}), light };
      const extras = withRegions([...ownRegions(), ...p.regions]);
      if (extras) next.extras = extras; else delete next.extras;
      ctx.save(HELD, { before, after: p.job });
      P().setJob({ walls: p.job.walls, infill: p.job.infill });
      ctx.setChoice(next, w('undo'));
    });
    const text = w('applied', { ...p.job, n: p.regions.length });
    ctx.say(text);
    return { ok: true, plan: p, message: text };
  }

  function putBack() {
    const rec = record();
    if (!rec) return { ok: false };
    change(w('undo.back'), () => {
      const next = { ...(ctx.choice() || {}) }, extras = withRegions(ownRegions());
      delete next.light;
      if (extras) next.extras = extras; else delete next.extras;
      ctx.save(HELD, null);
      P().setJob({ walls: rec.before.walls, infill: rec.before.infill });
      ctx.setChoice(next, w('undo.back'));
    });
    ctx.say(w('restored'));
    return { ok: true };
  }

  const status = () => { const rec = record(); return rec ? { applied: true, stale: rec.sig !== signature(), ...rec.after, regions: P().extras().regions.filter((r) => r.light).length } : { applied: false, stale: false }; };

  /** The card's walls and infill follow the part: a part kept lighter gets them; another part gets the person's own back. */
  function follow() {
    const rec = record(), held = ctx.load(HELD) || null, job = P().job();
    const same = (a, b) => a && b && a.walls === b.walls && a.infill === b.infill;
    if (rec) {
      if (!same(held?.after, rec.after)) { ctx.save(HELD, { before: rec.before, after: rec.after }); P().setJob({ walls: rec.after.walls, infill: rec.after.infill }); }
    } else if (held) {
      ctx.save(HELD, null);
      if (same(job, held.after)) P().setJob({ walls: held.before.walls, infill: held.before.infill });
    }
  }

  // ---- the window
  let dialog = null, disarm = null;
  let form = null;   // what the window shows, kept while a face is being picked

  function pickFace(done) {
    const canvas = ctx.view.canvas;
    const stop = () => { canvas.removeEventListener('pointerdown', down, true); removeEventListener('keydown', key, true); disarm = null; };
    const down = (e) => {
      if (e.button !== 0) return;
      e.preventDefault(); e.stopImmediatePropagation();
      const ray = ctx.view.ray(e.clientX, e.clientY), over = ctx.view.overlays.get('print-stage');
      const hit = over ? ray.intersectObjects(over.children.filter((c) => c.userData.stageId), false)[0] : null;
      const obj = hit && bodies().find((o) => o.id === hit.object.userData.stageId);
      if (!obj) { ctx.say(w('add.miss'), true); return; }
      const toBed = (v) => [v.x, -v.z, v.y], maps = mapsOf(obj);
      const point = maps.back(toBed(hit.point)), normal = maps.back(toBed(hit.face.normal), true);
      stop();
      done({ src: obj.src.id, point: point.map((v) => Math.round(v * 1000) / 1000), normal: normal.map((v) => Math.round(v * 1e5) / 1e5) });
    };
    const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); stop(); done(null); } };
    canvas.addEventListener('pointerdown', down, true);
    addEventListener('keydown', key, true);
    disarm = stop;
    ctx.say(w('add.pick'));
  }

  function open() {
    const no = refusal();
    disarm?.();
    dialog?.close();
    if (no) { ctx.say(no, true); return; }
    const rec = record();
    if (!form) form = { level: rec ? (rec.after.walls === 2 && rec.after.infill === 10 ? 'light' : rec.after.walls === 2 && rec.after.infill === 5 ? 'lighter' : 'typed') : 'light', walls: rec?.after.walls ?? 2, infill: rec?.after.infill ?? 10, margin: rec?.margin ?? MARGIN, off: new Set(rec?.off || []), picks: (rec?.picks || []).slice() };
    const opts = () => ({ level: form.level === 'typed' ? levelOf({ walls: form.walls, infill: form.infill }) : form.level, margin: form.margin, off: [...form.off], picks: form.picks });
    const result = el('div', { dataset: { plResult: '' }, 'aria-live': 'polite' });
    const effect = el('p', { className: 'pc-note', dataset: { plEffect: '' } });
    const list = el('ul', { dataset: { plPlaces: '' }, style: 'max-height:14rem;overflow:auto;list-style:none;padding:0;margin:0' });
    const say = (text, error = false) => result.replaceChildren(el('p', { className: error ? 'ps-error' : 'pc-note', dataset: { plMessage: '' } }, text));
    const refresh = () => {
      const p = plan(opts());
      effect.textContent = p.already ? w('already', p.now) : w('effect', { ...p.job, n: p.regions.length });
      const notes = [p.merged ? w('merged', { n: p.merged }) : '', p.dropped.length ? w('offbed', { n: p.dropped.length }) : ''].filter(Boolean);
      if (notes.length) effect.textContent += ' ' + notes.join(' ');
      applyBtn.disabled = p.already;
      result.replaceChildren();
      return p;
    };
    const field = (label, control) => el('label', { className: 'pc-field' }, el('span', {}, label), control);
    const number = (key, lo, hi, step) => {
      const input = el('input', { type: 'number', className: 'pc-input', min: String(lo), max: String(hi), step, value: String(form[key]), dataset: { plField: key } });
      input.addEventListener('change', () => { const v = Number(input.value); form[key] = input.value !== '' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : form[key]; input.value = String(form[key]); refresh(); });
      return input;
    };
    const typed = el('div', { dataset: { plTyped: '' }, hidden: form.level !== 'typed' }, field(w('walls'), number('walls', 1, 8, '1')), field(w('infill'), number('infill', 0, 100, '1')));
    const level = el('select', { className: 'pc-select', dataset: { plLevel: '' } }, ...['light', 'lighter', 'typed'].map((k) => el('option', { value: k, selected: k === form.level }, w('level.' + k))));
    level.addEventListener('change', () => { form.level = level.value; typed.hidden = form.level !== 'typed'; refresh(); });
    const close = () => { dialog?.close(); };
    const applyBtn = el('button', { type: 'button', className: 'btn-plot btn-sm-cc', dataset: { plApply: '' }, onclick: () => { const r = apply(opts()); if (r.ok) { form = null; close(); } else say(r.why, true); } }, w('apply'));
    const work = el('button', { type: 'button', className: 'btn-line btn-xs-cc', dataset: { plWork: '' }, onclick: async () => {
      work.disabled = true;
      say(w('working'));
      const r = await workOut(opts());
      work.disabled = false;
      if (!r.ok) { say(r.why, true); return; }
      const s = r.saving, cell = (x) => el('td', { style: 'padding:1px 10px 1px 0;text-align:right' }, x);
      const row = (key, a, b, data) => el('tr', { dataset: { plRow: data } }, el('th', { scope: 'row', style: 'text-align:left;padding-right:10px' }, w('row.' + key)), cell(a), cell(b));
      const rows = [row('grams', w('grams', { g: nf(s.before.grams) }), w('grams', { g: nf(s.after.grams) }), 'grams'), row('time', clock(s.before.seconds), clock(s.after.seconds), 'time')];
      if (s.before.cost !== null) rows.push(row('cost', nf(s.before.cost, 2), nf(s.after.cost, 2), 'cost'));
      result.replaceChildren(el('table', { dataset: { plSaving: String(s.share), plBefore: String(s.before.grams), plAfter: String(s.after.grams) } },
        el('thead', {}, el('tr', {}, el('th', {}), el('th', { style: 'text-align:right;padding-right:10px' }, w('col.now')), el('th', { style: 'text-align:right' }, w('col.lighter')))), el('tbody', {}, ...rows)),
        el('p', { className: 'pc-note' }, w('saved', { g: nf(Math.max(0, s.before.grams - s.after.grams)), pct: nf(s.share * 100, 0) }) + ' ' + w('estimate')));
    } }, w('work'));
    const all = places(form.picks), several = bodies().length > 1;
    list.replaceChildren(...all.map((p) => {
      const box = el('input', { type: 'checkbox', checked: !form.off.has(p.id), dataset: { plPlace: p.id } });
      box.addEventListener('change', () => { if (box.checked) form.off.delete(p.id); else form.off.add(p.id); refresh(); });
      const name = w('what.' + p.what) + (p.label && p.label !== w('what.' + p.what) ? ': ' + p.label : '') + (several ? ' ' + w('on', { body: p.body }) : '');
      return el('li', { dataset: { plWhat: p.what } }, el('label', { className: 'pc-check' }, box, ' ', name));
    }));
    const back = rec ? el('button', { type: 'button', className: 'btn-line btn-sm-cc', dataset: { plBack: '' }, onclick: () => { putBack(); form = null; close(); } }, w('putback')) : null;
    const dlg = el('dialog', { className: 'pc-dialog', 'aria-labelledby': 'pl-h', dataset: { plDialog: '' } },
      el('div', { className: 'pc-dialog-head' }, el('h2', { className: 'pc-h', id: 'pl-h' }, w('title'))),
      el('div', { className: 'pc-dialog-text', style: 'max-height:65vh;overflow:auto' },
        el('p', { className: 'pc-note' }, w('intro')), field(w('level'), level), typed, field(w('margin'), number('margin', 0, 30, '0.5')),
        el('h3', { className: 'pc-props-sub' }, w('places')), all.length ? list : el('p', { className: 'pc-note', dataset: { plNone: '' } }, w('places.none')),
        el('div', { className: 'ps-row' },
          el('button', { type: 'button', className: 'btn-line btn-xs-cc', dataset: { plAdd: '' }, onclick: () => { close(); pickFace((pick) => { if (pick) form.picks.push(pick); open(); }); } }, w('add')), ' ', work),
        result, effect),
      el('div', { className: 'pc-dialog-foot' }, applyBtn, back, el('button', { type: 'button', className: 'btn-line btn-sm-cc', dataset: { plClose: '' }, onclick: () => { form = null; close(); } }, w('close'))));
    dlg.addEventListener('cancel', () => { form = null; });
    dlg.addEventListener('close', () => { dlg.remove(); if (dialog === dlg) dialog = null; });
    dialog = dlg;
    document.body.append(dlg);
    refresh();
    dlg.showModal();
  }

  return { places, refusal, plan, workOut, apply, putBack, status, follow, open, signature, mapsOf, dispose() { disarm?.(); dialog?.close(); } };
}
