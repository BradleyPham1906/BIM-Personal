import { a3dToast } from '../core/app-util.js';
import { pushUndo } from '../drawing/plan-mode-sketch.js';
import { bimSunNow } from '../site/sun-position.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimUsageCommand } from '../properties/usages.js';
import { bimAnalyzeDesign, bimDesignRec } from '../analysis/design-study.js';
import { bimAnalyzeCommandTab, bimAnzAct, bimSaGoto } from '../analysis/analyze-tab.js';
import { bimClbRefresh } from '../site-analysis/climate-board.js';
import { bimZnProperty } from '../site-analysis/zoning-envelope.js';
import { bimSaAct } from '../site-analysis/panel.js';
import { bimBldWait } from '../bim/bim-model.js';
import { bimStuNoZone } from '../map/site-setup.js';
import { A3D_REV, saveSoon } from '../core/objects-save.js';
import { bimSlideshowStart } from './present.js';
import { bimBoardById } from './boards.js';
import { bimFigEntry, bimFigSrc } from './board-figures.js';
import { bimDfNeeds, bimDfViews } from './design-figures.js';
import { A3D_DVP, bimDvBox, bimDvStudy, bimDvStudyValid, bimDvTime } from './design-views.js';
import { bimDbFig, bimDbWhy } from './design-boards.js';
import { bimRptFill, bimRptGet, bimRptHas, bimRptNew } from './report-build.js';
import { bimPresOpenPage, bimPresPanelRefresh } from './presentation-panel.js';
import { bimPbMenu } from '../ui/path-bar.js';

/* design-present.js -- V367 C-14 (docs/work-orders/v367/SPEC.md): PRESENTDESIGN. One press makes the report of the design, or
   fills the one there, brings the sun's results up to date, draws the pictures one at a time and starts the slide show at the
   first DA sheet. What is still missing is said in the Presentation panel, each thing with the button that gets it. */
var A3D_PRD={busy:'',rev:-1,needs:[],ready:{}};
function bimPrdNarrow(){return window.innerWidth<760;}
/* the report's figures: [{id: 'DA-01', board, F: the placed figure}] */
function bimPrdFigs(){
  var R=bimRptGet(),out=[];
  if(R)R.boards.forEach(function(id){
    var B=bimBoardById(id);
    (B&&B.figs||[]).forEach(function(F){if(F.f!=='text')out.push({id:R.entries[id]||id,board:id,F:F});});
  });
  return out;
}
/* what gets a figure that has nothing to show: [words, action] */
function bimPrdSay(f){
  var W=bimDbWhy(f),E=bimFigEntry(f);
  if(/^mdl\./.test(f))return W?[W.say,W.act]:['',''];
  if(/^lb\./.test(f))return ['Run Ladybug','analyses'];
  if(/^int\./.test(f))return ['Add a programme',''];
  if(E&&E.kind==='climate')return ['Get climate and risk','climget'];
  if(E&&E.kind==='zoning')return bimZnProperty()?['Enter zoning','zoning']:['Draw the property line',''];
  return ['Get access and people','accget'];
}
/* what the report waits for (WO-05), worked out once for each state of the model */
function bimPrdNeeds(){
  var ctx,by={},L=[],act={};
  if(!bimRptHas())return [];
  if(A3D_PRD.rev===A3D_REV)return A3D_PRD.needs;
  ctx={edit:false,narrow:false,caps:{},no:0};
  bimPrdFigs().forEach(function(q){
    var ok=/^mdl\./.test(q.F.f)?!bimDbWhy(q.F.f):!!bimFigSrc(ctx,q.F.f,q.F.o||null),s=ok?['','']:bimPrdSay(q.F.f);
    if(!by[q.id]){by[q.id]={id:q.id,figs:[]};L.push(by[q.id]);}
    by[q.id].figs.push({ok:ok,say:s[0]});act['$'+s[0]]=s[1];
  });
  A3D_PRD.ready={};
  L.forEach(function(s){A3D_PRD.ready[s.id]=s.figs.some(function(f){return f.ok;});});
  A3D_PRD.needs=bimDfNeeds(L).map(function(n){return {say:n.say,act:act['$'+n.say],sheets:n.sheets};});
  A3D_PRD.rev=A3D_REV;
  return A3D_PRD.needs;
}
function bimPrdNeedsText(N){return N.map(function(n){return n.say+': '+n.sheets.join(', ');}).join('; ');}
/* __acad3dV389: the page the presentation opens on: the first design sheet with something to show, else the first design sheet, else the
   first page. boards: the pages in order, ent: their sheet names, ready: by sheet name. Pure. */
