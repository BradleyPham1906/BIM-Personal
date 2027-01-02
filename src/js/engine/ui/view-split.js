import { el } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { A3D_CLB } from '../site-analysis/climate-board.js';
import { SCHEDULE_DEFS, refreshSchedule } from '../structure/analysis-properties.js';
import { bimSheetOnScreen, bimShowModel } from '../sheets/present.js';
import { bimLayoutNew } from '../sheets/layout-tabs.js';
import { bimLoGo } from '../sheets/layout-open.js';
import { bimBrdRec } from '../sheets/board-figures.js';
import { bimMkRowGo } from '../sheets/page-markup-run.js';
import { refreshBrowser } from '../sheets/presentation-panel.js';
import { bimViewCur, bimViewGo } from './view-tabs.js';

/* __acad3dV349e: split view and page tabs. The owner, 2026-12-06, the reference studio's frame:
   - Split (W10): a sister app's view shares the drawing area with the project model, the model on the left half, the
     app on the right, each working; "Split" in the views row turns it on and off, and the model view ends it.
   - Page tabs (W12): under the drawing, beside the layout tabs, Model, Sheets, Schedules and Takeoff, each the
     same project in another kind of view: the model, its sheets, its schedules and Quantities.
   docs/research/research-studio-ui.md, rows W10 and W12. */

var A3D_SPLIT={on:false,ro:null};
/* the page tabs: id, name, title */
var BIM_PAGE_TABS=[
  {id:'model',name:'Model',title:'The project model'},
  {id:'sheets',name:'Sheets',title:'The project\'s sheets'},
  {id:'schedules',name:'Schedules',title:'The project\'s schedules'},
  {id:'takeoff',name:'Takeoff',title:'Quantities: the takeoff of the project'}
];

/* ---- pure (tests/unit/view-split.test.mjs) ---- */
/* the page tab that is on: from the view on screen, whether a sheet is on screen, and whether a schedule is open */
function bimPageTabOf(view,onSheet,onSched){
  if(view==='quantities')return 'takeoff';
  if(view!=='own')return '';
  if(onSheet)return 'sheets';
  if(onSched)return 'schedules';
  return 'model';
}
function bimPageTabsHtml(cur){
  return BIM_PAGE_TABS.map(function(t){
    return '<button type="button" class="a3d-pt'+(t.id===cur?' on':'')+'" role="tab" aria-selected="'+(t.id===cur)+'" data-pt="'+t.id+'" title="'+t.title+'">'+t.name+'</button>';
  }).join('');
}
/* the views row's Split switch: only beside another app's view; the model alone has nothing to split with */
function bimSplitBtnHtml(view,on){
  if(!view||view==='own')return '';
  return '<button type="button" class="a3d-vt a3d-vt-split'+(on?' on':'')+'" aria-pressed="'+!!on+'" data-ribview="split" '+
    'title="'+(on?'One view again':'The project model beside this view')+'">Split</button>';
}
/* the right margin that leaves the model half of the drawing area: half of what it has in all */
function bimSplitMargin(width,margin){return Math.max(0,Math.round(((width||0)+(margin||0))/2));}

