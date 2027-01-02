import { bimBobOne } from './board-objects.js';
import { bimLdrPlinePts } from './layout-draw.js';
import { bimPuDayText } from './page-punch.js';
import { bimMoAs, bimMoSays } from './markup-own.js';
import {
  bimMkArc3, bimMkCallBox, bimMkDash, bimMkEdge, bimMkName, bimMkReach, bimMkStat
} from './page-markup.js';
import { bimMsName } from './mark-symbols.js';

/* markup-annot.js -- __acad3dV430 (docs/work-orders/v430/SPEC.md): a markup of ours as a PDF says it, the part that needs no page and no library: its kind,
   subject, words, who and when, its answers and its status, as ISO 32000-1, 12.5.6 has them, so that Bluebeam and Acrobat list it as they list their own.
   pdf-annot.js writes it. Beside that goes our own record of it, so that a PDF which comes back gives the same markup again.
   In what is made here {t: words}, {l: a plain string} and {d: a date} are texts; any other string is a PDF's name. */
var BIM_AN_K=72/25.4;
function bimAnR(v){return Math.round(v*1000)/1000;}
function bimAnCol(c){var v=parseInt(String(c||'').slice(1),16)||0;return [v>>16&255,v>>8&255,v&255].map(function(q){return bimAnR(q/255);});}
/* what the PDF has no place of its own for, in words: its number on the punch list, for whom, when, the revision */
function bimAnDo(n,rv){
  var L=[n.no?'punch item '+n.no:'',n.to?'for '+n.to:'',n.due?'due '+bimPuDayText(n.due):'',rv?'revision '+rv:'',bimMoSays(n)].filter(Boolean).join(', ');
  return L?L.charAt(0).toUpperCase()+L.slice(1):'';
}
/* what its row in a list of comments says. v: its value */
function bimAnSays(n,v,rv){
  var s=String(n.s||'').trim(),d=bimAnDo(n,rv);
  if(n.k==='call')return s;   /* drawn in its box again when somebody changes it: nothing else is in it */
  if(/^(cnt|len|area|ang|rad)$/.test(n.k))s=(s||(n.k==='cnt'?'Count':''))+(s||n.k==='cnt'?': ':'')+v;
  if(n.k==='sym')s=s||bimMsName(n.sy);
  if(n.k==='stamp')s=[s||'Stamp',n.sub||''].filter(Boolean).join('\n');
  return [s,d].filter(Boolean).join('\n');
}
/* the scale of a length or an area, for a program that measures again. per pt of the paper: den */
function bimAnScale(den,imp){
  var mm=den/BIM_AN_K,paper=!(den>1),u=paper?(imp?['in',25.4]:['mm',1]):imp?['ft',304.8]:['m',1000],D=paper&&!imp?10:100;
  function f(U,C){return [{Type:'NumberFormat',U:{l:U},C:C,D:D,F:'D'}];}
  return {Type:'Measure',Subtype:'RL',R:{l:paper?'1:1':'1:'+bimAnR(den)},X:f(u[0],Math.round(mm/u[1]*1e9)/1e9),D:f(u[0],1),A:f('sq '+u[0],1)};
}
/* every answer and every status, in order; a PDF has one or the other in one answer. up: which of these it answers, -1: the markup itself.
   A person's next status answers that person's last one (12.5.6.3) */
function bimAnThread(n,say){
  var out=[],last={},st='open';
  function put(q){out.push(q);return out.length-1;}
  function state(by,at,k){
    var w=by||'',i=put({by:w,at:at||'',s:bimMkStat(k),state:{acc:'Accepted',rej:'Rejected',done:'Completed'}[bimMoAs(k)]||'None',up:last[w]===undefined?-1:last[w]});
    if(w)out[i].s+=' set by '+w;
    last[w]=i;st=k;
  }
  if(say)put({by:n.by||'',at:n.at||'',s:say,up:-1,own:true});
  (n.rp||[]).forEach(function(q){
    if(q.s)put({by:q.by||'',at:q.at||'',s:q.s,up:-1});
    if(q.st)state(q.by,q.at,q.st);
  });
  if(st!==(n.st||'open'))state(n.by,n.at,n.st||'open');
  return out;
}
/* n: a markup; o: {h: its page's height, e: the paper round the sheet, both mm; v: its value; rv: its revision; imp: feet; key: its name in the file}
   -> {d: the entries of its annotation but where it is and how it looks, box: what is drawn, without its line, thread, rec: ours} */
