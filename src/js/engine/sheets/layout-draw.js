import { bimTsIs } from './type-set.js';
import { bimMeHoles, bimMeSet } from './measures.js';
import { BIM_MK_TOOLS, bimMkIs } from './page-markup.js';
import { bimMkSay } from './page-markup-run.js';

/* layout-draw.js -- drawing on a sheet, the pure part: what a tool makes of its points, what a typed number means, what a point catches, and
   how a dimension reads (docs/work-orders/v390/SPEC.md). Millimetres on the paper, x to the right and y down, as a page's objects are kept.
   A viewport shows the model at 1 to den: across the paper, one millimetre is den/1000 metres of the view. */

/* the tools: [key, name, the letters typed for it (AutoCAD's), how many points it takes; 0: as many as one likes] */
var BIM_LDR_TOOLS=[['select','Select',[],0],['line','Line',['L','LINE'],0],['pline','Polyline',['PL','PLINE'],0],['rect','Rectangle',['REC','RECTANG','RECTANGLE'],2],
  ['circle','Circle',['C','CIRCLE'],2],['arrow','Arrow',['LE','LEADER','ARROW'],2],['text','Text',['T','TEXT'],1],['tframe','Text frame',['TF','MT','MTEXT','FRAME'],2],
  ['dim','Dimension',['D','DI','DIM','DLI','DAL','DIMLINEAR','DIMALIGNED'],3],['map','Viewport',['MV','MVIEW','VPORTS'],2],['smark','Detail mark',['SMK','DETAILMARK','SECTIONMARK'],1]];   /* __acad3dV432 */
function bimLdrToolOf(k){var i;for(i=0;i<BIM_MK_TOOLS.length;i++)if(BIM_MK_TOOLS[i][0]===k)return BIM_MK_TOOLS[i];for(i=0;i<BIM_LDR_TOOLS.length;i++)if(BIM_LDR_TOOLS[i][0]===k)return BIM_LDR_TOOLS[i];return null;}
/* __acad3dV421: a tool that takes points until Enter */
function bimLdrMany(k){var t=bimLdrToolOf(k);return k!=='select'&&!!t&&!t[3];}
function bimLdrAlias(s){var i,u=String(s||'').toUpperCase();for(i=0;i<BIM_MK_TOOLS.length;i++)if(BIM_MK_TOOLS[i][2].indexOf(u)>=0)return BIM_MK_TOOLS[i][0];for(i=0;i<BIM_LDR_TOOLS.length;i++)if(BIM_LDR_TOOLS[i][2].indexOf(u)>=0)return BIM_LDR_TOOLS[i][0];return null;}
function bimLdrR(v){return Math.round(v*1000)/1000;}
function bimLdrR6(v){return Math.round(v*1e6)/1e6;}

