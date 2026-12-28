import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimAskText, bimAskYes } from '../ui/ask.js';
import { bimEsc } from '../layers/layer-manager.js';
import { A3D_UNITS } from '../properties/palette.js';
import { A3D_CLB, bimClbClose } from '../site-analysis/climate-board.js';
import { refreshProps } from '../site-analysis/panel.js';
import { A3D_REV, savePaper } from '../core/objects-save.js';
import { bimLtMenuOpen } from './layout-tabs.js';
import { bimBoardById, bimPresData, bimPresOpenBoard, bimPresSeq } from './boards.js';
import { bimBrdKeep, bimBrdRec } from './board-figures.js';
import { bimBrdRedraw } from './board-edit.js';
import { bimPxFit, bimPxNextPrefix, bimPxNumbers, bimPxParentId, bimPxPrefix } from './page-setup.js';
import { bimBobMax, bimBobNewId } from './board-objects.js';
import { bimPgBoardPage } from './page-sizes.js';
import { bimBdeCommit, bimBdeWork } from './board-design-edit.js';
import { bimLdrOn } from './layout-view.js';
import { bimPresPanelRefresh } from './presentation-panel.js';

/* page-parents.js -- V423 (docs/work-orders/v423/SPEC.md): parent pages. What stands on one is on every sheet that has it, behind the sheet's own
   things on the same layer, and is changed in one place. A parent page is a page like any other (A3D.pres.mp), opened and drawn on with the same
   tools, but not one of the set. On a sheet its things are not the sheet's: they are not picked, until one is asked for on that sheet alone. */
var A3D_PX={memo:{},from:null,open:false,see:null};
function bimPxParents(){var P=bimPresData();return Array.isArray(P.mp)?P.mp:[];}
/* the set's pages and its parent pages: whatever goes through everything drawn goes through both */
function bimPxAll(){return bimPresData().boards.concat(bimPxParents());}
function bimPxIs(B){return !!B&&bimPxParentId(B.id);}
function bimPxOf(B){var L,i;if(!B||!B.mp||!B.drawing)return null;L=bimPxParents();for(i=0;i<L.length;i++)if(L[i].id===B.mp)return L[i];return null;}
function bimPxLabel(M){return M.pf+' \u2013 '+M.name;}
function bimPxSheets(){return bimPresData().boards.filter(function(B){return B.drawing&&bimPgBoardPage(B);});}
function bimPxUsed(id){return bimPxSheets().filter(function(B){return B.mp===id;});}
/* a page's objects as they are drawn: its parent's first, marked pm and named p and their own name there, then its own */
function bimPxObjs(B){
  var own=B.objs||[],M=bimPxOf(B),pb,pm,m,key,off;
  if(!M||B.tbed||!M.objs||!M.objs.length)return own;
  pb=bimPgBoardPage(B);pm=bimPgBoardPage(M);
  if(!pb||!pm)return own;
  key=[A3D_REV,M.id,pb.w,pb.h,pm.w,pm.h,(B.mpx||[]).join()].join('|');m=A3D_PX.memo[B.id];
  if(m&&m.key===key&&m.own===own&&m.par===M.objs)return m.out;
  off=B.mpx||[];
  m={key:key,own:own,par:M.objs,out:M.objs.filter(function(n){return off.indexOf(n.id)<0&&n.t!=='fig';}).map(function(n){
    var c=JSON.parse(JSON.stringify(n));
    c.id='p'+n.id;if(c.fr)c.fr='p'+c.fr;delete c.nx;c.pm=true;
    return bimPxFit(c,pm,pb);
  }).concat(own)};
  A3D_PX.memo[B.id]=m;
  return m.out;
}
/* the number a page shows: a parent page shows its letter, as the pages that have it show their own */
function bimPxNumberOf(B){
  if(bimPxIs(B))return B.pf;
  return bimPxNumbers(bimPresSeq().map(function(e){return {id:e.id,pn:e.t==='board'?e.b.pn:null};}))[B.id]||'';
}

