import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();
const T0 = Date.UTC(2026, 11, 6, 15, 0, 0);

test('V350b: issues are numbered one after the last, logged newest first, and kept through a stored file', () => {
  const w = E.bimWfNew();
  E.bimWfIssueAdd(w, { title: 'For tender', to: 'Contractor', files: ['PDF/plan.pdf', 'IFC/building.ifc', 7], left: 2, point: 'c-1' }, T0);
  E.bimWfIssueAdd(w, { title: '' }, T0 + 1);
  assert.deepEqual(w.issues.map((x) => [x.no, x.title]), [[2, 'Issue'], [1, 'For tender']]);
  assert.deepEqual(w.issues[1].files, ['PDF/plan.pdf', 'IFC/building.ifc']);
  const c = E.bimWfClean(JSON.parse(JSON.stringify(w)));
  assert.deepEqual(c.issues, w.issues);
  assert.equal(E.bimWfClean({ v: 1, issues: [{ id: 'w9', no: -3, files: 'x' }] }).issues[0].no, 1);
  assert.equal(E.bimWfIssueZip('Tower', 3), 'Tower issue 03.zip');
  assert.equal(E.bimWfIssueZip('Tower', 12), 'Tower issue 12.zip');
  const chip = E.bimWfChips(w, T0).find((x) => x.k === 'records');
  assert.equal(chip.val, 'Issue 2, ' + E.bimWfDay(T0 + 1));
});

test('V350b: restore points follow the branch from its head back, newest first', () => {
  const H = { branch: 'main', head: 'c3', branches: { main: 'c3', opt: 'c4' }, commits: [
    { id: 'c1', parent: null, msg: 'Start', at: '2026-12-01T10:00:00Z', tree: [[1], [2]] },
    { id: 'c2', parent: 'c1', msg: 'Walls', at: '2026-12-02T10:00:00Z', tree: [[1], [2], [3]] },
    { id: 'c3', parent: 'c2', msg: 'Roof', at: '2026-12-03T10:00:00Z', tree: [] },
    { id: 'c4', parent: 'c2', msg: 'Option', at: '2026-12-04T10:00:00Z', tree: [] }] };
  assert.deepEqual(E.bimWfPoints(H).map((p) => p.msg), ['Roof', 'Walls', 'Start']);
  assert.deepEqual(E.bimWfPoints(H, 'opt').map((p) => p.id), ['c4', 'c2', 'c1']);
  assert.equal(E.bimWfPoints(H)[1].objs, 3);
  assert.deepEqual(E.bimWfPoints({ commits: [] }), []);
  assert.deepEqual(E.bimWfPoints(null), []);
});

test('V350b: the Records tab shows the three parts, and Issue a set is off when nothing can be written', () => {
  const w = E.bimWfNew();
  const off = E.bimWfRecordsHtml(w, [], false);
  assert.match(off, /data-wfform="point"/);
  assert.match(off, /No restore points yet/);
  assert.match(off, /<button class="a3d-btn a3d-btn-pri" disabled>Issue a set/);
  assert.match(off, /data-wfbinder/);
  E.bimWfIssueAdd(w, { title: 'For <permit>', files: ['a'], left: 1 }, T0);
  const on = E.bimWfRecordsHtml(w, [{ id: 'c1', msg: 'Roof', at: '2026-12-03T10:00:00Z', objs: 2 }], true);
  assert.match(on, /data-wfrestore="c1"/);
  assert.match(on, /Issue 01<\/b><span>For &lt;permit&gt;/);
  assert.match(on, /1 file, 1 left out/);
  assert.doesNotMatch(on, /disabled>Issue a set/);
});

test('V350b: the report binder gathers every report, escaped, with its contents list', () => {
  const w = E.bimWfNew();
  E.bimWfAdd(w, 'tasks', { title: 'Check <stairs>' }, T0);
  E.bimWfAdd(w, 'notes', { title: 'Site', text: 'Gate east' }, T0);
  E.bimWfAddTime(w, 90, 'Drawing', T0);
  const h = E.bimWfBinderHtml({ project: 'Tower & Co', when: T0, counts: [['Walls', 4], ['Floors', 1]],
    schedules: [{ label: 'Areas by Level', cols: ['Level', 'Gross'], rows: [['L1', '120.00']] }, { label: 'Earthwork', cols: ['Pad'], rows: [] }],
    points: [{ msg: 'Roof', at: '2026-12-03T10:00:00Z', objs: 5 }], w });
  assert.ok(h.startsWith('<!DOCTYPE html>'));
  assert.match(h, /<title>Tower &amp; Co: report binder<\/title>/);
  assert.match(h, /5 elements in all/);
  assert.match(h, /<td>L1<\/td><td>120.00<\/td>/);
  assert.match(h, /No earthwork in the model yet/);
  assert.match(h, /Check &lt;stairs&gt;/);
  assert.match(h, /1 h 30 min in all/);
  assert.match(h, /Nothing issued yet/);
  const toc = h.match(/<li><a href="#s\d+">/g).length;
  assert.equal(toc, 9, 'the model, two schedules, points, issues, tasks, time, events, notes');
  assert.equal((h.match(/<section id="s/g) || []).length, toc);
});