/* a length on the paper as typed: millimetres, or inches in a project in feet (imp), or with its own unit (25mm, 2.5cm, 1", 1.5in); null when it is not one */
function bimLdrLen(s,imp){
  var m=/^\s*(-?\d*\.?\d+)\s*(mm|cm|m|in|"|ft|')?\s*$/i.exec(String(s==null?'':s).replace(',','.')),k;
  if(!m)return null;
  k={mm:1,cm:10,m:1000,'in':25.4,'"':25.4,ft:304.8,"'":304.8}[(m[2]||(imp?'in':'mm')).toLowerCase()];
  return parseFloat(m[1])*k;
}
/* what is typed after a point, as the next point: a length towards the pointer (50); a length and an angle, counter-clockwise from the right (50<30);
   two sizes, across and up (40,20 or 40x20), which for a rectangle go to the pointer's side. from: the point before; to: the pointer. null: not read */
function bimLdrTyped(kind,s,from,to,imp){
  var t=String(s==null?'':s).replace(/^\s*@/,'').trim(),P,a,b,dx,dy,L;
  if(!t||!from)return null;
  if(t.indexOf('<')>=0){
    P=t.split('<');a=bimLdrLen(P[0],imp);b=/^\s*-?\d*\.?\d+\s*$/.test(P[1]||'')&&P.length===2?parseFloat(P[1]):null;
    if(a===null||b===null)return null;
    return [bimLdrR(from[0]+a*Math.cos(b*Math.PI/180)),bimLdrR(from[1]-a*Math.sin(b*Math.PI/180))];
  }
  P=t.split(/\s*[,;x]\s*/i);
  if(P.length===2){
    a=bimLdrLen(P[0],imp);b=bimLdrLen(P[1],imp);
    if(a===null||b===null)return null;
    if(/^(rect|map|tframe|mkcloud|mkhi)$/.test(kind))return [bimLdrR(from[0]+(to&&to[0]<from[0]?-1:1)*Math.abs(a)),bimLdrR(from[1]+(to&&to[1]<from[1]?-1:1)*Math.abs(b))];
    return [bimLdrR(from[0]+a),bimLdrR(from[1]-b)];
  }
  a=bimLdrLen(t,imp);
  if(a===null)return null;
  dx=to?to[0]-from[0]:1;dy=to?to[1]-from[1]:0;L=Math.sqrt(dx*dx+dy*dy);
  if(L<1e-9){dx=1;dy=0;L=1;}
  if(/^(rect|map|tframe|mkcloud|mkhi)$/.test(kind))return [bimLdrR(from[0]+(dx<0?-1:1)*Math.abs(a)),bimLdrR(from[1]+(dy<0?-1:1)*Math.abs(a))];
  return [bimLdrR(from[0]+dx/L*a),bimLdrR(from[1]+dy/L*a)];
}
/* straight across or straight down from a point, whichever is nearer */
function bimLdrOrtho(from,p){return Math.abs(p[0]-from[0])>=Math.abs(p[1]-from[1])?[p[0],from[1]]:[from[0],p[1]];}
/* the nearest of the points that can be caught, within tol: {p, kind, vp} or null. L: [[x, y, kind, vp]]; an end is caught before a middle as near */
function bimLdrCatch(p,L,tol){
  var i,d,best=null,bd=tol,w={end:0,mid:0.15,cen:0.15};
  for(i=0;i<L.length;i++){
    d=Math.sqrt((L[i][0]-p[0])*(L[i][0]-p[0])+(L[i][1]-p[1])*(L[i][1]-p[1]));
    if(d>tol)continue;
    d+=tol*(w[L[i][2]]||0);
    if(!best||d<bd){bd=d;best={p:[L[i][0],L[i][1]],kind:L[i][2],vp:L[i][3]||null};}
  }
  return best;
}
/* the points of what is on the page that can be caught */
function bimLdrPoints(objs){
  var out=[];
  function add(x,y,k){out.push([x,y,k,null]);}
  (objs||[]).forEach(function(n){
    var i,P;
    if(n.t==='line'||n.t==='dim'){add(n.x,n.y,'end');add(n.x+n.w,n.y+n.h,'end');if(n.t==='line')add(n.x+n.w/2,n.y+n.h/2,'mid');return;}
    if(n.t==='pline'){
      P=bimLdrPlinePts(n);
      for(i=0;i<P.length;i++){add(P[i][0],P[i][1],'end');if(i<P.length-1||n.cl)add((P[i][0]+P[(i+1)%P.length][0])/2,(P[i][1]+P[(i+1)%P.length][1])/2,'mid');}
      return;
    }
    if(n.t==='ellipse'){add(n.x+n.w/2,n.y+n.h/2,'cen');[[0.5,0],[1,0.5],[0.5,1],[0,0.5]].forEach(function(q){add(n.x+n.w*q[0],n.y+n.h*q[1],'end');});return;}
    if(n.t==='fig'||n.t==='text'||n.t==='mk')return;
    [[0,0],[1,0],[1,1],[0,1]].forEach(function(q){add(n.x+n.w*q[0],n.y+n.h*q[1],'end');});
    [[0.5,0],[1,0.5],[0.5,1],[0,0.5]].forEach(function(q){add(n.x+n.w*q[0],n.y+n.h*q[1],'mid');});
  });
  return out;
}

/* ---- a polyline: its box, and its points as parts of the box, so moving and sizing it need nothing of their own ---- */
function bimLdrPline(pts,closed){
  var x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity,w,h,n;
  pts.forEach(function(p){x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1]);});
  w=Math.max(0.5,x1-x0);h=Math.max(0.5,y1-y0);
  n={t:'pline',x:bimLdrR(x0),y:bimLdrR(y0),w:bimLdrR(w),h:bimLdrR(h),pts:pts.map(function(p){return [Math.round((p[0]-x0)/w*1e6)/1e6,Math.round((p[1]-y0)/h*1e6)/1e6];})};
  if(closed&&pts.length>2)n.cl=true;
  return n;
}
function bimLdrPlinePts(n){return (n.pts||[]).map(function(p){return [n.x+p[0]*n.w,n.y+p[1]*n.h];});}
function bimLdrPtsValid(P){
  var i,out=[];
  if(!Array.isArray(P)||P.length<2)return null;
  for(i=0;i<P.length&&i<500;i++){
    if(!Array.isArray(P[i])||typeof P[i][0]!=='number'||typeof P[i][1]!=='number'||!isFinite(P[i][0]+P[i][1]))return null;
    out.push([Math.max(-1,Math.min(2,P[i][0])),Math.max(-1,Math.min(2,P[i][1]))]);
  }
  return out;
}

