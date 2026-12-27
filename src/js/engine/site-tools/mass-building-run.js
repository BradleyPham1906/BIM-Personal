import { A3D, el } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import {
  UNDO_STACK, bimObjOffset, bimRestoreState, bimSnapshotState, objBBox, pushUndo, setUndoSuspend, undoSuspend
} from '../drawing/plan-mode-sketch.js';
import { bimPointInPoly, bimPolyArea } from '../bim/rooms.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimPropGroup, bimPropRow, bimPropText } from '../properties/palette.js';
import { bimUnAreaOr, bimUnFeet, bimUnLenOr } from '../properties/units-project.js';
import { bimDbRoofs } from '../analysis/design-bodies.js';
import { bimPropReveal } from '../analysis/analyze-tab.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimMbFit, bimMbInset, bimMbRing, bimMbSaid, bimMbSeed, bimMbStack } from './mass-building.js';
import { bimMbMake, bimMbRecord, bimMbUpdateBtn, bimMbUseKept } from './mass-remake.js';
import { bimSkpLayer } from '../io/sketchup-import.js';
import { bimCoreLoad } from '../bim/bimcraft-core.js';
import {
  A3D_BCA, bimCraftAppBring, bimCraftAppDirty, bimCraftAppPending, bimCraftAppSync
} from '../bim/bimcraft-app.js';
import { bimBldCommit, bimBldValid } from '../bim/bim-model.js';
import { bimBldUseOf, bimBldUseSet } from '../bim/building-areas.js';
import { bimCdSee } from '../map/clear-drawing.js';
import { saveSoon } from '../core/objects-save.js';
import { bimMassFtf, bimMeshSliceLoops, bimUsageById, bimUsageTarget } from '../bim/usages-live-areas.js';
import { bimSgShow3d } from '../ui/step-go.js';



/* mass-building-run.js -- V365 C-10 to C-13 (docs/work-orders/v365/SPEC.md): MAKEBUILDING. The selected masses become a
   building in BIM: their floors cut as their areas are counted (bim/usages-live-areas.js), one BimCraft change writes the
   levels, the outer walls and the floor slabs, and the building is drawn and measured. The masses are kept on a layer that is
   off and stop counting. Everything that can be refused is refused before the project is touched; one Undo takes it back. */
