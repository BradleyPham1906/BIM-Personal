import { A3D_NO_STORAGE } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimRightDesktop } from '../history/branches-merge.js';
import { bimTriggerDownload } from '../annotation/annotation-pick.js';
import { bimFileStem } from '../io/project-file.js';
import { bimAskText } from '../ui/ask.js';
import { bimEsc } from '../layers/layer-manager.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimUtf8 } from '../io/export-set.js';
import { savePaper } from '../core/objects-save.js';
import { frMe } from '../field/fr-panel.js';
import { bimLtMenuOpen } from './layout-tabs.js';
import { bimLoShapeSvg } from './layout-open.js';
import { bimPresData } from './boards.js';
import { bimBrdRec } from './board-figures.js';
import { bimBobBox, bimBobFind, bimBobUnion } from './board-objects.js';
import { A3D_BDE, bimBdeSel, bimBdeWork } from './board-design-edit.js';
import { bimTsCan } from './type-panel.js';
import { bimLdrPlinePts } from './layout-draw.js';
import { A3D_LDR, bimLdrOn, bimLdrPaper } from './layout-view.js';
import { bimLdrTool } from './layout-draw-run.js';
import { bimTbeOn } from './title-block-edit.js';
import { bimMkLine, bimMkName, bimMkReach } from './page-markup.js';
import {
  bimMtBounds, bimMtCopies, bimMtFile, bimMtFirst, bimMtFresh, bimMtLook, bimMtLooks, bimMtOf, bimMtRead,
  bimMtSame, bimMtSet, bimMtStart, bimMtTool
} from './markup-tools.js';
import { A3D_MK, bimMkAgain, bimMkNow, bimMkPut } from './page-markup-run.js';
import { bimPuTake } from './page-punch-run.js';
import { bimMgTake } from './markup-legend-run.js';

/* markup-tools-run.js -- __acad3dV428 (docs/work-orders/v428/SPEC.md): the Tools tab beside a sheet: what was used last, one's own tools on this computer
   (keys 1 to 9), the project's, and sets to start from. A press takes one in hand. markup-tools.js has the record. */
