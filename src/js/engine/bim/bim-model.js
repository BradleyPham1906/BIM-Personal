import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo, setUndoSuspend, undoSuspend } from '../drawing/plan-mode-sketch.js';
import { refreshLayers } from '../layers/analysis-data-rows.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimSkpLayer } from '../io/sketchup-import.js';
import { bimGltfFeatureEdges, bimGltfWeld } from '../io/gltf.js';
import { A3D_DSN, bimDsnLoad, bimDsnRefresh, bimDsnReload } from './bimcraft-design.js';
import { paint } from '../map/terrain-3d.js';
import { saveSoon } from '../core/objects-save.js';
import { refreshTree } from '../sheets/presentation-panel.js';
import { hubEmit } from '../hub/hub.js';

/* bim-model.js -- V311, B1 of docs/research/plan-bim-mode.md: the building as BimCraft's IFC model, in the project.
   The owner, 2026-11-29: the building's source of truth in BIM is BimCraft's IFC model; plug BimCraft's features in one
   at a time, B1 first. The building is one IFC file (A3D.bimModel {ifc, name, rev}), saved with the project, in its undo
   steps (plan-mode-sketch.js bimSnapshotState) and in its file. Every change to it goes through bimBldCommit, which keeps
   the new text and draws the building again in the app's 3D view: BimCraft's own reload (as its library-place-ui.js
   rebuild does), its triangles by element (res-views.js modelTriangles), the coordination shift cc-ifc applies taken
   back, each element one locked solid of the app on a "Building (BIM)" layer by class (bim.building). Design edits it
   (bim/bimcraft-design.js), the BIM mode loads and applies it (bim/bimcraft-app.js); the app's Undo undoes either.
   Measured 2026-11-29 (the probe in the V311 check): cc-ifc gives viewer metres, +Y up, north along -Z (the app's axes),
   centred by the coordination matrix's translation, so app = viewer - translation. */

var BIM_BLD={layer:'Building (BIM)',
  /* colours by IFC class (BimCraft's batches carry none per element); see-through classes as a fraction */
  col:{IfcWall:'#d8d4cc',IfcWallStandardCase:'#d8d4cc',IfcSlab:'#bdb8ae',IfcRoof:'#9a6b57',IfcCovering:'#e4e0d6',IfcDoor:'#a37b55',
    IfcWindow:'#8fb6d4',IfcColumn:'#c8c3b9',IfcBeam:'#c8c3b9',IfcMember:'#9c9c9c',IfcStair:'#c4beb4',IfcStairFlight:'#c4beb4',
    IfcRailing:'#7a7a7a',IfcRamp:'#c4beb4',IfcCurtainWall:'#8fb6d4',IfcPlate:'#8fb6d4',IfcFooting:'#a8a39a',IfcFurnishingElement:'#b09070'},
  see:{IfcWindow:0.45,IfcCurtainWall:0.45,IfcPlate:0.5},
  kind:{IfcWall:'wall',IfcWallStandardCase:'wall',IfcSlab:'floor',IfcRoof:'roof',IfcDoor:'door',IfcWindow:'window',IfcColumn:'column',IfcBeam:'beam',IfcStair:'stair'}};
var A3D_BLD={eng:null,model:null,load:null,st:'',err:'',plan:[]};

/* ---- pure (tests/unit/bim-model.test.mjs) ---- */
/* a stored building is an IFC text (ISO 10303-21) with a name */
function bimBldValid(b){
  return !!(b&&typeof b==='object'&&typeof b.ifc==='string'&&/^ISO-10303-21;/.test(b.ifc)&&typeof b.name==='string');
}
/* the record of a change: the text, the name, one more revision */
function bimBldNext(prev,text,name){
  return {ifc:String(text),name:String(name||(prev&&prev.name)||'Building').slice(0,80),rev:((prev&&+prev.rev)||0)+1};
}
/* the look of an element by class: its colour, how much shows through */
function bimBldLook(cls){
  var c=String(cls||'');
  return {col:BIM_BLD.col[c]||'#cfcac0',opacity:BIM_BLD.see.hasOwnProperty(c)?BIM_BLD.see[c]:1};
}
/* one element's triangles (modelTriangles: 9 numbers each, viewer metres) as positions and indices in the app's metres:
   the coordination translation (t) taken back */
