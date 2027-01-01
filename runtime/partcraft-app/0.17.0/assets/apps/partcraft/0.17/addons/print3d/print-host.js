/* SPDX-License-Identifier: Apache-2.0 */
/**
 * print-host.js — World BIM Platform as a host of the print stage (roadmap PS.7; docs/PRINTSTAGE-HOST-CONTRACT.md; lib/printstage's copy in printstage/).
 * The stage is a print LAYOUT beside the part: the part's bodies (or an assembly's parts) lie on the printer's bed as copies, are laid flat, turned,
 * arranged and sent. Nothing here changes the part. The layout has its own undo (Undo layout / Redo layout in the card).
 * A body that is not a closed solid is left off the bed and named, with the reason (bodies.js).
 *
 *   mountPrintStage({ pane, pc, THREE, t, el, print, fileName, load, save, moreSlicers, moreLinks }) → { open(), close(), stage, host, draw(), sync(), addItem() , dispose() }
 *   pc = window.partcraft
 */
import { printStagePanel } from './printstage/ps-panel.js';
import { meshFromTriangles, weld, threeMF } from '../../print3d.js';
import { objectsMode } from '../../print-objects.js';   // 0.16 MW.1761
import { seeThroughOf } from '../../export-mesh.js';
import { asmAsOne } from '../../print-colors-choice.js';
import { createStage, hostOf } from './printstage/ps-stage.js';
import { arrange } from './printstage/ps-arrange.js';
import { bodiesOf, centred } from './bodies.js';
import { mountPrintLight } from '../../print-light-ui.js';   // MW.1640: Use less filament
import { lightWord } from '../../print-light-words.js';
import { mountPrintStudy } from '../../print-study-ui.js';   // MW.1800: Infill from study
import { haveReady, heldOff, listText } from './have-ready.js';   // MW.1557
import { t as appT } from '../../i18n.js';   // MW.1557: the lists' words are World BIM Platform's own
import { cleanChoice, cleanNamedSettings } from '../../print-lists.js';
import { PRINT_DEFAULTS } from '../../asm-print-plate.js';
import { applyMat } from '../../vec.js';
import { triangleColors } from '../../face-colors.js';
import { markPart } from '../../threemf-part.js';   // MW.1359
import { mountSupportMarks, supportColor } from '../../support-marks-ui.js';
import { mergeParts, rowsOf, countOf, FIELD_KEYS } from '../../slicer-keep.js';
import { filamentList, filamentKeys } from '../../print-filaments.js';
import { bodyOwnMaterial } from '../../print-lists.js';

const MM = 1;
const BOUGHT_KEY = 'partcraft.print.bought';   // MW.1557: "Put bought parts on the bed too", kept for the session
const ZUP = (p) => [p[0], p[2], -p[1]];   // a bed point → World BIM Platform's world (Y up): the inverse of bodies.js toPrinter