function bimAnOf(n,o){
  var K=BIM_AN_K,e=o.e||0,P=n.pts?bimLdrPlinePts(n).map(pt):null,a=pt([n.x,n.y+n.h]),b=pt([n.x+n.w,n.y]),box=[a[0],a[1],b[0],b[1]],kind=bimMkName(n),B=bimMkReach(n,n.pts?bimLdrPlinePts(n):null),dash=bimMkDash(n),says=bimAnSays(n,o.v||'',o.rv),col=bimAnCol(n.col),late=n.at||'',
    d={Type:'Annot',F:4,NM:{t:o.key||n.id},T:{t:n.by||''},Subj:{t:kind},Contents:{t:says},C:col,BS:{Type:'Border',W:bimAnR(n.sw*K),S:'S'}},q,L,own,k;
  function pt(p){return [bimAnR((p[0]+e)*K),bimAnR((o.h-p[1]-e)*K)];}
  function flat(L){return [].concat.apply([],L);}
  if(n.k!=='call'){a=pt([B.x,B.y+B.h]);b=pt([B.x+B.w,B.y]);box=[a[0],a[1],b[0],b[1]];}   /* __acad3dV428: an arc is more than its points */
  if(dash){d.BS.S='D';d.BS.D=dash.map(function(v){return bimAnR(Math.max(v*K,0.1));});}
  (n.rp||[]).forEach(function(r){if(r.at&&r.at>late)late=r.at;});
  if(n.at)d.CreationDate={d:n.at};
  if(late)d.M={d:late};
  if(n.k==='cloud'){
    d.BE={S:'C',I:1};
    if(P){d.Subtype='Polygon';d.IT='PolygonCloud';d.Vertices=flat(P);}else d.Subtype='Square';
  }else if(n.k==='hi'){d.Subtype='Highlight';d.QuadPoints=[box[0],box[3],box[2],box[3],box[0],box[1],box[2],box[1]];delete d.BS;}   /* top, then bottom, left to right: as Acrobat writes and reads them, whatever 12.5.6.10 says */
  else if(n.k==='pen'){d.Subtype='Ink';d.InkList=[flat(P)];}
  else if(n.k==='note'){d.Subtype='Text';d.Name='Comment';d.Open=false;delete d.BS;}
  else if(n.k==='call'){
    q=[n.x+n.tx,n.y+n.ty];
    if(n.cw)q=bimMkEdge(bimMkCallBox(n),[n.x+n.w/2,n.y+n.h/2]);
    d.Subtype='FreeText';d.IT='FreeTextCallout';d.CL=pt(q).concat(pt(bimMkEdge(n,q)));d.LE=n.cw?'None':'ClosedArrow';d.Q=0;
    d.DA={l:'/Helv '+bimAnR(n.ts)+' Tf 0.043 g'};d.DS={l:'font: Helvetica,sans-serif '+bimAnR(n.ts)+'pt; color: #0b0b0b'};
  }else if(n.k==='box'||n.k==='ell')d.Subtype=n.k==='box'?'Square':'Circle';   /* __acad3dV428 */
  else if(n.k==='pgn'){d.Subtype='Polygon';d.Vertices=flat(P);}
  else if(n.k==='line'&&P.length===2){d.Subtype='Line';d.L=flat(P);d.LE=['None',n.ar?'ClosedArrow':'None'];}
  else if(n.k==='line'||n.k==='arc'){d.Subtype='PolyLine';d.Vertices=flat(n.k==='arc'?bimMkArc3(P[0],P[1],P[2]):P);d.LE=['None',n.ar?'ClosedArrow':'None'];}
  else if(n.k==='len'){
    if(n.cl)P=P.concat([P[0]]);   /* __acad3dV431 */
    if(P.length===2){d.Subtype='Line';d.IT='LineDimension';d.L=flat(P);d.LE=['Butt','Butt'];}
    else{d.Subtype='PolyLine';d.IT='PolyLineDimension';d.Vertices=flat(P);}
  }else if(n.k==='area'){d.Subtype='Polygon';d.IT='PolygonDimension';d.Vertices=flat(P);}
  else if(n.k==='ang'||n.k==='rad'){d.Subtype='PolyLine';d.Vertices=flat(n.k==='rad'?bimMkArc3(P[0],P[1],P[2]):P);}   /* __acad3dV431 */
  else if(n.k==='cnt'){   /* a ring round each */
    q=n.ts*0.95;d.Subtype='Ink';
    d.InkList=P.map(function(p){var R=[],i;for(i=0;i<=12;i++)R.push(bimAnR(p[0]+q*Math.cos(i*Math.PI/6)),bimAnR(p[1]+q*Math.sin(i*Math.PI/6)));return R;});
  }else{
    d.Subtype='Stamp';delete d.BS;
    d.Name=n.k==='punch'?'PunchItem':{approved:'Approved',rejected:'NotApproved'}[String(n.s||'').toLowerCase()]||'Stamp';
  }
  if(/^(len|area)$/.test(n.k)&&!n.ky&&!n.ho&&!n.dp)d.Measure=bimAnScale(n.den||1,o.imp);
  own={};for(k in n)if(!/^(id|layer|fr|fv|fs|m|pp|rv|rp|st|cv|nm|lw|lh|la|mask|fx)$/.test(k))own[k]=n[k];   /* a view's, a layer's and a revision's names are this project's */
  own.x=bimAnR(n.x+e);own.y=bimAnR(n.y+e);
  L=bimAnThread(n,n.k==='call'?bimAnDo(n,o.rv):'');
  return {d:d,box:box,thread:L,rec:{v:1,h:bimAnR(o.h),c:says,o:own}};
}
/* ours out of a PDF. a: {mine: what was written beside it, rect, s, col}; C: {T: the page's turn and place, rot}. null: it is not one, or it was changed
   in a way only the annotation itself says, which is then read as any other. rp: what was answered, which more may come to here */