/* ---- made, given, changed ---- */
function bimPxNew(from){
  var P=bimPresData(),n=0,here=A3D_CLB.open?bimBoardById(A3D_CLB.cid):null,pg=here&&here.page,M;
  bimPxParents().forEach(function(b){n=Math.max(n,+b.id.slice(7));});
  M=bimBrdKeep({id:'board-m'+(n+1),kind:'custom'},from?{name:'Copy of '+from.name,pf:bimPxNextPrefix(bimPxParents()),figs:[],objs:from.objs||[],lay:from.lay,page:from.page,mg:from.mg,gc:from.gc,gd:from.gd,drawing:true}:
    {name:'Parent',pf:bimPxNextPrefix(bimPxParents()),figs:[],objs:[],page:pg||{key:/^(ft|in|ftin|ft-in)$/.test(A3D_UNITS.key)?'ansi-B':'iso-A3',o:'l'},drawing:true});
  pushUndo();
  if(!Array.isArray(P.mp))P.mp=[];
  P.mp.push(M);A3D_PX.open=true;
  savePaper();bimPxOpen(M.id);
  a3dToast('Parent page '+M.pf+': what you put here shows on every sheet that has it');
  return M.id;
}
function bimPxOpen(id){
  if(!A3D_CLB.open||!bimPxParentId(A3D_CLB.cid||''))A3D_PX.from=A3D_CLB.open?A3D_CLB.cid:null;
  return bimPresOpenBoard(id);
}
/* back to the sheet it was opened from */
function bimPxDone(){
  var id=A3D_PX.from,s;
  if(!id||!bimBoardById(id)){s=bimPxUsed(A3D_CLB.cid)[0]||bimPxSheets()[0];id=s&&s.id;}
  if(id)return bimPresOpenBoard(id);
  return bimClbClose();
}
function bimPxDrawn(){savePaper();bimBrdRedraw();bimPresPanelRefresh();refreshProps();}
/* a parent page, or none (null), on some sheets. What a sheet had changed of the one before stays on it, as its own */
function bimPxGive(id,L,all){
  var P=bimPresData();
  if(!L.length)return false;
  pushUndo();
  L.forEach(function(B){
    if(B.mp===id)return;
    if(id)B.mp=id;else delete B.mp;
    delete B.mpx;(B.objs||[]).forEach(function(n){delete n.po;});
  });
  if(all){if(id)P.mpd=id;else delete P.mpd;}
  bimPxDrawn();
  return true;
}
function bimPxGone(id){
  var M=bimBoardById(id),u=bimPxUsed(id).length,go=function(){
    var P=bimPresData();
    pushUndo();
    if(A3D_CLB.open&&A3D_CLB.cid===id)bimPxDone();
    P.mp=bimPxParents().filter(function(b){return b.id!==id;});if(!P.mp.length)delete P.mp;
    if(P.mpd===id)delete P.mpd;
    P.boards.forEach(function(B){if(B.mp===id){delete B.mp;delete B.mpx;(B.objs||[]).forEach(function(n){delete n.po;});}});
    bimPxDrawn();a3dToast('Parent page '+M.pf+' is deleted; Ctrl+Z brings it back');
  };
  if(!M)return false;
  if(u)bimAskYes('Delete parent page '+M.pf+'?','What is on it goes from '+(u===1?'the sheet that has':'the '+u+' sheets that have')+' it.','Delete',go);else go();
  return true;
}
function bimPxName(id){
  var M=bimBoardById(id);
  if(!M)return false;
  return bimAskText('Its letter and name, such as A Cover',M.pf+' '+M.name,'Rename',function(v){
    var m=/^\s*(\S{1,4})\s+(.+)$/.exec(String(v||'')),M2=bimBoardById(id),pf=m&&bimPxPrefix(m[1]),nm=m?m[2].replace(/\s+/g,' ').trim().slice(0,80):'';
    if(!M2)return;
    if(!pf||!nm){a3dToast('Type a letter, a space and a name');return;}
    if(bimPxParents().some(function(b){return b.id!==id&&b.pf===pf;})){a3dToast('Another parent page is '+pf+' already');return;}
    if(pf===M2.pf&&nm===M2.name)return;
    pushUndo();M2.pf=pf;M2.name=nm;bimPxDrawn();
  });
}

