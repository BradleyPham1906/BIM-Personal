import { A3D } from '../core/state.js';
import { objById } from '../core/app-util.js';
import { faceNormal, meshOf } from '../core/mesh-primitives.js';
import { bimObjOffset } from '../drawing/plan-mode-sketch.js';
import { bimIsLocked } from '../bim/import-compliance.js';
import { bimDispLen, bimUnitLabel } from '../properties/palette.js';
import { bimMnIs } from '../site-tools/mass-numbers-run.js';
import { toScreen } from '../io/import-entry.js';
import { BIM_SH } from './simple-handles.js';
import { bimSdMeet } from './side-labels.js';
import { A3D_GIZ, bimFaceWorldPts } from './transform-gizmo.js';
import { BIM_DG } from './drag-snaps.js';
import { A3D_CLICKBOX_T, bimGizmoParseValue, bimValueBox, setA3D_CLICKBOX_T } from './gizmo-handles.js';
import {
  bimFaceArrow, bimFaceCentroid, bimFaceDescribe, bimFaceKeyOf, bimFaceObjKind, bimFaceRegion, bimFaceTake,
  bimNormalOk
} from '../editing/faces-push-pull.js';
import { bimPushValue } from '../editing/push-pull.js';
import { drag } from '../sheets/presentation-panel.js';

/* side-handles.js -- V393 (docs/work-orders/v393/SPEC.md): an arrow on each side of the chosen building. Dragged, the side is pushed as a held face is
   (V123, and it lines up with others, V382), with nothing to double-click first; clicked, the length from it to the side across is typed. */
