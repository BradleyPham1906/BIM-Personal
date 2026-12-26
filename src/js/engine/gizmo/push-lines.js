import { A3D } from '../core/state.js';
import { camVecs } from '../core/mesh-primitives.js';
import { bimLayerShown } from '../layers/layer-rules.js';
import { toScreen } from '../io/import-entry.js';
import {
  BIM_LU, bimLuDot, bimLuMoved, bimLuNext, bimLuOver, bimLuPar, bimLuShow, bimLuSides, bimLuSpan
} from './line-up.js';
import { bimLuNear, bimLuRead, bimLuRec, bimLuSetup } from './line-up-run.js';
import { A3D_OSNAP } from '../drawing/object-snaps.js';
import { bimObjectVisibleOnLevel } from '../views/saved-views.js';
import { bimCsInset } from '../ui/clean-screen.js';
import { cvH, cvW } from '../ui/canvas-size.js';

/* push-lines.js -- V382 (docs/work-orders/v382/SPEC.md): a side of a building that is pushed is pulled into line with what is near it, and to an equal
   gap, as a building that is slid is (V379). The side is one line that goes one way, square to itself. What it lines up with is read by line-up-run.js,
   and drawn by it. px how near it is pulled from, weak for the map's and for all but the nearest three of the project's: heights.js' numbers, measured
   in docs/research/experiments/giraffe-snaptrude/e09-side-feel.txt. */
var BIM_PL={px:6,weak:3,near:3,flat:0.01};
/* the side in plan, from its corners [x,y,z] and the way it faces N: null when it is not upright, or is curved */
function bimPlSide(P,N){
  var n=[N[0],N[2]],l=Math.sqrt(bimLuDot(n,n)),u,Q,C,T,c,ends,ys;
  if(Math.abs(N[1])>0.001||!(l>0.9)||P.length<3)return null;
  n=[n[0]/l,n[1]/l];u=[-n[1],n[0]];
  Q=P.map(function(p){return [p[0],p[2]];});C=bimLuSpan(Q,n);T=bimLuSpan(Q,u);
  if(!(C[1]-C[0]<BIM_PL.flat)||!(T[1]-T[0]>0.01))return null;
  c=(C[0]+C[1])/2;ends=T.map(function(t){return [u[0]*t+n[0]*c,u[1]*t+n[1]*c];});ys=P.map(function(p){return p[1];});
  return {n:n,u:u,c:c,M:{id:'',L:[{a:ends[0],b:ends[1],u:u,o:n,len:T[1]-T[0]}],P:ends,mid:null,way:u,round:false,arc:false,line:false,
    y0:Math.min.apply(null,ys),y1:Math.max.apply(null,ys)}};
}
/* the building's own other sides that face the same way: the wings of an L come level */
function bimPlOwn(X,S){
  var Y=bimLuMoved(X,[0,0]);
  Y.L=X.L.filter(function(l){return l.o&&bimLuPar(l.u,S.u)&&bimLuDot(l.o,S.n)>0&&Math.abs(bimLuDot(l.a,S.n)-S.c)>BIM_PL.flat;});
  Y.mid=null;Y.round=false;Y.arc=false;Y.own=true;
  return Y.L.length?Y:null;
}
/* what the side covers as it goes out by v, as a building at its height; null when it goes in */
function bimPlSwept(S,v){
  var a=S.M.P[0],b=S.M.P[1],d=[S.n[0]*v,S.n[1]*v],R;
  if(!(v>0))return null;
  R=[a,b,[b[0]+d[0],b[1]+d[1]],[a[0]+d[0],a[1]+d[1]]];
  return {R:[R],line:false,y0:S.M.y0,y1:S.M.y1,box:[0,1,2,3].map(function(i){return Math[i<2?'min':'max'].apply(null,R.map(function(p){return p[i%2];}));})};
}
/* the gaps the side at M could make equal: the one before it with the next one on, or with the one behind the building, which stays (back) */
function bimPlGaps(S,M,T,near,back){
  var P=bimLuNext(M,T,S.u,S.n),C=[],d,A,B;
  if(!P)return C;
  if(back&&back.g.d>=BIM_LU.least)C.push({m:S.n,r:P.g.d-back.g.d,k:'gap',y:P.y,map:P.y.map&&back.y.map,B:[back.g,P.g]});
  A=bimLuNext(P.y,near(P.y),S.u,S.n);d=A&&A.g.d;B=[P.g];
  if(!A||d<BIM_LU.least)return C;
  while(A&&B.length<BIM_LU.bars&&Math.abs(A.g.d-d)<0.01){B.push(A.g);A=bimLuNext(A.y,near(A.y),S.u,S.n);}
  C.push({m:S.n,r:P.g.d-d,k:'gap',y:P.y,map:P.y.map,B:B});
  return C;
}
/* C the pulls on a side that has gone v, n the way it faces, ppm the pixels a metre, T what is near, the nearest first: {d how far to go, s how far off
   it was} or null. Never further than it was pushed, past what it can go, nor where ok(d,c) says no */
