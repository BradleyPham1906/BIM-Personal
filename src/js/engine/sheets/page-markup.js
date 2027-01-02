import { bimRvIs } from './revisions.js';
import { bimPuDay, bimPuNo } from './page-punch.js';
import { bimMoIs, bimMoStats, bimMoVals } from './markup-own.js';
import { bimMeKeep, bimMeSpoke } from './measures.js';
import { bimMsIs, bimMsName } from './mark-symbols.js';

/* page-markup.js -- __acad3dV421: marking up a page of the set (docs/work-orders/v421/SPEC.md), the part that needs no page: the kinds, what a file may
   hold of one, its outline, and what a length, an area and a count come to. Millimetres on the paper, as every object of a sheet.
   A markup is an object of the sheet, {t:'mk', k: its kind}. Beside its place: by and at, who made it and when; s, its words; st, its status;
   rp, what was answered; col, sw, ts, its colour, line and size of words. Functions, not tables, for what a file is read with: that is early. */
/* the kinds: [key, name, colour, line mm, size of words pt] */
function bimMkKinds(){
  return [['cloud','Cloud','#d0021b',0.5,9],['call','Callout','#d0021b',0.35,9],['hi','Highlight','#f5e000',0,9],['pen','Pen','#d0021b',0.5,9],['note','Note','#f2c230',0.25,9],
    ['stamp','Stamp','#1e8c3a',0.7,9],['cnt','Count','#c25e00',0.35,7],['len','Length','#1e48c8',0.35,9],['area','Area','#1e48c8',0.35,9],['punch','Punch item','#d0021b',0.35,9],   /* __acad3dV427 */
    ['line','Line','#d0021b',0.5,9],['arc','Arc','#d0021b',0.5,9],['box','Rectangle','#d0021b',0.5,9],['ell','Ellipse','#d0021b',0.5,9],['pgn','Polygon','#d0021b',0.5,9],['sym','Symbol','#1e48c8',0.35,9],['ang','Angle','#1e48c8',0.35,9],['rad','Radius','#1e48c8',0.35,9]];/* __acad3dV431 */   /* __acad3dV428 */
}
function bimMkKind(k){var L=bimMkKinds(),i;for(i=0;i<L.length;i++)if(L[i][0]===k)return L[i];return null;}
function bimMkStats(){return [['open','Open'],['acc','Accepted'],['rej','Rejected'],['done','Completed']].concat(bimMoStats().map(function(q){return [q.id,q.nm];}));}   /* __acad3dV429: and the project's own */
function bimMkStat(k){var L=bimMkStats(),i;for(i=0;i<L.length;i++)if(L[i][0]===k)return L[i][1];return 'Open';}
/* the stamps to choose from, and their colours: yes is green, not yet orange, no red, seen blue */
function bimMkStamps(){return [['Approved','#1e8c3a'],['Approved as noted','#1e8c3a'],['Revise and resubmit','#c25e00'],['Rejected','#c4122f'],['Reviewed','#1e48c8'],['For information','#1e48c8'],['Void','#c4122f']];}
/* the tools, as layout-draw.js has its own: [key, name, the letters typed for it, how many points; 0: as many as one likes] */
var BIM_MK_TOOLS=[['mkcloud','Cloud',['CLOUD','REVCLOUD'],2],['mkring','Cloud by points',['CLOUDP'],0],['mkcall','Callout',['CALLOUT','MLD','MLEADER'],2],['mkhi','Highlight',['HI','HIGHLIGHT'],2],
  ['mkpen','Pen',['PEN','SKETCH'],1],['mknote','Note',['NOTE'],1],['mkpunch','Punch item',['PUNCH','SNAG'],1],['mkstamp','Stamp',['STAMP'],1],['mkcnt','Count',['COUNT'],0],['mklen','Length',['DIST','LENGTH'],0],['mkarea','Area',['AREA','AA'],0],
  /* __acad3dV428: 'row', one in the row; 'shape', in its Shapes menu; 'put', only from the Tools tab */
  ['mkplus','Cloud and words',['CLOUDPLUS'],3],['mkline','Line',['MKL'],0,'shape'],['mkarrow','Arrow',['MKA'],2,'shape'],['mkarc','Arc',['MKARC'],3,'shape'],['mkbox','Rectangle',['MKREC'],2,'shape'],['mkell','Ellipse',['MKEL'],2,'shape'],
  ['mkpgn','Polygon',['MKPOL'],0,'shape'],['mkput','Kept tool',[],1,'put'],
  /* __acad3dV431: 'meas', in its Measures menu */
  ['mkper','Perimeter',['PERIM'],0,'meas'],['mkroom','Room area',['ROOMAREA'],1,'meas'],['mkcut','Cut out of an area',['CUTOUT'],0,'meas'],['mkvol','Volume',['VOL'],0,'meas'],['mkang','Angle',['ANG'],3,'meas'],['mkrad','Radius',['RAD'],3,'meas'],['mkleg','Legend or list',[],1,'put']];
