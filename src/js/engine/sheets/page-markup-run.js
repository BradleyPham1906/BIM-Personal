import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimSyncStatusHint, pushUndo, setUndoSuspend, undoSuspend } from '../drawing/plan-mode-sketch.js';
import { bimAskText } from '../ui/ask.js';
import { bimEscXml } from '../io/export-mappings.js';
import { bimLayerNew } from '../layers/select-change.js';
import { bimDispLen, bimTrimNum } from '../properties/palette.js';
import { bimUnTail } from '../properties/units-project.js';
import { bimUnQty } from '../properties/units-amounts.js';
import { bimClbOpen } from '../site-analysis/climate-board.js';
import { frMe } from '../field/fr-panel.js';
import { bimLtMenuOpen } from './layout-tabs.js';
import { bimBobFind } from './board-objects.js';
import { bimTsLines, bimTsSvg } from './type-draw.js';
import { bimBdeCommit, bimBdeSelect, bimBdeWork } from './board-design-edit.js';
import {
  bimLdrFlat, bimLdrIn, bimLdrPline, bimLdrPlinePts, bimLdrR, bimLdrToPaper, bimLdrToView, bimLdrToolOf
} from './layout-draw.js';
import { A3D_LDR, bimLdrK, bimLdrPx, bimLdrStage } from './layout-view.js';
import {
  bimLdrCam, bimLdrCatchable, bimLdrImp, bimLdrKeep, bimLdrPaperLen, bimLdrTool, bimLdrWrite
} from './layout-draw-run.js';
import { bimLdrOverlay } from './layout-point.js';
import { bimPuAt, bimPuBadge } from './page-punch.js';
import { bimMeBow, bimMeHoles, bimMeIs, bimMeMuch, bimMeSpoke } from './measures.js';
import {
  BIM_MK_TOOLS, bimMkArc, bimMkArc3, bimMkCallBox, bimMkCloud, bimMkDash, bimMkEdge, bimMkHalf, bimMkHatch,
  bimMkInk, bimMkIs, bimMkKind, bimMkLine, bimMkMid, bimMkRing, bimMkStamps, bimMkThin
} from './page-markup.js';
import { bimMsSvg } from './mark-symbols.js';
import { bimPuTake } from './page-punch-run.js';
import { bimMtPlace, bimMtSay, bimMtUsed } from './markup-tools-run.js';
import { bimMeCutPut, bimMeDeep, bimMeRoomPut, bimMeSay } from './measure-run.js';
import { bimMgPlace, bimMgSay } from './markup-legend-run.js';
import { bimPdfCalAsk, bimPdfDen } from './pdf-place.js';

/* page-markup-run.js -- __acad3dV421: markups on a page (docs/work-orders/v421/SPEC.md): drawn, the same on the screen, in Present, in print and in the
   exports; made by the tools of the sheet's Markup row; and kept on what they measure. page-markup.js has the record; page-markup-panel.js the comments. */
