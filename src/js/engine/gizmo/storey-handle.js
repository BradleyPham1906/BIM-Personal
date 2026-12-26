import { BIM_SH, bimShHull, bimShOff } from './simple-handles.js';

/* storey-handle.js -- V388 (docs/work-orders/v388/SPEC.md): the storeys bar, a minus, the number and a plus, beside the height handle. Pure: where it stands and
   which part of it is pressed. The model and the drawing of it are in storey-handle-run.js. */
/* h its height, b a button's width, clear how far from the building it stands, alone the same with no height handle by it (past the side lengths), padX and
   padY how far outside it a press still counts, late how long it waits after a finger's press, far how far from
   a handle it may stand */
var BIM_SY={h:26,b:34,clear:10,alone:27,padX:2,padY:9,late:1500,far:200};
/* does the bar with its middle at (x, y) stand clear of the building's outline h by so much */
function bimSyClear(h,x,y,w,off){
  var a=w/2,b=BIM_SY.h/2,n=Math.ceil(w/8),i,j;
  for(i=0;i<=n;i++)for(j=-1;j<=1;j++)if(bimShOff(h,x-a+w*i/n,y+j*b)<off)return false;
  return !h.some(function(p){return Math.abs(p[0]-x)<a+off&&Math.abs(p[1]-y)<b+off;});
}
/* does a point come within r of it */
function bimSyNear(s,x,y,r){
  var dx=Math.max(0,s.x-x,x-s.x-s.w),dy=Math.max(0,s.y-y,y-s.y-s.h);
  return dx*dx+dy*dy<r*r;
}
/* P the building's corners on screen, k the height handle or null, c the middle of its outline, B where a handle can be pressed, knob the turn knob, w the bar's
   width, open(s) whether nothing lies over the drawing there: {x, y, w, h} by its top left corner, or null. Beside the height handle, over or under it; else
   the nearest place by it, by the knob or by the lowest corner */
function bimSyPlace(P,k,c,B,knob,w,open){
  var h,L=[],i,t,r=BIM_SH.pick+2,s,x0=Infinity,x1=-Infinity,m=0,off=k?BIM_SY.clear:BIM_SY.alone,e=BIM_SY.h/2;
  if(!P||!P.length||P.some(function(p){return !isFinite(p[0])||!isFinite(p[1])||p[2]<=0.05;}))return null;
  h=bimShHull(P);
  if(h.length<3)return null;
  function at(x,y){
    s={x:x-w/2,y:y-e,w:w,h:BIM_SY.h};
    return s.x>=B.x0+2&&s.x+w<=B.x1-2&&s.y>=B.y0+2&&s.y+s.h<=B.y1-2&&!(knob&&bimSyNear(s,knob.x,knob.y,r+4))&&bimSyClear(h,x,y,w,off)&&(!open||open(s));
  }
  /* no room there: the nearest place round the handle, then round the turn knob, then round the building's lowest corner. In wide steps: it runs in
     every paint while the view turns */
  function round(){
    var low=P.reduce(function(a,p){return p[1]>a[1]?p:a;});
    return [k||{x:c[0],y:c[1]},knob,{x:low[0],y:low[1]}].some(function(o){
      var d,a;
      if(o)for(d=40;d<=BIM_SY.far;d+=16)for(a=0;a<12;a++)if(at(o.x+d*Math.cos(a*Math.PI/6),o.y+d*Math.sin(a*Math.PI/6)))return true;
      return false;
    })?s:null;
  }
  if(k){
    t=!k.stem&&k.x<k.ax?-1:1;
    L=[[k.x+t*(r+w/2),k.y],[k.x-t*(r+w/2),k.y],[k.x,k.y-r-6-e],[k.x,k.y+r+6+e]];
    for(i=0;i<L.length;i++)if(at(L[i][0],L[i][1]))return s;
    return round();
  }
  P.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);m+=p[1]/P.length;});
  if(x1-x0<BIM_SH.least)return null;
  for(t=0;c[1]-t-e>B.y0;t+=4)if(at(c[0],c[1]-t))return s;
  return at(x1+off+w/2+1,m)||at(x0-off-w/2-1,m)?s:round();
}
/* the part of the bar s at (x, y): 'less', 'n', 'more', or null */
function bimSyPart(s,x,y){
  if(!s||x<s.x-BIM_SY.padX||x>s.x+s.w+BIM_SY.padX||y<s.y-BIM_SY.padY||y>s.y+s.h+BIM_SY.padY)return null;
  return x<s.x+BIM_SY.b?'less':x>s.x+s.w-BIM_SY.b?'more':'n';
}
/* a typed number of storeys: {n} or {error} */
function bimSyTyped(text,most){
  var s=String(text).trim(),n=/^\d+$/.test(s)?Number(s):0;
  return n>=1&&n<=most?{n:n}:{error:'A whole number from 1 to '+most};
}
function bimSyWord(n){return n+(n===1?' storey':' storeys');}
export { BIM_SY, bimSyNear, bimSyPart, bimSyPlace, bimSyTyped, bimSyWord };
