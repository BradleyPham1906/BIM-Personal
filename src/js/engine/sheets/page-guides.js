import { a3dToast } from '../core/app-util.js';
import { A3D_SNAP, pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimPropGroup, bimPropRow, bimPropText } from '../properties/palette.js';
import { A3D_CLB } from '../site-analysis/climate-board.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimBoardById, bimPresData } from './boards.js';
import { bimBrdRec } from './board-figures.js';
import {
  bimPxBleedKeep, bimPxCatch, bimPxCols, bimPxKeep, bimPxLines, bimPxR, bimPxSetOf, bimPxTicks
} from './page-setup.js';
import { bimPgBoardPage } from './page-sizes.js';
import { bimBdeAdd } from './board-design-edit.js';
import { A3D_LDR, bimLdrK, bimLdrPage, bimLdrPlace, bimLdrPx, bimLdrStage } from './layout-view.js';
import { bimLdrImp, bimLdrPaperLen } from './layout-draw-run.js';
import { bimLdrOverlay } from './layout-point.js';
import {
  bimPxBack, bimPxDrawn, bimPxGive, bimPxIs, bimPxLabel, bimPxName, bimPxNew, bimPxNumberOf, bimPxOf,
  bimPxOpen, bimPxParents, bimPxRelease, bimPxSheets, bimPxUsed
} from './page-parents.js';

/* page-guides.js -- V423 (docs/work-orders/v423/SPEC.md): margins, columns, guides and rulers over a sheet that is drawn on. They are caught by the
   tools and by what is dragged, and never printed. Pulling from a ruler makes a guide; dropping one back on a ruler, or off the paper, takes it
   away. What is worked out is page-setup.js's; whether they show is kept in this browser. */
var A3D_PXG={read:false,rul:false,show:true,lock:false,drag:null,hit:null};
var BIM_PXG_KEY='a3d-page-guides';
function bimPxView(){
  var q,G=A3D_PXG;
  if(!G.read){
    G.read=true;
    try{q=JSON.parse(localStorage.getItem(BIM_PXG_KEY));}catch(e){q=null;}
    if(q){G.rul=q.rul===true;G.show=q.show!==false;G.lock=q.lock===true;}
  }
  return G;
}
function bimPxViewSet(k){
  var G=bimPxView();
  G[k]=!G[k];
  try{localStorage.setItem(BIM_PXG_KEY,JSON.stringify({rul:G.rul,show:G.show,lock:G.lock}));}catch(e){console.warn('[BIM] The rulers and guides are not remembered',e);}
  bimLdrPlace();bimLdrOverlay();refreshProps();
}
/* what the open page is set out with */
function bimPxNow(B){
  var pb=bimPgBoardPage(B),M=bimPxOf(B);
  return pb?bimPxSetOf(B,M,pb,M&&bimPgBoardPage(M)):{mg:null,gc:null,gd:[]};
}
function bimPxBleed(){return bimPresData().bl||null;}
/* the lines that can be caught now, or null */
function bimPxCatchable(B){return bimPxView().show&&B&&B.drawing&&!B.tbed&&bimPgBoardPage(B)?bimPxLines(bimPxNow(B),bimPgBoardPage(B),bimPxBleed()):null;}
/* a tool's point on them: from, the point before it, when it is held square. null when none is near */
function bimPxTake(p,from,ortho){
  var L=A3D_SNAP.point&&bimPxCatchable(bimBrdRec()),q,r;
  A3D_PXG.hit=null;
  if(!L)return null;
  q=ortho&&from?ortho:p;r=bimPxCatch(q,L,A3D_SNAP.pxThreshold*bimLdrPx());
  if(ortho&&from){if(Math.abs(q[1]-from[1])<1e-9)r.h=null;else if(Math.abs(q[0]-from[0])<1e-9)r.v=null;else return null;}
  if(r.v===null&&r.h===null)return null;
  A3D_PXG.hit=r;
  function g(v){return A3D_SNAP.grid?Math.round(v):v;}
  return [r.v===null?(ortho?q[0]:g(q[0])):r.v,r.h===null?(ortho?q[1]:g(q[1])):r.h];
}

