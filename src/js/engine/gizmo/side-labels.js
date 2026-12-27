/* side-labels.js -- V376 B2 (docs/work-orders/v376/SPEC.md): which sides of a building have their length written, and where. Pure. */
var BIM_SD={least:48,most:12,off:14,arc:25};
/* a ring's sides, the points along a straight one joined: [{a,b,len,arc}]. A piece of a curve (its neighbour as long as it is, a
   small turn between them) is marked: a curve has no one length. */
function bimSdSides(ring){
  var P=[],n=ring.length,i,S;
  function turn(a,b,c){
    var ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-b[0],vy=c[1]-b[1];
    return Math.abs(Math.atan2(ux*vy-uy*vx,ux*vx+uy*vy))*180/Math.PI;
  }
  ring=ring.filter(function(p,k){var q=ring[(k+n-1)%n];return Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])>1e-6;});
  n=ring.length;
  for(i=0;i<n;i++)if(turn(ring[(i+n-1)%n],ring[i],ring[(i+1)%n])>0.5)P.push(ring[i]);
  n=P.length;
  if(n<3)return [];
  S=P.map(function(p,k){var q=P[(k+1)%n];return {a:p,b:q,len:Math.sqrt((q[0]-p[0])*(q[0]-p[0])+(q[1]-p[1])*(q[1]-p[1])),arc:false};});
  for(i=0;i<n;i++){
    var s=S[i],t=S[(i+1)%n];
    if(turn(s.a,s.b,t.b)<=BIM_SD.arc&&Math.abs(s.len-t.len)<=0.05*Math.max(s.len,t.len))s.arc=t.arc=true;
  }
  return S;
}
/* the way out of a side: the ring may run either way */
function bimSdOut(ring){
  var A=0,i,n=ring.length;
  for(i=0;i<n;i++){var p=ring[i],q=ring[(i+1)%n];A+=p[0]*q[1]-q[0]*p[1];}
  return A>=0?1:-1;
}
/* the labels: to(p) a plan point on screen, eye(p) the way from it to the viewer [x,y,z]; the longest first, at most BIM_SD.most:
   [{len,x,y}], x and y the label's middle, clear of the side */
function bimSdLabels(ring,to,eye){
  var o=bimSdOut(ring),out=[];
  bimSdSides(ring).forEach(function(s){
    var m=[(s.a[0]+s.b[0])/2,(s.a[1]+s.b[1])/2],n=[(s.b[1]-s.a[1])/s.len*o,-(s.b[0]-s.a[0])/s.len*o],e,h,a,b,c,d,ux,uy,L;
    if(s.arc)return;
    e=eye(m);h=Math.sqrt(e[0]*e[0]+e[2]*e[2]);
    /* looking straight down every side is seen; else those turned to the viewer */
    if(h>0.12*Math.abs(e[1])&&(e[0]*n[0]+e[2]*n[1])/h<0.02)return;
    a=to(s.a);b=to(s.b);
    ux=b[0]-a[0];uy=b[1]-a[1];L=Math.sqrt(ux*ux+uy*uy);
    if(!(L>=BIM_SD.least)||!isFinite(L))return;
    c=to(m);d=to([m[0]+n[0]*s.len*0.02,m[1]+n[1]*s.len*0.02]);
    ux/=L;uy/=L;
    if((d[0]-c[0])*uy-(d[1]-c[1])*ux<0){ux=-ux;uy=-uy;}
    out.push({len:s.len,px:L,ux:ux,uy:uy,x:(a[0]+b[0])/2+uy*BIM_SD.off,y:(a[1]+b[1])/2-ux*BIM_SD.off});
  });
  return out.sort(function(p,q){return q.px-p.px;}).slice(0,BIM_SD.most);
}
/* do two boxes [x,y,w,h] meet */
function bimSdMeet(p,q){return p[0]<q[0]+q[2]&&q[0]<p[0]+p[2]&&p[1]<q[1]+q[3]&&q[1]<p[1]+p[3];}
export { BIM_SD, bimSdLabels, bimSdMeet, bimSdOut, bimSdSides };
