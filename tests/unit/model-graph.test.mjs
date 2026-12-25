import test from 'node:test';
import assert from 'node:assert/strict';
import {loadEngine} from './helpers/engine.mjs';
const E=loadEngine();
test('V230 graph rejects a cycle and cuts off a diamond at unchanged stamps',()=>{
  const nodes={a:{op:'value',value:1},b:{op:'expr',formula:'x*0',wires:{x:'a'}},
    c:{op:'expr',formula:'x-x',wires:{x:'a'}},d:{op:'expr',formula:'x+y',wires:{x:'b',y:'c'}}};
  const first=E.bimStudyRun(nodes);
  assert.deepEqual(first.ran,['a','b','c','d']);
  const next=E.bimStudyRun(nodes,first.cache,{a:2});
  assert.deepEqual(next.ran,['a','b','c']);
  nodes.a.wires={x:'d'};
  assert.equal(E.bimStudyOrder(nodes).error,'cycle');
});
test('V230 model definitions run through checked forms and read-only registry calls',()=>{
  const m=E.bimMgExample(),d=E.bimMgExport(m);
  assert.deepEqual(E.bimMgImport(d),m);
  assert.equal(E.bimDesignLocal(d,{width:10}).values.area,90);
  const nodes={water:{op:'tool',tool:'bioretention',args:{rain:1.2,acres:2.5,impervious:60}},
    area:{op:'expr',formula:'x',wires:{x:'water.area'}}};
  assert.ok(E.bimStudyRun(nodes).values.area>2600);
  nodes.water.tool='place_layout';
  assert.match(E.bimStudyRun(nodes).error,/read-only/);
});
test('V231 seeded search respects steps, reproducibility and Pareto membership',()=>{
  const m=E.bimMgExample();
  for(const pattern of [true,false]){
    const run=()=>E.bimMgExplore(m.nodes,60,7,pattern);
    const r=run();
    assert.deepEqual(run(),r);
    assert.ok(r.front.length>1);
    assert.ok(r.rows.every(v=>v.width%1===0&&v.area===v.width*v.depth));
    assert.ok(r.front.every(i=>!r.rows.some(v=>v.area>r.rows[i].area&&v.perimeter<r.rows[i].perimeter)));
    if(pattern)assert.equal(Math.max(...r.rows.map(v=>v.area)),320);
  }
});
test('V232 BIM interchange preserves identifiers, ports, constants and positions',()=>{
  const d={format:'bimcraft-visual-script',version:1,nodes:[
    {id:'a',type:'number',v:{value:4},x:12,y:45},{id:'b',type:'watch',v:{},x:346,y:45}],
    links:[{from:'a',out:'value',to:'b',in:'value'}]};
  assert.deepEqual(E.bimMgExport(E.bimMgImport(d)),d);
});
