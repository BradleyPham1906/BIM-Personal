import { A3D } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import {
  UNDO_STACK, bimObjOffset, bimRestoreState, bimSnapshotState, pushUndo, setUndoSuspend
} from '../drawing/plan-mode-sketch.js';
import { padMesh, sketchCCW } from '../drawing/drawing-input.js';
import { bimHash } from '../history/element-history.js';
import { bimFileAsk } from '../io/file-save.js';
import { bimLayerByName, bimLayerNew } from '../layers/select-change.js';
import { refreshLayers } from '../layers/analysis-data-rows.js';
import { bimClimInt } from '../site-analysis/climate-data.js';
import { bimZnArea2, bimZnCalc, bimZnPlate } from '../site-analysis/zoning-envelope.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimGenAchievable, bimGenStoreys } from './generators.js';
import { bimMnStacks } from './mass-numbers.js';
import { bimMnUsage } from './mass-numbers-run.js';
import { bimMassToBuilding, bimMbLayer, bimMbSettle } from './mass-building-run.js';
import { bimMbPlain } from './mass-remake.js';
import { bimBldValid } from '../bim/bim-model.js';
import { paint } from '../map/terrain-3d.js';
import { saveSoon } from '../core/objects-save.js';
import { refreshTree } from '../sheets/presentation-panel.js';

  /* ================= __acad3dV213: Generate massing (WO-06) =================
     docs/work-orders/v213/SPEC.md. Site analysis, Zoning, Generate massing: the zoning envelope (V160) filled storey by
     storey from the ground, each storey the envelope's plate at its ceiling (at most the coverage limit), until the
     achievable area (the smaller of the plates and the FAR) is used; the last storey is shrunk about its centre to what
     is left. Storeys are the envelope's height over the floor-to-floor (bimGenStoreys); the coverage-only capacity is
     bimGenAchievable's. Each storey is a solid on the layer Massing, tagged with its storey, area and usage; a new run
     replaces the last one, in one undo. A study, not a design: it says so on each solid.
     __acad3dV370 (C-10): storeys changed since are replaced only when asked, and a building made from the last storeys is
     made again from the new ones, in the same undo, so nothing is counted twice. */
  function bimMassLayer(){
    var ly=bimLayerByName('Massing');
    if(!ly)ly=bimLayerNew({name:'Massing',color:'#9fb7d6'});
    return ly;
  }
  /* a ring scaled about its centroid to area a (from area a0). Pure. */
  function bimMassShrink(P,a0,a){
    if(!(a0>0)||a>=a0)return P.map(function(p){return [p[0],p[1]];});
    var k=Math.sqrt(Math.max(0,a)/a0),cx=0,cz=0,i;
    for(i=0;i<P.length;i++){cx+=P[i][0]/P.length;cz+=P[i][1]/P.length;}
    return P.map(function(p){return [cx+(p[0]-cx)*k,cz+(p[1]-cz)*k];});
  }
  function bimMassUsage(z){return z.res>=100?'Residential':(z.res<=0?'Non-residential':'Mixed use');}
  /* the storeys to build: [{n, ring, area, y, h}] from a zoning calculation C. Pure on C and bimZnPlate.
     __acad3dV371 (C-12): u, the usage: its floor to floor, and the FAR's floor area is what it counts as GFA, so what is made and
     what is counted agree. */
  function bimMassPlan(C,u){
    var z=C.zoning,ftf=u&&u.ftf>0?u.ftf:z.f2f,S=bimGenStoreys(C.hTop,ftf),most=C.farGFA!==null?C.farGFA/(u&&u.gfa>0?u.gfa:1):Infinity,covA=z.cover!==null?z.cover/100*C.lot:Infinity,out=[],acc=0,i,R,a0,use;
    for(i=0;i<Math.min(S.storeys,z.maxStoreys||Infinity);i++){
      if(acc>=most-1e-6)break;
      R=(bimZnPlate(C,(i+1)*ftf,-1)||[]).map(function(c){return c.p;});
      if(R.length<3)break;
      a0=Math.abs(bimZnArea2(bimZnPlate(C,(i+1)*ftf,-1)));
      if(!(a0>0.01))break;
      if(a0>covA){R=bimMassShrink(R,a0,covA);a0=covA;}
      use=Math.min(a0,most-acc);
      if(use<a0-1e-6)R=bimMassShrink(R,a0,use);
      out.push({n:i+1,ring:R,area:use,y:C.legs.y0+i*ftf,h:ftf});
      acc+=use;
    }
    return out;
  }
  /* a storey's shape, place and usage as one string: another once it has been worked on. One from before V370 has none kept */
  function bimMassSig(o){
    var q=bimObjOffset(o);
    return bimHash(JSON.stringify([o.usage||'',o.rot||0,o.mesh.v.map(function(p){return p.map(function(x,i){return Math.round((x+q[i])*1000)+0;});})]));
  }
  function bimMassTouched(o){return !o.massing.sig||!o.mesh||o.massing.sig!==bimMassSig(o);}
  function bimMassAsk(title,text,yes){
    return new Promise(function(res){bimFileAsk(title,text,[{k:'yes',label:yes,pri:true},{k:'cancel',label:'Cancel'}],function(k){res(k==='yes');});});
  }
  /* the storeys' ids, null when there are none to make, or a promise of either when there is something to ask or to make again */
  function bimMassGenerate(){
    var C=bimZnCalc(),had,n,b,again;
    if(!C.ok){a3dToast('No massing: '+C.error);return null;}
    b=bimMnUsage(C.zoning);
    if(!bimMassPlan(C,b).length){a3dToast('No massing: the envelope has no storey of '+(b?b.ftf:C.zoning.f2f)+' m');return null;}
    had=A3D.objs.filter(function(q){return q.massing;});n=had.filter(bimMassTouched).length;
    b=bimBldValid(A3D.bimModel)?A3D.bimModel:null;again=!!(b&&b.made&&had.some(function(o){return !!o.made;}));
    if(!n&&(!b||(had.length&&!again)))return bimMassPut(null);   /* storeys beside a building were asked about when they came */
    return (n?bimMassAsk('Generated masses were changed',(n===1?'One of the generated masses has':n+' of the generated masses have')+
      ' been changed since. Generating again replaces '+(n===1?'it':'them')+'. Undo brings '+(n===1?'it':'them')+' back.','Replace '+(n===1?'it':'them')):Promise.resolve(true)).then(function(ok){
        if(!ok)return null;
        if(again)return bimMassAgain();
        return (b&&!had.length?bimMassAsk('There is a building already','It was not made from generated storeys, so it stays, and the new storeys are counted as well as it.','Generate beside it'):Promise.resolve(true)).then(function(y){return y?bimMassPut(null):null;});
      }).then(null,function(e){console.warn('[BIM] Generate massing',e);a3dToast('The massing could not be generated: '+String(e&&e.message||e));return null;});
  }
  /* the building made from the last storeys, made again from new ones: one undo; as it was when it could not be made */
  function bimMassAgain(){
    return bimMbSettle().then(function(){
      return bimMbPlain(A3D.bimModel)?true:bimMassAsk('The building has work of its own','It was changed in BIM after its masses made it. Generating again replaces it, and that work is lost. Undo brings it back.','Replace the building');
    }).then(function(ok){
      var snap,ids,mark,keep;
      if(!ok)return null;
      keep=A3D.bimModel.made.ids.filter(function(id){var o=objById(id);return !!o&&!o.massing;});
      snap=bimSnapshotState();ids=bimMassPut(bimMbLayer);
      if(!ids)return null;
      mark=UNDO_STACK[UNDO_STACK.length-1];
      return bimMassToBuilding(keep.concat(ids),true).then(function(r){
        var i=UNDO_STACK.lastIndexOf(mark);
        if(r.error){if(i>=0)UNDO_STACK.splice(i);bimRestoreState(snap);saveSoon();return null;}
        if(i>=0)UNDO_STACK.splice(i+1);
        return ids;
      });
    });
  }
  /* the storeys made in place of the last ones. into: gives the layer of masses that are a building's, null for masses of their own */
  function bimMassPut(into){
    var C=bimZnCalc(),z,u,L,N,ly,to,made=[],cap,i,s,o,k=0,sum;
    if(!C.ok){a3dToast('No massing: '+C.error);return null;}
    z=C.zoning;u=bimMnUsage(z);L=bimMassPlan(C,u);N=bimMnStacks(L);   /* __acad3dV371: one mass for each run of equal storeys */
    if(!L.length)return null;
    pushUndo();
    setUndoSuspend(true);
    try{
      A3D.objs=A3D.objs.filter(function(q){return !q.massing;});
      ly=bimMassLayer();to=into?into():null;
      for(i=0;i<N.length;i++){
        s=N[i];
        o={id:'a3d-'+Date.now().toString(36)+'-'+(A3D.seq++),t:'solid',name:'Massing '+(i+1),pos:[0,0,0],
          mesh:padMesh(sketchCCW(s.ring),s.y,s.h),col:'#9fb7d6',layer:ly?ly.id:A3D.activeLayer,
          massing:{storey:k+1,storeys:s.n,ftf:s.sh,area:Math.round(s.area*100)/100,usage:u?u.name:bimMassUsage(z),study:'A massing study from the zoning envelope, not a design'}};
        if(u){o.usage=u.id;o.col=u.color;}
        o.massing.sig=bimMassSig(o);k+=s.n;
        if(to){o.made={layer:o.layer};o.layer=to.id;}
        A3D.objs.push(o);made.push(o.id);
      }
    }finally{setUndoSuspend(false);}
    cap=bimGenAchievable(C.lot,z.far!==null?z.far:1e9,z.cover!==null?z.cover/100:1,L.length);
    refreshTree();refreshLayers();refreshProps();paint();saveSoon();
    sum=L.reduce(function(t,q){return t+q.area;},0)*(u&&u.gfa>0?u.gfa:1);
    a3dToast('Massing: '+L.length+' storey'+(L.length===1?'':'s')+', '+bimClimInt(sum)+' m² GFA'+(u?', '+u.name:'')+' ('+
      (C.farGFA!==null&&sum>=C.farGFA-1?'the FAR governs':'the envelope governs')+'; coverage alone would allow '+bimClimInt(cap.capacity)+' m²)');
    return made;
  }
  function bimMassRemove(){
    var n=A3D.objs.filter(function(q){return q.massing;}).length;
    if(!n)return 0;
    pushUndo();
    A3D.objs=A3D.objs.filter(function(q){return !q.massing;});
    refreshTree();refreshProps();paint();saveSoon();
    return n;
  }
export { bimMassGenerate, bimMassShrink };
