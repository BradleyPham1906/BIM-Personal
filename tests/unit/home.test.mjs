import test from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();

test('V349a: the greeting follows the hour', () => {
  assert.equal(E.bimHomeGreeting(5), 'Good morning');
  assert.equal(E.bimHomeGreeting(11), 'Good morning');
  assert.equal(E.bimHomeGreeting(12), 'Good afternoon');
  assert.equal(E.bimHomeGreeting(17), 'Good afternoon');
  assert.equal(E.bimHomeGreeting(18), 'Good evening');
  assert.equal(E.bimHomeGreeting(2), 'Good evening');
});

test('V349a: only the page sections, folded, are kept', () => {
  assert.deepEqual(E.bimHomeFoldParse('{"ws":true,"quick":false,"x":true}'), { ws: true });
  assert.deepEqual(E.bimHomeFoldParse('not json'), {});
  assert.deepEqual(E.bimHomeFoldParse(null), {});
});

test('V349a: a card per workspace but All tools, numbered, with each chip once', () => {
  const cards = E.bimHomeWsCards([
    { id: 'all', name: 'All tools', tabs: null },
    { id: 'build', name: 'Design and build', tabs: ['arch', 'struct', 'a3dview', 'detail'] },
    { id: 'price', name: 'Report and price', tabs: ['takeoff', 'a3dview'] }
  ], 'price');
  assert.equal(cards.length, 2);
  assert.deepEqual(cards.map((c) => c.n), [1, 2]);
  assert.deepEqual(cards[0].chips, ['Building', 'Detail']);
  assert.equal(cards[0].cur, false);
  assert.equal(cards[1].cur, true);
  assert.ok(cards[0].text.length > 10);
});

test('V349a: the apps with work kept come from the project record', () => {
  assert.deepEqual(E.bimHomeAppsWith({ v: 1, apps: { civil: {}, takeoff: {}, markup: {} }, links: {} }), ['Civil', 'Takeoff']);
  assert.deepEqual(E.bimHomeAppsWith(null), []);
});

