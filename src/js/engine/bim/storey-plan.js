import { A3D } from '../core/state.js';
import { meshOf } from '../core/mesh-primitives.js';
import { bimObjOffset, objBBox } from '../drawing/plan-mode-sketch.js';
import { bimHidden, bimLayerShown } from '../layers/layer-rules.js';
import { bimAwBgHex } from '../site-analysis/analysis-workspace.js';
import { bimMnIs, bimMnLoops } from '../site-tools/mass-numbers-run.js';
import { bimBldLevels } from './bim-model.js';
import { toScreen } from '../io/import-entry.js';
import { A3D_REV } from '../core/objects-save.js';
import { bimLevelById } from '../views/schedules.js';
import { A3D_VIEW, bimCameraIsPlan, bimObjectLevelId } from '../views/saved-views.js';
import { bimStAt, bimStFaint } from './storeys.js';

/* storey-plan.js -- V391: a storey's plan opened from the storeys list. It shows that storey alone: a mass and a building made in BIM are drawn as they
   are cut there, and the storeys whose eye is open lie under it as thin lines that a point can catch and that cannot be chosen. */
var A3D_SP={on:false,only:true,eyes:{},kept:null};
var BIM_SP={cut:1.2,most:400};
/* the plan on the screen, when it is the one the list opened: {id, l, y0, y1, y (where solids are cut)}; null */
function bimSpNow(){return A3D.sheetCapture||!bimCameraIsPlan()?null:bimSpOpen();}
/* the same while the camera is still turning to it */
function bimSpOpen(){
  var l;
  if(!A3D_SP.on||A3D.section||A3D_VIEW.kind!=='plan')return null;
  l=bimLevelById(A3D_VIEW.id);
  return l?{id:l.id,l:l,y0:l.elev,y1:l.elev+l.height,y:l.elev+Math.min(BIM_SP.cut,l.height/2)}:null;
}
/* the storey an object is on: what it says, else the storey its drawing lies on */
function bimSpLevel(o){
  var id=bimObjectLevelId(o),l,b;
  if(id)return id;
  if(o.context||(o.t!=='sketch'&&o.t!=='hatch'))return null;
  b=bimLevelById(A3D.activeLevel);
  l=bimStAt(A3D.levels,b?b.buildingId:A3D.activeBuilding,(o.y||0)+bimObjOffset(o)[1]);
  return l?l.id:null;
}
/* is it one of the storey's own things */
function bimSpShows(o){
  var P=A3D_SP.on&&A3D_SP.only?bimSpNow():null,lv,L,i;
  if(!P)return true;
  lv=bimSpLevel(o);
  if(lv)return lv===P.id;
  if(o.bim&&o.bim.building){
    L=bimBldLevels()||[];
    for(i=0;i<L.length;i++)if(L[i].guid===o.bim.level)return L[i].elev>P.y0-0.3&&L[i].elev<P.y1-0.3;
    return !L.length;
  }
  return !bimMnIs(o);
}
/* an object as thin lines: [{pts: [[x, z]], shut}] */
function bimSpLines(o,y){
  var q=bimObjOffset(o),b=o.bim;
  function at(p){return [p[0]+q[0],p[1]+q[2]];}
  if(o.t==='room')return [{pts:o.pts.map(at),shut:true}];
  if(o.t==='sketch'&&o.pts&&o.pts.length>1)return [{pts:o.pts.map(at),shut:o.closed!==false}];
  if(o.asset||o.t==='opening'||!meshOf(o))return [];
  if(b&&b.type==='floor'&&b.profile)return [{pts:b.profile.map(at),shut:true}];
  return bimMnLoops(o,y).map(function(l){return {pts:l,shut:true};});
}
/* what lies under the plan, kept until something changes: [{how: 'here' | 'below' | 'above' | 'over' | 'under', pts, shut}] */
function bimSpFaint(){
  var P=bimSpNow(),K=A3D_SP.kept,out,E,key,LB;
  if(!P)return [];
  key=[A3D_REV,A3D.objs.length,P.id,P.y,A3D_SP.only,JSON.stringify(A3D_SP.eyes)].join('|');
  if(K&&K.key===key&&K.objs===A3D.objs)return K.L;
  out=[];E=bimStFaint(A3D.levels,P.id,A3D_SP.eyes);LB=bimBldLevels()||[];
  A3D.objs.forEach(function(o){
    var lv,h,how='',y,bb,made;
    if(o.context||out.length>BIM_SP.most*10||!bimLayerShown(o)||bimHidden(o))return;
    try{
      lv=bimSpLevel(o);
      if(lv){how=E[lv];h=bimLevelById(lv);y=how&&h?h.elev+Math.min(BIM_SP.cut,h.height/2):0;}
      else if(o.bim&&o.bim.building){
        made=LB.filter(function(l){return l.guid===o.bim.level;})[0];if(!made)return;
        h=bimStAt(A3D.levels,P.l.buildingId,made.elev,0.3);how=h?E[h.id]:'';y=made.elev+Math.min(BIM_SP.cut,made.h/2);
        if(o.bim.type!=='wall'&&o.bim.type!=='column')return;
      }else if(A3D_SP.only&&bimMnIs(o)){
        bb=objBBox(o);if(P.y<bb.mn[1]||P.y>bb.mx[1])return;
        how='here';y=P.y;
      }
      if(how)bimSpLines(o,y).forEach(function(l){if(l.pts.length>1)out.push({how:how,pts:l.pts,shut:l.shut});});
    }catch(e){console.warn('[BIM] '+o.name+' could not be shown under the plan',e);}
  });
  A3D_SP.kept={key:key,objs:A3D.objs,L:out};
  return out;
}
function bimSpLight(){var h=/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(bimAwBgHex()||'');return !!h&&parseInt(h[1],16)+parseInt(h[2],16)+parseInt(h[3],16)>380;}
var BIM_SP_INK={here:['#8fb3d9','#33608f'],below:['#a3abb4','#7b838c'],above:['#dfe4ea','#1b1f24'],over:['#7d8690','#8b939c'],under:['#8a7f6d','#a08d6b']};
function bimSpDraw(ctx,V,W,H){
  var L=bimSpFaint(),P=L.length?bimSpNow():null,k=bimSpLight()?1:0;
  if(!P)return;
  ctx.save();ctx.lineJoin='round';
  L.forEach(function(l){
    ctx.strokeStyle=BIM_SP_INK[l.how][k];ctx.lineWidth=l.how==='here'?1.8:1.2;ctx.globalAlpha=l.how==='here'?0.95:0.75;
    ctx.setLineDash(l.how==='above'||l.how==='over'?[7,5]:[]);
    ctx.beginPath();
    l.pts.forEach(function(p,i){var s=toScreen([p[0],P.y0,p[1]],V,W,H);if(i)ctx.lineTo(s[0],s[1]);else ctx.moveTo(s[0],s[1]);});
    if(l.shut)ctx.closePath();
    ctx.stroke();
  });
  ctx.restore();
}
/* the same lines for the object snaps, for a point at the storey's height; [] in any other view */
function bimSpSnaps(y){
  var L=bimSpFaint(),P=L.length?bimSpNow():null;
  return P&&Math.abs(P.y0-y)<0.05?L:[];
}
export { A3D_SP, bimSpDraw, bimSpLevel, bimSpOpen, bimSpShows, bimSpSnaps };
