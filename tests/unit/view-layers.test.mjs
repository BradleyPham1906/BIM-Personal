// V420 (docs/work-orders/v420/SPEC.md): the layers one view on a sheet shows: what is kept, named sets, and what is hidden while a view is drawn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from './helpers/engine.mjs';

const X = loadEngine();
const S = () => [{ id: 'ls1', nm: 'Client plan', hide: ['layer-2'] }];
const vp = (o) => ({ id: 'e1', t: 'map', x: 0, y: 0, w: 50, h: 40, src: 'plan:lvl-0', ...o });

test('a view keeps the ids it hides, once each, and nothing that is not an id', () => {
  const n = X.bimBobValid([vp({ vh: ['layer-2', 'layer-2', 4, '<b>', 'basemap'], vs: 'ls3' })], [])[0];
  assert.deepEqual([...n.vh], ['layer-2', 'basemap']); assert.equal(n.vs, 'ls3');
  const old = X.bimBobValid([vp({ vh: 'layer-2', vs: 'x' })], [])[0];
  assert.ok(!('vh' in old) && !('vs' in old));
});

test('the named sets come back with the project, and a bad one is left out', () => {
  const p = X.bimPresValid({ boards: [], order: [], ls: [...S(), { id: 'ls1', nm: 'Again' }, { id: 'ls2', nm: '  ' }, null, { id: 'q', nm: 'No' }] });
  assert.equal(JSON.stringify(p.ls), JSON.stringify(S()));
  assert.ok(!('ls' in X.bimPresValid({ boards: [], order: [], ls: [] })));
  assert.equal(X.bimVlNewId(S()), 'ls2'); assert.equal(X.bimVlByName(S(), ' client  PLAN ').id, 'ls1');
});

test('a view hides what its set hides; a set that is gone leaves its own', () => {
  assert.deepEqual([...X.bimVlHides(vp({ vs: 'ls1', vh: ['a'] }), S())], ['layer-2']);
  assert.deepEqual([...X.bimVlHides(vp({ vs: 'ls9', vh: ['a'] }), S())], ['a']);
  assert.deepEqual([...X.bimVlHides(vp(), S())], []);
  const n = X.bimVlGive(vp({ vh: ['a'] }), 'ls1'); assert.ok(n.vs === 'ls1' && !('vh' in n));
  X.bimVlGive(n, null, []); assert.ok(!('vs' in n) && !('vh' in n));
  assert.deepEqual([...X.bimVlFlip(X.bimVlFlip(['a'], 'b'), 'a')], ['b']);
});

test('while a view is drawn its layers are hidden, a layer under one too; after it, and after a fault, none are', () => {
  const was = X.A3D.layers;
  try {
    X.A3D.layers = [{ id: 'layer-0', name: 'Model' }, { id: 'f', name: 'Furniture' }, { id: 'c', name: 'Chairs', parent: 'f' }];
    const chair = { layer: 'c' }, wall = { layer: 'layer-0' };
    X.bimWithViewLayers(['f', 'basemap'], () => {
      assert.ok(!X.bimLayerShown(chair) && X.bimLayerShown(wall) && X.bimViewHides('basemap'));
      X.bimWithViewLayers(null, () => assert.ok(X.bimLayerShown(chair)));
      assert.ok(!X.bimLayerShown(chair));
    });
    assert.ok(X.bimLayerShown(chair));
    assert.throws(() => X.bimWithViewLayers(['f'], () => { throw new Error('x'); }));
    assert.ok(X.bimLayerShown(chair) && !X.bimViewHides('basemap') && !X.bimViewHides('toString'));
  } finally { X.A3D.layers = was; }
});
