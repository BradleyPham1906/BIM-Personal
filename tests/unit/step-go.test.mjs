/* V389 (docs/work-orders/v389/SPEC.md): a step goes to where its work is, the panel at the left is open from the start, and the
   presentation opens on a page with something to show. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();
const J = (o) => JSON.parse(JSON.stringify(o));
const at = (o) => J(E.bimSgPlan({ step: 'mass', tab: 'browser', shut: false, was: null, paper: false, pages: 0, ...o }));

test('Analyze shows its panel; Present shows the pages and opens the first', () => {
  assert.deepEqual(at({ step: 'analyze' }), { model: false, tab: 'analyze', shut: null, was: { tab: 'browser', shut: false }, page: false });
  assert.deepEqual(at({ step: 'present', pages: 3 }), { model: false, tab: 'presentation', shut: null, was: { tab: 'browser', shut: false }, page: true });
  assert.equal(at({ step: 'present', pages: 0 }).page, false);
  assert.equal(at({ step: 'present', pages: 3, paper: true }).page, false, 'a page being read stays');
  assert.equal(at({ step: 'analyze', paper: true }).model, true, 'Analyze is on the model');
  assert.equal(at({ step: 'analyze', tab: 'analyze' }).tab, '', 'its panel is there already');
  assert.equal(at({ step: 'analyze', tab: 'analyze', shut: true }).tab, 'analyze');
});
test('the other steps go back to the model, with the panel there was', () => {
  const was = { tab: 'layers', shut: false };
  assert.deepEqual(at({ paper: true, tab: 'presentation', was }), { model: true, tab: 'layers', shut: null, was: null, page: false });
  assert.equal(at({ step: 'present', tab: 'analyze', was }).was.tab, 'layers', 'from step to step the first is kept');
  assert.equal(at({ tab: 'assets', was }).tab, '', 'a panel chosen since is left alone');
  assert.deepEqual(at({}), { model: false, tab: '', shut: null, was: null, page: false });
});
test('a panel that was shut is lent and shut again; one shut meanwhile stays shut', () => {
  assert.equal(at({ step: 'present', shut: true }).was.shut, true);
  assert.equal(at({ tab: 'presentation', was: { tab: 'layers', shut: true } }).shut, true);
  assert.equal(at({ tab: 'presentation', shut: true, was: { tab: 'layers', shut: false } }).shut, true);
});
test('the presentation opens on the first design sheet with something on it', () => {
  const ent = { a: 'A-01', b: 'DA-01', c: 'DA-02' };
  assert.equal(E.bimPrdFirst(['a', 'b', 'c'], ent, { 'DA-01': false, 'DA-02': true }), 'c');
  assert.equal(E.bimPrdFirst(['a', 'b', 'c'], ent, {}), 'b');
  assert.equal(E.bimPrdFirst(['a'], ent, {}), 'a');
});
test('the tabs at the bottom show only when asked for', () => {
  assert.equal(E.bimUiParse(null).tabs, false);
  assert.equal(E.bimUiParse('{"tabs":true}').tabs, true);
  assert.equal(E.bimUiParse('{"tabs":true}').status, true);
});
