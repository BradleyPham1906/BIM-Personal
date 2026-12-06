import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();
const T0 = Date.UTC(2026, 11, 6, 15, 0, 0);

test('V350a: notes, tasks and events are added with ids, newest first', () => {
  const w = E.bimWfNew();
  const a = E.bimWfAdd(w, 'notes', { title: 'Site visit', text: 'Gate is on the east' }, T0);
  const b = E.bimWfAdd(w, 'tasks', { title: 'Send the survey', due: '2026-12-10' }, T0);
  const c = E.bimWfAdd(w, 'tasks', { title: '', due: 'soon' }, T0);
  assert.deepEqual([a, b, c], ['w1', 'w2', 'w3']);
  assert.equal(w.tasks[0].title, 'Untitled task');
  assert.equal(w.tasks[0].due, '');
  assert.equal(E.bimWfAdd(w, 'events', { title: 'Meeting' }, T0), '', 'an event needs a day');
  assert.equal(E.bimWfAdd(w, 'bad', {}, T0), '');
  assert.ok(E.bimWfRemove(w, 'notes', a));
  assert.equal(w.notes.length, 0);
});

test('V350a: the timer runs, pauses, resumes and stops into a time entry', () => {
  const w = E.bimWfNew();
  assert.ok(E.bimWfTimerStart(w, T0));
  assert.equal(E.bimWfTimerStart(w, T0 + 1), false);
  assert.equal(E.bimWfTimerMs(w, T0 + 60000), 60000);
  assert.ok(E.bimWfTimerPause(w, T0 + 60000));
  assert.equal(E.bimWfTimerMs(w, T0 + 999999), 60000, 'paused, it does not run');
  E.bimWfTimerStart(w, T0 + 120000);
  w.timer.note = 'Drawing';
  const id = E.bimWfTimerStop(w, T0 + 180000);
  assert.equal(w.time[0].id, id);
  assert.equal(w.time[0].ms, 120000);
  assert.equal(w.time[0].note, 'Drawing');
  assert.deepEqual(w.timer, { start: 0, acc: 0, note: '' });
  assert.equal(E.bimWfTimerStop(w, T0), '', 'nothing timed, nothing kept');
  assert.ok(E.bimWfAddTime(w, 30, 'Call', T0));
  assert.equal(E.bimWfAddTime(w, 0, '', T0), '');
  assert.equal(E.bimWfAddTime(w, 2000, '', T0), '', 'over a day by hand is refused');
  assert.equal(E.bimWfDur(150 * 60000), '2 h 30 min');
});

test('V350a: a stored workflow is checked: bad items and duplicate ids dropped, the counter kept ahead', () => {
  assert.equal(E.bimWfClean(null), null);
  assert.equal(E.bimWfClean({ v: 2 }), null);
  const w = E.bimWfClean({ v: 1, seq: 2, notes: [{ id: 'w7', title: 'A', text: 'x', at: 5, evil: 1 }, { id: 'w7', title: 'dup' }, 'x', { id: 'bad' }],
    tasks: [{ id: 'w3', title: 'T', done: 1, due: 'x' }], events: [{ id: 'w4', title: 'E', day: 'nope' }, { id: 'w5', title: 'F', day: '2026-12-08', time: '9:00' }],
    time: [{ id: 'w6', start: -5, ms: 60000 }], timer: { start: 'x', acc: 1000 } });
  assert.deepEqual(w.notes, [{ id: 'w7', title: 'A', text: 'x', at: 5 }]);
  assert.deepEqual(w.tasks, [{ id: 'w3', title: 'T', done: true, due: '', at: 0 }]);
  assert.deepEqual(w.events.map((e) => [e.id, e.time]), [['w5', '']]);
  assert.equal(w.time[0].start, 0);
  assert.deepEqual(w.timer, { start: 0, acc: 1000, note: '' });
  assert.equal(w.seq, 8);
  assert.equal(E.bimWfAdd(w, 'notes', {}, T0), 'w8');
});

test('V350a: the summary chips say none yet until used', () => {
  assert.deepEqual(E.bimWfChips(null, T0).map((c) => c.val), ['none yet', 'none yet', 'none yet', 'none yet', 'none yet', 'none yet']);
  const w = E.bimWfNew();
  E.bimWfAdd(w, 'tasks', { title: 'a' }, T0); E.bimWfAdd(w, 'tasks', { title: 'b' }, T0); w.tasks[0].done = true;
  E.bimWfAddTime(w, 90, '', T0);
  E.bimWfAdd(w, 'events', { title: 'old', day: '2020-01-01' }, T0); E.bimWfAdd(w, 'events', { title: 'new', day: '2099-01-01' }, T0);
  const c = E.bimWfChips(w, T0);
  assert.deepEqual(c.map((x) => x.k), ['tasks', 'timer', 'events', 'notes', 'people', 'records']);
  assert.deepEqual(c.map((x) => x.val), ['1 open of 2', '1 h 30 min', '1 coming', 'none yet', 'none yet', 'none yet']);
});

test('V350a: events as an iCalendar file: escaped text, all-day and timed, CRLF lines', () => {
  const w = E.bimWfNew();
  E.bimWfAdd(w, 'events', { title: 'Review, level 2; walls', day: '2026-12-31' }, T0);
  E.bimWfAdd(w, 'events', { title: 'Site', day: '2026-12-08', time: '09:30', where: 'North gate', note: 'Bring boots\nand the plan' }, T0);
  const s = E.bimWfIcs(w, 'My project', T0);
  assert.ok(s.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n'));
  assert.ok(s.endsWith('END:VCALENDAR\r\n'));
  assert.ok(s.includes('SUMMARY:Review\\, level 2\\; walls\r\n'));
  assert.match(s, /DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101/);
  assert.match(s, /DTSTART:20261208T093000/);
  assert.match(s, /DESCRIPTION:Bring boots\\nand the plan/);
  assert.match(s, /DTSTAMP:20261206T150000Z/);
  assert.ok(s.split('\r\n').every((l) => l.length <= 75));
});

test('V350a: Home shows the workflow tools only with a project open', () => {
  const chips = E.bimWfChips(null, T0);
  const on = E.bimHomeHtml({ now: new Date(2026, 11, 6, 9), fold: {}, cards: '', active: { name: 'P', objs: 0 }, apps: [], ws: [], flow: chips });
  assert.match(on, /data-hmsec="flow"/);
  assert.match(on, /data-home="wf" data-k="timer"[\s\S]*Start the timer/);
  const off = E.bimHomeHtml({ now: new Date(2026, 11, 6, 9), fold: {}, cards: '', active: null, apps: [], ws: [], flow: chips });
  assert.doesNotMatch(off, /data-hmsec="flow"/);
  assert.deepEqual(E.bimHomeFoldParse('{"flow":true}'), { flow: true });
});
