import { A3D } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { bimObjOffset, objBBox, pushUndo, setUndoSuspend, undoSuspend } from '../drawing/plan-mode-sketch.js';
import { bimShiftObjectY } from '../bim/level-datum.js';
import { bimNextRoomNumber } from '../bim/room-colour-fill.js';
import { bimLayerById } from '../layers/layer-rules.js';
import { bimMnIs, bimMnStack } from '../site-tools/mass-numbers-run.js';
import { paint } from '../map/terrain-3d.js';
import { A3D_PT } from '../gizmo/pointer-answers.js';
import { bimRayHitObject } from '../gizmo/transform-gizmo.js';
import { pick } from '../drawing/sketch-constraints.js';
import { bimFcIds, bimFcName } from './floor-copy.js';
import { saveSoon } from '../core/objects-save.js';
import { refreshHud } from '../bim/region-regenerate.js';
import { bimLevelById } from '../views/schedules.js';
import { bimUsageById, bimUsages } from '../bim/usages-live-areas.js';
import { bimRelinkCopies, bimRelinkNote } from '../assets/blocks.js';
import { bimObjectLevelId } from '../views/saved-views.js';
import { bimSpOpen } from '../bim/storey-plan.js';
import { drag, refreshTree } from '../sheets/presentation-panel.js';
import { BIM_IS_TOUCH } from '../ui/touch-input.js';
import { groundPoint } from '../bim/csg-booleans.js';
import { cvH, cvW } from '../ui/canvas-size.js';

/* clipboard.js -- V393 (docs/work-orders/v393/SPEC.md): Ctrl+C keeps what is chosen, Ctrl+V puts it where the pointer is; over a building, on its
   roof. Kept while the app is open, so it goes from one open project to another. */
var A3D_CB={L:[],box:null,low:0,uses:[],note:''};
/* the box round some boxes {mn, mx} */
function bimCbBox(B){
  var mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity];
  B.forEach(function(b){[0,1,2].forEach(function(k){mn[k]=Math.min(mn[k],b.mn[k]);mx[k]=Math.max(mx[k],b.mx[k]);});});
  return B.length&&isFinite(mn[0]+mn[1]+mn[2]+mx[0]+mx[1]+mx[2])?{mn:mn,mx:mx}:null;
}
/* how much to move the box b so that it stands with its middle at p [x, z]; on a roof r (a box) it stays inside it where it fits, and in its
   middle where it does not */
