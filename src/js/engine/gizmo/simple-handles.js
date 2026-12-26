/* simple-handles.js -- V376 A (docs/work-orders/v376/SPEC.md): the simple set of handles. One knob, clear of the building, turns it;
   everything else about the building is the building's, so a drag on it only slides it. Pure. The full set is V110's, unchanged. */
var BIM_SH={gap:34,r:9,pick:15,least:24,step:5};
/* what this browser keeps: 'full' or, for anything else, 'simple' */
function bimShRead(s){return s==='full'?'full':'simple';}
/* where the knob goes: P the selection's corners on screen, B {x0,y0,x1,y1} where a handle can be pressed. Under the lowest corner;
   where that is off the drawing, over the highest, then to the right, then to the left. {x,y,ax,ay}, the last two the corner it
   hangs from, or null: a selection under BIM_SH.least across, or one that fills the drawing. */
function bimShKnob(P,B){
  var x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,Q,T,i;
  Q=(P||[]).filter(function(p){return isFinite(p[0])&&isFinite(p[1]);});
  if(!Q.length)return null;
  Q.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);});
  if(Math.max(x1-x0,y1-y0)<BIM_SH.least)return null;
  /* the middle of the corners that share an extreme: under a level side, not under its end */
  function mid(k,v){
    var a=Infinity,b=-Infinity;
    Q.forEach(function(p){if(Math.abs(p[k]-v)<1){a=Math.min(a,p[1-k]);b=Math.max(b,p[1-k]);}});
    return (a+b)/2;
  }
  T=[[mid(1,y1),y1,0,1],[mid(1,y0),y0,0,-1],[x1,mid(0,x1),1,0],[x0,mid(0,x0),-1,0]];
  for(i=0;i<T.length;i++){
    var x=T[i][0]+T[i][2]*BIM_SH.gap,y=T[i][1]+T[i][3]*BIM_SH.gap,r=BIM_SH.r+2;
    if(x-r>=B.x0&&x+r<=B.x1&&y-r>=B.y0&&y+r<=B.y1)return {x:x,y:y,ax:T[i][0],ay:T[i][1]};
  }
  return null;
}
function bimShHit(k,x,y){return !!k&&Math.sqrt((x-k.x)*(x-k.x)+(y-k.y)*(y-k.y))<=BIM_SH.pick;}
/* __acad3dV381: the height handle. P the building's corners on screen, c the middle of its roof, u the way up there, B where a handle
   can be pressed, k the turn knob: straight up from the roof until it is clear of the building; no room there, beside it. {x, y, ax, ay,
   stem}, stem true when it stands on the roof; null where it cannot stand clear of the building. */
function bimShHull(P){
  var Q=P.slice().sort(function(a,b){return a[0]-b[0]||a[1]-b[1];});
  function half(L){
    var h=[];
    L.forEach(function(p){
      while(h.length>1&&(h[h.length-1][0]-h[h.length-2][0])*(p[1]-h[h.length-2][1])-(h[h.length-1][1]-h[h.length-2][1])*(p[0]-h[h.length-2][0])<=0)h.pop();
      h.push(p);
    });
    h.pop();
    return h;
  }
  return half(Q).concat(half(Q.slice().reverse()));
}
/* how far (x, y) is outside the hull; 0 or less on it */
function bimShOff(h,x,y){
  var most=-Infinity,least=Infinity;
  h.forEach(function(a,i){
    var b=h[(i+1)%h.length],ux=b[0]-a[0],uy=b[1]-a[1],l=Math.sqrt(ux*ux+uy*uy)||1,t=Math.max(0,Math.min(1,((x-a[0])*ux+(y-a[1])*uy)/(l*l))),dx=x-a[0]-ux*t,dy=y-a[1]-uy*t;
    most=Math.max(most,((x-a[0])*uy-(y-a[1])*ux)/l);
    least=Math.min(least,Math.sqrt(dx*dx+dy*dy));
  });
  return most>0?least:-least;
}
function bimShTop(P,c,u,B,k){
  var h,x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,t,x,y,r=BIM_SH.r+2;
  if(!P||!P.length||P.some(function(p){return !isFinite(p[0])||!isFinite(p[1])||p[2]<=0.05;}))return null;
  P.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);});
  if(Math.max(x1-x0,y1-y0)<BIM_SH.least)return null;
  h=bimShHull(P);
  if(h.length<3)return null;
  function fits(){return x-r>=B.x0&&x+r<=B.x1&&y-r>=B.y0&&y+r<=B.y1&&!(k&&Math.sqrt((x-k.x)*(x-k.x)+(y-k.y)*(y-k.y))<2*BIM_SH.pick+4);}
  for(t=BIM_SH.gap;t<4000;t+=4){
    x=c[0]+u[0]*t;y=c[1]+u[1]*t;
    if(bimShOff(h,x,y)>=BIM_SH.gap-6)break;
  }
  if(fits())return {x:x,y:y,ax:c[0],ay:c[1],stem:true};
  y=c[1];
  x=x1+BIM_SH.gap;if(fits())return {x:x,y:y,ax:x1,ay:y,stem:false};
  x=x0-BIM_SH.gap;if(fits())return {x:x,y:y,ax:x0,ay:y,stem:false};
  return null;
}
/* the angle the knob turns by: to the step, or as it is with Shift */
function bimShAngle(rad,free){
  var s=BIM_SH.step*Math.PI/180;
  return free?rad:Math.round(rad/s)*s;
}
/* one number typed while a building is dragged: that far, the way the drag is going. [x,y], or null before there is a way */
function bimShAlong(da,db,n){
  var L=Math.sqrt(da*da+db*db);
  return L>1e-6?[da/L*Math.abs(n),db/L*Math.abs(n)]:null;
}
export { BIM_SH, bimShAlong, bimShAngle, bimShHit, bimShHull, bimShKnob, bimShOff, bimShRead, bimShTop };
