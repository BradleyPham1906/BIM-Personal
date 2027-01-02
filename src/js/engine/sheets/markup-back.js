import { bimLdrPline, bimLdrPlinePts } from './layout-draw.js';
import { bimAnDo, bimAnMine } from './markup-annot.js';

/* markup-back.js -- V435 (docs/work-orders/v435/SPEC.md): a marked-up PDF of our sheets come back, the part that needs no page and no library: which
   markup of ours each one in the file is, what was said about it, what was done to it there, and what is new. Points in the file are its points from
   the lower corner; what is on a sheet is in mm from its upper left one. */
var BIM_BK_K=25.4/72;
/* what the PDF's page says it is, as pdf-make.js wrote it: {id, num, nm, e: the paper round the sheet, k: {markup's id: when it was made}, o: who made the file} */
function bimBkPage(s){
  var d,k={},q;
  try{d=JSON.parse(s);}catch(e){return null;}
  if(!d||d.v!==1||typeof d.id!=='string')return null;
  for(q in d.k||{})if(/^e\d{1,6}$/.test(q))k[q]=String(d.k[q]||'');
  return {id:d.id,num:String(d.num||''),nm:String(d.nm||''),e:typeof d.e==='number'&&d.e>=0&&d.e<200?d.e:0,k:k,o:String(d.o||'')};
}
/* the sheet and the markup a name in the file is of: ['board-c1', 'e12'], or null */
function bimBkName(s){var m=/^(board-[\w-]{1,24})\/(e\d{1,6})$/.exec(String(s||''));return m?[m[1],m[2]]:null;}
/* ---- one of ours, as it went out and as it came back. a, C: as bimMrOne has them -> {sent, now}, or null ---- */
function bimBkMine(a,C,rp){
  var d,b={},k,sent,now,T=C.T,q,r=a.rect,sx,sy,P,S;
  function mm(p){return [(T[0]*p[0]+T[2]*p[1]+T[4])*BIM_BK_K,(T[1]*p[0]+T[3]*p[1]+T[5])*BIM_BK_K];}
  try{d=JSON.parse(a.mine);}catch(e){return null;}
  if(!d||!Array.isArray(d.r)||d.r.length!==4||!Array.isArray(r)||r.length!==4)return null;
  q=d.r;for(k in a)b[k]=a[k];
  b.rect=q;now=bimAnMine(b,C,rp);
  b.s=typeof d.c==='string'?d.c:'';b.col='';sent=bimAnMine(b,C,[]);
  if(!now||!sent)return null;
  P=now.pts&&!/^(arc|rad|cnt)$/.test(now.k)?a.vert&&a.vert.length>1?a.vert:a.lin&&a.lin.length>1?a.lin:a.ink&&a.ink[0]&&a.ink[0].length>1?a.ink[0]:null:null;
  if(P){   /* its corners as they are now */
    P=P.map(mm);if(now.cl&&P.length>3)P=P.slice(0,-1);S=bimLdrPlinePts(now);
    if(P.length!==S.length||P.some(function(p,i){return Math.abs(p[0]-S[i][0])>0.3||Math.abs(p[1]-S[i][1])>0.3;})){S=bimLdrPline(P,false);['x','y','w','h','pts'].forEach(function(f){now[f]=S[f];});}
  }else if(now.k==='call'&&!now.cw&&a.cl&&a.cl.length>1&&a.rd&&a.rd.length===4){   /* its words' box, and the point it is about */
    P=mm([r[0]+a.rd[0],r[3]-a.rd[3]]);S=mm([r[2]-a.rd[2],r[1]+a.rd[1]]);q=mm(a.cl[0]);
    now.x=bimBkR(P[0]);now.y=bimBkR(P[1]);now.w=bimBkR(S[0]-P[0]);now.h=bimBkR(S[1]-P[1]);now.tx=bimBkR(q[0]-P[0]);now.ty=bimBkR(q[1]-P[1]);
  }else if(r.some(function(v,i){return Math.abs(v-q[i])>0.3;})&&q[2]>q[0]&&q[3]>q[1]){
    sx=(r[2]-r[0])/(q[2]-q[0]);sy=(r[3]-r[1])/(q[3]-q[1]);
    if(Math.abs(r[2]-r[0]-q[2]+q[0])<=0.75)sx=1;   /* moved, not made larger */
    if(Math.abs(r[3]-r[1]-q[3]+q[1])<=0.75)sy=1;
    P=mm([q[0],q[3]]);S=mm([r[0],r[3]]);
    now.x=bimBkR(S[0]+(now.x-P[0])*sx);now.y=bimBkR(S[1]+(now.y-P[1])*sy);now.w=bimBkR(now.w*sx);now.h=bimBkR(now.h*sy);
    if(now.k==='call'){now.tx=bimBkR(now.tx*sx);now.ty=bimBkR(now.ty*sy);}
  }
  return {sent:sent,now:now};
}
/* the shape itself, without the room its line takes round it (12.5.6.8, RD) */
function bimBkInner(a){
  var b,k,r=a.rect,d=a.rd;
  if(!/^(Square|Circle|FreeText)$/.test(a.sub)||!Array.isArray(r)||r.length!==4||!Array.isArray(d)||d.length!==4||!d.every(function(v){return v>=0;})||r[2]-r[0]-d[0]-d[2]<1||r[3]-r[1]-d[1]-d[3]<1)return a;
  b={};for(k in a)b[k]=a[k];
  b.rect=[r[0]+d[0],r[1]+d[1],r[2]-d[2],r[3]-d[3]];return b;
}
function bimBkR(v){return Math.round(v*1000)/1000;}
/* a mark of another program that has no kind here but the look of one: what it is drawn as on a sheet. a: {sub, rect, vert, lin, le, cl, quads, w}; p: a point to mm; box: a rect to mm -> {k, o} */
function bimBkElse(a,p,box){
  var R=Array.isArray(a.rect)&&a.rect.length===4?box(a.rect):null,q;
  function ends(L){var o=bimLdrPline(L,false);if(/Arrow/.test((a.le||[]).join(' ')))o.ar=true;return o;}
  if(a.sub==='Square'&&R)return {k:'box',o:R};
  if(a.sub==='Circle'&&R)return {k:'ell',o:R};
  if(a.sub==='Line'&&a.lin&&a.lin.length===2){q=a.lin.map(p);if(/Arrow/.test((a.le||[])[0]||'')&&!/Arrow/.test((a.le||[])[1]||''))q.reverse();return {k:'line',o:ends(q)};}
  if(a.sub==='PolyLine'&&a.vert&&a.vert.length>1)return {k:'line',o:ends(a.vert.map(p))};
  if(a.sub==='Polygon'&&a.vert&&a.vert.length>2)return {k:'pgn',o:bimLdrPline(a.vert.map(p),false)};
  if(a.sub==='FreeText'&&R){q=a.cl&&a.cl.length>1?p(a.cl[0]):[R.x,R.y];R.tx=q[0]-R.x;R.ty=q[1]-R.y;return {k:'call',o:R};}
  if(a.sub==='Stamp'&&R)return {k:'stamp',o:R};
  if(/^(Underline|StrikeOut|Squiggly)$/.test(a.sub)&&a.quads&&a.quads.length&&a.quads[0].length===4){
    q=a.quads[0].map(p);q=bimLdrPline(q,false);R=q.y+(a.sub==='StrikeOut'?q.h/2:q.h);return {k:'line',o:bimLdrPline([[q.x,R],[q.x+q.w,R]],false)};
  }
  return R?{k:'note',o:{x:R.x,y:R.y,w:6.35,h:6.35},s:true}:null;
}
/* ---- what was done to one. a, b: markups; also: what only this app writes counts too -> in words, [] when they are the same ---- */
function bimBkDiff(a,b,also){
  var out=[],d,far=false;
  function off(k,t){return Math.abs((a[k]||0)-(b[k]||0))>t;}
  d=Math.sqrt(Math.pow(a.x+a.w/2-b.x-b.w/2,2)+Math.pow(a.y+a.h/2-b.y-b.h/2,2));
  if(off('w',0.4)||(a.k==='call'?b.h-a.h>0.4:off('h',0.4)))far=true;
  if(a.pts&&b.pts&&(a.pts.length!==b.pts.length||a.pts.some(function(p,i){return Math.abs(p[0]-b.pts[i][0])*a.w>0.4||Math.abs(p[1]-b.pts[i][1])*a.h>0.4;})))far=true;
  if(a.k==='call'&&(off('tx',0.4)||off('ty',0.4))&&(Math.abs(a.x+a.tx-b.x-b.tx)>0.4||Math.abs(a.y+a.ty-b.y-b.ty)>0.4))out.push('points somewhere else');
  if(far)out.push('another shape');else if(off('x',0.4)||off('y',0.4))out.unshift('moved '+Math.max(1,Math.round(d))+' mm');
  if(String(a.s||'').trim()!==String(b.s||'').trim())out.push(b.s?'says \u201c'+String(b.s).replace(/\s+/g,' ').trim().slice(0,90)+'\u201d':'no words');
  if((a.col||'')!==(b.col||''))out.push('another colour');
  if(also&&['to','due','sj','ls','fi','ar','sw'].some(function(k){return (a[k]||'')!==(b[k]||'');}))out.push('other details');
  return out;
}
var BIM_BK_F=['x','y','w','h','pts','tx','ty','s','col'],BIM_BK_MORE=['to','due','sj','ls','fi','ar','sw'];
function bimBkTake(a,b,also){BIM_BK_F.concat(also?BIM_BK_MORE:[]).forEach(function(k){if(b[k]===undefined)delete a[k];else a[k]=JSON.parse(JSON.stringify(b[k]));});return a;}
/* ---- what was said that is not here yet. cur: ours; L: the answers in the file ---- */
function bimBkNews(cur,L){
  var have=cur.rp||[];
  function t(s){return String(s||'').replace(/\s+/g,' ').trim();}
  return (L||[]).filter(function(q){
    if(!q.s&&!q.st)return false;
    if(!q.s&&q.at===(cur.at||'')&&t(q.by)===t(cur.by))return false;   /* only how it stood when it went out */
    return !have.some(function(h){return t(h.by)===t(q.by)&&(q.s?t(h.s)===t(q.s):h.st===q.st&&h.at===q.at);});
  });
}
/* onto it, in the order they were said; its status is the last one given */
function bimBkSay(cur,L){
  var all=(cur.rp||[]).concat(L).map(function(q,i){return [q,i];}).sort(function(a,b){return a[0].at&&b[0].at&&a[0].at!==b[0].at?(a[0].at<b[0].at?-1:1):a[1]-b[1];}).map(function(q){return q[0];}),last=null;
  cur.rp=all.slice(-100);
  all.forEach(function(q){if(q.st)last=q;});
  if(last&&L.indexOf(last)>=0){if(last.st==='open')delete cur.st;else cur.st=last.st;}
  return cur;
}
/* ---- taken off a sheet, and remembered, so that an old PDF does not bring them back: ['e12|when it was made'] ---- */
function bimBkMark(n){return (n.fk||n.id)+'|'+(n.at||'');}
function bimBkGoneKeep(L){L=(Array.isArray(L)?L:[]).filter(function(s,i,a){return typeof s==='string'&&s.length<130&&s.indexOf('|')>0&&a.indexOf(s)===i;}).slice(-300);return L.length?L:null;}
function bimBkGone(was,now,L){
  var K={};(now||[]).forEach(function(n){K[n.id]=1;});
  return bimBkGoneKeep((L||[]).concat((was||[]).filter(function(n){return n.t==='mk'&&!K[n.id];}).map(bimBkMark)));
}
/* ---- a page of the file against its sheet. objs: what is on the sheet; gone: bimBkGone's; E: {key: bimBkPage's or null, A: [{nm, L: objects, sent, mine}]}; o: {id: the sheet, e: the
   paper round it, me: who we are in a file} -> {add: [[objects]], ans: [{id, rp}], chg: [{id, to, say, also}], out: [ids], same, old} ---- */
