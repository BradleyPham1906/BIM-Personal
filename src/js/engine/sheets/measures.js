/* measures.js -- __acad3dV431 (docs/work-orders/v431/SPEC.md): what the measures of a sheet come to, the part that needs no page. Beside a length, an area
   and a count: cl, a length that closes, the way round something; dp, how deep an area is, in metres, which makes it a volume; ho, what is cut out of
   an area, as parts of its box, as its own points are; ang, an angle at the second of three points; rad, the circle through three points. */
function bimMeIs(n){return n.t==='mk'&&/^(cnt|len|area|ang|rad)$/.test(n.k);}
/* the angle at P[1], in degrees, 0 to 180. ky: a view that leans a little shows heights that much shorter */
function bimMeAngle(P,ky){
  var a=[P[0][0]-P[1][0],(P[0][1]-P[1][1])*(ky||1)],b=[P[2][0]-P[1][0],(P[2][1]-P[1][1])*(ky||1)];
  return Math.abs(Math.atan2(a[0]*b[1]-a[1]*b[0],a[0]*b[0]+a[1]*b[1]))*180/Math.PI;
}
/* the circle through three points: {x, y, r}; null when they are in a line */
function bimMeCircle(P){
  var a=P[0],m=P[1],b=P[2],d=2*(a[0]*(m[1]-b[1])+m[0]*(b[1]-a[1])+b[0]*(a[1]-m[1])),x,y,r,q=function(p){return p[0]*p[0]+p[1]*p[1];};
  if(Math.abs(d)<1e-6)return null;
  x=(q(a)*(m[1]-b[1])+q(m)*(b[1]-a[1])+q(b)*(a[1]-m[1]))/d;y=(q(a)*(b[0]-m[0])+q(m)*(a[0]-b[0])+q(b)*(m[0]-a[0]))/d;
  r=Math.sqrt((a[0]-x)*(a[0]-x)+(a[1]-y)*(a[1]-y));
  return r>20000?null:{x:x,y:y,r:r};
}
/* ---- cut out ---- */
function bimMeHoles(n){return (n.ho||[]).map(function(H){return H.map(function(p){return [n.x+p[0]*n.w,n.y+p[1]*n.h];});});}
/* the rings R, in millimetres, as the parts of n's box they are kept as */
function bimMeSet(n,R){
  if(R.length)n.ho=R.map(function(H){return H.map(function(p){return [Math.round((p[0]-n.x)/n.w*1e6)/1e6,Math.round((p[1]-n.y)/n.h*1e6)/1e6];});});
  else delete n.ho;
  return n;
}
/* what a file may hold. pts: how points are read (layout-draw.js) */
function bimMeKeep(n,r,pts){
  var L;
  if(n.k==='len'&&n.cl===true&&r.pts.length>2)r.cl=true;
  if(n.k!=='area')return;
  if(typeof n.dp==='number'&&n.dp>0&&n.dp<=10000)r.dp=Math.round(n.dp*1e4)/1e4;
  L=(Array.isArray(n.ho)?n.ho:[]).slice(0,40).map(pts).filter(function(H){return H&&H.length>2;});
  if(L.length)r.ho=L;
}
function bimMeSeg(p,a,b){
  var dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l)):0,x=a[0]+dx*t-p[0],y=a[1]+dy*t-p[1];
  return Math.sqrt(x*x+y*y);
}
/* in the ring P: 1; on its edge, within e: 0; outside: -1 */
function bimMeIn(P,p,e){
  var i,j,c=false;
  for(i=0,j=P.length-1;i<P.length;j=i++){
    if(bimMeSeg(p,P[j],P[i])<=e)return 0;
    if((P[i][1]>p[1])!==(P[j][1]>p[1])&&p[0]<(P[j][0]-P[i][0])*(p[1]-P[i][1])/(P[j][1]-P[i][1])+P[i][0])c=!c;
  }
  return c?1:-1;
}
function bimMeCross(A,B){   /* two rings whose sides cross, more than touching */
  function s(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);}
  return A.some(function(a,i){var b=A[(i+1)%A.length];return B.some(function(c,j){var d=B[(j+1)%B.length],u=s(a,b,c),v=s(a,b,d),w=s(c,d,a),x=s(c,d,b);return u*v<-1e-6&&w*x<-1e-6;});});
}
/* whether the ring H can be cut out of the ring P, in which the rings L are cut already: '' when it can, or why it cannot */
function bimMeCut(P,L,H){
  function inner(R){   /* a point well inside it */
    var i,c,n=R.length;
    for(i=0;i<n;i++){c=[(R[i][0]+R[(i+1)%n][0]+R[(i+2)%n][0])/3,(R[i][1]+R[(i+1)%n][1]+R[(i+2)%n][1])/3];if(bimMeIn(R,c,0.01)>0)return c;}
    return R[0];
  }
  function mid(R){return R.map(function(p,i){var q=R[(i+1)%R.length];return [(p[0]+q[0])/2,(p[1]+q[1])/2];});}
  if(H.concat(mid(H)).some(function(p){return bimMeIn(P,p,0.05)<0;})||bimMeCross(P,H))return 'What is cut out has to be inside the area';
  if(L.some(function(R){return bimMeCross(R,H)||H.concat(mid(H),[inner(H)]).some(function(p){return bimMeIn(R,p,0.05)>0;})||R.concat(mid(R),[inner(R)]).some(function(p){return bimMeIn(H,p,0.05)>0;});}))return 'That is cut out there already';
  return '';
}
/* ---- how much. P: its points on the sheet. {m: cnt, len, area, vol, ang or rad, v: in metres, square or cubic metres, degrees or a number, far: of the model; else of the paper} */
function bimMeWide(P){var a=0,i,q;for(i=0;i<P.length;i++){q=P[(i+1)%P.length];a+=P[i][0]*q[1]-q[0]*P[i][1];}return Math.abs(a)/2;}
function bimMeMuch(n,P){
  var far=!!(n.fr||n.den>1),k=(far?n.den||1:1)/1000,y=far&&n.ky||1,s=0,c;
  if(n.k==='cnt')return {m:'cnt',v:n.pts.length,far:true};
  if(n.k==='ang')return {m:'ang',v:bimMeAngle(P,y),far:far};
  if(n.k==='rad'){c=bimMeCircle(P.map(function(p){return [p[0],p[1]*y];}));return {m:'rad',v:c?c.r*k:0,far:far};}
  if(n.k==='len'){
    (n.cl?P.concat([P[0]]):P).forEach(function(p,i,L){var dx,dy;if(!i)return;dx=p[0]-L[i-1][0];dy=(p[1]-L[i-1][1])*y;s+=Math.sqrt(dx*dx+dy*dy);});
    return {m:'len',v:s*k,far:far};
  }
  if(n.k!=='area')return null;
  s=bimMeWide(P);bimMeHoles(n).forEach(function(H){s-=bimMeWide(H);});
  s=Math.max(0,s)*y*k*k;
  return n.dp&&far?{m:'vol',v:s*n.dp,far:true}:{m:'area',v:s,far:far};
}
/* ---- outlines ---- */
/* the arc that shows an angle, and where its words go: {P, at} */
function bimMeBow(P){
  var v=P[1],a=Math.atan2(P[0][1]-v[1],P[0][0]-v[0]),b=Math.atan2(P[2][1]-v[1],P[2][0]-v[0]),d=b-a,r,L=[],i,t;
  while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;
  function l(p){return Math.sqrt((p[0]-v[0])*(p[0]-v[0])+(p[1]-v[1])*(p[1]-v[1]));}
  r=Math.min(12,l(P[0])*0.5,l(P[2])*0.5);
  for(i=0;i<=16;i++){t=a+d*i/16;L.push([v[0]+r*Math.cos(t),v[1]+r*Math.sin(t)]);}
  t=a+d/2;
  return {P:L,at:[v[0]+(r+5)*Math.cos(t),v[1]+(r+4)*Math.sin(t)]};
}
/* the line that shows a radius, from the middle point of the curve towards its centre, no more than 40 mm of it */
function bimMeSpoke(P){
  var c=bimMeCircle(P),k;
  if(!c)return null;
  k=Math.min(1,40/c.r);
  return [[P[1][0]+(c.x-P[1][0])*k,P[1][1]+(c.y-P[1][1])*k],P[1]];
}
export { bimMeBow, bimMeCut, bimMeHoles, bimMeIn, bimMeIs, bimMeKeep, bimMeMuch, bimMeSet, bimMeSpoke };
