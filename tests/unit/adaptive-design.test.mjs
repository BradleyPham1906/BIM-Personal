import test from 'node:test';
import assert from 'node:assert/strict';
import {loadEngine} from './helpers/engine.mjs';

const E=loadEngine();
const building=E.bimEnsureBuildings()[0];
const programme={items:['Lobby','Studio','Meet','Store'].map((use,i)=>({
  use,id:use,areaMin:12+i,areaMax:12+i,count:1,params:{Window:i%2}
})),relations:[{a:'Lobby',b:'Studio',kind:'required'},{a:'Studio',b:'Store',kind:'forbidden'}]};
const context=()=>E.bimAdContext(building,programme,[],E.bimLySet(building),null);

test('V353 registered tools are checked, copies do not write through, the SDK stays restricted',()=>{
  const registry=E.bimDesignRegistry();
  for(const tool of Object.values(registry))assert.deepEqual(E.bimToolCheck(tool),{ok:true});
  assert.equal(E.bimDesignCall('constructor',{}).ok,false);
  assert.equal(E.bimDesignCall('bioretention',{rain:1}).ok,false);
  const snapshot=E.bimDesignCall('snapshot',{fields:['levels']}).result;
  snapshot.levels[0].name='altered';
  assert.notEqual(E.A3D.levels[0].name,'altered');
  assert.equal(E.bimSdkHandle({cmd:'place_layout'},'https://untrusted.invalid').ok,false);
  assert.deepEqual(E.bimDesignCall('qap',{flow:[[0,1],[1,0]],distances:[[0,2],[2,0]],order:[0,1]}).result.cost,4);
});
test('V353 definition inputs drive graph and rule bodies and reject bad defaults',()=>{
  const base={format:'design-definition',id:'test::width',version:'1.0.0',inputs:{w:{type:'number',minimum:1,default:4}},outputs:{}};
  const def=body=>E.bimDesignRead('form.json',JSON.stringify({...base,body}));
  const graph=def({kind:'graph',nodes:{w:{op:'value'},answer:{op:'double',in:['w']}}});
  assert.equal(E.bimDesignLocal(graph,{w:6}).values.answer,12);
  assert.equal(E.bimDesignLocal(graph,{}).values.answer,8);
  assert.match(E.bimDesignLocal(graph,{w:0}).error,/at least/);
  const rules=def({kind:'rules',start:'panel',scope:{w:6,h:3},rules:{panel:{op:'element',kind:'window'}}});
  assert.equal(E.bimDesignLocal(rules,{}).leaves.length,1);
  assert.match(E.bimDesignRead('script.py','# input x: number(1..3) = 4').error,/default/);
});
test('V354-355 stable room order makes Pareto comparisons reproducible',()=>{
  const c=context(),p=E.bimAdBands(c),variants=E.bimAdAlternatives(c,10,'',false);
  assert.equal(p.metrics.required,1);
  assert.ok(variants.front.length);
  assert.equal(new Set(variants.items.map(x=>x.signature)).size,variants.items.length);
  assert.deepEqual(variants.front,E.bimAdAlternatives(c,10,'',false).front);
  assert.equal(E.bimAdEvaluate(c,{rects:p.rects.slice().reverse()}).signature,p.signature);
  const ord=method=>E.bimAdOrder(c.rooms,c.P.relations,method);
  assert.deepEqual(ord('aldep'),ord('aldep'));
  assert.equal(Object.keys(ord('corelap')).length,4);
});
test('V356 an infeasible resize leaves the original plan intact',()=>{
  const p=E.bimAdBands(context()),original=JSON.stringify(p.rects),topo=E.bimRectTopology(p.rects);
  assert.ok(E.bimAdResize(p,topo,1,1).error);
  assert.equal(JSON.stringify(p.rects),original);
});
test('V357 openings, core and columns stay blocked and merged pieces cover each occupied cell once',()=>{
  const outer=[[0,0],[6,0],[6,6],[0,6]],hole=[[1,1],[2,1],[2,2],[1,2]];
  const f=E.bimAdSite([outer,hole],[{box:[3,3,4,4]},{column:true,box:[5,5,5.2,5.2]}],0,E.A3D.levels[0]);
  assert.equal(f.free,144-4-4-1);
  f.index=[0];f.state={g:f.grid.g.map(v=>v===-1?0:v),area:[f.free]};
  const pieces=E.bimAdMerge(f,['Office'],[0,0]);
  assert.equal(pieces.reduce((s,r)=>s+r.w*r.h,0),f.free*0.25);
  assert.equal(new Set(pieces.map(r=>r.part)).size,pieces.length);
  assert.equal(E.bimAdRepair(f,f,[f.free],false).area[0],f.free);
  assert.equal(E.bimAdRepair(f,f,[f.free*2],false),null);
});
test('V358 stack and save levels with the building, invalidate the solution on programme edits',()=>{
  const objs=E.A3D.objs,levels=E.A3D.levels,graph=building.progGraph;
  try{
    E.A3D.levels=[0,1].map(i=>({id:'l'+i,name:'Floor '+i,buildingId:building.id,elev:i*3}));
    E.A3D.objs=E.A3D.levels.map((l,i)=>({id:'floor'+i,t:'solid',pos:[0,0,0],bim:{type:'floor',levelId:l.id,
      profile:[[0,0],[6,0],[6,6],[0,6]]}}));
    const c=context(),p=E.bimAdGrid(c,'stack',1,false);
    assert.equal(p.floors.length,2);
    assert.ok(p.floors.every(f=>f.index.length===2));
    assert.equal(new Set(p.rects.map(r=>r.level)).size,2);
    E.bimAdKeep(p);
    assert.deepEqual(E.bimAdBuild(building,programme,[],c.set,null).rects,p.rects);
    assert.equal(E.bimAdBuild(building,{...programme,relations:[]},[],c.set,null).adaptive,undefined);
    E.A3D.objs[1].bim.profile[1][0]=4;
    assert.match(E.bimAdBuild(building,programme,[],c.set,null).error,/Boundary or levels changed/);
  }finally{E.A3D.objs=objs;E.A3D.levels=levels;building.progGraph=graph;}
});
test('V359 perimeter and interior thresholds are separate, reserved stalls block a proposal',()=>{
  const check=(positions,sqft)=>E.bimDsParking({place:'nyc',frontage:true,rows:[{positions}],sqft});
  assert.equal(check(18,0).frontage,true);
  assert.equal(check(18,0).interior,false);
  assert.equal(check(15,6000).frontage,true);
  assert.equal(check(15,12000).interior,true);
  const conflict=E.bimDsParking({place:'nyc',solve:true,rows:[{positions:40,reserved:[0]}]});
  assert.deepEqual(conflict.blocked,[[0,0]]);
  assert.equal(conflict.proposal,null);
});
test('V360 no-data cells are not flat terrain and a path profile follows each MST edge',()=>{
  const g={nx:3,ny:1,cell:1,z:[0,null,0]};
  assert.ok(E.bimDsRoute(g,[[0,0],[2,0]],0.05,8,0.05).error);
  g.z=[0,0.03,0.06];
  const route=E.bimDsRoute(g,[[0,0],[2,0],[1,0]],0.05,8,0.05);
  assert.equal(route.total,2);
  assert.equal(route.segments[1].profile.over,0);
});
test('V361 manual choice changes rainfall floor and storage area',()=>{
  const calc=edition=>E.bimDsWater({rain:0.9,acres:1,impervious:50,depth:2,head:0.5,edition});
  assert.equal(calc('2015').P,0.9);
  assert.equal(calc('2024').P,1);
  assert.ok(calc('2015').area>calc('2024').area);
});
