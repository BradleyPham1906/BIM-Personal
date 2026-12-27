import { A3D } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { meshOf } from '../core/mesh-primitives.js';
import { bimSyncStatusHint } from '../drawing/plan-mode-sketch.js';
import { bimPolyArea } from '../bim/rooms.js';
import { A3D_HID, bimLayerShown } from '../layers/layer-rules.js';
import { bimDispNum, bimObjTypeLabel } from '../properties/palette.js';
import { bimUnAreaOr } from '../properties/units-project.js';
import { bimMnIs, bimMnLoops, bimMnOf } from '../site-tools/mass-numbers-run.js';
import { bimMbSeed } from '../site-tools/mass-building.js';
import { toScreen } from '../io/import-entry.js';
import { paint } from '../map/terrain-3d.js';
import { BIM_SH, bimShKnob, bimShRead } from './simple-handles.js';
import { BIM_SD, bimSdLabels, bimSdMeet } from './side-labels.js';
import { A3D_MODKEY } from '../ui/shortcuts.js';
import { bimSyLet } from './storey-handle-run.js';
import { bimFmtLen } from './gizmo-handles.js';
import { bimPsAll, bimPsSay } from '../editing/pick-several.js';
import { pick } from '../drawing/sketch-constraints.js';
import { bimObjScreenPoints } from '../editing/selection-tools.js';
import { bimSafeViewRect } from '../ui/chrome-framing.js';
import { bimObjectVisibleOnLevel } from '../views/saved-views.js';
import { bimSheetOnScreen } from '../sheets/present.js';
import { bimLvGroup } from '../sheets/live-text.js';
import { drag } from '../sheets/presentation-panel.js';
import { bimLkInk } from '../ui/light-look.js';

/* pointer-answers.js -- V376 (docs/work-orders/v376/SPEC.md): what the drawing answers at the pointer. The simple set's knob, drawn;
   the light on what a press would take; the side lengths and the floor area of the selected building. The menu is
   editing/object-menu-run.js. */
