/* lot-split.js -- V397 (docs/work-orders/v397/SPEC.md): a lot split into smaller lots, the part without the app. Pure. Every lot has at least the
   width and the area asked for, and lies on a street or on a new road straight in from one; what is over is shared, so a row's lots are alike.
   A row is worked out in (s, t): s along its street, t away from it. A road's edge, its turning circle with it, is the line t = 0: moving each
   point by how far the edge is from the road's own line keeps every area, and straight cuts across s stay straight. */
var BIM_LS={turn:29.2608,dead:45.72,most:228.6,near:0.002,max:300};   /* metres. 96 ft across, past 150 ft; past 750 ft a road needs its own approval: the fire code's Appendix D */
function bimLsSum(R){var a=0,i,q;for(i=0;i<R.length;i++){q=R[(i+1)%R.length];a+=R[i][0]*q[1]-q[0]*R[i][1];}return a/2;}
function bimLsArea(L){return L.reduce(function(s,R){return s+Math.abs(bimLsSum(R));},0);}
/* the ring without points twice, points in the middle of a straight side, and spikes */
function bimLsTidy(R,e){
  var P=R.slice(),i,a,b,c,L,m=e||1e-6,go=true;
  while(go&&P.length>2){
    go=false;
    for(i=0;i<P.length;i++){
      a=P[(i+P.length-1)%P.length];b=P[i];c=P[(i+1)%P.length];
      L=Math.sqrt((c[0]-a[0])*(c[0]-a[0])+(c[1]-a[1])*(c[1]-a[1]));
      if(Math.abs(a[0]-b[0])<m&&Math.abs(a[1]-b[1])<m||L<m||Math.abs((c[0]-a[0])*(b[1]-a[1])-(c[1]-a[1])*(b[0]-a[0]))/L<m){P.splice(i,1);go=true;break;}
    }
  }
  return P;
}
/* the simple ring R cut by the line where coordinate k is c: {a: the pieces above it, b: those below}. With a corner on the line, each
   side is cut a hair away from it: two pieces that only touch there stay two */
