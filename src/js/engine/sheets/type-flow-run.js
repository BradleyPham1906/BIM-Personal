import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimSyncStatusHint } from '../drawing/plan-mode-sketch.js';
import { bimLayerById, bimLayerEff, bimLayerZero } from '../layers/layer-rules.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimPropGroup, bimPropRow, bimPropText } from '../properties/palette.js';
import { bimBoardById, bimPresOpenBoard, bimPresSeq } from './boards.js';
import { bimTsKeys, bimTsTake } from './type-set.js';
import {
  bimFwCan, bimFwChains, bimFwJoin, bimFwKinds, bimFwLay, bimFwPart, bimFwSides, bimFwTo
} from './type-flow.js';
import { bimBobBox, bimBobFind, bimBobLayer, bimBobMax, bimBobNewId, bimBobValid } from './board-objects.js';
import { bimLiveShow } from './live-sources.js';
import { bimTsHigh, bimTsLines, bimTsStyles, bimTsWide } from './type-draw.js';
import { bimBdsPts } from './board-design.js';
import {
  A3D_BDE, bimBdeCommit, bimBdePickable, bimBdeSel, bimBdeSelect, bimBdeWork
} from './board-design-edit.js';
import { bimLdrPlinePts, bimLdrR } from './layout-draw.js';
import { A3D_LDR, bimLdrPx } from './layout-view.js';
import { bimLdrImp, bimLdrTool } from './layout-draw-run.js';
import { bimLdrOverlay } from './layout-point.js';
import { bimPuGive } from './page-punch-run.js';
import { bimPxIs, bimPxObjs } from './page-parents.js';

/* type-flow-run.js -- V423 (docs/work-orders/v423/SPEC.md): text that goes on in another frame and round pictures, on the pages: which frames a
   story has, what is in its way, and linking them by hand. The lines are type-flow.js's. The words of a story are its first frame's, wherever
   they are changed from. */
var A3D_FW={load:null,memo:{},n:0,map:null,of:[]};
/* the set's chains now */
function bimFwNow(){
  var L=bimPresSeq().filter(function(e){return e.t==='board'&&e.b.drawing;}).map(function(e){return e.b;}),was=A3D_FW.of,k=L.map(function(B){return (B.objs||[]).map(function(n){return n.nx?n.id+'>'+n.nx:'';}).join('');}).join('|');
  if(!A3D_FW.map||A3D_FW.key!==k||was.length!==L.length||L.some(function(B,i){return was[i]!==B.objs;})){A3D_FW.key=k;A3D_FW.of=L.map(function(B){return B.objs;});A3D_FW.map=bimFwChains(L);}
  return A3D_FW.map;
}
function bimFwChain(B,n){return B&&n&&n.t==='text'&&!B.tbed&&!n.pm?bimFwNow().of[B.id+':'+n.id]||null:null;}
/* ---- what is in a frame's way: L, the page's objects ---- */
function bimFwObs(n,L){
  var out=[];
  if(n.iw||n.ro||n.fit==='auto-w')return out;
  L.forEach(function(o){
    var ly,s,q,g=o.tw&&o.tw.o;
    if(!o.tw||o===n||o.id===n.id||(n.pm&&!o.pm))return;
    ly=bimBobLayer(o);s=ly?bimLayerEff(ly):null;
    if(s&&(!s.on||s.frozen))return;
    q=bimBobBox(o);
    if(!q||(n.x>=q.x-0.01&&n.y>=q.y-0.01&&n.x+n.w<=q.x+q.w+0.01&&n.y+n.h<=q.y+q.h+0.01))return;   /* words that stand on a picture are not pushed off it */
    if(q.x-g>=n.x+n.w||q.x+q.w+g<=n.x||q.y+q.h+g<=n.y||(n.fit==='fixed'&&q.y-g>=n.y+n.h))return;
    q={x:q.x-n.x,y:q.y-n.y,w:q.w,h:q.h,k:o.tw.k,o:g,s:o.tw.s};
    if(q.k==='shape'){
      if(o.t==='ellipse')q.ell=true;
      else if(o.t==='poly'||o.t==='star')q.pts=bimBdsPts(o,o.w,o.h).map(function(p){return [p[0]+q.x,p[1]+q.y];});
      else if(o.t==='pline'&&o.cl)q.pts=bimLdrPlinePts(o).map(function(p){return [p[0]-n.x,p[1]-n.y];});
    }
    out.push(q);
  });
  return out;
}
function bimFwRun(n,F,s){
  var key=JSON.stringify([n.s,n.pp,n.rr,n.ps,bimTsTake(n),F,s,bimTsStyles()]),R=A3D_FW.memo[key];
  if(!R){
    if(A3D_FW.n++>80){A3D_FW.memo={};A3D_FW.n=0;}
    R=A3D_FW.memo[key]=bimFwLay(n,F,bimTsStyles(),bimTsWide,bimTsHigh,s);
  }
  return R;
}
function bimFwFrame(n,L){return {w:n.w,h:n.h,cols:n.cols||1,gut:n.gut===undefined?5:n.gut,fit:n.fit==='fixed'||n.nx?'fixed':'auto-h',obs:bimFwObs(n,L)};}
/* the lines of text n on page B, as bimTsLines gives them, when it is one of several frames or something is in its way; else null. s: its live
   words. With of and at: how many frames, and which this is; from and to: the words it shows */