/* ---- the paper and a viewport: a point of the paper as the view's own (metres to the right and up), and back ---- */
function bimLdrToView(F,p){var k=F.den/1000;return [(p[0]-F.x-F.w/2)*k+(F.px||0),(F.py||0)-(p[1]-F.y-F.h/2)*k];}
function bimLdrToPaper(F,q){var k=F.den/1000;return [F.x+F.w/2+(q[0]-(F.px||0))/k,F.y+F.h/2-(q[1]-(F.py||0))/k];}
function bimLdrIn(F,p){return p[0]>=F.x-1e-6&&p[0]<=F.x+F.w+1e-6&&p[1]>=F.y-1e-6&&p[1]<=F.y+F.h+1e-6;}
/* the viewport both points of a dimension are in, the one on top; null: it measures the paper */
function bimLdrFrameOf(objs,a,b){var i;for(i=objs.length-1;i>=0;i--)if(objs[i].t==='map'&&bimLdrIn(objs[i],a)&&bimLdrIn(objs[i],b))return objs[i];return null;}
/* the view moved by dx, dy mm of paper, or taken to another scale with the point at p kept where it is: {den, px, py} */
function bimLdrPan(F,dx,dy){return {den:F.den,px:bimLdrR((F.px||0)-dx*F.den/1000),py:bimLdrR((F.py||0)+dy*F.den/1000)};}
function bimLdrScale(F,den,p){
  var ox=p?p[0]-F.x-F.w/2:0,oy=p?p[1]-F.y-F.h/2:0;
  return {den:den,px:bimLdrR((F.px||0)+ox*(F.den-den)/1000),py:bimLdrR((F.py||0)-oy*(F.den-den)/1000)};
}

/* ---- a dimension: n.x, n.y to n.x+n.w, n.y+n.h is what is measured; dk 'al', 'h' or 'v'; off how far its line stands; den: 1, or its viewport's ---- */
/* which way, and how far, from where the pointer is: beside the two points it measures across or up, off their slope it measures along them */
function bimLdrDimAt(a,b,p){
  var dx=b[0]-a[0],dy=b[1]-a[1],L=Math.sqrt(dx*dx+dy*dy)||1,flat=Math.abs(dy)<0.01,up=Math.abs(dx)<0.01;
  var inX=p[0]>=Math.min(a[0],b[0])&&p[0]<=Math.max(a[0],b[0]),inY=p[1]>=Math.min(a[1],b[1])&&p[1]<=Math.max(a[1],b[1]);
  if(flat||(!up&&inX&&!inY))return {dk:'h',off:bimLdrR(p[1]-a[1])};
  if(up||(inY&&!inX))return {dk:'v',off:bimLdrR(p[0]-a[0])};
  return {dk:'al',off:bimLdrR((-(p[0]-a[0])*dy+(p[1]-a[1])*dx)/L)};
}
/* its line's two ends, the length on the paper, and the turn of its words, in degrees, never upside down */
function bimLdrDimLine(n){
  var a=[n.x,n.y],b=[n.x+n.w,n.y+n.h],L,c,d,g;
  if(n.dk==='h'){c=[a[0],a[1]+n.off];d=[b[0],a[1]+n.off];}
  else if(n.dk==='v'){c=[a[0]+n.off,a[1]];d=[a[0]+n.off,b[1]];}
  else{L=Math.sqrt(n.w*n.w+n.h*n.h)||1;c=[a[0]-n.h/L*n.off,a[1]+n.w/L*n.off];d=[b[0]-n.h/L*n.off,b[1]+n.w/L*n.off];}
  g=Math.atan2(d[1]-c[1],d[0]-c[0])*180/Math.PI;
  if(g>90-1e-6)g-=180;else if(g<-90-1e-6)g+=180;
  if(Math.abs(g-90)<1e-6)g=-90;
  return {a:a,b:b,c:c,d:d,len:Math.sqrt((d[0]-c[0])*(d[0]-c[0])+(d[1]-c[1])*(d[1]-c[1])),deg:g};
}
/* its value in metres: what it measures of the model, or of the paper itself. ky: a view from above that is not quite straight down draws its
   depth short by that much (a top view saved in the drawing looks down at 87 degrees) */