function bimPrdFirst(boards,ent,ready){
  var D=boards.filter(function(id){return /^DA-/.test(ent[id]||'');});
  return D.filter(function(id){return !!ready[ent[id]];})[0]||D[0]||boards[0];
}
/* the report's pictures drawn ahead, one a turn, so the page answers between them */
function bimPrdWarm(){
  return new Promise(function(done){
    var n=0;
    function turn(){
      var nar=bimPrdNarrow(),L=bimPrdFigs().filter(function(q){return /^mdl\.(axo|shadow|elev|street|options)$/.test(q.F.f);});
      A3D_DVP.left=1;A3D_DVP.waits=false;
      try{L.forEach(function(q){bimDbFig(q.F.f,q.F.o||null,nar);});}
      catch(e){console.warn('[BIM] The report\'s pictures could not be drawn ahead',e);A3D_DVP.waits=false;}
      finally{A3D_DVP.left=null;}
      if(A3D_DVP.waits&&++n<60)setTimeout(turn,0);else done(n);
    }
    turn();
  });
}
/* quiet (V399): the sheets made, and the first opened in place of the slide show */
function bimPresentDesign(quiet){
  if(A3D_PRD.busy)return Promise.resolve({error:'busy'});
  if(!bimDfViews(bimDvBox()).length){a3dToast('Present design: draw a mass or make a building first');return Promise.resolve({error:'none'});}
  function step(t){A3D_PRD.busy=t;bimPresPanelRefresh();}
  step('Preparing the sheets ...');
  a3dToast('Preparing the sheets ...');
  function done(r){A3D_PRD.busy='';A3D_PRD.rev=-1;bimPresPanelRefresh();return r;}
  return Promise.resolve(bimBldWait()).then(function(){
    var s=bimDesignRec('sun'),e=bimDesignRec('solar');
    if(bimRptHas())bimRptFill(true);else bimRptNew({da:true});
    if((bimSunNow(true).missing&&!bimStuNoZone())||(s&&e&&!s.why&&!e.why))return null;
    step('Analyzing the design ...');
    return bimAnalyzeDesign(true).then(null,function(x){console.warn('[BIM] Present design: the analysis',x);return null;});
  }).then(function(){step('Drawing the pictures ...');return bimPrdWarm();}).then(function(){
    var R=bimRptGet(),first,N;
    A3D_PRD.rev=-1;N=bimPrdNeeds();
    first=bimPrdFirst(R.boards.filter(function(id){return !!bimBoardById(id);}),R.entries,A3D_PRD.ready);
    done();
    if(quiet===true){bimPresOpenPage(first);return {first:first,needs:N};}
    if(!bimSlideshowStart(first))return {error:'show'};
    if(N.length)a3dToast('Still missing: '+bimPrdNeedsText(N)+'. The buttons are in Presentation');
    return {first:first,needs:N};
  }).then(null,function(x){console.warn('[BIM] Present design',x);a3dToast('The design could not be presented: see the console');return done({error:'failed'});});
}
/* a need's button */
function bimPrdGet(act){
  var r;
  if(act==='climget'||act==='accget')r=bimSaAct(act);
  else if(act==='zoning'){bimAnalyzeCommandTab();bimSaGoto('legal');}
  else if(act==='analyses')bimAnalyzeCommandTab();
  else if(act==='location')bimAnzAct('open:Location');
  else if(act==='usage')bimUsageCommand();
  else if(act==='options')bimPbMenu();
  Promise.resolve(r).then(function(){bimPresPanelRefresh();},function(e){console.warn('[BIM] Present design',e);});
  return true;
}
/* the shadow study's day (k 'date') or one of its times (k 0 to 2), one undo step */
function bimPrdStudySet(k,v){
  var R=bimRptGet(),s=bimDvStudy(),n;
  if(!R)return false;
  n={date:s.date,times:s.times.slice()};
  if(k==='date')n.date=v;else n.times[+k]=bimDvTime(v);
  if(!bimDvStudyValid(n)||!bimDvStudyValid(n).date){a3dToast('Type a day and a time such as 09:00');bimPresPanelRefresh();return false;}
  pushUndo();R.study=n;saveSoon();
  bimPresPanelRefresh();bimClbRefresh();
  return true;
}
/* ---- the Presentation panel ---- */
function bimPrdPanelHtml(){
  var h='<div class="a3d-prpbar"><button type="button" class="a3d-prpbtn pri" data-prpact="design"'+(A3D_PRD.busy?' disabled':'')+
      ' title="Make the design\'s sheets from the model, or bring them up to date, and show them full screen">'+(A3D_PRD.busy?bimEsc(A3D_PRD.busy):'Present design')+'</button></div>',R=bimRptGet(),S,N;
  if(!R||A3D_PRD.busy)return h;
  N=bimPrdNeeds();
  if(N.length)h+='<div class="a3d-prpempty a3d-prpneed">Still missing'+N.map(function(n){
    var b=bimEsc(n.say);
    return '<div>'+(n.act?'<button type="button" class="a3d-prpbtn" data-prpact="get:'+n.act+'">'+b+'</button>':'<b>'+b+'</b>')+' <span>'+bimEsc(n.sheets.join(', '))+'</span></div>';
  }).join('')+'</div>';
  if(bimPrdFigs().some(function(q){return q.F.f==='mdl.shadow';})){
    S=bimDvStudy();
    h+='<div class="a3d-prpempty a3d-prpstudy"><label>Shadows on <input type="date" data-prdstudy="date" value="'+bimEsc(S.date)+'"></label><span>at '+S.times.map(function(t,i){
      return '<input type="time" data-prdstudy="'+i+'" value="'+bimEsc(t)+'" aria-label="Shadow time '+(i+1)+'">';}).join(' ')+'</span></div>';
  }
  return h;
}
export { bimPrdGet, bimPrdNeeds, bimPrdPanelHtml, bimPrdStudySet, bimPresentDesign };
