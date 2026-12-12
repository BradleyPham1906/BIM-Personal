// V235 WO-10: Graph Lab's overlay on the programme's diagram (bim/program-lab-panel.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';
const E = loadEngine();

test('the overlay colours clusters, rings the articulation rooms, draws the bridge red and leaves suggested links out', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
  const pairs = [['a', 'b'], ['b', 'c'], ['a', 'c'], ['d', 'e'], ['e', 'f'], ['d', 'f'], ['c', 'd']];
  const nodes = ids.map((id, i) => ({ id, item: id, building: 'B', r: 1, x: i * 3, y: 0, vx: 0, vy: 0, fx: null, fy: null }));
  const links = pairs.map((p) => ({ a: p[0], b: p[1], strength: 1 })).concat([{ a: 'a', b: 'f', strength: 1, suggested: true }]);
  E.A3D_PG.sim = { nodes, links, parents: {}, opts: {}, alpha: 0 };
  E.A3D_PG.model = { names: { B: 'Main' }, meta: {} };
  E.A3D_GLAB.colour = 'zones'; E.A3D_GLAB.gamma = 1; E.A3D_GLAB.path = -1;
  const D = { parents: [], links: links.map(() => ({ a: [0, 0], b: [1, 1], strength: 1 })), nodes: nodes.map(() => ({ fill: '#fff' })) };
  E.bimGlOverlay(D);
  assert.deepEqual(D.nodes.map((n) => n.ring), [false, false, true, true, false, false]);
  assert.deepEqual(D.links.map((l) => l.hl), [false, false, false, false, false, false, true, false]);
  assert.equal(D.nodes[0].fill, D.nodes[2].fill); assert.notEqual(D.nodes[0].fill, D.nodes[3].fill);
  const R = E.A3D_GLAB.res;
  assert.equal(R.links, 7, 'the suggested link is not in the network');
  assert.equal(R.clusters.count, 2);
  assert.equal(R.shape[0].building, 'Main');
});