function bimLsCut(R,k,c){
  if(R.some(function(p){return Math.abs(p[k]-c)<1e-6;}))return {a:bimLsCut1(R,k,c+2e-6).a,b:bimLsCut1(R,k,c-2e-6).b};
  return bimLsCut1(R,k,c);
}
function bimLsCut1(R,k,c){
  var n=R.length,X=[],at={},j=1-k,out={a:[],b:[]},S=R.map(function(p){return p[k]-c;});
  R.forEach(function(p,i){
    var q=R[(i+1)%n],x=S[i],y=S[(i+1)%n],t,z=[0,0];
    if((x>=0)===(y>=0))return;
    t=x/(x-y);z[k]=c;z[j]=p[j]+(q[j]-p[j])*t;
    at[i]={i:i,up:y>=0,p:z};X.push(at[i]);
  });
  if(!X.length){out[S.some(function(v){return v>0;})?'a':'b'].push(R);return out;}
  X.sort(function(x,y){return x.p[j]-y.p[j];});
  X.forEach(function(x,i){   /* two at one point: the inside of the line runs from one way to the other */
    var y=X[i+1],z=X[i+2];
    if(i%2===0&&y&&z&&x.up===y.up){X[i+1]=z;X[i+2]=y;}
  });
  X.forEach(function(x,i){x.k=i;});
  X.forEach(function(x0){
    var P=[],x=x0,g=0,i;
    while(x&&!x.used&&g++<X.length+1){
      x.used=true;P.push(x.p);i=x.i;
      do{i=(i+1)%n;P.push(R[i]);}while(!at[i]);
      P.push(at[i].p);x=X[at[i].k^1];
    }
    P=bimLsTidy(P,1e-6);
    if(P.length>2&&Math.abs(bimLsSum(P))>1e-4)out[x0.up?'a':'b'].push(P);
  });
  return out;
}
function bimLsCutAll(L,k,c){
  var o={a:[],b:[]};
  L.forEach(function(R){var x=bimLsCut(R,k,c);o.a=o.a.concat(x.a);o.b=o.b.concat(x.b);});
  return o;
}
/* the land of L up to s, as a function of s: its cross-section is straight between two corners */
function bimLsProfile(L){
  var B=[],C=[0];
  L.forEach(function(R){R.forEach(function(p){B.push(p[0]);});});
  B=B.sort(function(a,b){return a-b;}).filter(function(x,i,A){return !i||x-A[i-1]>1e-7;});
  function wide(s){
    return L.reduce(function(w,R){
      var X=[],i;
      R.forEach(function(p,j){var q=R[(j+1)%R.length];if((p[0]<s)!==(q[0]<s))X.push(p[1]+(q[1]-p[1])*(s-p[0])/(q[0]-p[0]));});
      X.sort(function(a,b){return a-b;});
      for(i=0;i+1<X.length;i+=2)w+=X[i+1]-X[i];
      return w;
    },0);
  }
  var W=B.slice(1).map(function(b,i){var a=B[i],x=wide(a+(b-a)/4),y=wide(a+(b-a)*3/4),g=(y-x)*2;return [x-g/4,g];});   /* at its start, and how much it grows */
  W.forEach(function(w,i){C.push(C[i]+(B[i+1]-B[i])*(w[0]+w[1]/2));});
  function cum(s){
    var i=0,d;
    if(!(s>B[0]))return 0;
    if(s>=B[B.length-1])return C[C.length-1];
    while(B[i+1]<=s)i++;
    d=B[i+1]-B[i];
    return C[i]+(s-B[i])*(W[i][0]+W[i][1]*(s-B[i])/d/2);
  }
  return {cum:cum,all:C[C.length-1],at:function(v){
    var a=B[0],b=B[B.length-1],i,m;
    for(i=0;i<50;i++){m=(a+b)/2;if(cum(m)<v)a=m;else b=m;}
    return (a+b)/2;
  }};
}
/* where a row is cut: as many lots as have width w and area a; null when not even one does */
function bimLsCuts(row,o){
  var P=bimLsProfile(row.rings),len=row.hi-row.lo,n=Math.min(BIM_LS.max,Math.floor(len/o.w+1e-6)),k=row.det||1,top,i,out;
  function widths(){var C=[],i;for(i=1;i<n;i++)C.push(row.lo+len*i/n);return C;}
  function areas(){var C=[],i;for(i=1;i<n;i++)C.push(P.at(P.all*i/n));return C;}
  function good(C){
    var i,s0,s1;
    for(i=0;i<n;i++){
      s0=i?C[i-1]:row.lo;s1=i<n-1?C[i]:row.hi;
      if(s1-s0<o.w-1e-4)return false;
      if(((i<n-1?P.cum(s1):P.all)-(i?P.cum(s0):0))*k<o.a*(1-1e-4))return false;
    }
    return true;
  }
  top=Math.min(n,Math.floor(P.all*k/o.a+1e-3));
  function most(F){
    for(n=top;n>0;n--)for(i=0;i<F.length;i++){out=F[i]();if(good(out))return out;}
    return null;
  }
  /* equal areas when they are asked for; else as many as fit, their widths equal where that can be */
  return o.even==='areas'&&most([areas])||most([widths,areas]);
}
/* ---- the streets: the sides in one line are one street ---- */
function bimLsStreets(S){
  var R=S.ring,n=R.length,g=bimLsSum(R)>0?1:-1,seen={},on={},G=[];
  var L=R.map(function(a,i){var b=R[(i+1)%n],x=b[0]-a[0],y=b[1]-a[1],l=Math.sqrt(x*x+y*y)||1;return {i:i,a:a,b:b,len:l,u:[x/l,y/l],n:[-y/l*g,x/l*g]};});
  function dot(p,q){return p[0]*q[0]+p[1]*q[1];}
  S.streets.forEach(function(i){if(L[i])on[i]=1;});
  L.filter(function(l){return on[l.i];}).sort(function(a,b){return b.len-a.len;}).forEach(function(m){
    var legs=[m],i;
    if(seen[m.i])return;
    seen[m.i]=1;
    [1,n-1].forEach(function(d){for(i=(m.i+d)%n;on[i]&&!seen[i]&&dot(L[i].u,m.u)>Math.cos(Math.PI/9);i=(i+d)%n){seen[i]=1;if(d===1)legs.push(L[i]);else legs.unshift(L[i]);}});
    /* the ways the side lines can run: square to the street, or as the lot's own sides do */
    var T=[m.n],e=[L[(legs[0].i+n-1)%n],L[(legs[legs.length-1].i+1)%n]];
    e.forEach(function(l,j){
      var d=j?l.u:[-l.u[0],-l.u[1]];
      if(!on[l.i]&&l.len>1&&dot(d,m.n)>Math.cos(Math.PI/6)&&!T.some(function(t){return dot(t,d)>Math.cos(Math.PI/180);}))T.push(d);
    });
    G.push({m:m,u:m.u,n:m.n,legs:legs,ways:T});
  });
  return G;
}
function bimLsOn(p,q,legs){
  /* a side of a lot can run over a bend in the street too slight to keep a corner: both its ends and its middle are on it */
  return [p,q,[(p[0]+q[0])/2,(p[1]+q[1])/2]].every(function(x){
    return legs.some(function(l){var a=(x[0]-l.a[0])*l.u[0]+(x[1]-l.a[1])*l.u[1],d=(x[0]-l.a[0])*l.n[0]+(x[1]-l.a[1])*l.n[1];return Math.abs(d)<BIM_LS.near&&a>-BIM_LS.near&&a<l.len+BIM_LS.near;});
  });
}
/* the lots along one street, their sides running along d, out of the pieces L of the land */
function bimLsRow(g,d,L){
  var o=g.m.a,u=g.u,k=u[0]*d[1]-u[1]*d[0],s=[];
  function to(p){var x=p[0]-o[0],y=p[1]-o[1];return [(x*d[1]-y*d[0])/k,(u[0]*y-u[1]*x)/k];}
  function back(p){return [o[0]+u[0]*p[0]+d[0]*p[1],o[1]+u[1]*p[0]+d[1]*p[1]];}
  g.legs.forEach(function(l){s.push(to(l.a)[0],to(l.b)[0]);});
  return {rings:L.map(function(R){return R.map(to);}),lo:Math.min.apply(null,s),hi:Math.max.apply(null,s),det:Math.abs(k),
    back:function(R){return R.map(back);},
    face:function(p,q){return bimLsOn(p,q,g.legs);}};
}
/* ---- a road straight in ---- */
/* where the line u = x crosses R, going in: [[v in, side, v out, side], ...] */
function bimLsRay(R,x){
  var X=[],out=[],i;
  R.forEach(function(p,j){var q=R[(j+1)%R.length];if((p[0]<x)!==(q[0]<x))X.push([p[1]+(q[1]-p[1])*(x-p[0])/(q[0]-p[0]),j]);});
  X.sort(function(a,b){return a[0]-b[0];});
  for(i=0;i+1<X.length;i+=2)out.push([X[i][0],X[i][1],X[i+1][0],X[i+1][1]]);
  return out;
}
/* a road h wide on each side in w (0: none on that side) of u = x: {edge(v), at: where its edge bends, a, z, len, dead, round}; null when it cannot be */
function bimLsRoad(R,on,x,h,sides,S){
  var one=sides.length===1,mid=one?x+sides[0]*h/2:x,r=S.turn/2,cx=one?r:0,E,q,i,u,I,vc=Infinity,P,z;
  function first(at){return bimLsRay(R,at).filter(function(k){return on[k[1]];})[0];}
  E=first(mid);
  if(!E||!sides.every(function(d){var e=first(x+d*h*0.99);return e&&e[2]>E[0];})||one&&!first(x+sides[0]*h*0.01))return null;
  z={a:E[0],z:E[2],len:E[2]-E[0],dead:!on[E[3]],round:false,at:[],edge:function(){return h;}};
  if(!z.dead||z.len<=S.dead||!(r>h/(one?2:1)))return z;
  for(i=-8;i<=8;i++){
    u=x+(one?sides[0]*r:0)+r*0.999*i/8;
    I=bimLsRay(R,u).filter(function(k){return k[2]>E[0]+h&&k[0]<E[2];})[0];
    if(!I)return null;
    vc=Math.min(vc,I[2]-Math.sqrt(Math.max(0,r*r-(r*i/8)*(r*i/8))));
  }
  q=one?r:Math.sqrt(r*r-h*h);
  if(vc-r<E[0]+h)return null;
  P=[[vc-q,h]];
  for(i=one?-8:-Math.floor(8*Math.asin(q/r)/(Math.PI/2)-1e-9);i<=8;i++){u=Math.sin(i*Math.PI/16);P.push([vc+r*u,Math.max(P.length<2&&!one?h:0,cx+Math.sqrt(Math.max(0,r*r*(1-u*u))))]);}
  P.push([vc+r+0.001,0]);
  P=P.filter(function(p,j){return !j||p[0]>P[j-1][0]+1e-9;});
  z.z=vc+r;z.len=vc+r-E[0];z.round=true;z.at=P.map(function(p){return p[0];});
  z.edge=function(v){
    var j;
    if(v<=P[0][0])return h;
    for(j=1;j<P.length;j++)if(v<=P[j][0])return P[j-1][1]+(P[j][1]-P[j-1][1])*(v-P[j-1][0])/(P[j][0]-P[j-1][0]);
    return 0;
  };
  return z;
}
/* the ring with a corner wherever a side passes one of the values B of its coordinate k */
function bimLsBend(R,k,B){
  var out=[];
  R.forEach(function(p,i){
    var q=R[(i+1)%R.length],X;
    out.push(p);
    X=B.filter(function(b){return (p[k]<b-1e-9&&q[k]>b+1e-9)||(p[k]>b+1e-9&&q[k]<b-1e-9);}).map(function(b){return (b-p[k])/(q[k]-p[k]);}).sort(function(a,b){return a-b;});
    X.forEach(function(t){out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);});
  });
  return out;
}
/* roads straight in from the street g, their lots on both sides; lone: one more road along the lot's own side, with lots on one side of it */
function bimLsComb(g,d,k,lone,S,legs){
  var o=g.m.a,U=[d[1],-d[0]],R=S.ring.map(function(p){var x=p[0]-o[0],y=p[1]-o[1];return [x*U[0]+y*U[1],x*d[0]+y*d[1]];}),on={},x0=Infinity,x1=-Infinity,m=lone?1:0,D,B=[],x,out={rows:[],roads:[]};
  function back(P){return P.map(function(p){return [o[0]+U[0]*p[0]+d[0]*p[1],o[1]+U[1]*p[0]+d[1]*p[1]];});}
  g.legs.forEach(function(l){on[l.i]=1;});
  legs.forEach(function(l){if(l.u[0]*g.u[0]+l.u[1]*g.u[1]<-0.8)on[l.i]=1;});   /* a street behind: the road can run through */
  R.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);});
  D=(x1-x0-(k+m)*S.road)/(2*k+m);
  if(D<S.w)return null;
  x=x0;
  if(lone===1){B.push([x,x+S.road+D,x,S.road,[1]]);x+=S.road+D;}
  while(k--){B.push([x,x+2*D+S.road,x+D+S.road/2,S.road/2,[1,-1]]);x+=2*D+S.road;}
  if(lone===-1)B.push([x,x+S.road+D,x+S.road+D,S.road,[-1]]);
  B.forEach(function(b){
    var z=bimLsRoad(R,on,b[2],b[3],b[4],S),L,area=0,P=[];
    if(!z)return;
    L=bimLsCutAll(bimLsCutAll([R],0,b[0]).a,0,b[1]).b;
    b[4].forEach(function(e){
      var c=b[4].length>1?bimLsCutAll(L,0,b[2])[e>0?'a':'b']:L,I=bimLsRay(R,b[2]+e*b[3]).filter(function(i){return i[2]>z.a+0.01&&i[0]<z.z;})[0],W;
      function un(Q){return back(bimLsTidy(bimLsBend(Q,0,z.at).map(function(p){return [b[2]+e*(p[1]+z.edge(p[0])),p[0]];}),1e-6));}
      if(!I)return;
      c=c.map(function(Q){return bimLsBend(Q,1,z.at).map(function(p){return [p[1],e*(p[0]-b[2])-z.edge(p[1])];});});
      W=bimLsCutAll(c,1,0);
      out.rows.push({rings:W.a,lo:I[0],hi:Math.min(I[2],z.z),back:un,face:function(p,q){
        var a=(p[0]+q[0])/2-o[0],y=(p[1]+q[1])/2-o[1],v=a*d[0]+y*d[1];
        return Math.abs(e*(a*U[0]+y*U[1]-b[2])-z.edge(v))<BIM_LS.near&&v>I[0]-0.01&&v<z.z+0.01&&Math.abs((q[0]-p[0])*d[0]+(q[1]-p[1])*d[1])>1e-4;
      }});
      W=bimLsCutAll(W.b,0,z.z+0.002).b;
      z.at.forEach(function(s){var y=bimLsCutAll(W,0,s);P=P.concat(y.b);W=y.a;});
      P.concat(W).forEach(function(Q){
        if(Q.every(function(p){return p[0]>I[2]+0.01;}))return;
        area+=Math.abs(bimLsSum(Q));out.roads.push(un(Q));
      });
      P=[];
    });
    out.ways=(out.ways||0)+1;out.area=(out.area||0)+area;out.len=Math.max(out.len||0,z.len);out.round=out.round||z.round;out.dead=out.dead||z.dead;
  });
  return out.ways?out:null;
}
/* ---- the whole lot ---- */
/* S {ring, streets: [sides], w, a, road, turn, dead, even: 'widths' or 'areas', none: no new road}. {lots: [{ring, area, front: [is each side
   on a street or a road]}], roads: [rings], ways, area (the roads'), len, round, dead, left (land in no lot), plain (how many lots without a road)} or null */
