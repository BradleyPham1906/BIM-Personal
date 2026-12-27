import { bimPointInPoly, bimPolyArea } from '../bim/rooms.js';
import { bimSdOut, bimSdSides } from './side-labels.js';

/* line-up.js -- V379 (docs/work-orders/v379/SPEC.md): a building slid in plan is pulled into line with a neighbour's side or its middle, and to an
   equal gap. Pure: plan points [x,z] in, pulls out. The model is read and the lines are drawn in line-up-run.js. The gaps' method is the sheet
   editor's (sheets/board-arrange.js, V174b, after Excalidraw's snapping.ts, MIT), here along a building's own directions, whatever they are.
   A shape: {L:[{a,b,u,o,len}] its straight sides (u along it; o the way out, null for a line), P its points, mid its middle or null, way the
   direction of its longest side or null, round, arc, R its outlines at the base, y0, y1 its base and top, line true for what has no inside (a lot,
   a drawn line, a grid)}. */
var BIM_LU={par:0.0088,px:8,own:10,map:5,weak:0.5,small:0.2,least:0.3,bars:4,over:0.2,full:120,low:0.3};
function bimLuDot(p,q){return p[0]*q[0]+p[1]*q[1];}
function bimLuPar(u,w){return Math.abs(u[0]*w[1]-u[1]*w[0])<BIM_LU.par;}   /* within half a degree */
function bimLuSpan(P,u){
  var lo=Infinity,hi=-Infinity;
  P.forEach(function(p){var t=bimLuDot(p,u);lo=Math.min(lo,t);hi=Math.max(hi,t);});
  return [lo,hi];
}
/* a side added; the pieces that lie on one line and face one way are one side. s: 1 or -1, which way its outline runs; 0 for a line */
function bimLuAdd(L,a,b,s){
  var d=[b[0]-a[0],b[1]-a[1]],len=Math.sqrt(bimLuDot(d,d)),u,o,m,q,T,i;
  if(!(len>1e-6))return;
  u=[d[0]/len,d[1]/len];o=s?[u[1]*s,-u[0]*s]:null;m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  for(i=0;i<L.length;i++){
    q=L[i];
    if(!bimLuPar(q.u,u)||(o&&q.o&&bimLuDot(o,q.o)<0)||Math.abs((m[0]-q.a[0])*q.u[1]-(m[1]-q.a[1])*q.u[0])>0.02)continue;
    T=bimLuSpan([q.a,q.b,a,b],q.u);d=bimLuDot(q.a,q.u);
    m=q.a;q.a=[m[0]+q.u[0]*(T[0]-d),m[1]+q.u[1]*(T[0]-d)];q.b=[m[0]+q.u[0]*(T[1]-d),m[1]+q.u[1]*(T[1]-d)];q.len+=len;
    return;
  }
  L.push({a:a,b:b,u:u,o:o,len:len});
}
/* the sides worth lining up with: the longest, none shorter than a fifth of the shape that way */
function bimLuMain(L,P,most){
  return L.filter(function(l){var T=bimLuSpan(P,l.u);return l.len>=BIM_LU.small*(T[1]-T[0]);}).sort(function(p,q){return q.len-p.len;}).slice(0,most);
}
/* the middle of a shape that nearly fills the box about it, along u; null for an L, a U or a wedge */
function bimLuMid(P,area,u){
  var n=[-u[1],u[0]],T=bimLuSpan(P,u),C=bimLuSpan(P,n),t=(T[0]+T[1])/2,c=(C[0]+C[1])/2;
  return area>=0.7*(T[1]-T[0])*(C[1]-C[0])&&area>1e-6?[u[0]*t+n[0]*c,u[1]*t+n[1]*c]:null;
}
/* a building's shape from its outlines at its base, and at its roof */
function bimLuShape(R,top){
  var X={L:[],P:[],R:R,mid:null,way:null,round:false,arc:false,line:false},A=0;
  R.concat(top||[]).forEach(function(r){
    var s=bimSdOut(r);
    A=Math.max(A,Math.abs(bimPolyArea(r)));
    X.P=X.P.concat(r);
    bimSdSides(r).forEach(function(q){if(q.arc)X.arc=true;else bimLuAdd(X.L,q.a,q.b,s);});
  });
  X.L=bimLuMain(X.L,X.P,12);
  X.round=X.arc&&!X.L.length;
  if(!X.L.length&&!X.round)return null;
  X.way=X.L.length?X.L[0].u:null;
  X.mid=bimLuMid(X.P,A,X.way||[1,0]);
  return X;
}
function bimLuMoved(X,v){
  var Y={},k;
  function m(p){return [p[0]+v[0],p[1]+v[1]];}
  for(k in X)Y[k]=X[k];
  Y.L=X.L.map(function(l){return {a:m(l.a),b:m(l.b),u:l.u,o:l.o,len:l.len,on:l.on};});
  Y.P=X.P.map(m);Y.mid=X.mid&&m(X.mid);Y.R=X.R&&X.R.map(function(r){return r.map(m);});
  return Y;
}
/* are two at one height */
function bimLuLevel(X,Y){return !(X.y0>=Y.y1-0.01||Y.y0>=X.y1-0.01);}
/* does one stand in the other, at one height, by more than e (0.2 m, so side by side does not): the middle of a side of one is inside the other,
   or two sides cross */