function bimLdrDimVal(n){
  var D=bimLdrDimLine(n),dx=D.d[0]-D.c[0],dy=(D.d[1]-D.c[1])*(n.ky>0?n.ky:1);
  return Math.sqrt(dx*dx+dy*dy)*(n.den>0?n.den:1)/1000;
}
/* what a view's camera makes of lengths: 1, or the depth's correction; null where it looks at an angle and a length would read wrong */
function bimLdrFlat(cam){
  var s=Math.abs(Math.sin(cam.pitch));
  if(s<0.01)return 1;
  return s>0.99?bimLdrR6(1/s):null;
}
/* dimensions kept on what they measure when their viewport moves, is sized, panned or takes another scale; one moved itself measures its new place.
   One whose viewport is gone stays, with the scale it had. Changes the list's own objects. */
function bimLdrDimSync(objs){
  var F={};
  objs.forEach(function(n){if(n.t==='map')F[n.id]=n;});
  objs.forEach(function(n){
    var f,s,a,b;
    if(n.t!=='dim'||!n.fr)return;
    f=F[n.fr];
    if(!f||(n.fv&&n.fv!==f.src)){delete n.fr;delete n.fv;delete n.fs;delete n.m;return;}
    s=[f.x,f.y,f.w,f.h,f.den,f.px||0,f.py||0];
    if(n.fs&&n.m&&s.some(function(v,i){return Math.abs(v-n.fs[i])>1e-6;})){
      a=bimLdrToPaper(f,[n.m[0],n.m[1]]);b=bimLdrToPaper(f,[n.m[2],n.m[3]]);
      n.x=bimLdrR(a[0]);n.y=bimLdrR(a[1]);n.w=bimLdrR(b[0]-a[0]);n.h=bimLdrR(b[1]-a[1]);
    }else{
      a=bimLdrToView(f,[n.x,n.y]);b=bimLdrToView(f,[n.x+n.w,n.y+n.h]);
      if(!n.m||[a[0],a[1],b[0],b[1]].some(function(v,i){return Math.abs(v-n.m[i])>1.5e-3*f.den/1000;}))n.m=[bimLdrR6(a[0]),bimLdrR6(a[1]),bimLdrR6(b[0]),bimLdrR6(b[1])];
    }
    n.fs=s;n.fv=f.src;n.den=f.den;
  });
  return objs;
}
/* what a finished tool leaves: an object without its id and layer, or null when it has no size. pts: its points, mm */
function bimLdrMake(tool,pts,o){
  var a=pts[0],b=pts[1],r,D;
  o=o||{};
  if(!a)return null;
  if(tool==='text')return o.s?{t:'text',x:bimLdrR(a[0]),y:bimLdrR(a[1]),w:80,h:5,s:o.s,fs:o.fs||10,fit:'auto-w'}:null;
  if(!b)return null;
  if(tool==='pline'){
    pts=pts.filter(function(p,i){return !i||Math.abs(p[0]-pts[i-1][0])+Math.abs(p[1]-pts[i-1][1])>1e-6;});
    return pts.length>1?(D=bimLdrPline(pts,o.closed),D.sw=0.35,D):null;
  }
  if(tool==='line'||tool==='arrow'){
    if(Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1])<1e-6)return null;
    r={t:'line',x:bimLdrR(a[0]),y:bimLdrR(a[1]),w:bimLdrR(b[0]-a[0]),h:bimLdrR(b[1]-a[1]),sw:0.35};
    if(tool==='arrow')r.a0=true;   /* a leader's head is where it starts, on what it names */
    return r;
  }
  if(tool==='circle'){
    r=Math.sqrt((b[0]-a[0])*(b[0]-a[0])+(b[1]-a[1])*(b[1]-a[1]));
    return r<0.25?null:{t:'ellipse',x:bimLdrR(a[0]-r),y:bimLdrR(a[1]-r),w:bimLdrR(2*r),h:bimLdrR(2*r),fill:'none',stroke:'#0b0b0b',sw:0.35};
  }
  if(tool==='rect'||tool==='map'){
    if(Math.abs(b[0]-a[0])<(tool==='map'?10:0.5)||Math.abs(b[1]-a[1])<(tool==='map'?10:0.5))return null;
    r={t:tool,x:bimLdrR(Math.min(a[0],b[0])),y:bimLdrR(Math.min(a[1],b[1])),w:bimLdrR(Math.abs(b[0]-a[0])),h:bimLdrR(Math.abs(b[1]-a[1]))};
    if(tool==='rect'){r.fill='none';r.stroke='#0b0b0b';r.sw=0.35;}
    return r;
  }
  if(tool==='dim'){
    if(!pts[2]||Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1])<0.01)return null;
    D=bimLdrDimAt(a,b,pts[2]);
    r={t:'dim',x:bimLdrR(a[0]),y:bimLdrR(a[1]),w:bimLdrR(b[0]-a[0]),h:bimLdrR(b[1]-a[1]),dk:D.dk,off:D.off,den:1};
    if(o.frame){r.fr=o.frame.id;r.den=o.frame.den;if(o.ky>1)r.ky=o.ky;}
    return bimLdrDimLine(r).len<0.01?null:r;
  }
  return null;
}

