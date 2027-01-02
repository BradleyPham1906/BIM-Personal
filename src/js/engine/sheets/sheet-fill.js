/* sheet-fill.js -- V434 (docs/work-orders/v434/SPEC.md): views that fill the sheet, each with a number, and a sheet named after what is on it.
   Pure: tests/unit/sheet-fill.test.mjs. Boxes are {x, y, w, h}, mm.
   A view laid out by us keeps its frame in ar. While every view on the sheet still has it, one more is laid out with them; a frame a person
   moved or sized is theirs, and so are the others beside it. */
var BIM_SF_GAP=6,BIM_SF_TITLE=10;   /* between frames; and under each for its title */
function bimSfSig(b){return [b.x,b.y,b.w,b.h].map(function(v){return Math.round(v*100)/100;}).join('|');}
function bimSfHits(a,b,g){return a.x<b.x+b.w+g&&b.x<a.x+a.w+g&&a.y<b.y+b.h+g&&b.y<a.y+a.h+g;}
/* the largest empty place inside b that keeps clear of T */
function bimSfRoom(b,T){
  var g=BIM_SF_GAP,x2=b.x+b.w,y2=b.y+b.h,X=[b.x],R=[x2],best=null,i,j,k,L,y,w;
  T=T.filter(function(t){return bimSfHits(t,b,0);});
  T.forEach(function(t){if(t.x+t.w+g<x2)X.push(Math.max(b.x,t.x+t.w+g));if(t.x-g>b.x)R.push(Math.min(x2,t.x-g));});
  function take(y0,y1){if(y1>y0&&(!best||w*(y1-y0)>best.w*best.h+1e-6))best={x:X[i],y:y0,w:w,h:y1-y0};}
  for(i=0;i<X.length;i++)for(j=0;j<R.length;j++){
    w=R[j]-X[i];if(w<=0)continue;
    L=T.filter(function(t){return t.x<R[j]+g-1e-6&&t.x+t.w>X[i]-g+1e-6;}).sort(function(p,q){return p.y-q.y;});
    y=b.y;
    for(k=0;k<L.length;k++){take(y,Math.min(y2,L[k].y-g));y=Math.max(y,L[k].y+L[k].h+g);}
    take(y,y2);
  }
  return best;
}
/* n frames in rows that fill a room, each with its title's place under it; null when they would be too small to read */
function bimSfCells(r,n){
  var g=BIM_SF_GAP,c,rows,w,h,s,best=null,L=[],i;
  function dn(v){return Math.floor(v*2)/2;}
  for(c=1;c<=n;c++){
    rows=Math.ceil(n/c);w=(r.w-(c-1)*g)/c;h=(r.h-(rows-1)*g)/rows-BIM_SF_TITLE;s=Math.min(w/1.5,h);
    if(!best||s>best.s+1e-6)best={s:s,c:c,w:w,h:h};
  }
  if(!best||best.w<60||best.h<40)return null;
  for(i=0;i<n;i++)L.push({x:dn(r.x+(i%best.c)*(best.w+g)),y:dn(r.y+Math.floor(i/best.c)*(best.h+g+BIM_SF_TITLE)),w:dn(best.w),h:dn(best.h)});
  return L;
}
/* where one more view goes: {b: its frame, moves: [{id, b}]}, or null when the sheet is laid out by hand.
   V: the views [{id, ar, lk, x, y, w, h}]; T: everything else on the page; p: where it is dropped, or null for the last place */
function bimSfPlan(b,V,T,p){
  var r,C,at,i,d,near=Infinity,K;
  if(V.some(function(v){return v.lk||v.ar!==bimSfSig(v)||T.some(function(t){return bimSfHits(t,v,0);});}))return null;
  r=bimSfRoom(b,T);C=r&&bimSfCells(r,V.length+1);
  if(!C)return null;
  at=C.length-1;
  if(p)for(i=0;i<C.length;i++){d=Math.pow(C[i].x+C[i].w/2-p[0],2)+Math.pow(C[i].y+C[i].h/2-p[1],2);if(d<near){near=d;at=i;}}
  K=V.slice().sort(function(m,n){return Math.abs(m.y-n.y)>1?m.y-n.y:m.x-n.x;});
  return {b:C.splice(at,1)[0],moves:K.map(function(v,j){return {id:v.id,b:C[j]};})};
}
/* ---- numbers. L: a page's objects -> {id: number}. One given to a view stays with it; a view without one, or with one that is taken, gets the
   next that is free. A parent page's own (pm) come after the page's ---- */
function bimVnKeep(v){return typeof v==='string'?v.replace(/\s+/g,' ').trim().slice(0,6):'';}
function bimVnGive(L){
  var V=L.filter(function(n){return n.t==='map';}),out={},used={},k=1,own=V.filter(function(n){return !n.pm;}).concat(V.filter(function(n){return n.pm;}));
  own.forEach(function(n){if(n.vno&&!used['#'+n.vno]){used['#'+n.vno]=1;out[n.id]=n.vno;}});
  own.forEach(function(n){if(!out[n.id]){while(used['#'+k])k++;used['#'+k]=1;out[n.id]=String(k);}});
  return out;
}
/* ---- a sheet's name from its views. V: [{k: 'plan', 'elev', 'flat' or '3d', nm}] ---- */
function bimSfName(V){
  var K=[['plan','Floor Plan','Floor Plans'],['elev','Elevation','Elevations'],['flat','View','Views'],['3d','3D View','3D Views']],L=[],s;
  if(!V.length)return 'Untitled';
  if(V.length<3&&V.every(function(v){return v.nm;})&&(V.length===1||V[0].k!==V[1].k)){s=V.map(function(v){return v.nm;}).join(' and ');if(s.length<=60)return s;}
  K.forEach(function(k){
    var q=V.filter(function(v){return v.k===k[0];}),sec=k[0]==='flat'&&q.every(function(v){return /\bsection\b/i.test(v.nm);});
    if(q.length)L.push(sec?(q.length>1?'Sections':'Section'):k[q.length>1?2:1]);
  });
  return L.length>1?L.slice(0,-1).join(', ')+' and '+L[L.length-1]:L[0];
}
export { bimSfHits, bimSfName, bimSfPlan, bimSfSig, bimVnGive, bimVnKeep };
