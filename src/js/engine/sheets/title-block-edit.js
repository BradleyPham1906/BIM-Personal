import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimSyncStatusHint, pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimAskText, bimAskYes } from '../ui/ask.js';
import { refreshLayers } from '../layers/analysis-data-rows.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimPropGroup, bimPropRow } from '../properties/palette.js';
import { A3D_CLB } from '../site-analysis/climate-board.js';
import { refreshProps } from '../site-analysis/panel.js';
import { savePaper } from '../core/objects-save.js';
import { bimLtMenuOpen } from './layout-tabs.js';
import { bimBoardById, bimPresData } from './boards.js';
import { bimBrdRedraw } from './board-edit.js';
import { bimBobBox, bimBobFind, bimBobNewId, bimBobUnion } from './board-objects.js';
import { bimLvTokens } from './live-text.js';
import { bimBdsHtml } from './board-design.js';
import {
  A3D_BDE, bimBdeAddImage, bimBdeCommit, bimBdePickable, bimBdeSel, bimBdeSelect, bimBdeWork
} from './board-design-edit.js';
import { A3D_LDR, bimLdrLook } from './layout-view.js';
import { bimLdrTool } from './layout-draw-run.js';
import { bimLdrOverlay } from './layout-point.js';
import { bimLvInsertField } from './live-edit.js';
import {
  bimTbBack, bimTbByName, bimTbClear, bimTbDraw, bimTbField, bimTbFit, bimTbFree, bimTbName, bimTbNewId,
  bimTbOld, bimTbR, bimTbSwap, bimTbText
} from './title-block.js';
import {
  bimTbAct, bimTbAll, bimTbBox, bimTbById, bimTbData, bimTbDrawn, bimTbFollow, bimTbHas, bimTbPut, bimTbSay,
  bimTbUse, bimTbUsedOn
} from './title-block-run.js';
import { bimTbSave } from './title-block-list.js';
import { bimPresPanelRefresh } from './presentation-panel.js';

/* title-block-edit.js -- V419 (docs/work-orders/v419/SPEC.md): a title block's design changed on the sheet it is on. While it is, bimBrdRec()
   (board-figures.js) gives the sheet's tools a sheet made of the design's objects, and bimBdeCommit (board-design-edit.js) hands them back here. */
