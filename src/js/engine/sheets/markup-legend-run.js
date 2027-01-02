import { a3dToast } from '../core/app-util.js';
import { bimLayerById, bimLayerEff } from '../layers/layer-rules.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimDispLen, bimPropRow } from '../properties/palette.js';
import { bimUnTail } from '../properties/units-project.js';
import { bimUnQty } from '../properties/units-amounts.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimBoardById } from './boards.js';
import { bimBoardLabel, bimBrdRec } from './board-figures.js';
import { bimBobFind } from './board-objects.js';
import { bimTsSvg } from './type-draw.js';
import { A3D_BDE, bimBdeSelect, bimBdeSet, bimBdeWork } from './board-design-edit.js';
import { bimLdrPlinePts, bimLdrR } from './layout-draw.js';
import { bimLdrKeep, bimLdrTool } from './layout-draw-run.js';
import { bimPuDayText, bimPuToDo } from './page-punch.js';
import { bimMeIs, bimMeMuch } from './measures.js';
import { bimMgCols, bimMgKeep, bimMgRows, bimMgWide } from './markup-legend.js';
import { bimMkName, bimMkStat } from './page-markup.js';
import { bimMkSvg, bimMkWords } from './page-markup-run.js';
import { bimMkAll } from './page-markup-panel.js';