/* ---- on one sheet only ---- */
/* the parent's object under the pointer, or null */
function bimPxAt(ev){
  var L=document.elementsFromPoint(ev.clientX,ev.clientY),i,e;
  for(i=0;i<L.length;i++){e=L[i].closest('.a3d-ldr-stage [data-bdp]');if(e)return e.getAttribute('data-bdp').slice(1);}
  return null;
}
/* the parent's objects (ids there; null for all) made the sheet's own, where they stand */
function bimPxRelease(ids){
  var W=bimBdeWork(),L,made={},add=[],sel=[],n;
  if(!W||!bimPxOf(W.B))return false;
  L=bimPxObjs(W.B).filter(function(q){return q.pm&&(!ids||ids.indexOf(q.id.slice(1))>=0);});
  if(!L.length)return false;
  if(W.objs.length+L.length>bimBobMax()){a3dToast('A sheet holds '+bimBobMax()+' objects at most');return false;}
  n=+bimBobNewId(W.objs).slice(1);
  L.forEach(function(q){made[q.id]='e'+(n++);});
  L.forEach(function(q){
    var c=JSON.parse(JSON.stringify(q));
    c.po=q.id.slice(1);c.id=made[q.id];delete c.pm;if(c.fr){if(made[c.fr])c.fr=made[c.fr];else delete c.fr;}
    add.push(c);sel.push(c.id);
  });
  W.objs=add.concat(W.objs);   /* behind the sheet's own, where they were */
  W.set={mpx:(W.B.mpx||[]).concat(add.map(function(c){return c.po;}))};
  return bimBdeCommit(W,add.length===1?'It is this sheet\'s own now: change it here, and the parent page stays as it is':add.length+' things are this sheet\'s own now',sel);
}
/* what the sheet changed or took away of its parent, put back; ids as above */
function bimPxBack(ids){
  var W=bimBdeWork(),off;
  if(!W||!W.B.mpx)return false;
  off=W.B.mpx.filter(function(x){return ids&&ids.indexOf(x)<0;});
  W.objs=W.objs.filter(function(n){return !n.po||(ids&&ids.indexOf(n.po)<0);});
  W.set={mpx:off.length?off:null};
  return bimBdeCommit(W,'As on the parent page again',[]);
}
/* a double click on something of the parent's */
function bimPxAsk(ev){
  var id=bimPxAt(ev),B=bimBrdRec(),M=bimPxOf(B);
  if(!id||!M)return false;
  bimLtMenuOpen(ev.clientX,ev.clientY,[['Change it on this sheet only','one'],['Open parent page '+M.pf+', to change it everywhere','par']],function(k){if(k==='one')bimPxRelease([id]);else bimPxOpen(M.id);});
  return true;
}