export function mountPrintStage({ pane, pc, THREE, t, el, print, fileName, load, save, moreSlicers, moreLinks }) {
  const view = pc.view;
  const offsets = new Map();   // MW.1640: body src → { c: what centred() took away, lo, hi } in printer coordinates
  let light = null, fromStudy = null;
  let previewBoxes = [];   // MW.1800: the boxes of the plan being reviewed
  let regionBoxes = [];
  let bed = null, open = false, small = false, selected = null, seen = null, lastNote = null, left = [], notBuilt = null, mfPromise = null;
  const pick = (id) => { selected = id; draw(); paint(); };
  const stage = createStage({ select: pick });
  const OVERLAY = 'print-stage';
  let putBought = false;
  try { putBought = sessionStorage.getItem(BOUGHT_KEY) === '1'; } catch { /* no storage */ }
  let dropped = [], only = null;   // only (MW.1281): the one body sent from the body menu
  const marksUi = mountSupportMarks({
    pc, THREE, el, t, redraw: () => draw(),
    showPart: (on) => { view.setPartVisible(on); if (on) view.setOverlay(OVERLAY, null); else paint(); },
  });
  if (!document.querySelector('link[data-ps-css]')) document.head.append(el('link', { rel: 'stylesheet', href: new URL('./printstage/ps-panel.css', import.meta.url).href, dataset: { psCss: '' } }));

  // ---- drawing the bed and what lies on it in the view (scene = Y up)
  function paint() {
    if (!open || !bed || marksUi.marking()) { view.setOverlay(OVERLAY, null); return; }
    const g = new THREE.Group();
    const [bx, by] = bed;
    const lines = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, bx, 0, 0, bx, 0, 0, bx, 0, -by, bx, 0, -by, 0, 0, -by, 0, 0, -by, 0, 0, 0], 3));
    g.add(new THREE.LineSegments(lines, new THREE.LineBasicMaterial({ color: 0x34404e })));
    for (const o of stage.objects()) {
      const tris = stage.tris(o.id), pos = new Float32Array(tris.length * 9);
      tris.forEach((tri, i) => tri.forEach((p, k) => { const q = ZUP(p); pos.set(q, i * 9 + k * 3); }));
      const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.computeVertexNormals();
      const on = o.id === selected;
      const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: on ? 0xe0872b : 0x8fa3b8, roughness: 0.7, metalness: 0.05, side: THREE.DoubleSide }));
      mesh.userData.stageId = o.id;
      g.add(mesh);
      // MW.1359: the marked triangles of this copy, tinted
      for (const mode of ['enforce', 'block']) {
        const at = [];
        stage.tris(o.id).forEach((tri) => { if (tri.support === mode) for (const p of tri) at.push(...ZUP(p)); });
        if (!at.length) continue;
        const tint = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
        g.add(new THREE.Mesh(tint, new THREE.MeshBasicMaterial({ color: supportColor(mode), transparent: true, opacity: 0.6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })));
      }
    }
    for (const r of [...regionBoxes, ...previewBoxes]) {
      const [a, b] = [r.min, r.max], pts = [], c = (i, j, k) => ZUP([i ? b[0] : a[0], j ? b[1] : a[1], k ? b[2] : a[2]]);
      for (const [p, q] of [[0, 0], [0, 1], [1, 0], [1, 1]]) pts.push(...c(0, p, q), ...c(1, p, q), ...c(p, 0, q), ...c(p, 1, q), ...c(p, q, 0), ...c(p, q, 1));
      g.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), new THREE.LineBasicMaterial({ color: 0x1e48c8 })));
    }
    view.setOverlay(OVERLAY, g);
  }
  function frame() {
    if (!bed) return;
    view.setExtraBounds({ min: [0, 0, -bed[1]], max: [bed[0], Math.min(bed[2], Math.max(bed[0], bed[1]) / 2), 0] });
    view.view('iso');
  }

  // ---- taking the part's bodies
  async function manifold() {
    if (!mfPromise) mfPromise = import('manifold-3d').then(async (m) => { const M = await m.default(); M.setup(); return M; });
    return mfPromise;
  }
  // MW.882: the color of each triangle as the person gave it: a face's own color, else the one an imported file gave it, else the copy's own (assembly); null = none
  const paintOf = ({ mesh, faces, part, inst }) => {
    const face = triangleColors(part?.faceColors, faces, mesh), styled = mesh?.triStyle && mesh.styles?.some((x) => x && x.colour);
    if (!face && !styled && !inst?.color) return null;
    const n = (mesh.indices?.length || 0) / 3, own = /^#[0-9a-f]{6}$/i.test(inst?.color || '') ? inst.color.toLowerCase() : null;
    return Array.from({ length: n }, (_, k) => face?.[k] || (styled ? mesh.styles[mesh.triStyle[k]]?.colour?.toLowerCase() || null : null) || own);
  };
  const bodiesNow = () => bodiesOf({ regen: pc.regen, part: pc.part, mode: pc.mode, asm: pc.asm, builds: pc.asmBuilds, world: pc.asmPlace?.world, applyMat, paint: paintOf, mark: markOf, only, bought: putBought });
  // MW.1359: the part's support marks, on the mesh the stage takes (a sketch area cuts it along its outline)
  const markOf = ({ mesh, regen, part }) => (part?.supportMarks?.length ? markPart(part, regen, mesh) : { mesh, support: null });
  // colors given to faces or copies do not rebuild the part: the watch below reads them again when they change
  let paintSeen = '';
  // MW.1557: what decides which copies lie on the bed and what the two lists say
  const listKey = () => [(pc.asm?.instances || []).map((i) => [i.id, i.part, !!i.out, !!pc.asmBuilds?.get(i.part)?.mesh]),
    Object.entries(pc.asm?.parts || {}).map(([id, p]) => [id, p.name, p.cfg?.name, p.number, p.description, !!p.bought, p.fastener?.kind]), pc.asm?.bomExtra || []];
  const paintKey = () => JSON.stringify(pc.mode === 'assembly' ? [listKey(), (pc.asm?.instances || []).map((i) => i.color || ''), Object.values(pc.asm?.parts || {}).map((p) => [p.part?.faceColors || null, p.part?.supportMarks || null])] : [pc.part?.faceColors || null, (pc.part?.supportMarks || []).map((m) => [m.mode, m.on])]);
  function sync(first = false) {
    paintSeen = paintKey();
    if (only && (pc.mode === 'assembly' || (pc.regen && !(pc.regen.bodies || []).some((b) => b.id === only)))) only = null;
    const r = bodiesNow();
    left = r.left; notBuilt = r.notBuilt;
    if (r.notBuilt !== null && !r.bodies.length) {
      for (const o of stage.objects()) if (o.src?.kind === 'body') stage.forget(o.id);
      seen = pc.regen; paint(); draw(); return;
    }
    const have = new Map(stage.objects().filter((o) => o.src?.kind === 'body').map((o) => [o.src.id, o.id]));
    const want = new Set(r.bodies.map((b) => b.id));
    let fresh = 0;
    for (const [src, id] of have) if (!want.has(src)) stage.forget(id);
    offsets.clear();
    for (const b of r.bodies) {
      const c = centred(b.tris), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (const tri of b.tris) for (const q of tri) for (let k = 0; k < 3; k++) { if (q[k] < lo[k]) lo[k] = q[k]; if (q[k] > hi[k]) hi[k] = q[k]; }
      offsets.set(b.id, { c: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]], lo, hi });
      if (have.has(b.id)) { stage.replaceMesh(have.get(b.id), c.tris, b.colors || null, b.support || null); stage.rename(have.get(b.id), b.name); }
      else { stage.place(b.name, c.tris, { scale: 1, at: [0, 0], src: { kind: 'body', id: b.id }, colors: b.colors || null, support: b.support || null }); fresh++; }
    }
    if (fresh) layoutNew();
    if (first) stage.resetHistory();
    light?.follow();   // MW.1640
    seen = pc.regen;
    lastNote = only && r.bodies.length ? t('ps.pc.only', { name: r.bodies[0].name }) : fresh && !first ? t('ps.pc.changed', { n: r.bodies.length }) : null;
    paint(); draw();
  }
  /** Things that just arrived go onto free parts of the bed, without moving what was already placed. */
  function layoutNew() {
    const objs = stage.objects();
    const lay = arrange(objs.map((o) => [o.max[0] - o.min[0], o.max[1] - o.min[1], o.max[2] - o.min[2]]), bed || stage_bed());
    stage.batch(t('ps.pc.undo.layout'), () => objs.forEach((o, i) => { const a = lay.at[i]; if (a) stage.moveTo(o.id, a[0] + (o.max[0] - o.min[0]) / 2, a[1] + (o.max[1] - o.min[1]) / 2); stage.drop(o.id); }));
  }
  const stage_bed = () => (panel.job ? panel.job().bed : [220, 220, 250]);

  // MW.788: the named print settings kept in the file, one more key of the part's (or assembly's) print record
  const choiceNow = () => (pc.mode === 'assembly' ? pc.asm?.print?.choice : pc.part?.printChoice) || null;
  const partSet = {
    get: () => cleanNamedSettings(choiceNow()?.settings),
    set: (value) => {
      const next = { ...(choiceNow() || {}) };
      if (value) next.settings = value; else delete next.settings;
      setChoice(next, t('ps.set.undo'));
    },
  };
  let setSeen = null;
  const keptKey = () => JSON.stringify([choiceNow()?.study || null, partSet.get(), linesNow(), pc.part?.print3mfKept?.from || null, pc.part?.supportOnlyMarked || null, pc.part?.supportMarks || null, choiceNow()?.extras || null, choiceNow()?.light || null]);
  const setChoice = (next, label) => {
    const clean = cleanChoice(next);
    if (JSON.stringify(clean) === JSON.stringify(choiceNow())) return;
    if (pc.mode === 'assembly') pc.commitAsm(label, () => {
      pc.asm.print = { ...PRINT_DEFAULTS(), ...(pc.asm.print || {}) };
      if (clean) pc.asm.print.choice = clean; else delete pc.asm.print.choice;
    });
    else pc.commitView(label, () => { if (clean) pc.part.printChoice = clean; else delete pc.part.printChoice; });
  };
  const linesNow = () => choiceNow()?.more || [];

  // MW.1359: what an opened 3MF left under Metadata/: a line, a list to look through, and Remove
  function keptRow() {
    const kept = pc.mode === 'assembly' ? null : pc.part?.print3mfKept;
    if (!kept) return null;
    const n = countOf(kept);
    return el('p', { className: 'pc-note ps-note', dataset: { psKept: String(n.files), psKeptValues: String(n.values) } }, t('ps.kept.line', n), ' ',
      el('button', { type: 'button', className: 'pc-linkbtn', dataset: { psKeptView: '' }, onclick: () => viewKept(kept) }, t('ps.kept.view')), ' ',
      el('button', { type: 'button', className: 'pc-linkbtn', dataset: { psKeptRemove: '' }, onclick: () => { pc.commitView(t('ps.kept.undo'), () => { delete pc.part.print3mfKept; }); draw(); } }, t('ps.kept.remove')));
  }
  function viewKept(kept) {
    const rows = rowsOf(kept), body = el('tbody', {});
    const fill = (q) => {
      const found = rows.filter((r) => !q || (r.file + ' ' + r.key + ' ' + r.value).toLowerCase().includes(q.toLowerCase()));
      body.replaceChildren(...found.slice(0, 1000).map((r) => el('tr', { dataset: { psKeptRow: r.key } }, el('td', {}, r.file.slice(9)), el('td', {}, r.key), el('td', { style: 'overflow-wrap:anywhere' }, r.value.length > 300 ? r.value.slice(0, 300) + ' …' : r.value))));
    };
    fill('');
    const search = el('input', { type: 'search', className: 'pc-input', placeholder: t('ps.kept.search'), 'aria-label': t('ps.kept.search'), dataset: { psKeptSearch: '' } });
    search.addEventListener('input', () => fill(search.value));
    const dlg = el('dialog', { className: 'pc-dialog', 'aria-labelledby': 'ps-kept-h', dataset: { psKeptDialog: '' } },
      el('div', { className: 'pc-dialog-head' }, el('h2', { className: 'pc-h', id: 'ps-kept-h' }, t('ps.kept.title', { name: kept.from }))),
      el('div', { className: 'pc-dialog-text', style: 'max-height:60vh;overflow:auto' }, search,
        el('table', { className: 'pc-table' }, el('thead', {}, el('tr', {}, ...['ps.kept.col.file', 'ps.kept.col.key', 'ps.kept.col.value'].map((k) => el('th', {}, t(k))))), body)),
      el('div', { className: 'pc-dialog-foot' }, el('button', { type: 'button', className: 'btn-plot btn-sm-cc', onclick: () => dlg.close() }, t('ps.kept.close'))));
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
  }
  // MW.1640: vase mode, pauses and stronger regions stay with the model; a body that marks a region is named by its source, not its place on the bed
  const srcOf = (id) => stage.objects().find((o) => String(o.id) === String(id))?.src?.id;
  const stageIdOf = (src) => stage.objects().find((o) => o.src?.id === src)?.id;
  const extras = {
    get: () => {
      const kept = choiceNow()?.extras;
      return kept ? { 0: { ...kept, regions: (kept.regions || []).map((r) => (r.kind === 'body' ? { kind: 'body', id: stageIdOf(r.src) ?? r.src, walls: r.walls, infill: r.infill } : r)) } } : null;
    },
    set: (value) => {
      const x = value?.[0], next = { ...(choiceNow() || {}) };
      if (x) next.extras = { ...x, regions: (x.regions || []).map((r) => (r.kind === 'body' ? { kind: 'body', src: srcOf(r.id) ?? String(r.id), walls: r.walls, infill: r.infill } : r)) };
      else delete next.extras;
      setChoice(next, lightWord('undo.extras'));
    },
  };
  const host = hostOf(stage, {
    partSet, extras,
    el, t,
    cls: { block: 'pc-block ps-block', note: 'pc-note ps-note', head: 'pc-props-sub ps-head', btn: 'btn-line btn-xs-cc', primary: 'btn-plot btn-xs-cc', link: 'pc-linkbtn', select: 'pc-input', input: 'pc-input', error: 'ps-error', list: 'ps-list', row: 'ps-row', field: 'ps-field', check: 'ps-check', send: 'ps-send', steps: 'ps-steps' },
    showBed: (b) => { bed = b; paint(); frame(); },
    regionActions: () => (pc.mode === 'assembly' ? [] : [el('button', { type: 'button', className: 'btn-line btn-xs-cc', dataset: { psStudyHere: '' }, onclick: () => fromStudy.open() }, appT('mw1800.button'))]),
    showRegions: (list) => { if (JSON.stringify(list) !== JSON.stringify(regionBoxes)) { regionBoxes = list; paint(); } },
    manifold,
    // one bed, so no plates: the 3MF of what lies on it, with the settings and regions the panel passes in
    threeMF: (tris, name, extra = [], modifiers = null) => {
      const mesh = (list) => weld(meshFromTriangles(list.map((p) => ({ p }))), 1e-4);
      // MW.1359: the support marks of the triangles, a filament per body when a material is chosen, the settings kept from a slicer's file
      const supportsOf = (list, w, object) => ['enforce', 'block'].map((mode) => ({ object, mode, tris: Uint32Array.from([...w.from].flatMap((from, k) => (list[from].support === mode ? [k] : []))) })).filter((x) => x.tris.length);
      const welded = (list) => weld(meshFromTriangles(list.map((p) => ({ p }))), 1e-4, { from: true });
      const assembly = pc.mode === 'assembly', part = assembly ? null : pc.part, choice = choiceNow();
      const byObject = new Map();
      for (const tri of tris) { if (!byObject.has(tri.obj)) byObject.set(tri.obj, []); byObject.get(tri.obj).push(tri); }
      let objects = null, slots = null, supports = [], force = null, main = null;
      // MW.1761: the part's choice of objects (each body its own, all as one) and the see-through of its bodies
      const names = new Map(stage.objects().map((o) => [o.id, o]));
      const mode = assembly ? (asmAsOne() ? 'one' : 'setup') : objectsMode(part?.printObjects);
      const see = part ? seeThroughOf(part) : null;
      const alphaOfObject = (id) => { const src = names.get(id)?.src?.id || ''; return see ? see(src.startsWith('b:') ? src.slice(2) : 'f0') : 1; };
      const together = mode === 'one';
      if (choice?.material || choice?.bodies) {
        const groups = [...byObject].map(([id, list]) => ({ id, o: names.get(id), list, w: welded(list) }));
        const plan = filamentList(groups.map((g) => {
          const src = g.o?.src?.id || '', own = src.startsWith('b:') ? bodyOwnMaterial(choice, src.slice(2)) : null;
          return { material: own || choice.material || null, colors: [...g.w.from].map((k) => g.list[k].color || null) };
        }), { printer: choice.printer || null, numbers: part?.filaments || null });
        objects = groups.map((g) => ({ name: g.o?.name || name, mesh: g.w, alpha: alphaOfObject(g.id) }));
        groups.forEach((g, n) => supports.push(...supportsOf(g.list, g.w, n)));
        slots = { list: plan.list.map((f) => ({ color: f.color, name: f.preset.orca })), objects: plan.objects, tris: plan.tris };
        force = filamentKeys(plan.list, { printer: choice.printer || null, nozzle: choice.nozzle });
      } else if (!modifiers?.list?.length && byObject.size > 1 && (mode !== 'setup' || [...byObject.keys()].some((id) => alphaOfObject(id) < 1))) {
        const groups = [...byObject].map(([id, list]) => ({ id, list, w: welded(list) }));
        objects = groups.map((g) => ({ name: names.get(g.id)?.name || name, mesh: g.w, alpha: alphaOfObject(g.id) }));
        groups.forEach((g, n) => supports.push(...supportsOf(g.list, g.w, n)));
      } else {
        main = welded(tris);
        supports = supportsOf(tris, main, 0);
        const one = byObject.size === 1 ? alphaOfObject([...byObject.keys()][0]) : 1;
        if (one < 1 && !modifiers?.list?.length) objects = [{ name, mesh: main, alpha: one }];   // stronger regions need the one merged model
      }
      dropped = [];
      const finish = (parts, ids) => {
        const merged = mergeParts(parts, part?.print3mfKept || null, { lines: linesNow(), force, only: !!part?.supportOnlyMarked && !!part.supportMarks?.some((m) => m.mode === 'enforce'), objects: ids });
        dropped = merged.dropped;
        return merged.parts;
      };
      return threeMF(main, { name, extra, objects, slots, supports, finish, together, modifiers: modifiers && { family: modifiers.family, list: modifiers.list.map((r) => ({ ...r, mesh: mesh(r.tris) })) } });
    },
    moreLines: { get: () => linesNow(), set: (list) => { const next = { ...(choiceNow() || {}) }; if (list.length) next.more = list; else delete next.more; setChoice(next, t('ps.more.undo')); } },
    // MW.1359: a setting the person changes in the panel wins over the kept file's value of it
    touched: (fields) => {
      const kept = pc.mode === 'assembly' ? null : pc.part?.print3mfKept;
      const fresh = fields.filter((f) => FIELD_KEYS[f] && !(kept?.touched || []).includes(f));
      if (kept && fresh.length) pc.commitView(t('ps.set.undo'), () => { pc.part.print3mfKept = { ...kept, touched: [...(kept.touched || []), ...fresh] }; });
    },
    marksNote: () => (pc.mode !== 'assembly' && pc.part?.supportMarks?.length ? t('ps.smark.engine') : null),
    saveNotes: () => (dropped.length ? [t('ps.kept.dropped', { list: dropped.map((n) => n.slice(9)).join(', ') })] : []),
    worker: (() => { try { const m = import.meta.resolve?.('manifold-3d'); return m ? { url: new URL('./printstage/ps-worker.js', import.meta.url).href, manifoldUrl: m } : null; } catch { return null; } })(),
    fetchFn: (...a) => fetch(...a),
    serial: navigator.serial || null,
    load, save, moreSlicers, moreLinks,
    studio: window.cadcraftStudio?.engines || null,
    download: (name, text, type) => { const a = el('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); },
    print, fileName,
    confirm: (paragraphs, opts = {}) => new Promise((done) => {
      let yes = false;
      const finish = (v) => { yes = v; dlg.close(); };
      const dlg = el('dialog', { className: 'pc-dialog', 'aria-labelledby': 'ps-ask-h', dataset: { psConfirm: '' } },
        el('div', { className: 'pc-dialog-head' }, el('h2', { className: 'pc-h', id: 'ps-ask-h' }, opts.title || t('ps.send.button'))),
        el('div', { className: 'pc-dialog-text' }, ...paragraphs.map((x) => el('p', {}, x))),
        el('div', { className: 'pc-dialog-foot' },
          el('button', { type: 'button', className: 'btn-plot btn-sm-cc', dataset: { psYes: '' }, onclick: () => finish(true) }, opts.yes || t('ps.send.button')),
          el('button', { type: 'button', className: 'btn-line btn-sm-cc', dataset: { psNo: '' }, onclick: () => finish(false) }, t('ps.send.cancel'))));
      dlg.addEventListener('close', () => { dlg.remove(); done(yes); });
      document.body.append(dlg);
      dlg.showModal();
      dlg.querySelector('[data-ps-no]').focus();
    }),
    rerender: () => { if (open) draw(); },
  });
  const panel = printStagePanel(host);
  light = mountPrintLight({ el, pc, view, stage, panel, offsets, choice: choiceNow, setChoice, load, save, redraw: () => { if (open) { paint(); draw(); } }, say: (text, error) => say(text, error) });
  // MW.1800: regions from the solved stress study
  fromStudy = mountPrintStudy({ el, pc, stage, panel, offsets, light, choice: choiceNow, setChoice, redraw: () => { if (open) { paint(); draw(); } }, say: (text, error) => say(text, error),
    preview: (list) => { previewBoxes = list; paint(); }, openSimulation: () => pc.setWorkspace?.('simulation') });
  function studyBlock() {
    if (pc.mode === 'assembly') return null;
    const s = fromStudy.status(), rows = [el('div', { className: 'ps-row' }, el('button', { type: 'button', className: 'btn-line btn-xs-cc', dataset: { psStudy: '' }, onclick: () => fromStudy.open() }, appT('mw1800.button')))];
    if (s.applied) rows.push(el('p', { className: 'pc-note ps-note', dataset: { psStudyLine: String(s.regions) } }, appT('mw1800.line', { n: s.regions }), ' ',
      el('button', { type: 'button', className: 'pc-linkbtn', dataset: { psStudyBack: '' }, onclick: () => fromStudy.putBack() }, appT('mw1800.putback'))));
    if (s.stale) rows.push(el('p', { className: 'ps-error', dataset: { psStudyStale: '' } }, appT('mw1800.stale'), ' ',
      el('button', { type: 'button', className: 'pc-linkbtn', dataset: { psStudyAgain: '' }, onclick: () => fromStudy.open() }, appT('mw1800.again'))));
    return el('div', { dataset: { psStudyBlock: '' } }, ...rows);
  }
  // MW.1640: the card's button, and the line that says the print was made lighter
  function lightBlock() {
    const s = light.status(), rows = [el('div', { className: 'ps-row' }, el('button', { type: 'button', className: 'btn-line btn-xs-cc', dataset: { psLight: '' }, onclick: () => light.open() }, lightWord('button')))];
    if (s.applied) rows.push(el('p', { className: 'pc-note ps-note', dataset: { psLightLine: String(s.regions) } }, lightWord('line', { walls: s.walls, infill: s.infill, n: s.regions }), ' ',
      el('button', { type: 'button', className: 'pc-linkbtn', dataset: { psLightBack: '' }, onclick: () => light.putBack() }, lightWord('putback'))));
    if (s.stale) rows.push(el('p', { className: 'ps-error', dataset: { psLightStale: '' } }, lightWord('stale'), ' ',
      el('button', { type: 'button', className: 'pc-linkbtn', dataset: { psLightAgain: '' }, onclick: () => { const r = light.apply(); if (!r.ok) say(r.why, true); } }, lightWord('again'))));
    return el('div', { dataset: { psLightBlock: '' } }, ...rows);
  }

  // ---- the card: the part's own controls above the shared panel
  const btn = (key, fn, extra = {}) => el('button', { type: 'button', className: 'btn-line btn-xs-cc', title: extra.title ? t(extra.title) : undefined, disabled: !!extra.disabled, dataset: extra.data || {}, onclick: fn }, t(key));
  function say(text, error = false) { lastNote = text; pc.status?.(text); draw(); void error; }
  // MW.1557: what to print with counts, and the screws, bought parts and own rows to have ready
  function listsBlock() {
    if (pc.mode !== 'assembly' || !pc.asm?.instances?.length) return [];
    const lists = haveReady(pc.asm, pc.asmBuilds);
    const table = (id, rows, kinds) => [el('h4', { className: 'pc-props-sub ps-head' }, appT('mw1557.' + id)),
      el('table', { style: 'width:100%;border-collapse:collapse;font-size:inherit', dataset: { psList: id } }, el('tbody', {}, ...rows.map((r) => el('tr', { dataset: { psListRow: r.name, psQty: String(r.qty), ...(r.kind ? { psKind: r.kind } : {}) } },
        el('td', { style: 'padding:1px 8px 1px 0;overflow-wrap:anywhere;width:100%' }, r.name), el('td', { style: 'padding:1px 8px;text-align:right;white-space:nowrap' }, r.unit ? r.qty + ' ' + r.unit : String(r.qty)), ...(kinds ? [el('td', { className: 'pc-note', style: 'padding:1px 0;white-space:nowrap;margin:0' }, appT('mw1557.kind.' + r.kind))] : [el('td', {})])))))];
    const held = heldOff(pc.asm).size;
    const box = el('input', { type: 'checkbox', checked: putBought, dataset: { psPutBought: '' } });
    box.addEventListener('change', () => {
      putBought = box.checked;
      try { sessionStorage.setItem(BOUGHT_KEY, putBought ? '1' : '0'); } catch { /* no storage */ }
      sync();
    });
    const rows = [
      ...(lists.print.length ? table('print', lists.print, false) : []),
      ...(lists.ready.length ? table('ready', lists.ready, true) : []),
    ];
    if (held) rows.push(el('p', { className: 'pc-note ps-note', dataset: { psHeld: String(putBought ? 0 : held) } }, appT(putBought ? 'mw1557.on_bed' : 'mw1557.left_off', { n: held })),
      el('label', { className: 'ps-check' }, box, ' ', appT('mw1557.put')));
    if (lists.print.length || lists.ready.length) rows.push(el('div', { className: 'ps-row' }, el('button', { type: 'button', className: 'btn-line btn-xs-cc', dataset: { psCopyList: '' }, onclick: () => copyList(listText(lists)) }, appT('mw1557.copy'))));
    return [el('div', { dataset: { psLists: '' } }, ...rows)];
  }
  function copyList(text) {
    const failed = () => say(appT('mw1557.copy_failed'), true);
    try { navigator.clipboard.writeText(text).then(() => say(appT('mw1557.copied')), failed); } catch { failed(); }
  }
  function ours() {
    const sel = stage.objects().find((o) => o.id === selected);
    const rows = [];
    rows.push(el('h3', { className: 'pc-props-sub ps-head' }, t('ps.pc.h')));
    rows.push(el('p', { className: 'pc-note ps-note' }, t(pc.mode === 'assembly' ? 'ps.pc.asm' : 'ps.pc.note')));
    if (notBuilt !== null && !stage.objects().length) rows.push(el('p', { className: 'ps-error', dataset: { psNotBuilt: '' } }, notBuilt ? t('ps.pc.notbuilt', { why: notBuilt }) : t('ps.pc.empty')));
    for (const l of left) rows.push(el('p', { className: 'ps-error', dataset: { psLeft: l.id } }, t('ps.pc.left', { name: l.name, why: t('ps.pc.why.' + l.why.kind, { n: l.why.n }) })));
    rows.push(...listsBlock());
    rows.push(lightBlock());
    const sb = studyBlock(); if (sb) rows.push(sb);
    rows.push(el('p', { className: 'pc-note ps-note', dataset: { psSelected: sel ? sel.id : '' } }, sel ? t('ps.pc.selected', { name: sel.name }) : t('ps.pc.pick')));
    rows.push(el('div', { className: 'ps-row' },
      btn('ps.pc.flat', () => flat(), { title: 'ps.pc.flat.title', disabled: !sel, data: { psFlat: '' } }),
      btn('ps.pc.turn', () => { stage.rotate(selected, 90); paint(); draw(); }, { title: 'ps.pc.turn.title', disabled: !sel, data: { psTurn: '' } }),
      btn('ps.pc.asdesigned', () => { stage.orient(selected, [[1, 0, 0], [0, 1, 0], [0, 0, 1]]); paint(); draw(); }, { title: 'ps.pc.asdesigned.title', disabled: !sel, data: { psAsDesigned: '' } })));
    rows.push(el('div', { className: 'ps-row' },
      btn('ps.pc.undo', () => { stage.undo(); paint(); draw(); }, { disabled: !stage.depth(), data: { psUndo: '' } }),
      btn('ps.pc.redo', () => { stage.redo(); paint(); draw(); }, { disabled: !stage.redoDepth(), data: { psRedo: '' } }),
      btn('ps.pc.refresh', () => { only = null; sync(); }, { title: 'ps.pc.refresh.title', data: { psRefresh: '' } })));
    if (lastNote) rows.push(el('p', { className: 'pc-note ps-note', role: 'status', dataset: { psPcNote: '' } }, lastNote));
    const kept = keptRow();
    if (kept) rows.push(kept);
    return el('div', { className: 'pc-block ps-block', dataset: { psPartcraft: '' } }, ...rows);
  }
  function flat() {
    const o = stage.objects().find((x) => x.id === selected);
    if (!o) return;
    const faces = stage.baseFaces(selected);
    if (!faces.length) { say(t('ps.pc.flat.none', { name: o.name })); return; }
    const r = stage.layFlat(selected);
    paint();
    say(r ? t('ps.pc.flat.done', { name: o.name, area: Math.round(r.area) }) : t('ps.pc.flat.already', { name: o.name }));
  }
  // taking out a field that has focus makes the browser blur it, and a change event on the way out asks for another draw: one at a time, the second after the first
  let drawing = false, drawAgain = false;
  function draw() {
    if (drawing) { drawAgain = true; return; }
    drawing = true;
    try { drawNow(); } finally { drawing = false; }
    if (drawAgain) { drawAgain = false; draw(); }
  }
  function drawNow() {
    if (!open || !pane.isConnected) return;
    const scroll = pane.scrollTop;
    setSeen = keptKey();
    const card = el('div', { className: 'ps-card', dataset: { printStage: '', helper: '' } },
      el('div', { className: 'ps-card-top' }, el('p', { className: 'pc-note ps-note' }, t('ps.eyebrow')),
        el('button', { type: 'button', className: 'pc-linkbtn', dataset: { psSmall: small ? '1' : '0' }, onclick: () => { small = !small; draw(); } }, t(small ? 'ps.show' : 'ps.hide')),
        el('button', { type: 'button', className: 'pc-linkbtn', dataset: { psClose: '' }, title: t('ps.close'), 'aria-label': t('ps.close'), onclick: close }, el('i', { className: 'bi bi-x-lg', 'aria-hidden': 'true' }))),
      ...(small ? [] : [ours(), marksUi.block()].filter(Boolean)),
      ...panel.panel({ small }));
    pane.replaceChildren(card);
    pane.scrollTop = scroll;
  }
  function close() {
    marksUi.stop(false);
    open = false; bed = null;
    view.setOverlay(OVERLAY, null); view.setPartVisible(true); view.setExtraBounds(null);
    pane.replaceChildren();
  }
  addEventListener('cc-print-slicers', () => { if (open) draw(); });
  // the part is rebuilt or the assembly changes under the stage: the bodies follow, their places stay
  const watch = setInterval(() => {
    if (!open) return;
    if (!pane.isConnected || pane.hidden) { marksUi.stop(false); if (bed) { view.setOverlay(OVERLAY, null); view.setPartVisible(true); bed = null; } return; }
    if ((pc.regen !== seen || paintKey() !== paintSeen) && pc.mode !== 'sketch') sync();
    else if (keptKey() !== setSeen) { light.follow(); draw(); if (marksUi.marking()) marksUi.overlay(); }   // MW.788: undo, or another file, changed what the part keeps
  }, 500);

  return {
    /** Called each time the tab is shown. */
    open() {
      const first = !open || !stage.objects().length;
      open = true;
      bed = panel.job().bed;
      view.setPartVisible(false);
      if (first) sync(true); else { paint(); draw(); }
      light.follow();
      frame();
      draw();
    },
    close,
    sync,
    /** MW.1281: this body alone (null: every body), from the next open() or at once when open. */
    take(body) { only = body || null; if (open) { sync(); frame(); } },
    addItem: (uuid, version) => panel.addItem(uuid, version),
    stage, host, panel, draw,
    get light() { return light; },
    get study() { return fromStudy; },
    dispose() { fromStudy.dispose(); light.dispose(); clearInterval(watch); close(); panel.dispose?.(); },
  };
}