function bimLuOver(X,Y,e){
  var A=X.R,B=Y.R;
  e=e||BIM_LU.over;
  function each(R,f){return R.some(function(r){var s=bimSdOut(r);return r.some(function(a,i){return f(a,r[(i+1)%r.length],s);});});}
  function apart(a,b,c,d){   /* c and d on the two sides of the line through a and b */
    var u=[b[0]-a[0],b[1]-a[1]],l=Math.sqrt(bimLuDot(u,u))||1,p=(u[0]*(c[1]-a[1])-u[1]*(c[0]-a[0]))/l,q=(u[0]*(d[1]-a[1])-u[1]*(d[0]-a[0]))/l;
    return p*q<0&&Math.min(Math.abs(p),Math.abs(q))>e;
  }
  function inside(P,Q){
    return each(P,function(a,b,s){
      var u=[b[0]-a[0],b[1]-a[1]],l=Math.sqrt(bimLuDot(u,u))||1,m=[(a[0]+b[0])/2-u[1]/l*s*e,(a[1]+b[1])/2+u[0]/l*s*e];
      return Q.filter(function(q){return bimPointInPoly(m,q);}).length%2===1;
    });
  }
  if(!A||!B||X.line||Y.line||!bimLuLevel(X,Y)||X.box[0]>=Y.box[2]||Y.box[0]>=X.box[2]||X.box[1]>=Y.box[3]||Y.box[1]>=X.box[3])return false;
  return inside(A,B)||inside(B,A)||each(A,function(a,b){return each(B,function(c,d){return apart(a,b,c,d)&&apart(c,d,a,b);});});
}
/* the ways its sides run */
function bimLuWays(X){
  var U=[];
  X.L.forEach(function(l){if(!U.some(function(u){return bimLuPar(u,l.u);}))U.push(l.u);});
  return U;
}
/* the sides of X that run along u, seen square to them, along n: [{c,t0,t1,s,on}]: c how far along n it stands, t0 to t1 where it runs along u, s 1 or
   -1 the way it faces along n, 0 a line, which faces neither. A curve by its furthest point each way */
function bimLuFaces(X,u,n){
  var F=[];
  X.L.forEach(function(l){
    var T;
    if(!bimLuPar(l.u,u))return;
    T=bimLuSpan([l.a,l.b],u);
    F.push({c:(bimLuDot(l.a,n)+bimLuDot(l.b,n))/2,t0:T[0],t1:T[1],s:l.o?(bimLuDot(l.o,n)>0?1:-1):0,on:l.on});
  });
  if(X.round||(X.arc&&F.length))[1,-1].forEach(function(s){
    var c=bimLuSpan(X.P,[n[0]*s,n[1]*s])[1]*s,T;
    if(F.some(function(f){return f.s===s&&f.c*s>c*s-0.05;}))return;
    T=bimLuSpan(X.P.filter(function(p){return bimLuDot(p,n)*s>c*s-1e-3;}),u);
    F.push({c:c,t0:(T[0]+T[1])/2,t1:(T[0]+T[1])/2,s:s});
  });
  return F;
}
/* do two sides lie over against each other: by a tenth of the shorter one at least */
function bimLuFacing(f,g){
  var over=Math.min(f.t1,g.t1)-Math.max(f.t0,g.t0);
  return over>=0&&over>=0.1*Math.min(f.t1-f.t0,g.t1-g.t0);
}
/* ---- gaps ---- */
/* how far it is from X to Y going n, where a side of one faces a side of the other: {d, a, b, u, w} the length, its two ends, and how far (w) along
   the sides (u) the two still face; null when they do not */
