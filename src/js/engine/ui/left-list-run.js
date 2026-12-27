import { A3D, el } from '../core/state.js';
import { bimEsc } from '../layers/layer-manager.js';
import { A3D_CLB } from '../site-analysis/climate-board.js';
import { VIEWS } from '../editing/modify-toolbox.js';
import { bimCleanShell } from '../assets/library-drag.js';
import { SCHEDULE_DEFS, bimScheduleKeys } from '../structure/analysis-properties.js';
import { bimLibEntries } from '../assets/family-library.js';
import { A3D_VIEW, bimActivateView, bimSaveCurrentView } from '../views/saved-views.js';
import { bimStForce, bimStHtml } from '../bim/storeys-run.js';
import { bimSheetLabel } from '../sheets/sheets.js';
import { bimOpenNewSheetDlg } from '../sheets/viewports.js';
import { A3D_BROWSER_OPEN } from './project-browser.js';
import { bimLlSeek, bimLlTree } from './left-list.js';
import { bimLtMenuOpen } from '../sheets/layout-tabs.js';
import { bimLyLabel } from '../sheets/layouts.js';
import { bimPresData } from '../sheets/boards.js';
import { bimClbWhich } from '../sheets/board-figures.js';
import { refreshBrowser } from '../sheets/presentation-panel.js';
import { bimViewById, bimViewCur, bimViewsFor } from './view-tabs.js';
import { A3D_CS, bimCsClean, bimCsRun } from './clean-screen.js';

/* left-list-run.js -- V406: the left panel of the clean screen. Its rail has names, its five panels have one head, and the Project panel is one list
   (ui/left-list.js). The full screen keeps the browser it had (sheets/presentation-panel.js). A press on a row is answered where it was, in
   ui/build-ui.js, by the same data- names; the storeys are drawn by bim/storeys-run.js under this list's head. */
