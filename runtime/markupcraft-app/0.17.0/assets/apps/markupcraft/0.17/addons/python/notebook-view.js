/* SPDX-License-Identifier: Apache-2.0 */
/**
 * notebook-view.js — the Notebook tab of the Python panel (MW.583): text cells, code cells and Ask cells (MW.1399), run one, run all or run from here, what
 * each gave under it, out-of-date marks, our own .ccnb.json file, and the copy this browser keeps between visits. Plain DOM, scoped CSS,
 * every string through api.t. The model is lib/notebook.js, the live interpreter lib/notebook-session.js. Text that came from a file or
 * a script only ever goes into text nodes.
 * MW.1503: a table result can be shown as a chart (chart-view.js), and a code cell as a graph of its steps (graph-view.js), read by a
 * second interpreter of its own so that nothing waits for a running cell.
 */
import { createNotebook, toFile, fromFile, markdown, showsChart, LIMITS } from './lib/notebook.js';
import { cleanData } from './lib/chart.js';
import { buildGraph } from './lib/graph.js';
import { chartNode, chartControls } from './chart-view.js';
import { graphNode } from './graph-view.js';
import { createNotebookSession } from './lib/notebook-session.js';
import { buildQuestion } from './lib/summary.js';

const STORE_KEY = 'notebook';
const GRAPH_PAUSE_MS = 600;   // MW.1503: how long after the last key the graph is read again
const ASK_WAIT_MS = 120000;   // MW.1399: how long a run waits for an answer before it goes on to the next cell
const ASK_HELP = { bimcraft: 'assistants', civilcraft: 'assistants' };   // the app's help topic about the Ask box and connecting an assistant
const ASK_HELP_DEFAULT = 'use-with-ai-assistants';
export const STORE_MAX = 1500000;   // characters kept in the browser: its store is shared with the app itself

const CSS = `
.pynb { display: flex; flex-direction: column; gap: .4rem; }
.pynb-bar { display: flex; flex-wrap: wrap; gap: .25rem; align-items: center; }
.pynb-status { color: #5b6573; font-size: .8rem; }
.pynb-status.e { color: #b3261e; }
.pynb-cells { display: flex; flex-direction: column; gap: .4rem; }
.pynb-cell { border-left: 3px solid var(--bs-border-color, #c9ced6); padding-left: .35rem; }
.pynb-cell:focus-within { border-left-color: var(--layer, #0b5cad); }
.pynb-head { display: flex; flex-wrap: wrap; align-items: center; gap: .05rem; min-width: 0; }
.pynb-n { font: 12px/1.45 ui-monospace, Consolas, monospace; color: #5b6573; min-width: 1.6rem; }
.pynb-head select { width: auto; min-width: 4.3rem; flex: 0 1 auto; }
.pynb-head .btn-icon-cc { width: 1.35rem; height: 1.5rem; padding: 0; flex: none; }
.pynb-mark { display: inline-block; margin: .1rem 0; font-size: .7rem; padding: 0 .35rem; border: 1px solid #b7791f; color: #8a5a10; border-radius: .6rem; white-space: nowrap; }
.pynb-gap { flex: 1; }
.pynb-fold i { display: inline-block; }
.pynb-fold[aria-expanded="false"] i { transform: rotate(var(--af-caret-closed, -90deg)); }
.pynb-src { display: block; width: 100%; box-sizing: border-box; border: 1px solid var(--bs-border-color, #c9ced6); border-radius: .3rem; background: #fff; color: #111; padding: .35rem; font: 12px/1.45 ui-monospace, Consolas, monospace; white-space: pre; overflow: auto; tab-size: 4; resize: vertical; }
.pynb-md { cursor: text; padding: .1rem .2rem; word-break: break-word; min-height: 1.3rem; }
.pynb-md h1, .pynb-md h2, .pynb-md h3, .pynb-md h4, .pynb-md h5, .pynb-md h6 { margin: .2rem 0; font-weight: 700; line-height: 1.3; }
.pynb-md h1 { font-size: 1.15rem; } .pynb-md h2 { font-size: 1.05rem; } .pynb-md h3, .pynb-md h4, .pynb-md h5, .pynb-md h6 { font-size: .95rem; }
.pynb-md p, .pynb-md ul, .pynb-md ol, .pynb-md pre { margin: .2rem 0; } .pynb-md p { white-space: pre-line; }
.pynb-md ul, .pynb-md ol { padding-left: 1.3rem; }
.pynb-md pre { background: #f4f6f9; color: #111; padding: .3rem; border-radius: .2rem; white-space: pre-wrap; }
.pynb-hint { color: #8a93a0; font-style: italic; }
.pynb-out { margin-top: .2rem; max-height: 16rem; overflow: auto; }
.pynb-out pre { margin: 0; background: #fff; color: #111; padding: .25rem .35rem; font: 12px/1.45 ui-monospace, Consolas, monospace; white-space: pre-wrap; word-break: break-word; }
.pynb-out .e { color: #b3261e; } .pynb-out a { color: #b3261e; cursor: pointer; text-decoration: underline; }
.pynb-out table { border-collapse: collapse; background: #fff; color: #111; font: 12px/1.45 ui-monospace, Consolas, monospace; }
.pynb-out th, .pynb-out td { border: 1px solid #d5d9e0; padding: .05rem .35rem; text-align: left; vertical-align: top; }
.pynb-note { color: #5b6573; font-size: .75rem; }
.pynb-cell.outdated .pynb-out { opacity: .65; }
.pynb-src.pynb-q { font-family: inherit; white-space: pre-wrap; }
.pynb-with { display: flex; gap: .3rem; align-items: center; margin: .15rem 0 0; font-size: .8rem; }
.pynb-out .pynb-answer { font-family: inherit; font-size: .85rem; }
.pynb-out .pynb-note a { color: var(--layer, #0b5cad); }
.pynb-out.pynb-charted { max-height: 34rem; }
.pynb-show, .pynb-cy { display: flex; flex-wrap: wrap; gap: .25rem; align-items: center; font-size: .8rem; }
.pynb-show { margin: .2rem 0; } .pynb-show label { display: inline-flex; gap: .2rem; align-items: center; margin: 0; }
.pynb-show select { width: auto; max-width: 9rem; }
.pynb-show .pynb-as.active { border-color: var(--layer, #0b5cad); font-weight: 600; }
.pynb-chart { max-width: 34rem; }
.pynb-svg { display: block; width: 100%; height: auto; }
.pynb-legend { display: flex; flex-wrap: wrap; gap: .1rem .7rem; font-size: .75rem; }
.pynb-legend i { display: inline-block; width: .65rem; height: .65rem; margin-right: .25rem; }
.pynb-sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
.pynb-graph { margin-top: .2rem; max-height: 22rem; overflow: auto; }
.pynb-gsvg { display: block; }
.pynb-wire { fill: none; stroke: var(--bs-secondary, #6c757d); stroke-width: 1.5; }
.pynb-node rect { fill: var(--bs-body-bg, #fff); stroke: var(--bs-border-color, #9aa3af); stroke-width: 1; }
.pynb-node.pynb-input rect, .pynb-node.pynb-output rect { stroke-dasharray: 4 3; }
.pynb-node[role="button"] { cursor: pointer; }
.pynb-node text { fill: var(--bs-body-color, #212529); }
.pynb-glabel { font: 11px ui-monospace, Consolas, monospace; }
.pynb-gunder { font: 10px system-ui, sans-serif; opacity: .7; }
.pynb-node.pynb-picked rect, .pynb-node:focus-visible rect { stroke: var(--layer, #0b5cad); stroke-width: 2.5; }
.pynb-node.pynb-bad rect { stroke: #b3261e; stroke-width: 2.5; }
.pynb-head .pynb-asgraph[aria-pressed="true"] { color: var(--layer, #0b5cad); box-shadow: inset 0 0 0 1px currentColor; border-radius: .25rem; }
`;

