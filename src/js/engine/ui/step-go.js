import { A3D } from '../core/state.js';
import { bimRightDesktop } from '../history/branches-merge.js';
import { A3D_CLB, bimClbClose } from '../site-analysis/climate-board.js';
import { bimCdSee } from '../map/clear-drawing.js';
import { paint } from '../map/terrain-3d.js';
import { bimShellOverlay } from '../assets/library-drag.js';
import { bimShellDockW, bimShellSetTab } from './tool-palette.js';
import { bimActivateView } from '../views/saved-views.js';
import { bimSheetOnScreen, bimShowModel } from '../sheets/present.js';
import { bimPresSeq } from '../sheets/boards.js';
import { bimPresOpenPage } from '../sheets/presentation-panel.js';
import { bimViewCur } from './view-tabs.js';
import { bimCsClean } from './clean-screen.js';

/* step-go.js -- V389 (docs/work-orders/v389/SPEC.md): a step of the path goes to where its work is. Present shows the pages at the left
   and opens the first; Analyze shows its panel; Site, Mass and Building go back to the model, with the panel there was. A panel a person
   shut is lent to the step and shut again after it. And a design just made is seen in 3D. */
var BIM_SG_TAB={analyze:'analyze',present:'presentation'};
var A3D_SG={was:null,busy:false};

/* ---- pure (tests/unit/step-go.test.mjs) ----
   what a press of a step does. s: {step, tab: the panel's tab, shut: the panel is shut, was: {tab, shut} before a step lent one, or null,
   paper: a page is on the screen, pages: how many there are}; {model, tab, shut (null: as it is), was, page} */
function bimSgPlan(s){
  var t=BIM_SG_TAB[s.step]||'',o={model:false,tab:'',shut:null,was:s.was||null,page:false};
  if(t){
    if(!o.was)o.was={tab:s.tab,shut:!!s.shut};
    if(s.tab!==t||s.shut)o.tab=t;
    if(s.step==='present')o.page=!s.paper&&s.pages>0;
    else o.model=!!s.paper;
    return o;
  }
  o.model=!!s.paper;
  if(o.was){
    if((s.tab==='analyze'||s.tab==='presentation')&&o.was.tab!==s.tab)o.tab=o.was.tab;   /* a panel chosen since is left alone */
    if(o.was.shut||s.shut)o.shut=true;   /* shut meanwhile stays shut */
    o.was=null;
  }
  return o;
}
/* ---- live ---- */
function bimSgPaper(){return !!A3D_CLB.open||bimSheetOnScreen();}
function bimSgModel(){
  if(A3D_CLB.open)bimClbClose();
  if(bimSheetOnScreen())bimShowModel();
}
function bimSgBusy(){return A3D_SG.busy;}
function bimSgGo(id){
  if(['site','mass','building','analyze','present'].indexOf(id)<0)return false;   /* the options and the numbers go nowhere */
  var sh=document.getElementById('a3d-shell'),desk=bimRightDesktop()&&!bimShellOverlay(),p,Q;
  if(!sh||!bimCsClean()||bimViewCur()!=='own')return false;
  if(!desk){if(!BIM_SG_TAB[id]&&bimSgPaper())bimSgModel();return true;}
  Q=bimPresSeq();
  p=bimSgPlan({step:id,tab:sh.getAttribute('data-tab'),shut:sh.classList.contains('collapsed'),was:A3D_SG.was,paper:bimSgPaper(),pages:Q.length});
  A3D_SG.was=p.was;A3D_SG.busy=true;
  try{
    if(p.model)bimSgModel();
    if(p.tab)bimShellSetTab(p.tab);
    if(p.shut){sh.classList.add('collapsed');bimShellDockW();}
    if(p.page)bimPresOpenPage(Q[0].id);
  }finally{A3D_SG.busy=false;}
  return true;
}
/* a design just made (its ids), seen in 3D and whole: a plan of it is one flat shape */
function bimSgShow3d(ids){
  if(!A3D.flat||A3D.sk||bimSgPaper()||!bimActivateView('3d',null,{anim:false}))return false;
  bimCdSee(ids);paint();
  return true;
}
export { bimSgBusy, bimSgGo, bimSgModel, bimSgPaper, bimSgShow3d };