var A3D_MK={cal:'',row:false,tab:false,ink:null,add:'',only:false,st:'',who:'',sort:'',pun:false,late:false,like:null,keep:false,tools:false};
/* in Present and in print; kept with the set */
function bimMkPrints(){return A3D_MK.all||!(A3D.pres&&A3D.pres.mkoff);}   /* __acad3dV430: all, while a summary of them is made */
function bimMkPts(n){return bimLdrPlinePts(n);}
/* what it comes to, in words: a length, an area, how many; '' for the others */
function bimMkValue(n){
  var q=bimMeIs(n)?bimMeMuch(n,bimMkPts(n)):null;   /* __acad3dV431 */
  if(!q)return '';
  if(q.m==='cnt')return String(q.v);
  if(q.m==='ang')return bimTrimNum(q.v.toFixed(1))+'\u00b0';
  if(q.m==='vol')return bimUnQty(q.v,'m\u00b3',2);
  if(q.m==='area')return q.far?bimUnQty(q.v,'m\u00b2',2):bimLdrImp()?(q.v*1e6/645.16).toFixed(2)+' in\u00b2':Math.round(q.v*1e6)+' mm\u00b2';
  return (q.m==='rad'?'R ':'')+(q.far?bimDispLen(q.v)+bimUnTail():bimLdrPaperLen(q.v*1000));
}
/* ---- drawn ---- */
/* its words set as a text's are: {R, h} */
function bimMkWords(s,w,o){
  var n={t:'text',w:w,s:s,fs:o.ts,fw:o.fw||400,al:o.al||'left',col:o.col||'#0b0b0b',lh:1.25,fit:w?'auto-h':'auto-w'};
  return bimTsLines(n);
}
var BIM_MK_PAD=1.5;
/* how high a callout has to be for its words */
function bimMkHigh(n){return Math.max(4,bimMkWords(n.s||' ',Math.max(4,n.w-2*BIM_MK_PAD),{ts:n.ts}).h+2*BIM_MK_PAD);}
/* ox, oy: the corner it is drawn from; hit: with what a pointer catches it by */
function bimMkSvg(n,ox,oy,hit){
  var c=n.col,w=n.sw,h='',H=null,P,b={x:n.x-ox,y:n.y-oy,w:n.w,h:n.h},d,e,q,R,z,k,L,dash='';
  function f(v){return Math.round(v*1000)/1000;}
  function st(fill,op){return ' fill="'+(fill||'none')+'"'+(op?' fill-opacity="'+op+'"':'')+' stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"'+dash;}
  function hits(tag,all){if(hit)h+='<'+tag+' class="a3d-clb-dhit'+(all?' all':'')+'" fill="'+(all?'transparent':'none')+'" stroke="transparent" stroke-width="3.5"/>';}
  function rect(g){return 'rect x="'+f(g.x)+'" y="'+f(g.y)+'" width="'+f(g.w)+'" height="'+f(g.h)+'"';}
  function label(p,s){   /* its value on the drawing, with paper round it */
    h+='<text x="'+f(p[0])+'" y="'+f(p[1])+'" text-anchor="middle" font-size="'+f(n.ts*0.352778)+'" font-weight="600" fill="'+c+'" stroke="#ffffff" stroke-width="0.9" stroke-linejoin="round" paint-order="stroke">'+bimEscXml(s)+'</text>';
  }
  if(n.pts)P=bimMkPts(n).map(function(p){return [p[0]-ox,p[1]-oy];});
  if(n.ho)H=bimMeHoles(n).map(function(R){return R.map(function(p){return [p[0]-ox,p[1]-oy];});});   /* __acad3dV431 */
  function rings(L){return 'path d="'+L.map(function(R){return 'M'+R.map(function(p){return f(p[0])+' '+f(p[1]);}).join('L')+'Z';}).join('')+'" fill-rule="evenodd"';}
  /* __acad3dV428: what a ring is filled with, and its dashes */
  function fill(Q,plain){
    if(n.fi==='solid'||(!n.fi&&plain))h+='<'+(H?rings([Q].concat(H)):line(Q,'polygon'))+' fill="'+c+'" fill-opacity="'+(n.fi?0.35:0.15)+'"/>';
    else if(n.fi)(n.fi==='cross'?[45,-45]:[n.fi==='diag'?-45:n.fi==='back'?45:0]).forEach(function(g){bimMkHatch(Q,g,2.5,H).forEach(function(l){
      h+='<line x1="'+f(l[0][0])+'" y1="'+f(l[0][1])+'" x2="'+f(l[1][0])+'" y2="'+f(l[1][1])+'" stroke="'+c+'" stroke-width="'+f(Math.max(0.13,w*0.4))+'"/>';});});
  }
  function head(q,o,k){   /* an arrow's, its point at q, coming from o */
    var d=[q[0]-o[0],q[1]-o[1]],z=Math.sqrt(d[0]*d[0]+d[1]*d[1])||1;
    d=[d[0]/z,d[1]/z];k=Math.min(k,z);
    h+='<polygon points="'+[[q[0],q[1]],[q[0]-d[0]*k-d[1]*k*0.36,q[1]-d[1]*k+d[0]*k*0.36],[q[0]-d[0]*k+d[1]*k*0.36,q[1]-d[1]*k-d[0]*k*0.36]].map(function(p){return f(p[0])+','+f(p[1]);}).join(' ')+'" fill="'+c+'"/>';
    return [q[0]-d[0]*k*0.8,q[1]-d[1]*k*0.8];
  }
  function line(Q,tag){return tag+' points="'+Q.map(function(p){return f(p[0])+','+f(p[1]);}).join(' ')+'"';}
  if((d=bimMkDash(n)))dash=' stroke-dasharray="'+d.join(' ')+'"';
  if(n.k==='cloud'){
    P=P||[[b.x,b.y],[b.x+b.w,b.y],[b.x+b.w,b.y+b.h],[b.x,b.y+b.h]];
    d='path d="'+bimMkCloud(P,bimMkArc(P))+'"';fill(P);h+='<'+d+st()+'/>';hits(d,!!n.fi);
  }else if(n.k==='hi'){d=rect(b);h='<'+d+' fill="'+c+'" fill-opacity="0.4"/>';hits(d,true);}
  else if(n.k==='pen'){d='path d="'+bimMkInk(P)+'"';h='<'+d+st()+'/>';hits(d);}
  else if(n.k==='call'){
    q=[b.x+n.tx,b.y+n.ty];
    if((k=bimMkCallBox(n))){   /* __acad3dV428: the cloud round it, and the line to its edge */
      k={x:k.x-ox,y:k.y-oy,w:k.w,h:k.h};L=[[k.x,k.y],[k.x+k.w,k.y],[k.x+k.w,k.y+k.h],[k.x,k.y+k.h]];
      d='path d="'+bimMkCloud(L,bimMkArc(L))+'"';h='<'+d+st()+'/>';hits(d);q=bimMkEdge(k,[b.x+b.w/2,b.y+b.h/2]);
    }
    e=bimMkEdge(b,q);
    d=[q[0]-e[0],q[1]-e[1]];z=Math.sqrt(d[0]*d[0]+d[1]*d[1]);
    if(z>0.5){
      z=n.cw?q:head(q,e,2.6);h+='<line x1="'+f(e[0])+'" y1="'+f(e[1])+'" x2="'+f(z[0])+'" y2="'+f(z[1])+'"'+st()+'/>';
      hits('line x1="'+f(e[0])+'" y1="'+f(e[1])+'" x2="'+f(q[0])+'" y2="'+f(q[1])+'"');
    }
    h+='<'+rect(b)+st('#ffffff')+'/>';
    if(n.s)h+=bimTsSvg(bimMkWords(n.s,Math.max(4,b.w-2*BIM_MK_PAD),{ts:n.ts}),b.x+BIM_MK_PAD,b.y+BIM_MK_PAD);
    hits(rect(b),true);
  }else if(n.k==='note'){
    d='path d="M'+f(b.x)+' '+f(b.y)+'h'+f(b.w)+'v'+f(b.h*0.72)+'h'+f(-b.w*0.5)+'l'+f(-b.w*0.26)+' '+f(b.h*0.28)+'v'+f(-b.h*0.28)+'h'+f(-b.w*0.24)+'z"';
    h='<'+d+' fill="'+c+'" stroke="#0b0b0b" stroke-width="'+w+'" stroke-linejoin="round"/>';
    [0.24,0.46].forEach(function(t){h+='<line x1="'+f(b.x+b.w*0.2)+'" y1="'+f(b.y+b.h*t)+'" x2="'+f(b.x+b.w*0.8)+'" y2="'+f(b.y+b.h*t)+'" stroke="#0b0b0b" stroke-width="'+w+'"/>';});
    hits(d,true);
  }else if(n.k==='punch'){   /* __acad3dV427 */
    h=bimPuBadge(n,b.x+b.w/2,b.y+b.h/2,Math.min(b.w,b.h)/2);hits('circle cx="'+f(b.x+b.w/2)+'" cy="'+f(b.y+b.h/2)+'" r="'+f(Math.min(b.w,b.h)/2)+'"',true);
  }else if(n.k==='stamp'){
    h='<'+rect(b)+' rx="'+f(Math.min(2,b.h/6))+'"'+st('#ffffff',0.7)+'/>';
    L=[[String(n.s||'Stamp').toUpperCase(),n.sub?0.5:0.6,700]];if(n.sub)L.push([n.sub,0.22,400]);
    z=b.y+b.h*(n.sub?0.12:0.2);
    L.forEach(function(q){   /* as large as its part of the box, and no wider than it */
      var t=b.h*q[1]/1.25/0.352778;
      R=bimMkWords(q[0],0,{ts:t,fw:q[2],col:c});if(R.w>b.w-3)R=bimMkWords(q[0],0,{ts:t*(b.w-3)/R.w,fw:q[2],col:c});
      h+=bimTsSvg(R,b.x+(b.w-R.w)/2,z+(b.h*q[1]-R.h)/2);z+=b.h*(q[1]+0.04);
    });
    hits(rect(b),true);
  }else if(n.k==='box'||n.k==='ell'){   /* __acad3dV428 */
    if(n.k==='box'){P=[[b.x,b.y],[b.x+b.w,b.y],[b.x+b.w,b.y+b.h],[b.x,b.y+b.h]];d=rect(b);}
    else{P=[];for(k=0;k<64;k++)P.push([b.x+b.w/2*(1+Math.cos(k*Math.PI/32)),b.y+b.h/2*(1+Math.sin(k*Math.PI/32))]);d='ellipse cx="'+f(b.x+b.w/2)+'" cy="'+f(b.y+b.h/2)+'" rx="'+f(b.w/2)+'" ry="'+f(b.h/2)+'"';}
    fill(P);h+='<'+d+st()+'/>';hits(d,!!n.fi);
  }else if(n.k==='pgn'){fill(P);d=line(P,'polygon');h+='<'+d+st()+'/>';hits(d,!!n.fi);}
  else if(n.k==='arc'||n.k==='line'){
    if(n.k==='arc')P=bimMkArc3(P[0],P[1],P[2]);
    hits(line(P,'polyline'));
    if(n.ar){k=P.length-1;P[k]=head(P[k],P[k-1],Math.max(2.6,w*5));}
    h+='<'+line(P,'polyline')+st()+'/>';
  }else if(n.k==='sym'){h=bimMsSvg(n.sy,b,c,w);hits(rect(b),true);
  }else if(n.k==='cnt'){
    k=n.ts*0.352778;
    P.forEach(function(p,i){
      h+='<circle cx="'+f(p[0])+'" cy="'+f(p[1])+'" r="'+f(k*0.95)+'"'+st('#ffffff')+'/><text x="'+f(p[0])+'" y="'+f(p[1]+k*0.36)+'" text-anchor="middle" font-size="'+f(k*(i>98?0.75:1))+'" font-weight="600" fill="'+c+'">'+(n.bare?'':i+1)+'</text>';
      hits('circle cx="'+f(p[0])+'" cy="'+f(p[1])+'" r="'+f(k*0.95)+'"',true);
    });
  }else if(n.k==='ang'){   /* __acad3dV431 */
    d=line(P,'polyline');h='<'+d+st()+'/>';hits(d);q=bimMeBow(P);h+='<'+line(q.P,'polyline')+st()+'/>';
    if(!n.bare)label([q.at[0],q.at[1]+n.ts*0.12],bimMkValue(n)+(n.s?' '+n.s.replace(/\s+/g,' ').slice(0,60):''));
  }else if(n.k==='rad'){
    q=n.bare?[[P[1][0],b.y+b.h],P[1]]:bimMeSpoke(P);d=line(bimMkArc3(P[0],P[1],P[2]),'polyline');h='<'+d+st()+'/>';hits(d);
    if(q){z=head(q[1],q[0],n.bare?1:2.6);d='line x1="'+f(q[0][0])+'" y1="'+f(q[0][1])+'" x2="'+f(z[0])+'" y2="'+f(z[1])+'"';h+='<'+d+st()+'/>';hits(d);
      if(!n.bare)label([(q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2-n.ts*0.176],bimMkValue(n)+(n.s?' '+n.s.replace(/\s+/g,' ').slice(0,60):''));}
  }else{
    if(n.k==='area'&&H)d=rings([P].concat(H));
    else d=(n.k==='area'||n.cl?'polygon':'polyline')+' points="'+P.map(function(p){return f(p[0])+','+f(p[1]);}).join(' ')+'"';
    if(n.k==='area')fill(P,true);h+='<'+d+st()+'/>';
    if(n.k==='len')P.forEach(function(p){h+='<circle cx="'+f(p[0])+'" cy="'+f(p[1])+'" r="'+f(Math.max(0.5,w*1.6))+'" fill="'+c+'"/>';});
    hits(d);
    if(n.bare)return h;
    q=n.k==='area'?bimMkMid(P):bimMkHalf(P);k=n.ts*0.352778;
    if(n.s){label([q[0],q[1]-(n.k==='area'?k*0.3:k*1.75)],n.s.replace(/\s+/g,' ').slice(0,60));label([q[0],q[1]+(n.k==='area'?k*0.95:-k*0.5)],bimMkValue(n));}
    else label([q[0],q[1]+(n.k==='area'?k*0.35:-k*0.5)],bimMkValue(n));
  }
  if(n.no&&n.k!=='punch'){q=bimPuAt(b,/^(cnt|len)$/.test(n.k)?P:null);h+=bimPuBadge(n,q[0],q[1],2.6);}
  return h;
}
/* ---- kept in order, with every change of a sheet: a callout as high as its words, and what was measured or counted through a view where it is in it ---- */
function bimMkSync(objs){
  var F={};
  objs.forEach(function(n){if(n.t==='map'||n.t==='pdf')F[n.id]=n;});
  objs.forEach(function(n){
    var f,s,P,M,q,i;
    if(n.t!=='mk')return;
    if(n.k==='call'){s=bimMkHigh(n);if(n.h<s)n.h=bimLdrR(s);}
    if(n.pp&&!n.fr){f=F[n.pp];if(f&&f.t==='pdf')n.den=bimPdfDen(f)||1;else delete n.pp;}   /* __acad3dV425: at the page's own scale, whenever that is set */
    if(!n.fr)return;
    f=F[n.fr];
    if(!f||f.t!=='map'||(n.fv&&n.fv!==f.src)){delete n.fr;delete n.fv;delete n.fs;delete n.m;return;}
    s=[f.x,f.y,f.w,f.h,f.den,f.px||0,f.py||0];
    if(n.fs&&n.m&&n.m.length===n.pts.length*2&&s.some(function(v,k){return Math.abs(v-n.fs[k])>1e-6;})){
      P=[];for(i=0;i<n.m.length;i+=2)P.push(bimLdrToPaper(f,[n.m[i],n.m[i+1]]));
      q=bimLdrPline(P,false);n.x=q.x;n.y=q.y;n.w=q.w;n.h=q.h;n.pts=q.pts;
    }else{
      M=[];bimMkPts(n).forEach(function(p){p=bimLdrToView(f,p);M.push(Math.round(p[0]*1e6)/1e6,Math.round(p[1]*1e6)/1e6);});
      if(!n.m||n.m.length!==M.length||M.some(function(v,k){return Math.abs(v-n.m[k])>1.5e-3*f.den/1000;}))n.m=M;
    }
    n.fs=s;n.fv=f.src;n.den=f.den;
  });
  return objs;
}
/* ---- made ---- */
function bimMkNow(){return new Date().toISOString().slice(0,19)+'Z';}
/* the colour and sizes the last one of its kind on this sheet has */
function bimMkLike(k,objs){
  var K=bimMkKind(k),i,T=A3D_MK.like;
  if(T&&T.k===k)return T;   /* __acad3dV428: a kept tool's look */
  for(i=(objs||[]).length-1;i>=0&&k!=='stamp'&&k!=='sym';i--)if(objs[i].t==='mk'&&objs[i].k===k)return {col:objs[i].col,sw:objs[i].sw,ts:objs[i].ts,ls:objs[i].ls,fi:objs[i].fi};
  return {col:K[2],sw:K[3],ts:K[4]};
}
/* what a tool's points make; null when it has no size yet. o: {s, sub, col, frame, ky} */
function bimMkMake(tool,pts,o){
  var k={mkcloud:'cloud',mkring:'cloud',mkcall:'call',mkhi:'hi',mkpen:'pen',mknote:'note',mkpunch:'punch',mkstamp:'stamp',mkcnt:'cnt',mklen:'len',mkarea:'area',mkplus:pts.length>2?'call':'cloud',mkline:'line',mkarrow:'line',mkarc:pts.length>2?'arc':'line',mkbox:'box',mkell:'ell',mkpgn:'pgn',mkper:'len',mkvol:'area',mkcut:'area',mkang:'ang',mkrad:'rad'}[tool],a=pts[0],b=pts[1],n,L,q;   /* __acad3dV428 */
  o=o||{};
  if(!k||!a)return null;
  if(tool==='mkarrow')pts=pts.slice(0,2).reverse();   /* first what it points at */
  if(k==='cnt'||k==='len'||k==='area'||k==='pen'||k==='line'||k==='arc'||k==='pgn'||k==='ang'||k==='rad'||tool==='mkring'){
    pts=k==='cnt'?pts:pts.filter(function(p,i){return !i||Math.abs(p[0]-pts[i-1][0])+Math.abs(p[1]-pts[i-1][1])>1e-6;});
    if(pts.length<(k==='cnt'?1:k==='area'||k==='cloud'||k==='pgn'||k==='arc'||k==='ang'||k==='rad'||tool==='mkper'?3:2))return null;
    if(k==='rad'&&!bimMeSpoke(pts))return null;   /* in a line: no circle goes through them */
    if((k==='area'||k==='cloud'||k==='pgn')&&Math.abs(bimMkRing(pts))<0.5)return null;
    n=bimLdrPline(k==='arc'?[pts[0],pts[2],pts[1]]:pts,false);if(tool==='mkarrow')n.ar=true;if(tool==='mkper')n.cl=true;   /* an arc: its ends, then a point it goes through */
  }else if(tool==='mkplus'&&k==='call'){
    if(Math.abs(b[0]-a[0])<2||Math.abs(b[1]-a[1])<2)return null;
    q=pts[2];n={x:q[0]<(a[0]+b[0])/2?q[0]-50:q[0],y:q[1]-4,w:50,h:8,cw:bimLdrR(Math.abs(b[0]-a[0])),ch:bimLdrR(Math.abs(b[1]-a[1]))};a=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  }else if(k==='note')n={x:a[0],y:a[1]-6,w:7,h:6};
  else if(k==='punch')n={x:a[0]-3.5,y:a[1]-3.5,w:7,h:7};
  else if(k==='stamp')n={x:a[0]-27,y:a[1]-8,w:54,h:16};
  else{
    if(!b)return null;
    if(k==='call')n={x:b[0]<a[0]?b[0]-50:b[0],y:b[1]-4,w:50,h:8};
    else{
      if(Math.abs(b[0]-a[0])<1||Math.abs(b[1]-a[1])<1)return null;
      n={x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),w:Math.abs(b[0]-a[0]),h:Math.abs(b[1]-a[1])};
    }
  }
  n.t='mk';n.k=k;['x','y','w','h'].forEach(function(v){n[v]=bimLdrR(n[v]);});
  L=bimMkLike(k,o.objs);n.col=o.col||L.col;n.sw=L.sw;n.ts=L.ts;['ls','fi','sj','tr'].forEach(function(v){if(L[v])n[v]=L[v];});
  if(k==='call'){n.tx=bimLdrR(a[0]-n.x);n.ty=bimLdrR(a[1]-n.y);}
  if(o.s)n.s=o.s;
  if(o.sub)n.sub=o.sub;
  if(/^(cnt|len|area|ang|rad)$/.test(k)){
    n.den=1;q=o.frame;
    if(q){n.fr=q.id;n.den=q.den;if(o.ky>1)n.ky=o.ky;}
    else if(o.on&&k!=='cnt'){n.pp=o.on.id;n.den=bimPdfDen(o.on)||1;}
  }
  n.by=bimMkLine(frMe(),80);n.at=bimMkNow();
  if(!n.by)delete n.by;
  return n;
}
/* the view all of the points are in */
function bimMkFrame(pts,t){
  var L=bimLdrCatchable().W.objs,i;
  function has(F){return F.t===(t||'map')&&pts.every(function(p){return bimLdrIn(F,p);});}
  for(i=L.length-1;i>=0;i--)if(has(L[i]))return L[i];
  return null;
}
/* the scale the points are measured at: {frame, ky}; flat false: their view looks at an angle */
function bimMkScale(tool,pts){
  var F=/^mk(cnt|len|area|per|vol|cut|ang|rad)$/.test(tool)?bimMkFrame(pts):null,S=F&&tool!=='mkcnt'?bimLdrCam(F):null,ky=S?bimLdrFlat(S.cam):null;
  return {frame:F,on:!F&&/^mk(len|area|per|vol|cut|ang|rad)$/.test(tool)?bimMkFrame(pts,'pdf'):null,ky:ky||1,flat:!F||tool==='mkcnt'||ky!==null};
}
/* the layer they are on, one for the project; made with the first of them, in the same step to undo */
function bimMkLayer(){var i;for(i=0;i<A3D.layers.length;i++)if(/^markup$/i.test(A3D.layers[i].name))return A3D.layers[i];return null;}
function bimMkPut(n,say){
  var L=Array.isArray(n)?n:[n],ly=bimMkLayer(),made,was=undoSuspend;
  if(ly){made=bimLdrKeep(L,say,ly);}
  else{
    pushUndo();setUndoSuspend(true);
    try{ly=bimLayerNew({name:'Markup',color:'#d0021b'});made=ly?bimLdrKeep(L,say,ly):null;}finally{setUndoSuspend(was);}
  }
  if(made){bimBdeSelect(made);bimMtUsed(L);}   /* __acad3dV428 */
  return made;
}
/* a tool of the row has a point: true when that was dealt with here */
function bimMkPoint(tool){
  var P=A3D_LDR,p=P.pts,T=bimLdrToolOf(tool),a,b;
  if(A3D_MK.cal&&tool==='mklen'&&p.length>1){bimPdfCalAsk(p[0],p[1]);return true;}   /* __acad3dV425 */
  if(tool==='mkleg'){P.pts=[];return bimMgPlace(p[0]);}   /* __acad3dV431 */
  if(tool==='mkroom')return bimMeRoomPut(p[0]);
  if(tool==='mkput'){P.pts=[];bimMtPlace(p[0]);return true;}   /* __acad3dV428 */
  if(!T[3]||p.length<T[3]){bimLdrOverlay();bimSyncStatusHint();return true;}
  if(tool==='mkang'||tool==='mkrad'){   /* __acad3dV431 */
    if(!bimMkEnd()){P.pts=p.slice(0,2);a3dToast(tool==='mkrad'?'Those are in a line: click a third point on the curve':'Click a point on the other side');bimLdrOverlay();}
    return true;
  }
  a=p[0];b=p[1];
  if(tool==='mkstamp'){bimMkStampAsk(a);return true;}
  if(tool==='mknote'||tool==='mkcall'||tool==='mkpunch'||tool==='mkplus'){
    var n=bimMkMake(tool,p,{objs:bimBdeWork().objs});
    if(!n){P.pts=[a];bimLdrOverlay();return true;}
    P.pts=[];
    bimLdrWrite(n.k==='call'?[n.x,n.y]:[a[0]+9,a[1]-6],null,{x:n.x,y:n.y,w:n.k==='call'?n.w:60,h:n.h},function(s){
      n.s=s;if(n.k==='call')n.h=bimLdrR(bimMkHigh(n));
      if(n.k==='punch')n.no=bimPuTake(bimBdeWork());   /* __acad3dV427 */
      return bimMkPut(n,n.k==='call'?'Callout placed':n.no?'Punch item '+n.no+' placed':'Note placed');
    },n.ts);
    if(n.k==='call')P.pts=p;   /* its line stays in sight while it is written */
    bimLdrOverlay();
    return true;
  }
  a=bimMkMake(tool,p,{objs:bimBdeWork().objs});
  if(!a){P.pts=[p[0]];bimLdrOverlay();return true;}
  bimMkPut(a,T[1]+' placed');
  return true;
}
/* Enter, a right click or a double click: a line, a ring or a count ends with the points it has */
function bimMkEnd(){
  var P=A3D_LDR,k=P.tool,p=P.pts,S,n,W,f;
  if(!p.length)return false;
  if(k==='mkcnt'&&A3D_MK.add){
    W=bimBdeWork();f=bimBobFind(W.objs,A3D_MK.add);A3D_MK.add='';
    if(f&&f.n.t==='mk'&&f.n.k==='cnt'){
      n=bimLdrPline(bimMkPts(f.n).concat(p),false);f.n.x=n.x;f.n.y=n.y;f.n.w=n.w;f.n.h=n.h;f.n.pts=n.pts;delete f.n.m;delete f.n.fs;
      if(f.n.fr&&!p.every(function(q){return bimLdrIn(bimBobFind(W.objs,f.n.fr).n,q);}))delete f.n.fr;
      P.pts=[];P.tool='select';P.last=null;P.say=n.pts.length+' counted';
      return bimBdeCommit(W,null,[f.n.id]);
    }
  }
  if(k==='mkcut')return bimMeCutPut(p.slice());   /* __acad3dV431 */
  S=bimMkScale(k,p);
  if(!S.flat){P.pts=[];a3dToast('This view looks at an angle, so it would read wrong: measure on a plan or an elevation');bimLdrOverlay();return true;}
  n=bimMkMake(k,p,{frame:S.frame,on:S.on,ky:S.ky,objs:bimBdeWork().objs});
  if(!n)return false;
  if(k==='mkvol'){bimMeDeep(n);return true;}   /* __acad3dV431 */
  bimMkPut(n,k==='mkring'?'Cloud placed':n.k==='line'||n.k==='pgn'?bimLdrToolOf(k)[1]+' drawn':n.k==='cnt'?n.pts.length+' counted':bimLdrToolOf(k)[1]+': '+bimMkValue(n));
  return true;
}
function bimMkStampAsk(a){
  var S=bimLdrStage(),r=S.getBoundingClientRect(),q=A3D_LDR.z*bimLdrK(),L=bimMkStamps();
  function put(s,col){
    var me=bimMkLine(frMe(),60),d=bimMkDay(bimMkNow());
    bimMkPut(bimMkMake('mkstamp',[a],{s:s,col:col,sub:(me?me+', ':'')+d}),'Stamp placed');
  }
  bimLtMenuOpen(r.left+A3D_LDR.x+a[0]*q,r.top+A3D_LDR.y+a[1]*q+8,L.map(function(x){return [x[0],x[0]];}).concat(['-',['Your own words\u2026','own']]),function(v){
    var c=L.filter(function(x){return x[0]===v;})[0];
    if(v!=='own'){put(v,c[1]);return;}
    setTimeout(function(){bimAskText('What the stamp says','','Place',function(t){t=bimMkLine(t,60);if(t)put(t,'#d0021b');});},0);
  });
}
/* a day as it is read: 28 Dec 2026 */
function bimMkDay(at){
  var d=at?new Date(at):null;
  return d&&isFinite(d.getTime())?d.getDate()+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()]+' '+d.getFullYear():'';
}
/* ---- the pen: one stroke, from the press to the lift ---- */
function bimMkInkOn(p,id){A3D_MK.ink={id:id,P:[p]};}
function bimMkInkTo(p){var L=A3D_MK.ink.P,q=L[L.length-1];if(Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])>bimLdrPx())L.push(p);}
function bimMkInkUp(){
  var I=A3D_MK.ink,n;
  A3D_MK.ink=null;
  n=I.P.length>1?bimMkMake('mkpen',bimMkThin(I.P,Math.max(0.05,0.6*bimLdrPx())),{objs:bimBdeWork().objs}):null;
  if(n&&bimMkPut(n,'Drawn'))bimMkAgain('mkpen');   /* a hand draws more than one line */
  else bimLdrOverlay();
}
/* what the tool in hand would leave, as it will look */
function bimMkPreview(tool,pts){
  var S,n;
  if(A3D_MK.ink)return A3D_MK.ink.P.length>1?bimMkSvg(bimMkMake('mkpen',A3D_MK.ink.P,{objs:bimLdrCatchable().W.objs}),0,0,false):'';
  S=bimMkScale(tool,pts);n=bimMkMake(tool,pts,{frame:S.flat?S.frame:null,on:S.on,ky:S.ky,objs:bimLdrCatchable().W.objs});
  return n?bimMkSvg(n,0,0,false):'';
}
/* what the line at the foot says */
function bimMkSay(tool,n){
  if(tool==='mkcloud'||tool==='mkhi')return (tool==='mkhi'?'Highlight':'Cloud')+(n<1?': drag over what it is about':': the opposite corner');
  if(tool==='mkplus')return n<1?'Cloud and words: drag over what it is about':n<2?'Cloud and words: the opposite corner':'Cloud and words: click where its words go';   /* __acad3dV428 */
  if(tool==='mkbox'||tool==='mkell')return (tool==='mkbox'?'Rectangle':'Ellipse')+(n<1?': click a corner of it':': the opposite corner');
  if(tool==='mkarrow')return n<1?'Arrow: click what it points at':'Arrow: click where it starts from';
  if(tool==='mkarc')return n<1?'Arc: click one end':n<2?'Arc: click its other end':'Arc: click a point it goes through';
  if(tool==='mkline'||tool==='mkpgn')return (tool==='mkline'?'Line':'Polygon')+(n<1?': click its first point':': next point'+(n>(tool==='mkline'?1:2)?'. Enter ends it':'')+', U takes a point back');
  if(tool==='mkput')return bimMtSay();
  if(tool==='mkleg')return bimMgSay();   /* __acad3dV431 */
  if(bimMeSay(tool,n))return bimMeSay(tool,n);
  if(tool==='mkring')return n<1?'Cloud: click round what it is about':'Cloud: next point'+(n>2?'. Enter closes it':'')+', U takes a point back';
  if(tool==='mkcall')return n<1?'Callout: click what it points at':'Callout: click where its words go';
  if(tool==='mkpen')return 'Pen: draw. Esc puts it down';
  if(tool==='mknote')return 'Note: click where it goes, then type';
  if(tool==='mkpunch')return 'Punch item: click where it is, then type what has to be done';
  if(tool==='mkstamp')return 'Stamp: click where it goes';
  if(tool==='mkcnt')return n<1?'Count: click each thing'+(A3D_MK.add?' to add':''):n+' counted: click the next. Enter ends it, U takes one back';
  if(tool==='mklen'&&A3D_MK.cal)return n<1?'Scale: click one end of something you know the length of':'Scale: click its other end';
  if(tool==='mklen')return n<1?'Length: click the first point; inside a view it measures the model':'Length: next point'+(n>1?'. Enter ends it, U takes a point back':'');
  return n<1?'Area: click its first corner; inside a view it measures the model':'Area: next corner'+(n>2?'. Enter closes it':'')+', U takes a point back';
}
/* ---- the row of tools ---- */
var BIM_MK_ICONS={mk:'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',mkcloud:'M7 18a3 3 0 0 1-3-4 3 3 0 0 1 2-5 3.500 3.500 0 0 1 6-3 3.500 3.500 0 0 1 6 3 3 3 0 0 1 2 5 3 3 0 0 1-3 4 3 3 0 0 1-5 1 3 3 0 0 1-5-1z',
  mkring:'M6 17a3 3 0 0 1-1-5 3 3 0 0 1 3-5 3 3 0 0 1 5-2 3 3 0 0 1 5 4 3 3 0 0 1 0 5 3 3 0 0 1-5 3 3 3 0 0 1-7 0zM11 12h2M12 11v2',mkcall:'M9 4h12v8H9zM9 11L3 20M3 20v-4M3 20h4',mkhi:'M4 8h16v8H4zM7 12h10M4 20h16',
  mkpen:'M3 17c3-9 6-9 6-3s4 5 6-1 4-5 6-3',mknote:'M4 5h16v11h-8l-4 4v-4H4zM8 9h8M8 12h5',mkpunch:'M12 21c-4-5-6-8-6-11a6 6 0 0 1 12 0c0 3-2 6-6 11zM9.500 10l2 2 3.500-4',mkstamp:'M9 4h6l-1 8h5v4H5v-4h5zM5 20h14',mkcnt:'M7 7m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0M17 9m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0M10 17m-3 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  mklen:'M3 15L15 3l6 6L9 21zM7 11l2 2M10 8l3 3M13 5l2 2',mkarea:'M4 6l9-2 7 6-3 10-12-3z',list:'M4 5h16v11h-8l-4 4v-4H4z',mkplus:'M5 20a2.500 2.500 0 0 1-1-4 2.500 2.500 0 0 1 2-4 3 3 0 0 1 5 0 2.500 2.500 0 0 1 2 4 2.500 2.500 0 0 1-2 4 4 4 0 0 1-6 0zM13 13l3-4M13 3h8v6h-8z',meas:'M4 20V4l16 16zM8 16v-4l4 4z',shape:'M3 3h9v9H3zM15 9a6 6 0 1 1-6 6',kept:'M4 5h7v6H4zM13 5h7v6h-7zM4 13h7v6H4zM16.500 13v6M13.500 16h6'};
function bimMkIcon(k){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+BIM_MK_ICONS[k]+'"/></svg>';}
function bimMkRowBtn(){return '<button type="button" data-ldr="mkrow" aria-expanded="'+A3D_MK.row+'" title="Clouds, callouts, notes, punch items, stamps, counts and measures">'+bimMkIcon('mk')+'<span>Markup</span></button>';}
function bimMkRow(){
  if(!A3D_MK.row)return '';
  return '<div class="a3d-ldr-bar a3d-mk-row"><div class="a3d-ldr-tools" role="toolbar" aria-label="Mark up the sheet">'+BIM_MK_TOOLS.filter(function(t){return !t[4];}).map(function(t){
    return '<button type="button" data-ldr="t:'+t[0]+'" aria-pressed="'+(A3D_LDR.tool===t[0])+'" title="'+t[1]+' ('+t[2][0]+', then Enter)">'+bimMkIcon(t[0])+'<span>'+t[1]+'</span></button>';
  }).join('')+'<button type="button" data-ldr="mkshape" aria-haspopup="menu" title="Line, arrow, arc, rectangle, ellipse, polygon">'+bimMkIcon('shape')+'<span>Shapes</span></button><button type="button" data-ldr="mkmeas" aria-haspopup="menu" title="Perimeter, room area, cut out, volume, angle, radius; a legend, a punch list">'+bimMkIcon('meas')+'<span>Measures</span></button><button type="button" data-ldr="mktools" title="Tools kept ready: your own, the project\'s, and sets to start from">'+bimMkIcon('kept')+'<span>Tools</span></button><button type="button" data-ldr="mklist" title="Every markup of the set, with its status and answers">'+bimMkIcon('list')+'<span>Comments</span></button></div></div>';
}
/* __acad3dV428: a tool again as it was, with the look of the kept tool it came from */
function bimMkAgain(k){A3D_MK.keep=true;try{bimLdrTool(k);}finally{A3D_MK.keep=false;}}
function bimMkShapes(b){
  var r=b.getBoundingClientRect();
  bimLtMenuOpen(r.left,r.bottom+4,BIM_MK_TOOLS.filter(function(t){return t[4]==='shape';}).map(function(t){return [t[1],t[0]];}),function(k){bimLdrTool(k);});
}
function bimMkRowGo(on){A3D_MK.row=on===undefined?!A3D_MK.row:!!on;if(!A3D_MK.row&&bimMkIs(A3D_LDR.tool))bimLdrTool('select');bimClbOpen();}
export {
  A3D_MK, bimMkAgain, bimMkDay, bimMkEnd, bimMkInkOn, bimMkInkTo, bimMkInkUp, bimMkLayer, bimMkMake, bimMkNow,
  bimMkPoint, bimMkPreview, bimMkPrints, bimMkPut, bimMkRow, bimMkRowBtn, bimMkRowGo, bimMkSay, bimMkScale,
  bimMkShapes, bimMkSvg, bimMkSync, bimMkValue, bimMkWords
};
