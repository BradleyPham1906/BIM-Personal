import { A3D } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimLayerById, bimLayerZero } from '../layers/layer-rules.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimPropGroup, bimPropRow } from '../properties/palette.js';
import { A3D_CLB } from '../site-analysis/climate-board.js';
import { refreshProps } from '../site-analysis/panel.js';
import { bimCleanShell } from '../assets/library-drag.js';
import { savePaper } from '../core/objects-save.js';
import { bimProjectLabel } from '../ui/project-tabs.js';
import { bimFamilyLibraryGet, bimLibEntries } from '../assets/family-library.js';
import { bimRenderLayoutTabs } from './layout-tabs.js';
import { bimLyNumberValid } from './layouts.js';
import { bimLoShapeSvg } from './layout-open.js';
import { bimBoardById, bimPresData } from './boards.js';
import { bimBrdRedraw } from './board-edit.js';
import { bimBobFind, bimBobNewId } from './board-objects.js';
import { bimPgBoardPage } from './page-sizes.js';
import { bimBimgFromFile } from './board-images.js';
import { bimLvFormat, bimLvSubst, bimLvTokens } from './live-text.js';
import { bimLiveGet, bimLiveKey, bimLiveKeys } from './live-sources.js';
import { bimBdsAttr, bimBdsComp, bimBdsPos, bimBdsToday } from './board-design.js';
import { bimBdeSelect, bimBdeWork } from './board-design-edit.js';
import { A3D_LDR, bimLdrK, bimLdrStage } from './layout-view.js';
import {
  bimTbBring, bimTbField, bimTbFields, bimTbFit, bimTbHit, bimTbNewId, bimTbOld, bimTbPlace, bimTbSpots,
  bimTbStart, bimTbStarts, bimTbTaken, bimTbText, bimTbWords
} from './title-block.js';
import { bimRvFill, bimRvMarks, bimRvNow, bimRvPick } from './revisions-run.js';
import { bimTbEntry } from './title-block-list.js';
import { bimPxIs } from './page-parents.js';
import { bimPresPanelRefresh } from './presentation-panel.js';

/* title-block-run.js -- V419 (docs/work-orders/v419/SPEC.md): title blocks on the page: the set's designs read and drawn, the same for the
   screen and for print; a field filled in, on the sheet or in Properties; one design given to a sheet or to all. */
function bimTbHas(){return (A3D.pres&&A3D.pres.tb)||{d:[],f:[]};}
/* the set's record, to change */
function bimTbData(){var P=bimPresData();if(!P.tb)P.tb={d:[],f:[]};return P.tb;}
function bimTbById(id){var L=bimTbHas().d,i;for(i=0;i<L.length;i++)if(L[i].id===id)return L[i];return null;}
/* a title block's design; one without gives what it is drawn as, not yet a design */
function bimTbDesign(n){return (n.d&&bimTbById(n.d))||bimTbOld(n.st,n.w,n.h);}
function bimTbAll(){return bimTbFields(bimLiveKeys(),bimTbHas().f);}
function bimTbBox(n){return {x:n.x,y:n.y,w:n.w,h:n.h};}
/* the title block of a sheet, which the sheet's own fields are kept on */
function bimTbOf(B){var L=(B&&(bimBoardById(B.id)||B).objs)||[],i;for(i=0;i<L.length;i++)if(L[i].t==='tblock')return L[i];return null;}
/* a field made here, for a sheet: the project's value, or the sheet's own */
function bimTbOwnValue(k,B){
  var f=bimTbHas().f.filter(function(q){return q.k===k;})[0],x=A3D.titleBlock&&A3D.titleBlock.x,T;
  if(!f)return null;
  if(f.sc==='p')return x&&typeof x[k]==='string'?x[k]:'';
  T=bimTbOf(B);return (T&&T.f&&T.f[k])||'';
}