/* ---- drawn over the paper; u: a screen pixel, mm ---- */
function bimPxMarks(u){
  var B=bimBrdRec(),pg=bimLdrPage(),G=bimPxView(),S,m,h='',D=G.drag,bl=bimPxBleed(),H=G.hit;
  if(B.tbed)return '';
  function ln(c,x0,y0,x1,y1,w){h+='<line class="'+c+'" x1="'+x0+'" y1="'+y0+'" x2="'+x1+'" y2="'+y1+'" stroke-width="'+(w||1)*u+'"/>';}
  if(G.show){
    S=bimPxNow(B);m=S.mg;
    if(bl&&bl.o)h+='<rect class="pxbl" x="'+(-bl.o)+'" y="'+(-bl.o)+'" width="'+(pg.w+2*bl.o)+'" height="'+(pg.h+2*bl.o)+'" stroke-width="'+u+'"/>';
    if(m&&pg.w-m.l-m.r>0&&pg.h-m.t-m.b>0&&m.t+m.r+m.b+m.l>0)h+='<rect class="pxmg" x="'+m.l+'" y="'+m.t+'" width="'+(pg.w-m.l-m.r)+'" height="'+(pg.h-m.t-m.b)+'" stroke-width="'+u+'"/>';
    bimPxCols(S,pg).forEach(function(c){ln('pxco',c[0],m?m.t:0,c[0],pg.h-(m?m.b:0));ln('pxco',c[1],m?m.t:0,c[1],pg.h-(m?m.b:0));});
    S.gd.forEach(function(q){
      if(D&&q[2]==='own'&&D.i===q[3])return;
      if(q[0]==='v')ln('pxgd',q[1],-20*u,q[1],pg.h+20*u);else ln('pxgd',-20*u,q[1],pg.w+20*u,q[1]);
    });
  }
  if(D&&D.at!==null){if(D.way==='v')ln('pxgd on',D.at,-20*u,D.at,pg.h+20*u,2);else ln('pxgd on',-20*u,D.at,pg.w+20*u,D.at,2);}
  if(H&&(A3D_LDR.tool!=='select'||A3D_LDR.grip)){if(H.v!==null)ln('pxon',H.v,0,H.v,pg.h,1.5);if(H.h!==null)ln('pxon',0,H.h,pg.w,H.h,1.5);}
  return h;
}
/* the two rulers at the stage's edges */
function bimPxRulers(){
  var S=bimLdrStage(),G=bimPxView(),B,on,q,imp,T;
  if(!S)return;
  B=bimBrdRec();on=G.rul&&!B.tbed;
  S.classList.toggle('a3d-pxr',on);
  ['h','v'].forEach(function(w){
    var e=S.querySelector('.a3d-px-rul.'+w),at,len,h='',k,i,x,t,z;
    if(!on){if(e)S.removeChild(e);return;}
    if(!e){e=document.createElement('div');e.className='a3d-px-rul '+w;e.setAttribute('data-pxr',w);e.title='Drag from here to pull a guide';S.appendChild(e);}
    q=A3D_LDR.z*bimLdrK();imp=bimLdrImp();T=bimPxTicks(q,imp,imp?44:46);
    at=w==='h'?A3D_LDR.x:A3D_LDR.y;len=w==='h'?S.clientWidth:S.clientHeight;
    for(k=Math.floor(-at/q/T.small);(x=at+k*T.small*q)<len;k++){
      if(x<18)continue;
      i=Math.round(T.big/T.small);z=k%i===0;t=z?0:k%i===i/2?9:13;x=Math.round(x)+0.5;
      h+=w==='h'?'M'+x+' '+t+'V18':'M'+t+' '+x+'H18';
    }
    h='<path d="'+h+'"/>';
    for(k=Math.floor(-at/q/T.big);(x=at+k*T.big*q)<len;k++){
      if(x<18)continue;
      t=imp?Math.round(k*T.big/25.4*100)/100:Math.round(k*T.big);x=Math.round(x);
      h+=w==='h'?'<text x="'+(x+3)+'" y="10">'+t+'</text>':'<text transform="translate(8 '+(x+3)+') rotate(90)" x="0" y="0">'+t+'</text>';
    }
    e.innerHTML='<svg xmlns="http://www.w3.org/2000/svg" width="'+(w==='h'?len:18)+'" height="'+(w==='h'?18:len)+'" aria-hidden="true">'+h+'</svg>';
  });
}