/* ---- as SVG, in millimetres, for the screen and for the print alike. ox, oy: the corner it is drawn from ---- */
function bimLdrPlineSvg(n,ox,oy,hit){
  var P=bimLdrPlinePts(n).map(function(p){return bimLdrR(p[0]-ox)+','+bimLdrR(p[1]-oy);}).join(' '),g=n.cl?'polygon':'polyline';
  return '<'+g+' points="'+P+'" fill="'+(n.cl&&n.fill&&n.fill!=='none'?n.fill:'none')+'"'+(n.fop!=null&&n.fop<1?' fill-opacity="'+n.fop+'"':'')+' stroke="'+(n.stroke||'none')+'" stroke-width="'+n.sw+'" stroke-linejoin="round"/>'+
    (hit?'<'+g+' class="a3d-clb-dhit" points="'+P+'" fill="none" stroke="transparent" stroke-width="3.5"/>':'');
}
function bimLdrDimSvg(n,txt,ox,oy,hit){
  var D=bimLdrDimLine(n),h=n.th||2.5,s='',m=[(D.c[0]+D.d[0])/2-ox,(D.c[1]+D.d[1])/2-oy],g=D.deg*Math.PI/180,col=n.col||'#0b0b0b';
  function ln(p,q,w){s+='<line x1="'+bimLdrR(p[0]-ox)+'" y1="'+bimLdrR(p[1]-oy)+'" x2="'+bimLdrR(q[0]-ox)+'" y2="'+bimLdrR(q[1]-oy)+'" stroke="'+col+'" stroke-width="'+w+'"/>';}
  function ext(p,q){   /* the line out to it: starts 1 mm off what is measured, ends 1.5 mm past the dimension's line */
    var dx=q[0]-p[0],dy=q[1]-p[1],L=Math.sqrt(dx*dx+dy*dy);
    if(L<1)return;
    ln([p[0]+dx/L,p[1]+dy/L],[q[0]+dx/L*1.5,q[1]+dy/L*1.5],0.18);
  }
  ext(D.a,D.c);ext(D.b,D.d);ln(D.c,D.d,0.18);
  [D.c,D.d].forEach(function(p){var c=Math.cos(g-Math.PI/4),q=Math.sin(g-Math.PI/4);ln([p[0]-c,p[1]-q],[p[0]+c,p[1]+q],0.35);});   /* the oblique strokes */
  s+='<text transform="translate('+bimLdrR(m[0]+Math.sin(g)*h*0.35)+' '+bimLdrR(m[1]-Math.cos(g)*h*0.35)+') rotate('+bimLdrR(D.deg)+')" text-anchor="middle" font-size="'+h+'" fill="'+col+'" stroke="#ffffff" stroke-width="0.8" paint-order="stroke" stroke-linejoin="round">'+txt+'</text>';
  if(hit)s+='<line class="a3d-clb-dhit" x1="'+bimLdrR(D.c[0]-ox)+'" y1="'+bimLdrR(D.c[1]-oy)+'" x2="'+bimLdrR(D.d[0]-ox)+'" y2="'+bimLdrR(D.d[1]-oy)+'" stroke="transparent" stroke-width="4"/>';
  return s;
}
/* a page fitted into w by h px with a margin, at k px to the millimetre; and a zoom step, kept between the least and the most */
function bimLdrFit(w,h,pw,ph,k,mg){return Math.max(0.05,Math.min(4,(w-2*mg)/(pw*k),(h-2*mg)/(ph*k)));}
function bimLdrZoom(z,f,fit){return Math.max(Math.min(0.25,fit),Math.min(12,z*f));}

