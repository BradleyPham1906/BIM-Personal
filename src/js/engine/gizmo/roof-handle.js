import { A3D } from '../core/state.js';
import { objById } from '../core/app-util.js';
import { faceNormal, meshOf } from '../core/mesh-primitives.js';
import { bimObjOffset } from '../drawing/plan-mode-sketch.js';
import { bimIsLocked } from '../bim/import-compliance.js';
import { bimDispLen, bimUnitLabel } from '../properties/palette.js';
import { bimMnIs, bimMnStack } from '../site-tools/mass-numbers-run.js';
import { BIM_SH, bimShTop } from './simple-handles.js';
import { bimPtMeasure } from './pointer-answers.js';
import { A3D_GIZ, bimFaceWorldPts } from './transform-gizmo.js';
import { BIM_DG } from './drag-snaps.js';
import { bimEhClick, bimEhDraw, bimEhTake } from './side-handles.js';
import { A3D_CLICKBOX_T, bimGizmoParseValue, bimValueBox, setA3D_CLICKBOX_T } from './gizmo-handles.js';
import {
  bimFaceArrow, bimFaceCentroid, bimFaceDescribe, bimFaceKeyOf, bimFaceObjKind, bimFaceRegion, bimFaceTake,
  bimNormalOk
} from '../editing/faces-push-pull.js';
import { bimPushPress, bimPushValue } from '../editing/push-pull.js';
import { drag } from '../sheets/presentation-panel.js';

/* roof-handle.js -- V381 (docs/work-orders/v381/SPEC.md): the height handle, an arrow that stands over the chosen building's roof. Dragged, the roof
   is pushed as a held face is (V123, V380), with no face to take first, and what stands on the building goes with it; clicked, its height is typed. */