/* ---- the list, in Presentation ---- */
function bimPxListHtml(){
  var L=bimPxParents(),P=bimPresData(),h='<details class="a3d-tbl a3d-pxl"'+(A3D_PX.open?' open':'')+'><summary>Parent pages</summary><div class="a3d-vdnote">What is on one shows on every sheet that has it.</div>';
  if(A3D_PX.open)L.forEach(function(M){
    var u=bimPxUsed(M.id).length;
    h+='<button type="button" class="a3d-pxrow" data-pxm="'+M.id+'" aria-haspopup="menu" aria-current="'+(A3D_CLB.open&&A3D_CLB.cid===M.id)+'"><b>'+bimEsc(M.pf)+'</b><span>'+bimEsc(M.name)+'</span><small>'+(u?u+(u===1?' sheet':' sheets'):'not used')+(P.mpd===M.id?', new sheets':'')+'</small></button>';
  });
  return h+'<button type="button" class="a3d-pedit a3d-pxnew">New parent page</button></details>';
}
function bimPxMenu(id,x,y){
  var M=bimBoardById(id),n=bimPxSheets().length,here=bimLdrOn()&&!bimPxIs(bimBrdRec())?bimBrdRec():null,L=[['Open','open']];
  if(!M)return false;
  if(here)L.push([here.mp===id?'Take it off this sheet':'Put it on this sheet','one']);
  if(n)L.push([n===1?'Put it on the sheet, and new ones':'Put it on all '+n+' sheets, and new ones','all']);
  L.push('-',['Rename\u2026','name'],['Duplicate','dup'],['Delete','gone',true]);
  bimLtMenuOpen(x,y,L,function(a){
    if(a==='open')bimPxOpen(id);
    else if(a==='one')bimPxGive(here.mp===id?null:id,[bimBoardById(here.id)]);
    else if(a==='all'){bimPxGive(id,bimPxSheets(),true);a3dToast('Parent page '+M.pf+' is on '+(n===1?'the sheet':'all '+n+' sheets')+', and new sheets get it');}
    else if(a==='name')bimPxName(id);
    else if(a==='dup')bimPxNew(bimBoardById(id));
    else bimPxGone(id);
  });
  return true;
}
/* which one a sheet has: from the page's menu in the list */
function bimPxPick(id,x,y){
  var B=bimBoardById(id);
  if(!B)return false;
  bimLtMenuOpen(x,y,[[(B.mp?'':'\u2713 ')+'None','-none']].concat(bimPxParents().map(function(M){return [(B.mp===M.id?'\u2713 ':'')+bimPxLabel(M),M.id];}),['-',['New parent page','-new']]),function(k){
    if(k==='-new')bimPxNew();else bimPxGive(k==='-none'?null:k,[bimBoardById(id)]);
  });
  return true;
}
function bimPxListWire(panel){
  panel.addEventListener('click',function(ev){
    var b=ev.target.closest?ev.target.closest('.a3d-pxnew,[data-pxm]'):null;
    if(!b)return;
    if(b.hasAttribute('data-pxm'))bimPxMenu(b.getAttribute('data-pxm'),ev.clientX||b.getBoundingClientRect().left,ev.clientY||b.getBoundingClientRect().bottom);else bimPxNew();
  });
  panel.addEventListener('toggle',function(ev){
    if(!ev.target.classList||!ev.target.classList.contains('a3d-pxl')||A3D_PX.open===ev.target.open)return;
    A3D_PX.open=ev.target.open;if(A3D_PX.open)bimPresPanelRefresh();
  },true);
}
window.__a3dParents={list:function(){return JSON.parse(JSON.stringify(bimPxParents()));},make:function(){return bimPxNew();},open:function(id){return bimPxOpen(id);},give:function(id,all){return bimPxGive(id,all?bimPxSheets():[bimBoardById(A3D_CLB.cid)],all);},
  release:function(ids){return bimPxRelease(ids);},back:function(ids){return bimPxBack(ids);},number:function(id){return bimPxNumberOf(bimBoardById(id));}};
export {
  bimPxAll, bimPxAsk, bimPxAt, bimPxBack, bimPxDone, bimPxDrawn, bimPxGive, bimPxIs, bimPxLabel,
  bimPxListHtml, bimPxListWire, bimPxName, bimPxNew, bimPxNumberOf, bimPxObjs, bimPxOf, bimPxOpen,
  bimPxParents, bimPxPick, bimPxRelease, bimPxSheets, bimPxUsed
};