/* ---- pulled and moved ---- */
/* pressed: on a ruler, a new guide; on a guide of this page, that one. p: where, mm. true when the press is for a guide */
function bimPxDown(ev,p){
  var G=bimPxView(),r=ev.target.closest&&ev.target.closest('[data-pxr]'),B=bimBrdRec(),t,hit=null;
  G.drag=null;
  if(B.tbed)return false;
  if(r){G.drag={pid:ev.pointerId,way:r.getAttribute('data-pxr')==='h'?'h':'v',i:null,at:null};if(!G.show)bimPxViewSet('show');return true;}
  if(!G.show||G.lock)return false;
  t=(ev.pointerType==='touch'?10:4)*bimLdrPx();
  bimPxNow(B).gd.forEach(function(q){if(q[2]==='own'&&Math.abs(q[1]-p[q[0]==='v'?0:1])<=t)hit=q;});
  if(!hit)return false;
  G.drag={pid:ev.pointerId,way:hit[0],i:hit[3],at:hit[1],was:hit[1]};
  return true;
}
/* off: over a ruler, or past the paper: let go there, it is gone */
function bimPxOff(ev,p,way){
  var r=bimLdrStage().getBoundingClientRect(),pg=bimLdrPage(),v=way==='v'?p[0]:p[1],max=way==='v'?pg.w:pg.h;
  return (A3D_PXG.rul&&(way==='v'?ev.clientX-r.left:ev.clientY-r.top)<18)||v<0||v>max;
}
function bimPxMove(ev,p){
  var D=A3D_PXG.drag,v,s=bimLdrImp()?25.4/16:1;
  if(!D||D.pid!==ev.pointerId)return false;
  v=D.way==='v'?p[0]:p[1];
  D.off=bimPxOff(ev,p,D.way);
  D.at=D.off&&D.i===null?null:bimPxR(ev.shiftKey?v:Math.round(v/s)*s);D.moved=true;
  bimLdrOverlay();
  return true;
}
function bimPxTip(){var D=A3D_PXG.drag;return D&&D.at!==null?{t:D.off?'Let go to remove it':bimLdrPaperLen(D.at),p:D.way==='v'?[D.at,bimLdrPage().h/2]:[bimLdrPage().w/2,D.at]}:null;}
function bimPxUp(ev){
  var D=A3D_PXG.drag,B,L;
  if(!D||D.pid!==ev.pointerId)return false;
  A3D_PXG.drag=null;
  if(D.moved&&!(D.i===null&&D.at===null)&&!(D.i!==null&&!D.off&&D.at===D.was)){
    B=bimBrdRec();L=(B.gd||[]).map(function(q){return q.slice();});
    if(D.i===null)L.push([D.way,D.at]);else if(D.off)L.splice(D.i,1);else L[D.i][1]=D.at;
    bimPxPut({gd:L});
  }
  bimLdrOverlay();
  return true;
}
/* what the open page is set out with, changed: one undo step. null: as its parent has it, or none */
function bimPxPut(o){
  var B=A3D_CLB.open&&bimBoardById(A3D_CLB.cid),k,r,q={};
  if(!B||!B.drawing)return false;
  pushUndo();
  for(k in o)if(o.hasOwnProperty(k))q[k]=o[k];
  r=bimPxKeep({id:B.id},q);
  for(k in o)if(o.hasOwnProperty(k)){if(r[k]===undefined)delete B[k];else B[k]=r[k];}
  bimPxDrawn();
  return true;
}