var A3D_MT={key:'acad3dMarkTools',got:null,hand:null,shut:{punch:true},menu:null,file:null};
/* what this computer keeps */
function bimMtGot(){
  var q=null;
  if(A3D_MT.got)return A3D_MT.got;
  if(!A3D_NO_STORAGE)try{q=JSON.parse(localStorage.getItem(A3D_MT.key)||'null');}catch(e){console.warn('[BIM] The markup tools of this browser could not be read',e);}
  q=q&&typeof q==='object'?q:{};
  return (A3D_MT.got={mine:bimMtSet(q.mine),last:bimMtSet(q.last).slice(0,6)});
}
function bimMtKeepNow(say){
  if(A3D_NO_STORAGE)return;
  try{localStorage.setItem(A3D_MT.key,JSON.stringify({mine:bimMtGot().mine,last:bimMtGot().last}));}
  catch(e){console.warn('[BIM] The markup tools could not be kept in this browser',e);if(say)a3dToast('This browser did not keep the tools: export them as a file');}
}
function bimMtTabOn(){return A3D_MK.tools&&bimTsCan();}
function bimMtSetOf(w){
  var S;
  if(w==='mine')return bimMtGot().mine;
  if(w==='last')return bimMtGot().last;
  if(w==='project')return bimPresData().mt||[];
  S=bimMtStart().filter(function(q){return q.k===w;})[0];
  return S?S.L:[];
}
/* a set of one's own or the project's, as it is to be */
function bimMtPut(w,L){
  L=bimMtSet(L);
  if(w==='project'){pushUndo();if(L.length)bimPresData().mt=L;else delete bimPresData().mt;savePaper();}
  else{bimMtGot()[w]=L;bimMtKeepNow(true);}
  refreshProps();
}
function bimMtAdd(w,t,say){
  var L=bimMtSetOf(w);
  if(L.some(function(q){return bimMtSame(q,t)&&q.nm===t.nm;})){a3dToast(t.nm+' is there already');return false;}
  if(L.length>=60){a3dToast('A set holds 60 tools: remove one first');return false;}
  bimMtPut(w,L.concat([t]));
  a3dToast(say||t.nm+' is in '+(w==='mine'?'My tools'+(L.length<9?': key '+(L.length+1):''):'the project\'s tools'));
  return true;
}
/* what is selected, as a tool. m: 'look' or 'copy' */
function bimMtKeep(m,w){
  var W=bimBdeWork(),S=W?bimBdeSel(W).map(function(id){return bimBobFind(W.objs,id).n;}):[],t=bimMtOf(S,m);
  if(!t){a3dToast('Markups, shapes, lines and plain text can be tools; this cannot');return false;}
  if(t.o.length<S.length)a3dToast((S.length-t.o.length)+' of them cannot be part of a tool');
  return bimMtAdd(w||'mine',t);
}
/* markups just made: what drew them, first among those used last */
function bimMtUsed(L){
  var t=A3D_MT.hand&&A3D_LDR.last==='mkput'?A3D_MT.hand:bimMtOf(L.slice(0,1),'look'),G=bimMtGot();
  if(!t)return;
  if(t.m==='copy'&&t!==A3D_MT.hand)t.m='copy';
  t=JSON.parse(JSON.stringify(t));
  if(t.m==='look'){delete t.o[0].s;t.nm=bimMkName(t.o[0]);}
  G.last=bimMtFirst(G.last,t,6);bimMtKeepNow();
  if(bimMtTabOn())refreshProps();
}
/* a tool in hand */
function bimMtUse(t){
  var k;
  if(!bimLdrOn()){a3dToast('Open a sheet to use it on');return false;}
  if(bimTbeOn()){a3dToast('A title block holds no markups');return false;}
  if(t.m==='look'){
    k=bimMtTool(t.o[0]);if(!k)return false;
    bimLdrTool('select');A3D_MK.like=bimMtLook(t.o[0]);bimMkAgain(k);
  }else{A3D_MT.hand=t;bimLdrTool('mkput');}
  if(!bimRightDesktop())bimMtShut();
  k=bimLdrPaper();if(k)try{k.focus({preventScroll:true});}catch(e){}
  return true;
}
/* on a phone the panel is over the sheet */
function bimMtShut(){var r=document.getElementById('a3d-right');if(r)r.classList.remove('open');}
function bimMtKey(i){var t=bimMtGot().mine[i-1];return t?bimMtUse(t):false;}
function bimMtSay(){return A3D_MT.hand?A3D_MT.hand.nm+': click where it goes. Esc puts it down':'Pick a tool in Tools';}
function bimMtAt(p){var b=bimMtBounds(A3D_MT.hand.o);return [p[0]-b.w/2,p[1]-b.h/2];}
/* a copy put down, its middle at p; the tool stays in hand */
function bimMtPlace(p){
  var t=A3D_MT.hand,W=bimBdeWork(),q,L;
  if(!t||!W)return false;
  q=bimMtAt(p);L=bimMtFresh(t.o,W.objs,q[0],q[1],false,{by:bimMkLine(frMe(),80),at:bimMkNow()});
  L.forEach(function(n){if(n.t==='mk'&&n.k==='punch')n.no=bimPuTake(W);if(n.t==='mk'&&n.no)W.objs.push(n);});
  if(!bimMkPut(L,t.nm+' placed'))return false;
  bimMkAgain('mkput');
  return true;
}
function bimMtGhost(p){
  var q;
  if(!A3D_MT.hand)return '';
  q=bimMtAt(p);
  return '<g opacity="0.6" transform="translate('+q[0]+' '+q[1]+')">'+bimMtDraw(A3D_MT.hand.o)+'</g>';
}
function bimMtDraw(L){var B=bimBrdRec()||{};return L.map(function(n){return bimLoShapeSvg(n,B,true);}).join('');}
/* ---- the tab ---- */
/* a picture of it: what it draws, in a box of 34 by 24 */
function bimMtPic(t){
  var n=t.o[0],o=JSON.parse(JSON.stringify(t.o)),b,x,y,w,h,z;
  if(t.m==='look'){
    if(!n.pts&&!/^(call|note|punch)$/.test(n.k)){o[0].w=Math.min(n.w,30);o[0].h=Math.min(n.h,18);}
    if(n.k==='call'){delete o[0].s;o[0].w=n.cw?26:24;o[0].h=7;o[0].tx=n.cw?-14:-12;o[0].ty=n.cw?16:14;if(n.cw){o[0].cw=22;o[0].ch=12;}}
    if(/^(len|area|ang|rad)$/.test(n.k)){delete o[0].s;o[0].bare=true;}   /* __acad3dV431 */
  }
  b=null;o.forEach(function(q){var r=q.t==='mk'?bimMkReach(q,q.pts?bimLdrPlinePts(q):null):bimBobBox(q,null);b=b?bimBobUnion(b,r):r;});
  w=Math.max(b.w,7);h=Math.max(b.h,5);z=Math.max(w/30,h/20);x=b.x+b.w/2-17*z;y=b.y+b.h/2-12*z;
  o.forEach(function(q){if(q.sw)q.sw=Math.max(q.sw,z*1.1);});
  return '<svg class="a3d-mtpic" viewBox="'+[x,y,34*z,24*z].map(function(v){return Math.round(v*1000)/1000;}).join(' ')+'" aria-hidden="true">'+bimMtDraw(o)+'</svg>';
}
function bimMtItem(t,w,i){
  var now=A3D_LDR.tool==='mkput'&&A3D_MT.hand===t,key=w==='mine'&&i<9?i+1:0;
  return '<div class="a3d-mti'+(now?' on':'')+'"><button type="button" class="use" data-mtu="'+w+':'+i+'" title="'+bimEsc(t.nm)+(key?' (key '+key+')':'')+'">'+bimMtPic(t)+'<span class="nm">'+bimEsc(t.nm)+'</span>'+(key?'<kbd>'+key+'</kbd>':'')+'</button>'+
    '<button type="button" class="more" data-mtm="'+w+':'+i+'" aria-haspopup="menu" aria-label="More for '+bimEsc(t.nm)+'" title="More">\u22ef</button></div>';
}
function bimMtGroup(w,nm,L,none,acts){
  return '<details class="a3d-mtg" data-mtd="'+w+'"'+(A3D_MT.shut[w]?'':' open')+'><summary>'+bimEsc(nm)+(L.length?' <small>'+L.length+'</small>':'')+'</summary><div class="a3d-mtl'+(w==='symbols'||w==='last'?' grid':'')+'">'+
    L.map(function(t,i){return bimMtItem(t,w,i);}).join('')+'</div>'+(L.length||!none?'':'<div class="a3d-pnote">'+none+'</div>')+(acts?'<div class="a3d-bdeacts">'+acts+'</div>':'')+'</details>';
}
function bimMtBtn(a,label,title){return '<button type="button" class="a3d-pedit" data-mta="'+a+'" title="'+bimEsc(title)+'">'+label+'</button>';}
function bimMtTabHtml(){
  var G=bimMtGot(),P=bimMtSetOf('project'),h='';
  if(A3D_BDE.sel.length)h+='<div class="a3d-bdeacts">'+bimMtBtn('keep:mine','Add what is selected','To My tools')+'</div>';
  if(G.last.length)h+=bimMtGroup('last','Used last',G.last,'','');
  function leg(w){return bimMtBtn('leg:'+w,'Legend','A legend on the sheet that counts what was drawn with these');}   /* __acad3dV431 */
  h+=bimMtGroup('mine','My tools',G.mine,'Right-click a markup, or hold a finger on it, and choose <b>Add to my tools</b>, or press <b>More</b> beside a tool below. The first nine have the keys 1 to 9.',
    (G.mine.length?leg('mine')+bimMtBtn('out:mine','Export','My tools as a file, for another computer or a colleague'):'')+bimMtBtn('in:mine','Import','A file of tools into My tools'));
  h+=bimMtGroup('project','This project',P,'Tools kept in the project go with it to everybody who opens it.',(P.length?leg('project')+bimMtBtn('out:project','Export','The project\u2019s tools as a file'):'')+bimMtBtn('in:project','Import','A file of tools into the project'));
  bimMtStart().forEach(function(S){h+=bimMtGroup(S.k,S.nm,S.L,'',leg(S.k));});
  return h;
}
/* ---- what is pressed ---- */
function bimMtFind(ref){var p=ref.split(':'),L=bimMtSetOf(p[0]);return L[+p[1]]?{w:p[0],i:+p[1],t:L[+p[1]],L:L}:null;}
function bimMtMenu(ref,x,y){
  var f=bimMtFind(ref),own=f&&(f.w==='mine'||f.w==='project'),I=[];
  if(!f)return;
  if(own)I.push(['Rename\u2026','nm']);
  if(own&&bimMtLooks(f.t)&&bimMtCopies(f.t))I.push([f.t.m==='look'?'Place an exact copy instead':'Draw it anew instead','m']);
  if(own&&f.i)I.push(['Move up','up']);
  if(own&&f.i<f.L.length-1)I.push(['Move down','dn']);
  if(I.length)I.push('-');
  if(f.w!=='mine')I.push(['Add to My tools','mine']);
  if(f.w!=='project')I.push(['Add to this project','project']);
  if(own)I.push('-',['Remove','del',true]);
  bimLtMenuOpen(x,y,I,function(a){
    var L=f.L.slice(),t;
    if(a==='mine'||a==='project'){bimMtAdd(a,f.t);return;}
    if(a==='nm'){setTimeout(function(){bimAskText('The tool\u2019s name',f.t.nm,'Rename',function(v){v=bimMkLine(v,60);if(v){L[f.i]=Object.assign({},f.t,{nm:v});bimMtPut(f.w,L);}});},0);return;}
    if(a==='m')L[f.i]=Object.assign({},f.t,{m:f.t.m==='look'?'copy':'look'});
    else if(a==='del')L.splice(f.i,1);
    else{t=L.splice(f.i,1)[0];L.splice(f.i+(a==='up'?-1:1),0,t);}
    bimMtPut(f.w,L);
    if(a==='del')a3dToast(f.t.nm+' removed'+(f.w==='project'?': Ctrl+Z brings it back':''));
  });
}
function bimMtOut(w){
  var L=bimMtSetOf(w),nm=(w==='mine'?'my':bimFileStem())+'-markup-tools.json';
  bimTriggerDownload(bimUtf8(bimMtFile(w==='mine'?'My tools':bimFileStem(),L)),nm,'application/json');
  a3dToast(nm+': '+L.length+' tool'+(L.length===1?'':'s'));
}
/* a file's tools after those there are; one that is there already is not added again */
function bimMtTake(w,text){
  var d=bimMtRead(text),L=bimMtSetOf(w),add;
  if(!d||!d.L.length){a3dToast('That file has no markup tools in it');return 0;}
  add=d.L.filter(function(t){return !L.some(function(q){return q.nm===t.nm&&bimMtSame(q,t);});});
  add=add.slice(0,60-L.length);
  if(add.length)bimMtPut(w,L.concat(add));
  a3dToast(add.length+' tool'+(add.length===1?'':'s')+' added'+(add.length<d.of?', '+(d.of-add.length)+' left out: there already, no room, or not readable':''));
  return add.length;
}
/* __acad3dV431: the names a set draws under, as a legend in hand */
function bimMtLeg(w){
  var N=[];
  if(!bimLdrOn()){a3dToast('Open a sheet to put it on');return;}
  bimMtSetOf(w).forEach(function(t){t.o.forEach(function(n){var s=n.t==='mk'?bimMkName(n):'';if(s&&N.indexOf(s)<0)N.push(s);});});
  if(!N.length){a3dToast('None of these are markups');return;}
  bimMgTake('leg',N);if(!bimRightDesktop())bimMtShut();
}
function bimMtIn(w){
  var f=A3D_MT.file;
  if(!f){
    f=A3D_MT.file=document.createElement('input');f.type='file';f.accept='.json,application/json';f.style.display='none';document.body.appendChild(f);
    f.addEventListener('change',function(){
      var q=f.files&&f.files[0],R;
      f.value='';
      if(!q)return;
      if(q.size>4e6){a3dToast('That file is too large to be a set of tools');return;}
      R=new FileReader();
      R.onload=function(){bimMtTake(f.getAttribute('data-to'),String(R.result));};
      R.onerror=function(){console.warn('[BIM] A file of markup tools could not be read',R.error);a3dToast('The file could not be read');};
      R.readAsText(q);
    });
  }
  f.setAttribute('data-to',w);f.click();
}
function bimMtListen(body){
  if(!body||body.getAttribute('data-mtwired'))return;
  body.setAttribute('data-mtwired','1');
  body.addEventListener('click',function(ev){
    var t=ev.target&&ev.target.closest?ev.target.closest('[data-mtu],[data-mtm],[data-mta]'):null,f,a,r;
    if(!t)return;
    ev.stopPropagation();
    if(t.hasAttribute('data-mtu')){f=bimMtFind(t.getAttribute('data-mtu'));if(f)bimMtUse(f.t);}
    else if(t.hasAttribute('data-mtm')){r=t.getBoundingClientRect();bimMtMenu(t.getAttribute('data-mtm'),r.left,r.bottom+2);}
    else{a=t.getAttribute('data-mta').split(':');if(a[0]==='keep')bimMtKeep('look',a[1]);else if(a[0]==='leg')bimMtLeg(a[1]);else if(a[0]==='out')bimMtOut(a[1]);else bimMtIn(a[1]);}
  });
  body.addEventListener('contextmenu',function(ev){
    var t=ev.target&&ev.target.closest?ev.target.closest('.a3d-mti'):null,m=t&&t.querySelector('[data-mtm]');
    if(m){ev.preventDefault();bimMtMenu(m.getAttribute('data-mtm'),ev.clientX,ev.clientY);}
  });
  body.addEventListener('toggle',function(ev){var k=ev.target.getAttribute&&ev.target.getAttribute('data-mtd');if(k)A3D_MT.shut[k]=!ev.target.open;},true);
}
/* the subjects the tools have, to choose from */
function bimMtSubjects(){
  var S=[];
  bimMtGot().mine.concat(bimMtSetOf('project')).forEach(function(t){t.o.forEach(function(n){if(n.sj&&S.indexOf(n.sj)<0)S.push(n.sj);});});
  return S;
}
export {
  bimMtGhost, bimMtKeep, bimMtKey, bimMtListen, bimMtPlace, bimMtSay, bimMtSubjects, bimMtTabHtml, bimMtTabOn,
  bimMtUsed
};
