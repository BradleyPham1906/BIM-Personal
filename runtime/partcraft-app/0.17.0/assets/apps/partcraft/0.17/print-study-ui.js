/* SPDX-License-Identifier: Apache-2.0 */
/**
 * print-study-ui.js — 0.16 MW.1800: Infill from study on World BIM Platform's print stage: the plan from the solved study, Accept and Put
 * back (what the window and the assistant tool share), and the review window. The arithmetic is print-study.js's.
 *
 *   mountPrintStudy(ctx) → { state(), refusal(), plan(opts), apply(opts), putBack(), status(), solve(opts), open(), dispose() }
 *   ctx = { el, pc, stage, panel, offsets, light (print-light-ui: mapsOf, signature), choice(), setChoice(next, label), redraw(),
 *           say(text, error), preview([{ min, max }]), openSimulation() }
 *   opts = { levels: [{ share, infill, walls }], minSize, minShare }
 * Kept with the model: the regions (choice.extras, each marked study) and choice.study (what they were worked out from). One step
 * of the print layout's undo. A changed part, study or place on the bed shows them as out of date: they do not move by themselves.
 */
import { studyPlan, levelsOf, MIN_SIZE, MIN_SHARE, MAX_BOXES } from './print-study.js';
import { studyForPrint, solveForPrint } from './ws-simulation.js';
import { toPrinter } from './addons/print3d/bodies.js';
import { checkPlate } from './addons/print3d/printstage/ps-arrange.js';
import { MAX_REGIONS } from './addons/print3d/printstage/ps-extras.js';
import { objectsMode } from './print-objects.js';
import { t, locale } from './i18n.js';

const nf = (v, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString(locale() === 'en-XA' ? 'en' : locale());

/** A short mark of a text (FNV-1a, 32 bit) with its length: enough to see that something changed. */
function mark(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36) + '.' + s.length; }