function bimLuGap(X,Y,u,n){
  var best=null,G;
  if(!bimLuLevel(X,Y))return null;
  G=bimLuFaces(Y,u,n).filter(function(g){return g.s<=0;});
  if(G.length)bimLuFaces(X,u,n).forEach(function(f){
    if(f.s>=0)G.forEach(function(g){
      var d=g.c-f.c,t0=Math.max(f.t0,g.t0),t1=Math.min(f.t1,g.t1),t=(t0+t1)/2;
      if(d<-0.005||(best&&d>=best.d)||!bimLuFacing(f,g))return;
      best={d:Math.max(0,d),a:[u[0]*t+n[0]*f.c,u[1]*t+n[1]*f.c],b:[u[0]*t+n[0]*g.c,u[1]*t+n[1]*g.c],u:u,w:(t1-t0)/2};
    });
  });
  return best;
}
/* the nearest of T that way: {y, g} */
function bimLuNext(X,T,u,n){
  var best=null;
  T.forEach(function(Y){
    var g=Y.line||Y.id===X.id?null:bimLuGap(X,Y,u,n);
    if(g&&(!best||g.d<best.g.d))best={y:Y,g:g};
  });
  return best;
}
/* the gaps M could make equal: near(Y) the shapes about Y. More bars when the row goes on at the same gap */
function bimLuGaps(M,T,near){
  var U=[],C=[];
  if(M.line)return C;
  (M.round?T:[M]).forEach(function(X){
    if(!X.line)bimLuWays(X).forEach(function(w){if(U.length<3&&!U.some(function(u){return bimLuPar(u,w);}))U.push(w);});
  });
  U.forEach(function(u){
    var n=[-u[1],u[0]],b=[u[1],-u[0]],P=bimLuNext(M,T,u,n),Q=bimLuNext(M,T,u,b);
    if(P&&Q&&P.g.d+Q.g.d>=2*BIM_LU.least)C.push({m:n,r:(P.g.d-Q.g.d)/2,k:'gap',map:P.y.map&&Q.y.map,w:0.5,B:[Q.g,P.g]});
    [[P,n,1],[Q,b,-1]].forEach(function(e){
      var B=e[0],A=B&&bimLuNext(B.y,near(B.y),u,e[1]),d=A&&A.g.d,L=B&&[B.g];
      if(!A||d<BIM_LU.least)return;
      while(A&&L.length<BIM_LU.bars&&Math.abs(A.g.d-d)<0.01){L.push(A.g);A=bimLuNext(A.y,near(A.y),u,e[1]);}
      C.push({m:n,r:e[2]*(B.g.d-d),k:'gap',map:B.y.map,w:0.5,B:L});
    });
  });
  return C;
}
/* ---- lines ---- */
/* the sides and the middles M could be brought into line with: a side with one that faces the same way, or against one that faces it (it touches
   that one when the two are at one height). The map's
   buildings by their sides only. c, t and q: where the line stands, and what of it each of the two takes up */
function bimLuSides(M,T){
  var C=[];
  T.forEach(function(Y,i){
    var w=i*0.15+(Y.map?1:0),u;
    bimLuWays(Y.L.length?Y:M).forEach(function(u){
      var n=[-u[1],u[0]],F=bimLuFaces(M,u,n);
      if(F.length)bimLuFaces(Y,u,n).forEach(function(l){
        F.forEach(function(f){
          var over=bimLuFacing(f,l),face=f.s*l.s<0;
          if(!face||over)C.push({m:n,r:l.c-f.c,w:w,y:Y,map:Y.map,k:!over?'side':l.on||(face&&bimLuLevel(M,Y)?'touch':'side'),u:u,c:l.c,t:[f.t0,f.t1],q:[l.t0,l.t1],line:Y.line});
        });
      });
    });
    u=Y.way||M.way||[1,0];
    if(Y.map||!M.mid||!Y.mid||(M.way&&!bimLuPar(M.way,u)&&!bimLuPar([-M.way[1],M.way[0]],u)))return;
    [u,[-u[1],u[0]]].forEach(function(d){
      var n=[-d[1],d[0]],a=bimLuDot(M.mid,d),b=bimLuDot(Y.mid,d),c=bimLuDot(Y.mid,n);
      C.push({m:n,r:c-bimLuDot(M.mid,n),w:w+1.5,y:Y,k:'mid',u:d,c:c,t:[a,a],q:[b,b]});
    });
  });
  return C;
}
/* ---- which pull ---- */
/* C the pulls (m square to the line, r how far to go along m), v how far it has been dragged in plan, way the one direction it may go or null, px(d)
   how many pixels a move is there, ok(d,C) whether it may stand there. The least wins, then the least that goes another way: {d, C}, or null.
   Never further than it was dragged, and the map's half as far as the project's; in line where it stood, it is held only while it slides along: a
   third of the way it has gone. */