function bimMkIs(tool){return String(tool).indexOf('mk')===0;}

/* ---- what is kept ---- */
function bimMkText(v,most){return typeof v==='string'?v.replace(/\r/g,'').slice(0,most):'';}
function bimMkLine(v,most){return bimMkText(v,2000).replace(/\s+/g,' ').trim().slice(0,most);}
function bimMkWhen(v){return typeof v==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?Z$/.test(v)?v:'';}
function bimMkNum(v,lo,hi,d){v=typeof v==='number'&&isFinite(v)?v:d;return Math.max(lo,Math.min(hi,Math.round(v*1000)/1000));}
function bimMkAnswers(L){
  var out=[];
  (Array.isArray(L)?L:[]).forEach(function(q){
    var r,s;
    if(!q||typeof q!=='object'||out.length>=100)return;
    s=bimMkText(q.s,1000).trim();r={by:bimMkLine(q.by,80),at:bimMkWhen(q.at)};
    if(s)r.s=s;
    if(bimMoIs(q.st)||bimMkStats().some(function(x){return x[0]===q.st;}))r.st=q.st;
    if(r.s||r.st)out.push(r);
  });
  return out;
}
/* n, as a file has it, onto its good record r, which has its place already. pts: how points are read (layout-draw.js). false: it is not one */
function bimMkKeep(n,r,pts){
  var K=bimMkKind(n.k),P,ok,s,L;
  if(!K)return false;
  r.k=n.k;
  if(/^(pen|cnt|len|area|line|arc|pgn|ang|rad)$/.test(n.k)||(n.k==='cloud'&&n.pts)){
    P=n.k==='cnt'&&Array.isArray(n.pts)&&n.pts.length===1?pts([n.pts[0],n.pts[0]]):pts(n.pts);   /* one thing counted is a count */
    if(!P||(P.length<3&&/^(area|cloud|pgn|arc|ang|rad)$/.test(n.k))||(/^(arc|ang|rad)$/.test(n.k)&&P.length!==3))return false;
    r.pts=n.k==='cnt'&&n.pts.length===1?[P[0]]:P;
  }
  if(n.k==='call'){r.tx=bimMkNum(n.tx,-20000,20000,-10);r.ty=bimMkNum(n.ty,-20000,20000,10);}
  /* __acad3dV428: the cloud a callout points at, round that point; an arrow's head; a symbol's key; its subject, how its line is drawn, what fills it */
  if(n.k==='call'&&n.cw>0&&n.ch>0){r.cw=bimMkNum(n.cw,2,20000,20);r.ch=bimMkNum(n.ch,2,20000,12);}
  if(n.k==='line'&&n.ar===true)r.ar=true;
  if(n.k==='sym'){if(!bimMsIs(n.sy))return false;r.sy=n.sy;}
  if((s=bimMkLine(n.sj,60)))r.sj=s;
  if(bimMkDashes().some(function(q){return q[0]&&q[0]===n.ls;})&&bimMkLined(n.k))r.ls=n.ls;
  if(bimMkFills().some(function(q){return q[0]&&q[0]===n.fi;})&&bimMkFilled(n))r.fi=n.fi;
  r.col=typeof n.col==='string'&&/^#[0-9a-fA-F]{6}$/.test(n.col)?n.col.toLowerCase():K[2];
  r.sw=bimMkNum(n.sw,0,10,K[3]);r.ts=bimMkNum(n.ts,3,200,K[4]);
  if((s=bimMkText(n.s,2000)).trim())r.s=s;
  if((s=bimMkLine(n.sub,120)))r.sub=s;
  if((s=bimMkLine(n.by,80)))r.by=s;
  if((s=bimMkWhen(n.at)))r.at=s;
  if(n.st!=='open'&&(bimMoIs(n.st)||bimMkStats().some(function(x){return x[0]===n.st;})))r.st=n.st;   /* __acad3dV429: a project's own is read before its list is */
  if((s=bimMoVals(n.cv)))r.cv=s;
  if((s=bimMkLine(n.fk,80)))r.fk=s;   /* __acad3dV435: its name in the PDF it came in */
  if(n.k==='cloud'&&bimRvIs(n.rv))r.rv=n.rv;   /* __acad3dV422: the revision it is about */
  L=bimMkAnswers(n.rp);if(L.length)r.rp=L;
  if((s=bimMkLine(n.to,80)))r.to=s;   /* __acad3dV427: who it is for, when it is due, its number on the punch list */
  if((s=bimPuDay(n.due)))r.due=s;
  if((s=bimPuNo(n.no)))r.no=s;
  if(/^(cnt|len|area|ang|rad)$/.test(n.k)){
    bimMeKeep(n,r,pts);   /* __acad3dV431 */
    r.den=bimMkNum(n.den,1,1e8,1);
    if(typeof n.ky==='number'&&n.ky>1&&n.ky<1.1)r.ky=n.ky;
    if(n.k!=='cnt'&&!n.fr&&typeof n.pp==='string'&&/^e\d{1,6}$/.test(n.pp))r.pp=n.pp;   /* __acad3dV425: the page of a PDF it measures */
    ok=function(A,k){return Array.isArray(A)&&A.length===k&&A.every(function(v){return typeof v==='number'&&isFinite(v);});};
    if(typeof n.fr==='string'&&/^e\d{1,6}$/.test(n.fr)){
      r.fr=n.fr;
      if(ok(n.m,r.pts.length*2)&&ok(n.fs,7)){r.m=n.m.slice();r.fs=n.fs.slice();if(typeof n.fv==='string')r.fv=n.fv.slice(0,120);}
    }
  }
  return true;
}