/* ---- live: split ---- */
function bimSplitVp(){var c=document.getElementById('a3d-canvas');return c&&c.parentElement;}
function bimSplitFit(){
  var vp=bimSplitVp(),m;
  if(!vp)return false;
  if(!A3D_SPLIT.on){document.documentElement.style.removeProperty('--a3d-split-m');return false;}
  m=parseFloat(document.documentElement.style.getPropertyValue('--a3d-split-m'))||0;
  document.documentElement.style.setProperty('--a3d-split-m',bimSplitMargin(vp.getBoundingClientRect().width,m)+'px');
  return true;
}
function bimSplitSet(on){
  var vp=bimSplitVp();
  on=!!on;
  if(on&&bimViewCur()==='own'){a3dToast('Open another view first: Split puts it beside the project model');return false;}
  if(on===A3D_SPLIT.on)return on;
  A3D_SPLIT.on=on;
  if(on)bimSplitFit();else document.documentElement.style.removeProperty('--a3d-split-m');
  document.body.classList.toggle('a3d-split',on);
  if(on&&!A3D_SPLIT.ro&&vp&&vp.parentElement&&window.ResizeObserver){
    A3D_SPLIT.ro=new ResizeObserver(function(){if(A3D_SPLIT.on)bimSplitFit();});A3D_SPLIT.ro.observe(vp.parentElement);A3D_SPLIT.ro.observe(vp);   /* __acad3dV411: a panel beside the drawing takes from it, not from what they stand in */
  }
  return on;
}
function bimSplitToggle(){return bimSplitSet(!A3D_SPLIT.on);}
/* the views row is drawn: the model alone ends a split; the row gets its switch */
function bimSplitRow(view){
  if(A3D_SPLIT.on&&view==='own')bimSplitSet(false);
  return bimSplitBtnHtml(view,A3D_SPLIT.on);
}

/* ---- live: page tabs ---- */
function bimPageTabCur(){
  return bimPageTabOf(bimViewCur(),bimSheetOnScreen()||!!A3D_CLB.open,!!(el.schedwrap&&el.schedwrap.classList.contains('open')));
}
function bimPageTabsDraw(){
  var lt=document.getElementById('a3d-laytabs'),box=document.getElementById('a3d-pagetabs'),h,sc;
  if(!lt)return false;
  if(!box){
    box=document.createElement('span');box.id='a3d-pagetabs';box.className='a3d-pagetabs';box.setAttribute('role','tablist');box.setAttribute('aria-label','Pages');
    lt.parentNode.insertBefore(box,lt);
    box.addEventListener('click',function(ev){var b=ev.target&&ev.target.closest&&ev.target.closest('[data-pt]');if(b)bimPageTabGo(b.getAttribute('data-pt'));});
    sc=document.getElementById('a3d-schedclose');
    if(sc)sc.addEventListener('click',function(){setTimeout(bimPageTabsDraw,0);});
  }
  h=bimPageTabsHtml(bimPageTabCur());
  if(box.innerHTML!==h)box.innerHTML=h;
  return true;
}
/* the model first, then (after its view is back) what the tab opens in it */
function bimPageTabOwn(run){
  if(bimViewCur()==='own'){run();bimPageTabsDraw();return;}
  bimViewGo('own');
  setTimeout(function(){run();bimPageTabsDraw();},250);
}
function bimPageTabGo(id){
  if(id==='takeoff'){bimViewGo('quantities');return true;}
  if(id==='markup'){bimPageTabOwn(function(){   /* __acad3dV426: the tools that mark up a sheet, on the one on screen or the first */
    var B=bimBrdRec();
    if(!(B&&B.drawing)&&!bimLoGo())bimLayoutNew();
    setTimeout(function(){bimMkRowGo(true);},60);
  });return true;}
  if(id==='model'){bimPageTabOwn(function(){if(el.schedwrap)el.schedwrap.classList.remove('open');if(bimSheetOnScreen()||A3D_CLB.open)bimShowModel();});return true;}
  if(id==='sheets'){bimPageTabOwn(function(){
    if(!bimLoGo())bimLayoutNew();   /* __acad3dV390 */
  });return true;}
  if(id==='schedules'){bimPageTabOwn(function(){
    var k=Object.keys(SCHEDULE_DEFS)[0];
    if(bimSheetOnScreen()||A3D_CLB.open)bimShowModel();
    if(el.schedcat&&k)el.schedcat.value=k;
    if(el.schedwrap)el.schedwrap.classList.add('open');
    if(el.schedtitle&&SCHEDULE_DEFS[k])el.schedtitle.textContent=SCHEDULE_DEFS[k].label;
    refreshSchedule();refreshBrowser();
  });return true;}
  return false;
}
export { A3D_SPLIT, bimPageTabGo, bimPageTabsDraw, bimSplitFit, bimSplitRow, bimSplitToggle };
