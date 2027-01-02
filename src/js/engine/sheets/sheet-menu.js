import { A3D, A3D_DOCS } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo, setUndoSuspend, undoSuspend } from '../drawing/plan-mode-sketch.js';
import { bimLayerById, bimLayerEff, bimLayerZero } from '../layers/layer-rules.js';
import { bimLayerNew } from '../layers/select-change.js';
import { refreshLayers } from '../layers/analysis-data-rows.js';
import { refreshProps } from '../site-analysis/panel.js';
import { savePaper } from '../core/objects-save.js';
import { frMe } from '../field/fr-panel.js';
import { bimLtMenuClose, bimLtMenuOpen } from './layout-tabs.js';
import { bimPresSeq } from './boards.js';
import { bimBrdRedraw } from './board-edit.js';
import { bimBobFind, bimBobMax, bimBobValid } from './board-objects.js';
import {
  A3D_BDE, bimBdeCommit, bimBdeDo, bimBdeDragOff, bimBdePickable, bimBdeSel, bimBdeSelect, bimBdeSet,
  bimBdeSync, bimBdeWork
} from './board-design-edit.js';
import { A3D_LDR, bimLdrFitNow, bimLdrMm, bimLdrOn, bimLdrPaper } from './layout-view.js';
import { bimLdrObjAt } from './layout-point.js';
import { bimMkLine, bimMkName, bimMkStats } from './page-markup.js';
import {
  bimMtBare, bimMtBounds, bimMtCopies, bimMtFresh, bimMtLooks, bimMtOf, bimMtPlain
} from './markup-tools.js';
import { bimMkLayer, bimMkNow } from './page-markup-run.js';
import { bimPuTake } from './page-punch-run.js';
import { bimMtKeep } from './markup-tools-run.js';
import { bimMkSay2 } from './page-markup-panel.js';
import { bimMgPlace, bimMgTake } from './markup-legend-run.js';
import { bimSmkGo } from './sheet-marks.js';
import { bimMlTable } from './markup-table-run.js';
import { bimPdfWhole } from './pdf-place.js';
import { bimRpGo } from '../ui/right-tabs-run.js';

/* sheet-menu.js -- __acad3dV428 (docs/work-orders/v428/SPEC.md): the menu a right click opens on a sheet, or a finger held still; copying from one sheet to
   another; and what is locked where it is. Each row does what the key or the button for it does. */