function bimAnMine(a,C,rp){
  var d,o,T=C.T,r=a.rect,q,dx,dy,s;
  try{d=JSON.parse(a.mine);}catch(e){return null;}
  if(!d||d.v!==1||!d.o||d.o.t!=='mk'||typeof d.h!=='number'||!Array.isArray(d.r)||d.r.length!==4||!Array.isArray(r)||r.length!==4||(C.rot||0)!==0)return null;
  if(Math.abs(T[0]-1)>1e-6||Math.abs(T[3]+1)>1e-6||Math.abs(T[1])+Math.abs(T[2])>1e-6)return null;
  q=d.r;
  if(Math.abs(r[2]-r[0]-q[2]+q[0])>0.75||Math.abs(r[3]-r[1]-q[3]+q[1])>0.75)return null;
  d.o.id='e1';o=bimBobOne(d.o,{});
  if(!o)return null;
  delete o.id;delete o.layer;
  dx=(r[0]-q[0]+T[4])/BIM_AN_K;dy=(T[5]-(r[1]-q[1]))/BIM_AN_K-d.h;
  if(Math.abs(dx)>0.1)o.x=bimAnR(o.x+dx);   /* moved there */
  if(Math.abs(dy)>0.1)o.y=bimAnR(o.y+dy);
  if(a.col&&d.k&&a.col!==d.k)o.col=a.col;
  if(typeof d.c==='string'&&String(a.s||'').trim()!==d.c.trim()){   /* its words were changed there */
    s=String(a.s||'').trim();q=bimAnDo(o,'');
    if(/^(cnt|len|area|ang|rad|stamp)$/.test(o.k)){if(s)rp.unshift({by:'',at:'',s:s.slice(0,1000)});}
    else{
      s=s.split(/\r\n|\r|\n/).filter(function(l){return !q||l.indexOf(q)!==0;}).join('\n').trim();
      if(s)o.s=s.slice(0,2000);else delete o.s;
    }
  }
  return o;
}
export { bimAnDo, bimAnMine, bimAnOf };