var A3D_MB={busy:false,layer:'Masses made into the building',wall:'generic-200',half:100,slab:200};
/* a mass's floors: cut at its usage's floor to floor (3 m without one) at mid height; a storey generated before V371 is one floor */
function bimMbFloors(o){
  var bb=objBBox(o),u=o.usage?bimUsageById(o.usage):null,q=bimObjOffset(o),out={id:o.id,usage:u?u.id:'',floors:[],over:0},h,ftf,n,k,y,band;
  if(!bb)return out;
  h=bb.mx[1]-bb.mn[1];ftf=o.massing&&!o.massing.ftf?h:bimMassFtf(o,u);   /* __acad3dV371: one from before is one storey */
  n=Math.max(1,Math.floor(h/ftf+1e-6));
  for(k=0;k<n;k++){
    y=bb.mn[1]+k*ftf;band=Math.min(ftf,h-k*ftf);
    var L=bimMeshSliceLoops(o,y+band/2).filter(function(l){return l.length>=3&&bimPolyArea(l)>1e-6;}),rings=[],holes=0;
    L.forEach(function(l,i){
      var d=0;L.forEach(function(m,j){if(j!==i&&bimPointInPoly(l[0],m))d++;});
      if(d%2)holes++;else rings.push(l.map(function(p){return [p[0]+q[0],p[1]+q[2]];}));
    });
    rings.forEach(function(r){out.floors.push({y:y,h:band,ring:r,holes:holes});});
  }
  out.over=Math.max(0,h-n*ftf);
  return out;
}
function bimMbTargets(ids,anew){return (ids||[]).map(objById).filter(function(o){return bimUsageTarget(o)==='mass'||(anew&&!!o&&!!o.made);});}
function bimMbSel(){return (A3D.selSet&&A3D.selSet.length)?A3D.selSet:(A3D.sel?[A3D.sel]:[]);}
/* the plan of the work, or {error}: the stack, the levels to use and add, every ring and its centre line. Nothing written */
function bimMbPlan(masses,have,use){
  var S=bimMbStack(masses),fit,i,j,P,Q,R=[],hv={};
  if(S.error)return S;
  fit=bimMbFit(have,S.levels);
  if(fit.error)return fit;
  for(i=0;i<S.levels.length;i++){
    if(fit.guids[i]&&bimBldUseOf(use,fit.guids[i])!==S.levels[i].usage)return {error:'usages'};
    hv=[];
    for(j=0;j<S.levels[i].parts.length;j++){
      P=bimMbRing(S.levels[i].parts[j].ring);Q=P&&bimMbInset(P,A3D_MB.half);
      if(!Q)return {error:'shape'};
      hv.push({ring:P,line:Q,seed:bimMbSeed(P),h:Math.round(S.levels[i].parts[j].h*1000)});
    }
    R.push(hv);
  }
  return {levels:S.levels,fit:fit,rings:R};
}
/* __acad3dV366: the parts that get a roof, from the plan's outlines: a mass's own have points along their edges that move from floor to floor */
function bimMbRoofs(rings){
  return bimDbRoofs(rings.map(function(R){return {parts:R.map(function(p){return {ring:p.ring.map(function(q){return [q[0]/1000,q[1]/1000];}),h:p.h};})};}));
}
/* the plan written with BimCraft's core C into the building's bytes, or a new building: {text, guids by level, walls, floors} */
function bimMbWrite(C,bytes,name,masses,use){
  var eng,model;
  return C.ifcModel.IfcModel.create(C.ifc).then(function(e){
    eng=e;
    var W=null,first=bytes;
    if(!bytes){
      W=bimMbPlan(masses,[],null);if(W.error)return W;
      first=new TextEncoder().encode(C.newModel.newBuilding({name:name,siteName:'Site',levels:W.fit.add,now:new Date()}));
    }
    return Promise.resolve(eng.load(first,function(){},{worker:false})).then(function(m){
      model=m;
      var ed=new C.ifcEdit.IfcEditor(C.ifc,eng),lv=C.modelOps.snapshotModel(ed).levels,walls=0,floors=0,guids,roofs=W?bimMbRoofs(W.rings):[];
      if(!W){
        W=bimMbPlan(masses,lv,use);if(W.error)return W;
        W.fit.add.forEach(function(a){ed.modelChange(C.modelOps.newLevel({name:a.name,elevation:a.elevation,height:a.height}));});
        lv=C.modelOps.snapshotModel(ed).levels;roofs=bimMbRoofs(W.rings);
      }
      guids=W.levels.map(function(l){var b=null;lv.forEach(function(x){if(!b||Math.abs(x.elevation-l.y*1000)<Math.abs(b.elevation-l.y*1000))b=x;});return b.guid;});
      ed.modelChange(C.modelOps.op(function(w){
        var st=guids.map(function(g){return w.byGuid(g);});
        W.rings.forEach(function(R,i){R.forEach(function(p){p.line.forEach(function(a,k){
          C.modelWalls.addWall(w,{storey:st[i],a:a,b:p.line[(k+1)%p.line.length],typeKey:A3D_MB.wall,height:p.h,extSide:'right'});walls++;});});});
        C.modelOps.settleFor(w,st);
        W.rings.forEach(function(R,i){R.forEach(function(p){C.modelSlabs.addFloor(w,{storey:st[i],seed:p.seed,mode:'building',kind:'concrete',thickness:A3D_MB.slab});floors++;});});
        /* __acad3dV366 (C-15): a flat roof on each part with no equal floor above: a slab at the top of its walls, which no level's area counts */
        roofs.forEach(function(r){var p=W.rings[r.level][r.part];C.modelSlabs.addFloor(w,{storey:st[r.level],seed:p.seed,mode:'building',kind:'concrete',thickness:A3D_MB.slab,offset:p.h});});
        C.modelOps.settleFor(w,st);
        return {id:null,ids:[]};
      }));
      return {text:new TextDecoder('utf-8').decode(ed.save()),guids:guids,names:guids.map(function(g){return lv.filter(function(x){return x.guid===g;})[0].name;}),levels:W.levels,walls:walls,floors:floors,roofs:roofs.length};
    });
  }).then(function(r){bimMbShut(eng,model);return r;},function(e){bimMbShut(eng,model);throw e;});
}
function bimMbShut(eng,model){if(eng&&model&&eng.api&&eng.api.CloseModel){try{eng.api.CloseModel(model.modelID);}catch(e){}}}
/* the building's usage record with the made levels' usages; one usage over a new building is the building's own */
function bimMbUse(use,guids,levels,fresh){
  var one=fresh&&levels.every(function(l){return l.usage===levels[0].usage;}),i;
  if(one)return bimBldUseSet(null,'',levels[0].usage);
  for(i=0;i<guids.length;i++)if(bimBldUseOf(use,guids[i])!==levels[i].usage)use=bimBldUseSet(use,guids[i],levels[i].usage);
  return use||bimBldUseSet(null,'','');
}
function bimMbLayer(){
  var held=undoSuspend,r;
  setUndoSuspend(true);
  try{r=bimSkpLayer(A3D_MB.layer,'#9fb7d6',null,[]).ly;}finally{setUndoSuspend(held);}
  if(r)r.visible=false;
  return r;
}
function bimMbFail(e){
  var s=bimMbSaid({error:typeof e==='string'?e:String(e&&e.message||e)});
  a3dToast(s);
  return {error:typeof e==='string'?e:'failed',said:s};
}
/* BIM's own changes are in the building before it is touched: a promise */
function bimMbSettle(){
  return Promise.resolve(bimCraftAppPending()).then(function(){return A3D_BCA.frame&&bimCraftAppDirty()?bimCraftAppBring():null;}).then(function(){
    if(A3D_BCA.frame&&bimCraftAppDirty())throw new Error('what was drawn in BIM could not be applied first');
  });
}
/* the masses made into the building: a promise of {floors, walls, area, added, over, said} or {error, said}. anew: the building is
   written afresh from them, in place of the one there (mass-remake.js) */