var A3D_PT={lit:null,wait:false,xy:null,busy:0,sil:{},meas:null,said:{}};
var BIM_PT_SET_KEY='acad3dGizSet',BIM_PT_LEN_KEY='acad3dSideLengths';
function bimPtKept(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function bimPtKeep(k,v){try{localStorage.setItem(k,v);}catch(e){console.warn('[BIM] The choice could not be kept in this browser',e);}}
/* ---- A: the simple set ---- */
function bimPtSimple(){
  if(!A3D.gizSet)A3D.gizSet=bimShRead(bimPtKept(BIM_PT_SET_KEY));
  return A3D.gizSet!=='full';
}
function bimPtSetHandles(v){
  A3D.gizSet=bimShRead(v);
  bimPtKeep(BIM_PT_SET_KEY,A3D.gizSet);
  A3D.gizHidden=false;A3D.gizHover=null;A3D.gizHoverName=null;A3D.gizHoverHint=null;
  if(A3D.gizSet!=='full'){A3D.gizPivot=null;A3D.gizAlign='world';}   /* a pivot or a frame nobody can see would turn it about the wrong point */
  bimSyncStatusHint();paint();
  a3dToast(A3D.gizSet==='full'?'All handles: arrows move, rings turn and tilt, boxes stretch':'Simple handles: drag to slide it, the arrows on its sides push them, the one over its roof sets its height, the knob turns it, Alt and drag lifts it');
}
/* what the handles of this paint keep clear of, P, and the part of the drawing nothing covers, B */
function bimPtRoom(g,V,W,H){
  var P=[],q=bimSafeViewRect(),B={x0:0,y0:0,x1:W,y1:H};
  if(q&&q.w>120&&q.h>120)B={x0:q.x,y0:q.y,x1:q.x+q.w,y1:q.y+q.h};
  g.ids.forEach(function(id){var o=objById(id);if(o)P=P.concat(bimObjScreenPoints(o,V,W,H));});
  return {P:P,B:B};
}
/* the knob for the gizmo g of this paint: g.knob, null when it cannot turn in this view */
function bimPtKnob(g,R){return g.ring?bimShKnob(R.P,R.B):null;}
function bimPtDrawKnob(ctx,g,hot){
  var k=g.knob,turning=!!(drag&&drag.rot),x,y,ax,ay,r=BIM_SH.r;
  if(turning){x=drag.x;y=drag.y;ax=g.ox;ay=g.oy;}
  else if(!k||(drag&&drag.moved&&(drag.giz||drag.pp)))return;
  else{x=k.x;y=k.y;ax=k.ax;ay=k.ay;}
  ctx.setLineDash(turning?[5,4]:[]);
  ctx.strokeStyle='rgba(13,17,23,0.7)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(x,y);ctx.stroke();
  ctx.strokeStyle=hot||turning?'#ffd479':'#4ea1ff';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(x,y);ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle=hot||turning?'#ffd479':'#ffffff';ctx.strokeStyle='#0d1117';ctx.lineWidth=1.4;
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.stroke();
  /* the turn, as an arrow round */
  ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(x,y,4.4,-2.4,1.5);ctx.stroke();
  ctx.fillStyle='#0d1117';ctx.beginPath();ctx.moveTo(x-3.4,y+4.6);ctx.lineTo(x+1,y+1.8);ctx.lineTo(x+1.2,y+7);ctx.closePath();ctx.fill();
}
/* ---- B1: the light ---- */
function bimPtLit(){return A3D_PT.lit&&!drag&&!A3D.sk&&!A3D.face?objById(A3D_PT.lit):null;}
function bimPtSetLit(id){
  if(id===A3D_PT.lit)return;
  A3D_PT.lit=id;
  bimSyncStatusHint();paint();
}
/* the pointer moved, with no button down: looked at once a frame, and less often where one look is slow */
function bimPtHover(xy){
  var P=A3D_PT;
  P.xy=xy;
  if(P.wait)return;
  P.wait=true;
  requestAnimationFrame(function(){
    var t=performance.now(),o=null;
    P.wait=false;
    if(!P.xy)return;
    if(drag||A3D.sk||A3D.face||A3D.facePick||A3D.conPick||A3D.gizHover||bimSheetOnScreen()){bimPtSetLit(null);return;}
    if(t<P.busy){bimPtHover(P.xy);return;}
    try{o=pick(P.xy[0],P.xy[1]);}catch(e){console.warn('[BIM] What is under the pointer could not be read',e);}
    P.busy=performance.now();
    P.busy+=(P.busy-t)*4;
    bimPtSetLit(o?o.id:null);
  });
}
function bimPtLeave(){A3D_PT.xy=null;bimPtSetLit(null);bimSyLet();}   /* __acad3dV388 */
/* its edges, each with the faces on it: read once for a mesh. Corners are matched by place: an import may repeat them */
function bimPtEdges(o,m){
  var c=A3D_PT.sil[o.id],E={},at={},ix,k;
  if(c&&c.m===m&&c.n===m.v.length)return c.E;
  ix=m.v.map(function(p,i){var q=Math.round(p[0]*1000)+','+Math.round(p[1]*1000)+','+Math.round(p[2]*1000);if(at[q]===undefined)at[q]=i;return at[q];});
  m.f.forEach(function(f,i){f.forEach(function(v,j){
    var a=ix[v],b=ix[f[(j+1)%f.length]],q=a<b?a+'_'+b:b+'_'+a;
    if(a!==b)(E[q]=E[q]||{a:a,b:b,f:[]}).f.push(i);
  });});
  c=[];for(k in E)c.push(E[k]);
  A3D_PT.sil={};A3D_PT.sil[o.id]={m:m,n:m.v.length,E:c};   /* one kept: the one lit */
  return c;
}
/* the outline: where a face turned to the viewer meets one turned away, or no other */
function bimPtOutline(ctx,o,V,W,H){
  var m=meshOf(o),P=bimObjScreenPoints(o,V,W,H),front,n=0;
  ctx.beginPath();
  if(!m||!m.f){
    if(P.length<2)return false;
    P.forEach(function(p,i){if(i)ctx.lineTo(p[0],p[1]);else ctx.moveTo(p[0],p[1]);});
    if(o.closed!==false)ctx.closePath();
    return true;
  }
  if(m.f.length>6000){   /* too many to read at a pointer's pace: its box */
    var x=P.map(function(p){return p[0];}),y=P.map(function(p){return p[1];}),a=Infinity,b=-Infinity,c=Infinity,d=-Infinity;
    x.forEach(function(q,i){a=Math.min(a,q);b=Math.max(b,q);c=Math.min(c,y[i]);d=Math.max(d,y[i]);});
    ctx.rect(a,c,b-a,d-c);
    return isFinite(a+b+c+d);
  }
  front=m.f.map(function(f){
    var A=0,i,p,q;
    for(i=0;i<f.length;i++){p=P[f[i]];q=P[f[(i+1)%f.length]];A+=p[0]*q[1]-q[0]*p[1];}
    return A>0;
  });
  bimPtEdges(o,m).forEach(function(e){
    var i,a,b;
    if(e.f.length>1){for(i=1;i<e.f.length&&front[e.f[i]]===front[e.f[0]];i++);if(i===e.f.length)return;}
    a=P[e.a];b=P[e.b];
    if(!isFinite(a[0]+a[1]+b[0]+b[1]))return;
    ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);n++;
  });
  return n>0;
}
function bimPtDrawLit(ctx,V,W,H){
  var o=bimPtLit();
  if(!o||A3D.sel===o.id||(A3D.selSet||[]).indexOf(o.id)>=0)return;
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
  if(bimPtOutline(ctx,o,V,W,H)){
    ctx.strokeStyle='rgba(13,17,23,0.55)';ctx.lineWidth=5;ctx.stroke();
    ctx.strokeStyle=bimLkInk('#ffd479');ctx.lineWidth=2.4;ctx.stroke();
  }
  ctx.restore();
}
/* the status bar's words for it, or '' */
function bimPtSay(){
  var o=bimPtLit(),M,L=bimPsAll(A3D),on;
  if(!o)return '';
  on=L.indexOf(o.id)>=0;
  if(on&&L.length>1)return bimPsSay(L.length,true);   /* __acad3dV380 */
  M=bimPtMeasure(o);
  return o.name+(M?'  \u00b7  '+M.n+(M.n===1?' storey':' storeys'):'  \u00b7  '+bimObjTypeLabel(o))+
    (on?'  \u00b7  drag to slide it, right-click for what it can do':'  \u00b7  click to select'+(A3D.sel?', '+A3D_MODKEY+'+click to add it':''));   /* __acad3dV380 */
}
/* ---- B2: lengths and area ---- */
function bimPtLengths(){
  if(A3D.sideLengths===undefined)A3D.sideLengths=bimPtKept(BIM_PT_LEN_KEY)!=='off';
  return A3D.sideLengths;
}
function bimPtLengthsToggle(){
  A3D.sideLengths=!bimPtLengths();
  bimPtKeep(BIM_PT_LEN_KEY,A3D.sideLengths?'on':'off');
  paint();
  a3dToast(A3D.sideLengths?'Side lengths shown on the selected building':'Side lengths hidden');
  return true;
}
/* a mass measured, once for a shape; null for anything else */
function bimPtMeasure(o){
  var m,k,s=0,c=A3D_PT.said[o.id];
  if(!bimMnIs(o))return null;
  m=meshOf(o);
  (m&&m.v||[]).forEach(function(p,i){s+=(p[0]*7+p[1]*13+p[2]*29)*(i%97+1);});
  k=[m&&m.v.length,s,o.usage,o.made,A3D.types&&JSON.stringify(A3D.types.usage||'')].join('|');
  if(c&&c.k===k)return c.v;
  if(Object.keys(A3D_PT.said).length>200)A3D_PT.said={};
  try{c={k:k,v:bimMnOf(o)};}
  catch(e){console.warn('[BIM] '+o.name+' could not be measured',e);c={k:k,v:null};}
  A3D_PT.said[o.id]=c;
  return c.v;
}
/* the labels as they are drawn: [{t, x, y, w, h, area}]; also what a check reads */
function bimPtLabels(ctx,V,W,H){
  var ids=(A3D.selSet&&A3D.selSet.length)?A3D.selSet:(A3D.sel?[A3D.sel]:[]),o=ids.length===1?objById(ids[0]):null,M,out=[],L=[],y,top,A;
  if(!o||A3D.sk||!bimPtLengths()||(drag&&(drag.giz||drag.rot)&&drag.moved)||!bimObjectVisibleOnLevel(o)||!bimLayerShown(o))return out;
  M=bimPtMeasure(o);
  if(!M)return out;
  function put(t,cx,cy,area){
    var w=ctx.measureText(t).width+12,h=18,b=[cx-w/2,cy-h/2,w,h],s=A3D.gizmo&&A3D.gizmo.storeys;
    if(s&&bimSdMeet(b,[s.x,s.y,s.w,s.h])||(A3D.gizmo&&A3D.gizmo.sides||[]).some(function(k){return bimSdMeet(b,[k.x-9,k.y-9,18,18]);}))return false;   /* __acad3dV388, V393 */
    if(!isFinite(cx+cy)||b[0]<2||b[1]<2||b[0]+w>W-2||b[1]+h>H-2||out.some(function(q){return bimSdMeet(b,[q.x,q.y,q.w,q.h]);}))return false;
    out.push({t:t,x:b[0],y:b[1],w:w,h:h,area:!!area});
    return true;
  }
  y=M.y0+Math.min(0.01,M.h/4);top=M.y1-Math.min(0.01,M.h/4);
  function at(e){return function(p){return toScreen([p[0],e,p[1]],V,W,H);};}
  A=bimMnLoops(o,top).sort(function(p,q){return bimPolyArea(q)-bimPolyArea(p);})[0];
  if(A&&(A=bimMbSeed(A))){
    A=at(M.y1)(A);
    put(bimUnAreaOr(M.gfa,bimLvGroup(bimDispNum(M.gfa,0))+' m\u00b2')+' of floor',A[0],A[1],true);
  }
  bimMnLoops(o,y).forEach(function(R){
    L=L.concat(bimSdLabels(R,at(M.y0),function(p){return A3D.flat?V.d:[V.eye[0]-p[0],V.eye[1]-M.y0,V.eye[2]-p[1]];}));
  });
  L.sort(function(a,b){return b.px-a.px;}).slice(0,BIM_SD.most).forEach(function(s){
    /* __acad3dV393: a handle in the middle of the side: the length beside it, along the side */
    var t=bimFmtLen(s.len),d=ctx.measureText(t).width/2*Math.abs(s.ux)+9*Math.abs(s.uy)+18;
    put(t,s.x,s.y)||d<s.px/2&&(put(t,s.x+s.ux*d,s.y+s.uy*d)||put(t,s.x-s.ux*d,s.y-s.uy*d));
  });
  return out;
}
function bimPtDrawLabels(ctx,V,W,H){
  ctx.save();
  ctx.font='600 12px "Segoe UI",Inter,system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  A3D_PT.labels=bimPtLabels(ctx,V,W,H);
  A3D_PT.labels.forEach(function(q){
    ctx.fillStyle=q.area?'rgba(31,122,224,0.94)':'rgba(255,255,255,0.94)';ctx.strokeStyle='rgba(13,17,23,0.45)';ctx.lineWidth=1;
    ctx.beginPath();if(ctx.roundRect)ctx.roundRect(q.x,q.y,q.w,q.h,4);else ctx.rect(q.x,q.y,q.w,q.h);ctx.fill();ctx.stroke();
    ctx.fillStyle=q.area?'#ffffff':'#10151b';ctx.fillText(q.t,q.x+q.w/2,q.y+q.h/2+0.5);
  });
  ctx.restore();
}
/* after the handles, on the drawing's own canvas; never on a sheet or a print */
function bimPtDraw(ctx,V,W,H){
  try{bimPtDrawLit(ctx,V,W,H);bimPtDrawLabels(ctx,V,W,H);}
  catch(e){if(!A3D_PT.told){A3D_PT.told=true;console.warn('[BIM] The light or the lengths could not be drawn',e);}}
}
window.__acad3dV376='simplehandles,knob,light,sidelengths,onenumber,ctrldragcopies,objectmenu,hideandshow';
window.__a3dPointer=function(){
  paint();
  return {set:bimPtSimple()?'simple':'full',knob:A3D.gizmo&&A3D.gizmo.knob?[A3D.gizmo.knob.x,A3D.gizmo.knob.y]:null,sides:JSON.parse(JSON.stringify(A3D.gizmo&&A3D.gizmo.sides||[])),roof:A3D.gizmo&&A3D.gizmo.roof?JSON.parse(JSON.stringify(A3D.gizmo.roof)):null,lit:A3D_PT.lit,labels:(A3D_PT.labels||[]).map(function(q){return {t:q.t,x:q.x,y:q.y,w:q.w,h:q.h,area:q.area};}),
    lengths:bimPtLengths(),hidden:A3D_HID.n};
};
window.__a3dHandles=function(v){if(v)bimPtSetHandles(v);return bimPtSimple()?'simple':'full';};
export {
  A3D_PT, bimPtDraw, bimPtDrawKnob, bimPtHover, bimPtKnob, bimPtLeave, bimPtLengthsToggle, bimPtMeasure,
  bimPtRoom, bimPtSay, bimPtSetHandles, bimPtSetLit, bimPtSimple
};
