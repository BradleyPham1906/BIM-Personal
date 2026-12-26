import { A3D } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { meshOf } from '../core/mesh-primitives.js';
import { UNDO_STACK, bimObjOffset, objBBox, pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimIsProperty } from '../site/property.js';
import { bimIsLocked } from '../bim/import-compliance.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimMnIs, bimMnStack } from '../site-tools/mass-numbers-run.js';
import { bimBldHull } from '../bim/bim-model.js';
import { paint } from '../map/terrain-3d.js';
import { A3D_MODKEY } from '../ui/shortcuts.js';
import { bimLuDraw } from '../gizmo/line-up-run.js';
import { bimFmtLen } from '../gizmo/gizmo-handles.js';
import { bimPsAll } from './pick-several.js';
import { BIM_SE, bimSeBars, bimSeWork } from './space-evenly.js';
import { bimPropagateFrom } from '../bim/region-dependents.js';
import { bimFlattenSketch, bimHasBulge } from '../drawing/arc-storage.js';
import { bimIsCline } from '../drawing/construction-lines.js';
import { saveSoon } from '../core/objects-save.js';
import { drag, refreshTree } from '../sheets/presentation-panel.js';

/* space-evenly-run.js -- V380 (docs/work-orders/v380/SPEC.md): Space evenly. What is chosen is read, moved as one undo step, and the gaps are shown for a few seconds. */
var BIM_SE_SHOW=4500,A3D_SE={D:null,t:0,mark:null};
/* what of the model can be spaced: a building, a building's part, a thing from the library, a drawn shape. Not the map, the lot, the ground, a door, a room, a note */
function bimSeRead(o){
  var q=bimObjOffset(o),m,P;
  if(o.context||o.envelope||o.t==='opening'||o.t==='room'||o.t==='terrain'||bimIsProperty(o)||bimIsCline(o))return null;
  if(o.t==='sketch')P=o.pts&&o.pts.length?(o.pts.length>1&&bimHasBulge(o.bulges)?bimFlattenSketch(o,0.05):o.pts):null;
  else{m=meshOf(o);P=m&&m.v&&m.v.length?bimBldHull(m.v.map(function(v){return [v[0],v[2]];})):null;}
  return P&&P.length?{id:o.id,P:P.map(function(p){return [p[0]+q[0],p[1]+q[2]];}),mid:!!(o.bim&&o.bim.center),lock:bimIsLocked(o),name:o.name}:null;
}
/* what is chosen, for the row; and how many of it have no place in one */
function bimSeChosen(){
  var L=bimPsAll(A3D).map(objById).filter(Boolean),T=L.map(bimSeRead).filter(Boolean);
  return {T:T,left:L.length-T.length};
}
/* S done on the model, as one undo step. What stands on a mass goes with it */
function bimSeApply(S,T){
  var went={};
  pushUndo();
  S.U.forEach(function(k,j){
    var d=[S.u[0]*S.D[j],0,S.u[1]*S.D[j]],ids=[];
    if(Math.abs(S.D[j])<BIM_SE.least/2)return;
    function add(id){if(!went[id]){went[id]=1;ids.push(id);}}
    k.T.forEach(function(t){add(t.id);});
    ids.slice().forEach(function(id){
      if(bimMnIs(objById(id)))bimMnStack(objById(id)).forEach(function(x){if(!T.some(function(t){return t.id===x.id;}))add(x.id);});
    });
    ids.forEach(function(id){var o=objById(id),p=o.pos||[0,0,0];o.pos=[p[0]+d[0],p[1],p[2]+d[2]];});
    bimPropagateFrom(ids,'transform',d);
  });
}
function bimSpaceEvenly(){
  var C=bimSeChosen(),S,left=C.left?' ('+C.left+(C.left===1?' other has':' others have')+' no place in a row)':'';
  function no(t){a3dToast(t);return false;}
  function say(g){return bimFmtLen(Math.max(0,g))+(S.mid?' from middle to middle':' apart');}
  if(C.T.length<3)return no('Space evenly: select three or more first. Click one, then '+A3D_MODKEY+'+click the others, or hold a finger on each'+left);
  S=bimSeWork(C.T);
  if(S.why==='row')return no('Space evenly: fewer than three of these stand side by side'+left);
  if(S.why==='room')return no('No room: these are '+bimFmtLen(S.short)+' longer than the space between the two at the ends. Move an end one out first');
  if(S.why==='lock')return no(S.name+' is locked, so the row cannot be spaced. Right-click it, Unlock');
  if(S.ok)bimSeApply(S,C.T);
  bimSeShow(S);
  if(S.even){paint();return no('These are evenly spaced already, '+say(S.g)+(S.two!==undefined?', and '+say(S.two)+' the other way':''));}
  refreshTree();refreshProps();paint();saveSoon();
  a3dToast('Evenly spaced, '+say(S.g)+left);
  return true;
}
/* the gaps, drawn until something else happens or the time is up */
function bimSeShow(S){
  var y=Infinity;
  S.U.forEach(function(k){k.T.forEach(function(t){var o=objById(t.id),b=o.t==='sketch'?null:objBBox(o);y=Math.min(y,b?b.mn[1]:(o.y||0)+bimObjOffset(o)[1]);});});
  A3D_SE.D={G:[],B:bimSeBars(S),y:y,c:[0,0]};A3D_SE.t=Date.now()+BIM_SE_SHOW;A3D_SE.mark=UNDO_STACK[UNDO_STACK.length-1]||null;
  setTimeout(function(){if(A3D_SE.D&&Date.now()>=A3D_SE.t){A3D_SE.D=null;paint();}},BIM_SE_SHOW+50);
}
function bimSeDraw(ctx,V,W,H){
  if(!A3D_SE.D)return;
  if(drag&&drag.moved&&!drag.pan&&(drag.giz||drag.rot||drag.pp)||(UNDO_STACK[UNDO_STACK.length-1]||null)!==A3D_SE.mark||Date.now()>=A3D_SE.t){A3D_SE.D=null;return;}
  bimLuDraw(ctx,V,W,H,null,A3D_SE.D);
}
window.__a3dSpaceEvenly=function(){var ok=bimSpaceEvenly();return {ok:ok,bars:A3D_SE.D?A3D_SE.D.B.map(function(b){return b.d;}):[]};};
export { bimSeDraw, bimSpaceEvenly };