function bimBldPart(tris,t){
  var pos=[],idx=[],i,n=tris.length,tx=t&&+t[0]||0,ty=t&&+t[1]||0,tz=t&&+t[2]||0;
  for(i=0;i+2<n;i+=3){pos.push(tris[i]-tx,tris[i+1]-ty,tris[i+2]-tz);idx.push(i/3);}
  return {pos:pos,idx:idx};
}
/* the translation of a coordination matrix (column-major 4 x 4), or none */
function bimBldShift(M){
  return (M&&M.length===16)?[+M[12]||0,+M[13]||0,+M[14]||0]:[0,0,0];
}

/* the convex hull of plan points [[x, y]] (Andrew's monotone chain), counter-clockwise, as a closed outline */
function bimBldHull(P){
  var p=P.slice().sort(function(a,b){return a[0]-b[0]||a[1]-b[1];}),lo=[],up=[],i,cr=function(o,a,b){return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);};
  if(p.length<3)return p;
  for(i=0;i<p.length;i++){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p[i])<=0)lo.pop();lo.push(p[i]);}
  for(i=p.length-1;i>=0;i--){while(up.length>=2&&cr(up[up.length-2],up[up.length-1],p[i])<=0)up.pop();up.push(p[i]);}
  lo.pop();up.pop();
  return lo.concat(up);
}
/* an element's footprint for a plan: its plan outline in mm (x east, y north = -z) and its height range in mm */
function bimBldFootprint(pos){
  var pts=[],y0=1e18,y1=-1e18,i;
  for(i=0;i+2<pos.length;i+=3){pts.push([Math.round(pos[i]*1000),Math.round(-pos[i+2]*1000)]);y0=Math.min(y0,pos[i+1]*1000);y1=Math.max(y1,pos[i+1]*1000);}
  return {hull:bimBldHull(pts),y0:y0,y1:y1};
}