/* ---- Properties, with nothing selected ---- */
function bimPxIn(name,v,min,step,note){return '<input type="number" data-pxf="'+name+'" value="'+(v===null||v===undefined?'':Math.round(v/(bimLdrImp()?25.4:1)*1000)/1000)+'" min="'+min+'" step="'+(step||(bimLdrImp()?0.125:1))+'"'+(note?' placeholder="'+note+'"':'')+'>';}
function bimPxChk(k,label,on){return bimPropRow(label,'<input type="checkbox" data-pxf="'+k+'"'+(on?' checked':'')+'>');}
function bimPxPropsHtml(B){
  var M=bimPxOf(B),S=bimPxNow(B),u=bimLdrImp()?' (in)':' (mm)',g='',h='',L=bimPxParents(),G=bimPxView(),bl=bimPxBleed(),n,own,st=[['1','1, 2, 3'],['i','i, ii, iii'],['I','I, II, III'],['a','a, b, c'],['A','A, B, C']];
  function b(a,t,w){return '<button type="button" class="a3d-pedit" data-pxa="'+a+'"'+(w?' title="'+w+'"':'')+'>'+t+'</button>';}
  if(bimPxIs(B)){
    n=bimPxUsed(B.id).length;
    g=bimPropText('Shows on',n?n+(n===1?' sheet':' sheets'):'No sheet yet',true)+'<div class="a3d-pnote a3d-fwb">'+b('num','Add the page number','Each sheet shows its own')+b('giveall','Put it on every sheet','New sheets get it too')+b('name','Rename')+'</div>';
    h+=bimPropGroup('Parent page',g);
  }else{
    n=(B.mpx||[]).length;
    g=bimPropRow('Parent page','<select data-pxf="mp"><option value="">None</option>'+L.map(function(q){return '<option value="'+q.id+'"'+(B.mp===q.id?' selected':'')+'>'+bimEsc(bimPxLabel(q))+'</option>';}).join('')+'<option value="+">New parent page\u2026</option></select>');
    if(M)g+='<div class="a3d-pnote">What is on it shows here, under what is on this sheet. Double-click one of its things to change it.</div><div class="a3d-pnote a3d-fwb">'+b('par','Open '+bimEsc(M.pf))+(M.objs&&M.objs.length>n?b('rel','Change all of it here','Its things become this sheet\'s own'):'')+(n?b('back','Put '+(n===1?'the one':'the '+n)+' changed here back','As on the parent page'):'')+'</div>';
    h+=bimPropGroup('Parent page',g);
    g=bimPropText('This is page',bimPxNumberOf(B),true)+bimPxChk('pn','Start anew here',!!B.pn);
    if(B.pn)g+=bimPropRow('From','<input type="number" data-pxf="pnat" min="1" max="9999" step="1" value="'+B.pn.at+'">')+bimPropRow('Written','<select data-pxf="pnst">'+st.map(function(q){return '<option value="'+q[0]+'"'+(B.pn.st===q[0]?' selected':'')+'>'+q[1]+'</option>';}).join('')+'</select>');
    h+=bimPropGroup('Page number',g);
  }
  own=!!(B.mg||B.gc);
  g=[['t','Top'],['b','Bottom'],['l','Left'],['r','Right']].map(function(q){return bimPropRow(q[1]+u,bimPxIn('mg'+q[0],S.mg&&S.mg[q[0]],0,0,'None'));}).join('')+
    bimPropRow('Columns','<input type="number" data-pxf="gcn" min="1" max="24" step="1" value="'+(S.gc?S.gc.n:1)+'">')+(S.gc&&S.gc.n>1?bimPropRow('Between them'+u,bimPxIn('gcg',S.gc.g,0)):'');
  if(M&&(M.mg||M.gc))g+='<div class="a3d-pnote">'+(own?'Set here. '+b('asp','As on parent '+bimEsc(M.pf)):'As on parent '+bimEsc(M.pf)+' until changed here.')+'</div>';
  h+=bimPropGroup('Margins and columns',g);
  g=bimPxChk('show','Show',G.show)+bimPxChk('rul','Rulers',G.rul)+bimPxChk('lock','Locked',G.lock);
  (B.gd||[]).forEach(function(q,i){g+=bimPropRow((q[0]==='v'?'From the left':'From the top')+u,bimPxIn('gd'+i,q[1],-4)+' <button type="button" class="a3d-pedit" data-pxa="gone'+i+'" aria-label="Remove this guide">Remove</button>');});
  g+='<div class="a3d-pnote a3d-fwb">'+b('gv','Add an upright one')+b('gh','Add a level one')+'</div>'+(G.rul?'<div class="a3d-pnote">Or drag one from a ruler. Drop it back on the ruler to remove it.</div>':'');
  h+=bimPropGroup('Guides',g);
  g=bimPropRow('Past the edge'+u,bimPxIn('blo',bl?bl.o:0,0))+bimPxChk('blm','Crop marks',!!(bl&&bl.m))+'<div class="a3d-pnote">For the whole set, when it is printed: the paper is that much larger, and a picture drawn past the page\'s edge fills it. '+(bimLdrImp()?'1/8 in':'3 mm')+' is usual.</div>';
  return h+bimPropGroup('Bleed',g);
}
function bimPxField(f,t){
  var B=bimBoardById(A3D_CLB.cid),I=bimLdrImp()?25.4:1,v,S,m,L,P;
  if(!B)return;
  if(f==='show'||f==='rul'||f==='lock'){if(A3D_PXG[f]!==t.checked)bimPxViewSet(f);return;}
  if(f==='mp'){if(t.value==='+')bimPxNew();else bimPxGive(t.value||null,[B]);return;}
  if(f==='pn'){bimPxPut({pn:t.checked?{at:1,st:'1'}:null});return;}
  if(f==='pnst'){bimPxPut({pn:{at:B.pn.at,st:t.value}});return;}
  if(f==='blm'||f==='blo'){
    P=bimPresData();m=P.bl||{o:0,m:false};v=parseFloat(t.value);
    if(f==='blo'&&!isFinite(v))return;
    pushUndo();m=bimPxBleedKeep({o:f==='blo'?v*I:m.o,m:f==='blm'?t.checked:m.m});
    if(m)P.bl=m;else delete P.bl;
    bimPxDrawn();return;
  }
  v=parseFloat(t.value);
  if(f==='pnat'){if(isFinite(v))bimPxPut({pn:{at:v,st:B.pn.st}});return;}
  S=bimPxNow(B);
  if(/^mg/.test(f)){m=S.mg?{t:S.mg.t,r:S.mg.r,b:S.mg.b,l:S.mg.l}:{t:0,r:0,b:0,l:0};m[f.charAt(2)]=isFinite(v)?v*I:0;L=bimPgBoardPage(B);if((/[lr]/.test(f.charAt(2))?m.l+m.r-L.w:m.t+m.b-L.h)>-1){a3dToast('The margins would leave nothing between them');refreshProps();return;}bimPxPut({mg:m});return;}
  if(!isFinite(v))return;
  if(f==='gcn')bimPxPut({gc:{n:v,g:S.gc?S.gc.g:5}});
  else if(f==='gcg')bimPxPut({gc:{n:S.gc.n,g:v*I}});
  else if(/^gd/.test(f)){L=(B.gd||[]).map(function(q){return q.slice();});L[+f.slice(2)][1]=v*I;bimPxPut({gd:L});}
}
function bimPxAct(a){
  var B=bimBoardById(A3D_CLB.cid),pg=B&&bimPgBoardPage(B),L;
  if(!pg)return;
  L=(B.gd||[]).map(function(q){return q.slice();});
  if(a==='par')bimPxOpen(B.mp);
  else if(a==='rel')bimPxRelease(null);
  else if(a==='back')bimPxBack(null);
  else if(a==='asp')bimPxPut({mg:null,gc:null});
  else if(a==='num')bimPxAddNumber();
  else if(a==='name')bimPxName(B.id);
  else if(a==='giveall'){if(bimPxGive(B.id,bimPxSheets(),true))a3dToast('Parent page '+B.pf+' is on every sheet, and new sheets get it');else a3dToast('There is no sheet yet');}
  else if(a==='gv'||a==='gh'){L.push(a==='gv'?['v',bimPxR(pg.w/2)]:['h',bimPxR(pg.h/2)]);if(!A3D_PXG.show)bimPxViewSet('show');bimPxPut({gd:L});}
  else if(/^gone/.test(a)){L.splice(+a.slice(4),1);bimPxPut({gd:L});}
}
/* the page's own number, at the foot of the page, in the middle */
function bimPxAddNumber(){
  var B=bimBrdRec(),pg=bimLdrPage(),m=bimPxNow(B).mg,h=6;
  if(!pg)return null;
  return bimBdeAdd('text',{s:'{{board.page}}',bind:{k:'tok'},fit:'fixed',al:'center',fs:10,w:30,h:h,x:bimPxR(pg.w/2-15),y:bimPxR(m&&m.b>h+2?pg.h-m.b+(m.b-h)/2:pg.h-h-1.5),nm:'Page number'});
}
function bimPxListen(body){
  if(!body||body.getAttribute('data-pxwired'))return;
  body.setAttribute('data-pxwired','1');
  body.addEventListener('click',function(ev){var b=ev.target.closest('[data-pxa]');if(b)bimPxAct(b.getAttribute('data-pxa'));});
  body.addEventListener('change',function(ev){var f=ev.target.getAttribute&&ev.target.getAttribute('data-pxf');if(f){ev.stopPropagation();bimPxField(f,ev.target);}},true);
}
export {
  A3D_PXG, bimPxAddNumber, bimPxBleed, bimPxCatchable, bimPxDown, bimPxListen, bimPxMarks, bimPxMove,
  bimPxPropsHtml, bimPxRulers, bimPxTake, bimPxTip, bimPxUp, bimPxView, bimPxViewSet
};