/* markup-legend-run.js -- __acad3dV431 (docs/work-orders/v431/SPEC.md): the legend of the markups and the punch list, drawn on a sheet, put there and set. */
var A3D_MG={hand:null,most:200};
/* the markups it is about, whose layer is on: the sheet's, or the whole set's. objs: the sheet's as they are about to be */
function bimMgFor(n,B,objs){
  var on={};
  function seen(m){var l=m.layer||'',q,e;if(on[l]===undefined){q=bimLayerById(l);e=q?bimLayerEff(q):null;on[l]=!e||(e.on&&!e.frozen);}return on[l];}
  return (n.on==='all'||!B?bimMkAll():((bimBoardById(B.id)||B).objs||[]).map(function(m){return {B:B,n:m};})).filter(function(q){return !objs||!B||q.B.id!==B.id;})
    .concat(objs&&B?objs.map(function(m){return {B:B,n:m};}):[]).filter(function(q){return q.n.t==='mk'&&seen(q.n);});
}
function bimMgNames(n,B){
  var S=[];
  bimMgFor({on:n.on},B).forEach(function(q){var s=bimMkName(q.n);if(S.indexOf(s)<0)S.push(s);});
  return S.concat((n.of||[]).filter(function(s){return S.indexOf(s)<0;})).sort(function(a,b){return a.localeCompare(b,'en',{numeric:true});});
}
function bimMgAmount(r){
  if(!r.m)return '';
  if(!r.v&&r.off)return 'on the paper';
  return r.m==='len'?bimDispLen(r.v)+bimUnTail():bimUnQty(r.v,r.m==='vol'?'m\u00b3':'m\u00b2',2);
}
function bimMgData(n,B,objs){
  var L=bimMgFor(n,B,objs);
  if(n.lk==='punch')return L.filter(function(q){return q.n.no&&(!n.op||bimPuToDo(q.n));}).sort(function(a,b){return a.n.no-b.n.no;}).map(function(q){
    return {no:String(q.n.no),sheet:q.B.num||bimBoardLabel(q.B),s:(q.n.s||'').trim(),to:q.n.to||'',due:q.n.due?bimPuDayText(q.n.due):'',st:bimMkStat(q.n.st)};});
  return bimMgRows(L.map(function(q){return {n:q.n,nm:bimMkName(q.n),q:bimMeIs(q.n)?bimMeMuch(q.n,bimLdrPlinePts(q.n)):null};}),n.of).map(function(r){return {pic:r.n,nm:r.nm,c:String(r.c),v:bimMgAmount(r)};});
}
/* a markup of the same look, in the box x, y, w, h */
function bimMgPic(m,x,y,w,h){
  var c={t:'mk',k:m.k,col:m.col,sw:Math.min(m.sw,0.5),ts:5,x:x,y:y,w:w,h:h,no:'',st:'',bare:true},z=Math.min(w,h);
  ['ls','fi','sy','ar'].forEach(function(k){if(m[k])c[k]=m[k];});
  if(/^(note|punch|sym|cnt)$/.test(m.k)){c.x=x+(w-z)/2;c.w=c.h=z;}
  if(m.k==='call'){c.k=m.cw?'cloud':'box';delete c.fi;}
  if(m.k==='stamp'){c.k='box';}
  if(m.k==='punch'){c.no='';c.st=m.st;}
  if(m.k==='cnt')c.pts=[[0.5,0.5]];
  else if(m.k==='line'||(m.k==='len'&&!m.cl))c.pts=[[0,0.5],[1,0.5]];
  else if(m.k==='arc'||m.k==='rad')c.pts=[[0,0.9],[0.5,0.2],[1,0.9]];
  else if(m.k==='ang')c.pts=[[1,0.95],[0,0.95],[0.8,0]];
  else if(m.k==='pen')c.pts=[[0,0.7],[0.25,0.2],[0.5,0.7],[0.75,0.3],[1,0.6]];
  else if(/^(area|pgn|len)$/.test(m.k)){c.pts=[[0,0],[1,0],[1,1],[0,1]];if(m.cl)c.cl=true;}
  return bimMkSvg(c,0,0,false);
}
/* drawn, its corner at x, y: {svg, h} */
function bimMgDraw(n,x,y,B,objs){
  var k=n.fs*0.352778,pad=k*0.45,C=bimMgCols(n),R=bimMgData(n,B,objs),more=R.length-A3D_MG.most,h='',Y=y,X=[],q=x,row=k*1.25+2*pad;
  function f(v){return Math.round(v*1000)/1000;}
  function words(s,i,o){   /* in a column, over as many lines as it takes */
    var c=C[i],w=Math.max(2,c[2]*n.w-2*pad);
    o=o||{};
    return bimMkWords(s||' ',w,{ts:o.ts||n.fs,fw:o.fw,col:o.col,al:c[3]?'right':'left'});
  }
  function line(w){h+='<line x1="'+f(x)+'" y1="'+f(Y)+'" x2="'+f(x+n.w)+'" y2="'+f(Y)+'" stroke="#0b0b0b" stroke-width="'+w+'"/>';}
  C.forEach(function(c){X.push(q);q+=c[2]*n.w;});
  if(n.ttl.trim()){q=bimMkWords(n.ttl,Math.max(4,n.w-2*pad),{ts:n.fs*1.25,fw:700});h+=bimTsSvg(q,x+pad,Y+pad);Y+=q.h+2*pad;line(0.35);}
  if(R.length){
    C.forEach(function(c,i){if(c[1])h+=bimTsSvg(words(c[1],i,{ts:n.fs*0.8,fw:700,col:'#52514e'}),X[i]+pad,Y+pad*1.2);});
    Y+=row;line(0.25);
  }
  R.slice(0,A3D_MG.most).forEach(function(r){
    var T=C.map(function(c,i){return c[0]==='pic'?null:words(r[c[0]],i);}),z=row;
    T.forEach(function(t){if(t)z=Math.max(z,t.h+2*pad);});
    T.forEach(function(t,i){if(t)h+=bimTsSvg(t,X[i]+pad,Y+pad);else h+=bimMgPic(r.pic,X[i]+pad,Y+(row-k*1.15)/2,Math.min(C[i][2]*n.w-2*pad,k*3.4),k*1.15);});
    Y+=z;line(0.13);
  });
  if(!R.length||more>0){
    q=bimMkWords(more>0?'and '+more+' more':n.lk==='punch'?(n.op?'Nothing is left to do':'No punch items yet'):'No markups yet',Math.max(4,n.w-2*pad),{ts:n.fs,col:'#52514e'});
    h+=bimTsSvg(q,x+pad,Y+pad);Y+=q.h+2*pad;
  }
  return {h:Y-y,svg:'<rect x="'+f(x)+'" y="'+f(y)+'" width="'+f(n.w)+'" height="'+f(Y-y)+'" fill="#ffffff" stroke="#0b0b0b" stroke-width="0.25"/>'+h};
}
/* on the screen. its box grows with what it says: the sheet's other legends change when a markup does */
function bimMgHtml(n,B,attr,pos){
  var D=bimMgDraw(n,0,0,B);
  return '<svg'+attr+' xmlns="http://www.w3.org/2000/svg" style="'+pos(D.h)+'" viewBox="0 0 '+n.w+' '+D.h+'" role="img"><title>'+bimEsc(n.ttl||'Legend')+'</title>'+D.svg+'<rect class="a3d-clb-dhit all" x="0" y="0" width="'+n.w+'" height="'+D.h+'" fill="transparent" stroke="none"/></svg>';
}
/* as high as what they say, with every change of their sheet */
function bimMgSync(objs,B){objs.forEach(function(n){if(n.t==='mklg'){n.w=Math.max(30,n.w);n.h=Math.round(bimMgDraw(n,0,0,B,objs).h*1000)/1000;}});}
/* ---- put there ---- */
function bimMgMake(lk,of,p){
  var n={t:'mklg',lk:lk,x:bimLdrR(p[0]),y:bimLdrR(p[1]),w:bimMgWide(lk,lk==='punch'?'all':''),h:10};
  if(lk==='punch')n.on='all';
  if(of&&of.length)n.of=of;
  bimMgKeep(n,n);
  return n;
}
/* in hand: a click puts its corner down */
function bimMgTake(lk,of){A3D_MG.hand={lk:lk,of:of};bimLdrTool('mkleg');}
function bimMgPlace(p){
  var q=A3D_MG.hand||{lk:'leg'},L=bimLdrKeep([bimMgMake(q.lk,q.of,p)],q.lk==='punch'?'Punch list placed':'Legend placed');
  if(L)bimBdeSelect(L);
  return true;
}
function bimMgSay(){return (A3D_MG.hand&&A3D_MG.hand.lk==='punch'?'Punch list':'Legend')+': click where its top left corner goes';}
/* ---- in Properties ---- */
function bimMgProps(n){
  var g='',N;
  function row(l,f,h){return bimPropRow(l,h.replace('<','<').replace(/^<(\w+)/,'<$1 data-mkf="mg:'+f+'" aria-label="'+l+'"'));}
  g+=row('Title','ttl','<input type="text" maxlength="80" value="'+bimEsc(n.ttl)+'" placeholder="None">');
  g+=row('About','on','<select><option value="">This sheet</option><option value="all"'+(n.on==='all'?' selected':'')+'>The whole set</option></select>');
  g+=row('Type (pt)','fs','<input type="number" min="3" max="30" step="0.5" value="'+n.fs+'">');
  if(n.lk==='punch')return g+'<label class="a3d-vlc"><input type="checkbox" data-mkf="mg:op"'+(n.op?' checked':'')+'> <span class="nm">Only what is still to do</span></label>';
  N=bimMgNames(n,bimBrdRec());
  if(N.length>1||n.of)g+='<div class="a3d-pnote">What it counts</div>'+N.map(function(s){return '<label class="a3d-vlc"><input type="checkbox" data-mkf="mg:of" value="'+bimEsc(s)+'"'+(!n.of||n.of.indexOf(s)>=0?' checked':'')+'> <span class="nm">'+bimEsc(s)+'</span></label>';}).join('');
  return g+'<div class="a3d-pnote">It counts the markups whose layer is on, and follows them. What is measured on bare paper is counted, and not added up.</div>';
}
function bimMgField(f,t){
  var W=bimBdeWork(),n=W&&bimBobFind(W.objs,A3D_BDE.sel[0]),v=t.value,N,L,o={};
  n=n&&n.n;if(!n||n.t!=='mklg')return;
  if(f==='ttl')o.ttl=v;
  else if(f==='on')o.on=v||null;
  else if(f==='fs')o.fs=+v||7;
  else if(f==='op')o.op=t.checked||null;
  else{
    N=bimMgNames(n,W.B);L=(n.of||N).filter(function(s){return s!==v;});if(t.checked)L.push(v);
    if(!L.length){a3dToast('It has to count something');refreshProps();return;}
    o.of=N.every(function(s){return L.indexOf(s)>=0;})?null:L;
  }
  bimBdeSet(null,o);
}
export { bimMgDraw, bimMgField, bimMgHtml, bimMgPlace, bimMgProps, bimMgSay, bimMgSync, bimMgTake };