export function mountPrintStudy(ctx) {
  const { el, pc, stage, panel, offsets } = ctx;
  const P = () => panel.light;
  const record = () => ctx.choice()?.study || null;
  const bodies = () => stage.objects().filter((o) => o.src?.kind === 'body' && offsets.has(o.src.id));
  // with load cases (MW.1799) the study's `loads` follow the case shown: looking at another case is not a change
  const studyText = (s) => (s?.cases ? { ...s, loads: null, caseShown: null, cases: s.cases.map((c) => (c.id === s.caseShown ? { ...c, loads: s.loads } : c)) } : s || null);
  const from = () => mark(JSON.stringify([pc.part?.features || [], pc.part?.params || null, studyText(pc.part?.studies?.simulation), pc.part?.studies?.environment || null]));

  /** Each copy of each body on the bed: the way to the bed and which points of the part are its own. */
  function targets() {
    const list = bodies(), boxes = list.map((o) => ({ src: o.src.id, ...offsets.get(o.src.id) }));
    const owner = (c) => {
      const q = toPrinter(c);
      const away = (b) => Math.hypot(...[0, 1, 2].map((k) => Math.max(0, b.lo[k] - q[k], q[k] - b.hi[k])));
      const size = (b) => (b.hi[0] - b.lo[0]) * (b.hi[1] - b.lo[1]) * (b.hi[2] - b.lo[2]);
      return boxes.slice().sort((a, b) => (away(a) > 1 || away(b) > 1 ? away(a) - away(b) : size(a) - size(b)))[0]?.src;
    };
    return list.map((o) => ({ laid: ctx.light.mapsOf(o).laid, within: { min: o.min, max: o.max }, has: list.length > 1 ? (c) => owner(c) === o.src.id : null }));
  }

  const state = () => studyForPrint(pc);
  /** Why nothing can be worked out, or null. A study that only has to be solved (again) is not a refusal: the window offers that. */
  function refusal(s = state()) {
    if (P().resin()) return t('mw1800.no.resin');
    if (P().extras().vase) return t('mw1800.no.vase');
    if (s.state === 'assembly') return t('mw1800.no.assembly');
    if (s.state === 'kind') return t('mw1800.no.kind');
    if (s.state === 'coarse') return t('mw1800.no.coarse');
    if (s.state === 'solver') return t('mw1800.no.solver');
    if (s.state === 'busy') return t('mw1800.no.busy');
    const objs = stage.objects();
    if (!objs.length) return t('mw1800.no.bed');
    const off = checkPlate(objs, P().job().bed).off;
    return off.length ? t('mw1800.no.off', { names: off.map((i) => objs[i].name).slice(0, 3).join(', ') }) : null;
  }
  const whyNot = (s) => refusal(s) || (s.state === 'ready' ? null : t('mw1800.state.' + s.state));

  const others = () => P().extras().regions.filter((r) => !r.study);
  function plan(opts = {}) {
    const s = state(), no = whyNot(s);
    if (no) return { ok: false, why: no, state: s.state };
    const rec = record();
    const levels = levelsOf(opts.levels ?? rec?.levels), minSize = opts.minSize ?? rec?.minSize ?? MIN_SIZE, minShare = opts.minShare ?? rec?.minShare ?? MIN_SHARE;
    const result = studyPlan({ elements: s.result.elements, yield: s.result.material.yield }, { job: P().job(), levels, minSize, minShare, targets: targets(), max: Math.min(MAX_BOXES, MAX_REGIONS - others().length) });
    return { ok: true, ...result, given: levels, minSize, minShare, cases: s.cases || 1, state: 'ready' };
  }

  // ---- changing: the model keeps the regions and the record in one write
  const snapshot = () => ({ extras: ctx.choice()?.extras || null, study: record() });
  function write(s, label) {
    const next = { ...(ctx.choice() || {}) };
    if (s.extras) next.extras = s.extras; else delete next.extras;
    if (s.study) next.study = s.study; else delete next.study;
    ctx.setChoice(next, label);
    ctx.redraw();
  }
  function change(label, fn) {
    const was = snapshot();
    fn();
    const now = snapshot();
    stage.note(label, () => write(was, label), () => write(now, label));
    ctx.redraw();
  }
  const withRegions = (boxes) => {
    const x = P().extras(), stored = ctx.choice()?.extras || {};
    const marked = (stored.regions || []).filter((r) => r.kind === 'body').slice(0, x.regions.filter((r) => r.kind === 'body').length);
    const all = [...marked, ...boxes.filter((r) => r.kind === 'box')];
    const out = { ...(x.vase ? { vase: true } : {}), ...(x.pauses.length ? { pauses: x.pauses } : {}), ...(all.length ? { regions: all } : {}) };
    return Object.keys(out).length ? out : null;
  };

  function apply(opts = {}) {
    const p = plan(opts);
    if (!p.ok) return p;
    if (!p.regions.length) return { ok: false, why: t('mw1800.nothing'), plan: p };
    const study = { sig: ctx.light.signature(), from: from(), levels: p.given, minSize: p.minSize, minShare: p.minShare };
    change(t('mw1800.undo'), () => write({ extras: withRegions([...others(), ...p.regions]), study }, t('mw1800.undo')));
    const message = t('mw1800.applied', { n: p.regions.length });
    ctx.say(message);
    return { ok: true, plan: p, message };
  }

  function putBack() {
    if (!record() && !P().extras().regions.some((r) => r.study)) return { ok: false };
    change(t('mw1800.undo.back'), () => write({ extras: withRegions(others()), study: null }, t('mw1800.undo.back')));
    ctx.say(t('mw1800.restored'));
    return { ok: true };
  }

  function status() {
    const rec = record(), n = P().extras().regions.filter((r) => r.study).length;
    return rec && n ? { applied: true, regions: n, stale: rec.sig !== ctx.light.signature() || rec.from !== from() } : { applied: false, regions: n, stale: false };
  }

  const solve = (opts) => solveForPrint(pc, opts);

  // ---- the window
  let dialog = null;
  function open() {
    dialog?.close();
    const first = state(), no = refusal(first);
    if (no) { ctx.say(no, true); return; }
    const rec = record();
    const form = { levels: levelsOf(rec?.levels), minSize: rec?.minSize ?? MIN_SIZE, minShare: rec?.minShare ?? MIN_SHARE };
    const body = el('div', { className: 'pc-dialog-text', style: 'max-height:60vh;overflow:auto', dataset: { pstBody: '' } });
    const abort = new AbortController();
    const close = () => dialog?.close();
    const applyBtn = el('button', { type: 'button', className: 'btn-plot btn-sm-cc', dataset: { pstAccept: '' }, onclick: () => { const r = apply(form); if (r.ok) close(); else message(r.why); } }, t('mw1800.accept'));
    const message = (text) => { body.querySelector('[data-pst-message]')?.remove(); body.append(el('p', { className: 'ps-error', dataset: { pstMessage: '' } }, text)); };
    const note = (text, data) => el('p', { className: 'pc-note', ...(data ? { dataset: data } : {}) }, text);
    const number = (value, lo, hi, step, data, set) => {
      const input = el('input', { type: 'number', className: 'pc-input', style: 'width:5.2em', min: String(lo), max: String(hi), step, value: String(value), dataset: data });
      input.addEventListener('change', () => { const v = Number(input.value); if (input.value !== '' && Number.isFinite(v)) set(Math.min(hi, Math.max(lo, v))); draw(); });
      return input;
    };
    function draw() {
      const s = state(), why = refusal(s);
      applyBtn.disabled = true;
      if (why) { body.replaceChildren(note(why, { pstState: s.state })); ctx.preview([]); return; }
      if (s.state === 'nostudy') {
        body.replaceChildren(note(t('mw1800.state.nostudy'), { pstState: 'nostudy' }), el('button', { type: 'button', className: 'btn-line btn-xs-cc', dataset: { pstOpenSim: '' }, onclick: () => { close(); ctx.openSimulation(); } }, t('mw1800.open_sim')));
        ctx.preview([]);
        return;
      }
      if (s.state !== 'ready') {
        const progress = note('', { pstProgress: '' });
        const go = el('button', { type: 'button', className: 'btn-plot btn-xs-cc', dataset: { pstSolve: '' }, onclick: async () => {
          go.disabled = true;
          progress.textContent = t('mw1800.solving', { n: 0 });
          try { await solve({ signal: abort.signal, onProgress: (v) => { progress.textContent = t('mw1800.solving', { n: Math.round(100 * v) }); } }); if (dialog) draw(); }
          catch (e) { if (dialog) { go.disabled = false; progress.textContent = ''; message(String(e.message || e)); } }
        } }, t('mw1800.solve'));
        body.replaceChildren(note(t('mw1800.state.' + s.state), { pstState: s.state }), go, progress);
        ctx.preview([]);
        return;
      }
      const p = plan(form);
      const th = (text) => el('th', { scope: 'col', style: 'text-align:left;padding:0 8px 2px 0' }, text), td = (...c) => el('td', { style: 'padding:2px 8px 2px 0;vertical-align:top' }, ...c);
      const rows = p.levels.map((row, i) => el('tr', { dataset: { pstLevel: String(i), pstBoxes: String(row.boxes), pstWhy: row.why || '' } },
        td(String(i + 1)),
        td(number(form.levels[i].share, 1, 200, '5', { pstShare: String(i) }, (v) => { form.levels[i].share = v; form.levels = levelsOf(form.levels); })),
        td(number(form.levels[i].infill, 0, 100, '5', { pstInfill: String(i) }, (v) => { form.levels[i].infill = v; })),
        td(number(form.levels[i].walls, 1, 20, '1', { pstWalls: String(i) }, (v) => { form.levels[i].walls = Math.round(v); })),
        td(el('span', {}, t('mw1800.result', { pct: nf(row.part * 100, row.part && row.part < 0.01 ? 2 : 1), n: row.boxes })), row.why ? el('div', { className: 'pc-note' }, t('mw1800.why.' + row.why)) : null)));
      const several = bodies().length > 1 && !ctx.choice()?.material && !ctx.choice()?.bodies && objectsMode(pc.part?.printObjects) !== 'one';
      body.replaceChildren(...[
        note(t('mw1800.intro')),
        p.cases > 1 ? note(t('mw1800.worst', { n: p.cases }), { pstCases: String(p.cases) }) : null,
        note(t('mw1800.peak', { peak: nf(p.peak, p.peak < 10 ? 2 : 1), yield: nf(p.yield, 1), pct: nf(p.peak / p.yield * 100, p.peak / p.yield < 0.1 ? 2 : 0) }), { pstPeak: String(p.peak / p.yield) }),
        el('table', { dataset: { pstTable: '' } }, el('thead', {}, el('tr', {}, th(t('mw1800.col.level')), th(t('mw1800.col.share')), th(t('mw1800.col.infill')), th(t('mw1800.col.walls')), th(t('mw1800.col.result')))), el('tbody', {}, ...rows)),
        el('label', { className: 'pc-field' }, el('span', {}, t('mw1800.min_size')), number(form.minSize, 0, 100, '1', { pstMinSize: '' }, (v) => { form.minSize = v; })),
        el('label', { className: 'pc-field' }, el('span', {}, t('mw1800.min_share')), number(form.minShare, 0, 20, '0.1', { pstMinShare: '' }, (v) => { form.minShare = v; })),
        note(t('mw1800.share_note', { pct: nf(form.minShare, 2) })),
        note(t('mw1800.total', { n: p.regions.length }), { pstRegions: JSON.stringify(p.regions) }),
        several ? note(t('mw1800.one_object'), { pstOneObject: '' }) : null,
      ].filter(Boolean));
      applyBtn.disabled = !p.regions.length;
      ctx.preview(p.regions.map((r) => ({ min: [r.x - r.w / 2, r.y - r.d / 2, r.z], max: [r.x + r.w / 2, r.y + r.d / 2, r.z + r.h] })));
    }
    const back = status().regions ? el('button', { type: 'button', className: 'btn-line btn-sm-cc', dataset: { pstBack: '' }, onclick: () => { putBack(); close(); } }, t('mw1800.putback')) : null;
    // not modal: the boxes on the part stay in sight and the view can be turned while the window is open
    const dlg = el('dialog', { className: 'pc-dialog', 'aria-labelledby': 'pst-h', dataset: { pstDialog: '' } },
      el('div', { className: 'pc-dialog-head' }, el('h2', { className: 'pc-h', id: 'pst-h' }, t('mw1800.title'))),
      body,
      el('div', { className: 'pc-dialog-foot' }, applyBtn, back, el('button', { type: 'button', className: 'btn-line btn-sm-cc', dataset: { pstCancel: '' }, onclick: close }, t('mw1800.cancel'))));
    dlg.style.cssText = 'width:min(500px,94vw);max-height:86vh;z-index:1050';   // the app shell places dialogs (movable by the title)
    dlg.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } });
    dlg.addEventListener('close', () => { abort.abort(); ctx.preview([]); dlg.remove(); if (dialog === dlg) dialog = null; });
    dialog = dlg;
    document.body.append(dlg);
    draw();
    dlg.show();
  }

  return { state, refusal, plan, apply, putBack, status, solve, open, dispose() { dialog?.close(); } };
}
