/* V178 WO-13: the report's stored shape and each board's figures (src/js/engine/sheets/report-build.js). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();

test('a stored report keeps only its valid parts', () => {
  assert.equal(X.bimRptValid(null), null);
  assert.equal(X.bimRptValid({ boards: 'x' }), null);
  const R = X.bimRptValid({ id: 'rpt-1', families: { sa: 1 }, boards: ['board-c3', 'board-9', 7], entries: { 'board-c3': 'SA-01', 'board-c4': 'SA-02' },
    def: { version: 3, props: { project: 'Hill', kind: 'Site analysis', bad: 'x' } },
    insts: { 'board-c3': { version: 2, overrides: { project: 'Own', n: 4 } } } });
  assert.deepEqual(R.boards, ['board-c3']);
  assert.deepEqual(R.entries, { 'board-c3': 'SA-01' });
  assert.equal(R.def.version, 3);
  assert.deepEqual(R.def.props, { project: 'Hill', kind: 'Site analysis' });
  assert.deepEqual(R.insts['board-c3'], { id: 'board-c3', defId: 'rpt-title', version: 2, overrides: { project: 'Own' } });
  assert.equal(R.manifest, null);
});

test('a board heading follows its instance; overrides win', () => {
  const R = X.bimRptValid({ boards: ['board-c1'], entries: { 'board-c1': 'SA-04' }, def: { props: { project: 'Hill', kind: 'Site analysis' } },
    insts: { 'board-c1': { overrides: {} } } });
  assert.equal(X.bimRptHeading(R, 'board-c1'), 'SA-04 Climate | Site analysis, Hill');
  R.insts['board-c1'].overrides.project = 'Lot 9';
  assert.equal(X.bimRptHeading(R, 'board-c1'), 'SA-04 Climate | Site analysis, Lot 9');
});

test('each entry has a heading, its figures two to a row, and its numbers line', () => {
  const F = X.bimRptFigs({ id: 'SA-04', title: 'Climate' }, 'H');
  assert.equal(F[0].f, 'text');
  assert.deepEqual(F.slice(1, 4).map((f) => [f.f, f.x, f.w]), [['clim.temp', 0, 6], ['clim.wind', 6, 6], ['clim.sun', 0, 6]]);
  assert.match(F[4].o.t, /\{\{sun\.sixplus\}\}/);
  const D6 = X.bimRptFigs({ id: 'DA-06', title: 'Perspectives' }, 'H');
  assert.deepEqual(D6.map((f) => [f.f, f.w]), [['text', 12], ['mdl.street', 12]]);   /* V367: the DA sheets have the design's own figures */
});