/* ---- the engine: BimCraft's core (Design's loader) and one IfcModel for the building's geometry ---- */
function bimBldEngine(){
  var B=A3D_BLD;
  if(B.load)return B.load;
  B.st='loading';
  B.load=bimDsnLoad().then(function(){
    var C=A3D_DSN.C;   /* Design's loader keeps BimCraft's core there */
    if(!C)throw new Error('the building engine could not be loaded');
    return C.ifcModel.IfcModel.create(C.ifc,null,A3D_DSN.M?{manifold:A3D_DSN.M}:undefined).then(function(eng){B.eng=eng;B.st='ready';return {C:C,eng:eng};});
  }).then(null,function(e){B.load=null;B.st='failed';B.err=String(e&&e.message||e);throw e;});
  return B.load;
}
/* the building drawn again from its text: BimCraft reads it, its elements become the app's solids */
function bimBldDraw(){
  var b=A3D.bimModel;
  if(!bimBldValid(b)){bimBldClear();return Promise.resolve(0);}
  window.ccIfcGeoWorker=false;
  return bimBldEngine().then(function(R){
    var B=A3D_BLD,prev=B.model;
    return Promise.resolve(R.eng.load(new TextEncoder().encode(b.ifc),function(){},{worker:false})).then(function(m){
      if(prev&&R.eng.api&&R.eng.api.CloseModel){try{R.eng.api.CloseModel(prev.modelID);}catch(eC){}}
      B.model=m;
      var M=null;
      try{M=R.eng.api.GetCoordinationMatrix(m.modelID);}catch(eM){M=null;}
      return bimBldShow(R.C.resViews.modelTriangles(m,[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),bimBldShift(M),m,R.eng);
    });
  });
}
/* the GlobalId and name of an element of the drawn model */
function bimBldAttrs(eng,m,key){
  var id=key-(m.keyBase||0),L=null;
  try{L=eng.api.GetLine(m.modelID,id);}catch(e){L=null;}
  var v=function(x){return x&&typeof x==='object'&&'value' in x?x.value:x;};
  return {guid:L?String(v(L.GlobalId)||''):'',name:L?String(v(L.Name)||''):''};
}
function bimBldClear(){
  var keep=[],gone=0,i,o;
  for(i=0;i<A3D.objs.length;i++){o=A3D.objs[i];if(o&&o.bim&&o.bim.building)gone++;else keep.push(o);}
  if(gone)A3D.objs=keep;
  return gone;
}
function bimBldShow(parts,t,m,eng){
  var made=[],layers={},n=0,i,P,cls,lk,mm,ly,top,raw,a,st;
  var held=undoSuspend;
  setUndoSuspend(true);
  try{
    bimBldClear();
    A3D_BLD.plan=[];
    top=bimSkpLayer(BIM_BLD.layer,'#d8d4cc',null,made).ly;
    for(i=0;i<parts.length;i++){
      P=parts[i];cls=P.cls||'IfcBuildingElementProxy';
      if(/^IfcSpace$|^IfcOpeningElement$/.test(cls))continue;
      raw=bimBldPart(P.tris,t);
      if(raw.idx.length<3)continue;
      if(!/^IfcWall|^IfcDoor$|^IfcWindow$|^IfcSlab$|^IfcCovering$|^IfcRoof$/.test(cls)){var fp=bimBldFootprint(raw.pos);fp.key=P.key;fp.cls=cls;A3D_BLD.plan.push(fp);}   /* __acad3dV312: for Design's plan */
      mm=bimGltfWeld(raw.pos,raw.idx);
      if(!mm.f.length)continue;
      mm.fe=bimGltfFeatureEdges(mm);
      lk=bimBldLook(cls);
      if(!layers[cls]){
        var L1=top?bimSkpLayer(cls,lk.col,top.id,made):{ly:null};
        if(L1.fresh&&lk.opacity<1)L1.ly.transparency=Math.max(5,Math.min(90,Math.round((1-lk.opacity)*20)*5));   /* as the IFC import's see-through layers */
        layers[cls]=L1.ly||top;
      }
      a=bimBldAttrs(eng,m,P.key);
      st='';
      try{var sid=m.storeyOf&&m.storeyOf.get?m.storeyOf.get(P.key-(m.keyBase||0)):null;if(sid!=null&&m.storeys){for(var k=0;k<m.storeys.length;k++)if(m.storeys[k].id===sid)st=String(m.storeys[k].name||'');}}catch(eS){st='';}
      A3D.objs.push({id:'a3d-'+Date.now().toString(36)+'-'+(A3D.seq++),t:'solid',name:(a.name||cls.replace(/^Ifc/,'')).slice(0,80),col:lk.col,
        pos:[0,0,0],mesh:mm,layer:layers[cls]?layers[cls].id:A3D.activeLayer,locked:true,
        bim:{type:BIM_BLD.kind[cls]||'ifc',imported:true,building:true,ifcType:cls.toUpperCase(),guid:a.guid,storey:st,file:BIM_BLD.layer,psets:[]}});
      n++;
    }
  }finally{setUndoSuspend(held);}
  refreshTree();refreshLayers();refreshProps();paint();
  return n;
}
/* one change to the building: the app's undo step first (unless the caller took it), the new text kept, drawn again */
function bimBldCommit(text,name,opts){
  var o=opts||{};
  if(o.undo!==false)pushUndo();
  A3D.bimModel=bimBldNext(A3D.bimModel,text,name);
  return bimBldDraw().then(function(n){saveSoon();hubEmit('building.changed',{rev:A3D.bimModel&&A3D.bimModel.rev});if(A3D_DSN.pv&&A3D_DSN.ed)bimDsnRefresh();return n;},function(e){   /* __acad3dV312: Design's plan with the new footprints */
    var s=String(e&&e.message||e);
    console.warn('[BIM] The building could not be drawn: '+s,e);
    a3dToast('The building could not be drawn: '+s);
    return 0;
  });
}
/* the building's text, as bytes for BimCraft, or null */
function bimBldBytes(){return bimBldValid(A3D.bimModel)?new TextEncoder().encode(A3D.bimModel.ifc):null;}
/* after Undo, Redo or another project: Design's open editor follows the building as it now is */
function bimBldRestored(){
  var D=A3D_DSN;
  if(!D.ed||D.rev===(A3D.bimModel&&A3D.bimModel.rev))return;
  bimDsnReload();
}
export { A3D_BLD, bimBldBytes, bimBldCommit, bimBldDraw, bimBldRestored, bimBldValid };