function bimLsPlan(S){
  var G=bimLsStreets(S),legs=[].concat.apply([],G.map(function(g){return g.legs;})),all=Math.abs(bimLsSum(S.ring)),C=[],best,one,most,plain;
  function add(c){
    if(!c)return;
    c.cuts=c.rows.map(function(r){
      r.rings=r.rings.filter(function(R){var Q=r.back(R);return Q.some(function(p,i){return r.face(p,Q[(i+1)%Q.length]);});});
      return r.rings.length&&r.hi>r.lo?bimLsCuts(r,S):null;
    });
    c.n=c.cuts.reduce(function(n,x){return n+(x?x.length+1:0);},0);
    c.area=c.area||0;c.ways=c.ways||0;c.i=C.length;
    if(c.n)C.push(c);
  }
  G.forEach(function(g,i){
    g.ways.forEach(function(d){
      var k,m,c;
      add({rows:[bimLsRow(g,d,[S.ring])],roads:[]});
      /* streets on both sides: two rows, back to back */
      G.slice(i+1).forEach(function(h){
        var f,v,X;
        if(g.n[0]*h.n[0]+g.n[1]*h.n[1]>-0.85)return;
        f=function(p){return [(p[0]-g.m.a[0])*g.u[0]+(p[1]-g.m.a[1])*g.u[1],(p[0]-g.m.a[0])*g.n[0]+(p[1]-g.m.a[1])*g.n[1]];};
        v=(f(h.m.a)[1]+f(h.m.b)[1])/4;X=bimLsCut(S.ring.map(f),1,v);
        function un(R){return R.map(function(p){return [g.m.a[0]+g.u[0]*p[0]+g.n[0]*p[1],g.m.a[1]+g.u[1]*p[0]+g.n[1]*p[1]];});}
        h.ways.forEach(function(e){add({rows:[bimLsRow(g,d,X.b.map(un)),bimLsRow(h,e,X.a.map(un))],roads:[]});});
      });
      if(S.none)return;
      for(k=0;k<40;k++){
        for(m=k?0:1,c=false;m<3;m++)if(k+(m?1:0)>0){var x=bimLsComb(g,d,k,[0,1,-1][m],S,legs);if(x)c=true;add(x);}
        if(!c&&k>1)break;
      }
    });
  });
  C.sort(function(a,b){return b.n-a.n||a.area-b.area||a.i-b.i;});
  /* the most lots, then the least road, among those with a road or without one; ok: is it good enough */
  function pick(road,ok){
    var best=null;
    C.some(function(c){
      var N;
      if(!c.ways===road||!ok(c.n,(all-c.area)/c.n,c.area*0.9))return false;
      if(best&&c.n<best.lots.length)return true;
      N=bimLsMake(c,S,legs,all);
      if(!N.lots.length||!ok(N.lots.length,(all-N.area-N.left)/N.lots.length,N.area))return false;
      if(!best||N.lots.length>best.lots.length||N.lots.length===best.lots.length&&(N.area<best.area-0.01||Math.abs(N.area-best.area)<=0.01&&N.left<best.left-0.01))best=N;
      return false;
    });
    return best;
  }
  one=pick(false,function(){return true;});plain=one?one.lots.length:0;
  /* a road is worth it when the lots it adds hold more land than it takes; S.most: whenever it adds one */
  most=pick(true,function(n){return n>plain;});
  best=(S.most?most:most&&pick(true,function(n,a,road){return (n-plain)*a>=road;}))||one;
  if(!best)return null;
  best.plain=plain;
  best.more=most&&most.lots.length>best.lots.length?{n:most.lots.length,ways:most.ways,area:most.area}:null;
  return best;
}
/* the rings of the plan c */
function bimLsMake(c,S,legs,all){
  var lots=[],got=0,mm=function(p){return [Math.round(p[0]*1000)/1000,Math.round(p[1]*1000)/1000];};
  c.rows.forEach(function(r,i){
    var rest=r.rings,cuts=c.cuts[i];
    if(!cuts)return;
    cuts.concat([null]).forEach(function(s){
      var x=s===null?{a:[],b:rest}:bimLsCutAll(rest,0,s),top=null;
      rest=x.a;
      x.b.forEach(function(Q){
        var P=bimLsTidy(r.back(Q),0.0005),w=0,f,a=Math.abs(bimLsSum(P));
        f=P.map(function(p,j){var q=P[(j+1)%P.length],y=r.face(p,q);if(y)w+=Math.sqrt((p[0]-q[0])*(p[0]-q[0])+(p[1]-q[1])*(p[1]-q[1]));return y||bimLsOn(p,q,legs);});
        if(w>=S.w*0.8&&a>=S.a*0.999&&(!top||a>top.area))top={ring:P,area:a,front:f};
      });
      if(top)lots.push(top);
    });
  });
  lots.forEach(function(l){got+=l.area;l.ring=l.ring.map(mm);});
  return {lots:lots,roads:c.roads.map(function(R){return R.map(mm);}),ways:c.ways,area:c.area,len:c.len||0,round:!!c.round,dead:!!c.dead,left:Math.max(0,all-got-c.area)};
}
/* ---- words and numbers ---- */
/* each side's setback, z {front, side, rear}: a side on a street or road is a front, the one facing it across the lot a rear */
function bimLsBacks(l,z){
  var R=l.ring,n=R.length,g=bimLsSum(R)>0?1:-1,N,m=-1;
  N=R.map(function(a,i){var b=R[(i+1)%n],x=b[0]-a[0],y=b[1]-a[1],L=Math.sqrt(x*x+y*y)||1;if(l.front[i]&&(m<0||L>N0(m)))m=i;return [-y/L*g,x/L*g];});
  function N0(i){var a=R[i],b=R[(i+1)%n];return Math.sqrt((a[0]-b[0])*(a[0]-b[0])+(a[1]-b[1])*(a[1]-b[1]));}
  return R.map(function(a,i){
    var k=l.front[i]?'front':m>=0&&N[i][0]*N[m][0]+N[i][1]*N[m][1]<-0.7?'rear':'side';
    return +(z&&z[k])||0;
  });
}
/* a point inside the ring, in the middle of its widest part */
function bimLsMid(R){
  var a=0,x=0,y=0,q,I,ys=R.map(function(p){return p[1];});
  R.forEach(function(p,i){var b=R[(i+1)%R.length],c=p[0]*b[1]-b[0]*p[1];a+=c;x+=(p[0]+b[0])*c;y+=(p[1]+b[1])*c;});
  q=Math.abs(a)>1e-9?[x/(3*a),y/(3*a)]:R[0];
  I=bimLsRay(R.map(function(p){return [p[1],p[0]];}),q[1]);
  if(!I.length)I=bimLsRay(R.map(function(p){return [p[1],p[0]];}),(Math.min.apply(null,ys)+Math.max.apply(null,ys))/2);
  if(I.some(function(k){return q[0]>k[0]&&q[0]<k[2];}))return q;
  I.sort(function(k,l){return (l[2]-l[0])-(k[2]-k[0]);});
  return I.length?[(I[0][0]+I[0][2])/2,q[1]]:q;
}
export { BIM_LS, bimLsBacks, bimLsMid, bimLsPlan };