/* ---- __acad3dV428: how it is drawn ---- */
function bimMkDashes(){return [['','Solid'],['dash','Dashed',[3,1.8]],['dot','Dotted',[0.05,1.6]],['dashdot','Dash and dot',[4,1.4,0.05,1.4]]];}
function bimMkFills(){return [['','None'],['solid','Solid'],['diag','Lines /'],['back','Lines \\'],['cross','Crossed'],['flat','Level lines']];}
function bimMkLined(k){return /^(cloud|call|pen|len|area|line|arc|box|ell|pgn|ang|rad)$/.test(k);}
function bimMkFilled(n){return /^(cloud|area|box|ell|pgn)$/.test(n.k);}
/* its dashes in mm, longer for a heavier line; null: an unbroken one */
function bimMkDash(n){
  var q=n.ls?bimMkDashes().filter(function(x){return x[0]===n.ls;})[0]:null,k=Math.max(1,(n.sw||0)/0.5);
  return q&&q[2]?q[2].map(function(v){return bimMkR(v*k);}):null;
}
/* lines through a ring P, gap mm apart, at deg: [[a, b]], inside it only */
function bimMkHatch(P,deg,gap,H){   /* H: rings cut out of it (V431) */
  var t=deg*Math.PI/180,c=Math.cos(t),s=Math.sin(t),Q=P.map(function(p){return [p[0]*c+p[1]*s,-p[0]*s+p[1]*c];}),y0=Infinity,y1=-Infinity,out=[],y,X,i,a,b;
  Q.forEach(function(q){y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1]);});
  gap=Math.max(gap,(y1-y0)/400);
  if(!(gap>0))return out;
  for(y=(Math.floor(y0/gap)+0.5)*gap;y<y1;y+=gap){
    X=[];
    for(i=0;i<Q.length;i++){a=Q[i];b=Q[(i+1)%Q.length];if((a[1]>y)!==(b[1]>y))X.push(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]));}
    (H||[]).forEach(function(R){R=R.map(function(p){return [p[0]*c+p[1]*s,-p[0]*s+p[1]*c];});R.forEach(function(u,j){var v=R[(j+1)%R.length];if((u[1]>y)!==(v[1]>y))X.push(u[0]+(y-u[1])*(v[0]-u[0])/(v[1]-u[1]));});});
    X.sort(function(u,v){return u-v;});
    for(i=0;i+1<X.length;i+=2)if(X[i+1]-X[i]>0.05)out.push([[X[i]*c-y*s,X[i]*s+y*c],[X[i+1]*c-y*s,X[i+1]*s+y*c]]);
  }
  return out;
}
/* an arc through three points, as short lines */
function bimMkArc3(a,m,b){
  var d=2*(a[0]*(m[1]-b[1])+m[0]*(b[1]-a[1])+b[0]*(a[1]-m[1])),q=function(p){return p[0]*p[0]+p[1]*p[1];},x,y,r,s,u,v,out=[],i,T=2*Math.PI;
  if(Math.abs(d)<1e-6)return [a,b];
  x=(q(a)*(m[1]-b[1])+q(m)*(b[1]-a[1])+q(b)*(a[1]-m[1]))/d;y=(q(a)*(b[0]-m[0])+q(m)*(a[0]-b[0])+q(b)*(m[0]-a[0]))/d;
  r=Math.sqrt(Math.pow(a[0]-x,2)+Math.pow(a[1]-y,2));s=Math.atan2(a[1]-y,a[0]-x);
  u=((Math.atan2(m[1]-y,m[0]-x)-s)%T+T)%T;v=((Math.atan2(b[1]-y,b[0]-x)-s)%T+T)%T;if(u>v)v-=T;
  for(i=0;i<=24;i++)out.push([x+r*Math.cos(s+v*i/24),y+r*Math.sin(s+v*i/24)]);
  return out;
}
/* the cloud a callout has round what it points at */
function bimMkCallBox(n){return n.cw?{x:n.x+n.tx-n.cw/2,y:n.y+n.ty-n.ch/2,w:n.cw,h:n.ch}:null;}
/* where all of it is: a callout's line and its cloud, an arc's belly. P: its points on the sheet */
function bimMkReach(n,P){
  var c=n.k==='call'?bimMkCallBox(n):null,L=[[n.x,n.y],[n.x+n.w,n.y+n.h]],X,Y,x,y;
  if(n.k==='call')L.push([n.x+n.tx,n.y+n.ty]);
  if(c)L.push([c.x,c.y],[c.x+c.w,c.y+c.h]);
  if((n.k==='arc'||n.k==='rad')&&P)L=bimMkArc3(P[0],P[1],P[2]).concat(n.k==='rad'&&bimMeSpoke(P)||[]);
  X=L.map(function(p){return p[0];});Y=L.map(function(p){return p[1];});
  x=Math.min.apply(null,X);y=Math.min.apply(null,Y);
  return {x:x,y:y,w:Math.max.apply(null,X)-x,h:Math.max.apply(null,Y)-y};
}
/* its name in a list: its subject when it has one */
function bimMkName(n){return n.sj||(n.k==='sym'?bimMsName(n.sy):n.k==='line'&&n.ar?'Arrow':n.k==='call'&&n.cw?'Cloud and words':n.k==='len'&&n.cl?'Perimeter':n.k==='area'&&n.dp?'Volume':bimMkKind(n.k)[1]);}

