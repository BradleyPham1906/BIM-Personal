import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo, setUndoSuspend } from '../drawing/plan-mode-sketch.js';
import { padMesh, sketchCCW } from '../drawing/drawing-input.js';
import { bimLayerByName, bimLayerNew } from '../layers/select-change.js';
import { refreshLayers } from '../layers/analysis-data-rows.js';
import { bimClimInt } from '../site-analysis/climate-data.js';
import { bimZnArea2, bimZnCalc, bimZnPlate } from '../site-analysis/zoning-envelope.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimGenAchievable, bimGenStoreys } from './generators.js';
import { paint } from '../map/terrain-3d.js';
import { saveSoon } from '../core/objects-save.js';
import { refreshTree } from '../sheets/presentation-panel.js';

  /* ================= __acad3dV213: Generate massing (WO-06) =================
     docs/work-orders/v213/SPEC.md. Site analysis, Zoning, Generate massing: the zoning envelope (V160) filled storey by
     storey from the ground, each storey the envelope's plate at its ceiling (at most the coverage limit), until the
     achievable area (the smaller of the plates and the FAR) is used; the last storey is shrunk about its centre to what
     is left. Storeys are the envelope's height over the floor-to-floor (bimGenStoreys); the coverage-only capacity is
     bimGenAchievable's. Each storey is a solid on the layer Massing, tagged with its storey, area and usage; a new run
     replaces the last one, in one undo. A study, not a design: it says so on each solid. */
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
  /* the storeys to build: [{n, ring, area, y, h}] from a zoning calculation C. Pure on C and bimZnPlate. */
  function bimMassPlan(C){
    var z=C.zoning,S=bimGenStoreys(C.hTop,z.f2f),covA=z.cover!==null?z.cover/100*C.lot:Infinity,out=[],acc=0,i,R,a0,use;
    for(i=0;i<Math.min(S.storeys,C.plates.length);i++){
      if(acc>=C.achievable-1e-6)break;
      R=(bimZnPlate(C,(i+1)*z.f2f,-1)||[]).map(function(c){return c.p;});
      if(R.length<3)break;
      a0=Math.abs(bimZnArea2(bimZnPlate(C,(i+1)*z.f2f,-1)));
      if(!(a0>0.01))break;
      if(a0>covA){R=bimMassShrink(R,a0,covA);a0=covA;}
      use=Math.min(a0,C.achievable-acc);
      if(use<a0-1e-6)R=bimMassShrink(R,a0,use);
      out.push({n:i+1,ring:R,area:use,y:C.legs.y0+i*z.f2f,h:z.f2f});
      acc+=use;
    }
    return out;
  }
  function bimMassGenerate(){
    var C=bimZnCalc(),z,L,ly,made=[],cap,i,s,o;
    if(!C.ok){a3dToast('No massing: '+C.error);return null;}
    z=C.zoning;L=bimMassPlan(C);
    if(!L.length){a3dToast('No massing: the envelope has no storey of '+z.f2f+' m');return null;}
    pushUndo();
    setUndoSuspend(true);
    try{
      A3D.objs=A3D.objs.filter(function(q){return !q.massing;});
      ly=bimMassLayer();
      for(i=0;i<L.length;i++){
        s=L[i];
        o={id:'a3d-'+Date.now().toString(36)+'-'+(A3D.seq++),t:'solid',name:'Massing, storey '+s.n,pos:[0,0,0],
          mesh:padMesh(sketchCCW(s.ring),s.y,s.h),col:'#9fb7d6',layer:ly?ly.id:A3D.activeLayer,
          massing:{storey:s.n,area:Math.round(s.area*100)/100,usage:bimMassUsage(z),study:'A massing study from the zoning envelope, not a design'}};
        A3D.objs.push(o);made.push(o.id);
      }
    }finally{setUndoSuspend(false);}
    cap=bimGenAchievable(C.lot,z.far!==null?z.far:1e9,z.cover!==null?z.cover/100:1,L.length);
    refreshTree();refreshLayers();refreshProps();paint();saveSoon();
    a3dToast('Massing: '+L.length+' storey'+(L.length===1?'':'s')+', '+bimClimInt(L.reduce(function(t,q){return t+q.area;},0))+' m² ('+
      (C.governs==='FAR'?'the FAR governs':'the envelope governs')+'; coverage alone would allow '+bimClimInt(cap.capacity)+' m²)');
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
export { bimMassGenerate };