/* ---- drawn ---- */
/* its marks as SVG, millimetres on the paper; screen: the pictures by their address in this page */
function bimTbSvg(n,B,screen,at){var F=bimTbAll();return bimTbFit(bimTbDesign(n),at||bimTbBox(n)).map(function(o){return bimLoShapeSvg(bimTbFilled(o,B,F),B,screen);}).join('');}
/* a text with its fields filled in; one nobody has filled in is left blank */
function bimTbFilled(o,B,F){
  if(o.t!=='text'||o.ov||!bimLvTokens(o.s).length)return o;
  o.s=bimLvSubst(o.s,function(key,dp){
    var E=bimLiveKey(key),q,f;
    if(!E||E[4])return null;
    if(E[0].indexOf('sheet.rev')===0)return (q=bimRvNow(B))?(E[0]==='sheet.rev'?q.no:q.d):'';   /* __acad3dV422: blank until there is one */
    q=bimLiveGet(E[0],null,null,B);f=bimTbField(F,E[0]);
    return q.st==='none'||q.st==='gone'?(f&&f[2]?'':'\u2014'):bimLvFormat(q.v,E[2],dp===undefined?null:dp);
  }).s;
  delete o.bind;delete o.rr;
  return o;
}
function bimTbHtml(n,ox,oy,ctx){
  return '<div'+bimBdsAttr(n,'a3d-tblk'+(bimTbWhole(n)?' whole':''),ctx)+' style="'+bimBdsPos(n,ox,oy)+bimBdsComp(n,ctx)+'"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+n.w+' '+n.h+'" preserveAspectRatio="none">'+
    bimTbSvg(n,ctx.B||null,true,{x:0,y:0,w:n.w,h:n.h})+(ctx.edit&&bimTbWhole(n)?bimTbPress(n):'')+'</svg></div>';
}
/* __acad3dV422: one as large as the page is under the views, and is pressed only on its words, its tables and its lines */
function bimTbWhole(n){var d=n.t==='tblock'&&n.d?bimTbById(n.d):null;return !!d&&d.at==='p';}
function bimTbPress(n){
  return bimTbFit(bimTbDesign(n),{x:0,y:0,w:n.w,h:n.h}).map(function(o){return o.t==='text'||o.t==='revs'?'<rect class="hit" x="'+o.x+'" y="'+o.y+'" width="'+o.w+'" height="'+o.h+'"/>':'';}).join('');
}
function bimTbRoom(objs){var L=[];objs.forEach(function(n){if(bimTbWhole(n))L=L.concat(bimTbTaken(bimTbDesign(n),bimTbBox(n)));});return L;}
/* a design as a small picture, its fields by their names; own: the fields it was made with */
function bimTbPic(d,own,screen){
  var F=bimTbFields(bimLiveKeys(),own),b={x:0,y:0,w:d.w,h:d.h};
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 '+(d.w+2)+' '+(d.h+2)+'"><rect x="-1" y="-1" width="'+(d.w+2)+'" height="'+(d.h+2)+'" fill="#ffffff"/>'+bimTbFit(d,b).map(function(o){
    if(o.t==='text'){o.s=bimTbWords(o.s,F,true);delete o.bind;}
    return bimLoShapeSvg(o,null,screen);
  }).join('')+'</svg>';
}