var A3D_SH={clip:null,times:0,at:null,hold:0,skip:0,held:false,up:0};
/* ---- locked: it can be selected, answered and unlocked, and nothing else ---- */
/* before W is kept: what was locked, and still is, is put back as it was */
function bimShGuard(W){
  var n0=0;
  if(W.B.tbed)return;
  (W.B.objs||[]).forEach(function(o,i){
    var f,k,c;
    if(!o.fx)return;
    f=bimBobFind(W.objs,o.id);
    if(!f){W.objs.splice(Math.min(i,W.objs.length),0,JSON.parse(JSON.stringify(o)));n0++;return;}
    if(!f.n.fx)return;   /* it is being unlocked */
    c=f.n;
    ['x','y','w','h','pts','tx','ty','cw','ch'].forEach(function(q){if(JSON.stringify(c[q])!==JSON.stringify(o[q])){if(o[q]===undefined)delete c[q];else c[q]=JSON.parse(JSON.stringify(o[q]));k=true;}});
    if(k)n0++;
  });
  if(n0)a3dToast('Locked: it stays as it is. Right-click it, then Unlock');
}
/* ---- copied and pasted ---- */
function bimShPicked(W){return bimBdeSel(W).map(function(id){return bimBobFind(W.objs,id).n;});}
function bimShGo(n){return !/^(fig|tblock|border|revs)$/.test(n.t);}   /* a sheet has one of each of these */
function bimShCopy(cut){
  var W=bimBdeWork(),all=W?bimShPicked(W):[],L=all.filter(bimShGo);
  if(!L.length){if(all.length)a3dToast('A title block and a frame are not copied: each sheet has its own');return false;}
  A3D_SH.clip={L:JSON.parse(JSON.stringify(L)),from:W.B.id,doc:A3D_DOCS.active};A3D_SH.times=0;
  if(cut)bimBdeDo('del');
  a3dToast((cut?'Cut':'Copied')+(L.length>1?': '+L.length+' objects':'')+'. Ctrl+V pastes, on this sheet or another');
  return true;
}
/* what may come here of what was copied: into another project, only what needs nothing of the first */
function bimShCome(){
  var C=A3D_SH.clip;
  if(!C)return [];
  return C.doc===A3D_DOCS.active?C.L:C.L.filter(bimMtPlain).map(function(n){n=bimMtBare(n);return n;});
}
function bimShWho(){return {by:bimMkLine(frMe(),80),at:bimMkNow()};}
/* their layers: a markup's is Markup; one this project does not have is the current one */
function bimShLayers(L){
  var ly=null,bad='';
  if(L.some(function(n){return n.t==='mk';})){ly=bimMkLayer();if(!ly)ly=bimLayerNew({name:'Markup',color:'#d0021b'});}
  L.forEach(function(n){
    var q=n.t==='mk'&&ly?ly:bimLayerById(n.layer)||bimLayerById(A3D.activeLayer)||bimLayerZero(),e;
    if(!q)return;
    n.layer=q.id;e=bimLayerEff(q);if(e.locked||!e.on||e.frozen)bad=q.name;
  });
  return bad;
}
/* p: where, mm; null: in the same place, a little further on when that is the sheet it came from */
function bimShPaste(p,exact){
  var W=bimBdeWork(),L=bimShCome(),C=A3D_SH.clip,b,same,d,N,bad,was=undoSuspend,ok;
  if(!C||!W)return false;
  if(W.B.tbed)L=L.filter(function(n){return bimMtPlain(n)&&n.t!=='mk';});
  if(!L.length){a3dToast('That cannot be pasted here');return false;}
  if(W.objs.length+L.length>bimBobMax()){a3dToast('A sheet holds '+bimBobMax()+' objects at most');return false;}
  same=C.from===W.B.id&&C.doc===A3D_DOCS.active;b=bimMtBounds(L);
  d=p?[p[0]-b.x-b.w/2,p[1]-b.y-b.h/2]:same&&!exact?[5*++A3D_SH.times,5*A3D_SH.times]:[0,0];
  N=bimMtFresh(L,W.objs,d[0],d[1],same,bimShWho());
  pushUndo();setUndoSuspend(true);
  try{
    bad=W.B.tbed?'':bimShLayers(N);
    N.forEach(function(n){if(n.t==='mk'&&n.k==='punch')n.no=bimPuTake(W);else delete n.no;W.objs.push(n);});
    ok=!bad&&bimBdeCommit(W,null,N.map(function(n){return n.id;}));
  }finally{setUndoSuspend(was);}
  if(bad)a3dToast('The layer '+bad+' is off or locked: change that in Layers first');
  else if(L.length<C.L.length)a3dToast((C.L.length-L.length)+' stayed behind: they need the project they are in');
  bimBdeSync();
  return !!ok;
}
/* on every other sheet of the set, in the same place */
function bimShEvery(){
  var C=A3D_SH.clip,L=bimShCome(),T,n=0,full=0,bad,was=undoSuspend,who=bimShWho();
  if(!L.length)return 0;
  T=bimPresSeq().filter(function(e){return e.t==='board'&&e.b.drawing&&!(e.b.id===C.from&&C.doc===A3D_DOCS.active);}).map(function(e){return e.b;});
  if(!T.length){a3dToast('There is no other sheet');return 0;}
  pushUndo();setUndoSuspend(true);
  try{
    T.forEach(function(B){
      var objs=B.objs||[],N;
      if(bad||objs.length+L.length>bimBobMax()){if(!bad)full++;return;}
      N=bimMtFresh(L,objs,0,0,false,who);bad=bimShLayers(N);
      if(bad)return;
      N.forEach(function(q){if(q.t==='mk'&&q.k==='punch')q.no=bimPuTake(null);else delete q.no;objs=objs.concat([q]);B.objs=bimBobValid(objs,B.figs||[])||B.objs;});
      n++;
    });
  }finally{setUndoSuspend(was);}
  savePaper();bimBrdRedraw();refreshLayers();refreshProps();
  a3dToast(bad?'The layer '+bad+' is off or locked: change that in Layers first':'On '+n+' other sheet'+(n===1?'':'s')+(full?', '+full+' had no room':'')+'. Ctrl+Z takes '+(n===1?'it':'them')+' off');
  return n;
}
/* Ctrl+C, Ctrl+X, Ctrl+V, and Ctrl+Shift+V for the same place. true: dealt with */
function bimShKey(k,shift){
  if(!bimLdrOn()||A3D_LDR.vp)return false;
  if(k==='v'){if(!A3D_SH.clip)return false;bimShPaste(null,shift);return true;}
  return A3D_BDE.sel.length?bimShCopy(k==='x')||true:false;
}
/* ---- the menu ---- */
/* its rows. W: the sheet's work; S: what is selected; clip: something was copied */
function bimShRows(W,S,clip){
  var I=[],M=S.filter(function(n){return n.t==='mk';}),all=S.length&&M.length===S.length,st=all?M[0].st||'open':'',fx=S.length&&S.every(function(n){return n.fx;}),t,can=S.some(bimShGo);
  if(all&&M.some(function(n){return (n.st||'open')!==st;}))st='';
  if(all){bimMkStats().forEach(function(q){I.push([(q[0]===st?'\u2713 ':'\u2003 ')+q[1],'st:'+q[0]]);});I.push('-');}
  if(can)I.push(['Cut','x'],['Copy','c'],['Duplicate','dup']);
  if(clip)I.push([S.length?'Paste here':'Paste','v'],['Paste in the same place','same'],['Paste on every other sheet','every']);
  if(S.length){
    if(I.length)I.push('-');
    I.push(['Bring to front','front'],['Send to back','back']);
    if(!S.some(function(n){return n.t==='fig';}))I.push([fx?'Unlock':'Lock where it is','lock']);
    t=W.B.tbed?null:bimMtOf(S,'look');
    if(t&&t.o.length===S.length){I.push('-');if(bimMtLooks(t))I.push(['Add to my tools: draw another like it','look']);if(bimMtCopies(t))I.push(['Add to my tools: an exact copy','copy']);}
    if(all&&!W.B.tbed)I.push(['Legend of these','leg']);   /* __acad3dV431 */
    if(S.length===1&&S[0].t==='smk'&&S[0].to)I.push(['Go to its sheet','smgo']);   /* __acad3dV432 */
    I.push('-',['Properties','props'],['Delete','del',true]);
  }else I.push.apply(I,(I.length?['-']:[]).concat([['Select every markup here','all'],['The markups as a table','table'],['A legend of the markups here','leg'],['A punch list here','punch'],['The whole sheet in view','fit']]));
  return I;
}
function bimShDo(a,p){
  var W=bimBdeWork(),L;
  if(a.indexOf('st:')===0)bimMkSay2({st:a.slice(3)});
  else if(a==='c'||a==='x')bimShCopy(a==='x');
  else if(a==='v')bimShPaste(p);
  else if(a==='same')bimShPaste(null,true);
  else if(a==='every')bimShEvery();
  else if(a==='lock')bimBdeSet(null,{fx:bimShPicked(W).every(function(n){return n.fx;})?null:true});
  else if(a==='look'||a==='copy')bimMtKeep(a);
  else if(a==='props'){bimRpGo('props');return;}
  else if(a==='all'){L=W.objs.filter(function(n){return n.t==='mk'&&bimBdePickable(W,n.id);}).map(function(n){return n.id;});if(L.length)bimBdeSelect(L);else a3dToast('There is no markup on this sheet');}
  else if(a==='leg'||a==='punch'){L=[];bimShPicked(W).forEach(function(n){var s=bimMkName(n);if(L.indexOf(s)<0)L.push(s);});bimMgTake(a,L.length?L:null);if(!L.length)bimMgPlace(p);}   /* __acad3dV431 */
  else if(a==='table')bimMlTable();   /* __acad3dV429 */
  else if(a==='smgo'){bimSmkGo();return;}   /* __acad3dV432 */
  else if(a==='fit')bimLdrFitNow();
  else bimBdeDo(a);
  L=bimLdrPaper();if(L&&!document.querySelector('[role="dialog"]'))try{L.focus({preventScroll:true});}catch(e){}
}
/* at a pointer: what is under it is selected first, unless it is already. ev: {clientX, clientY}; key: opened from the keyboard */
function bimShOpen(ev,key){
  var W=bimBdeWork(),id=key?null:bimLdrObjAt(ev),p=bimLdrMm(ev),m,r;
  if(!W||A3D_LDR.vp||A3D_LDR.edit)return false;
  if(id&&(!bimBdePickable(W,id)||bimPdfWhole(id)))id=null;
  if(!key){
    if(id&&A3D_BDE.sel.indexOf(id)<0)bimBdeSelect([id]);
    else if(!id&&A3D_BDE.sel.length)bimBdeSelect([]);
  }
  m=bimLtMenuOpen(ev.clientX,ev.clientY,bimShRows(W,bimShPicked(W),!!bimShCome().length),function(a){bimShDo(a,p);});
  m.classList.add('a3d-shmenu');m.setAttribute('role','menu');
  r=m.getBoundingClientRect();m.style.top=Math.max(8,Math.min(ev.clientY,window.innerHeight-r.height-8))+'px';   /* its rows are taller for a finger */
  [].forEach.call(m.querySelectorAll('button'),function(b){b.setAttribute('role','menuitem');});
  A3D_SH.held=Object.keys(A3D_LDR.touch).length>0;   /* the finger that opened it is still down: lifting it presses nothing */
  m.addEventListener('click',function(e){if(A3D_SH.held||Date.now()-A3D_SH.up<350){e.preventDefault();e.stopImmediatePropagation();}},true);
  m.addEventListener('keydown',function(e){
    var L=[].slice.call(m.querySelectorAll('button')),i=L.indexOf(document.activeElement);
    if(e.key==='Escape'){bimLtMenuClose();bimLdrPaper().focus({preventScroll:true});}
    else if(e.key==='ArrowDown'||e.key==='ArrowUp')L[(i+(e.key==='ArrowDown'?1:L.length-1))%L.length].focus();
    else return;
    e.preventDefault();e.stopPropagation();
  });
  m.querySelector('button').focus({preventScroll:true});
  return true;
}
function bimShCtx(ev){
  var s=ev.target&&ev.target.closest?ev.target.closest('.a3d-ldr-stage'):null,r,b;
  if(!s||!bimLdrOn())return;
  ev.preventDefault();bimShHoldOff();
  if(ev.target.closest('textarea')||A3D_LDR.tool!=='select'||Date.now()-A3D_SH.skip<700||A3D_SH.held)return;   /* that press ended a tool, or the finger opened it already */
  if(ev.button===2||ev.pointerType){bimShOpen(ev,false);return;}
  r=s.getBoundingClientRect();b=s.querySelector('.a3d-clb-dbox');b=b?b.getBoundingClientRect():null;   /* the key for it: beside what is selected */
  bimShOpen({clientX:b?Math.min(b.right,r.right-20):r.left+r.width/2,clientY:b?Math.max(r.top,Math.min(b.top,r.bottom-20)):r.top+r.height/3},true);
}
/* a right press with a tool in hand ends the tool, and no more */
function bimShEnded(){A3D_SH.skip=Date.now();}
/* a finger held still */
function bimShHold(ev){
  bimShHoldOff();
  A3D_SH.at=[ev.clientX,ev.clientY];
  A3D_SH.hold=setTimeout(function(){
    A3D_SH.hold=0;
    if(!bimLdrOn()||A3D_LDR.tool!=='select'||Object.keys(A3D_LDR.touch).length!==1)return;
    bimBdeDragOff();A3D_LDR.pan=A3D_LDR.box=A3D_LDR.grip=null;
    bimShOpen({clientX:A3D_SH.at[0],clientY:A3D_SH.at[1]},false);
  },550);
}
function bimShHoldMove(ev){if(A3D_SH.hold&&Math.abs(ev.clientX-A3D_SH.at[0])+Math.abs(ev.clientY-A3D_SH.at[1])>8)bimShHoldOff();}
function bimShHoldOff(){if(A3D_SH.hold){clearTimeout(A3D_SH.hold);A3D_SH.hold=0;}}
function bimShLift(){bimShHoldOff();if(A3D_SH.held){A3D_SH.held=false;A3D_SH.up=Date.now();}}
export { bimShCtx, bimShEnded, bimShGuard, bimShHold, bimShHoldMove, bimShHoldOff, bimShKey, bimShLift };