/* ---- its outline ---- */
function bimMkR(v){return Math.round(v*1000)/1000;}
/* twice the area a ring closes, with its sign: more than 0 when it goes round as a clock does, y being down */
function bimMkRing(P){var a=0,i,q;for(i=0;i<P.length;i++){q=P[(i+1)%P.length];a+=P[i][0]*q[1]-q[0]*P[i][1];}return a;}
/* a revision cloud round a ring: each side in arcs of about arc mm, which stand outwards whichever way the ring was drawn */
function bimMkCloud(P,arc){
  var L=bimMkRing(P)<0?P.slice().reverse():P,d='',i,j,a,b,dx,dy,n,x,y,r;
  for(i=0;i<L.length;i++){
    a=L[i];b=L[(i+1)%L.length];dx=b[0]-a[0];dy=b[1]-a[1];r=Math.sqrt(dx*dx+dy*dy);
    if(r<1e-6)continue;
    n=Math.max(1,Math.round(r/arc));
    if(!d)d='M'+bimMkR(a[0])+' '+bimMkR(a[1]);
    for(j=1;j<=n;j++){x=a[0]+dx*j/n;y=a[1]+dy*j/n;d+='A'+bimMkR(r/n*0.55)+' '+bimMkR(r/n*0.55)+' 0 0 1 '+bimMkR(x)+' '+bimMkR(y);}
  }
  return d?d+'Z':'';
}
function bimMkArc(P){
  var x=P.map(function(p){return p[0];}),y=P.map(function(p){return p[1];}),s=Math.min(Math.max.apply(null,x)-Math.min.apply(null,x),Math.max.apply(null,y)-Math.min.apply(null,y));
  return Math.max(1.2,Math.min(6,s/3));
}
/* a hand's line with fewer points: those within tol of the line between their neighbours left out (Douglas and Peucker, 1973), 400 at most */
function bimMkThin(P,tol){
  var keep=[],S,q,a,b,i,at,far,d,dx,dy,L,out;
  if(P.length<3)return P.slice();
  keep[0]=keep[P.length-1]=true;S=[[0,P.length-1]];
  while(S.length){
    q=S.pop();a=P[q[0]];b=P[q[1]];dx=b[0]-a[0];dy=b[1]-a[1];L=Math.sqrt(dx*dx+dy*dy);far=tol;at=-1;
    for(i=q[0]+1;i<q[1];i++){
      d=L<1e-9?Math.sqrt((P[i][0]-a[0])*(P[i][0]-a[0])+(P[i][1]-a[1])*(P[i][1]-a[1])):Math.abs((P[i][0]-a[0])*dy-(P[i][1]-a[1])*dx)/L;
      if(d>far){far=d;at=i;}
    }
    if(at>0){keep[at]=true;S.push([q[0],at],[at,q[1]]);}
  }
  out=P.filter(function(p,k){return keep[k];});
  return out.length>400?bimMkThin(P,tol*2):out;
}
/* a line through the points with its corners rounded, as a pen leaves it */
function bimMkInk(P){
  var d='M'+bimMkR(P[0][0])+' '+bimMkR(P[0][1]),i;
  for(i=1;i<P.length-1;i++)d+='Q'+bimMkR(P[i][0])+' '+bimMkR(P[i][1])+' '+bimMkR((P[i][0]+P[i+1][0])/2)+' '+bimMkR((P[i][1]+P[i+1][1])/2);
  return d+'L'+bimMkR(P[P.length-1][0])+' '+bimMkR(P[P.length-1][1]);
}
/* where a callout's line meets its box b, coming from p: the nearest point of its edge */
function bimMkEdge(b,p){
  var x=Math.max(b.x,Math.min(b.x+b.w,p[0])),y=Math.max(b.y,Math.min(b.y+b.h,p[1]));
  return [x,y];
}
/* the middle of a ring, by its area; of a flat one, the mean of its points */
function bimMkMid(P){
  var A=bimMkRing(P),x=0,y=0;
  if(Math.abs(A)<1e-6){P.forEach(function(p){x+=p[0]/P.length;y+=p[1]/P.length;});return [x,y];}
  P.forEach(function(p,i){var q=P[(i+1)%P.length],c=p[0]*q[1]-q[0]*p[1];x+=(p[0]+q[0])*c;y+=(p[1]+q[1])*c;});
  return [x/(3*A),y/(3*A)];
}
/* the point half way along a line of points */
function bimMkHalf(P){
  var L=[],sum=0,i,t;
  for(i=1;i<P.length;i++){L.push(Math.sqrt(Math.pow(P[i][0]-P[i-1][0],2)+Math.pow(P[i][1]-P[i-1][1],2)));sum+=L[i-1];}
  t=sum/2;
  for(i=0;i<L.length;i++){if(t<=L[i]&&L[i]>0)return [P[i][0]+(P[i+1][0]-P[i][0])*t/L[i],P[i][1]+(P[i+1][1]-P[i][1])*t/L[i]];t-=L[i];}
  return P[0];
}