/* ---- grips: the points of an object that can be dragged, and the object with one of them moved. A corner keeps the one across from it ---- */
function bimLdrGrips(n){
  var D;
  if(n.t==='fig'||(n.t==='text'&&(n.fit==='auto-w'||!(n.fit==='fixed'||bimTsIs(n)))))return [];   /* __acad3dV418: a text frame has corners */
  if(n.t==='mk'&&(n.k==='pen'||n.k==='note'||n.k==='punch'))return [];
  if(n.fx)return [];   /* __acad3dV428: locked */   /* __acad3dV421 */
  if(n.t==='mk'&&n.k==='call')return [[n.x,n.y],[n.x+n.w,n.y],[n.x+n.w,n.y+n.h],[n.x,n.y+n.h],[n.x+n.tx,n.y+n.ty]].concat(n.cw?[[n.x+n.tx+n.cw/2,n.y+n.ty+n.ch/2]]:[]);
  if(n.t==='line')return [[n.x,n.y],[n.x+n.w,n.y+n.h]];
  if(n.t==='pline'||(n.t==='mk'&&n.pts))return bimLdrPlinePts(n);
  if(n.t==='dim'){D=bimLdrDimLine(n);return [D.a,D.b,[(D.c[0]+D.d[0])/2,(D.c[1]+D.d[1])/2]];}
  return [[n.x,n.y],[n.x+n.w,n.y],[n.x+n.w,n.y+n.h],[n.x,n.y+n.h]];
}
function bimLdrGripTo(n,i,p){
  var c=JSON.parse(JSON.stringify(n)),P,q,k,L,A,B;
  if(n.t==='line'||(n.t==='dim'&&i<2)){
    A=i===0?p:[n.x,n.y];B=i===0?[n.x+n.w,n.y+n.h]:p;
    c.x=bimLdrR(A[0]);c.y=bimLdrR(A[1]);c.w=bimLdrR(B[0]-A[0]);c.h=bimLdrR(B[1]-A[1]);
    if(n.t==='dim'&&bimLdrDimLine(c).len<0.01)return n;
    return c;
  }
  if(n.t==='dim'){
    L=Math.sqrt(n.w*n.w+n.h*n.h)||1;
    c.off=bimLdrR(n.dk==='h'?p[1]-n.y:n.dk==='v'?p[0]-n.x:(-(p[0]-n.x)*n.h+(p[1]-n.y)*n.w)/L);
    return c;
  }
  if(n.t==='mk'&&n.k==='call'&&i===5){c.cw=bimLdrR(Math.max(2,2*Math.abs(p[0]-n.x-n.tx)));c.ch=bimLdrR(Math.max(2,2*Math.abs(p[1]-n.y-n.ty)));return c;}   /* __acad3dV428: its cloud's size */
  if(n.t==='mk'&&n.k==='call'&&i===4){c.tx=bimLdrR(p[0]-n.x);c.ty=bimLdrR(p[1]-n.y);return c;}
  if(n.t==='pline'||(n.t==='mk'&&n.pts)){
    P=bimLdrPlinePts(n);P[i]=p;q=bimLdrPline(P,n.cl);
    c.x=q.x;c.y=q.y;c.w=q.w;c.h=q.h;c.pts=q.pts;if(n.ho)bimMeSet(c,bimMeHoles(n));   /* __acad3dV431: what is cut out stays where it is */
    return c;
  }
  q=bimLdrGrips(n)[(i+2)%4];
  c.x=bimLdrR(Math.min(p[0],q[0]));c.y=bimLdrR(Math.min(p[1],q[1]));
  c.w=bimLdrR(Math.max(n.t==='map'?10:0.5,Math.abs(p[0]-q[0])));c.h=bimLdrR(Math.max(n.t==='map'?10:0.5,Math.abs(p[1]-q[1])));
  if(n.t==='mk'&&n.k==='call'){c.tx=bimLdrR(n.x+n.tx-c.x);c.ty=bimLdrR(n.y+n.ty-c.y);}   /* what it points at stays */
  if(n.t==='map'){k=n.den/1000;c.px=bimLdrR((n.px||0)+(c.x+c.w/2-n.x-n.w/2)*k);c.py=bimLdrR((n.py||0)-(c.y+c.h/2-n.y-n.h/2)*k);}   /* its border moves, the view in it stays, at its scale */
  return c;
}
/* a box dragged over the page: to the right it takes what is wholly in it, to the left all it touches. L: [[id, box]] */
function bimLdrBoxPick(L,a,b){
  var x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),y0=Math.min(a[1],b[1]),y1=Math.max(a[1],b[1]),all=b[0]>=a[0];
  return L.filter(function(q){
    var c=q[1];
    return all?(c.x>=x0&&c.x+c.w<=x1&&c.y>=y0&&c.y+c.h<=y1):(c.x<=x1&&c.x+c.w>=x0&&c.y<=y1&&c.y+c.h>=y0);
  }).map(function(q){return q[0];});
}
/* what the line at the foot says while a tool is in hand */
function bimLdrSay(tool,n,imp){
  if(bimMkIs(tool))return bimMkSay(tool,n);   /* __acad3dV421 */
  if(tool==='line'||tool==='pline')return n<1?(tool==='line'?'Line':'Polyline')+': click the first point':
    (tool==='line'?'Line':'Polyline')+': next point, or type '+(imp?'2 or 2<30':'50 or 50<30')+(n>1?'. Enter ends it':'')+(n>2?', C closes it':'')+(n>1?', U takes a point back':'');
  if(tool==='rect')return n<1?'Rectangle: click a corner':'Rectangle: click the opposite corner, or type '+(imp?'3,2':'60,40');
  if(tool==='tframe')return n<1?'Text frame: click a corner':'Text frame: click the opposite corner, or type '+(imp?'3,2':'60,40');
  if(tool==='circle')return n<1?'Circle: click its centre':'Circle: click a point on it, or type its radius';
  if(tool==='arrow')return n<1?'Arrow: click what it points at':'Arrow: click where it starts from';
  if(tool==='text')return 'Text: click where it goes';
  if(tool==='smark')return 'Detail mark: click where it goes, then pick the sheet it is on';   /* __acad3dV432 */
  if(tool==='map')return n<1?'Viewport: click a corner of the new viewport':'Viewport: click the opposite corner, or type '+(imp?'8,5':'180,120');
  if(tool==='dim')return n<1?'Dimension: click the first point; inside a viewport it catches the model':n<2?'Dimension: click the second point':'Dimension: click where its line goes';
  return 'Sheet: pick a tool, or click something to change it. Double-click a viewport to pan and zoom in it';
}
export {
  BIM_LDR_TOOLS, bimLdrAlias, bimLdrBoxPick, bimLdrCatch, bimLdrDimSvg, bimLdrDimSync, bimLdrDimVal,
  bimLdrFit, bimLdrFlat, bimLdrFrameOf, bimLdrGripTo, bimLdrGrips, bimLdrIn, bimLdrMake, bimLdrMany,
  bimLdrOrtho, bimLdrPan, bimLdrPline, bimLdrPlinePts, bimLdrPlineSvg, bimLdrPoints, bimLdrPtsValid, bimLdrR,
  bimLdrSay, bimLdrScale, bimLdrToPaper, bimLdrToView, bimLdrToolOf, bimLdrTyped, bimLdrZoom
};
