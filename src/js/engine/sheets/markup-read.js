import { bimLdrPline, bimLdrPlinePts } from './layout-draw.js';
import { bimPuDay, bimPuNo } from './page-punch.js';
import { bimMkThin } from './page-markup.js';
import { bimAnMine } from './markup-annot.js';

/* markup-read.js -- __acad3dV425 (docs/work-orders/v425/SPEC.md): the markups of a PDF as ours, the part that needs no page and no library. An
   annotation comes in as markup-across.js reads it: {sub, rect, rec: MarkupCraft's own record of it or null, cloudy, col, w, s, by, at, ink, vert,
   quads, off, rp: [{by, at, s, st}]}; points are the PDF's, in points from its corner. What comes out are objects of a sheet, in millimetres.
   What has no kind of ours stays in the page as it looks, and its words go on a note beside it: nothing is lost without a word. */
function bimMrNum(v){return typeof v==='number'&&isFinite(v);}
function bimMrPts(P){return Array.isArray(P)&&P.length&&P.every(function(p){return Array.isArray(p)&&p.length===2&&bimMrNum(p[0])&&bimMrNum(p[1]);})?P:null;}
function bimMrRect(r){return Array.isArray(r)&&r.length===4&&r.every(bimMrNum)?r:null;}
function bimMrCol(c,d){return typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)?c.toLowerCase():d;}
function bimMrStat(s){return {Accepted:'acc',Rejected:'rej',Completed:'done',Open:'open',None:'open',Cancelled:'open'}[s]||'';}
/* a date as we keep it, from ISO or from a PDF's D:20270102093000-05'00'; '' when it is neither */
function bimMrWhen(v){
  var m=/^D:(\d{4})(\d\d)?(\d\d)?(\d\d)?(\d\d)?(\d\d)?(?:([Z+-])(\d\d)?'?(\d\d)?)?/.exec(String(v||'')),t;
  t=m?Date.UTC(+m[1],(m[2]||1)-1,+(m[3]||1),+(m[4]||0),+(m[5]||0),+(m[6]||0))-(m[7]==='-'?-1:m[7]==='+'?1:0)*((+(m[8]||0))*60+(+(m[9]||0)))*60000:Date.parse(String(v||''));
  return isFinite(t)&&t>0&&t<253402300800000?new Date(t).toISOString().slice(0,19)+'Z':'';
}
/* MarkupCraft's record of a markup; null when it is not one, or another program has moved the markup since */
function bimMrRec(json,rect){
  var d;
  try{d=JSON.parse(json);}catch(e){return null;}
  if(!d||typeof d!=='object'||d.v!==1||typeof d.type!=='string')return null;
  if((d.pts&&!bimMrPts(d.pts))||(d.rect&&!bimMrRect(d.rect)))return null;
  if(bimMrRect(d.ar)&&bimMrRect(rect)&&d.ar.some(function(v,i){return Math.abs(v-rect[i])>0.75;}))return null;
  return d;
}
/* __acad3dV427: its place on the punch list, or its task: {no, to, due, st} */
function bimMrDo(d){
  var q=d&&(d.punch||d.task),o={};
  if(!q||typeof q!=='object')return o;
  if(d.punch&&bimPuNo(+q.n))o.no=+q.n;
  o.to=String((q.assignee&&q.assignee.name)||(typeof q.assignee==='string'?q.assignee:'')).replace(/\s+/g,' ').trim().slice(0,80);o.due=bimPuDay(q.due);
  o.st={'Ready for review':'done',Closed:'acc'}[q.status]||'';
  return o;
}
/* what it carries that ours have no place for, in words */
function bimMrMore(d){
  var L=[],k,q;
  function t(v){return String(v==null?'':v).replace(/\s+/g,' ').trim().slice(0,400);}
  function who(x){return (t(x.assignee&&x.assignee.name||x.assignee)?', for '+t(x.assignee.name||x.assignee):'')+(t(x.due)?', due '+t(x.due):'');}
  q=d.punch;if(q&&typeof q==='object'&&!bimMrDo(d).no)L.push('Punch item: '+(t(q.status)||'Open')+who(q));
  else if(q&&q.status==='In progress')L.push('In progress');
  q=d.task;if(q&&typeof q==='object')L.push('Task: '+(t(q.title)||'no title')+', '+(t(q.state)||'Open').toLowerCase()+who(q));
  q=d.decision;if(q&&typeof q==='object'&&t(q.text))L.push('Decision: '+t(q.text)+(t(q.by)?' ('+t(q.by)+')':''));
  if(t(d.link))L.push('Goes to sheet '+t(d.link));
  if(d.voice)L.push('A spoken note: it is in the PDF kept from the Markup tab');
  q=d.fields;if(q&&typeof q==='object')for(k in q)if(q.hasOwnProperty(k)&&t(q[k]))L.push(t(k)+': '+t(q[k]));
  return L;
}
/* an arc through three points, as short lines */
function bimMrArc(a,m,b){
  var d=2*(a[0]*(m[1]-b[1])+m[0]*(b[1]-a[1])+b[0]*(a[1]-m[1])),q=function(p){return p[0]*p[0]+p[1]*p[1];},x,y,r,s,u,v,out=[],i,T=2*Math.PI;
  if(Math.abs(d)<1e-6)return [a,b];
  x=(q(a)*(m[1]-b[1])+q(m)*(b[1]-a[1])+q(b)*(a[1]-m[1]))/d;y=(q(a)*(b[0]-m[0])+q(m)*(a[0]-b[0])+q(b)*(m[0]-a[0]))/d;
  r=Math.sqrt(Math.pow(a[0]-x,2)+Math.pow(a[1]-y,2));s=Math.atan2(a[1]-y,a[0]-x);
  u=((Math.atan2(m[1]-y,m[0]-x)-s)%T+T)%T;v=((Math.atan2(b[1]-y,b[0]-x)-s)%T+T)%T;if(u>v)v-=T;
  for(i=0;i<=24;i++)out.push([x+r*Math.cos(s+v*i/24),y+r*Math.sin(s+v*i/24)]);
  return out;
}
/* one annotation. C: {T: the page's own turn and place, as pdf.js gives it; rot: how it is turned}. -> {L: objects, note: a note for its words or null,
   stay: it keeps its look in the page}; null: nothing to do with it */
function bimMrOne(a,C){
  var K=25.4/72,T=C.T,d=a.rec,S=d&&d.style&&typeof d.style==='object'?d.style:{},ty=d?d.type:'',col=bimMrCol(d?S.color:a.col,''),w=(bimMrNum(d?S.width:a.w)?d?S.width:a.w:1)*K,
    fs=bimMrNum(S.fontSize)?S.fontSize:9,by=String(d?d.author||'':a.by||''),at=bimMrWhen(d?d.created||d.modified:a.at),st=bimMrStat(d?d.status:a.st)||'open',
    say=String(d?d.comment||'':a.s||'').trim(),todo=bimMrDo(d),rp=[],L=[],P,R,out={L:L,note:null,stay:false},full=d?bimMrPts(d.pts):null,n,r,x;
  if(a.off)return null;
  if(st==='open'&&todo.st)st=todo.st;
  function p(q){return [(T[0]*q[0]+T[2]*q[1]+T[4])*K,(T[1]*q[0]+T[3]*q[1]+T[5])*K];}
  function box(r){var u=p([r[0],r[1]]),v=p([r[2],r[3]]);return {x:Math.min(u[0],v[0]),y:Math.min(u[1],v[1]),w:Math.abs(u[0]-v[0]),h:Math.abs(u[1]-v[1])};}
  function put(o){if(bimMrNum(S.opacity)&&S.opacity<0.995&&o.k!=='hi')o.tr=Math.round(Math.max(0,Math.min(90,(1-S.opacity)*100)));L.push(o);return o;}
  function shape(o){if(col)o.stroke=col;o.sw=w;if(o.t!=='line'){o.fill=bimMrCol(S.fill,'none');o.fop=bimMrNum(S.fillOpacity)?S.fillOpacity:1;}return put(o);}
  function poly(Q,cl){var o=bimLdrPline(Q,cl);o.stroke='#0b0b0b';return o;}
  function mk(k,o,s){   /* one of ours, with all it says */
    o.t='mk';o.k=k;if(col)o.col=col;if(k!=='hi')o.sw=w;o.ts=fs;
    if(by)o.by=by;if(at)o.at=at;if(st!=='open')o.st=st;
    if(s)o.s=s;if(rp.length)o.rp=rp;
    if(todo.no)o.no=todo.no;if(todo.to)o.to=todo.to;if(todo.due)o.due=todo.due;
    return k==='note'&&o.beside?o:put(o);
  }
  function first(s){if(s)rp.unshift({by:by,at:at,s:s});}   /* said of it, and not drawn on the sheet: the first of its answers */
  (d?bimMrMore(d):[]).forEach(function(s){rp.push({by:by,at:at,s:s});});
  (a.rp||[]).forEach(function(q){
    var o={by:String(q.by||''),at:bimMrWhen(q.at),s:String(q.s||'').trim()},t=q.st?bimMrStat(q.st):'';
    if(t)o.st=t;
    if(t&&/^(.{0,40}\b(Accepted|Rejected|Completed|Open)\b.{0,90})$/.test(o.s)&&o.s.indexOf('\n')<0)o.s='';   /* only says the status again */
    if(!d&&t)st=t;
    if(o.s||o.st)rp.push(o);
  });
  if(a.mine&&(x=bimAnMine(a,C,rp))){   /* __acad3dV430: it was made here */
    if(st!=='open')x.st=st;
    if(rp.length)x.rp=rp;
    return {L:[x],note:null,stay:false};
  }
  P=full&&full.map(p);R=d&&bimMrRect(d.rect)?box(d.rect):null;
  if(d&&d.rot&&(+d.rot||0)!==(C.rot||0)&&/^(callout|stamp|text)$/.test(ty))ty='turned';
  /* ---- kinds both have ---- */
  if(ty==='cloudrect'&&R)mk('cloud',R,say);
  else if(ty==='cloud'&&P&&P.length>2)mk('cloud',bimLdrPline(P,false),say);
  else if(ty==='callout'&&R){n=P?P[0]:[R.x-10,R.y+10];R.tx=n[0]-R.x;R.ty=n[1]-R.y;x=bimMrCol(S.textColor,'');if(!col&&x)col=x;first(say);mk('call',R,String(d.text||'').trim());}
  else if(ty==='pen'&&P&&P.length>1)mk('pen',bimLdrPline(bimMkThin(P,0.05),false),say);
  else if(ty==='note'&&P)mk('note',{x:P[0][0],y:P[0][1],w:6.35,h:6.35},[String(d.text||'').trim(),say].filter(Boolean).join('\n'));
  else if(ty==='stamp'&&R){first(say);x=mk('stamp',R,String(d.label||'Stamp'));x.sub=[by,at?at.slice(0,10):''].filter(Boolean).join(', ');if(!x.sub)delete x.sub;}
  else if(ty==='count'&&P){first(say);r=bimLdrPline(P.length>1?P:[P[0],P[0]],false);r.pts=r.pts.slice(0,P.length);mk('cnt',r,String(d.label||'').trim());}
  else if(ty==='measure'&&P&&P.length>1){first(say);x=mk('len',bimLdrPline(P,false),String(d.text||d.label||'').trim());x.pp='e1';x.den=1;}
  else if((ty==='area'||ty==='space')&&P&&P.length>2&&!(d.holes&&d.holes.length)){first(say);x=mk('area',bimLdrPline(P,false),String((ty==='space'?d.label:d.text)||d.text||d.label||'').trim());x.pp='e1';x.den=1;}
  else if(ty==='highlight'&&P&&P.length>1){   /* ours is a box: a stroke along the page or down it is one; another stays as it was drawn */
    r=bimLdrPline(P,false);x=r.w>=r.h?'w':'h';n=x==='w'?'h':'w';
    fs=P.map(function(q){return q[x==='w'?1:0];});fs=(Math.min.apply(null,fs)+Math.max.apply(null,fs))/2-w/2;   /* the middle of it, across */
    if(r[n]<=Math.max(0.5,w*0.6)){r={x:x==='w'?r.x:fs,y:x==='w'?fs:r.y,w:x==='w'?r.w:w,h:x==='w'?w:r.h};mk('hi',r,say);}
  }
  /* ---- kinds that are shapes of the sheet ---- */
  else if((ty==='rect'||ty==='ellipse')&&R){R.t=ty;shape(R);out.beside=true;}
  else if((ty==='line'||ty==='arrow')&&P&&P.length>1){n={t:'line',x:P[0][0],y:P[0][1],w:P[1][0]-P[0][0],h:P[1][1]-P[0][1]};if(ty==='arrow')n.a1=true;shape(n);out.beside=true;}
  else if((ty==='polyline'||ty==='polygon')&&P&&P.length>1){shape(poly(P,ty==='polygon'));out.beside=true;}
  else if(ty==='arc'&&P&&P.length===3){shape(poly(bimMrArc(P[0],P[1],P[2]),false));out.beside=true;}
  else if(ty==='text'&&R){
    if(S.fill&&S.fill!=='paper'||w>0)shape({t:'rect',x:R.x,y:R.y,w:R.w,h:R.h});
    put({t:'text',x:R.x+1.06,y:R.y+1.06,w:Math.max(1,R.w-2.12),h:Math.max(1,R.h-2.12),s:String(d.text||''),fs:fs,fw:S.bold?700:400,al:'left',col:bimMrCol(S.textColor,col||'#0b0b0b'),fit:'fixed'});out.beside=true;
  }
  /* ---- marks of another program ---- */
  else if(!d&&a.sub==='Text'&&bimMrRect(a.rect)){r=box(a.rect);mk('note',{x:r.x,y:r.y,w:6.35,h:6.35},say);}
  else if(!d&&a.cloudy&&a.sub==='Square'&&bimMrRect(a.rect))mk('cloud',box(a.rect),say);
  else if(!d&&a.cloudy&&a.sub==='Polygon'&&bimMrPts(a.vert)&&a.vert.length>2)mk('cloud',bimLdrPline(a.vert.map(p),false),say);
  else if(!d&&a.sub==='Highlight'&&a.quads&&a.quads.length)a.quads.forEach(function(q,i){if(bimMrPts(q)){x=bimLdrPline(q.map(p),false);mk('hi',{x:x.x,y:x.y,w:x.w,h:x.h},i?'':say);if(i)delete L[L.length-1].rp;}});
  else if(!d&&a.sub==='Ink'&&a.ink&&a.ink.length)a.ink.forEach(function(q,i){if(bimMrPts(q)&&q.length>1){mk('pen',bimLdrPline(bimMkThin(q.map(p),0.05),false),i?'':say);if(i)delete L[L.length-1].rp;}});
  /* ---- the rest: as it looks, where it is ---- */
  if(!L.length)out.stay=true;
  if(out.stay||out.beside){
    r=P&&!R?bimLdrPline(P,false):R||(bimMrRect(a.rect)?box(a.rect):null);
    if(out.stay&&d)say=[String(d.label||''),String(d.text||''),say].filter(function(s){return s.trim();}).join('\n');
    if(out.stay&&!d&&a.sub==='FreeText')say='';   /* its words are on the page */
    if(r&&(say||rp.length||st!=='open'||todo.no||todo.to||todo.due)){col='';w=0.25;out.note=mk('note',{x:r.x+r.w+1,y:Math.max(0,r.y-3),w:6.35,h:6.35,beside:true},say||({angle:'Angle',legend:'Legend',image:'Picture'}[ty]||'Markup'));delete out.note.beside;delete out.note.ts;}
  }
  delete out.beside;
  return out;
}
/* marks of one count, made one by one, are one count: same name, colour, status and person, and nothing said of one alone */
function bimMrCounts(L){
  var G={},out=[];
  L.forEach(function(n){
    var k,g;
    if(n.t!=='mk'||n.k!=='cnt'||n.rp||n.no||n.to||n.due){out.push(n);return;}
    k=[n.s||'',n.col||'',n.st||'',n.by||'',n.tr||0].join('\n');g=G[k];
    if(!g){G[k]={n:n,P:bimLdrPlinePts(n)};out.push(n);return;}
    g.P=g.P.concat(bimLdrPlinePts(n));if(n.at&&(!g.n.at||n.at<g.n.at))g.n.at=n.at;
  });
  Object.keys(G).forEach(function(k){var g=G[k],q;if(g.P.length>1){q=bimLdrPline(g.P.slice(0,500),false);['x','y','w','h','pts'].forEach(function(f){g.n[f]=q[f];});}});
  return out;
}
/* a page's annotations. C as above, with most: how many objects a sheet has room for. -> {objs, took: [the numbers of those to take out of the page],
   stay: how many keep their look in the page, off: how many are on a layer that is off, full: how many found no room} */
function bimMrPage(A,C){
  var objs=[],took=[],stay=0,off=0,full=0,most=C.most||300,made=0;
  A.forEach(function(a,i){
    var r=bimMrOne(a,C),G;
    if(a.off){off++;return;}
    if(!r)return;
    G=r.L.concat(r.note?[r.note]:[]);
    if(objs.length+G.length>most){full++;return;}
    G.forEach(function(n){objs.push(n);});
    if(r.stay){stay++;if(r.note)took.push([i,true]);}   /* only its answers go: they are on the note */
    else{took.push([i,false]);made++;}
  });
  return {objs:bimMrCounts(objs),took:took,made:made,stay:stay,off:off,full:full};
}
/* which of the Markup tab's files have been answered for: {hash: 1 brought, 0 not now} */
function bimMrKept(q){
  var out={},n=0,k;
  if(q&&typeof q==='object')for(k in q)if(q.hasOwnProperty(k)&&/^h[0-9a-f]{16}$/.test(k)&&(q[k]===0||q[k]===1)&&n<200){out[k]=q[k];n++;}
  return n?out:null;
}
export { bimMrKept, bimMrPage, bimMrRec };
