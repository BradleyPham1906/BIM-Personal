/* parking-lot.js -- V396 (docs/work-orders/v396/SPEC.md): parking on the lot round the buildings, the part without the app. Pure.
   CivilCraft's own engine (runtime/civilcraft-app, parking.js: rows, islands, accessible spaces) lays the rows out; it does not say whether
   a car can get to them. This file adds that: a drive across the rows, the way in from the street, only the rows a car can reach,
   and no more of them than are needed. A plan is worked out in a frame turned so the rows run along u. */
var BIM_PK={clear:1.5,edge:1.5,step:0.25,island:1.8,run:10};
/* a space, its aisle and a drive, in metres. United States: 9 by 18 ft on a 24 ft aisle, usual sizes and no rule; elsewhere S, the registry's */
function bimPkSizes(us,S){return us?{w:2.7432,l:5.4864,aisle:7.3152,drive:6.096,edge:1.524}:{w:S.width,l:S.length,aisle:S.aisle90,drive:5.5,edge:BIM_PK.edge};}
/* spaces asked for: a home, and for each 100 m2 of other floor; g: those in the design's own garages. {all, lot} */
function bimPkNeed(homes,other,park,per,g){
  var all=Math.max(0,Math.ceil((homes||0)*(park||0)+(other||0)/100*(per||0)-1e-9));
  return {all:all,lot:Math.max(0,all-(g||0))};
}
function bimPkTo(p,F){return [p[0]*F.c+p[1]*F.s,p[1]*F.c-p[0]*F.s];}
function bimPkAt(p,F){return [p[0]*F.c-p[1]*F.s,p[0]*F.s+p[1]*F.c];}
function bimPkBox(u0,u1,v0,v1){return [[u0,v0],[u1,v0],[u1,v1],[u0,v1]];}
function bimPkSum(P){var a=0,i,q;for(i=0;i<P.length;i++){q=P[(i+1)%P.length];a+=P[i][0]*q[1]-q[0]*P[i][1];}return a/2;}
/* P inside the convex Q */
function bimPkClip(P,Q){
  var s=bimPkSum(Q)<0?-1:1,out=P,i;
  function cut(R,a,b){
    var o=[];
    function side(p){return s*((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]));}
    R.forEach(function(p,j){
      var q=R[(j+1)%R.length],x=side(p),y=side(q),t;
      if(x>=0)o.push(p);
      if((x>0&&y<0)||(x<0&&y>0)){t=x/(x-y);o.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}
    });
    return o;
  }
  for(i=0;i<Q.length&&out.length;i++)out=cut(out,Q[i],Q[(i+1)%Q.length]);
  return out;
}
/* a building and the ground kept clear round it: one outline when it has no sharp corner and none that goes in, else its own and a strip along each side */
function bimPkGrow(P,d){
  var out=[P],s=bimPkSum(P)<0?-1:1,M=P.map(function(p,i){
    var a=P[(i+P.length-1)%P.length],b=P[(i+1)%P.length],x=p[0]-a[0],y=p[1]-a[1],u=b[0]-p[0],v=b[1]-p[1],l=Math.sqrt(x*x+y*y),m=Math.sqrt(u*u+v*v),k;
    if(l<1e-6||m<1e-6)return null;
    x/=l;y/=l;u/=m;v/=m;k=1+x*u+y*v;
    return s*(x*v-y*u)<-1e-9||k<0.5?null:[p[0]+s*d*(y+v)/k,p[1]-s*d*(x+u)/k];
  });
  if(M.every(Boolean))return [M];
  P.forEach(function(a,i){
    var b=P[(i+1)%P.length],x=b[0]-a[0],y=b[1]-a[1],l=Math.sqrt(x*x+y*y);
    if(l<1e-6)return;
    x*=d/l;y*=d/l;
    out.push([[a[0]-x-y,a[1]-y+x],[b[0]+x-y,b[1]+y+x],[b[0]+x+y,b[1]+y-x],[a[0]-x+y,a[1]-y-x]]);
  });
  return out;
}
/* which ways the rows may run, and where a drive may cross them: [{deg, u}], u null for none; the likeliest first */
function bimPkTries(S){
  var D=[],out=[];
  function add(d){d=((d%180)+180)%180;if(!D.some(function(x){var e=Math.abs(x-d);return e<1||e>179;}))D.push(d);}
  function by(L){
    return L.map(function(s){var x=s[1][0]-s[0][0],y=s[1][1]-s[0][1];return {l:Math.sqrt(x*x+y*y),d:Math.atan2(y,x)*180/Math.PI};})
      .sort(function(a,b){return b.l-a.l;});
  }
  by(S.fronts).slice(0,2).concat(by(S.area.map(function(p,i){return [p,S.area[(i+1)%S.area.length]];})).slice(0,1)).forEach(function(e){add(e.d);add(e.d+90);});
  D.slice(0,4).forEach(function(d){
    var t=d*Math.PI/180,F={c:Math.cos(t),s:Math.sin(t)},A=S.area.map(function(p){return bimPkTo(p,F)[0];}),w=S.o.drive,
      lo=Math.min.apply(null,A)+0.3,hi=Math.max.apply(null,A)-0.3-w,U=[],i;
    function at(u){if(u>=lo-0.01&&u<=hi+0.01&&!U.some(function(x){return x!==null&&Math.abs(x-u)<0.5;}))U.push(u);}
    U.push(null);at(lo);at(hi);
    S.holes.forEach(function(H){var h=H.map(function(p){return bimPkTo(p,F)[0];});at(Math.min.apply(null,h)-S.clear-w);at(Math.max.apply(null,h)+S.clear);});
    U=U.slice(0,9);
    for(i=1;i<6;i++)at(lo+(hi-lo)*i/6);
    U.forEach(function(u,k){out.push({deg:d,u:u,k:k});});
  });
  return out.sort(function(a,b){return a.k-b.k;});
}
/* one plan, or null when nothing fits. lay: the engine's layout(); S: {area, holes, grown, fronts, at, clear, o}; cut: ground left out */
function bimPkTry(lay,S,T,cut){
  var t=T.deg*Math.PI/180,F={c:Math.cos(t),s:Math.sin(t)},o=S.o,w=o.drive,to=function(p){return bimPkTo(p,F);},
    A=S.area.map(to),H=S.grown.concat(cut||[]).map(function(h){return h.map(to);}),X=S.fronts.map(function(f){return f.map(to);}),B=[],L,G,V,v,run=null,R;
  function inside(P,p){var c=false,i,j;for(i=0,j=P.length-1;i<P.length;j=i++)if((P[i][1]>p[1])!==(P[j][1]>p[1])&&p[0]<(P[j][0]-P[i][0])*(p[1]-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;return c;}
  function clear(p){return !H.some(function(h){return inside(h,p);});}
  function near(p){
    return X.some(function(f){
      var x=f[1][0]-f[0][0],y=f[1][1]-f[0][1],k=Math.max(0,Math.min(1,((p[0]-f[0][0])*x+(p[1]-f[0][1])*y)/(x*x+y*y||1)));
      x=f[0][0]+x*k-p[0];y=f[0][1]+y*k-p[1];
      return x*x+y*y<0.25;
    });
  }
  /* how far from the middle of an end, going d, to the street; null when something is in the way or it is farther than most */
  function out(p,d,half,most){
    var s,q;
    for(s=0;s<=most+1e-9;s+=BIM_PK.step){
      q=[p[0]+d[0]*s,p[1]+d[1]*s];
      if(!inside(A,q))return near(q)?s:null;
      if(!clear(q)||!clear([q[0]-d[1]*half,q[1]+d[0]*half])||!clear([q[0]+d[1]*half,q[1]-d[0]*half]))return null;
    }
    return null;
  }
  if(T.u!==null){   /* the drive: the stretches of it that are on the lot and clear of the buildings */
    V=A.map(function(p){return p[1];});
    for(v=Math.min.apply(null,V);v<=Math.max.apply(null,V)+BIM_PK.step;v+=BIM_PK.step){
      if([0.02,0.25,0.5,0.75,0.98].every(function(k){var p=[T.u+w*k,v];return inside(A,p)&&clear(p);})){if(!run)run=[v,v];run[1]=v;}
      else{if(run&&run[1]-run[0]>=w)B.push(run);run=null;}
    }
    if(run&&run[1]-run[0]>=w)B.push(run);
    if(!B.length)return null;
  }
  L=lay(S.area.map(function(p){return {x:p[0],y:p[1]};}),{units:'m',region:'us',angle:90,traffic:'two',stallW:o.w,stallL:o.l,aisleW:o.aisle,orientation:T.deg,setback:o.edge,
    islandW:BIM_PK.island,maxRun:BIM_PK.run,endIslands:true,accessible:o.acc===undefined?null:o.acc,entrance:{x:S.at[0],y:S.at[1]},
    holes:S.grown.concat(cut||[],B.map(function(b){return bimPkBox(T.u,T.u+w,b[0],b[1]).map(function(p){return bimPkAt(p,F);});})).map(function(h){return h.map(function(p){return {x:p[0],y:p[1]};});})});
  if(!L.counts.total)return null;
  function box(P){
    var q=P.map(function(p){return to([p.x,p.y]);}),u=q.map(function(p){return p[0];}),z=q.map(function(p){return p[1];});
    return {u0:Math.min.apply(null,u),u1:Math.max.apply(null,u),v0:Math.min.apply(null,z),v1:Math.max.apply(null,z)};
  }
  G=L.aisles.map(function(a){var b=box(a.poly);b.n=0;b.link=[];b.in0=b.u0;b.in1=b.u1;return b;});
  function put(list,kind){
    return list.map(function(s){
      var b=box(s.poly),u=(b.u0+b.u1)/2,z=(b.v0+b.v1)/2;
      b.k=kind||s.kind;
      b.a=G.map(function(a,i){return i;}).filter(function(i){var a=G[i];return u>a.u0-0.01&&u<a.u1+0.01&&z>a.v0-o.l&&z<a.v1+o.l;})[0];
      b.up=b.a!==undefined&&z>(G[b.a].v0+G[b.a].v1)/2;
      if(!kind&&b.a!==undefined)G[b.a].n++;
      return b;
    });
  }
  R={T:T,F:F,A:A,B:B,G:G,spaces:put(L.stalls),hatch:put(L.accessAisles,'aisle'),islands:put(L.islands,'island'),need:L.counts.required,cut:cut||[]};
  /* which aisle opens on which stretch of the drive, and which end of what opens on the street */
  G.forEach(function(a,i){
    var m=(a.v0+a.v1)/2,h=(a.v1-a.v0)/2*0.9,most=2*o.w+o.edge+0.5;
    B.forEach(function(b,j){
      var gap=T.u>a.u1-0.2?T.u-a.u1:a.u0-T.u-w,right=T.u>a.u1-0.2,q=right?a.u1:a.u0,s;
      if(gap<-0.2||gap>most||a.v0<b[0]-0.3||a.v1>b[1]+0.3)return;
      for(s=0;s<gap;s+=BIM_PK.step)if(!clear([q+(right?s:-s),m])||!inside(A,[q+(right?s:-s),m]))return;
      a.link.push({b:j,right:right,to:right?T.u:T.u+w});
    });
    a.out=[[a.u0,-1],[a.u1,1]].map(function(e){var d=out([e[0],m],[e[1],0],h,most);return d===null?null:{i:i,side:e[1],d:d,l:a.u1-a.u0};}).filter(Boolean)[0]||null;
  });
  R.gate=B.map(function(b,j){
    return [[b[0],-1],[b[1],1]].map(function(e){var d=out([T.u+w/2,e[0]],[0,e[1]],w*0.4,w+1);return d===null?null:{b:j,side:e[1],d:d};}).filter(Boolean)[0]||null;
  });
  bimPkJoin(R);
  R.n=0;R.paved=0;
  G.forEach(function(a){if(a.on){R.n+=a.n;R.paved+=(a.u1-a.u0)*(a.v1-a.v0);}});
  B.forEach(function(b,j){if(R.used[j])R.paved+=w*(R.used[j][1]-R.used[j][0]);});
  return R.n?R:null;
}
/* the fewest ways in from the street that reach all a car can reach: a drive first, then the longest aisle. Marks each aisle on, and
   how much of each stretch of the drive is used. skip: {i: true}, aisles taken as if they were not there */
function bimPkJoin(R,skip){
  var no=skip||{},on={},bOn={},used=R.B.map(function(){return null;}),gates=[],L=R.gate.filter(Boolean).concat(R.G.map(function(a,i){return no[i]?null:a.out;}).filter(Boolean).sort(function(a,b){return b.l-a.l;}));
  function use(j,a,b){used[j]=used[j]?[Math.min(used[j][0],a),Math.max(used[j][1],b)]:[a,b];}
  function flood(g){
    var q=[g.b===undefined?['a',g.i]:['b',g.b]],x;
    while(q.length){
      x=q.shift();
      if(x[0]==='a'){
        if(on[x[1]]||no[x[1]])continue;
        on[x[1]]=true;
        R.G[x[1]].link.forEach(function(k){use(k.b,R.G[x[1]].v0,R.G[x[1]].v1);q.push(['b',k.b]);});
      }else{
        if(bOn[x[1]])continue;
        bOn[x[1]]=true;
        R.G.forEach(function(a,i){if(a.link.some(function(k){return k.b===x[1];}))q.push(['a',i]);});
      }
    }
  }
  L.forEach(function(g){
    if(g.b===undefined?on[g.i]:bOn[g.b])return;
    if(g.b!==undefined&&!R.G.some(function(a,i){return !no[i]&&a.link.some(function(k){return k.b===g.b;});}))return;   /* a drive to nothing */
    gates.push(g);flood(g);
  });
  gates.forEach(function(g){if(g.b!==undefined&&used[g.b])use(g.b,R.B[g.b][g.side<0?0:1],R.B[g.b][g.side<0?0:1]);});
  if(!skip){R.G.forEach(function(a,i){a.on=!!on[i];});R.used=used;R.gates=gates;}
  return Object.keys(on).length;
}
/* is plan a better than b: as many as are needed (need 0: the most), then the least paving for each */
function bimPkBetter(a,b,need){
  var x,y;
  if(!a||!b)return !!a;
  x=need?Math.min(a.n,need):a.n;y=need?Math.min(b.n,need):b.n;
  return x!==y?x>y:a.paved/a.n<b.paved/b.n-1e-6;
}
/* the ground an aisle and its spaces take, from u0 to u1, back on the lot */
function bimPkHole(R,a,l,u0,u1){return bimPkBox(u0===undefined?a.u0-0.05:u0,u1===undefined?a.u1+0.05:u1,a.v0-l+0.05,a.v1+l-0.05).map(function(p){return bimPkAt(p,R.F);});}
/* the best plan finished: what no car can reach is left out and laid again, then what is not needed, from the far end */
function bimPkFinish(lay,S,R,need){
  var k,q,L,ex,n,no,side,far,l=S.o.l,tries=0,fixed={};
  function key(a){return Math.round(a.v0)+'|'+Math.round(a.u0);}
  function off(a){var c=bimPkAt([(a.u0+a.u1)/2,(a.v0+a.v1)/2],R.F),x=c[0]-S.at[0],y=c[1]-S.at[1];return x*x+y*y;}
  /* laid again until a car reaches every row of it, so that the accessible spaces are never in one that is left out */
  function settle(r){
    var i,out;
    for(i=0;r&&i<5;i++){
      out=r.G.filter(function(x){return !x.on&&x.n;});
      if(!out.length)return r;
      r=bimPkTry(lay,S,r.T,r.cut.concat(out.map(function(x){return bimPkHole(r,x,l);})));
    }
    return null;
  }
  function again(h){q=settle(bimPkTry(lay,S,R.T,R.cut.concat(h)));return !!q;}
  R=settle(R)||R;
  if(!need)return R;
  while(R.n>need&&tries++<8){   /* whole aisles, the farthest from the building first; several at once while there is much too much */
    ex=R.n-need;n=R.G.filter(function(x){return x.on;}).length;no={};L=[];
    R.G.map(function(x,i){return {x:x,i:i,d:off(x)};}).filter(function(e){return e.x.on&&!fixed[key(e.x)];}).sort(function(e,f){return f.d-e.d;}).forEach(function(e){
      if(e.x.n>ex||(L.length&&ex-e.x.n<need*0.2))return;
      no[e.i]=true;
      if(bimPkJoin(R,no)!==n-L.length-1){delete no[e.i];return;}
      L.push(e.x);ex-=e.x.n;
    });
    if(!L.length)break;
    if(again(L.map(function(x){return bimPkHole(R,x,l);}))&&q.n>=need&&q.n<R.n)R=q;else L.forEach(function(x){fixed[key(x)]=1;});
  }
  for(tries=0;tries<3&&R.n>need;tries++){   /* then an aisle made shorter */
    L=R.G.filter(function(x){return x.on&&x.n>2;}).sort(function(x,y){return off(y)-off(x);});
    far=null;
    L.some(function(x){
      side=x.link.length?(x.link[0].right?-1:1):x.out?-x.out.side:1;
      for(k=Math.ceil((R.n-need)/2)+1;k>0;k--){
        if(k*S.o.w>x.u1-x.u0-2*S.o.w)continue;
        if(again([side<0?bimPkHole(R,x,l,undefined,x.u0+k*S.o.w):bimPkHole(R,x,l,x.u1-k*S.o.w)])&&q.n>=need&&q.n<R.n){far=q;return true;}
      }
      return false;
    });
    if(!far)break;
    R=far;
  }
  return R;
}
/* a finished plan as outlines on the lot: {n, acc, van, short, ways, area, pave, spaces, hatch, islands} */
function bimPkDraw(S,R){
  var o=S.o,w=o.drive,pave=[],sum=0,N={n:0,acc:0,van:0,short:0,ways:R.gates.length};
  function at(P){return P.map(function(p){return bimPkAt(p,R.F);});}
  function road(P){var c=bimPkClip(R.A,P),s=Math.abs(bimPkSum(c));if(c.length>2&&s>0.05){pave.push(at(c));sum+=s;}}
  function on(L){return L.filter(function(s){return s.a!==undefined&&R.G[s.a].on;});}
  function ring(b){return at(bimPkBox(b.u0,b.u1,b.v0,b.v1));}
  var E={};
  R.gates.forEach(function(g){if(g.b===undefined)E[g.i]=g;});
  R.G.forEach(function(a,i){
    var u0=a.u0,u1=a.u1,g=E[i];
    if(!a.on)return;
    a.link.forEach(function(k){if(k.right)u1=Math.max(u1,k.to);else u0=Math.min(u0,k.to);});
    if(g&&g.side<0)u0=Math.min(u0,a.u0-g.d-o.aisle);
    if(g&&g.side>0)u1=Math.max(u1,a.u1+g.d+o.aisle);
    road(bimPkBox(u0,u1,a.v0,a.v1));
  });
  R.B.forEach(function(b,j){
    var v=R.used[j],g=R.gates.filter(function(x){return x.b===j;})[0];
    if(!v)return;
    v=[Math.max(b[0],v[0]),Math.min(b[1],v[1])];
    if(g){if(g.side<0)v[0]=b[0]-g.d-w;else v[1]=b[1]+g.d+w;}
    road(bimPkBox(R.T.u,R.T.u+w,v[0],v[1]));
  });
  /* the spaces: each row's paving in one piece */
  var rows={},sp=on(R.spaces),ha=on(R.hatch);
  sp.concat(ha).forEach(function(s){var k=s.a+(s.up?'+':'-');(rows[k]=rows[k]||[]).push(s);});
  Object.keys(rows).forEach(function(k){
    var run=null;
    rows[k].sort(function(a,b){return a.u0-b.u0;}).forEach(function(s){
      if(run&&s.u0-run.u1<0.05){run.u1=s.u1;return;}
      if(run)road(bimPkBox(run.u0,run.u1,run.v0,run.v1));
      run={u0:s.u0,u1:s.u1,v0:s.v0,v1:s.v1};
    });
    if(run)road(bimPkBox(run.u0,run.u1,run.v0,run.v1));
  });
  sp.forEach(function(s){N.n++;if(s.k!=='standard')N.acc++;if(s.k==='van')N.van++;});
  N.short=Math.max(0,R.need-N.acc);
  N.area=sum;N.pave=pave;
  N.spaces=sp.map(function(s){return {p:ring(s),k:s.k,up:s.up};});N.hatch=ha.map(ring);N.islands=on(R.islands).map(ring);
  return N;
}
/* the painted lines: the two sides of every space once each, and three strokes over the ground beside an accessible one: [[a, b], ...] */
function bimPkLines(N){
  var seen={},out=[];
  function side(a,b){
    var k=[a,b].map(function(p){return Math.round(p[0]*20)+','+Math.round(p[1]*20);}).sort().join('|');
    if(!seen[k]){seen[k]=1;out.push([a,b]);}
  }
  N.spaces.forEach(function(s){side(s.p[0],s.p[3]);side(s.p[1],s.p[2]);});
  N.hatch.forEach(function(p){
    side(p[0],p[3]);side(p[1],p[2]);
    [0.2,0.45,0.7].forEach(function(f){
      function on(a,b,k){return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];}
      out.push([on(p[0],p[3],f),on(p[1],p[2],f+0.12)]);
    });
  });
  return out;
}
/* ---- where the drawing is painted face by face (a print, a sheet): what lies flat on the ground goes under what stands on it ---- */
var BIM_PK_ORDER={way:0.5,pave:1,acc:2,line:3,island:4};
/* 0 for a solid that ends below the paving, then the parking's own parts in their order, then the rest. V: its corners */
function bimPkRank(o,V){return o.parking?BIM_PK_ORDER[o.parking]:{top:V.reduce(function(m,p){return Math.max(m,p[1]);},-Infinity)};}
function bimPkUp(w){
  var a=0,i,q;
  for(i=0;i<w.length;i++){q=w[(i+1)%w.length];a+=w[i][2]*q[0]-q[2]*w[i][0];}
  return a>1e-9;
}
/* the order of the faces, far to near; with parking on open ground, that first. On a terrain it is one of its faces like any other */
function bimPkOrder(L){
  var on=L.some(function(p){return p.o.parking;})&&!L.some(function(p){return p.o.t==='terrain';}),y=Infinity;
  if(on)L.forEach(function(p){if(p.o.parking&&p.o.mesh)y=Math.min(y,p.o.mesh.v[0][1]);});
  function c(p){return !on?0:typeof p.at==='number'?p.at:p.at&&p.at.top<=y+0.02?0:5;}
  return function(a,b){return c(a)-c(b)||b.z-a.z;};
}
/* in words: how many against what is needed */
function bimPkSay(n,need,g){
  var t=n+(n===1?' space':' spaces')+(g?' on the lot and '+g+' in the building':''),all=n+(g||0);
  if(!need)return t;
  return t+'. '+need+(need===1?' is':' are')+' needed: '+(all===need?'just enough':all>need?(all-need)+' to spare':(need-all)+' short');
}
export {
  BIM_PK, bimPkBetter, bimPkDraw, bimPkFinish, bimPkGrow, bimPkLines, bimPkNeed, bimPkOrder, bimPkRank,
  bimPkSay, bimPkSizes, bimPkTries, bimPkTry, bimPkUp
};
