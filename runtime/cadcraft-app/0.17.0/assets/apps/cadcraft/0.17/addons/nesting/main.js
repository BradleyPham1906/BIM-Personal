/* SPDX-License-Identifier: Apache-2.0 */
/**
 * Nesting add-on for World BIM Platform (0.8 NEST-CAD-PATH, session part_PART_3; the owner, 2026-10-29: "build the add-on — but basically SuperCad solves
 * this", so it stays small). Closed outlines drawn in World BIM Platform — polylines with their arcs, circles, holes inside them — laid on plates or a
 * roll by the shared engine (lib/nest, synced into ./lib/nest/ by `node tools/nest/sync.mjs nesting`), the same engine PartCraft's Export ›
 * Nest and the Cabinet and Apparel add-ons use. The add-on is only the adapter (lib/parts.js) and one command and one exporter:
 *
 *   NEST (NST)        select the outlines; plate length × width (or Roll and its width), margin, spacing, copies of each, turns; the sheets
 *                     are drawn to the right of the drawing (layers NEST-SHEET, NEST-PARTS, NEST-LABELS) with the parts placed on them, and the
 *                     command line says how many plates, the material used and anything that did not fit. One undo step.
 *                     on plates it can use the numbered offcut stock PartCraft uses (lib/nest/nest-stock.js): remnants first, and the
 *                     leftovers can be added to the stock. Each nest says its cut length, pierces and scrap share, and (with NESTCOST) cost and time.
 *   NESTCOST          the person's plate price, cutting speed and pierce time (nothing is assumed), and the last nest's figures with them
 *   NESTSTOCK         list the offcut stock, or read one from a CSV file (saved by either app, or typed by hand)
 *   File › Export › Nested sheets (DXF) (EXPORT)   the last nest as a DXF for the cutter (the engine's nestDxf: SHEET, PARTS, LABELS)
 *   File › Export › Offcut stock (CSV)             the stock list
 *
 * The stock is kept on this computer (the add-on's storage), in millimeters whatever the drawing's units; CSV files are in mm too.
 *
 * The originals are never moved. The layout is checked again on the exact shapes (checkNest) and any problem is printed.
 */
import { nest, nestDxf, checkNest } from './lib/nest/nest.js';
import { nestWithStock, applyJob, stockCsv, stockFromCsv, cleanStock } from './lib/nest/nest-stock.js';
import { nestFigures, nestQuote } from './lib/nest/nest-cost.js';
import { partsFrom, placedCopies, sheetEntities, scaleResult, checkSheets, mmPerUnit, unitName } from './lib/parts.js';

export const DEFAULTS = { w: 2440, h: 1220, roll: false, margin: 10, spacing: 5, copies: 1, step: 90, stock: false, material: '', thickness: 0, price: 0, speed: 0, pierce: 0 };   // thickness, speed in mm; 0 price / speed / pierce = not given
export const LAYERS = { 'NEST-SHEET': { color: 8, lineweight: 0.35 }, 'NEST-PARTS': { color: 3, lineweight: 0.25 }, 'NEST-LABELS': { color: 2, lineweight: 0.18 }, 'NEST-REMNANTS': { color: 5, lineweight: 0.18 } };