function bimFwOf(n,B,s){
  var C,i=0,L,F,R;
  if(!n||n.t!=='text'||n.ro||!B||B.tbed||!B.drawing||!(n.pm||(B.objs||[]).indexOf(n)>=0))return null;
  C=bimFwChain(B,n);
  if(C){
    F=C.map(function(q){return bimFwFrame(q.n,bimPxObjs(bimBoardById(q.b)));});F.forEach(function(f){f.fit='fixed';});
    while(C[i].n!==n&&i<C.length-1)i++;
    R=bimFwRun(C[0].n,F);
  }else{
    L=bimFwFrame(n,bimPxObjs(B));
    if(!L.obs.length)return null;
    R=bimFwRun(n,[L],s);
  }
  F=R.f[i];
  return {w:F.w,h:F.h,lines:F.lines,over:i===R.f.length-1?R.over:0,from:F.from,to:F.to,at:i,of:R.f.length};
}
/* a frame as high as its words, while L are the page's objects to be: its height round what is in its way, or null */
function bimFwHigh(n,B,L){
  var F;
  if(n.t!=='text'||n.fit!=='auto-h'||n.ro||!B||B.tbed||!B.drawing)return null;
  F=bimFwFrame(n,L.concat(bimPxObjs(B).filter(function(o){return o.pm;})));
  return F.obs.length?bimFwRun(n,[F],n.bind?bimLiveShow(n,B,false).s:undefined).f[0].h:null;
}

