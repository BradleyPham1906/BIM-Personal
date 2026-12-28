/* SPDX-License-Identifier: Apache-2.0 */
/**
 * main.js — AI-eye Visual Tester (FX.1353). The person's own connected AI is the tester: it works a task through the app (ui_list, ui_press, ui_run, ui_type and
 * ui_screenshot are the app's own tools), then files what it saw. This add-on gives it the tasks, the task checks, the counting and the findings list.
 * It holds no AI, no key and no network call. Without a connected assistant the task checks and the plain screen look still run.
 */
import { TASKS, taskById, runChecks } from './lib/tasks.js';
import * as store from './lib/findings.js';
import { pageLook } from './lib/look.js';

export function activate(api) {
  const t = (k, v) => api.t(k, v);
  const control = () => (typeof window !== 'undefined' ? window.bimcraftControl : null) || null;
  let own = false, pane = null, run = api.storage.get('run') || null, last = null, plain = null, note = '';
  const history = () => api.storage.get('history') || [];

  // ---------------------------------------------------------------- the model, read only
  const reader = {
    hasModel: () => !!api.model.current(),
    levels: () => api.model.levels(),
    equipment: () => api.mep.equipment(),
    runs: () => api.mep.runs(),
    ports: () => api.mep.ports(),
    airflows: (ids) => api.model.read((w) => ids.map((id) => { let p = null; try { p = w.readPset(id, 'CadCraft_MepCalc'); } catch { p = null; } return Number(p && p.AirflowLps) || 0; })),
    async analytical() {
      const c = control();
      if (!c) return null;
      // the app's own read tool; `person` = the call is the add-on's own, whatever the person allows assistants
      const r = await c.person.call('analytical_model_get', {});
      return r && !r.isError ? r.structuredContent?.model || null : null;
    },
  };

  // ---------------------------------------------------------------- counting
  const count = (key) => { if (run && !run.ended) { run[key] = (run[key] || 0) + 1; api.storage.set('run', run); } };
  const onClick = (ev) => { if (ev.isTrusted && !(pane && pane.contains(ev.target))) count('personClicks'); };
  const onChange = (ev) => { if (ev.isTrusted && !(pane && pane.contains(ev.target))) count('personTyped'); };
  document.addEventListener('click', onClick, true);
  document.addEventListener('change', onChange, true);
  api.onDeactivate(() => { document.removeEventListener('click', onClick, true); document.removeEventListener('change', onChange, true); });
  const offCall = control()?.on?.('call', (e) => {
    if (!e || own || /(^|_)addon_/.test(e.tool)) return;   // `own`: the add-on's picture of a finding is not the tester's look
    if (e.outcome !== 'ok') { count('failedCalls'); return; }
    if (e.tool === 'ui_press' || e.tool === 'ui_run') count('aiClicks');
    else if (e.tool === 'ui_type') count('aiTyped');
    else if (e.tool === 'ui_screenshot') count('screenshots');
    else if (e.group === 'edit' || e.group === 'save' || e.group === 'export') count('modelCalls');
  });
  if (offCall) api.onDeactivate(offCall);

  const counters = () => (run ? {
    clicks: (run.personClicks || 0) + (run.aiClicks || 0), typed: (run.personTyped || 0) + (run.aiTyped || 0), modelCalls: run.modelCalls || 0,
    failedCalls: run.failedCalls || 0, screenshots: run.screenshots || 0, seconds: Math.round(((run.ended ? Date.parse(run.ended) : Date.now()) - Date.parse(run.started)) / 1000),
  } : null);

  function start(id) {
    if (!taskById(id)) throw new Error('There is no task "' + String(id).slice(0, 40) + '". Call tasks_list.');
    run = { task: id, started: new Date().toISOString() };
    last = null; api.storage.set('run', run); draw();
    return { task: taskById(id), counting: true };
  }
  async function check(finish) {
    if (!run) throw new Error('No task is started. Call task_start first.');
    const checks = await runChecks(run.task, reader);
    if (finish && !run.ended) { run.ended = new Date().toISOString(); api.storage.set('run', run); }
    last = { task: run.task, checks, passed: checks.filter((c) => c.ok).length, total: checks.length, ...counters(), date: new Date().toISOString(), finished: !!run.ended };
    if (finish) api.storage.set('history', [...history(), { ...last, checks: undefined }].slice(-100));
    draw();
    return last;
  }

  // ---------------------------------------------------------------- findings
  const assistant = () => { const s = control()?.sessions?.() || []; const n = s.map((x) => x.client?.name).filter(Boolean); return n.length ? n.join(', ') : s.length ? 'a connected assistant' : null; };
  async function picture(target) {
    const c = control();
    if (!c || target === 'none') return { data: '', why: 'none asked' };
    let r;
    own = true;
    try { r = await c.call('ui_screenshot', { target: target || 'window', maxSize: 1400 }); } finally { own = false; }
    const img = r && !r.isError ? r.content?.find((x) => x.type === 'image') : null;
    if (!img) return { data: '', why: (r?.content?.find((x) => x.type === 'text')?.text || 'no picture could be taken').slice(0, 300) };
    const im = new Image();
    await new Promise((res, rej) => { im.onload = res; im.onerror = rej; im.src = 'data:' + img.mimeType + ';base64,' + img.data; });
    const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
    cv.getContext('2d').drawImage(im, 0, 0);
    return { data: cv.toDataURL('image/jpeg', 0.82), why: '' };
  }
  async function fileFinding(a) {
    const pic = await picture(a.picture_of);
    const fp = store.fingerprint(a.kind, a.title);
    const dup = (await store.all()).find((x) => x.fingerprint === fp);
    const f = {
      id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), date: new Date().toISOString(), madeBy: 'ai', assistant: assistant() || 'a connected assistant',
      task: run?.task || '', title: a.title, severity: a.severity, kind: a.kind, expected: a.expected, actual: a.actual, steps: a.steps || [], suggested_fix: a.suggested_fix,
      picture: pic.data, app: 'World BIM Platform', system: navigator.userAgent.slice(0, 200), fingerprint: fp, duplicateOf: dup ? dup.id : null,
    };
    await store.put(f); draw();
    return { filed: f.id, duplicate_of: f.duplicateOf, picture: pic.data ? 'attached' : 'not attached: ' + pic.why };
  }

  // ---------------------------------------------------------------- the assistant's tools (offered only after the person ticks this add-on under Settings › Add-ons)
  const obj = (properties = {}, required = []) => ({ type: 'object', properties, required, additionalProperties: false });
  const str = (description, maxLength) => ({ type: 'string', minLength: 1, maxLength, description });
  api.tools?.add({ name: 'tasks_list', group: 'read', title: 'Engineering tasks to try', description: 'The tasks of the AI-eye Visual Tester and how to work them: task_start, do the goal through the app (ui_list, ui_press, ui_run, ui_type), look with ui_screenshot, task_check, then finding_add for what is really wrong. A clean screen is a valid result: never file what you did not see.', inputSchema: obj(), run: () => ({ tasks: TASKS, severities: store.SEVERITIES, kinds: store.KINDS }) });
  api.tools?.add({ name: 'task_start', group: 'read', title: 'Start a task and its counting', description: 'Start a task: clicks, typed entries, direct model calls and time are counted from now. Changes nothing in the model.', inputSchema: obj({ task: str('A task id from tasks_list.', 40) }, ['task']), run: (a) => start(a.task) });
  api.tools?.add({ name: 'task_check', group: 'read', kind: 'check', title: 'Check the task', description: 'Run the task\'s checks on the open model and give the counts so far. finish: true ends the run and keeps it in the history.', inputSchema: obj({ finish: { type: 'boolean', default: false } }), run: (a) => check(!!a.finish) });
  api.tools?.add({ name: 'finding_add', group: 'edit', title: 'File a finding', description: 'File one thing you saw that is wrong or hard, with a suggested fix. It goes into this add-on\'s own list in the person\'s browser (the model is not changed), with a picture of the window as it is now. Look first; file only what is on the screen or in the check results.',
    inputSchema: obj({ title: str('One line.', 120), severity: { type: 'string', enum: store.SEVERITIES }, kind: { type: 'string', enum: store.KINDS }, expected: str('What a person would expect.', 500), actual: str('What happened or what the screen shows.', 800),
      steps: { type: 'array', maxItems: 20, items: { type: 'string', maxLength: 200 } }, suggested_fix: str('What to change. A suggestion, not a diagnosis.', 800), picture_of: { type: 'string', maxLength: 200, default: 'window', description: '"window", "view", a control id from ui_list, or "none".' } }, ['title', 'severity', 'kind', 'expected', 'actual', 'suggested_fix']),
    run: (a) => fileFinding(a) });
  api.tools?.add({ name: 'findings_list', group: 'read', title: 'Findings filed so far', description: 'The findings already filed (without pictures), to avoid filing one twice.', inputSchema: obj(), run: async () => ({ findings: (await store.all()).map(({ picture: _p, system: _s, ...f }) => f) }) });

  // ---------------------------------------------------------------- the panel
  const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === 'dataset') Object.assign(n.dataset, v); else n[k] = v; } n.append(...kids.filter((k) => k !== null && k !== undefined && k !== false)); return n; };
  const button = (label, fn, cls = 'btn btn-sm btn-outline-secondary me-1 mb-1', data = {}) => el('button', { type: 'button', className: cls, textContent: label, dataset: data, onclick: () => { Promise.resolve().then(fn).catch((e) => { note = String(e.message || e); draw(); }); } });
  function download(name, type, text) {
    const a = el('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  function connection() {
    const c = control(), who = assistant();
    if (!c) return t('conn.none');
    if (!c.enabled) return t('conn.off');
    if (!api.tools?.granted()) return t('conn.nogrant');
    return who ? t('conn.on', { name: who }) : t('conn.waiting');
  }
  let drawing = 0;
  async function draw() {
    if (!pane) return;
    const turn = ++drawing, list = await store.all();
    if (turn !== drawing) return;
    const c = counters();
    pane.replaceChildren(el('div', { className: 'p-2 small' },
      el('p', { textContent: t('intro') }),
      el('p', { className: 'alert alert-secondary py-1 px-2', textContent: connection(), dataset: { aiEyeConnection: '' } }),
      note ? el('p', { className: 'alert alert-warning py-1 px-2', textContent: note }) : null,
      el('h6', { textContent: t('tasks') }),
      ...TASKS.map((x) => el('div', { className: 'mb-2' }, el('div', { className: 'fw-semibold', textContent: x.discipline + ': ' + x.title }), el('div', { className: 'text-body-secondary', textContent: x.goal }),
        button(t('start'), () => { note = ''; start(x.id); }, undefined, { aiEyeStart: x.id }))),
      run ? el('div', { className: 'mb-2' }, el('div', { textContent: t(run.ended ? 'run.ended' : 'run.on', { task: run.task, clicks: c.clicks, typed: c.typed, calls: c.modelCalls, seconds: c.seconds }) }),
        button(t('check'), () => check(false), undefined, { aiEyeCheck: '' }), button(t('finish'), () => check(true), undefined, { aiEyeFinish: '' })) : null,
      last ? el('ul', { className: 'list-unstyled', dataset: { aiEyeResults: '' } }, ...last.checks.map((k) => el('li', { textContent: (k.ok ? t('pass') : t('fail')) + ' ' + k.label + ' (' + k.detail + ')', className: k.ok ? 'text-success' : 'text-danger' }))) : null,
      el('h6', { textContent: t('plain') }),
      button(t('plain.run'), () => { plain = pageLook(); draw(); }, undefined, { aiEyePlain: '' }),
      plain ? (plain.length ? el('ul', {}, ...plain.map((f) => el('li', { textContent: f.check + ': ' + f.where + ': ' + f.actual }))) : el('div', { textContent: t('plain.none') })) : null,
      el('h6', { className: 'mt-2', textContent: t('findings', { n: list.length }) }),
      list.length ? null : el('p', { textContent: t('findings.none') }),
      ...list.map((f) => el('details', { className: 'mb-1', dataset: { aiEyeFinding: f.id } }, el('summary', { textContent: '[' + f.severity + '] ' + f.title }),
        el('div', { textContent: t('f.by', { who: f.assistant }) }), el('div', { textContent: t('f.expected', { v: f.expected }) }), el('div', { textContent: t('f.actual', { v: f.actual }) }), el('div', { textContent: t('f.fix', { v: f.suggested_fix }) }),
        f.picture ? el('img', { src: f.picture, alt: f.title, className: 'img-fluid border' }) : null,
        button(t('delete'), async () => { await store.remove(f.id); draw(); }, 'btn btn-sm btn-outline-danger mt-1'))),
      list.length || history().length ? el('div', { className: 'mt-2' },
        button(t('export.html'), () => download('ai-eye-findings.html', 'text/html', store.reportHtml(list, history(), 'World BIM Platform')), undefined, { aiEyeExport: 'html' }),
        button(t('export.json'), () => download('ai-eye-findings.json', 'application/json', JSON.stringify({ format: 'cadcraft-ai-eye/1', runs: history(), findings: list }, null, 1)), undefined, { aiEyeExport: 'json' })) : null,
    ));
  }
  api.ui.panelTab({ id: 'eye', title: t('tab'), render: (p) => { pane = p; draw(); } });
  const offChange = control()?.on?.('change', () => { if (pane && !pane.hidden) draw(); });
  if (offChange) api.onDeactivate(offChange);
}