const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v); }
  for (const c of kids.flat()) if (c !== null && c !== undefined) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
};
const icon = (n) => el('i', { class: 'bi bi-' + n, 'aria-hidden': 'true' });   // i18n-ignore: CSS class

/** The Markdown tree → DOM. Every string is a text node; only the tags named here are made. */
function mdNodes(blocks) {
  const inl = (list) => list.map((x) => {
    if (x.t === 'text') return document.createTextNode(x.v);
    if (x.t === 'code') return el('code', {}, x.v);
    if (x.t === 'a') return el('a', { href: x.href, target: '_blank', rel: 'noopener noreferrer' }, inl(x.inl));
    return el(x.t === 'b' ? 'strong' : 'em', {}, inl(x.inl));
  });
  return blocks.map((b) => {
    if (b.t === 'h') return el('h' + b.level, {}, inl(b.inl));
    if (b.t === 'pre') return el('pre', {}, b.v);
    if (b.t === 'ul' || b.t === 'ol') return el(b.t, b.t === 'ol' && b.start !== 1 ? { start: String(b.start) } : {}, b.items.map((i) => el('li', {}, inl(i))));
    return el('p', {}, inl(b.inl));
  });
}

/** What the browser keeps: the whole notebook, or, when it is too big, with the largest outputs left out (and said so). */
export function storeForm(data, max = STORE_MAX) {
  const copy = JSON.parse(JSON.stringify(data));
  let size = JSON.stringify(copy).length, dropped = 0;
  const big = copy.cells.filter((c) => c.output).map((c) => ({ c, n: JSON.stringify(c.output).length })).sort((a, b) => b.n - a.n);
  for (const { c, n } of big) {
    if (size <= max) break;
    c.output = { cut: true }; size -= n; dropped++;
  }
  return { data: copy, dropped, fits: size <= max };
}

/**
 * mountNotebook({ api, toolHost, jspi, makeHost, isBusy, setBusy }) → { node, stop(), dispose(), running }
 * makeHost({ handler, onOutput }) = a createPyHost of the notebook's own (main.js).
 */