/* ---- what is measured. den: the paper is 1 to den; ky: a view not quite from above draws its depth short by that much ---- */
/* metres along the points */
function bimMkLong(P,den,ky){
  var s=0,i,dx,dy;
  for(i=1;i<P.length;i++){dx=P[i][0]-P[i-1][0];dy=(P[i][1]-P[i-1][1])*(ky||1);s+=Math.sqrt(dx*dx+dy*dy);}
  return s*den/1000;
}
/* square metres inside them */
function bimMkWide(P,den,ky){return Math.abs(bimMkRing(P))/2*(ky||1)*den*den/1e6;}

/* ---- the list, as a table. rows: [[...]] ---- */
function bimMkCsv(rows){
  return rows.map(function(r){return r.map(function(v){
    v=String(v==null?'':v);
    if(/^[=+\-@\t]/.test(v)&&!/^-?[\d.]+$/.test(v))v="'"+v;   /* a spreadsheet runs what starts so */
    return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;
  }).join(',');}).join('\r\n');
}
export {
  BIM_MK_TOOLS, bimMkArc, bimMkArc3, bimMkCallBox, bimMkCloud, bimMkCsv, bimMkDash, bimMkDashes, bimMkEdge,
  bimMkFilled, bimMkFills, bimMkHalf, bimMkHatch, bimMkInk, bimMkIs, bimMkKeep, bimMkKind, bimMkLine,
  bimMkLined, bimMkMid, bimMkName, bimMkReach, bimMkRing, bimMkStamps, bimMkStat, bimMkStats, bimMkThin
};
