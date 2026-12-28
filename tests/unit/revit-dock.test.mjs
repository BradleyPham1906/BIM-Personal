import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const E = loadEngine();

test('User Interface: every part shows unless kept off; unknown and broken values are ignored', () => {
  assert.deepEqual(E.bimUiParse(null), { props: true, browser: true, nav: true, status: true, tabs: false });
  assert.deepEqual(E.bimUiParse('{"nav":false,"x":false}'), { props: true, browser: true, nav: false, status: true, tabs: false });
  assert.deepEqual(E.bimUiParse('{"props":0}'), { props: true, browser: true, nav: true, status: true, tabs: false });
  assert.deepEqual(E.bimUiParse('not json'), { props: true, browser: true, nav: true, status: true, tabs: false });
});

test('User Interface on the clean screen has no switch for the sheet tabs; the full screen keeps it', () => {
  const ids = (clean) => Array.from(E.bimUiList(clean), (it) => it[0]);
  assert.deepEqual(ids(true), ['props', 'browser', 'nav', 'status']);
  assert.deepEqual(ids(false), ['props', 'browser', 'nav', 'status', 'tabs']);
});

test('the dock splitter keeps Properties between 15 and 85 percent, 45 by default', () => {
  assert.equal(E.bimDockFrac(null), 0.45);
  assert.equal(E.bimDockFrac('0.6'), 0.6);
  assert.equal(E.bimDockFrac(0.02), 0.15);
  assert.equal(E.bimDockFrac(3), 0.85);
  assert.equal(E.bimDockFrac('x'), 0.45);
});

test('a press on the splitter steps Properties\' share: 30, 45, 60, then back to 30', () => {
  assert.equal(E.bimDockNext(0.15), 0.3);
  assert.equal(E.bimDockNext(0.3), 0.45);
  assert.equal(E.bimDockNext(0.45), 0.6);
  assert.equal(E.bimDockNext(0.6), 0.3);
  assert.equal(E.bimDockNext(0.85), 0.3);
});

test('the selection toggles: links, underlay on another level, pinned; each off refuses only its own', () => {
  const on = { links: true, underlay: true, pinned: true };
  const wall = { id: 'a' }, pinned = { id: 'b', locked: true }, xref = { id: 'c', xref: { id: 'x' }, locked: true }, bld = { id: 'd', bim: { building: true } };
  assert.ok([wall, pinned, xref, bld].every((o) => E.bimSelToggleOk(o, on, 'L1', 'L1')));
  assert.equal(E.bimSelToggleOk(xref, { ...on, links: false }, 'L1', 'L1'), false);
  assert.equal(E.bimSelToggleOk(bld, { ...on, links: false }, 'L1', 'L1'), false);
  assert.equal(E.bimSelToggleOk(xref, { ...on, pinned: false }, 'L1', 'L1'), true, 'a link is a link, not a pinned element');
  assert.equal(E.bimSelToggleOk(pinned, { ...on, pinned: false }, 'L1', 'L1'), false);
  assert.equal(E.bimSelToggleOk(wall, { ...on, pinned: false }, 'L1', 'L1'), true);
  assert.equal(E.bimSelToggleOk(wall, { ...on, underlay: false }, 'L1', 'L2'), false);
  assert.equal(E.bimSelToggleOk(wall, { ...on, underlay: false }, 'L1', 'L1'), true);
  assert.equal(E.bimSelToggleOk(wall, { ...on, underlay: false }, 'L1', null), true, 'an object on no level is never underlay');
});