export function mountNotebook({ api, toolHost, jspi, makeHost, assistant = null, summary = null, isBusy, setBusy }) {
  const t = api.t;
  const session = createNotebookSession({ makeHost, toolHost });
  let current = null;   // the cell last worked in
  let nb = createNotebook(), keepStored = true, previous = null, running = false, stopAsked = false, activeId = null, saveTimer = null, gone = false;
  const views = new Map();   // cell id → its nodes
  const asking = new Map();   // Ask cell → its pending question's ticket (the cell object, so an opened file's same id is not it)
  let wake = null;            // ends the wait for an answer (Stop)

  const root = el('div', { class: 'pynb' });
  const status = el('div', { class: 'pynb-status', role: 'status' });
  const say = (text, bad = false) => { status.textContent = text || ''; status.classList.toggle('e', bad); };
  const btn = (ic, label, tip, fn, cls = '') => el('button', { type: 'button', class: 'pynb-b btn-line btn-xs-cc ' + cls, title: tip, 'data-bs-toggle': 'tooltip', 'data-bs-title': tip, onclick: fn }, icon(ic), label);
  const bCode = btn('plus-lg', t('nb.add.code'), t('nb.add.code.tip'), () => addCell('code'));
  const bText = btn('plus-lg', t('nb.add.text'), t('nb.add.text.tip'), () => addCell('text'));
  const bAsk = btn('plus-lg', t('nb.add.ask'), t('nb.add.ask.tip'), () => addCell('ask'));
  const bSum = btn('card-list', t('nb.summary'), t('nb.summary.tip'), () => insertSummary());
  const bAll = btn('play-fill', t('nb.runall'), t('nb.runall.tip.ask'), () => run(nb.runIds()), 'btn-plot');
  const bStop = btn('stop-fill', t('panel.stop'), t('nb.stop.tip'), () => stop(), 'btn-danger');
  const bClear = btn('eraser', t('nb.clear'), t('nb.clear.tip'), () => { asking.clear(); nb.clearOutputs(); session.stop(); render(); save(); });
  const bNew = btn('file-earmark', t('nb.new'), t('nb.new.tip'), () => replace(createNotebook(), t('nb.new.done')));
  const fileIn = el('input', { type: 'file', accept: '.json,application/json', class: 'pynb-file', hidden: true, onchange: () => openFile(fileIn.files[0]) });
  const bOpen = btn('folder2-open', t('nb.open'), t('nb.open.tip'), () => fileIn.click());
  const bSave = btn('download', t('nb.save'), t('nb.save.tip'), () => saveFile());
  const bRestore = btn('arrow-counterclockwise', t('nb.restore'), t('nb.restore.tip'), () => { const c = nb.restore(); if (c) { render(); save(); } });
  const bBack = btn('arrow-counterclockwise', t('nb.back'), t('nb.back.tip'), () => { if (!previous) return; const p = previous; previous = null; session.stop(); nb = p.nb; keepStored = p.keepStored; say(''); render(); save(); });
  const list = el('div', { class: 'pynb-cells' });
  root.append(el('style', {}, CSS),
    el('div', { class: 'pynb-bar' }, bCode, bText, bAsk, bAll, bStop),
    el('div', { class: 'pynb-bar' }, bSum),
    el('div', { class: 'pynb-bar' }, bNew, bOpen, bSave, bClear, bRestore, bBack, fileIn),
    status, list);
  // a pressed button keeps the focus: its tooltip would otherwise stay over the cells
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-bs-toggle="tooltip"]'); const x = b && window.bootstrap && window.bootstrap.Tooltip && window.bootstrap.Tooltip.getInstance(b); if (x) x.hide(); });

  // ---------------------------------------------------------------- tooltips of buttons that come and go
  const tips = (node) => { try { const BS = window.bootstrap; if (BS && BS.Tooltip) node.querySelectorAll('[data-bs-toggle="tooltip"]').forEach((n) => BS.Tooltip.getOrCreateInstance(n, { trigger: 'hover focus' })); } catch { /* the title attribute shows */ } };
  const untips = (node) => { try { const BS = window.bootstrap; if (BS && BS.Tooltip) node.querySelectorAll('[data-bs-toggle="tooltip"]').forEach((n) => { const x = BS.Tooltip.getInstance(n); if (x) x.dispose(); }); } catch { /* gone */ } };

  // ---------------------------------------------------------------- kept in this browser
  function flush() {
    clearTimeout(saveTimer); saveTimer = null;
    if (!keepStored) return;
    const s = storeForm(nb.data());
    const ok = s.fits && api.storage.set(STORE_KEY, s.data) !== false;
    if (!ok) say(t('nb.store.full'), true);
    else if (s.dropped) say(t('nb.store.cut'), true);
  }
  const save = () => { clearTimeout(saveTimer); saveTimer = setTimeout(flush, 250); };
  const onHide = () => { if (saveTimer) flush(); };
  window.addEventListener('pagehide', onHide);

  // ---------------------------------------------------------------- a cell as a graph (MW.1503)
  let reader = null, readQueue = Promise.resolve();
  /** Read one cell's steps, one request at a time, in an interpreter that runs nothing. */
  function readGraph(source, earlier) {
    const job = readQueue.then(() => {
      if (gone) return { ended: 'stopped' };
      if (!reader) reader = createNotebookSession({ makeHost, toolHost });
      return reader.graph(source, earlier);
    });
    readQueue = job.catch(() => {});
    return job;
  }
  const earlierSources = (id) => nb.cells.slice(0, Math.max(0, nb.index(id))).filter((c) => c.kind === 'code' && c.source.trim()).map((c) => c.source);
  /** The graph follows the code: drawn again at once, read again (after a pause) when the cell or a code cell above it changed. */
  function syncGraph(id, pause = 0) {
    const c = nb.get(id), v = views.get(id);
    if (!c || !v || !v.graph) return;
    const on = c.kind === 'code' && !!c.graph;
    v.bGraph.setAttribute('aria-pressed', String(on));
    v.graph.hidden = !on || !!c.folded;
    if (!on) { clearTimeout(v.graphTimer); v.graph.textContent = ''; v.graphKey = null; v.graphInfo = null; v.picture = null; return; }
    const earlier = earlierSources(id), key = JSON.stringify([c.source, earlier]);
    if (key === v.graphKey) { drawGraph(id); return; }
    if (!jspi) { v.graph.textContent = ''; v.graph.append(el('div', { class: 'pynb-note' }, t('run.nojspi'))); return; }
    v.graphKey = key;
    clearTimeout(v.graphTimer);
    if (!v.graphInfo) { v.graph.textContent = ''; v.graph.append(el('div', { class: 'pynb-note pynb-reading' }, t('nb.graph.reading'))); }
    v.graphTimer = setTimeout(async () => {
      let r;
      try { r = await readGraph(c.source, earlier); } catch (e) { r = { error: { message: e && e.message ? e.message : String(e) } }; }
      if (gone || views.get(id) !== v || v.graphKey !== key) return;
      v.graphInfo = r.graph || { error: { message: (r.error && r.error.message) || t('nb.graph.failed'), line: null } };
      if (!r.graph) v.graphKey = null;   // read again at the next change
      v.picture = null;
      drawGraph(id);
    }, pause);
  }
  function drawGraph(id) {
    const c = nb.get(id), v = views.get(id);
    const info = v && v.graphInfo;
    if (!c || !info) return;
    const errorLine = (c.output && c.output.error && !nb.outdated(c) && c.output.error.line) || null;
    const stamp = String(errorLine);
    if (v.picture && v.pictureStamp === stamp) return;
    v.graph.textContent = ''; v.picture = null;
    if (info.error) {
      const line = info.error.line;
      v.graph.append(el('pre', { class: 'e pynb-gerror' }, line ? el('a', { title: t('nb.error.goto'), onclick: () => gotoLine(id, line) }, t('nb.error.line', { line })) : null, line ? ' ' : null, info.error.message));
      return;
    }
    const graph = buildGraph(info);
    if (!graph.nodes.length) { v.graph.append(el('div', { class: 'pynb-note' }, t('nb.graph.none'))); return; }
    v.picture = graphNode({ t, graph, errorLine, onPick: (node) => pickLines(id, node.line, node.end) });
    v.pictureStamp = stamp;
    v.graph.append(v.picture.node);
    if (info.more) v.graph.append(el('div', { class: 'pynb-note' }, t('nb.graph.more', { n: info.more })));
  }
  /** A box was picked: its lines are marked in the code. */
  function pickLines(id, from, to) {
    const v = views.get(id);
    if (!v) return;
    if (nb.get(id).folded) { nb.setFolded(id, false); update(id); }
    const lines = v.ta.value.split('\n');
    let a = 0;
    for (let i = 0; i < from - 1 && i < lines.length; i++) a += lines[i].length + 1;
    let b = a;
    for (let i = from - 1; i < to && i < lines.length; i++) b += lines[i].length + 1;
    v.ta.focus(); v.ta.setSelectionRange(a, Math.max(a, b - 1));
    if (v.picture) v.picture.mark(from);
  }
  /** The other way round: the box of the line the caret is in. */
  const markCaret = (v) => { if (v.picture) v.picture.mark(v.ta.value.slice(0, v.ta.selectionStart).split('\n').length); };

  // ---------------------------------------------------------------- cells
  function addCell(kind, after = null) {
    if (running) return;
    let cell;
    try { cell = nb.add(kind, after ? nb.index(after) + 1 : nb.cells.length); } catch { say(t('nb.full', { n: LIMITS.cells }), true); return; }
    say('');
    render(); save();
    const v = views.get(cell.id);
    if (kind === 'text') editText(cell.id); else v.ta.focus();
    v.box.scrollIntoView({ block: 'nearest' });
  }
  /** MW.1399: the open project as a new text cell under the current one (the last one with the focus, else at the end). Reads only. */
  async function insertSummary() {
    if (running || !summary) return;
    const after = current && nb.get(current) ? current : null;
    let text = '';
    try { text = await summary(); } catch (e) { say(t('nb.summary.failed', { message: e && e.message ? e.message : String(e) }), true); return; }
    if (gone || running) return;
    if (!text) { say(t('nb.summary.none'), true); return; }
    let cell;
    // a list in Markdown, so that each line stays a line of its own
    try { cell = nb.add('text', after ? nb.index(after) + 1 : nb.cells.length, '**' + t('nb.summary.head') + '**\n\n' + text.split('\n').map((l) => '- ' + l).join('\n')); } catch { say(t('nb.full', { n: LIMITS.cells }), true); return; }
    current = cell.id;
    say('');
    render(); save();
    views.get(cell.id).box.scrollIntoView({ block: 'nearest' });
  }
  const size = (ta) => { ta.rows = Math.max(2, Math.min(18, ta.value.split('\n').length)); };
  function editText(id) {
    const v = views.get(id);
    if (!v || nb.get(id).kind !== 'text') return;
    if (nb.get(id).folded) { nb.setFolded(id, false); update(id); }
    v.editing = true; v.md.hidden = true; v.ta.hidden = false; size(v.ta); v.ta.focus();
  }
  function showText(id) {
    const v = views.get(id), c = nb.get(id);
    if (!v || !c || c.kind !== 'text') return;
    v.editing = false;
    v.md.textContent = '';
    if (c.source.trim()) v.md.append(...mdNodes(markdown(c.source))); else v.md.append(el('span', { class: 'pynb-hint' }, t('nb.text.empty')));
    v.ta.hidden = true; v.md.hidden = !!c.folded;
  }
  function onKey(e, id) {
    const ta = e.target, c = nb.get(id);
    if (!c) return;
    if (e.key === 'Enter' && (e.shiftKey || e.ctrlKey || e.metaKey)) {
      e.preventDefault(); e.stopPropagation();
      if (c.kind === 'text') showText(id); else run([id]);
      if (e.shiftKey) { const next = nb.cells[nb.index(id) + 1]; if (next) { const v = views.get(next.id); if (next.kind === 'text') editText(next.id); else v.ta.focus(); } }
    } else if (e.key === 'Escape' && c.kind === 'text') { e.preventDefault(); e.stopPropagation(); showText(id); }
    else if (e.key === 'Tab' && !e.ctrlKey && !e.altKey && !e.shiftKey) { e.preventDefault(); ta.setRangeText('    ', ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }
    else if (e.key === 'Enter' && !e.altKey) {
      const a = ta.selectionStart, v = ta.value, line = v.slice(v.lastIndexOf('\n', a - 1) + 1, a);
      const ind = line.match(/^ */)[0] + (c.kind === 'code' && /:\s*$/.test(line) ? '    ' : '');
      e.preventDefault(); ta.setRangeText('\n' + ind, a, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input'));
    }
  }
  function make(cell) {
    const id = cell.id;
    const iconBtn = (ic, tip, fn, cls = '') => el('button', { type: 'button', class: 'btn-icon-cc ' + cls, title: tip, 'aria-label': tip, 'data-bs-toggle': 'tooltip', 'data-bs-title': tip, onclick: fn }, icon(ic));
    const n = el('span', { class: 'pynb-n' });
    const kind = el('select', { class: 'field-cc pynb-kind', 'aria-label': t('nb.kind'), onchange: () => { if (nb.setKind(id, kind.value)) { asking.delete(nb.get(id)); untips(views.get(id).box); views.get(id).box.remove(); views.delete(id); render(); save(); } } },
      el('option', { value: 'code' }, t('nb.kind.code')), el('option', { value: 'text' }, t('nb.kind.text')), el('option', { value: 'ask' }, t('nb.kind.ask')));
    kind.value = cell.kind;
    const mark = el('span', { class: 'pynb-mark', hidden: true });
    const bRun = cell.kind !== 'text' ? iconBtn('play-fill', t(cell.kind === 'ask' ? 'nb.ask.run.tip' : 'nb.run.tip'), () => run([id]), 'pynb-run') : iconBtn('pencil', t('nb.edit.tip'), () => editText(id), 'pynb-edit');
    const bFrom = cell.kind !== 'text' ? iconBtn('skip-forward-fill', t('nb.from.tip'), () => run(nb.runIds(id)), 'pynb-from') : null;
    const bUp = iconBtn('arrow-up', t('nb.up.tip'), () => { if (nb.move(id, -1)) { render(); save(); } }, 'pynb-up');
    const bDown = iconBtn('arrow-down', t('nb.down.tip'), () => { if (nb.move(id, 1)) { render(); save(); } }, 'pynb-down');
    const bDel = iconBtn('trash', t('nb.delete.tip'), () => { nb.remove(id); render(); say(t('nb.deleted')); save(); }, 'pynb-del');
    const bFold = iconBtn('chevron-down', t('nb.fold.tip'), () => { nb.setFolded(id, !nb.get(id).folded); update(id); save(); }, 'pynb-fold');
    const bGraph = cell.kind === 'code' ? iconBtn('diagram-3', t('nb.graph.tip'), () => { nb.setGraph(id, !nb.get(id).graph); syncGraph(id); save(); }, 'pynb-asgraph') : null;
    const graph = cell.kind === 'code' ? el('div', { class: 'pynb-graph', hidden: true }) : null;
    const ta = el('textarea', { class: 'pynb-src' + (cell.kind === 'ask' ? ' pynb-q' : ''), spellcheck: cell.kind === 'code' ? 'false' : 'true', wrap: cell.kind === 'ask' ? 'soft' : 'off', 'aria-label': t(cell.kind === 'text' ? 'nb.text.label' : cell.kind === 'ask' ? 'nb.ask.label' : 'nb.code.label') });
    const withBox = cell.kind === 'ask' ? el('input', { type: 'checkbox', class: 'pynb-sum', onchange: () => { if (nb.setSummary(id, withBox.checked)) { marks(id); save(); } } }) : null;
    if (withBox) withBox.checked = !!cell.withSummary;
    ta.value = cell.source;
    for (const type of ['keyup', 'click', 'select', 'focus']) ta.addEventListener(type, () => { const x = views.get(id); if (x) markCaret(x); });
    ta.addEventListener('input', () => { size(ta); if (nb.setSource(id, ta.value)) { for (const c of nb.cells) { marks(c.id); syncGraph(c.id, GRAPH_PAUSE_MS); } bAll.disabled = running || !nb.runIds().length; save(); } });
    ta.addEventListener('keydown', (e) => onKey(e, id));
    ta.addEventListener('blur', () => { const c = nb.get(id); if (c && c.kind === 'text' && views.get(id)?.editing && ta.isConnected) showText(id); });
    const md = el('div', { class: 'pynb-md', onclick: (e) => { if (!e.target.closest('a') && !String(window.getSelection())) editText(id); } });
    const out = el('div', { class: 'pynb-out' });
    const box = el('div', { class: 'pynb-cell', 'data-cell': id, 'data-kind': cell.kind },
      el('div', { class: 'pynb-head' }, n, kind, el('span', { class: 'pynb-gap' }), bRun, bGraph, bFrom, bUp, bDown, bDel, bFold),
      mark,
      cell.kind === 'text' ? md : null, ta, withBox ? el('label', { class: 'pynb-with' }, withBox, t('nb.ask.with')) : null, graph, cell.kind !== 'text' ? out : null);
    box.addEventListener('focusin', () => { current = id; });
    const v = { box, n, kind, mark, bRun, bFrom, bUp, bDown, bDel, bFold, ta, md, out, withBox, bGraph, graph, editing: false };
    views.set(id, v);
    size(ta);
    if (cell.kind === 'text') showText(id);
    output(id);
    return v;
  }
  /** The run number, the marks and which buttons can be pressed. */
  function marks(id) {
    const c = nb.get(id), v = views.get(id);
    if (!c || !v) return;
    const busyHere = running && activeId === id, old = nb.outdated(c);
    v.n.textContent = c.kind === 'code' ? '[' + (busyHere ? '*' : c.n || ' ') + ']' : '';
    v.mark.hidden = !(busyHere || old);
    v.mark.textContent = busyHere ? t(c.kind === 'ask' ? 'nb.ask.waiting' : 'nb.running') : old ? t('nb.outdated') : '';
    v.box.classList.toggle('outdated', !busyHere && old);
    const i = nb.index(id);
    v.bUp.disabled = running || i === 0;
    v.bDown.disabled = running || i === nb.cells.length - 1;
    v.bDel.disabled = running; v.kind.disabled = running;
    if (c.kind !== 'text') { v.bRun.disabled = running; v.bFrom.disabled = running; }
    if (v.withBox) v.withBox.disabled = running;
  }
  function output(id) {
    const c = nb.get(id), v = views.get(id);
    if (!c || !v || c.kind === 'text') return;
    const o = c.output, out = v.out, waiting = c.kind === 'ask' && asking.has(c) && !o;
    out.textContent = '';
    out.hidden = !!c.folded || (!o && !waiting);
    if (waiting) out.append(el('div', { class: 'pynb-note pynb-waiting' }, t('nb.ask.waiting')));
    if (!o) return;
    if (o.text) out.append(el('pre', { class: 'pynb-text' }, o.text));
    const r = o.result;
    if (r && r.type === 'answer') out.append(el('pre', { class: 'pynb-answer' }, r.text));   // text nodes only, never read as HTML
    if (r && r.type === 'answer' && r.model) out.append(el('div', { class: 'pynb-note pynb-by' }, t(r.local ? 'nb.ask.by.local' : 'nb.ask.by', { model: r.model })));
    if (o.none) out.append(el('div', { class: 'pynb-note pynb-noroute' }, t('nb.ask.none'), ' ', el('a', { href: '#', onclick: (e) => { e.preventDefault(); if (window.cadcraftHelp) window.cadcraftHelp.open(ASK_HELP[api.app.slug] || ASK_HELP_DEFAULT); } }, t('nb.ask.none.help'))));
    if (o.late) out.append(el('div', { class: 'pynb-note pynb-late' }, t('nb.ask.late')));
    if (o.cutQuestion) out.append(el('div', { class: 'pynb-note pynb-qcut' }, t('nb.ask.qcut', { n: (assistant && assistant.limit) || 2000 })));
    if (r && r.type === 'text') out.append(el('pre', { class: 'pynb-value' }, r.text));
    else if (r && (r.type === 'table' || r.type === 'chart')) tableOrChart(id, c, r, out);
    out.classList.toggle('pynb-charted', showsChart(c));
    if (o.error) {
      const line = o.error.line;
      out.append(el('pre', { class: 'e pynb-error' },
        line ? el('a', { title: t('nb.error.goto'), onclick: () => gotoLine(id, line) }, t('nb.error.line', { line })) : null, line ? ' ' : null, o.error.message));
    }
    if (o.cut) out.append(el('div', { class: 'pynb-note' }, t('nb.cut')));
  }
  /** MW.1503: a table, or a chart() from the code, with the choice between the two under it. */
  function tableOrChart(id, c, r, out) {
    const columns = r.head || Array.from({ length: Math.max(0, ...(r.rows || []).map((x) => x.length)) }, (_, i) => String(i + 1));
    const data = r.data || cleanData({ head: columns, rows: r.rows, total: r.total });
    const as = showsChart(c) ? 'chart' : 'table';
    const have = !!data && data.rows.length > 0;
    // a table as before, or the rows of a chart() from the code
    if (as === 'table' || !have) {
      const head = r.type === 'table' ? r.head : data && data.head;
      const rows = r.type === 'table' ? r.rows : data ? data.rows.slice(0, LIMITS.rows).map((row) => row.map((x) => (x === null ? '' : String(x)))) : [];
      const total = r.type === 'table' ? r.total : data ? data.total : 0;
      out.append(el('table', {},
        head ? el('thead', {}, el('tr', {}, head.map((h) => el('th', {}, h)))) : null,
        el('tbody', {}, rows.map((row) => el('tr', {}, row.map((x) => el('td', {}, x)))))));
      if (total > rows.length) out.append(el('div', { class: 'pynb-note' }, t('nb.rows', { shown: rows.length, total })));
    }
    if (!have) return;
    const spec = { ...(r.type === 'chart' ? r : {}), ...(c.view || {}), ...(r.title ? { title: r.title } : {}) };
    out.append(chartControls({ t, data, spec, as, onChange: (view) => {
      const had = document.activeElement, key = had && out.contains(had) ? [had.className, had.value, had.dataset.as].join('|') : null;
      nb.setView(id, view);
      output(id); save();
      if (key) [...out.querySelectorAll('button,select,input')].find((x) => [x.className.replace(' active', ''), x.value, x.dataset.as].join('|') === key.replace(' active', ''))?.focus();
    } }));
    if (as === 'chart') out.append(chartNode({ t, data, spec }));
  }
  function gotoLine(id, line) {
    const v = views.get(id);
    if (!v) return;
    if (nb.get(id).folded) { nb.setFolded(id, false); update(id); }
    const lines = v.ta.value.split('\n');
    let p = 0;
    for (let i = 0; i < line - 1 && i < lines.length; i++) p += lines[i].length + 1;
    v.ta.focus(); v.ta.setSelectionRange(p, p + (lines[line - 1] || '').length);
  }
  function update(id) {
    const c = nb.get(id), v = views.get(id);
    if (!c || !v) return;
    const folded = !!c.folded;
    v.bFold.setAttribute('aria-expanded', String(!folded));
    if (c.kind !== 'text') v.ta.hidden = folded;
    else if (!v.editing || folded) showText(id);
    output(id);
    marks(id);
    syncGraph(id);
  }
  function render() {
    if (gone) return;
    const ids = new Set(nb.cells.map((c) => c.id));
    for (const [id, v] of views) if (!ids.has(id) || nb.get(id).kind !== v.box.dataset.kind) { views.delete(id); untips(v.box); v.box.remove(); }
    list.querySelector('.pynb-none')?.remove();
    const focused = document.activeElement;
    let at = list.firstChild;
    for (const cell of nb.cells) {
      let v = views.get(cell.id);
      // a notebook put in the place of another can reuse an id: the field then has to take the new text
      if (!v) v = make(cell);
      else if (v.ta.value !== cell.source) { v.ta.value = cell.source; size(v.ta); if (cell.kind === 'text') showText(cell.id); }
      if (v.box === at) at = at.nextSibling; else list.insertBefore(v.box, at);
      update(cell.id);
      tips(v.box);
    }
    if (!nb.cells.length) list.append(el('div', { class: 'pynb-none pynb-note' }, t('nb.none')));
    if (focused && focused !== document.activeElement && focused.isConnected && list.contains(focused) && !focused.disabled) focused.focus();
    bAll.disabled = running || !nb.runIds().length;
    bSum.disabled = running || !summary;
    bStop.disabled = !running;
    for (const b of [bCode, bText, bAsk, bNew, bOpen, bClear, bRestore, bBack]) b.disabled = running;
    bRestore.hidden = !nb.canRestore;
    bBack.hidden = !previous;
  }

  // ---------------------------------------------------------------- running
  async function run(ids) {
    if (running || isBusy()) { say(t('run.busy'), true); return; }
    if (!ids.length) { say(t('run.empty')); return; }
    if (!jspi && ids.some((id) => nb.get(id)?.kind === 'code')) { say(t('run.nojspi'), true); return; }
    if (ids.length === 1 && nb.get(ids[0])?.kind === 'ask' && !nb.get(ids[0]).source.trim()) { say(t('run.empty')); return; }
    running = true; stopAsked = false; setBusy(true); say(''); render();
    try {
      // one press is one undo step per stretch of code cells (one in all without Ask cells: an assistant's changes are steps of their own)
      let i = 0, ended = false;
      while (i < ids.length && !stopAsked && !gone && !ended) {
        if (nb.get(ids[i])?.kind === 'ask') { await runAsk(ids[i++]); continue; }
        await toolHost.run(t('nb.undo'), async () => {
          for (; i < ids.length && nb.get(ids[i])?.kind !== 'ask' && !stopAsked && !gone; i++) {
            const id = ids[i], job = nb.begin(id);
            if (!job) continue;
            activeId = id; update(id); save();
            const r = await session.run(job.source);
            nb.finish(id, r.ended ? { text: r.text, cut: r.cut, error: { message: (r.error && r.error.message ? r.error.message + ' ' : '') + t('nb.ended'), line: r.error && r.error.line } } : r);
            activeId = null;
            for (const c of nb.cells) marks(c.id);
            update(id); save();
            if (r.ended) { ended = true; break; }
          }
        });
      }
    } catch (e) { say(t('run.error', { where: '', message: e && e.message ? e.message : String(e) }), true); }
    running = false; activeId = null; setBusy(false);
    render(); flush();
  }
  function stop() { if (running) { stopAsked = true; session.stop(); if (wake) wake(); } }

  /** MW.1399: put the cell's question to the assistant; wait at most ASK_WAIT_MS, and keep a later answer when it comes. */
  async function runAsk(id) {
    const cell = nb.get(id), book = nb;
    if (!cell || !cell.source.trim()) return;
    const job = book.begin(id), ticket = {};
    asking.set(cell, ticket); activeId = id; update(id); save();
    let qcut = false;
    /** The answer, or why there is none, goes under the cell, unless that cell has been run again, changed kind or gone since. */
    const keep = (r) => {
      if (gone || asking.get(cell) !== ticket || book.get(id) !== cell || cell.kind !== 'ask') return;
      if (!r.late) asking.delete(cell);
      const changed = cell.edited;
      book.finish(id, { ...(r.state === 'answer' ? { result: { type: 'answer', text: r.text, model: r.model, local: r.local } } : r.state === 'none' ? { none: true } : r.late ? { late: true } : { error: { message: r.message || t('nb.ask.failed') } }), ...(qcut ? { cutQuestion: true } : {}) });
      if (changed) cell.edited = true;
      if (nb === book) { update(id); save(); }
    };
    const answer = (async () => {
      try {
        if (!assistant) return { state: 'none' };
        const sum = job.withSummary && summary ? await summary() : '';
        const q = buildQuestion(job.source, sum, t('nb.summary.head'), assistant.limit || 2000);
        qcut = q.cut;
        const r = await assistant.ask(q.question);
        if (r.state === 'waiting') return new Promise((resolve) => r.onAnswer((x) => { keep(x); resolve(x); }));
        return r;
      } catch (e) { return { state: 'failed', message: e && e.message ? e.message : String(e) }; }
    })().then((r) => { keep(r); return r; });
    let timer = null;
    const first = await Promise.race([answer.then(() => 'answered'), new Promise((resolve) => { timer = setTimeout(() => resolve('late'), ASK_WAIT_MS); wake = () => resolve('stopped'); })]);
    clearTimeout(timer); wake = null; activeId = null;
    if (first !== 'answered') keep({ late: true });
    update(id); save();
  }

  // ---------------------------------------------------------------- another notebook, and files
  /** Another notebook takes this one's place: the old one can be brought back, and Python starts with no names. */
  function replace(next, message) {
    if (running) return;
    previous = nb.cells.length ? { nb, keepStored } : previous;
    session.stop();
    current = null;
    nb = next; keepStored = true;
    for (const [, v] of views) { untips(v.box); v.box.remove(); }
    views.clear();
    render(); say(message); flush();
  }
  async function openFile(f) {
    fileIn.value = '';
    if (!f) return;
    let data;
    try { if (f.size > LIMITS.file) throw Object.assign(new Error('big'), { code: 'big' }); data = fromFile(await f.text()); }
    catch (e) { say(t(e && e.code === 'newer' ? 'nb.file.newer' : e && e.code === 'big' ? 'nb.file.big' : 'nb.file.bad'), true); return; }
    replace(createNotebook(data), t('nb.opened', { name: f.name }));
  }
  function saveFile() {
    const url = URL.createObjectURL(new Blob([toFile(nb)], { type: 'application/json' }));
    const a = el('a', { href: url, download: 'notebook.ccnb.json' });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  // ---------------------------------------------------------------- the copy kept here
  let kept = null;
  try { kept = api.storage.get(STORE_KEY); } catch { /* none */ }
  if (kept) {
    try { nb = createNotebook(fromFile(JSON.stringify(kept))); if (nb.cells.some((c) => c.n)) say(t('nb.earlier')); }
    catch (e) { keepStored = false; say(t(e && e.code === 'newer' ? 'nb.store.newer' : 'nb.store.bad'), true); }
  }
  render();

  return {
    node: root,
    get running() { return running; },
    stop,
    /** The panel is in the page now: the text fields take their height, the tooltips are made. */
    shown() { for (const [, v] of views) size(v.ta); tips(root); },
    dispose() { gone = true; stopAsked = true; flush(); window.removeEventListener('pagehide', onHide); untips(root); session.dispose(); if (reader) reader.dispose(); for (const [, v] of views) clearTimeout(v.graphTimer); root.remove(); },
  };
}
