import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimEsc } from '../layers/layer-manager.js';
import { A3D_UNITS, bimPropGroup, bimPropRow, bimPropText } from '../properties/palette.js';
import { A3D_CLB } from '../site-analysis/climate-board.js';
import { refreshProps } from '../site-analysis/panel.js';
import { savePaper } from '../core/objects-save.js';
import { bimPresData } from './boards.js';
import { bimBrdEditing, bimBrdRec } from './board-figures.js';
import { bimBrdRedraw } from './board-edit.js';
import {
  bimTsBase, bimTsFind, bimTsFont, bimTsFonts, bimTsGive, bimTsIs, bimTsKeys, bimTsLose, bimTsMark,
  bimTsNewId, bimTsNewName, bimTsOf, bimTsOver, bimTsOwn, bimTsParas, bimTsStack, bimTsStylesValid, bimTsTake,
  bimTsVal
} from './type-set.js';
import { bimBobFigMover, bimBobFind, bimBobLayApply } from './board-objects.js';
import { bimPgBoardPage } from './page-sizes.js';
import { A3D_TS, bimTsLines, bimTsStyles, bimTsSync } from './type-draw.js';
import { bimBdsFigBoxer } from './board-design.js';
import { bimBdeCommit, bimBdeSel, bimBdeSelect, bimBdeWork } from './board-design-edit.js';
import { bimBdePageDlg } from './board-design-tools.js';
import { A3D_LDR } from './layout-view.js';
import { bimTbePropsHtml } from './title-block-edit.js';
import { bimPxAll } from './page-parents.js';
import { bimPxListen, bimPxPropsHtml } from './page-guides.js';
import { bimFwHead, bimFwIn, bimFwListen, bimFwOf, bimFwPropsHtml } from './type-flow-run.js';
import { bimPresPanelRefresh } from './presentation-panel.js';

/* type-panel.js -- V418 (docs/work-orders/v418/SPEC.md): a text's settings in Properties, and the Styles tab beside it. A control says what it
   sets with data-ts (a press) or data-tsf (a field); the nearest data-tsfor says on what: sel, the texts selected, or a style, p:heading. */
