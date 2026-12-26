import { bimLuSpan } from '../gizmo/line-up.js';

/* space-evenly.js -- V380 (docs/work-orders/v380/SPEC.md): three things or more, spaced evenly along their row. Pure: outlines in plan in, the moves out. The
   model is read and moved in space-evenly-run.js.
   T a thing: {id, P [[x, z]] its outline in plan, mid true for a column, lock true when it may not move, name}. A direction is a unit vector [x, z]. */
/* turn: a row this near to the sides of its buildings goes along them (degrees). same: sides within this face one way. square: what lies as wide across as
   along is a grid, and goes by its sides however they are turned. lap: how much of the narrower of two overlaps along the row when they move as one */
var BIM_SE={turn:22.5,same:1.5,square:0.5,lap:0.5,least:0.001};
/* the way the sides of an outline face, in radians, a side and the one square to it taken as one; null for a round thing or a point */
function bimSeSide(P){
  var x=0,y=0,all=0;
  P.forEach(function(p,i){
    var q=P[(i+1)%P.length],a=q[0]-p[0],b=q[1]-p[1],l=Math.sqrt(a*a+b*b),t=4*Math.atan2(b,a);
    x+=l*Math.cos(t);y+=l*Math.sin(t);all+=l;
  });
  return all>0&&Math.sqrt(x*x+y*y)>0.5*all?Math.atan2(y,x)/4:null;
}
/* from one direction to another in radians, the shortest way, when a quarter turn counts as none */
function bimSeOff(a,b){var q=Math.PI/2,d=(b-a)%q;return d>q/2?d-q:d<-q/2?d+q:d;}
/* the way the row goes: the line the middles make, or the side at least half of the things share when that is near it */
function bimSeAxis(T){
  var M=T.map(function(t){var x=bimLuSpan(t.P,[1,0]),z=bimLuSpan(t.P,[0,1]);return [(x[0]+x[1])/2,(z[0]+z[1])/2];}),n=M.length,cx=0,cz=0,xx=0,zz=0,xz=0,r,d,way,A,side=null,most=0,off;
  M.forEach(function(m){cx+=m[0]/n;cz+=m[1]/n;});
  M.forEach(function(m){xx+=(m[0]-cx)*(m[0]-cx);zz+=(m[1]-cz)*(m[1]-cz);xz+=(m[0]-cx)*(m[1]-cz);});
  way=Math.atan2(2*xz,xx-zz)/2;r=(xx+zz)/2;d=Math.sqrt((xx-zz)*(xx-zz)/4+xz*xz);
  A=T.map(function(t){return bimSeSide(t.P);}).filter(function(a){return a!==null;});
  A.forEach(function(a){
    var c=A.filter(function(b){return Math.abs(bimSeOff(a,b))<BIM_SE.same*Math.PI/180;}).length,o=bimSeOff(a,way);
    if(c>most||(c===most&&Math.abs(o)<Math.abs(off))){most=c;side=a;off=o;}
  });
  if(side!==null&&most>=n/2&&(Math.abs(off)<=BIM_SE.turn*Math.PI/180||r-d>BIM_SE.square*(r+d)))way-=off;
  return [Math.cos(way),Math.sin(way)];
}
/* the things as units along u, in order: [{a, b, T}] from a to b. Two are one unit when they overlap by more than half of the narrower: a tower and its
   podium, the houses of one column of a grid, all that one building is made of */
function bimSeUnits(T,u){
  var L=T.map(function(t){var s=bimLuSpan(t.P,u);return {a:s[0],b:s[1],T:[t]};}),n;
  do{
    n=L.length;
    L=L.sort(function(p,q){return p.a-q.a||p.b-q.b;}).reduce(function(out,x){
      var i,q,o,w;
      for(i=out.length-1;i>=0;i--){
        q=out[i];o=Math.min(q.b,x.b)-x.a;w=Math.min(q.b-q.a,x.b-x.a);
        if(o>BIM_SE.lap*w||(w<BIM_SE.least&&o>=0)){q.b=Math.max(q.b,x.b);q.T=q.T.concat(x.T);return out;}
      }
      out.push(x);
      return out;
    },[]);
  }while(L.length<n);
  return L.sort(function(p,q){return p.a+p.b-q.a-q.b;});
}
/* U spaced evenly, the two at the ends where they are: {g the gap, D how far each goes}. mid: by their middles, as columns are. g is less than none when
   they are longer than the space */
function bimSeSolve(U,mid){
  var n=U.length,a=U[0],z=U[n-1],w=0,g,at=a.a;
  if(mid){g=(z.a+z.b-a.a-a.b)/2/(n-1);return {g:g,D:U.map(function(k,i){return (a.a+a.b-k.a-k.b)/2+g*i;})};}
  U.forEach(function(k){w+=k.b-k.a;});
  g=(z.b-a.a-w)/(n-1);
  return {g:g,D:U.map(function(k){var d=at-k.a;at+=k.b-k.a+g;return d;})};
}
/* what is to be done with T: {ok, u, g, mid, U, D}; {even, g, mid, U, D, u, two the gap across as well}; or {why: 'row' fewer than three stand side by side,
   'room' with short how much too long they are, 'lock' with name}. What is even along the row already, and is a grid, is spaced the other way */
function bimSeWork(T){
  var u=bimSeAxis(T),W=[u,[-u[1],u[0]]],mid=T.every(function(t){return t.mid;}),was=null,i,U,S,bad;
  for(i=0;i<2;i++){
    U=bimSeUnits(T,W[i]);
    if(U.length<3||(was&&U.some(function(k){return k.T.length<2;})))continue;
    S=bimSeSolve(U,mid);S.u=W[i];S.U=U;S.mid=mid;
    if(S.g<-BIM_SE.least){if(was)break;return {why:'room',short:-S.g*(U.length-1)};}
    if(S.D.every(function(d){return Math.abs(d)<BIM_SE.least;})){if(was)was.two=S.g;else was=S;continue;}
    bad=null;
    U.forEach(function(k,j){if(Math.abs(S.D[j])>=BIM_SE.least)k.T.forEach(function(t){if(t.lock)bad=bad||t;});});
    if(bad)return {why:'lock',name:bad.name};
    S.ok=true;
    return S;
  }
  if(!was)return {why:'row'};
  was.even=true;
  return was;
}
/* the gaps once S is done, as V379 draws them: [{a, b, d, u, w}] */
function bimSeBars(S){
  var n=[-S.u[1],S.u[0]];
  function side(k){var L=[];k.T.forEach(function(t){L=L.concat(t.P);});return bimLuSpan(L,n);}
  function at(k,j,end){return S.D[j]+(S.mid?(k.a+k.b)/2:end>0?k.b:k.a);}
  return S.U.slice(1).map(function(k,i){
    var p=S.U[i],x=at(p,i,1),y=at(k,i+1,-1),P=side(p),Q=side(k),lo=Math.max(P[0],Q[0]),hi=Math.min(P[1],Q[1]),c=(lo+hi)/2;
    return {a:[S.u[0]*x+n[0]*c,S.u[1]*x+n[1]*c],b:[S.u[0]*y+n[0]*c,S.u[1]*y+n[1]*c],d:y-x,u:n,w:Math.max(0,(hi-lo)/2)};
  }).filter(function(b){return b.d>0.01;});
}
export { BIM_SE, bimSeBars, bimSeWork };