function bimCbLand(b,p,r){
  return [0,1].map(function(i){
    var k=i*2,w=b.mx[k]-b.mn[k],c=(b.mn[k]+b.mx[k])/2,t=p[i];
    if(r)t=w>r.mx[k]-r.mn[k]+1e-6?(r.mn[k]+r.mx[k])/2:Math.max(r.mn[k]+w/2,Math.min(r.mx[k]-w/2,t));
    return t-c;
  });
}
/* the top of what stands under the box b in plan: y, or the highest top of the boxes L that it lies over */
function bimCbTop(b,y,L){
  L.forEach(function(x){
    if(Math.min(b.mx[0],x.mx[0])-Math.max(b.mn[0],x.mn[0])>0.01&&Math.min(b.mx[2],x.mx[2])-Math.max(b.mn[2],x.mn[2])>0.01)y=Math.max(y,x.mx[1]);
  });
  return y;
}
function bimCbOf(o){
  var b=objBBox(o),q,P;
  if(b)return b;
  P=o.pts||o.poly||o.centerline;q=bimObjOffset(o);
  if(!P||!P.length)return null;
  return bimCbBox(P.map(function(p){var v=[p[0]+q[0],(o.y||0)+q[1],p[1]+q[2]];return {mn:v,mx:v};}));
}
function bimCbHas(){return A3D_CB.L.length>0;}
function bimCbCopy(){
  var ids=bimFcIds(),S=ids.map(objById).filter(function(o){return o&&!o.context&&!o.envelope&&o.t!=='opening';}),box,low,M,U={};
  if(!S.length){a3dToast(ids.length?'That cannot be copied by itself':'Select something to copy first');return 0;}
  A3D.objs.forEach(function(o){if(S.indexOf(o)<0&&((o.t==='opening'&&o.bim&&S.some(function(w){return w.id===o.bim.hostWallId;}))||(o.t==='roomtag'&&S.some(function(r){return r.id===o.roomId;}))))S.push(o);});
  box=bimCbBox(S.map(bimCbOf).filter(Boolean));
  if(!box){a3dToast('That cannot be copied');return 0;}
  /* a building that stands on another one comes down to the ground when it is put on the ground */
  M=S.filter(bimMnIs);low=box.mn[1];
  M.forEach(function(o){bimMnStack(o,true).forEach(function(x){if(S.indexOf(x)<0)low=Math.min(low,objBBox(x).mn[1]);});});
  S.forEach(function(o){if(o.usage)U[o.usage]=1;});
  A3D_CB.L=JSON.parse(JSON.stringify(S,function(k,v){return k.charAt(0)==='_'?undefined:v;}));
  A3D_CB.box=box;A3D_CB.low=low;A3D_CB.n=ids.length;
  A3D_CB.uses=JSON.parse(JSON.stringify(bimUsages().filter(function(u){return U[u.id];})));
  a3dToast((ids.length===1?S[0].name+' copied':ids.length+' copied')+'. '+(BIM_IS_TOUCH?'Hold on the ground or on a building, Paste':'Ctrl+V puts it where the pointer is; over a building, on its roof'));
  return ids.length;
}
/* its use in this project: the same one, else one of that name, else it is brought along. Its id here */
function bimCbUse(id){
  var u=A3D_CB.uses.filter(function(x){return x.id===id;})[0],h;
  if(bimUsageById(id)||!u)return id;
  h=bimUsages().filter(function(x){return x.name===u.name;})[0];
  if(h)return h.id;
  bimUsages().push(JSON.parse(JSON.stringify(u)));
  return id;
}
/* put it with its middle at the point (sx, sy) of the drawing. The ids of what was put, or null */
function bimCbPaste(sx,sy){
  var C=A3D_CB,on,r=null,g,d,dY=0,B,open=bimSpOpen(),P=[],ids,held,cut,at,free;
  if(!C.L.length){a3dToast('Nothing is copied yet: choose something and press Ctrl+C');return null;}
  on=pick(sx,sy);
  if(!on||!bimMnIs(on))on=null;
  free=!C.L.some(function(o){return !!(bimObjectLevelId(o)&&bimLevelById(bimObjectLevelId(o)));});   /* on no storey: it can stand on a roof */
  if(on&&free){
    r=objBBox(on);at=bimRayHitObject(on,sx,sy);
    g=at&&at.P||at;
    g=g&&isFinite(g[0]+g[2])?[g[0],g[2]]:[(r.mn[0]+r.mx[0])/2,(r.mn[2]+r.mx[2])/2];
  }else{
    on=null;
    g=groundPoint(sx,sy,open?open.y0:C.low);
    if(!g){a3dToast('Point at the ground to paste');return null;}
    g=[g[0],g[2]];
  }
  d=bimCbLand(C.box,g,r);
  B={mn:[C.box.mn[0]+d[0],0,C.box.mn[2]+d[1]],mx:[C.box.mx[0]+d[0],0,C.box.mx[2]+d[1]]};
  dY=on?bimCbTop(B,r.mx[1],bimMnStack(on,false).map(objBBox))-C.box.mn[1]:free?C.low-C.box.mn[1]:0;
  pushUndo();held=undoSuspend;setUndoSuspend(true);
  try{
    C.L.forEach(function(o){
      var c=JSON.parse(JSON.stringify(o)),q=c.pos||[0,0,0],l=bimLevelById(bimObjectLevelId(c)),y=dY,to=open&&l?open.l:l,t;
      if(open&&l)y=open.l.elev-l.elev;
      c.id='a3d-'+Date.now().toString(36)+'-'+(A3D.seq++);
      c.name=bimFcName(c);
      ['made','twin','locked','linkSourceId','linkOffset'].forEach(function(k){delete c[k];});
      c.pos=[q[0]+d[0],q[1],q[2]+d[1]];
      if(y){if(c.mesh||typeof c.y==='number')bimShiftObjectY(c,y);else c.pos[1]+=y;}
      if(!l){t=A3D.activeLevel||(A3D.levels[0]||{}).id;if(c.bim&&c.bim.levelId)c.bim.levelId=t;if(c.levelId)c.levelId=t;}
      else{if(c.bim&&c.bim.levelId)c.bim.levelId=to.id;if(c.levelId)c.levelId=to.id;}
      if(!bimLayerById(c.layer))c.layer=A3D.activeLayer;
      if(c.usage)c.usage=bimCbUse(c.usage);
      if(c.t==='room')c.number=bimNextRoomNumber(c.levelId);
      A3D.objs.push(c);P.push([o,c]);
    });
    cut=bimRelinkCopies(P,d[0],d[1],dY);
  }finally{setUndoSuspend(held);}
  A3D.meshes={};
  ids=P.map(function(p){return p[1];}).filter(function(c){return c.t!=='opening'&&(c.t!=='roomtag'||P.length===1);}).map(function(c){return c.id;});
  A3D.selSet=ids;A3D.sel=ids[0]||null;A3D.sel2=null;
  refreshTree();refreshHud();paint();saveSoon();
  a3dToast((ids.length===1?objById(ids[0]).name:ids.length+' objects')+' pasted'+(on?' on top of '+on.name:'')+bimRelinkNote(cut));
  return ids;
}
/* where the pointer is, else the middle of the drawing */
function bimCbHere(){
  var q=A3D_PT.xy;
  return bimCbPaste(q?q[0]:cvW()/2,q?q[1]:cvH()/2);
}
/* Ctrl+C and Ctrl+V: true when it was ours. Words chosen on the page are the browser's to copy */
function bimCbKey(ev){
  var k=String(ev.key).toLowerCase(),s;
  if(!(ev.ctrlKey||ev.metaKey)||ev.shiftKey||ev.altKey||(k!=='c'&&k!=='v')||A3D.sk||A3D.face||A3D.conPick||drag)return false;
  if(k==='c'){
    s=window.getSelection&&window.getSelection();
    if(!bimFcIds().length||(s&&String(s).trim()))return false;
    bimCbCopy();return true;
  }
  if(!bimCbHas())return false;
  bimCbHere();
  return true;
}
window.__a3dClip=function(){return {n:A3D_CB.L.length,low:A3D_CB.low,box:A3D_CB.box};};
window.__a3dPasteAt=function(x,y){return bimCbPaste(x,y);};
export { bimCbCopy, bimCbHas, bimCbHere, bimCbKey, bimCbPaste };
