import { bimRvIs } from './revisions.js';
import { bimPuDay, bimPuNo } from './page-punch.js';

/* page-markup.js -- __acad3dV421: marking up a page of the set (docs/work-orders/v421/SPEC.md), the part that needs no page: the kinds, what a file may
   hold of one, its outline, and what a length, an area and a count come to. Millimetres on the paper, as every object of a sheet.
   A markup is an object of the sheet, {t:'mk', k: its kind}. Beside its place: by and at, who made it and when; s, its words; st, its status;
   rp, what was answered; col, sw, ts, its colour, line and size of words. Functions, not tables, for what a file is read with: that is early. */
/* the kinds: [key, name, colour, line mm, size of words pt] */
function bimMkKinds(){
  return [['cloud','Cloud','#d0021b',0.5,9],['call','Callout','#d0021b',0.35,9],['hi','Highlight','#f5e000',0,9],['pen','Pen','#d0021b',0.5,9],['note','Note','#f2c230',0.25,9],
    ['stamp','Stamp','#1e8c3a',0.7,9],['cnt','Count','#c25e00',0.35,7],['len','Length','#1e48c8',0.35,9],['area','Area','#1e48c8',0.35,9],['punch','Punch item','#d0021b',0.35,9]];   /* __acad3dV427 */
}
function bimMkKind(k){var L=bimMkKinds(),i;for(i=0;i<L.length;i++)if(L[i][0]===k)return L[i];return null;}
function bimMkStats(){return [['open','Open'],['acc','Accepted'],['rej','Rejected'],['done','Completed']];}
function bimMkStat(k){var L=bimMkStats(),i;for(i=0;i<L.length;i++)if(L[i][0]===k)return L[i][1];return 'Open';}
/* the stamps to choose from, and their colours: yes is green, not yet orange, no red, seen blue */
function bimMkStamps(){return [['Approved','#1e8c3a'],['Approved as noted','#1e8c3a'],['Revise and resubmit','#c25e00'],['Rejected','#c4122f'],['Reviewed','#1e48c8'],['For information','#1e48c8'],['Void','#c4122f']];}
/* the tools, as layout-draw.js has its own: [key, name, the letters typed for it, how many points; 0: as many as one likes] */
var BIM_MK_TOOLS=[['mkcloud','Cloud',['CLOUD','REVCLOUD'],2],['mkring','Cloud by points',['CLOUDP'],0],['mkcall','Callout',['CALLOUT','MLD','MLEADER'],2],['mkhi','Highlight',['HI','HIGHLIGHT'],2],
  ['mkpen','Pen',['PEN','SKETCH'],1],['mknote','Note',['NOTE'],1],['mkpunch','Punch item',['PUNCH','SNAG'],1],['mkstamp','Stamp',['STAMP'],1],['mkcnt','Count',['COUNT'],0],['mklen','Length',['DIST','LENGTH'],0],['mkarea','Area',['AREA','AA'],0]];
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
    if(bimMkStats().some(function(x){return x[0]===q.st;}))r.st=q.st;
    if(r.s||r.st)out.push(r);
  });
  return out;
}
/* n, as a file has it, onto its good record r, which has its place already. pts: how points are read (layout-draw.js). false: it is not one */
function bimMkKeep(n,r,pts){
  var K=bimMkKind(n.k),P,ok,s,L;
  if(!K)return false;
  r.k=n.k;
  if(/^(pen|cnt|len|area)$/.test(n.k)||(n.k==='cloud'&&n.pts)){
    P=n.k==='cnt'&&Array.isArray(n.pts)&&n.pts.length===1?pts([n.pts[0],n.pts[0]]):pts(n.pts);   /* one thing counted is a count */
    if(!P||(P.length<3&&/^(area|cloud)$/.test(n.k)))return false;
    r.pts=n.k==='cnt'&&n.pts.length===1?[P[0]]:P;
  }
  if(n.k==='call'){r.tx=bimMkNum(n.tx,-20000,20000,-10);r.ty=bimMkNum(n.ty,-20000,20000,10);}
  r.col=typeof n.col==='string'&&/^#[0-9a-fA-F]{6}$/.test(n.col)?n.col.toLowerCase():K[2];
  r.sw=bimMkNum(n.sw,0,10,K[3]);r.ts=bimMkNum(n.ts,3,200,K[4]);
  if((s=bimMkText(n.s,2000)).trim())r.s=s;
  if((s=bimMkLine(n.sub,120)))r.sub=s;
  if((s=bimMkLine(n.by,80)))r.by=s;
  if((s=bimMkWhen(n.at)))r.at=s;
  if(n.st!=='open'&&bimMkStats().some(function(x){return x[0]===n.st;}))r.st=n.st;
  if(n.k==='cloud'&&bimRvIs(n.rv))r.rv=n.rv;   /* __acad3dV422: the revision it is about */
  L=bimMkAnswers(n.rp);if(L.length)r.rp=L;
  if((s=bimMkLine(n.to,80)))r.to=s;   /* __acad3dV427: who it is for, when it is due, its number on the punch list */
  if((s=bimPuDay(n.due)))r.due=s;
  if((s=bimPuNo(n.no)))r.no=s;
  if(/^(cnt|len|area)$/.test(n.k)){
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
  BIM_MK_TOOLS, bimMkArc, bimMkCloud, bimMkCsv, bimMkEdge, bimMkHalf, bimMkInk, bimMkIs, bimMkKeep, bimMkKind,
  bimMkLine, bimMkLong, bimMkMid, bimMkRing, bimMkStamps, bimMkStat, bimMkStats, bimMkThin, bimMkWide
};
