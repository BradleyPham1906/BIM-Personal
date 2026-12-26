/* lots-merge.js -- V393 (docs/work-orders/v393/SPEC.md): two lots side by side as one. Pure. Rings are [x, z] in the plan's metres. A city's lots do not
   always share their corners: one lot's side can run past two of the next one's, and the two can lie a hand apart. */
var BIM_LJ={near:0.3,least:0.6};   /* metres: how far apart one line can be drawn twice; the shortest side two lots can share */
function bimLjLen(a,b){return Math.sqrt((a[0]-b[0])*(a[0]-b[0])+(a[1]-b[1])*(a[1]-b[1]));}
function bimLjSize(R){var s=0,i,b;for(i=0;i<R.length;i++){b=R[(i+1)%R.length];s+=R[i][0]*b[1]-b[0]*R[i][1];}return s/2;}
/* one way round, no point twice in a row */
function bimLjRing(R){
  var out=[];
  R.forEach(function(p){if(!out.length||bimLjLen(out[out.length-1],p)>1e-4)out.push([p[0],p[1]]);});
  while(out.length>1&&bimLjLen(out[0],out[out.length-1])<=1e-4)out.pop();
  return bimLjSize(out)<0?out.reverse():out;
}
/* the points of P that lie on R's sides, put in as corners of R; a corner of R near one of them becomes it */
function bimLjWith(R,P){
  var out=[],n=R.length;
  R=R.map(function(a){return a.slice();});
  P.forEach(function(p){
    var best=-1,d=BIM_LJ.near;
    R.forEach(function(a,i){var q=bimLjLen(a,p);if(q<=d&&(best<0||q<d)){d=q;best=i;}});
    /* the nearest one only: two corners of its own, a hand apart, stay two */
    if(best>=0&&!P.some(function(q){return q!==p&&bimLjLen(q,R[best])<d;}))R[best]=p.slice();
  });
  R.forEach(function(a,i){
    var b=R[(i+1)%n],L=bimLjLen(a,b),on=[];
    out.push(a);
    if(L<1e-6)return;
    P.forEach(function(p){
      var t=((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/(L*L),q=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
      if(t*L>1e-4&&(1-t)*L>1e-4&&bimLjLen(p,q)<=BIM_LJ.near)on.push({t:t,p:p});
    });
    on.sort(function(x,y){return x.t-y.t;}).forEach(function(x){out.push(x.p.slice());});
  });
  return bimLjRing(out);
}
/* a corner in the middle of a straight side is no corner */
function bimLjPlain(R){
  var i,a,b,c,L;
  for(i=0;i<R.length&&R.length>3;i++){
    a=R[(i+R.length-1)%R.length];b=R[i];c=R[(i+1)%R.length];L=bimLjLen(a,c);
    if(L<1e-6||Math.abs((c[0]-a[0])*(b[1]-a[1])-(c[1]-a[1])*(b[0]-a[0]))/L<0.01&&(b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1])>0){R.splice(i,1);i=Math.max(-1,i-2);}
  }
  return R;
}
/* the rings A and B as one: {ring, holes, share the metres they had in common}; null when they do not lie side by side */
function bimLjMerge(A,B){
  var P,Q,E=[],at={},share=0,loops=[],i,k,e,L,g;
  function key(p){return Math.round(p[0]*1000)+','+Math.round(p[1]*1000);}
  P=bimLjRing(A);Q=bimLjRing(B);
  if(P.length<3||Q.length<3)return null;
  Q=bimLjWith(Q,P);P=bimLjWith(P,Q);Q=bimLjWith(Q,P);
  [P,Q].forEach(function(R,w){R.forEach(function(a,j){
    var b=R[(j+1)%R.length],ka=key(a),kb=key(b),i2;
    if(ka===kb)return;
    if(w)for(i2=0;i2<E.length;i2++)if(!E[i2].w&&!E[i2].off&&E[i2].ka===kb&&E[i2].kb===ka){E[i2].off=true;share+=bimLjLen(a,b);return;}
    E.push({a:a,b:b,ka:ka,kb:kb,w:w});
  });});
  if(share<BIM_LJ.least)return null;
  E=E.filter(function(x){return !x.off;});
  E.forEach(function(x){(at[x.ka]=at[x.ka]||[]).push(x);});
  for(i=0;i<E.length;i++){
    if(E[i].used)continue;
    L=[];e=E[i];g=0;
    while(e&&!e.used&&g++<E.length+1){
      e.used=true;L.push(e.a);
      k=(at[e.kb]||[]).filter(function(x){return !x.used;});
      e=bimLjTurn(e,k);
    }
    if(L.length>2)loops.push(bimLjPlain(L));
  }
  loops.sort(function(a,b){return Math.abs(bimLjSize(b))-Math.abs(bimLjSize(a));});
  if(!loops.length||loops[0].length<3||bimLjSize(loops[0])<=0)return null;
  return {ring:loops[0],holes:loops.slice(1).filter(function(R){return R.length>2&&-bimLjSize(R)>=1;}),share:share};
}
/* where two ways go on from a corner, the one that turns out most: the outside is followed, not cut through */
function bimLjTurn(e,K){
  var best=null,t=Infinity;
  K.forEach(function(x){
    var ux=e.b[0]-e.a[0],uy=e.b[1]-e.a[1],vx=x.b[0]-x.a[0],vy=x.b[1]-x.a[1],q=Math.atan2(ux*vy-uy*vx,ux*vx+uy*vy);
    if(q<t){t=q;best=x;}
  });
  return best;
}
export { bimLjMerge, bimLjSize };