/* ---- the story of a frame, to be changed: W, the page being worked on ---- */
/* a frame of any page as a copy to change; bimBdeCommit puts the ones of other pages back (W.far) */
function bimFwCopy(W,b,id){
  var f,B,i;
  if(b===W.B.id){f=bimBobFind(W.objs,id);return f&&f.n;}
  W.far=W.far||[];
  for(i=0;i<W.far.length;i++)if(W.far[i].b===b&&W.far[i].n.id===id)return W.far[i].n;
  B=bimBoardById(b);f=B&&bimBobFind(B.objs||[],id);
  if(!f)return null;
  f={b:b,n:JSON.parse(JSON.stringify(f.n))};W.far.push(f);
  return f.n;
}
function bimFwIn(W,n){var B=W&&bimBoardById(W.B.id),f=B&&!W.B.tbed&&n&&n.t==='text'?bimBobFind(B.objs||[],n.id):null;return f?bimFwChain(B,f.n):null;}
/* the frame that has the words of n: itself, or the first of its story */
function bimFwHead(W,n){var C=bimFwIn(W,n);return (C&&bimFwCopy(W,C[0].b,C[0].n.id))||n;}
function bimFwPutBack(W){
  (W.far||[]).forEach(function(q){
    var B=bimBoardById(q.b),f=B&&bimBobFind(B.objs||[],q.n.id),v=bimBobValid([q.n],[]);
    if(f&&v&&v.length){B.objs=B.objs.slice();B.objs[f.i]=v[0];}
  });
}
/* settings onto the story of the frame id of the open page; null takes one off */
function bimFwPut(id,o){
  var W=bimBdeWork(),f=W&&bimBobFind(W.objs,id),H,k;
  if(!f)return false;
  H=bimFwHead(W,f.n);
  for(k in o)if(o.hasOwnProperty(k)){if(o[k]===null)delete H[k];else H[k]=o[k];}
  return bimBdeCommit(W,null,[id]);
}
function bimFwLook(H){var o=bimTsTake(H);if(H.ps)o.ps=H.ps;return o;}
/* frames that are gone: the story goes on past them, and its words, when they were the first's, are the next one's. was: the chains before */
function bimFwMend(was){
  was.L.forEach(function(C){
    var on=C.map(function(q){var B=bimBoardById(q.b),f=B&&bimBobFind(B.objs||[],q.n.id);return f?{b:q.b,n:f.n}:null;}),L=on.filter(function(q){return q;}),H=C[0].n,k,o;
    if(!L.length||L.length===C.length)return;
    if(!on[0]){
      o=bimFwLook(H);bimTsKeys().forEach(function(K){delete L[0].n[K[0]];});delete L[0].n.ps;
      for(k in o)L[0].n[k]=o[k];
      L[0].n.s=H.s;['pp','rr'].forEach(function(x){if(H[x])L[0].n[x]=H[x];else delete L[0].n[x];});
    }
    L.forEach(function(q,i){if(i<L.length-1)q.n.nx=bimFwTo(q.b,L[i+1].b,L[i+1].n.id);else delete q.n.nx;});
  });
}
/* a copy c of the text n of page B, on its own: with the words that n shows */
function bimFwAlone(c,n,B){
  var C=bimFwChain(B,n),R,H,o,k;
  delete c.nx;
  if(!C)return c;
  C.forEach(function(q){if(q.b===B.id&&q.n.id===n.id)n=q.n;});
  R=bimFwOf(n,B);H=C[0].n;o=bimFwLook(H);for(k in o)c[k]=o[k];
  o=R.from===null?{s:'',pp:null,rr:null}:bimFwPart(H,R.from,R.to);
  for(k in o)if(o[k]===null)delete c[k];else c[k]=o[k];
  return c;
}
/* a page copied: a story that is all on it stays one in the copy */
function bimFwPageCopy(B){
  return bimPuGive((B.objs||[]).map(function(n){
    var c=JSON.parse(JSON.stringify(n)),C=bimFwChain(B,n);
    return C&&!C.every(function(q){return q.b===B.id;})?bimFwAlone(c,n,B):c;
  }),null);   /* __acad3dV427: a copy's punch items have numbers of their own */
}