function bimPlPick(C,n,v,ppm,lo,hi,T,ok){
  var far=Math.abs(v)*ppm,L=[],i;
  C.forEach(function(c){
    var d=v+c.r*(bimLuDot(c.m,n)<0?-1:1),p=Math.abs(c.r)*ppm,i=T.indexOf(c.y);
    if(p>Math.min(far,c.map||i>=BIM_PL.near?BIM_PL.weak:BIM_PL.px)||Math.abs(d)<1e-6||d<lo-1e-9||d>hi+1e-9)return;
    L.push({d:d,s:p+Math.max(0,i)*0.15+(c.map?1:0)+(c.k==='gap'?0.5:0),c:c});
  });
  L.sort(function(p,q){return p.s-q.s;});
  for(i=0;i<L.length;i++)if(ok(L[i].d,L[i].c))return L[i];
  return null;
}
/* ---- the model ---- */
/* when a push begins: cur the face held {o, f, region}, more the ids of what moves with it. Null for a side that lines up with nothing */
function bimPlSetup(cur,more){
  var o=cur.o,P=[],S,K,X,r,ids=[o.id].concat(more||[]),b;
  if(cur.f.kind==='sketch'||Math.abs(cur.f.N[1])>0.001)return null;
  cur.region.polys.forEach(function(p){P=P.concat(p);});
  S=bimPlSide(P,cur.f.N);r=S&&bimLuRec(o);
  if(!r)return null;
  K=bimLuSetup([o.id],A3D.objs.filter(function(x){return ids.indexOf(x.id)<0&&bimLayerShown(x)&&bimObjectVisibleOnLevel(x);}));
  X=o.bim&&o.bim.centerline?null:K?K.me:bimLuRead(o);   /* a wall is its line: it has no sides of its own */
  if(X){X.id='';X.box=r.box;}
  b=r.box;
  return {S:S,X:X,own:X&&bimPlOwn(X,S),K:K||{rec:[]},box:b,mid:[(b[0]+b[2])/2,(b[1]+b[3])/2],T:null,back:undefined};
}
/* what is near the building as it stood, that is seen; not an old building of the map that it stands in */
function bimPlNear(Q){
  var V,W,H,n=0,y;
  if(Q.T)return Q.T;
  V=camVecs(A3D.cam);W=cvW();H=cvH();y=Q.S.M.y0;
  Q.T=bimLuNear(Q.K,Q.box,function(r){
    var q=toScreen([Math.max(r.box[0],Math.min(r.box[2],Q.mid[0])),y,Math.max(r.box[1],Math.min(r.box[3],Q.mid[1]))],V,W,H);
    return q[2]>0.5&&q[0]>=0&&q[0]<=W-bimCsInset()&&q[1]>=0&&q[1]<=H;
  }).filter(function(t){t.was=!!Q.X&&bimLuOver(Q.X,t);return !t.map||(!t.was&&n++<BIM_LU.map);});
  Q.back=Q.X?bimLuNext(Q.X,Q.T,Q.S.u,[-Q.S.n[0],-Q.S.n[1]]):null;
  return Q.T;
}
function bimPlPulls(Q,v){
  var S=Q.S,T=bimPlNear(Q),M=bimLuMoved(S.M,[S.n[0]*v,S.n[1]*v]),C=[];
  if(A3D_OSNAP.line!==false)C=bimLuSides(M,Q.own?[Q.own].concat(T):T).filter(function(c){return bimLuPar(c.u,S.u)&&(!c.y.own||c.k==='side');});
  if(Q.X&&A3D_OSNAP.gap!==false)C=C.concat(bimPlGaps(S,M,T,function(Y){return bimLuNear(Q.K,Y.box);},Q.back));
  return C;
}
/* a side pushed by v: {d, s} or null */
function bimPlSnap(Q,v,ppm,lo,hi){
  var T=bimPlNear(Q);
  return bimPlPick(bimPlPulls(Q,v),Q.S.n,v,ppm,lo,hi,T,function(d,c){
    var W=bimPlSwept(Q.S,d);   /* never into another building; the map's do not count, but for the one it lines up with */
    return !W||!T.some(function(t){return !t.was&&(!t.map||c.y===t)&&bimLuOver(W,t);});
  });
}
/* all that agrees with where it has landed: the words, and what is drawn */
function bimPlCaught(Q,v){
  var C=bimPlPulls(Q,v),D=bimLuShow(C,C);
  D.y=Q.S.M.y0;D.c=Q.mid;
  return D;
}
window.__acad3dV382='pushlines';
export { bimPlCaught, bimPlSetup, bimPlSnap };