var BIM_EH={r:7,pick:11,out:22,least:56,most:8,read:24},A3D_EH={sig:'',sides:[]};
/* the straight upright sides of o: [{pk what bimFaceTake takes, C, N, a, b its ends in plan, y0, y1, deep to the side across or null}] */
function bimEhSides(o){
  var kind=bimFaceObjKind(o),m,q,s=0,sig,L,had={},out=[],n=0;
  if(!(kind==='solid'&&bimMnIs(o))&&!(kind==='prm'&&o.t==='box')||o.context||o.envelope||bimIsLocked(o))return [];
  m=meshOf(o);
  if(!m||!m.f||!m.f.length||m.f.length>BIM_DG.faces)return [];
  q=bimObjOffset(o);
  m.v.forEach(function(p,i){s+=(p[0]*7+p[1]*13+p[2]*29)*(i%97+1);});
  sig=[o.id,m.v.length,m.f.length,s,q].join('|');
  if(sig===A3D_EH.sig)return A3D_EH.sides;
  L=m.f.map(function(r,i){
    var P=r&&r.length>2?bimFaceWorldPts(o,m,i):null,N=P&&faceNormal(P),x,y;
    if(!P||!bimNormalOk(N)||Math.abs(N[1])>1e-3)return null;
    x=bimEhSpan(P,N);y=P.map(function(p){return p[1];});
    return {i:i,P:P,N:N,A:(x[1]-x[0])*(Math.max.apply(null,y)-Math.min.apply(null,y))};
  }).filter(Boolean).sort(function(a,b){return b.A-a.A;});
  L.forEach(function(x){
    var pk,f,rg,P,t;
    if(had[x.i]||n>=BIM_EH.read)return;
    n++;
    pk={o:o,fi:x.i,key:bimFaceKeyOf(o,m,x.i),P:bimFaceCentroid(x.P),N:x.N.slice(),outward:kind!=='solid'};
    f=bimFaceDescribe(o,pk.key,pk);
    rg=f?bimFaceRegion(o,f):null;
    had[x.i]=1;
    if(!rg)return;
    rg.fis.forEach(function(i){had[i]=1;});
    if(!f.ok||!f.N||Math.abs(f.N[1])>1e-3)return;
    pk.N=f.N.slice();pk.outward=true;
    P=[].concat.apply([],rg.polys);t=bimEhSpan(P,f.N);
    out.push({pk:pk,C:rg.C.slice(),R:rg.C.slice(),N:f.N.slice(),a:[rg.C[0]-f.N[2]*(t[0]-t[2]),rg.C[2]+f.N[0]*(t[0]-t[2])],b:[rg.C[0]-f.N[2]*(t[1]-t[2]),rg.C[2]+f.N[0]*(t[1]-t[2])],
      y0:P.reduce(function(v,p){return Math.min(v,p[1]);},Infinity),y1:P.reduce(function(v,p){return Math.max(v,p[1]);},-Infinity),A:x.A});
  });
  /* the middle of its two ends: the handle is over the middle of the side; R is where the pushed face's own arrow stands */
  out.forEach(function(e){e.C[0]=(e.a[0]+e.b[0])/2;e.C[2]=(e.a[1]+e.b[1])/2;});
  out.forEach(function(e){e.deep=bimEhDeep(e,out);});
  A3D_EH.sig=sig;A3D_EH.sides=out;
  return out;
}
/* along a side (N out of it, level): from, to, and the mean of the points' places */
function bimEhSpan(P,N){
  var T=P.map(function(p){return -p[0]*N[2]+p[2]*N[0];});
  return [Math.min.apply(null,T),Math.max.apply(null,T),T.reduce(function(a,b){return a+b;},0)/T.length];
}
/* straight in from the middle of the side e: how far to the first side met, when that one faces the other way; else null */
function bimEhDeep(e,L){
  var best=null,on=null;
  L.forEach(function(s){
    var dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],ux=-e.N[0],uz=-e.N[2],D=ux*dz-uz*dx,t,k;
    if(s===e||Math.abs(D)<1e-9||s.y0>=e.C[1]||s.y1<=e.C[1])return;
    t=((s.a[0]-e.C[0])*dz-(s.a[1]-e.C[2])*dx)/D;k=((s.a[0]-e.C[0])*uz-(s.a[1]-e.C[2])*ux)/D;
    if(t>1e-4&&k>=-1e-6&&k<=1+1e-6&&(best===null||t<best)){best=t;on=s;}
  });
  return on&&on.N[0]*e.N[0]+on.N[2]*e.N[2]<-0.9999?best:null;
}
/* where they stand in this paint: g the handles there are already, R the room (bimPtRoom) */
function bimEhPlace(g,R,V,W,H){
  var o=g.ids.length===1?objById(g.ids[0]):null,L=[],out=[];
  try{L=o?bimEhSides(o):[];}catch(e){console.warn('[BIM] The sides of '+o.name+' could not be read',e);}
  L.map(function(e,i){
    var ar,l,ux,uy,a,b,k;
    /* those turned to the viewer; from straight above, all */
    if(!A3D.flat){
      a=[V.eye[0]-e.C[0],V.eye[1]-e.C[1],V.eye[2]-e.C[2]];l=Math.sqrt(a[0]*a[0]+a[2]*a[2]);
      if(l>0.12*Math.abs(a[1])&&(a[0]*e.N[0]+a[2]*e.N[2])/l<0.02)return null;
    }
    ar=bimFaceArrow({N:e.N},{C:e.C},V,W,H);
    if(!ar)return null;
    a=toScreen([e.a[0],e.C[1],e.a[1]],V,W,H);b=toScreen([e.b[0],e.C[1],e.b[1]],V,W,H);
    l=Math.sqrt((b[0]-a[0])*(b[0]-a[0])+(b[1]-a[1])*(b[1]-a[1]));
    if(!(l>=BIM_EH.least)||!isFinite(l))return null;
    a=toScreen(e.R,V,W,H);
    ux=ar.x1-ar.x0;uy=ar.y1-ar.y0;k=Math.sqrt(ux*ux+uy*uy)||1;ux/=k;uy/=k;
    return {id:o.id,side:{C:e.C.slice(),N:e.N.slice(),i:i},l:l,x:ar.x0+ux*BIM_EH.out,y:ar.y0+uy*BIM_EH.out,ax:ar.x0,ay:ar.y0,cx:a[0],cy:a[1],u:[ux,uy],along:[b[0]-a[0],b[1]-a[1]],stem:false};
  }).filter(Boolean).sort(function(a,b){return b.l-a.l;}).forEach(function(k){
    var r=BIM_EH.r+2,s=g.storeys,B=R.B,x=k.x,y=k.y,ax=k.ax,ay=k.ay,al=k.along;
    function near(q,d){return q&&(q.x-k.x)*(q.x-k.x)+(q.y-k.y)*(q.y-k.y)<d*d;}
    function clear(){
      return !(k.x-r<B.x0||k.x+r>B.x1||k.y-r<B.y0||k.y+r>B.y1||near(g.knob,BIM_SH.pick+BIM_EH.pick+2)||near(g.roof,BIM_SH.pick+BIM_EH.pick+2)||
        out.some(function(q){return near(q,2*BIM_EH.pick+4);})||(s&&bimSdMeet([k.x-r,k.y-r,2*r,2*r],[s.x,s.y,s.w,s.h])));
    }
    delete k.along;
    if(out.length>=BIM_EH.most)return;
    /* over the middle of its side; where another handle is there, a quarter along it */
    if([0,0.25,-0.25].some(function(f){k.x=x+al[0]*f;k.y=y+al[1]*f;k.ax=ax+al[0]*f;k.ay=ay+al[1]*f;return clear();}))out.push(k);
  });
  return out;
}
/* the one at (x, y): its number in L, or -1 */
function bimEhHit(L,x,y){
  var best=-1,d=BIM_EH.pick;
  (L||[]).forEach(function(k,i){var q=Math.sqrt((x-k.x)*(x-k.x)+(y-k.y)*(y-k.y));if(q<=d){d=q;best=i;}});
  return best;
}
function bimEhDraw(ctx,k,hot){
  var ux=k.u[0],uy=k.u[1],x=k.x,y=k.y,ink=hot?'#ffd479':'#4ea1ff';
  ctx.save();ctx.setLineDash([]);ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(k.ax,k.ay);ctx.lineTo(x,y);
  ctx.strokeStyle='rgba(13,17,23,0.7)';ctx.lineWidth=3;ctx.stroke();ctx.strokeStyle=ink;ctx.lineWidth=1.6;ctx.stroke();
  ctx.fillStyle=hot?'#ffd479':'#ffffff';ctx.strokeStyle='#0d1117';ctx.lineWidth=1.4;
  ctx.beginPath();ctx.arc(x,y,BIM_EH.r,0,Math.PI*2);ctx.fill();ctx.stroke();
  /* out and in */
  ctx.fillStyle='#0d1117';
  [-1,1].forEach(function(s){ctx.beginPath();ctx.moveTo(x+ux*s*5.2,y+uy*s*5.2);ctx.lineTo(x+ux*s*1.2-uy*3.2,y+uy*s*1.2+ux*3.2);ctx.lineTo(x+ux*s*1.2+uy*3.2,y+uy*s*1.2-ux*3.2);ctx.closePath();ctx.fill();});
  ctx.restore();
}
/* the side the handle k stands on, as the building is now; null when it has gone */
function bimEhOf(k){
  var o=objById(k.id),best=null,d=1e-3;
  (o?bimEhSides(o):[]).forEach(function(e){
    var x=e.C[0]-k.side.C[0],y=e.C[1]-k.side.C[1],z=e.C[2]-k.side.C[2],q=Math.sqrt(x*x+y*y+z*z);
    if(q<=d&&e.N[0]*k.side.N[0]+e.N[2]*k.side.N[2]>0.999){d=q;best=e;}
  });
  return best;
}
/* the first movement takes the side, as bimRhTake takes the roof */
function bimEhTake(d){
  var e=bimEhOf(d.roof);
  if(!e||!bimFaceTake(e.pk))return false;
  d.deep=e.deep;
  return true;
}
/* a click: the length across, typed; where no side is across, how far to move it */
function bimEhClick(rec){
  if(A3D_CLICKBOX_T)clearTimeout(A3D_CLICKBOX_T);
  setA3D_CLICKBOX_T(setTimeout(function(){
    var o=objById(rec.roof.id),e;
    setA3D_CLICKBOX_T(null);
    if(drag||!o||A3D.sel!==o.id)return;
    e=bimEhOf(rec.roof);
    if(!e)return;
    bimValueBox({x:rec.cx,y:rec.cy,label:e.deep?'Length':'Move this side by',unit:bimUnitLabel(),len:true,value:e.deep?bimDispLen(e.deep):'',
      hint:(e.deep?'From this side to the one across':'Out along the arrow; a minus pushes in')+'; Enter to apply, Esc to cancel',
      submit:function(text){
        var p=bimGizmoParseValue('len',text),t=bimEhOf(rec.roof);
        if(p.error)return p.error;
        if(!t||A3D.sel!==o.id)return 'The building has changed - choose it again';
        if(t.deep&&!(p.v[0]>0))return 'Length has to be more than nought';
        return bimPushValue(t.deep?p.v[0]-t.deep:p.v[0],rec.roof);
      }});
  },A3D_GIZ.clickWait));
}
export { bimEhClick, bimEhDraw, bimEhHit, bimEhPlace, bimEhTake };