test('V349a: the page escapes names and says when no project is open', () => {
  const h = E.bimHomeHtml({ now: new Date(2026, 11, 6, 9), fold: { ws: true }, cards: '', active: null, apps: [], ws: [] });
  assert.match(h, /Good morning/);
  assert.match(h, /No project is open/);
  assert.match(h, /hm-sec hm-folded" data-hmsec="ws"/);
  assert.match(h, /class="hm-go" data-st="new">\+ New project/);
  const a = E.bimHomeHtml({ now: new Date(2026, 11, 6, 20), fold: {}, cards: '<i>c</i>', active: { name: 'A<b>', objs: 3, file: null }, apps: ['Civil'], ws: [] });
  assert.match(a, /A&lt;b&gt;/);
  assert.match(a, /<dd>Civil<\/dd>/);
  assert.match(a, /data-home="space"[^>]*>Continue A&lt;b&gt;/);
  assert.match(a, /<i>c<\/i>/);
});

test('V349g: each start is offered once, help is in the rail', () => {
  const a = E.bimHomeHtml({ now: new Date(2026, 11, 14, 9), fold: {}, projects: [], active: { id: 'p', name: 'P', objs: 0, file: { kind: 'unsaved', text: 'Not saved to a file' } }, apps: [], ws: [] });
  for (const k of ['data-st="open"', 'data-home="file"', 'data-home="space"', 'data-home="guide"', 'data-st="new"']) {
    assert.equal(a.split(k).length - 1, 1, k);
  }
  assert.equal(a.split('data-home="find"').length - 1, 1);   /* V389: the rail; the bar on top has it too */
  assert.match(a, /data-home="save">Save to a file/);
  assert.match(a, /class="hm-warn">Not saved to a file/);
  assert.match(a, /No projects yet/);
});

test('V349g: the project rows are found by name, sorted, and say their state', () => {
  const list = [
    { id: 'b', name: 'Bridge', objs: 1, open: true, loaded: true, saved: 0, file: { kind: 'changed', text: 'Changes not saved to b.json' } },
    { id: 'c', name: 'canal', objs: 4, open: true, loaded: false, saved: 0 },
    { id: 'a', name: 'Annex', objs: 0, open: false, loaded: false, saved: new Date(2026, 11, 9, 10).getTime() }
  ];
  const r = E.bimHomeProjRows(list, '', 'recent', 'b');
  assert.deepEqual(r.map((x) => x.id), ['b', 'c', 'a']);
  assert.deepEqual(r.map((x) => x.state), ['active', 'open', 'closed']);
  assert.equal(r[0].warn, true);
  assert.equal(r[0].note, 'Changes not saved to b.json');
  assert.equal(r[1].note, 'Open in a tab');
  assert.equal(r[2].note, 'Closed Wed 9 Dec');
  assert.deepEqual(r.map((x) => x.del), [false, false, true]);
  assert.deepEqual(E.bimHomeProjRows(list, '', 'name', 'b').map((x) => x.name), ['Annex', 'Bridge', 'canal']);
  assert.deepEqual(E.bimHomeProjRows(list, 'AN', 'recent', 'b').map((x) => x.id), ['c', 'a']);
  const h = E.bimHomeHtml({ now: new Date(2026, 11, 14, 9), fold: {}, projects: list, sort: 'name', active: { id: 'b', name: 'Bridge', objs: 1, file: list[0].file }, apps: [], ws: [] });
  assert.match(h, /data-st="del" data-doc="a" data-name="Annex"/);
  assert.match(h, /data-home="sort" data-k="name" aria-pressed="true"/);
  assert.match(h, /<span class="hm-count">3<\/span>/);
});

test('V349g: coming up lists overdue and near tasks and events by day, then undated tasks', () => {
  const now = new Date(2026, 11, 14, 9).getTime();
  const w = E.bimWfNew();
  E.bimWfAdd(w, 'tasks', { title: 'Late', due: '2026-12-10' }, now);
  E.bimWfAdd(w, 'tasks', { title: 'Far', due: '2026-12-30' }, now);
  E.bimWfAdd(w, 'tasks', { title: 'Soon', due: '2026-12-15' }, now);
  E.bimWfAdd(w, 'tasks', { title: 'Any time' }, now);
  E.bimWfFind(w, 'tasks', E.bimWfAdd(w, 'tasks', { title: 'Done', due: '2026-12-14' }, now)).done = true;
  w.events.push({ id: 'e1', title: 'Site visit', day: '2026-12-14', time: '10:00', where: 'Lot 4', note: '' });
  w.events.push({ id: 'e0', title: 'Past', day: '2026-12-01', time: '', where: '', note: '' });
  const g = E.bimHomeAgenda(w, now);
  assert.deepEqual(g.items.map((x) => x.title), ['Late', 'Site visit, Lot 4', 'Soon', 'Any time']);
  assert.deepEqual(g.items.map((x) => x.when), ['Overdue, Thu 10 Dec', 'Today', 'Tomorrow', 'No date']);
  assert.equal(g.items[0].late, true);
  assert.equal(g.open, 4);
  assert.equal(E.bimHomeAgenda(w, now, 2).more, 2);
  const h = E.bimHomeHtml({ now: new Date(now), fold: {}, projects: [], active: { id: 'p', name: 'P', objs: 0 }, apps: [], ws: [], agenda: g, timer: { ms: 0, run: false, label: 'none yet' } });
  assert.match(h, /data-home="taskdone" data-k="[^"]+" aria-label="Mark done: Late"/);
  assert.match(h, /data-hmform="task"/);
  assert.match(h, /data-home="timer" data-k="start">Start the timer/);
  assert.match(h, /4 open/);
});

test('V349h: only projects count as projects in the store, not the apps\' documents or captures', () => {
  assert.equal(E.bimStoreIsProject('doc-mj2k1x-abc'), true);
  for (const k of ['craft:9f2a', 'splat:s1', 'tpl:t1', 'lib:family', 'lib:file:doc-1', 'img:abc', '', null]) {
    assert.equal(E.bimStoreIsProject(k), false, String(k));
  }
});

test('V349h: Home offers to clear the closed projects with nothing in them, never an open one or one with work', () => {
  const list = [
    { id: 'a', name: 'Live', objs: 5, open: true, loaded: true, saved: 0 },
    { id: 'b', name: 'Tab', objs: 0, open: true, loaded: false, saved: 0 },
    { id: 'c', name: 'Recovered project', objs: 0, open: false, loaded: false, saved: 1 },
    { id: 'd', name: 'Recovered project', objs: 0, open: false, loaded: false, saved: 1 },
    { id: 'e', name: 'Kept', objs: 3, open: false, loaded: false, saved: 1 }
  ];
  assert.equal(E.bimHomeEmptyCount(list), 2);
  const h = E.bimHomeHtml({ now: new Date(2026, 11, 14, 9), fold: {}, projects: list, active: { id: 'a', name: 'Live', objs: 5 }, apps: [], ws: [] });
  assert.match(h, /data-home="clearempty" data-k="2"[^>]*>Clear 2 empty projects/);
  const none = E.bimHomeHtml({ now: new Date(2026, 11, 14, 9), fold: {}, projects: list.slice(0, 2), active: { id: 'a', name: 'Live', objs: 5 }, apps: [], ws: [] });
  assert.doesNotMatch(none, /clearempty/);
});