function bimMassToBuilding(ids,anew){
  var M=bimMbTargets(ids,anew),b0,snap,over=0,fl;
  if(A3D_MB.busy){a3dToast('The building is being made');return Promise.resolve({error:'busy'});}
  if(!M.length)return Promise.resolve(bimMbFail('none'));
  fl=M.map(bimMbFloors);
  var early=bimMbStack(fl);
  if(early.error)return Promise.resolve(bimMbFail(early.error));
  fl.forEach(function(f){over=Math.max(over,f.over);});
  A3D_MB.busy=true;
  a3dToast('Making the building...');
  function done(r){A3D_MB.busy=false;return r;}
  return bimMbSettle().then(bimCoreLoad).then(function(D){
    return new Promise(function(res){setTimeout(function(){res(D);},30);});   /* the words above are drawn first */
  }).then(function(D){
    b0=bimBldValid(A3D.bimModel)?A3D.bimModel:null;
    return bimMbWrite(D.C,b0&&!anew?new TextEncoder().encode(b0.ifc):null,A3D.titleBlock&&A3D.titleBlock.project||'Building',fl,b0&&!anew?b0.use:null);
  }).then(function(W){
    var ly,area=0,add=!!b0&&!anew,rec,lv;
    if(W.error)return bimMbFail(W.error);
    if((bimBldValid(A3D.bimModel)?A3D.bimModel:null)!==b0||M.some(function(o){return objById(o.id)!==o;}))throw new Error('the project changed meanwhile: try again');
    snap=bimSnapshotState();
    pushUndo();
    ly=bimMbLayer();
    M.forEach(function(o){if(o.made)return;o.made={layer:o.layer};if(ly)o.layer=ly.id;});
    rec=bimMbRecord(M,W,b0,anew);lv=anew?bimMbUseKept(W,b0):W.levels;
    A3D.sel=null;A3D.sel2=null;A3D.selSet=[];
    fl.forEach(function(f){f.floors.forEach(function(q){area+=bimPolyArea(q.ring);});});
    return bimBldCommit(W.text,b0?b0.name:(A3D.titleBlock&&A3D.titleBlock.project||'Building'),{undo:false,made:rec,use:bimMbUse(add?b0.use:null,W.guids,lv,!add)}).then(function(n){
      var r;
      if(!n){UNDO_STACK.pop();bimRestoreState(snap);saveSoon();return {error:'draw'};}
      r={floors:W.floors,walls:W.walls,roofs:W.roofs,area:area,added:add,again:!!b0&&!!anew,over:over};
      r.said=bimMbSaid(r,bimUnFeet()?function(v){return bimUnAreaOr(v);}:null,bimUnFeet()?function(v){return bimUnLenOr(v);}:null);
      a3dToast(r.said);
      if(A3D_BCA.open)bimCraftAppSync();
      else{bimMbReveal();ids=A3D.objs.filter(function(o){return o.bim&&o.bim.building;}).map(function(o){return o.id;});if(!bimSgShow3d(ids))bimCdSee(ids);}   /* __acad3dV389 */   /* __acad3dV384 */
      return r;
    });
  }).then(done,function(e){console.warn('[BIM] Mass to building',e);return done(bimMbFail(e));});
}
/* the new building's levels, areas and usages brought into view in Properties */
function bimMbReveal(){
  var g;
  bimPropReveal('Building');refreshProps();
  g=el.propsbody&&el.propsbody.querySelector('[data-a3dpgrp="Building"]');
  if(g)try{g.scrollIntoView({block:'start'});}catch(e){}
}
/* MAKEBUILDING, the button and the ribbon */
function bimMbCommand(){return bimMbMake(bimMbSel());}
/* Properties: the button for a selection of masses, or where a mass went */
function bimMbPropsHtml(o){
  var ids=bimMbSel();
  if(o.made)return bimPropGroup('Make Building',bimPropText('Made','This mass is a building in BIM, so it is hidden and not counted')+
    bimPropRow('',bimMbUpdateBtn()+'<button type="button" class="a3d-pedit" data-propusageact="unmake:'+bimEsc(o.id)+'">Use the mass again</button>'));
  if(!ids.length||bimMbTargets(ids).length!==ids.length)return '';
  return bimPropGroup('Make Building',bimPropRow('','<button type="button" class="a3d-pedit" data-propusageact="makebuilding" title="Levels, outer walls and floors in BIM, with the same areas and usage">Make building</button>')+
    bimPropText('Makes','Levels, '+bimUnLenOr(0.2,'200 mm')+' outer walls, floors and flat roofs in BIM'));
}
export { A3D_MB, bimMassToBuilding, bimMbCommand, bimMbLayer, bimMbPropsHtml, bimMbSettle, bimMbTargets };