function bimBkPlan(objs,gone,E,o){
  var R={add:[],ans:[],chg:[],out:[],same:0,old:0},by={},seen={},key=E.key,theirs=!!key&&key.o!==o.me,G={},any=false;
  objs.forEach(function(n){by[n.id]=n;});
  (gone||[]).forEach(function(s){G[s]=1;});
  E.A.forEach(function(a){
    var L=JSON.parse(JSON.stringify(a.L)),n=L[0],m=bimBkName(a.nm),home=m&&m[0]===o.id,cur=null,d,to,q,also;
    if(!n)return;
    L.forEach(function(x){x.x=bimBkR(x.x-o.e);x.y=bimBkR(x.y-o.e);});
    if(home){
      any=true;q=by[m[1]];
      if(q&&q.t==='mk'&&!q.fk&&(q.at||'')===(n.at||''))cur=q;
    }
    if(!cur&&a.nm)objs.some(function(x){if(x.t==='mk'&&x.fk===a.nm){cur=x;return true;}return false;});
    if(!cur)objs.some(function(x){
      if(x.t===n.t&&x.k===n.k&&String(x.s||'')===String(n.s||'')&&(x.at||'')===(n.at||'')&&['x','y','w','h'].every(function(f){return Math.abs(x[f]-n[f])<0.3;})){cur=x;return true;}return false;});
    if(!cur){
      if(G[(home?m[1]:a.nm)+'|'+(n.at||'')]||G[a.nm+'|'+(n.at||'')]){R.old++;return;}
      if(n.t==='mk'){n.fk=a.nm||'';if(!n.fk)delete n.fk;if(!n.fr)delete n.pp;}
      R.add.push(L);return;
    }
    seen[cur.id]=1;
    if(cur.t!=='mk'){R.same++;return;}
    q=bimBkNews(cur,n.rp);if(q.length)R.ans.push({id:cur.id,rp:q});
    d=[];
    if(a.sent){
      also=theirs;a.sent.x=bimBkR(a.sent.x-o.e);a.sent.y=bimBkR(a.sent.y-o.e);
      if(bimBkDiff(a.sent,n,false).length||also)d=bimBkDiff(cur,n,also);
      to=n;
    }else if(!a.mine&&cur.k===n.k){
      if(home){   /* another program left out what we wrote beside it: its words have what the PDF adds to them, and a note is drawn in a size of its own */
        if(n.k==='note'||n.k==='stamp'&&Math.abs(n.w-cur.w)<3&&Math.abs(n.h-cur.h)<3){if(n.k==='stamp'){n.x+=(n.w-cur.w)/2;n.y+=(n.h-cur.h)/2;}n.w=cur.w;n.h=cur.h;}
        if(/^(cloud|hi|pen|note|call|box|ell|pgn|line|arc|punch)$/.test(n.k)){q=bimAnDo(cur,'').split(',')[0];n.s=String(n.s||'').split('\n').filter(function(s){return !q||s.indexOf(q)!==0;}).join('\n').trim();}else n.s=cur.s||'';
        q=bimBkNews(cur,a.L[0].rp);
      }
      d=bimBkDiff(cur,n,false);to=n;
    }
    if(d.length)R.chg.push({id:cur.id,to:bimBkTake({},to,also),say:d,also:!!also});
    if(!q.length&&!d.length)R.same++;
  });
  if(key&&!theirs&&(any||E.any))Object.keys(key.k).forEach(function(id){var n=by[id];if(n&&n.t==='mk'&&!seen[id]&&(n.at||'')===key.k[id])R.out.push(id);});
  return R;
}
export {
  bimBkDiff, bimBkElse, bimBkGone, bimBkGoneKeep, bimBkInner, bimBkMine, bimBkName, bimBkPage, bimBkPlan,
  bimBkSay, bimBkTake
};