/* ---- a field's value ---- */
/* what is typed for a field now; B: the sheet */
function bimTbValue(key,B){
  var tb=A3D.titleBlock||{},T=bimTbOf(B),m=/^project\.(client|drawnBy|checkedBy)$/.exec(key);
  if(key==='project.name')return String(tb.project||'');
  if(m)return String(tb[m[1]]||'');
  if(key==='board.name')return B.name||'';
  if(key==='sheet.number')return (T&&T.num)||B.num||'';
  if(key==='sheet.issued')return (T&&T.dt)||bimBdsToday();
  return key.indexOf('tb.')===0?bimTbOwnValue(key.slice(3),B)||'':'';
}
/* a field filled in: one undo step. false when it was that already, or cannot be */
function bimTbPut(key,v,id){
  var f=bimTbField(bimTbAll(),key),B=bimBoardById(id),T=bimTbOf(B),k=key.slice(3),tb;
  if(!f||!f[2]||!B||!T)return false;
  v=bimTbText(v,400);
  if(v===bimTbValue(key,B))return false;
  if(key==='sheet.issued'&&v&&!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;
  pushUndo();
  if(!A3D.titleBlock)A3D.titleBlock={project:'',client:'',drawnBy:'',checkedBy:''};
  tb=A3D.titleBlock;
  if(key==='project.name')tb.project=v;
  else if(key.indexOf('project.')===0)tb[key.slice(8)]=v;
  else if(key==='board.name')B.name=v.slice(0,80)||'Untitled';
  else if(key==='sheet.number'){   /* the sheet's own number, when it can be one: its tab and the list have it too */
    if(bimLyNumberValid(v)===v){B.num=v;delete T.num;}else T.num=v.slice(0,40);
    if(!T.d)T.num=v.slice(0,40);
  }
  else if(key==='sheet.issued'){if(v)T.dt=v;else delete T.dt;}
  else if(f[2]==='p'){tb.x=tb.x&&typeof tb.x==='object'?tb.x:{};if(v)tb.x[k]=v;else delete tb.x[k];}
  else{T.f=T.f||{};if(v)T.f[k]=v;else delete T.f[k];}
  bimTbDrawn();
  return true;
}
/* everything that shows a title block or its words, drawn again */
function bimTbDrawn(){
  savePaper();bimBrdRedraw();bimRenderLayoutTabs();bimPresPanelRefresh();refreshProps();
  try{bimCleanShell();}catch(e){console.warn('[BIM] The left panel could not be redrawn',e);}
}
function bimTbSay(sc){return sc==='p'?'Changes every sheet':'Changes this sheet only';}
/* the texts that can be filled in, each with its first such field, where they stand on the paper */
function bimTbOpen(n){
  var F=bimTbAll(),out=[];
  bimTbFit(bimTbDesign(n),bimTbBox(n)).forEach(function(o){
    var q=o.t==='text'?bimLvTokens(o.s).map(function(t){return bimTbField(F,t.key);}).filter(function(f){return f&&f[2];})[0]:null;
    if(q)out.push({n:o,f:q});
  });
  return out;
}
/* the title block selected: its values are blue, and one with nothing in it shows its name, as Revit's question mark does; on the screen only */
function bimTbMarks(n,B,u){
  if(!B||!B.drawing||B.tbed)return '';
  return bimRvMarks(n,B,u)+bimTbOpen(n).map(function(s){
    var o=s.n,v=bimTbValue(s.f[0],B)||(s.f[0]==='project.name'&&bimProjectLabel()),z=Math.min((o.ro?o.w:o.h)*0.85,(o.fs||8)*0.353);
    return '<rect class="fld" x="'+(o.x-0.4)+'" y="'+(o.y-0.2)+'" width="'+o.w+'" height="'+o.h+'" stroke-width="'+u+'"/>'+
      (v?'':'<text class="fld" x="'+(o.ro===90?-o.y-o.h:o.ro?o.y:o.x)+'" y="'+(o.ro===90?o.x+z:o.ro?z-o.x-o.w:o.y+z)+'" font-size="'+z+'"'+(o.ro?' transform="rotate('+(o.ro===90?-90:90)+')"':'')+'>'+bimEsc(s.f[1])+'</text>');
  }).join('');
}
/* the field at p, for one click: on the value, or on the label just by it */
function bimTbFieldAt(n,p){
  var r=bimRvPick(n,p),L=bimTbOpen(n),h=r?null:bimTbHit(L.map(function(s){return s.n;}),p,2.5);
  return r?r.key:h?L.filter(function(s){return s.n===h;})[0].f[0]:null;
}

/* ---- typed where it stands: a click on a value of the selected title block, or a double click, at p on the paper ---- */
function bimTbFillAt(id,p){
  var W=bimBdeWork(),f=W&&bimBobFind(W.objs,id),n=f&&f.n,L,h,q;
  if(!n)return false;
  if((q=bimRvPick(n,p)))return bimRvFill(id,q.key);   /* __acad3dV422 */
  L=bimTbFit(bimTbDesign(n),bimTbBox(n));h=bimTbHit(L,p);
  if(!h)return false;
  q=bimTbSpots([h]);q=q.filter(function(s){var g=bimTbField(bimTbAll(),s.key);return g&&g[2];})[0]||q[0];
  bimTbFill(id,q.key);   /* or it has said why not */
  return true;
}
function bimTbFill(id,key){
  var W=bimBdeWork(),f=W&&bimBobFind(W.objs,id),n=f&&f.n,S=bimLdrStage(),F=bimTbAll(),fd=bimTbField(F,key),L,spot,B,sheet=A3D_LDR.id;
  if(!n||!S)return false;
  if(key.indexOf('rv:')===0)return bimRvFill(id,key);
  if(!fd||!fd[2]){a3dToast((fd?fd[1]:'That')+' is worked out by the app');return false;}
  L=bimTbSpots(bimTbFit(bimTbDesign(n),bimTbBox(n))).filter(function(s){var g=bimTbField(F,s.key);return g&&g[2];});
  spot=L.filter(function(s){return s.key===key;})[0];
  if(!spot)return false;
  B=bimBoardById(sheet);
  return bimTbAsk({box:spot.n,type:key==='sheet.issued'?'date':'text',v:bimTbValue(key,B),name:fd[1],note:bimTbSay(fd[2]),put:function(v){bimTbPut(key,v,sheet);},
    next:function(go){var next=L[(L.indexOf(spot)+go+L.length)%L.length];if(next!==spot&&A3D_LDR.id===sheet)bimTbFill(id,next.key);}});
}
/* a value typed on the sheet, over o.box: o.v what it is now, o.put(v) keeps it, o.next(1 or -1) after Tab; o.name and o.note under it, and o.acts, [[label, fn]] */
function bimTbAsk(o){
  var S=bimLdrStage(),d=document.createElement('div'),q=A3D_LDR.z*bimLdrK(),i,done=false;
  if(!S)return false;
  if(A3D_LDR.edit)A3D_LDR.edit.end(true);
  d.className='a3d-tb-fill';
  d.innerHTML='<input type="'+o.type+'" maxlength="400" autocomplete="off"><span></span>'+(o.acts?'<div class="a3d-tb-acts">'+o.acts.map(function(a,k){return '<button type="button" data-k="'+k+'">'+bimEsc(a[0])+'</button>';}).join('')+'</div>':'');
  i=d.firstChild;i.value=o.v;i.setAttribute('aria-label',o.name+', '+o.note.toLowerCase());
  d.childNodes[1].textContent=o.name+' \u00b7 '+o.note;
  function end(keep,go){
    var v=i.value;
    if(done)return null;
    done=true;A3D_LDR.edit=null;
    if(d.parentNode)d.parentNode.removeChild(d);
    if(keep)o.put(v);
    if(go)o.next(go);
    return null;
  }
  i.addEventListener('keydown',function(ev){
    ev.stopPropagation();
    if(ev.key==='Escape'){ev.preventDefault();end(false);}
    else if(ev.key==='Enter'){ev.preventDefault();end(true);}
    else if(ev.key==='Tab'){ev.preventDefault();end(true,ev.shiftKey?-1:1);}
  });
  i.addEventListener('blur',function(){end(true);});
  d.addEventListener('pointerdown',function(ev){ev.stopPropagation();});
  if(o.acts)d.lastChild.addEventListener('pointerdown',function(ev){var b=ev.target.closest('button');if(!b)return;ev.preventDefault();ev.stopPropagation();end(true);o.acts[+b.getAttribute('data-k')][1](ev.clientX,ev.clientY);});
  A3D_LDR.edit={end:end,el:i,id:null};
  S.appendChild(d);
  d.style.width=Math.min(Math.max(o.box.w*q+12,o.acts?230:170),S.clientWidth-16)+'px';
  d.style.left=Math.max(8,Math.min(A3D_LDR.x+o.box.x*q-6,S.clientWidth-d.offsetWidth-8))+'px';
  d.style.top=Math.max(8,Math.min(A3D_LDR.y+o.box.y*q-6,S.clientHeight-d.offsetHeight-8))+'px';
  i.focus({preventScroll:true});if(i.type==='text')i.select();
  return true;
}

/* ---- a title block selected on a sheet: its fields, and what can be done with it ---- */
function bimTbUsedOn(n){return bimPresData().boards.filter(function(B){return (B.objs||[]).some(function(q){return q.t==='tblock'&&(n.d?q.d===n.d:!q.d&&q.st===n.st);});});}
function bimTbAct(a,label,title,danger){return '<button type="button" class="a3d-pedit'+(danger?' a3d-tsdel':'')+'" data-tba="'+a+'"'+(title?' title="'+bimEsc(title)+'"':'')+'>'+bimEsc(label)+'</button>';}
/* as Revit has it (docs/work-orders/v419/SPEC.md): which one, and its design. What it says is typed on the sheet; only a board that is not
   drawn on lists it here */
function bimTbPropsHtml(n,W){
  var F=bimTbAll(),g='',u=bimTbUsedOn(n).length,now=n.d&&bimTbById(n.d)?'d:'+n.d:'s:'+n.st,h;
  function some(name,L){return L.length?'<optgroup label="'+name+'">'+L.map(function(q){return '<option value="'+bimEsc(q[0])+'"'+(q[0]===now?' selected':'')+'>'+bimEsc(q[1])+'</option>';}).join('')+'</optgroup>':'';}
  h=bimPropRow('Type','<select data-tbt="'+bimEsc(n.id)+'" title="The title block on this sheet">'+some('In this project',bimTbHas().d.map(function(d){return ['d:'+d.id,d.nm];}))+
    some('In your library',bimLibEntries('tblock').map(function(e){return ['l:'+e.id,e.name];}))+some('To start from',bimTbStarts().map(function(q){return ['s:'+q[0],q[1]];}))+'</select>');
  if(W.B.drawing)return bimPropGroup('Title block',h+'<div class="a3d-pnote">'+bimTbAct('edit','Edit title block','Change its lines, its text and its fields, here on the sheet')+'</div>'+
    '<div class="a3d-pnote">'+(u>1?'Changes the design on '+u+' sheets. ':'')+'To change only what it says, click a blue value on the sheet.</div>');
  bimTbSpots(bimTbDesign(n).objs).forEach(function(s){
    var f=bimTbField(F,s.key);
    if(f&&f[2])g+=bimPropRow(f[1],'<input type="'+(s.key==='sheet.issued'?'date':'text')+'" maxlength="400" data-tbf="'+f[0]+'" title="'+bimTbSay(f[2])+'" value="'+bimEsc(bimTbValue(f[0],W.B))+'">');
  });
  return bimPropGroup('Title block',h+g);
}

/* ---- given to sheets ---- */
/* the sheet's title block becomes this one (a design, or the plain iso or us), in its frame; its own words stay */
function bimTbOnto(objs,pg,d,st,layer){
  var i=-1,b=null,n,p,k;
  objs.forEach(function(q,j){if(q.t==='tblock'&&i<0)i=j;if(q.t==='border')b=q;});
  if(d.at==='p'){if(b){k=objs.indexOf(b);objs.splice(k,1);if(k<i)i--;}}   /* __acad3dV422: a whole page has its own frame, and is under everything; the sheet's comes back with another */
  else if(!b&&i>=0&&bimTbWhole(objs[i])){b={id:bimBobNewId(objs),t:'border',layer:objs[i].layer,x:10,y:10,w:pg.w-20,h:pg.h-20,sw:0.7};objs.push(b);}
  p=bimTbPlace(d,pg,b);
  n={id:i<0?bimBobNewId(objs):objs[i].id,t:'tblock',st:st||'iso',x:p.x,y:p.y,w:p.w,h:p.h,layer:i<0?layer:objs[i].layer};
  if(d.id)n.d=d.id;
  if(i>=0)for(k in {num:1,dt:1,f:1,rv:1})if(objs[i][k]!==undefined)n[k]=objs[i][k];
  if(d.at==='p'){if(i>=0)objs.splice(i,1);objs.unshift(n);}
  else if(i<0)objs.push(n);else objs[i]=n;
  return n;
}
/* one with a design shows its sheet's own number, unless another was typed */
function bimTbFollow(n,B){if(n.d&&n.num===B.num)delete n.num;return n;}
/* a design of the set made of a starter or a library entry; the same one again while nobody has changed it */
function bimTbMake(kind,key){
  var T=bimTbData(),from=kind==='l'?key:'start-'+key,e,src,B,was=T.d.filter(function(d){return d.from===from&&!d.ed;})[0];
  if(was)return was;
  if(kind==='l'){
    e=bimFamilyLibraryGet(key);src=bimTbEntry(e);
    if(!src){a3dToast('That title block is no longer in the library');return null;}
    if(e.imgs)bimBimgFromFile(e.imgs);
    B=bimTbBring(src,e.f,T.f);T.f=T.f.concat(B.add);src.objs=B.objs;src.nm=bimTbText(e.name,60)||src.nm;
  }else src=bimTbStart(key);
  if(!src)return null;
  T.d.push(src={id:bimTbNewId(T.d,'tb','id'),nm:src.nm,w:src.w,h:src.h,at:src.at,objs:src.objs,from:from});
  return src;
}
function bimTbSheets(){return bimPresData().boards.filter(function(B){return B.drawing&&bimPgBoardPage(B);});}
/* spec: d:tb1 of the set, s:side to start from, l:fam-... of the library. all: every drawing sheet, and those made later */
function bimTbUse(spec,all){
  var k=spec.charAt(0),key=spec.slice(2),plain=k==='s'&&(key==='iso'||key==='us'),here=A3D_CLB.open?bimBoardById(A3D_CLB.cid):null,L=all?bimTbSheets():here&&bimPgBoardPage(here)?[here]:[],d,ly=(bimLayerById(A3D.activeLayer)||bimLayerZero()).id,T;
  if(here&&!all&&bimPxIs(here)){a3dToast('A title block is a sheet\'s own, with its number: put it on the sheets');return false;}   /* __acad3dV423 */
  if(!L.length){a3dToast('Open a sheet first');return false;}
  pushUndo();
  d=k==='d'?bimTbById(key):plain?bimTbStart(key):bimTbMake(k,key);
  if(!d)return false;
  L.forEach(function(B){B.objs=B.objs||[];bimTbFollow(bimTbOnto(B.objs,bimPgBoardPage(B),d,plain?key:'iso',ly),B);});
  if(all){T=bimTbData();if(d.id)T.def=d.id;else if(key==='us')T.def='us';else delete T.def;}
  bimBdeSelect([]);bimTbDrawn();
  a3dToast(d.nm+(all?' is on '+(L.length===1?'the sheet':'all '+L.length+' sheets')+', and new sheets get it':' is on this sheet')+'. Click it, then a blue value, to fill it in');
  return true;
}
/* a sheet just made gets the set's title block */
function bimTbFirst(objs,pg,num){
  var def=bimTbHas().def,d=def==='us'?bimTbStart('us'):def&&bimTbById(def);
  if(d&&pg)bimTbFollow(bimTbOnto(objs,pg,d,def==='us'?'us':'iso'),{num:num});
}
export {
  bimTbAct, bimTbAll, bimTbAsk, bimTbBox, bimTbById, bimTbData, bimTbDesign, bimTbDrawn, bimTbFieldAt,
  bimTbFill, bimTbFillAt, bimTbFilled, bimTbFirst, bimTbFollow, bimTbHas, bimTbHtml, bimTbMake, bimTbMarks,
  bimTbOf, bimTbOnto, bimTbOwnValue, bimTbPic, bimTbPropsHtml, bimTbPut, bimTbRoom, bimTbSay, bimTbSheets,
  bimTbSvg, bimTbUse, bimTbUsedOn, bimTbWhole
};
