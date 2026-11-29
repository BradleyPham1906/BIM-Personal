import {
  A3D_DSN, BIM_CRAFT, BIM_DSN_TOOLS, bimDsnChange, bimDsnLevel, bimDsnOverlay, bimDsnRefresh, bimDsnSnap,
  bimDsnStatus, bimDsnWallAt
} from './bimcraft-design.js';
import { A3D_BLD } from './bim-model.js';

/* bimcraft-design-tools.js -- V312, B2 to B4 and B7 of docs/research/plan-bim-mode.md: more of BimCraft's building tools
   in Design, each one of BimCraft's own operations (model-ops.js, model-columns.js, res-stair.js, model-ramps.js,
   res-railing.js, model-curtain.js, model-grids.js, all in runtime/bimcraft), each change kept as the project's building
   and drawn in the model (bim/bim-model.js through bimDsnChange). The owner, 2026-11-29: "keep going till u done ... do
   it efficiently since u have the code from BIMcraft". Plan millimetres throughout, as BimCraft's plan view gives them. */

var BIM_DSN_MORE={
  tools:{rect:'Rectangle',erase:'Erase',retype:'Retype',column:'Column',stair:'Stair',ramp:'Ramp',railing:'Railing',curtain:'Curtain wall',grid:'Grid'},
  hints:{rect:'Rectangle: click two opposite corners; four walls of the wall type, joined',
    erase:'Erase: click a wall, door or window',retype:'Retype: click a wall to give it the wall type chosen',
    column:'Column: click where each column stands',stair:'Stair: click where it starts, then the way up',
    ramp:'Ramp: click where it starts, then the way up',railing:'Railing: click its points; double-click or Enter ends it',
    curtain:'Curtain wall: click where it starts and where it ends',grid:'Grid: click where an axis starts and where it ends'},
  two:{rect:1,stair:1,ramp:1,curtain:1,grid:1}
};

/* ---- pure (tests/unit/bimcraft-design-tools.test.mjs) ---- */
/* the four walls of a rectangle from two opposite corners, as a closed ring of segments; none for a line */
function bimDsnRectSegs(p,q){
  var a=[Math.min(p[0],q[0]),Math.min(p[1],q[1])],b=[Math.max(p[0],q[0]),Math.max(p[1],q[1])];
  if(b[0]-a[0]<1||b[1]-a[1]<1)return [];
  var c=[[a[0],a[1]],[b[0],a[1]],[b[0],b[1]],[a[0],b[1]]],out=[],i;
  for(i=0;i<4;i++)out.push({a:c[i],b:c[(i+1)%4]});
  return out;
}
/* the direction from p to q in degrees (0 along +x, counter-clockwise), as res-stair.js and model-ramps.js take it */
function bimDsnAngle(p,q){
  var a=Math.atan2(q[1]-p[1],q[0]-p[0])*180/Math.PI;
  return Math.round(((a%360)+360)%360*100)/100;
}
/* the door or window nearest the point (its centre along its wall), within d mm; null for none */
function bimDsnOpeningAt(openings,walls,p,d){
  var best=null,bd=d,i,o,w,L,ux,uy,cx,cy,dd;
  for(i=0;i<openings.length;i++){
    o=openings[i];w=null;
    for(var k=0;k<walls.length;k++)if(walls[k].guid===o.wallGuid)w=walls[k];
    if(!w||!w.a||!w.b)continue;
    L=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]);if(!(L>0))continue;
    ux=(w.b[0]-w.a[0])/L;uy=(w.b[1]-w.a[1])/L;
    cx=w.a[0]+ux*((+o.offset||0)+(+o.width||0)/2);cy=w.a[1]+uy*((+o.offset||0)+(+o.width||0)/2);
    dd=Math.hypot(p[0]-cx,p[1]-cy);
    if(dd<=bd){bd=dd;best=o;}
  }
  return best;
}
/* the next level: above the highest, at its height */
function bimDsnNextLevel(levels){
  var L=(levels||[]).slice().sort(function(a,b){return (+a.elevation||0)-(+b.elevation||0);}),top=L[L.length-1],h=3000;
  if(top&&+top.height>0)h=+top.height;
  return {name:'Level '+L.length,elevation:top?(+top.elevation||0)+h:0,height:h};
}