var BIM_LL_TABS={browser:'Project',layers:'Layers',assets:'Library',analyze:'Analyze',presentation:'Present'};
var BIM_LL_RAIL=['browser','layers','assets','analyze','presentation'],BIM_LL_WAS=['layers','presentation','browser','assets','analyze'];
var BIM_LL_CAR='<svg class="a3d-ll-car" viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg>';
var BIM_LL_ADD={view:'Save this view',sheet:'New sheet',family:'Add a family',storey:'Add storeys'};
var BIM_LL_NONE={sheets:'No sheets yet',families:'No families yet',views:'',schedules:''};
var A3D_LL={asked:false};
function bimLlOn(){return A3D_CS.ready&&bimCsClean();}
function bimLlQ(){return String(A3D.browserFilter||'').trim().toLowerCase();}
function bimLlOpen(id){return !!bimLlQ()||!!A3D_BROWSER_OPEN[id];}
/* one head: its name opens and shuts it, extra stands before its Add */
function bimLlHead(id,name,count,extra){
  var o=bimLlOpen(id);
  return '<div class="a3d-ll-hd" data-llh="'+id+'"><button type="button" class="a3d-ll-nm" data-a3dbgrp="'+id+'" aria-expanded="'+o+'">'+BIM_LL_CAR+'<b>'+bimEsc(name)+'</b><span class="a3d-bcount">'+count+'</span></button>'+(extra||'')+'</div>';
}
/* what the list holds: each thing with how its row is pressed, whether it is the one open, a note beside it, what takes it away */
function bimLlData(){
  var cur=bimViewCur(),own=cur==='own',V=[],S=[],F,lays=bimPresData().boards.filter(function(b){return b.drawing;}),paper=!!(el.sheetview&&el.sheetview.classList.contains('open'));
  V.push({id:'own',name:'Project model',at:'data-lladd="model"',on:own&&A3D_VIEW.kind==='3d'&&!A3D.activeViewId&&!paper&&!A3D_CLB.open,t:'The model in 3D'});
  A3D.views.forEach(function(v){V.push({id:'v:'+v.id,name:v.name,at:'data-a3dbviewgo="'+bimEsc(v.id)+'"',on:own&&A3D.activeViewId===v.id,note:v.section?'Section':v.flat?'2D':'',del:'data-a3dbviewdel="'+bimEsc(v.id)+'"',t:'Open this view'});});
  ['front','back','left','right'].forEach(function(k){V.push({id:'e:'+k,name:VIEWS[k].label,at:'data-a3dbviewpreset="'+k+'"',on:own&&A3D_VIEW.kind==='elev'&&A3D_VIEW.id===k});});
  bimViewsFor(null).forEach(function(id){var v=bimViewById(id);if(id!=='own')V.push({id:id,name:v.name,at:'data-a3dbvw="'+id+'"',on:id===cur,t:'Open '+v.name});});
  lays.forEach(function(b){S.push({id:b.id,name:bimLyLabel(b.num,b.name),at:'data-a3dbsheetgo="'+bimEsc(b.id)+'"',on:bimClbWhich()===b.id&&A3D_CLB.open});});
  A3D.sheets.forEach(function(s){S.push({id:s.id,name:bimSheetLabel(s),at:'data-a3dbsheetgo="'+bimEsc(s.id)+'"',on:A3D.activeSheetId===s.id&&paper,del:'data-a3dbsheetdel="'+bimEsc(s.id)+'"'});});
  F=bimLibEntries('model').map(function(f){return {id:f.id,name:f.name,cat:String(f.category||''),at:'data-a3dbfam="'+bimEsc(f.id)+'"',note:f.category||'',del:'data-a3dbfamdel="'+bimEsc(f.id)+'"',t:'Press, then press where it goes'};})
    .sort(function(a,b){return a.cat.localeCompare(b.cat)||String(a.name).localeCompare(String(b.name));});
  return {views:V,sheets:S,families:F,schedules:bimScheduleKeys().filter(function(k){return SCHEDULE_DEFS[k];}).map(function(k){
    return {id:k,name:SCHEDULE_DEFS[k].label,at:'data-a3dbsched="'+k+'"',on:!!(el.schedcat&&el.schedcat.value===k&&el.schedwrap&&el.schedwrap.classList.contains('open')),n:function(){try{return SCHEDULE_DEFS[k].build().length;}catch(e){return '';}}};})};
}
function bimLlHtml(){
  var d=bimLlData(),by={},open={},q=bimLlQ(),R;
  ['views','sheets','schedules','families'].forEach(function(k){open[k]=bimLlOpen(k);d[k].forEach(function(x){by[k+':'+x.id]=x;});});
  R=bimLlSeek(bimLlTree(d,open).filter(function(r){return r.id!=='storeys'||r.depth;}),q);   /* the storeys are drawn by their own panel */
  return R.map(function(r){
    var x,n;
    if(!r.depth)return bimLlHead(r.id,r.name,r.count,r.add?'<button type="button" class="a3d-ll-add" data-lladd="'+r.add+'" title="'+BIM_LL_ADD[r.add]+'" aria-label="'+BIM_LL_ADD[r.add]+'"'+(r.add==='family'?' aria-haspopup="menu"':'')+'>+</button>':'')+
      (r.open&&!r.count&&BIM_LL_NONE[r.id]?'<div class="a3d-ll-none">'+BIM_LL_NONE[r.id]+'</div>':'');
    x=by[r.kind+':'+r.id];n=x.n?x.n():x.note||'';
    return '<div class="a3d-ll-row'+(x.on?' on':'')+'"><button type="button" class="a3d-ll-go" '+x.at+(x.on?' aria-current="true"':'')+(x.t?' title="'+bimEsc(x.t)+'"':'')+'><span class="a3d-bname">'+bimEsc(r.name)+'</span>'+
      (n!==''?'<small>'+bimEsc(n)+'</small>':'')+'</button>'+(x.del?'<button type="button" class="a3d-bdel" '+x.del+' title="Take it away" aria-label="Take '+bimEsc(r.name)+' away">\u00d7</button>':'')+'</div>';
  }).join('');
}
/* what a button in the list is, to find it again after a new drawing */
function bimLlKeyOf(b){var i,a;if(!b)return '';for(i=0;i<b.attributes.length;i++){a=b.attributes[i];if(/^data-(a3db|lladd)/.test(a.name))return '['+a.name+'="'+a.value.replace(/["\\]/g,'\\$&')+'"]';}return '';}
function bimLlDraw(){
  var b=el.browser,h=bimLlHtml(),k='',f;
  if(!h&&bimLlQ())h='<div class="a3d-ll-none" role="status">'+(bimStHtml()?'':'Nothing in the project by that name')+'</div>';
  if(!b||b._ll===h)return;
  f=document.activeElement;if(f&&b.contains(f))k=bimLlKeyOf(f);
  b._ll=h;b.innerHTML=h;
  f=k&&b.querySelector(k);if(f)f.focus({preventScroll:true});
}
/* an Add pressed, or Project model */
function bimLlPress(k,b){
  var r;
  if(k==='model'){if(bimViewCur()!=='own'||A3D_CLB.open)bimCsRun('view:own',true);if(A3D_VIEW.kind!=='3d'||A3D.activeViewId)bimActivateView('3d');setTimeout(refreshBrowser,300);}
  else if(k==='view')bimSaveCurrentView();
  else if(k==='sheet')bimOpenNewSheetDlg();
  else if(k==='family'){r=b.getBoundingClientRect();bimLtMenuOpen(r.right-200,r.bottom+4,[['From what is selected','save'],['Import a model (OBJ, STL, SketchUp)','import']],function(x){(x==='save'?document.getElementById('a3d-famsave'):document.getElementById('a3d-famimport')).click();});}
}
/* the rail in the order of its names, the search over the whole list; the full screen has them as they stood */
function bimLlMode(){
  var on=bimLlOn(),rail=document.getElementById('a3d-rail'),q=document.querySelector('.a3d-bsearch'),st=document.getElementById('a3d-storeys'),at;
  if(rail&&(at=rail.querySelector('.a3d-railbtn[data-tab="bimcraft"]')))(on?BIM_LL_RAIL:BIM_LL_WAS).forEach(function(t){var b=rail.querySelector('.a3d-railbtn[data-tab="'+t+'"]');if(b)rail.insertBefore(b,at);});
  if(q&&st&&el.browser)st.parentNode.insertBefore(q,on?st:el.browser);
  if(q){q=q.querySelector('input');q.placeholder=on?'Search the project':'Search';q.setAttribute('aria-label','Search the project');}
  if(el.browser)el.browser._ll='';
  if(!A3D_LL.asked){A3D_LL.asked=true;A3D_BROWSER_OPEN.storeys=true;}
  refreshBrowser();bimStForce();bimCleanShell();
}
function bimLlTitle(tab){return BIM_LL_TABS[tab]||'Project';}
export { bimLlDraw, bimLlHead, bimLlMode, bimLlOn, bimLlOpen, bimLlPress, bimLlQ, bimLlTitle };