var A3D_TBE={id:null,ob:null,key:null,rec:null};
/* the sheet, its title block and the design being edited, or null */
function bimTbeAt(){
  var B,f,d;
  if(!A3D_TBE.id||!A3D_CLB.open||A3D_CLB.kind!=='custom'||A3D_CLB.cid!==A3D_TBE.id)return null;
  B=bimBoardById(A3D_TBE.id);f=B&&bimBobFind(B.objs||[],A3D_TBE.ob);
  d=f&&f.n.t==='tblock'&&f.n.d?bimTbById(f.n.d):null;
  return d?{B:B,n:f.n,d:d}:null;
}
function bimTbeOn(){return !!bimTbeAt();}
/* the record the tools work on: the sheet's own, or the one made of the design */
function bimTbeRec(B){
  var E=B&&A3D_TBE.id===B.id?bimTbeAt():null,k;
  if(!E)return B;
  k=[E.d.w,E.d.h,E.n.x,E.n.y,E.n.w,E.n.h,E.n.layer,B.name,B.num].join('|');
  if(A3D_TBE.key!==k||!A3D_TBE.rec||A3D_TBE.of!==E.d.objs||A3D_TBE.rec.page!==B.page){
    A3D_TBE.key=k;A3D_TBE.of=E.d.objs;
    A3D_TBE.rec={id:B.id,kind:'custom',name:B.name,num:B.num,page:B.page,drawing:true,figs:[],tbed:true,
      objs:bimTbFit(E.d,bimTbBox(E.n)).map(function(n){if(E.n.layer)n.layer=E.n.layer;return n;})};
  }
  return A3D_TBE.rec;
}
/* the rest of the sheet, faint, under the title block */
function bimTbeUnder(){
  var E=bimTbeAt(),c;
  if(!E)return '';
  c={edit:false,narrow:false,caps:{},no:0,B:E.B};
  return '<div class="a3d-tb-under" aria-hidden="true">'+bimBdsHtml({id:E.B.id,kind:'custom',drawing:true,page:E.B.page,mp:E.B.mp,mpx:E.B.mpx,name:E.B.name,objs:(E.B.objs||[]).filter(function(n){return n!==E.n;})},E.B.figs||[],c)
    .replace(/ data-(bde|brdk|bdmask)="/g,' data-under="').replace(/^<section class="[^"]*"/,'<section class="a3d-tb-page"')+'</div>';
}
/* Edit title block. One drawn the old way becomes a design first, for every sheet that has the same */
function bimTbeStart(id){
  var B=A3D_CLB.open?bimBoardById(A3D_CLB.cid):null,f=B&&bimBobFind(B.objs||[],id),n=f&&f.n,T,d,u;
  if(!n||n.t!=='tblock'||!B.drawing)return false;
  if(!bimBdePickable(bimBdeWork(),id)){a3dToast('Its layer is locked');return false;}
  if(!n.d||!bimTbById(n.d)){
    pushUndo();T=bimTbData();u=bimTbUsedOn(n);d=bimTbOld(n.st,n.w,n.h);
    d.id=bimTbNewId(T.d,'tb','id');T.d.push(d);
    if(!(T.def&&bimTbById(T.def))&&(T.def==='us')===(n.st==='us'))T.def=d.id;   /* new sheets get what these sheets have */
    u.concat([B]).forEach(function(b){b.objs.forEach(function(q){if(q.t==='tblock'&&(q===n||(!q.d&&q.st===n.st))){q.d=d.id;bimTbFollow(q,b);}});});
    savePaper();
  }
  bimLdrTool('select');
  A3D_TBE.id=B.id;A3D_TBE.ob=id;A3D_TBE.key=null;
  bimBdeSelect([]);bimBrdRedraw();bimLdrLook(n);bimSyncStatusHint();
  return true;
}
function bimTbeEnd(){
  var E=bimTbeAt(),ob=A3D_TBE.ob,u;
  if(!E)return false;
  if(A3D_LDR.edit)A3D_LDR.edit.end(true);
  bimLdrTool('select');
  A3D_TBE.id=null;A3D_TBE.rec=null;
  u=bimTbUsedOn(E.n).length;
  A3D_BDE.sel=[];A3D_LDR.fit=true;bimBrdRedraw();bimBdeSelect([ob]);bimLdrOverlay();bimPresPanelRefresh();bimSyncStatusHint();
  a3dToast(E.d.nm+(u>1?' is changed on '+u+' sheets':' is ready. Double-click a field to fill it in'));
  return true;
}
/* what is being edited is no longer there (undone, or its sheet went): the sheet as it is */
function bimTbeCheck(){if(A3D_TBE.id&&!bimTbeOn()){A3D_TBE.id=null;A3D_TBE.rec=null;A3D_BDE.sel=[];A3D_LDR.fit=true;return true;}return false;}

/* the design as the tools left it, on the paper: one undo step, on every sheet with it. Its box follows what is drawn */
function bimTbePut(L,msg,sel){
  var E=bimTbeAt(),b,U=null,objs,lost;
  if(!E)return false;
  pushUndo();
  b=bimTbBox(E.n);objs=bimTbBack(L,b);lost=L.length-objs.length;
  objs.forEach(function(n){var q=bimBobBox(n);if(q)U=U?bimBobUnion(U,q):q;});
  if(!U||E.d.at==='p')U={x:0,y:0,w:b.w,h:b.h};   /* __acad3dV422: a whole page stays the page */
  if(U.w<5){U.x=0;U.w=b.w;}
  if(U.h<5){U.y=0;U.h=b.h;}
  E.d.w=bimTbR(U.w);E.d.h=bimTbR(U.h);E.d.ed=true;
  objs.forEach(function(n){n.x=bimTbR(n.x-U.x);n.y=bimTbR(n.y-U.y);});
  E.d.objs=objs;
  bimPresData().boards.forEach(function(B){(B.objs||[]).forEach(function(n){
    var sx,sy;
    if(n.t!=='tblock'||n.d!==E.d.id)return;
    sx=n.w/b.w;sy=n.h/b.h;
    n.x=bimTbR(n.x+U.x*sx);n.y=bimTbR(n.y+U.y*sy);n.w=bimTbR(U.w*sx);n.h=bimTbR(U.h*sy);
  });});
  if(sel)A3D_BDE.sel=sel.slice();
  savePaper();bimBrdRedraw();refreshLayers();refreshProps();
  if(lost)a3dToast('A title block holds lines, shapes, text, pictures and a revision table');else if(msg)a3dToast(msg);
  return true;
}
/* a copy of the design for this sheet alone */
function bimTbeAlone(){
  var E=bimTbeAt(),T,d;
  if(!E)return false;
  pushUndo();T=bimTbData();d=JSON.parse(JSON.stringify(E.d));
  d.id=bimTbNewId(T.d,'tb','id');d.nm=bimTbText(E.d.nm+', '+(E.B.num||'copy'),60);d.ed=true;T.d.push(d);E.n.d=d.id;
  bimTbDrawn();a3dToast('This sheet has its own title block now. The others keep '+E.d.nm);
  return true;
}
function bimTbeName(v){
  var E=bimTbeAt();v=bimTbText(v,60);
  if(!E||!v||v===E.d.nm)return false;
  pushUndo();E.d.nm=v;bimTbDrawn();
  return true;
}

/* ---- its fields ---- */
/* a field made by its name; one there already is used */
function bimTbeFieldNew(sc,got){
  bimAskText(sc==='p'?'A field for every sheet':'A field for each sheet','','Add',function(nm){
    var T,f,had;
    nm=bimTbName(nm);if(!nm)return;
    had=bimTbByName(bimTbAll(),nm);
    if(had){a3dToast(had[1]+' is a field already');got(had[0]);return;}
    pushUndo();T=bimTbData();f={k:bimTbNewId(T.f,'x','k'),nm:nm,sc:sc};T.f.push(f);
    got('tb.'+f.k);
  });
}
function bimTbeAddMenu(x,y){
  var F=bimTbAll(),L=[['New field, for every sheet\u2026','new:p'],['New field, for each sheet\u2026','new:s'],'-'];
  F.filter(function(f){return f[2];}).forEach(function(f){L.push([f[1],f[0]]);});
  L.push('-');F.filter(function(f){return !f[2];}).forEach(function(f){L.push([f[1],f[0]]);});
  bimLtMenuOpen(x,y,L,function(k){if(k.indexOf('new:')===0)setTimeout(function(){bimTbeFieldNew(k.slice(4),bimTbeAdd);},0);else bimTbeAdd(k);});
  return true;
}
/* a field put in the text selected, or beside its name as two new texts */
function bimTbeAdd(key){
  var E=bimTbeAt(),W=E&&bimBdeWork(),S,f=bimTbField(bimTbAll(),key),one,p,a,c;
  if(!E||!f)return false;
  S=bimBdeSel(W);one=S.length===1&&bimBobFind(W.objs,S[0]).n;
  if(one&&one.t==='text'){bimLvInsertField(key);return true;}
  p=bimTbFree(bimTbBack(W.objs,bimTbBox(E.n)),E.n.w,E.n.h,Math.min(32,E.n.w-2),7);
  c=bimTbDraw();c.words(E.n.x+p[0],E.n.y+p[1],Math.min(32,E.n.w-2),2.4,f[1],{fs:5.1,fw:400,col:'#52514e',up:true});c.words(E.n.x+p[0],E.n.y+p[1]+2.5,Math.min(32,E.n.w-2),4,'{{'+key+'}}');
  a=c.L.map(function(n){n.id=bimBobNewId(W.objs);n.layer=E.n.layer;W.objs.push(n);return n.id;});
  return bimBdeCommit(W,f[1]+' added: drag it into place',a);
}
/* __acad3dV422: a revision table: in the free part of the title block, or above it */
function bimTbeRevs(){
  var E=bimTbeAt(),W=E&&bimBdeWork(),p,w,id,had;
  if(!E)return false;
  had=W.objs.filter(function(n){return n.t==='revs';})[0];
  if(had){bimBdeSelect([had.id]);a3dToast('It has a revision table: this one');return true;}
  w=bimTbR(Math.min(110,Math.max(30,E.n.w-2)));p=(E.d.at==='p'&&bimTbClear({w:E.n.w,h:E.n.h,at:'p',objs:bimTbBack(W.objs,bimTbBox(E.n))},w,21))||bimTbFree(bimTbBack(W.objs,bimTbBox(E.n)),E.n.w,E.n.h,w,21);
  id=bimBobNewId(W.objs);W.objs.push({id:id,t:'revs',layer:E.n.layer,x:bimTbR(E.n.x+p[0]),y:bimTbR(E.n.y+p[1]),w:w,h:21,up:true,fs:6.8});
  return bimBdeCommit(W,'Revision table added: drag it into place. On a sheet, click its first empty row to add a revision',[id]);
}
function bimTbeFieldName(k){
  var f=bimTbHas().f.filter(function(q){return q.k===k;})[0];
  if(!f)return false;
  bimAskText('The field\'s name',f.nm,'Rename',function(nm){
    var had;
    nm=bimTbName(nm);had=bimTbByName(bimTbAll(),nm);
    if(!nm||nm===f.nm)return;
    if(had&&had[0]!=='tb.'+k){a3dToast(had[1]+' is a field already');return;}
    pushUndo();bimTbData().f.forEach(function(q){if(q.k===k)q.nm=nm;});bimTbDrawn();
  });
  return true;
}
/* a field and what was typed for it, off every title block and sheet */
function bimTbeFieldGone(k){
  var f=bimTbHas().f.filter(function(q){return q.k===k;})[0];
  if(!f)return false;
  bimAskYes('Delete the field '+f.nm+'?','It goes from every title block, with what was typed for it. Undo brings it back.','Delete',function(){
    var T,x;
    pushUndo();T=bimTbData();x=A3D.titleBlock&&A3D.titleBlock.x;
    T.f=T.f.filter(function(q){return q.k!==k;});
    T.d.forEach(function(d){
      var L=[];
      d.objs.forEach(function(n){var s;if(n.t==='text'&&n.bind){s=bimTbSwap(n.s,function(key){return key==='tb.'+k?null:key;});if(s!==n.s){if(!s.trim())return;n.s=s;if(!bimLvTokens(s).length)delete n.bind;}}L.push(n);});
      d.objs=L;
    });
    bimPresData().boards.forEach(function(B){(B.objs||[]).forEach(function(n){if(n.t==='tblock'&&n.f)delete n.f[k];});});
    if(x)delete x[k];
    A3D_BDE.sel=[];bimTbDrawn();
  });
  return true;
}

/* ---- the panel and the row of tools while it is edited ---- */
function bimTbePropsHtml(){
  var E=bimTbeAt(),u=bimTbUsedOn(E.n).length,g='';
  bimTbHas().f.forEach(function(f){g+=bimPropRow(f.nm,'<span class="a3d-tb-sc">'+bimTbSay(f.sc)+'</span>')+'<div class="a3d-bdeacts">'+bimTbAct('fname:'+f.k,'Rename')+bimTbAct('fgone:'+f.k,'Delete','',true)+'</div>';});
  return '<div class="a3d-ptypehd"><div class="a3d-ptypetx"><div class="a3d-ptypename">'+bimEsc(E.d.nm)+'</div><div class="a3d-ptypesub">Title block, on '+(u===1?'this sheet':u+' sheets')+'</div></div></div>'+
    bimPropGroup('Title block',bimPropRow('Name','<input type="text" maxlength="60" data-tbn="1" value="'+bimEsc(E.d.nm)+'">')+
      '<div class="a3d-bdeacts">'+(u>1?bimTbAct('alone','Only this sheet','Make a copy for this sheet; the others stay as they are'):'')+bimTbAct('save','Save to the library','Keep it for your other projects')+bimTbAct('done','Done')+'</div>')+
    bimPropGroup('Fields',g+'<div class="a3d-pnote">'+bimTbAct('field','Add field\u2026')+'</div><div class="a3d-pnote">A field is written in a text by its name, [Client], and shows what is filled in.</div>');
}
function bimTbeBar(){
  var E=bimTbeAt(),b=function(k,t,w,c){return '<button type="button" class="'+(c||'tx')+'" data-tba="'+k+'" title="'+w+'">'+t+'</button>';};
  return ['<span class="a3d-tb-bart">Title block: '+bimEsc(E.d.nm)+'</span>',b('field','Add field','The project\'s name, the sheet\'s number, or a field of your own')+b('pic','Picture','A logo or another picture from this device')+b('revs','Revisions','A table of what changed on the sheet, and when'),
    b('done','Done','Back to the sheet','a3d-clb-btn pri')];
}
/* the buttons of the bar and of Properties, and what is typed in Properties */
function bimTbDo(a,el){
  var r=el.getBoundingClientRect(),k=a.split(':');
  if(a==='edit')return bimTbeStart(A3D_BDE.sel[0]);
  if(a==='done')return bimTbeEnd();
  if(a==='field')return bimTbeAddMenu(r.left,r.bottom+4);
  if(a==='pic')return bimBdeAddImage();
  if(a==='revs')return bimTbeRevs();
  if(a==='alone')return bimTbeAlone();
  if(a==='save')return bimTbeOn()&&bimTbSave(bimTbeAt().d.id);
  if(k[0]==='fname')return bimTbeFieldName(k[1]);
  if(k[0]==='fgone')return bimTbeFieldGone(k[1]);
  return false;
}
function bimTbListen(el){
  if(!el||el.getAttribute('data-tbwired'))return;
  el.setAttribute('data-tbwired','1');
  el.addEventListener('click',function(ev){
    var b=ev.target&&ev.target.closest?ev.target.closest('[data-tba]'):null;
    if(!b)return;
    ev.stopPropagation();
    try{bimTbDo(b.getAttribute('data-tba'),b);}catch(e){console.warn('[BIM] A title block action failed',e);a3dToast('That did not work: see the console');}
  });
  el.addEventListener('change',function(ev){
    var t=ev.target,k=t&&t.getAttribute&&t.getAttribute('data-tbf');
    if(k){ev.stopPropagation();bimTbPut(k,t.value,A3D_CLB.cid);return;}
    if((k=t&&t.getAttribute&&t.getAttribute('data-tbt'))){ev.stopPropagation();if(bimTbUse(t.value,false))bimBdeSelect([k]);return;}   /* another for this sheet, as Revit's type list */
    if(t&&t.getAttribute&&t.getAttribute('data-tbn')){ev.stopPropagation();bimTbeName(t.value);}
  },true);   /* before Properties is drawn again, which puts the old value back */
}
export {
  A3D_TBE, bimTbListen, bimTbeAdd, bimTbeAt, bimTbeBar, bimTbeCheck, bimTbeEnd, bimTbeOn, bimTbePropsHtml,
  bimTbePut, bimTbeRec, bimTbeStart, bimTbeUnder
};