/* ---- linking, by hand ---- */
function bimFwCanLink(W,n){return !!(n&&n.t==='text'&&!n.bind&&!n.ro&&W&&W.B.drawing&&!W.B.tbed&&!bimPxIs(W.B));}
/* the text of the frame id in hand: the next frame drawn, or pressed, on this page or another, is where it goes on */
function bimFwTakeUp(id){
  var W=bimBdeWork(),f=W&&bimBobFind(W.objs,id),C;
  if(!f||!bimFwCanLink(W,f.n)){a3dToast(f&&f.n.bind?'A live text stays in one frame':'Only a text on a sheet, not turned, goes on in another frame');return false;}
  C=bimFwIn(W,f.n);
  if(C&&C[C.length-1].b===W.B.id)id=C[C.length-1].n.id;
  A3D_FW.load=C?{b:C[C.length-1].b,id:C[C.length-1].n.id}:{b:W.B.id,id:id};
  bimLdrTool('tframe',true);
  return true;
}
function bimFwSource(W){var L=A3D_FW.load,n=L&&bimFwCopy(W,L.b,L.id);if(L&&!n){A3D_FW.load=null;a3dToast('The text in hand is no longer there');}return n;}
/* a new frame, drawn */
function bimFwPlace(S){
  var W=bimBdeWork(),L=A3D_FW.load,src=W&&bimFwSource(W),ly=bimLayerById(A3D.activeLayer)||bimLayerZero(),st=ly?bimLayerEff(ly):null,n,o,k;
  if(!src)return false;
  if(bimPxIs(W.B)){a3dToast('A story goes on on a sheet, not on a parent page');return false;}
  if(st&&(!st.on||st.frozen||st.locked)){a3dToast('The current layer, '+ly.name+', is '+(st.locked?'locked':'off')+': pick another in Layers to draw');return false;}
  if(W.objs.length>=bimBobMax()){a3dToast('A sheet holds '+bimBobMax()+' objects at most');return false;}
  n={id:bimBobNewId(W.objs),t:'text',x:bimLdrR(S.x),y:bimLdrR(S.y),w:bimLdrR(S.w),h:bimLdrR(S.h),s:'',fit:'fixed',layer:ly?ly.id:undefined};
  o=bimFwLook(src);for(k in o)n[k]=o[k];
  src.fit='fixed';src.nx=bimFwTo(L.b,W.B.id,n.id);W.objs.push(n);
  return bimFwEnd(W,n.id);
}
function bimFwEnd(W,id){
  A3D_FW.load=null;A3D_LDR.tool='select';A3D_LDR.pts=[];
  if(!bimBdeCommit(W,null,[id]))return false;
  A3D_LDR.last='tframe';A3D_LDR.say='The text goes on here';bimSyncStatusHint();
  return true;
}
/* a text the one in hand can go on in, under a point */
function bimFwUnder(p){
  var W=bimBdeWork(),hit=null;
  W.objs.forEach(function(n){if(n.t==='text'&&n.fit!=='auto-w'&&p[0]>=n.x&&p[0]<=n.x+n.w&&p[1]>=n.y&&p[1]<=n.y+n.h&&bimBdePickable(W,n.id))hit=n.id;});
  return hit;
}
/* a frame that is there already: its own words follow the story's */
function bimFwJoinTo(id){
  var W=bimBdeWork(),L=A3D_FW.load,src=W&&bimFwSource(W),f=W&&bimBobFind(W.objs,id),C,S,H,o,k;
  if(!src||!f)return false;
  if(!bimFwCanLink(W,f.n)){a3dToast(f.n.bind?'A live text stays in one frame':'Text cannot go on in that');return false;}
  C=bimFwIn(W,f.n);S=bimFwNow().of[L.b+':'+L.id];
  if((L.b===W.B.id&&L.id===id)||(S&&C===S)){a3dToast('That frame is of this text already');return false;}
  if(C&&C[0].n.id!==id){a3dToast('Another text goes on in that frame: unlink it first, in Properties');return false;}
  H=S?bimFwCopy(W,S[0].b,S[0].n.id):src;o=bimFwJoin(H,f.n);
  for(k in o)if(o[k]===null)delete H[k];else H[k]=o[k];
  f.n.s='';delete f.n.pp;delete f.n.rr;f.n.fit='fixed';
  src.fit='fixed';src.nx=bimFwTo(L.b,W.B.id,id);
  return bimFwEnd(W,id);
}
/* the link broken after the frame id (or before it). The words stay with the first part */
function bimFwCut(id,before){
  var W=bimBdeWork(),f=W&&bimBobFind(W.objs,id),C=f&&bimFwIn(W,f.n),i,n;
  if(!C)return false;
  for(i=0;i<C.length;i++)if(C[i].b===W.B.id&&C[i].n.id===id)break;
  n=before?i>0&&bimFwCopy(W,C[i-1].b,C[i-1].n.id):f.n;
  if(!n||!n.nx)return false;
  delete n.nx;
  return bimBdeCommit(W,'Unlinked. The words that do not fit wait in the frame before: its + puts them in another',[id]);
}
/* to the frame before (-1) or after (1) */
function bimFwGo(id,d){
  var W=bimBdeWork(),f=W&&bimBobFind(W.objs,id),C=f&&bimFwIn(W,f.n),i,q;
  if(!C)return false;
  for(i=0;i<C.length;i++)if(C[i].b===W.B.id&&C[i].n.id===id)break;
  q=C[i+d];if(!q)return false;
  if(q.b!==W.B.id&&!bimPresOpenBoard(q.b))return false;
  bimBdeSelect([q.n.id]);bimLdrOverlay();
  return true;
}