function bimLuPick(C,v,way,px,ok){
  var far=px(v),L=[],a=null,i,j,c,k,d;
  if(!(far>0))return null;
  C.forEach(function(c){
    var g=way?bimLuDot(way,c.m):1,d,p,most=Math.min(BIM_LU.px*(c.map?BIM_LU.weak:1),far),s;
    if(Math.abs(g)<0.26)return;
    d=way?[way[0]*c.r/g,way[1]*c.r/g]:[c.m[0]*c.r,c.m[1]*c.r];
    p=px(d);
    if(Math.abs(bimLuDot(c.m,v)+c.r)<1e-6){s=c.m[0]*v[1]-c.m[1]*v[0];most=Math.min(most,px([-c.m[1]*s,c.m[0]*s])/3);}
    if(p<=most)L.push({c:c,d:d,s:p+c.w});
  });
  L.sort(function(p,q){return p.s-q.s;});
  for(i=0;i<L.length&&!a;i++)if(ok(L[i].d,[L[i].c]))a=L[i];
  if(!a)return null;
  if(!way)for(j=0;j<L.length;j++){
    c=L[j].c;k=a.c.m[0]*c.m[1]-a.c.m[1]*c.m[0];
    if(Math.abs(k)<0.17)continue;
    d=[(a.c.r*c.m[1]-a.c.m[1]*c.r)/k,(a.c.m[0]*c.r-a.c.r*c.m[0])/k];
    if(px(d)<=1.5*BIM_LU.px&&ok(d,[a.c,c]))return {d:d,C:[a.c,c]};
  }
  return {d:a.d,C:[a.c]};
}
/* ---- what is shown ---- */
var BIM_LU_SAY={touch:'Touching',lot:'On the lot line',setback:'On the setback line',zone:'On the zoning limit',grid:'On the grid line',cline:'On the construction line',side:'In line',mid:'Centres in line',gap:'Equal gaps'};
/* C the pulls where it has landed, W those that brought it there: the lines [{a,b,k}], the bars [{a,b,d,u,w}] and the words. A middle is left out
   where a side is in line the same way */
function bimLuShow(C,W){
  var G=[],B=[],K={},say='';
  function at(p,q){return Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])<0.01;}
  C=C.filter(function(c){return Math.abs(c.r)<1e-4&&W.some(function(w){return bimLuPar(w.m,c.m);});});
  C.forEach(function(c){
    var t,q,g;
    if(c.k==='gap'){
      K.gap=true;
      c.B.forEach(function(b){if(!B.some(function(e){return (at(e.a,b.a)&&at(e.b,b.b))||(at(e.a,b.b)&&at(e.b,b.a));}))B.push(b);});
      return;
    }
    if(c.k==='mid'&&C.some(function(e){return e.k!=='mid'&&e.k!=='gap'&&bimLuPar(e.m,c.m);}))return;
    K[c.k]=true;
    if(c.k==='touch')t=[Math.max(c.t[0],c.q[0]),Math.min(c.t[1],c.q[1])];
    else if(c.line)t=[Math.min(c.t[0],c.q[1]),Math.max(c.t[1],c.q[0])];   /* a lot's line is drawn already: its own side, and on to where that starts */
    else t=[Math.min(c.t[0],c.q[0]),Math.max(c.t[1],c.q[1])];
    t=t.map(function(s){return [c.u[0]*s+c.m[0]*c.c,c.u[1]*s+c.m[1]*c.c];});
    g=G.filter(function(e){return e.k===c.k&&bimLuPar(e.u,c.u)&&Math.abs((t[0][0]-e.a[0])*e.u[1]-(t[0][1]-e.a[1])*e.u[0])<0.005;})[0];
    if(!g){G.push({a:t[0],b:t[1],k:c.k,u:c.u});return;}
    q=bimLuDot(g.a,g.u);t=bimLuSpan([g.a,g.b,t[0],t[1]],g.u);c=g.a;
    g.a=[c[0]+g.u[0]*(t[0]-q),c[1]+g.u[1]*(t[0]-q)];g.b=[c[0]+g.u[0]*(t[1]-q),c[1]+g.u[1]*(t[1]-q)];
  });
  Object.keys(BIM_LU_SAY).forEach(function(k){if(K[k])say+=say?', '+BIM_LU_SAY[k].charAt(0).toLowerCase()+BIM_LU_SAY[k].slice(1):BIM_LU_SAY[k];});
  return {say:say,G:G,B:B};
}
export {
  BIM_LU, bimLuAdd, bimLuDot, bimLuGaps, bimLuMain, bimLuMid, bimLuMoved, bimLuNext, bimLuOver, bimLuPar,
  bimLuPick, bimLuShape, bimLuShow, bimLuSides, bimLuSpan
};