/* the Styles tab is offered while a sheet or a board is drawn on */
function bimTsCan(){return A3D_CLB.open&&bimBrdEditing()&&!!bimBrdRec();}
function bimTsTabOn(){return A3D_TS.tab&&bimTsCan();}
/* __acad3dV423: of linked frames, the one that has the words */
function bimTsTexts(W){return W?bimBdeSel(W).map(function(id){return bimBobFind(W.objs,id).n;}).filter(function(n){return n.t==='text';}).map(function(n){return bimFwHead(W,n);}).filter(function(n,i,L){return L.indexOf(n)===i;}):[];}
/* the words chosen in the one text selected, while they still stand there: {id, a, b, t}, or null */
function bimTsAt(W){
  var q=A3D_TS.at,T=bimTsTexts(W);
  return q&&q.b>q.a&&T.length===1&&T[0].id===q.id&&T[0].s.slice(q.a,q.b)===q.t?q:null;
}
/* ---- the controls ---- */
var BIM_TS_AL={left:'M4 6h16M4 12h10M4 18h13',center:'M4 6h16M7 12h10M5 18h14',right:'M4 6h16M10 12h10M7 18h13',justify:'M4 6h16M4 12h16M4 18h16'};
function bimTsBtn(ts,on,name,face,cls){return '<button type="button" class="a3d-tsb'+(cls?' '+cls:'')+'" data-ts="'+ts+'" aria-pressed="'+!!on+'" aria-label="'+name+'" title="'+name+'">'+face+'</button>';}
function bimTsNum(key,v,step,lo,hi,none){return '<input type="number" data-tsf="'+key+'" value="'+(v===undefined?'':Math.round(v*1000)/1000)+'" step="'+step+'" min="'+lo+'" max="'+hi+'"'+(none?' placeholder="As the text"':'')+'>';}
/* the settings of k; own: the ones set over a style; chars: a character style's, where one not set stays as the text has it */
function bimTsRows(k,own,chars){
  var g='',P=/^(ft|in|ftin|ft-in)$/.test(A3D_UNITS.key)?['in',25.4,0.05]:['mm',1,1];
  function row(l,key,h){g+=bimPropRow(l+(own&&own.indexOf(key)>=0?' \u2022':''),h);}
  row('Font','ff','<input type="text" data-tsf="ff" list="a3d-tsfonts" maxlength="60" value="'+bimEsc(k.ff||'')+'" placeholder="'+(chars&&k.ff===undefined?'As the text':'The app\u2019s')+'">');
  row('Size (pt)','fs',bimTsNum('fs',k.fs,1,4,400,chars));
  g+=bimPropRow('Style','<div class="a3d-tsbs" role="group" aria-label="Style">'+bimTsBtn('tog:fw',k.fw===700,'Bold','B','b')+bimTsBtn('tog:it',k.it,'Italic','I','i')+bimTsBtn('tog:un',k.un,'Underline','U','u')+bimTsBtn('tog:up',k.up,'Capitals','AA')+'</div>');
  if(!chars)g+=bimPropRow('Align','<div class="a3d-tsbs" role="group" aria-label="Align">'+['left','center','right','justify'].map(function(a){
    return bimTsBtn('al:'+a,k.al===a,{left:'Left',center:'Centre',right:'Right',justify:'Justify'}[a],'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+BIM_TS_AL[a]+'"/></svg>');}).join('')+'</div>');
  row('Colour','col','<input type="color" data-tsf="col" value="'+(k.col||'#0b0b0b')+'">'+(chars&&k.col!==undefined?' '+bimTsAct('unset:col','As the text'):''));
  if(!chars)row('Line spacing','lh',bimTsNum('lh',k.lh,0.05,0.7,4));
  row('Letter spacing','ls',bimTsNum('ls',k.ls,10,-200,1000,chars));
  if(!chars){
    row('First line ('+P[0]+')','ti',bimTsNum('ti',k.ti/P[1],P[2],-100,200));
    row('Space before (pt)','sb',bimTsNum('sb',k.sb,1,0,400));
    row('Space after (pt)','sa',bimTsNum('sa',k.sa,1,0,400));
  }
  return g;
}
function bimTsAct(ts,label,title,danger){return '<button type="button" class="a3d-pedit'+(danger?' a3d-tsdel':'')+'" data-ts="'+ts+'"'+(title?' title="'+bimEsc(title)+'"':'')+'>'+bimEsc(label)+'</button>';}
function bimTsFontList(){
  var L=bimTsFonts().slice(1).map(function(f){return f[0];});
  (A3D_TS.fonts||[]).forEach(function(f){if(L.indexOf(f)<0)L.push(f);});
  return '<datalist id="a3d-tsfonts">'+L.map(function(f){return '<option value="'+bimEsc(f)+'"></option>';}).join('')+'</datalist>'+
    (window.queryLocalFonts&&!A3D_TS.fonts?'<div class="a3d-pnote">'+bimTsAct('fonts','Fonts on this computer','Puts the fonts installed here in the list')+'</div>':'');
}
/* a text's groups in Properties; S: the ids selected, all of them texts */
function bimTsPropsHtml(n0,S,wordsRow,W){
  var n=bimFwHead(W,n0),C=bimFwIn(W,n0),St=bimTsStyles(),own=bimTsOwn(n),k=bimTsOf({t:'text',ps:n.ps,fs:n.fs,fw:n.fw,al:n.al,col:n.col,ff:n.ff,it:n.it,un:n.un,up:n.up,lh:n.lh,ls:n.ls,ti:n.ti,sb:n.sb,sa:n.sa},0,St),g,h='',R,W2=S.length>1,mix=n.pp||n.rr,opt;
  opt=function(v,t){return '<option value="'+v+'"'+((n.ps||'')===v?' selected':'')+'>'+bimEsc(t)+'</option>';};
  if(!W2&&wordsRow)h+=bimPropGroup('Words',wordsRow);
  g=bimPropRow('Paragraph style','<select data-tsf="ps">'+opt('','None')+St.p.map(function(q){return opt(q.id,q.nm);}).join('')+'</select>')+bimTsRows(k,own,false)+bimTsFontList()+
    (own.length?'<div class="a3d-pnote">\u2022 is set here, over its style. '+bimTsAct('clear','Clear changes','Only its style is left')+'</div>':'')+
    (mix?'<div class="a3d-pnote">Some of it has a style of its own, which these leave alone. '+bimTsAct('plain','Take those off')+'</div>':'');
  h+='<div data-tsfor="sel">'+bimPropGroup('Type',g)+'</div>';
  n=n0;
  g=C?'':bimPropRow('Box','<select data-bdf="fit">'+[['auto-w','As wide as its words'],['auto-h','As high as its words'],['fixed','Fixed size']].map(function(q){return '<option value="'+q[0]+'"'+(n.fit===q[0]?' selected':'')+'>'+q[1]+'</option>';}).join('')+'</select>');
  if(n.fit!=='auto-w')g+=bimPropRow('Columns',bimTsNum('cols',n.cols||1,1,1,6))+(n.cols>1?bimPropRow('Gap (mm)',bimTsNum('gut',n.gut,1,0,200)):'');
  if(!W2)g+=bimFwPropsHtml(n,W);
  if(!W2&&!C&&n.fit==='fixed'&&bimTsIs(n)){R=bimBobFind(W.B.objs||[],n.id);R=(R&&bimFwOf(R.n,W.B))||bimTsLines(n);if(R.over)g+='<div class="a3d-pnote a3d-tswarn">'+R.over+' line'+(R.over===1?' does':'s do')+' not fit. Make the frame larger, or the text smaller.</div>';}
  return h+'<div data-tsfor="sel">'+bimPropGroup('Text frame',g)+'</div>';
}
/* nothing selected on a sheet: the page */
function bimTsPageHtml(){
  var B=bimBrdRec(),pg=bimPgBoardPage(B);
  if(B.tbed)return bimTbePropsHtml();   /* __acad3dV419 */
  return '<div class="a3d-ptypehd"><div class="a3d-ptypetx"><div class="a3d-ptypename">'+bimEsc((B.num?B.num+' ':'')+(B.name||'Untitled'))+'</div><div class="a3d-ptypesub">The page</div></div></div>'+
    bimPropGroup('Page',bimPropText('Size',pg.label,true)+'<div class="a3d-pnote">'+bimTsAct('page','Page size and title block\u2026')+'</div>')+
    bimPxPropsHtml(B)+'<div class="a3d-pnote">Click something on the page to change it.</div>';
}
/* ---- the Styles tab ---- */
function bimTsTabHtml(){
  var St=bimTsStyles(),W=bimBdeWork(),T=bimTsTexts(W),at=bimTsAt(W),h,say,on={p:{},c:{}};
  T.forEach(function(n){
    if(n.ps)on.p[n.ps]=1;
    (n.pp||[]).forEach(function(v){if(v)on.p[v]=1;});
    (n.rr||[]).forEach(function(r){if(!at||(r[0]<at.b&&r[1]>at.a))on.c[r[2]]=1;});
  });
  if(!T.length&&A3D_TS.cur)on.p[A3D_TS.cur]=1;
  say=at?'For the words \u201c'+(at.t.length>28?at.t.slice(0,27)+'\u2026':at.t)+'\u201d, or their paragraph.':T.length>1?'For the '+T.length+' texts selected.':T.length?'For the text selected. Double-click it to choose some of its words.':'Nothing is selected: a paragraph style is for the next text.';
  h='<div class="a3d-pnote a3d-tssay" role="status">'+bimEsc(say)+'</div>';
  [['p','Paragraph styles'],['c','Character styles']].forEach(function(G){
    var k=G[0],g='';
    St[k].forEach(function(q){
      var id=k+':'+q.id,K=bimTsOver(bimTsBase(),q),ed=A3D_TS.edit===id;
      g+='<div class="a3d-tsrow'+(ed?' ed':'')+'"><button type="button" class="a3d-tsgive" data-ts="give:'+id+'" aria-pressed="'+!!on[k][q.id]+'"><span class="nm" style="font-family:'+bimTsStack(K.ff)+';font-weight:'+K.fw+(K.it?';font-style:italic':'')+(K.un?';text-decoration:underline':'')+(K.up?';text-transform:uppercase':'')+'">'+bimEsc(q.nm)+'</span>'+
        '<small>'+(q.fs?q.fs+' pt':'')+'</small></button><button type="button" class="a3d-pedit" data-ts="edit:'+id+'" aria-expanded="'+ed+'" aria-label="'+(ed?'Close ':'Edit ')+bimEsc(q.nm)+'">'+(ed?'Close':'Edit')+'</button></div>';
      if(ed)g+='<div class="a3d-tsform" data-tsfor="'+id+'">'+bimPropRow('Name','<input type="text" data-tsf="nm" maxlength="60" value="'+bimEsc(q.nm)+'">')+bimTsRows(k==='c'?q:K,null,k==='c')+bimTsFontList()+
        '<div class="a3d-pnote">'+(k==='p'&&T.length===1?bimTsAct('take:'+id,'Match the selected text','The style becomes what the selected text is, everywhere'):'')+bimTsAct('del:'+id,'Delete','Text that has it keeps its look',true)+'</div></div>';
    });
    g+='<div class="a3d-pnote">'+(k==='p'?bimTsAct('new:p',T.length===1?'New from the selected text':'New paragraph style'):bimTsAct('new:c','New character style'))+'</div>';
    h+='<div class="a3d-pgrp a3d-tshd" role="heading" aria-level="3">'+G[1]+'</div><div class="a3d-pgbody">'+g+'</div>';
  });
  return h;
}
/* ---- what they do ---- */
/* the styles changed: every page that has them drawn again; one step to undo. lose: [kind, id] of one that goes */
function bimTsStylesSet(St,lose){
  var P=bimPresData(),old=bimTsStyles();
  pushUndo();
  bimPxAll().forEach(function(B){
    if(!B.objs)return;
    if(lose)B.objs=B.objs.map(function(n){return bimTsLose(n,lose[0],lose[1],old);});
  });
  P.styles=bimTsStylesValid(St);
  bimPxAll().forEach(function(B){
    if(!B.objs)return;
    bimTsSync(B.objs,B);
    if(B.lay)bimBobLayApply(B,bimBdsFigBoxer(B.figs||[]),bimBobFigMover(B.figs||[]),false);
  });
  savePaper();bimBrdRedraw();bimPresPanelRefresh();refreshProps();
}
function bimTsCopy(){return JSON.parse(JSON.stringify(bimTsStyles()));}
/* settings onto what a control is for; a null one goes back to the style's, or to what it is when nothing says */
function bimTsPut(where,o){
  var St,q,k,W,T;
  if(where!=='sel'){
    St=bimTsCopy();q=bimTsFind(St,where.charAt(0),where.slice(2));
    if(!q)return;
    for(k in o)if(o[k]===null)delete q[k];else q[k]=o[k];
    bimTsStylesSet(St);return;
  }
  W=bimBdeWork();T=o.cols!==undefined||o.gut!==undefined?bimBdeSel(W).map(function(id){return bimBobFind(W.objs,id).n;}).filter(function(n){return n.t==='text';}):bimTsTexts(W);
  if(!T.length)return;
  T.forEach(function(n){for(k in o)if(o[k]===null)delete n[k];else n[k]=o[k];});
  bimBdeCommit(W,null,bimBdeSel(W));
}
/* what a control is for has now */
function bimTsNow(where){
  var T,q;
  if(where==='sel'){T=bimTsTexts(bimBdeWork());return T.length?bimTsOf({t:'text',ps:T[0].ps,fw:T[0].fw,it:T[0].it,un:T[0].un,up:T[0].up},0,bimTsStyles()):{};}
  q=bimTsFind(bimTsStyles(),where.charAt(0),where.slice(2))||{};
  return where.charAt(0)==='p'?bimTsOver(bimTsBase(),q):q;
}
/* a style given: to the words or the paragraph in hand, to the texts selected, or to the next text */
function bimTsGiveNow(k,id){
  var E=A3D_LDR.edit,a,b,oid,W,T,at,q=bimTsFind(bimTsStyles(),k,id),ij,n,all;
  if(!q)return false;
  if(E){
    a=E.el.selectionStart;b=E.el.selectionEnd;
    oid=E.end(true);
    if(oid){bimBdeSelect([oid]);W=bimBdeWork();n=bimFwHead(W,bimBobFind(W.objs,oid).n);b=Math.min(b,n.s.length);a=Math.min(a,b);at={id:n.id,a:a,b:b,t:n.s.slice(a,b)};A3D_TS.at=at;}
  }
  W=bimBdeWork();T=bimTsTexts(W);
  if(!at)at=bimTsAt(W);
  if(!T.length){
    if(k==='c'){a3dToast('Double-click a text and choose the words first');return false;}
    A3D_TS.cur=A3D_TS.cur===id?'':id;refreshProps();
    return true;
  }
  if(k==='c'){
    if(!at||at.b<=at.a){a3dToast('Double-click the text and choose the words first');return false;}
    n=T[0];
    if(n.bind){a3dToast('A live text has one style: its words change with the project');return false;}
    all=(n.rr||[]).some(function(r){return r[2]===id&&r[0]<=at.a&&r[1]>=at.b;});   /* a second press takes it off */
    n.rr=bimTsMark(n.rr,at.a,at.b,all?'':id);if(!n.rr)delete n.rr;
  }else T.forEach(function(n){
    var o,x;
    ij=at&&!n.bind?bimTsParas(n.s,at.a,at.b):null;
    o=ij?bimTsGive(n,id,ij[0],ij[1]):bimTsGive(n,id);
    for(x in o)if(o[x]===null)delete n[x];else n[x]=o[x];
  });
  return bimBdeCommit(W,null,bimBdeSel(W));
}
function bimTsPress(ts,where){
  var p=ts.split(':'),k=p[1],id=p[2],St,q,n,o={},T;
  if(p[0]==='give')bimTsGiveNow(k,id);
  else if(p[0]==='edit'){A3D_TS.edit=A3D_TS.edit===k+':'+id?null:k+':'+id;refreshProps();}
  else if(p[0]==='tog'){q=bimTsNow(where);o[k]=k==='fw'?(q.fw===700?400:700):!q[k];bimTsPut(where,o);}
  else if(p[0]==='al')bimTsPut(where,{al:k});
  else if(p[0]==='unset'){o[k]=null;bimTsPut(where,o);}
  else if(p[0]==='clear'){bimTsKeys().forEach(function(K){o[K[0]]=null;});bimTsPut('sel',o);}
  else if(p[0]==='plain')bimTsPut('sel',{pp:null,rr:null});
  else if(p[0]==='page')bimBdePageDlg();
  else if(p[0]==='fonts')bimTsFontsAsk();
  else if(p[0]==='new'||p[0]==='take'){
    St=bimTsCopy();T=bimTsTexts(bimBdeWork());n=k==='p'&&T.length===1?bimTsOf(T[0],0,St):null;
    if(p[0]==='take'){
      q=bimTsFind(St,k,id);if(!q||!n)return;
      St.p[St.p.indexOf(q)]=bimTsOver({id:q.id,nm:q.nm},n);
      bimTsStylesSet(St);a3dToast(q.nm+' is as the selected text now');return;
    }
    q=bimTsOver({id:bimTsNewId(St,k),nm:bimTsNewName(St,k,k==='p'?'Paragraph style':'Character style')},n||(k==='p'?{fs:10,lh:1.4}:{}));
    St[k].push(q);A3D_TS.edit=k+':'+q.id;
    bimTsStylesSet(St);
    if(n)bimTsGiveNow('p',q.id);
  }else if(p[0]==='del'){
    St=bimTsCopy();q=bimTsFind(St,k,id);if(!q)return;
    St[k].splice(St[k].indexOf(q),1);A3D_TS.edit=null;if(A3D_TS.cur===id&&k==='p')A3D_TS.cur='';
    bimTsStylesSet(St,[k,id]);a3dToast(q.nm+' is deleted. Text that had it looks the same; Undo brings it back');
  }
}
function bimTsField(t,where){
  var f=t.getAttribute('data-tsf'),v=t.value,o={},K,i,L=bimTsKeys();
  if(f==='ps'){
    if(v)bimTsPut('sel',(o=bimTsGive({s:''},v),o));
    else{K=bimTsTexts(bimBdeWork())[0];if(K&&K.ps)bimTsPut('sel',bimTsNoStyle(K));}
    return;
  }
  if(f==='nm'){v=v.replace(/\s+/g,' ').trim();if(v)bimTsPut(where,{nm:v});else refreshProps();return;}
  if(f==='cols'||f==='gut'){v=parseFloat(v);if(!isFinite(v))return;o[f]=f==='cols'&&v<2?null:v;if(f==='cols'&&v<2)o.gut=null;bimTsPut('sel',o);return;}
  for(i=0;i<L.length;i++)if(L[i][0]===f)K=L[i];
  if(!K)return;
  if(K[1]==='num'){
    if(String(v).trim()==='')o[f]=null;
    else{v=parseFloat(v);if(!isFinite(v))return;if(f==='ti'&&/^(ft|in|ftin|ft-in)$/.test(A3D_UNITS.key))v*=25.4;o[f]=bimTsVal(K,v);}
  }else if(f==='ff'){
    v=v.trim();o.ff=v===''?null:bimTsFont(v);
    if(v&&!o.ff){a3dToast('That is not a font\u2019s name');refreshProps();return;}
  }else o[f]=bimTsVal(K,v);
  if(o[f]!==undefined)bimTsPut(where,o);
}
/* no style: the text as it looks, its settings its own */
function bimTsNoStyle(n){var St=bimTsStyles(),k=bimTsOver(bimTsFind(St,'p',n.ps)||{},bimTsTake(n)),o=bimTsOver({ps:null},k);delete o.id;delete o.nm;return o;}
function bimTsFontsAsk(){
  window.queryLocalFonts().then(function(L){
    var S={};
    L.forEach(function(f){var v=bimTsFont(f.family);if(v)S[v]=1;});
    A3D_TS.fonts=Object.keys(S).sort();refreshProps();a3dToast(A3D_TS.fonts.length+' fonts are in the list');
  }).catch(function(e){console.warn('[BIM] The fonts of this computer could not be read',e);a3dToast('The browser did not give the fonts. A font\u2019s name can be typed');});
}
/* once, on the panel */
function bimTsWire(body){
  if(!body||body.getAttribute('data-tswired'))return;
  body.setAttribute('data-tswired','1');
  bimPxListen(body);bimFwListen(body);   /* __acad3dV423 */
  function where(e){var w=e.closest('[data-tsfor]');return w?w.getAttribute('data-tsfor'):'sel';}
  /* a press on a button leaves the cursor in the words being written, so what is chosen there is what it is for */
  (body.closest('#a3d-propssec')||body).addEventListener('mousedown',function(ev){if(A3D_LDR.edit&&ev.target.closest('button'))ev.preventDefault();});
  body.addEventListener('click',function(ev){var b=ev.target.closest('[data-ts]');if(b)bimTsPress(b.getAttribute('data-ts'),where(b));});
  body.addEventListener('change',function(ev){if(ev.target.hasAttribute('data-tsf')){ev.stopPropagation();bimTsField(ev.target,where(ev.target));}},true);
}
export { bimTsCan, bimTsGiveNow, bimTsPageHtml, bimTsPropsHtml, bimTsTabHtml, bimTsTabOn, bimTsWire };