/* ---- the two small boxes at a selected frame's sides, and the lines between frames ---- */
/* u: a screen pixel, mm. Where the words come in, and where they go on */
function bimFwPorts(n,u){var d=n.h>60*u?20*u:n.h/2;return [[n.x,n.y+d],[n.x+n.w,n.y+n.h-d]];}
function bimFwPortAt(ev,p){
  var W,f,Q,r=(ev.pointerType==='touch'?16:8)*bimLdrPx(),i;
  if(A3D_BDE.sel.length!==1||A3D_LDR.vp)return null;
  W=bimBdeWork();f=W&&bimBobFind(W.objs,A3D_BDE.sel[0]);
  if(!f||!bimFwCanLink(W,f.n)||f.n.fit==='auto-w'||!bimBdePickable(W,f.n.id))return null;
  Q=bimFwPorts(f.n,bimLdrPx());
  for(i=1;i>=0;i--)if(Math.abs(Q[i][0]-p[0])<=r&&Math.abs(Q[i][1]-p[1])<=r)return {id:f.n.id,out:i===1};
  return null;
}
/* pressed: on to the frame the words go to or come from; from a last frame, the words are taken up */
function bimFwPress(q){
  if(bimFwGo(q.id,q.out?1:-1))return;
  if(q.out)bimFwTakeUp(q.id);else a3dToast('The text starts here');
}
function bimFwMarks(n,W,u){
  var B=bimBoardById(W.B.id),f=B&&bimBobFind(B.objs||[],n.id),R,C,Q,h='',s=7*u,i;
  if(!f||!bimFwCanLink(W,n)||n.fit==='auto-w')return '';
  C=bimFwChain(B,f.n);R=C?bimFwOf(f.n,B):null;i=R?R.at:0;Q=bimFwPorts(n,u);
  if(C)C.forEach(function(q,k){
    var a,b,z=C[k+1];
    if(!z||q.b!==B.id||z.b!==B.id)return;
    a=bimFwPorts(q.n,u)[1];b=bimFwPorts(z.n,u)[0];
    h+='<line class="fw" x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke-width="'+1.2*u+'"/>';
  });
  function box(p,k){
    var x=p[0],y=p[1];
    h+='<rect class="port'+(k==='+'?' over':'')+'" x="'+(x-s)+'" y="'+(y-s)+'" width="'+2*s+'" height="'+2*s+'" stroke-width="'+1.2*u+'"/>';
    if(k==='>')h+='<path class="portm" d="M'+(x-2.5*u)+' '+(y-3*u)+'L'+(x+3*u)+' '+y+'L'+(x-2.5*u)+' '+(y+3*u)+'z"/>';
    if(k==='+')h+='<path class="portm over" d="M'+(x-3.5*u)+' '+y+'H'+(x+3.5*u)+'M'+x+' '+(y-3.5*u)+'V'+(y+3.5*u)+'" stroke-width="'+1.6*u+'"/>';
  }
  if(!C){R=f.n.fit==='fixed'?bimFwOf(f.n,B)||bimTsLines(f.n):{over:0};}
  if(C&&i>0)box(Q[0],'>');
  box(Q[1],C&&i<C.length-1?'>':R.over?'+':'');
  return h;
}
/* Properties: a text's place in its story; and for anything text can go round, how */
function bimFwPropsHtml(n,W){
  var B=bimBoardById(W.B.id),f=B&&bimBobFind(B.objs||[],n.id),C=f&&bimFwChain(B,f.n),R=C&&bimFwOf(f.n,B),g='',at;
  if(!bimFwCanLink(W,n))return '';
  function b(a,t,w){return '<button type="button" class="a3d-pedit" data-fwa="'+a+'"'+(w?' title="'+w+'"':'')+'>'+t+'</button>';}
  if(C){
    at=function(q){var S=q&&q.b!==B.id?bimBoardById(q.b):null;return S?', on '+bimEsc((S.num?S.num+' ':'')+S.name):'';};
    g=bimPropText('Linked','Part '+(R.at+1)+' of '+R.of+at(null),true)+'<div class="a3d-pnote a3d-fwb">'+(R.at>0?b('prev','The part before'+at(C[R.at-1])):'')+(R.at<R.of-1?b('next','The part after'+at(C[R.at+1])):b('load','Go on in another frame','Then draw a frame, or press a text'))+'</div>'+
      '<div class="a3d-pnote a3d-fwb">'+(R.at>0?b('cutb','Unlink before it'):'')+(R.at<R.of-1?b('cuta','Unlink after it'):'')+'</div>';
    if(R.over)g+='<div class="a3d-pnote a3d-tswarn">'+R.over+' line'+(R.over===1?' does':'s do')+' not fit in the last frame.</div>';
  }else g='<div class="a3d-pnote a3d-fwb">'+b('load','Go on in another frame','Then draw a frame, or press a text')+'</div>';
  return g;
}
function bimFwWrapHtml(n,W){
  var g='',q=n.tw,o=function(L,v){return L.map(function(x){return '<option value="'+x[0]+'"'+(x[0]===(v||'')?' selected':'')+'>'+x[1]+'</option>';}).join('');},I=bimLdrImp()?25.4:1;
  if(!W.B.drawing||W.B.tbed)return '';
  if(bimFwCan(n.t)){
    g+=bimPropRow('Text around it','<select data-fwf="k">'+o(bimFwKinds().filter(function(x){return x[0]!=='shape'||/^(ellipse|poly|star|pline)$/.test(n.t);}),q&&q.k)+'</select>');
    if(q){g+=bimPropRow('Kept off ('+(I===1?'mm':'in')+')','<input type="number" data-fwf="o" min="0" step="'+(I===1?1:0.05)+'" value="'+Math.round(q.o/I*1000)/1000+'">');if(q.k!=='jump')g+=bimPropRow('Text stands','<select data-fwf="s">'+o(bimFwSides(),q.s)+'</select>');}
  }
  if(n.t==='text'&&n.fit!=='auto-w'&&!n.ro)g+=bimPropRow('Go over things in its way','<input type="checkbox" data-fwf="iw"'+(n.iw?' checked':'')+'>');
  return g?bimPropGroup('Text wrap',g):'';
}
function bimFwListen(body){
  if(!body||body.getAttribute('data-fwwired'))return;
  body.setAttribute('data-fwwired','1');
  body.addEventListener('click',function(ev){
    var b=ev.target.closest('[data-fwa]'),k,id=A3D_BDE.sel[0];
    if(!b||!id)return;
    k=b.getAttribute('data-fwa');
    if(k==='load')bimFwTakeUp(id);else if(k==='prev'||k==='next')bimFwGo(id,k==='next'?1:-1);else bimFwCut(id,k==='cutb');
  });
  body.addEventListener('change',function(ev){
    var t=ev.target,f=t.getAttribute&&t.getAttribute('data-fwf'),W,v;
    if(!f)return;
    ev.stopPropagation();
    W=bimBdeWork();if(!W)return;
    if(f==='o'){v=parseFloat(t.value);if(!isFinite(v))return;v=Math.max(0,v)*(bimLdrImp()?25.4:1);}
    bimBdeSel(W).forEach(function(id){
      var n=bimBobFind(W.objs,id).n;
      if(f==='iw'){if(n.t==='text'){if(t.checked)n.iw=true;else delete n.iw;}return;}
      if(!bimFwCan(n.t))return;
      if(f==='k'){if(!t.value)delete n.tw;else n.tw={k:t.value,o:n.tw?n.tw.o:3,s:n.tw?n.tw.s:'both'};}
      else if(n.tw)n.tw[f]=f==='o'?v:t.value;
    });
    bimBdeCommit(W,null,bimBdeSel(W));
  },true);
}
window.__a3dFlow={of:function(b,id){var B=bimBoardById(b),f=B&&bimBobFind(B.objs||[],id),R=f&&bimFwOf(f.n,B);return R?{at:R.at,of:R.of,from:R.from,to:R.to,over:R.over,h:R.h,lines:R.lines.map(function(l){return {x:l.x,y:l.y,w:l.w,t:l.runs.map(function(r){return r.t;}).join('')};})}:null;},
  load:function(){return A3D_FW.load;},take:function(id){return bimFwTakeUp(id);},to:function(id){return bimFwJoinTo(id);},cut:function(id,b){return bimFwCut(id,b);},ports:function(id){var f=bimBobFind(bimBdeWork().objs,id);return f&&bimFwPorts(f.n,bimLdrPx());}};
export {
  A3D_FW, bimFwAlone, bimFwHead, bimFwHigh, bimFwIn, bimFwJoinTo, bimFwListen, bimFwMarks, bimFwMend,
  bimFwNow, bimFwOf, bimFwPageCopy, bimFwPlace, bimFwPortAt, bimFwPress, bimFwPropsHtml, bimFwPut,
  bimFwPutBack, bimFwUnder, bimFwWrapHtml
};