/* ---- the tools ---- */
/* a click with one of these tools: true when it took it */
function bimDsnMoreClick(pt){
  var D=A3D_DSN,C=D.C,T=D.tool,snap,lv,walls,p=[pt[0],pt[1]],w,o,q;
  if(!BIM_DSN_MORE.tools.hasOwnProperty(T))return false;
  snap=bimDsnSnap();lv=bimDsnLevel(snap);if(!lv)return true;
  walls=snap.walls.filter(function(x){return x.storey===lv.id;});
  if(T==='erase'){
    o=bimDsnOpeningAt((snap.openings||[]).filter(function(x){return x.storey===lv.id;}),walls,p,600);
    if(o){if(bimDsnChange(C.modelOps.removeElements({openings:[o.guid]}),'The erase'))bimDsnStatus('Erased '+(o.kind==='door'?'door ':'window ')+(o.mark||''));return true;}
    w=bimDsnWallAt(walls,p,BIM_CRAFT.snapMm);
    if(w){if(bimDsnChange(C.modelOps.removeElements({walls:[w.guid]}),'The erase'))bimDsnStatus('Erased a wall; the walls it met join again');return true;}
    bimDsnStatus('Nothing to erase there: click a wall, door or window');return true;
  }
  if(T==='retype'){
    w=bimDsnWallAt(walls,p,BIM_CRAFT.snapMm);
    if(!w){bimDsnStatus('Click on a wall to retype it');return true;}
    if(bimDsnChange(C.modelOps.changeWall(w.guid,{typeKey:D.wallType}),'The retype'))bimDsnStatus('The wall is now '+D.wallType+'; its doors and windows keep their places');
    return true;
  }
  if(T==='column'){
    if(bimDsnChange(C.modelColumns.placeColumns({storey:lv.guid,points:[p]}),'The column'))bimDsnStatus('Column placed (300 x 300 mm, to the level above)');
    return true;
  }
  if(T==='railing'){D.pts.push(p);bimDsnOverlay();bimDsnStatus('Railing: the next point; double-click or Enter ends it');return true;}
  /* the two-click tools */
  D.pts.push(p);
  if(D.pts.length<2){bimDsnOverlay();bimDsnStatus({rect:'Rectangle: click the opposite corner',stair:'Stair: click the way up',ramp:'Ramp: click the way up',
    curtain:'Curtain wall: click where it ends',grid:'Grid: click where the axis ends'}[T]);return true;}
  q=D.pts[1];p=D.pts[0];D.pts=[];bimDsnOverlay();
  if(T==='rect'){
    var segs=bimDsnRectSegs(p,q);
    if(!segs.length){bimDsnStatus('A rectangle needs two different corners');return true;}
    if(bimDsnChange(C.modelOps.drawWalls({storey:lv.guid,segs:segs,typeKey:D.wallType,extSide:'right'}),'The rectangle'))bimDsnStatus('Four walls of type '+D.wallType+', joined');
  }else if(T==='stair'){
    var lh=(lv.height>0?lv.height:3000);
    if(bimDsnChange(C.resStair.placeStair({level:lv.guid,start:p,angle:bimDsnAngle(p,q),kind:'straight',fixedHeight:lh}),'The stair'))bimDsnStatus('Straight stair placed, rising '+Math.round(lh)+' mm, with its railings');
  }else if(T==='ramp'){
    if(bimDsnChange(C.modelRamps.placeRamp({storey:lv.guid,start:p,angle:bimDsnAngle(p,q),rise:750}),'The ramp'))bimDsnStatus('Ramp placed: 750 mm up at 1:12, with its landings');
  }else if(T==='curtain'){
    var cw=C.modelCurtain.wallCurtain({a:p,b:q,z:0,height:(lv.height>0?lv.height:3000)});
    if(!cw){bimDsnStatus('A curtain wall needs two different points');return true;}
    if(bimDsnChange(C.modelCurtain.placeCurtain({storey:lv.guid,frame:cw.frame,outline:cw.outline}),'The curtain wall'))bimDsnStatus('Curtain wall placed: 1.5 m panels, mullions');
  }else if(T==='grid'){
    if(bimDsnChange(C.modelGrids.placeGrid({storey:lv.guid,axes:[{a:p,b:q}]}),'The grid axis'))bimDsnStatus('Grid axis placed; the next one takes the next tag');
  }
  return true;
}
/* Enter or a double-click: the railing ends; true when it took it */
function bimDsnMoreFinish(){
  var D=A3D_DSN,snap,lv,pts;
  if(D.tool!=='railing')return false;
  pts=D.pts;D.pts=[];bimDsnOverlay();
  if(pts.length<2){bimDsnStatus('A railing needs two points');return true;}
  snap=bimDsnSnap();lv=bimDsnLevel(snap);
  if(bimDsnChange(D.C.resRailing.placeRailing({level:lv.guid,points:pts}),'The railing'))bimDsnStatus('Railing placed (guard, 1070 mm)');
  return true;
}
/* a button of the bar: true when it took it */
function bimDsnMoreAct(a){
  var D=A3D_DSN,snap,L;
  if(a!=='level')return false;
  snap=bimDsnSnap();L=bimDsnNextLevel(snap.levels);
  if(bimDsnChange(D.C.modelOps.newLevel(L),'The level')){
    snap=bimDsnSnap();
    for(var i=0;i<snap.levels.length;i++)if(snap.levels[i].name===L.name)D.level=snap.levels[i].guid;
    bimDsnRefresh();bimDsnStatus(L.name+' added at '+Math.round(L.elevation)+' mm; drawing on it now');
  }
  return true;
}
/* Design's plan shows the building's other elements of the level too (columns, stairs, ramps, railings, curtain walls):
   cut (filled outline) where the cut plane, 1200 mm above the level, passes through them, else below (thin outline);
   and the grids with their bubbles (model-grids.js toPlan) */