export function activate(api) {
  const t = api.t;
  const saved = api.storage.get('settings') || {};
  const settings = { ...DEFAULTS, ...saved };
  const save = () => api.storage.set('settings', settings);
  const opt = (key, l) => api.commands.option(key, l);
  const cmd = (name, aliases, fn) => api.commands.add(name, aliases.filter((a) => !api.commands.has(a)), fn, { help: () => t('cmd.' + name.toLowerCase() + '.help') });
  let last = null;   // { result (drawing units), sheet, units, mm: { result, sheet } }
  const loadStock = () => cleanStock(api.storage.get('stock'));
  const keepStock = (stock, print) => { if (api.storage.set('stock', stock) === false) print(t('stock.not_saved')); };
  const short = (v, dp = 1) => String(+Number(v).toFixed(dp));
  /** The figures of the last nest, printed: cut length, pierces, scrap; cost and time only from what the person typed. */
  const figures = (print) => {
    const k = last.k, unit = last.unit, keep = !!last.stocked;
    const f = nestFigures(last.mm.result, last.mm.sheet, { keep });
    print(t('fig.cut', { len: short(f.cutLength / k), unit, n: f.pierces }));
    print(f.keptArea > 0 ? t('fig.scrap_kept', { pct: short(f.scrapPct), kept: short(f.keptPct) }) : t('fig.scrap', { pct: short(f.scrapPct) }));
    const q = nestQuote(f, settings);   // lengths in mm, speed in mm a minute
    if (q.cost !== null && settings.price > 0) print(t('fig.cost', { n: f.newPlates, price: settings.price.toFixed(2), cost: q.cost.toFixed(2) }));
    else if (settings.price > 0 && f.roll) print(t('fig.cost_roll'));
    if (q.timeMin !== null) print(q.pierceMin ? t('fig.time', { min: short(q.timeMin), cut: short(q.cutMin), pierce: short(q.pierceMin) }) : t('fig.time_cut', { min: short(q.cutMin) }));
    if (!(settings.price > 0) || !(settings.speed > 0)) print(t('fig.ask'));
  };
  const pickCsv = () => new Promise((done) => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = '.csv,text/csv'; i.hidden = true; i.dataset.nestingCsv = '1';
    const end = (f) => { i.remove(); done(f || null); };
    i.addEventListener('change', () => end(i.files?.[0]));
    i.addEventListener('cancel', () => end(null));
    document.body.append(i);
    i.click();
  });
  const ensureLayers = (doc) => { for (const [name, l] of Object.entries(LAYERS)) if (!doc.layers.has(name)) doc.addLayer({ name, ...l }); };
  const num = async (c, key, def, min, vars = {}) => { const v = Number(await c.number(t(key, vars), { default: def })); return Number.isFinite(v) && v >= min ? v : null; };

  cmd('NEST', ['NST'], async (c) => {
    const doc = c.doc;
    let ids = api.selection();
    if (!ids.length) ids = [...(await c.select(t('ask.select')) || [])];
    const ents = ids.map((id) => doc.get(id)).filter((e) => e && e.layer !== 'NEST-SHEET' && e.layer !== 'NEST-REMNANTS');   // an earlier nest's sheet and remnant outlines are stock, not parts
    const { parts, skipped } = partsFrom(ents);
    if (!parts.length) { c.print(t('err.none')); return; }
    if (skipped.length) c.print(t('note.skipped', { n: skipped.length }));
    const kind = await c.keyword(t('ask.kind_stock', { w: settings.w, h: settings.h }), { options: [opt('P', t('opt.plate')), opt('R', t('opt.roll')), opt('S', t('opt.stock'))], default: settings.roll ? 'R' : settings.stock ? 'S' : 'P' });
    if (!kind) return;
    const roll = (kind.option || kind) === 'R';
    const stocked = (kind.option || kind) === 'S';   // plates with the offcut stock: only when the person picks it (then remembered)
    let w = settings.w;
    if (!roll) { w = await num(c, 'ask.length', settings.w, 1); if (w === null) return; }
    const h = await num(c, roll ? 'ask.roll' : 'ask.width', settings.h, 1); if (h === null) return;
    const margin = await num(c, 'ask.margin', settings.margin, 0); if (margin === null) return;
    const spacing = await num(c, 'ask.spacing', settings.spacing, 0); if (spacing === null) return;
    const copies = Math.round(await num(c, 'ask.copies', settings.copies, 1) ?? NaN); if (!(copies >= 1)) return;
    const tk = await c.keyword(t('ask.turn'), { options: [opt('9', t('opt.turn90')), opt('A', t('opt.turnany')), opt('N', t('opt.turnnone'))], default: settings.step === 90 ? '9' : settings.step === 0 ? 'N' : 'A' });
    if (!tk) return;
    const step = { 9: 90, A: 15, N: 0 }[tk.option || tk] ?? 90;
    Object.assign(settings, { roll, w, h, margin, spacing, copies, step }); save();
    const k = mmPerUnit(doc), unit = unitName(doc);
    settings.stock = stocked;
    if (stocked) {
      const material = await c.string(t('ask.material'), { default: settings.material });
      if (material === null) return;
      const th = await num(c, 'ask.thickness', +(settings.thickness / k).toFixed(4), 0); if (th === null) return;
      Object.assign(settings, { material: String(material ?? '').trim().slice(0, 80), thickness: +(th * k).toFixed(4) });
    }
    save();
    const sheet = { w: roll ? Infinity : w, h, margin };
    // the engine works in mm, the unit of the stock; the drawing gets the result back in its own units
    const mmSheet = { w: roll ? Infinity : w * k, h: h * k, margin: margin * k };
    const mmLoops = (loops) => loops.map((l) => l.map((p) => ({ x: p.x * k, y: p.y * k, b: p.b })));
    c.print(t('busy', { n: parts.length * copies }));
    const list = parts.map((p, i) => ({ id: String(i), name: p.name || t('part.n', { n: i + 1 }), loops: mmLoops(p.loops), qty: copies }));
    const stock = stocked ? loadStock() : null;
    const mmResult = stocked
      ? nestWithStock(list, stock, mmSheet, { spacing: spacing * k, step, timeLimit: 4000, material: settings.material, thickness: settings.thickness })
      : nest(list, mmSheet, { spacing: spacing * k, step, timeLimit: 4000 });
    const result = scaleResult(mmResult, 1 / k);
    const bad = stocked ? checkSheets(checkNest, mmResult, mmSheet, spacing * k) : checkNest(mmResult, mmSheet, { spacing: spacing * k });
    // where to draw: to the right of everything in the drawing
    let maxX = -Infinity, minY = Infinity;
    for (const e of doc.all ? doc.all() : []) { const b = api.engine?.bounds?.(e); if (b && Number.isFinite(b.maxX)) { maxX = Math.max(maxX, b.maxX); minY = Math.min(minY, b.minY); } }
    for (const p of parts) for (const l of p.loops) for (const q of l) { maxX = Math.max(maxX, q.x + p.origin[0]); minY = Math.min(minY, q.y + p.origin[1]); }
    const at = [maxX + Math.max(50, 0.1 * h), Number.isFinite(minY) ? minY : 0];
    const drawn = sheetEntities(result, sheet, at);
    const mark = doc.mark();
    doc.change('NEST', () => {
      ensureLayers(doc);
      for (const e of drawn.sheets) doc.add(e);
      for (const pl of result.placed) { const p = parts[pl.part], o = drawn.offsets[pl.sheet] || drawn.offsets[0]; for (const e of placedCopies(p, pl, o, 'NEST-PARTS')) doc.add(e); }
      for (const e of drawn.labels) doc.add(e);
    });
    last = { result, sheet, units: unit === 'in' ? 'in' : 'mm', unit, k, stocked, mm: { result: mmResult, sheet: mmSheet } };
    c.print(roll ? t('done.roll', { n: result.placed.length, len: +result.length.toFixed(1), eff: (100 * result.efficiency).toFixed(1) }) : t('done.plates', { n: result.placed.length, sheets: result.sheets.length, eff: (100 * result.efficiency).toFixed(1) }));
    for (const u of result.unplaced) c.print(t(u.why === 'too_big' ? 'warn.too_big' : 'warn.no_room', { name: u.name }));
    for (const b of bad.slice(0, 5)) c.print(t('warn.check', { what: String(b.message || b.code || b.kind || b) }));
    if (!bad.length) c.print(t('note.checked'));
    if (stocked) c.print(mmResult.uses.length ? t('stock.used', { list: mmResult.uses.map((u) => u.id).join(', ') }) : t('stock.none_used'));
    figures(c.print);
    if (!stocked || !mmResult.placed.length) return;
    const add = await c.keyword(t('ask.commit'), { options: [opt('Y', t('opt.yes')), opt('N', t('opt.no'))], default: 'N' });
    if (!add || (add.option || add) !== 'Y') { c.print(t('stock.unchanged')); return; }
    const today = new Date().toISOString().slice(0, 10);
    const job = applyJob(loadStock(), mmResult, { name: (doc.meta.name || 'Drawing') + ' ' + today, date: today, material: settings.material, thickness: settings.thickness });
    keepStock(job.stock, c.print);
    // the new remnants drawn on their sheets with their numbers, in the same undo step as the nest
    if (job.added.length) {
      doc.change('NEST', () => {
        for (const r of scaleResult(mmResult, 1 / k).remnants) {
          const o = drawn.offsets[r.sheet];
          if (!o || !r.text) continue;
          for (const l of r.loops) doc.add({ type: 'poly', layer: 'NEST-REMNANTS', color: null, closed: true, pts: l.map((p) => ({ x: o[0] + p.x, y: o[1] + p.y, b: p.b || 0 })) });
          doc.add({ type: 'text', layer: 'NEST-REMNANTS', color: null, x: o[0] + r.at.x, y: o[1] + r.at.y, h: Math.min(r.h, h / 40), rot: 0, s: r.text, ha: 'center', va: 'middle' });
        }
      });
      doc.squash(mark, 'NEST');
    }
    c.print(t('stock.committed', { used: job.used.length, added: job.added.length, list: job.added.map((i) => i.id).join(', ') || '-' }));
  });

  cmd('NESTCOST', [], async (c) => {
    const unit = unitName(c.doc), k = mmPerUnit(c.doc);
    const price = await num(c, 'ask.price', settings.price, 0); if (price === null) return;
    const speed = await num(c, 'ask.speed', +(settings.speed / k).toFixed(3), 0, { unit }); if (speed === null) return;
    const pierce = await num(c, 'ask.pierce', settings.pierce, 0); if (pierce === null) return;
    Object.assign(settings, { price, speed: +(speed * k).toFixed(4), pierce }); save();
    if (last) figures(c.print);
    else c.print(t('cost.saved'));
  });

  cmd('NESTSTOCK', [], async (c) => {
    const what = await c.keyword(t('ask.stock_what'), { options: [opt('L', t('opt.list')), opt('I', t('opt.import'))], default: 'L' });
    if (!what) return;
    if ((what.option || what) === 'I') {
      if (typeof document === 'undefined') return;
      const file = await pickCsv();
      if (!file) return;
      const r = stockFromCsv(await file.text(), loadStock());
      if (r.added || r.updated) keepStock(r.stock, c.print);
      c.print(t('stock.imported', { added: r.added, updated: r.updated, renumbered: r.renumbered, bad: r.bad }));
      return;
    }
    const stock = loadStock();
    if (!stock.items.length) { c.print(t('stock.empty')); return; }
    const k = mmPerUnit(c.doc), unit = unitName(c.doc);
    for (const it of stock.items) c.print(t('stock.row', { id: it.id, status: t('stock.status_' + it.status), material: it.material || '-', th: short(it.thickness / k, 3), w: short(it.w / k), h: short(it.h / k), unit }));
  });

  // File › Export › Nested sheets (DXF), or EXPORT on the command line: the last nest for the cutter (the engine's nestDxf: SHEET, PARTS, LABELS)
  api.files.exporter({ id: 'nesting-dxf', label: t('export.dxf'), extension: 'dxf', mime: 'application/dxf',
    write: () => { if (!last) throw new Error(t('err.no_nest')); return nestDxf(last.result, last.sheet, { units: last.units }); } });
  api.files.exporter({ id: 'nesting-stock-csv', label: t('export.stock'), extension: 'csv', mime: 'text/csv', write: () => stockCsv(loadStock()) });
}