var A3D_RH={sig:'',top:null};
/* the roof of o: {pk what bimFaceTake takes, C its middle, y0 the base}. Null for what has no one level top that can be pushed */
function bimRhTop(o){
  var kind=bimFaceObjKind(o),m,q,s=0,sig,y1=-Infinity,y0=Infinity,L,pk,f,rg,had={};
  if(!kind||kind==='sketch'||kind==='bim'||o.context||o.envelope||bimIsLocked(o)||(kind==='solid'&&!bimMnIs(o)))return null;
  m=meshOf(o);
  if(!m||!m.f||!m.f.length||m.f.length>BIM_DG.faces)return null;
  q=bimObjOffset(o);
  m.v.forEach(function(p,i){s+=(p[0]*7+p[1]*13+p[2]*29)*(i%97+1);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);});
  sig=[o.id,m.v.length,m.f.length,s,q].join('|');
  if(sig===A3D_RH.sig)return A3D_RH.top;
  A3D_RH.sig=sig;A3D_RH.top=null;
  L=m.f.map(function(r,i){return i;}).filter(function(i){return m.f[i]&&m.f[i].length>2&&m.f[i].every(function(k){return y1-m.v[k][1]<0.001;})&&bimNormalOk(faceNormal(bimFaceWorldPts(o,m,i)));});
  if(!L.length)return null;
  pk={o:o,fi:L[0],key:bimFaceKeyOf(o,m,L[0]),P:bimFaceCentroid(bimFaceWorldPts(o,m,L[0])),N:[0,1,0],outward:true};
  f=bimFaceDescribe(o,pk.key,pk);
  rg=f&&f.ok?bimFaceRegion(o,f):null;
  if(!rg)return null;
  /* two towers as high as each other in one shape: which one is not for a handle to say */
  if(kind==='solid'){
    (f.fis||[]).forEach(function(i){had[i]=1;});
    if(L.some(function(i){return !had[i];}))return null;
  }
  A3D_RH.top={pk:pk,C:rg.C.slice(),y0:y0+q[1],y1:y1+q[1]};
  return A3D_RH.top;
}
/* where it stands in this paint; R what it keeps clear of and the room there is (bimPtRoom) */
function bimRhPlace(g,R,V,W,H){
  var o=g.ids.length===1?objById(g.ids[0]):null,T,ar,k,l;
  try{T=o?bimRhTop(o):null;}catch(e){console.warn('[BIM] The roof of '+o.name+' could not be read',e);}
  ar=T&&bimFaceArrow({N:[0,1,0]},{C:T.C},V,W,H);   /* none in a plan: up points at the viewer */
  if(!ar)return null;
  l=Math.sqrt((ar.x1-ar.x0)*(ar.x1-ar.x0)+(ar.y1-ar.y0)*(ar.y1-ar.y0))||1;
  k=bimShTop(R.P,[ar.x0,ar.y0],[(ar.x1-ar.x0)/l,(ar.y1-ar.y0)/l],R.B,g.knob);
  if(k){k.id=o.id;k.cx=ar.x0;k.cy=ar.y0;}
  return k;
}
/* the handle k once the middle of the roof is at c on screen */
function bimRhMoved(k,c){var x=c[0]-k.cx,y=c[1]-k.cy;return {x:k.x+x,y:k.y+y,ax:k.ax+x,ay:k.ay+y,stem:k.stem,u:k.u};}
function bimRhDraw(ctx,k,hot){
  var ink=hot?'#ffd479':'#4ea1ff',x=k.x,y=k.y;
  if(k.u){bimEhDraw(ctx,k,hot);return;}   /* __acad3dV393: a side's */
  ctx.save();ctx.setLineDash([]);ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(k.ax,k.ay);ctx.lineTo(x,y);
  ctx.strokeStyle='rgba(13,17,23,0.7)';ctx.lineWidth=3;ctx.stroke();ctx.strokeStyle=ink;ctx.lineWidth=1.6;ctx.stroke();
  if(k.stem){ctx.fillStyle=ink;ctx.beginPath();ctx.arc(k.ax,k.ay,3,0,Math.PI*2);ctx.fill();}
  ctx.fillStyle=hot?'#ffd479':'#ffffff';ctx.strokeStyle='#0d1117';ctx.lineWidth=1.4;
  ctx.beginPath();ctx.arc(x,y,BIM_SH.r,0,Math.PI*2);ctx.fill();ctx.stroke();
  /* up and down */
  ctx.fillStyle='#0d1117';
  [-1,1].forEach(function(s){ctx.beginPath();ctx.moveTo(x,y+s*6.4);ctx.lineTo(x-3.8,y+s*1.6);ctx.lineTo(x+3.8,y+s*1.6);ctx.closePath();ctx.fill();});
  ctx.restore();
}
/* the press arms a push of the roof; the first movement takes it (bimPushBegin) */
function bimRhPress(k,xy,ev){var d=bimPushPress(xy,ev,false);d.roof=k;return d;}
function bimRhTake(d){
  if(d.roof.side)return bimEhTake(d);   /* __acad3dV393 */
  var o=objById(d.roof.id),T=o&&bimRhTop(o),up;
  if(!T||!bimFaceTake(T.pk))return false;
  up=bimMnIs(o)?bimMnStack(o,false):[];
  d.upIds=up.length?up.map(function(x){return x.id;}):null;
  d.upSnaps=up.length?up.map(function(x){return JSON.parse(JSON.stringify(x));}):null;
  return true;
}
/* its storeys, for the read-out; nothing for what has none */
function bimRhStoreys(o){
  var M=bimPtMeasure(o);
  return M&&M.n>0?'   '+M.n+(M.n===1?' storey':' storeys'):'';
}
/* a click: its height, typed */
function bimRhClick(rec){
  if(rec.roof.side){bimEhClick(rec);return;}   /* __acad3dV393 */
  if(A3D_CLICKBOX_T)clearTimeout(A3D_CLICKBOX_T);
  setA3D_CLICKBOX_T(setTimeout(function(){
    var o=objById(rec.roof.id),T;
    setA3D_CLICKBOX_T(null);
    if(drag||!o||A3D.sel!==o.id)return;
    T=bimRhTop(o);
    if(!T)return;
    bimValueBox({x:rec.cx,y:rec.cy,label:'Height',unit:bimUnitLabel(),len:true,value:bimDispLen(T.y1-T.y0),
      hint:'How high it is; Enter to apply, Esc to cancel',
      submit:function(text){
        var p=bimGizmoParseValue('len',text),t=objById(o.id)&&bimRhTop(objById(o.id));
        if(p.error)return p.error;
        if(!t||A3D.sel!==o.id)return 'The building has changed - choose it again';
        if(!(p.v[0]>0))return 'Height has to be more than nought';
        return bimPushValue(p.v[0]-(t.y1-t.y0),rec.roof);
      }});
  },A3D_GIZ.clickWait));
}
window.__acad3dV381='heighthandle';
export { bimRhClick, bimRhDraw, bimRhMoved, bimRhPlace, bimRhPress, bimRhStoreys, bimRhTake };