function bimDsnMoreScene(scene,lv){
  var D=A3D_DSN,C=D.C,base=+lv.elevation||0,cz=base+1200,top=base+((+lv.height)>0?+lv.height:3000),i,e,h,segs,k,cut=[],below=[];
  for(i=0;i<A3D_BLD.plan.length;i++){
    e=A3D_BLD.plan[i];h=e.hull;
    if(h.length<3||e.y1<base-1||e.y0>top-1)continue;
    segs=[];for(k=0;k<h.length;k++){var b=h[(k+1)%h.length];segs.push(h[k][0],h[k][1],b[0],b[1]);}
    if(e.y0<=cz&&e.y1>=cz)cut.push({key:'bld-'+e.key,loops:[[].concat.apply([],h)],segs:segs});
    else below.push({key:'bld-'+e.key,segs:segs});
  }
  scene.cut=(scene.cut||[]).concat(cut);scene.below=(scene.below||[]).concat(below);
  try{
    var w=new C.modelWrite.ModelWriter(C.ifc,D.ed.api,D.ed.mid);
    scene.grids=C.modelGrids.toPlan(w,lv.id,C.modelGrids.readGrids(w)).reduce(function(a,g){return a.concat(g.axes.map(function(x){return {tag:x.tag,a:x.a,b:x.b,bubbles:g.bubbles||'both'};}));},[]);
  }catch(eG){scene.grids=[];}
  return scene;
}
function bimDsnMoreHint(t){return BIM_DSN_MORE.hints[t]||'';}
/* the tools join Design's bar, after its own */
(function(){var k;for(k in BIM_DSN_MORE.tools)if(BIM_DSN_MORE.tools.hasOwnProperty(k))BIM_DSN_TOOLS[k]=BIM_DSN_MORE.tools[k];})();
export { bimDsnMoreAct, bimDsnMoreClick, bimDsnMoreFinish, bimDsnMoreHint, bimDsnMoreScene };
