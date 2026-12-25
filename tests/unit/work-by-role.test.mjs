import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const X = loadEngine();

test('V374a: an app opened under a drawer leaves the drawer shut', () => {
  assert.equal(X.bimShellClears('takeoffcraft', 'browser', true), true);
  assert.equal(X.bimShellClears('bimcraft', 'civilcraft', true), true);
});
test('V374a: its button again, our own panels and a computer open the panel', () => {
  assert.equal(X.bimShellClears('bimcraft', 'bimcraft', true), false);
  assert.equal(X.bimShellClears('layers', 'browser', true), false);
  assert.equal(X.bimShellClears('bimcraft', 'browser', false), false);
});

/* ---- part B: the words people use at work (commands/words.js) ---- */
const list = (a) => Array.from(a);
const T = [[['punch list', 'snag'], ['P']], [['rebar', 'reinforcement'], ['F', 'W']], [['wall'], ['A']], [['retaining wall'], ['R', 'A']], [['cut and fill'], ['C']], [['truss'], ['S']]];
test('WO-01 bimWdFind: a phrase as it is typed, in any case and spacing', () => {
  const b = JSON.stringify(T);
  assert.deepEqual(list(X.bimWdFind('punch list', T)), ['P']);
  assert.equal(JSON.stringify(T), b, 'the input was changed');
  assert.deepEqual(list(X.bimWdFind('  Punch-List ', T)), ['P']);
  assert.deepEqual(list(X.bimWdFind('rebar', T)), ['F', 'W']);
});
test('WO-01 bimWdFind: the exact phrase first, then the one that begins so, then the one inside; no id twice', () => {
  assert.deepEqual(list(X.bimWdFind('retaining wall', T)), ['R', 'A'], 'exact R, A; wall inside gives A, there already');
  assert.deepEqual(list(X.bimWdFind('retaining wall drainage', T)), ['A', 'R'], 'both inside: the table\'s order');
  assert.deepEqual(list(X.bimWdFind('punch', T)), ['P']);
});
test('WO-01 bimWdFind: a plural is the same word, a part of a word is not', () => {
  assert.deepEqual(list(X.bimWdFind('snags', T)), ['P']); assert.deepEqual(list(X.bimWdFind('punch lists', T)), ['P']); assert.deepEqual(list(X.bimWdFind('truss', T)), ['S']);
  assert.deepEqual(list(X.bimWdFind('wallpaper', T)), []); assert.deepEqual(list(X.bimWdFind('drywall', T)), []);
});
test('WO-01 bimWdFind: a beginning needs three letters, and nothing typed is nothing found', () => {
  assert.deepEqual(list(X.bimWdFind('re', T)), []); assert.deepEqual(list(X.bimWdFind('reb', T)), ['F', 'W']);
  assert.deepEqual(list(X.bimWdFind('', T)), []); assert.deepEqual(list(X.bimWdFind(null, T)), []); assert.deepEqual(list(X.bimWdFind('and', T)), [], 'a word inside a phrase does not find it');
});
test('V374b: the line above the answers is for a phrase typed in full', () => {
  const N = [[['heat load'], ['C'], 'None.'], [['load'], ['A']]];
  assert.equal(X.bimWdNote('Heat loads', N), 'None.');
  assert.equal(X.bimWdNote('heat', N), ''); assert.equal(X.bimWdNote('load', N), ''); assert.equal(X.bimWdNote('', N), '');
});
/* the commands themselves are in the page's shell, which this engine has not; its aliases are read there by the browser check */
test('V374b: every word leads to a row of the search', () => {
  const have = new Set();
  X.HUB_BIM_TOOLS.rows.forEach((r) => have.add('craft:bim:' + r[3]));
  X.HUB_CRAFT_TOOLS.forEach((r) => have.add('craft:' + r[0] + ':' + r[2]));
  const lost = X.BIM_WORDS.flatMap((r) => list(r[1])).filter((id) => id.startsWith('craft:') && !have.has(id));
  assert.deepEqual(list(lost), []);
});
test('V374b: BimCraft\'s tools are each one row, none that it says is not built', () => {
  const R = X.HUB_BIM_TOOLS.rows, ids = R.map((r) => r[3]);
  assert.ok(R.length > 150); assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.includes('duct') && !ids.includes('sync') && !ids.includes('titleblock'));
  assert.equal(X.hubBimToolItems().length, R.length);
});
test('V374b: Duct comes before Deduct, and letters in one of our own run-together names still count', () => {
  const bim = X.hubBimToolItems().find((i) => i.id === 'craft:bim:duct'), ded = X.hubCraftToolItems().find((i) => i.name === 'Deduct');
  assert.equal(X.bimCmdTier(bim, 'duct').tier, 0);
  assert.equal(X.bimCmdTier(ded, 'duct').tier, 7.5);
  assert.equal(X.bimCmdTier({ name: 'SUNSTUDY', aliases: [], desc: '', where: [], terms: '' }, 'study').tier, 4);
  assert.equal(X.bimCmdTier({ name: 'Electrical Devices', aliases: [], desc: '', where: [], terms: '', craft: {} }, 'dev').tier, 4);
});
test('V374b: a BimCraft tool that one of our commands opens is that command', () => {
  const a = X.hubBimActs();
  assert.equal(a.wall, 'bim:wall'); assert.equal(a.duct, undefined);
});
