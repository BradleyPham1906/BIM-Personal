/* V377: the clean screen shows less and loses nothing. The list in tests/fixtures/data/v377_before.json was read from the running app
   on 2026-12-25, before the change: every command, ribbon tool, view and rail button. Each must still be there and be reached. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();
const before = JSON.parse(fs.readFileSync(new URL('../fixtures/data/v377_before.json', import.meta.url), 'utf8'));
/* the typed commands are the top bar's list (src/js/shell/shell.js), which the engine's loader leaves out */
const shell = fs.readFileSync(new URL('../../src/js/shell/shell.js', import.meta.url), 'utf8');
const cad = new Function('return [' + shell.slice(shell.indexOf('var CADCMDS=[') + 13, shell.indexOf('\n  ];', shell.indexOf('var CADCMDS=['))) + ']')();
globalThis.window.__wsRegistry = cad.map((c) => ({ name: c[0], aliases: c[1], cad: c[2], desc: c[3] }));
const list = E.bimCmdCatalog(), ids = new Set(list.map((c) => c.id));
list.forEach((c) => { if (c.ribbon) ids.add('act:' + c.ribbon); });
const menu = new Set(E.bimCsReach());   /* V404: each in its zone, the Menu one of them */

/* tools an edition since has put under another name: each is asked for by the old one or, once that edition is in, the new one.
   CivilCraft 0.16: the 0.10 copy is a choice in Save as. CadCraft 0.16: Linked drawings is its panel's own command. */
const MOVED = { 'craft:civil:cmd:save-older': 'craft:civil:cmd:save-as', 'craft:cad:cmd:XREF': 'craft:cad:cmd:XREFPANEL' };
const GONE = /^craft:markup:/;   /* V426: the Markup tab; a sheet's own markup tools are in Present */
test('every command from before is still in Find a tool', () => {
  assert.equal(before.commands.length, 1490);
  assert.deepEqual(before.commands.filter((id) => !GONE.test(id) && !ids.has(id) && !ids.has(MOVED[id])), []);
});
test('every ribbon tool from before is still on the ribbon, which All tools opens', () => {
  const now = new Set(E.a3drAllCommands().map((a) => a.act));
  assert.ok(before.ribbon.length > 100);
  assert.deepEqual(before.ribbon.filter((a) => !now.has(a)), []);
});
test('every view and rail panel from before has its place', () => {
  assert.deepEqual(before.views.filter((v) => v !== 'sheets' && !menu.has('view:' + v)), []);
  assert.deepEqual(before.rail.filter((r) => r !== 'markupcraft' && !menu.has('tab:' + r) && !menu.has('rail:' + r)), []);
});
test('what stood in the top strips has its place', () => {
  for (const id of ['cmd:SAVE', 'cmd:OPEN', 'cmd:REDO', 'cmd:PLOT', 'cs:home', 'act:m:exportset', 'cmd:WORKFLOW', 'cmd:NEW', 'cmd:CLOSE', 'cs:full', 'cs:line', 'cs:ui']) assert.ok(menu.has(id), id);
});
test('every tool a step, a role or the Menu names is a tool there is', () => {
  const named = [...menu];
  for (const s in E.BIM_CS_STEPS) for (const t of E.BIM_CS_STEPS[s]) named.push(t[1]);
  for (const r of E.BIM_ROLES) for (const s in E.BIM_CS_STEPS) for (const t of E.bimCsTools(s, r.id, null)) named.push(t[1]);
  assert.deepEqual(named.filter((id) => /^(cmd|act|craft):/.test(id) && !ids.has(id)), []);
  for (const s in E.BIM_CS_VIEWS) for (const v of E.BIM_CS_VIEWS[s]) assert.ok(before.views.includes(v), v);
});
test('a step shows nine tools at most, a role\'s first, none twice', () => {
  for (const s in E.BIM_CS_STEPS) for (const r of ['no', ...E.BIM_ROLES.map((x) => x.id)]) for (const touch of [false, true]) {
    const T = E.bimCsTools(s, r, null, touch), names = T.map((t) => t[1]);
    assert.ok(T.length > 4 && T.length <= 9, s + ' ' + r);
    assert.equal(new Set(names).size, names.length);
    assert.equal(names.includes('cs:pan'), touch);
  }
  assert.deepEqual(E.bimCsTools('building', 'struct', null).slice(0, 3).map((t) => t[0]), ['Select', 'Column', 'Beam']);
  assert.ok(!E.bimCsTools('building', 'no', (id) => id !== 'cmd:WALL').some((t) => t[1] === 'cmd:WALL'));
});
test('the step in use: the one pressed, else the path\'s next, else the last', () => {
  const S = [{ id: 'site', next: false }, { id: 'mass', next: true }, { id: 'building', next: false }];
  assert.equal(E.bimCsStep('', S), 'mass');
  assert.equal(E.bimCsStep('building', S), 'building');
  assert.equal(E.bimCsStep('nothing', S), 'mass');
  assert.equal(E.bimCsStep('', [{ id: 'site' }]), 'present');
});
test('what is kept: the clean screen first, one line for who knew the old one, and what was opened', () => {
  assert.deepEqual(E.bimCsRead(null, false), { v: 2, mode: 'clean', panel: true, props: false, line: false, told: true });
  assert.equal(E.bimCsRead(null, true).told, false);
  assert.equal(E.bimCsRead('{"mode":"full","panel":true}', true).mode, 'full');
  assert.equal(E.bimCsRead('{"mode":"clean","panel":false}', true).panel, true, 'V389: shut by the app before, not by the person');
  assert.equal(E.bimCsRead('{"v":2,"mode":"clean","panel":false}', true).panel, false, 'shut by the person: it stays shut');
  assert.equal(E.bimCsRead('{"mode":"odd","panel":"yes"}', false).mode, 'clean');
  assert.equal(E.bimCsRead('not json', false).mode, 'clean');
});
test('Properties shows for a selection until it is shut, and again for the next one', () => {
  assert.equal(E.bimCsProps({ sel: '' }), false);
  assert.equal(E.bimCsProps({ sel: 'a', shut: '' }), true);
  assert.equal(E.bimCsProps({ sel: 'a', shut: 'a' }), false);
  assert.equal(E.bimCsProps({ sel: 'b', shut: 'a' }), true);
  assert.equal(E.bimCsProps({ sel: '', keep: true }), true);
  assert.equal(E.bimCsProps({ sel: '', asked: true }), true);
});
test('the bottom line names only the keys that work', () => {
  const k = (s) => E.bimCsKeys(s, 'Ctrl').map((x) => x[0]).join(' ');
  assert.equal(k({}), '');
  assert.equal(k({ tool: 'wall', types: true, runs: true, n: 0 }), 'x,y Esc');
  assert.equal(k({ tool: 'wall', types: true, runs: true, n: 3, closes: true }), '0-9 Enter U C F8 Esc');
  assert.equal(k({ tool: 'door', n: 0 }), 'Esc');
  assert.equal(k({ face: true }), '0-9 Enter Esc');
  assert.equal(k({ sel: true }), 'Arrows Delete Ctrl D Esc');
  assert.equal(k({ sel: true, storeys: true }), 'Arrows [ ] Delete Ctrl D Esc');   /* V388 */
  assert.equal(k({ sel: true, slide: true }), 'Shift 0-9 Esc');   /* V379 */
  assert.deepEqual(['slide', 'move'].map((slide) => E.bimCsKeys({ sel: true, slide }, 'Ctrl')[0][1]), ['slide freely', 'move freely']);   /* V380 */
});
