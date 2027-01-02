import { A3D, el } from '../core/state.js';
import { objById } from '../core/app-util.js';
import { camVecs, meshOf, mkBoxP } from '../core/mesh-primitives.js';
import { UNDO_STACK } from '../drawing/plan-mode-sketch.js';
import { bimGetActiveLevel } from '../bim/levels-walls-floors.js';
import { bimHubCanonical, bimHubHash } from '../history/hub-files.js';
import {
  A3D_HSY, bimHubApply, bimHubChoose, bimHubClose, bimHubFix, bimHubOpen, bimHubPull, bimHubPush,
  bimHubResolved, bimHubSet, bimHubState
} from '../history/hub-sync.js';
import {
  bimShrAcl, bimShrCheck, bimShrClose, bimShrGrant, bimShrLog, bimShrOpen, bimShrRemove
} from '../history/hub-share.js';
import { bimPolyArea } from '../bim/rooms.js';
import { bimIntBubbleFig, bimIntBuilding, bimIntReport } from '../bim/interiors-model.js';
import { bimClrDoorCheck, bimClrRoomCheck, bimClrScene } from '../bim/interiors-clearance-model.js';
import {
  A3D_ISO, bimIsoRun, bimIsoScene, bimIsoSetEye, bimIsoStart, bimIsoStop
} from '../bim/interiors-views-model.js';
import {
  A3D_FOP, bimFopAdd, bimFopApply, bimFopCheck, bimFopClose, bimFopOpen, bimFopPath, bimFopRegularise
} from '../bim/facade-openings-ui.js';
import {
  bimPfmAdd, bimPfmClose, bimPfmData, bimPfmOpen, bimPfmSet, bimPfmWork
} from '../bim/proforma-panel.js';
import {
  A3D_PG, bimPgClose, bimPgDecide, bimPgDraw, bimPgImportCsv, bimPgKeep, bimPgModel, bimPgOpen, bimPgPicture,
  bimPgPin, bimPgSetCell, bimPgSetWeight, bimPgSettleNow, bimPgSuggest, bimPgSvgOut
} from '../bim/program-panel.js';
import {
  A3D_GLAB, bimGlMeasure, bimGlPathAct, bimGlPaths, bimGlSetOpen, bimGlSuggest
} from '../bim/program-lab-panel.js';
import { A3D_PLY, bimLyDraw, bimLyPlace, bimLySetKey } from '../bim/program-layout-panel.js';
import { bimBuildProjectEnvelope, bimParseProjectEnvelope } from '../io/project-file.js';
import { bimApplyUnitState, bimUnitState } from '../properties/palette.js';
import { A3D_SIM, bimSimStamp } from '../analysis/simulation.js';
import { bimResLayers } from '../analysis/results-layers.js';
import { bimGcSum } from '../analysis/gpu-compute-ref.js';
import {
  bimGcCheck, bimGcClose, bimGcDiffuseRun, bimGcGpuDiffuse, bimGcOpen, bimGcSetUse, bimGcVerdict
} from '../analysis/gpu-compute.js';
import {
  A3D_FF, bimFfClose, bimFfKeep, bimFfOpen, bimFfRelax, bimFfRunFdm, bimFfSetKey
} from '../analysis/form-panel.js';
import {
  A3D_WIND, bimWindClear, bimWindFromWeather, bimWindOpen, bimWindRun, bimWindSet, bimWindStop
} from '../analysis/wind-panel.js';
import { bimLsPickStart, bimLsVs, bimLsVsSet } from '../site-analysis/land-shape.js';
import { A3D_CLB, bimClbEl, bimClbOpen } from '../site-analysis/climate-board.js';
import { bimZnCalc, bimZnSaHtml } from '../site-analysis/zoning-envelope.js';
import { bimSaAct, refreshProps } from '../site-analysis/panel.js';
import { bimMassGenerate } from '../site-tools/massing.js';
import { A3D_PK, bimPkLay, bimPkOut, bimPkPutSet, bimPkRec } from '../site-tools/parking-lot-run.js';
import { bimLsLay, bimLsOut, bimLsPutSet, bimLsRec } from '../site-tools/lot-split-run.js';
import { toScreen } from '../io/import-entry.js';
import { bimMeshBox } from '../render/gpu-batches.js';
import { bimRvPlan } from '../render/rendered-scene.js';
import { A3D_HT, bimHtBase, bimHtFeed, bimHtFocal, bimHtSettings, bimHtTracker } from '../xr/hand-track.js';
import { A3D_HP, bimHpMovable, bimHpWhere } from '../xr/hand-physics.js';
import { A3D_HI, bimHiScreen } from '../xr/hand-input.js';
import { A3D_HC } from '../xr/hand-calib.js';
import { A3D_HV, bimHvCommand, bimHvTestStart } from '../xr/hand-view.js';
import { A3D_RV } from '../render/rendered-view.js';
import { A3D_HS, bimHsSetting, bimHsStart, bimHsStop } from '../render/headset-view.js';
import { bimMapOrigin } from '../map/map-tiles.js';
import { paint } from '../map/terrain-3d.js';
import { bimFacFaces, bimFacItems } from '../map/facade-tex.js';
import {
  A3D_FAC, bimFacClick, bimFacClose, bimFacOpen, bimFacPickFace, bimFacRectify, bimFacRemove, bimFacSetPhoto
} from '../map/facade-panel.js';
import { bimTilesSelect } from '../map/tiles3d.js';
import {
  A3D_TIL, BIM_TIL, bimTilAdd, bimTilClose, bimTilOpen, bimTilRemove, bimTilSet
} from '../map/tiles3d-layer.js';
import {
  A3D_WTR, bimWtrAdvance, bimWtrArrays, bimWtrClose, bimWtrOpen, bimWtrSet
} from '../render/water-layer.js';
import {
  A3D_FG, bimFgById, bimFgClose, bimFgList, bimFgMarkers, bimFgNew, bimFgOpen, bimFgOverride, bimFgRun,
  bimFgSetParam, bimFgSetRules, bimFgSort
} from '../bim/facade-generator.js';
import { bimShellSetTab } from '../ui/tool-palette.js';
import { A3D_REV, bimProjectRecord, setA3D_REV } from '../core/objects-save.js';
import { bimUsageById } from '../bim/usages-live-areas.js';
import {
  A3D_FLD, bimFldAddStep, bimFldClose, bimFldData, bimFldDone, bimFldHeading, bimFldKnown, bimFldMark,
  bimFldOpen, bimFldPhoto, bimFldSet, bimFldSight, bimFldToEN, bimFldWhere
} from '../site/field-panel.js';
import {
  A3D_DRN, bimDrnClose, bimDrnCsv, bimDrnOpen, bimDrnRun, bimDrnSet, bimDrnSettings
} from '../site/drone-panel.js';
import { bimSaveCurrentView } from '../views/saved-views.js';
import { A3D_XV, bimXvCommand, bimXvDy, bimXvPos, bimXvSet, bimXvState } from '../views/explode-view.js';
import { bimLayoutNew, bimLtMenuClose } from '../sheets/layout-tabs.js';
import { bimLoLayoutSvg } from '../sheets/layout-open.js';
import { bimBoardById, bimBoardHtmlFor, bimPresSeq } from '../sheets/boards.js';
import {
  bimBrdBands, bimBrdFigsValid, bimBrdMeasureDefault, bimBrdNatH, bimBrdRec, bimFigCapture, bimFigCat,
  bimFigSrc
} from '../sheets/board-figures.js';
import {
  A3D_BRD, bimBrdAddFig, bimBrdCatalogue, bimBrdDlgClose, bimBrdDup, bimBrdDupBoard, bimBrdEdit, bimBrdFit,
  bimBrdMenu, bimBrdNewUi, bimBrdNudge, bimBrdOptsDlg, bimBrdOptsSet, bimBrdRedraw, bimBrdRemove,
  bimBrdRename, bimBrdReset, bimBrdSnap, bimBrdSwap, bimBrdWorking
} from '../sheets/board-edit.js';
import {
  bimLvBindValid, bimLvFormat, bimLvGroup, bimLvKind, bimLvMenuItems, bimLvOvKeep, bimLvOvReset, bimLvOvSet,
  bimLvOvState, bimLvOvValid, bimLvPrintNote, bimLvSubst, bimLvTokens
} from '../sheets/live-text.js';
import {
  bimLiveGet, bimLiveKey, bimLiveKeys, bimLiveMarks, bimLiveShow, bimLiveStaleItems
} from '../sheets/live-sources.js';
import { bimRptLegend } from '../sheets/report-model.js';
import {
  bimRptBoardPng, bimRptDetach, bimRptFreeze, bimRptGet, bimRptNew, bimRptSetHead, bimRptStatus, bimRptSync,
  bimRptTokens
} from '../sheets/report-build.js';
import {
  bimLbdChartMenu, bimLbdCols, bimLbdKpiMenu, bimLbdRows, bimLbdRun, bimLbdSchedMenu, bimLbdState
} from '../sheets/live-board-draw.js';
import { A3D_BDE } from '../sheets/board-design-edit.js';
import { A3D_LDR, bimLdrOn } from '../sheets/layout-view.js';
import { bimLdrCatchable, bimLdrPrompt } from '../sheets/layout-draw-run.js';
import {
  bimLvAct, bimLvAddNumber, bimLvInsertField, bimLvOverride, bimLvPropsHtml, bimLvSetDp, bimLvTextPatch
} from '../sheets/live-edit.js';
import { bimMkAll, bimMkListed } from '../sheets/page-markup-panel.js';
import { bimMlTable } from '../sheets/markup-table-run.js';
import { A3D_PDF, bimPdfForFile, bimPdfRead } from '../sheets/pdf-store.js';
import { bimPdfWords } from '../sheets/pdf-words.js';
import { bimPdfOpen } from '../sheets/pdf-place.js';
import { A3D_BK, bimBkOpen } from '../sheets/markup-back-run.js';
import { bimPsBytes } from '../sheets/pdf-set.js';
import { A3D_PF, bimPfRun } from '../sheets/pdf-find.js';
import { bimMbFiles } from '../sheets/markup-bcf.js';
import { bimMuBytes } from '../sheets/markup-summary-run.js';
import { bimWsChoose, bimWsCur } from '../ui/workspaces.js';
import { A3D_LNK, bimLnkMake, bimLnkOpen } from '../io/look-link-run.js';
import { bimClAnswer, bimClPlan, bimClRead, bimClRings } from '../ai/claude-tools.js';
import { A3D_CL, bimClKey, bimClOff, bimClOn, bimClUrl } from '../ai/claude-link-run.js';
import { A3D_AS, bimAsTalk, bimAsUrl } from '../ai/assist-run.js';
import { bimAsOpen } from '../ai/assist-ui.js';
import { A3D_OB, bimObApply, bimObCheck, bimObSummary } from '../ui/openbridge-ui.js';
import { cvH, cvW } from '../ui/canvas-size.js';
import {
  A3D_FLW, bimFlwAddApp, bimFlwAddNode, bimFlwApply, bimFlwClose, bimFlwOpen, bimFlwRunApp, bimFlwSet,
  bimSdkHandle
} from '../commands/flows-panel.js';

  /* __acad3dV172b: a board's figures and Edit, for the suite */
  function bimBrdHookErr(e){return {error:String(e&&e.message||e)};}
  window.__a3dBrdCat=function(){
    var ctx={edit:false,narrow:false,caps:{},no:0};
    return bimFigCat().map(function(E){return {f:E.f,kind:E.kind,cat:E.cat,name:E.name,kpis:E.kpis,has:E.f==='text'||!!bimFigSrc(ctx,E.f,null)};});
  };
  window.__a3dBrdCapture=function(kind,narrow){var c=bimFigCapture(kind,!!narrow);return {order:c.order,notes:!!c.notes,cls:c.order.map(function(f){return c.figs[f].cls||null;})};};
  window.__a3dLayoutNew=function(){return bimLayoutNew();};
  /* __acad3dV424 */
  window.__a3dPdf={back:bimBkOpen,came:function(){return A3D_BK;},store:function(){return A3D_PDF;},open:bimPdfOpen,find:bimPfRun,found:function(){return A3D_PF;},bytes:function(){return bimPsBytes(bimPresSeq(),'Test');},summary:function(all){return bimMuBytes(bimMkListed(),all);},bcf:function(){return bimMbFiles(bimMkAll(),'Test');},file:bimPdfForFile,words:bimPdfWords,read:bimPdfRead,parse:bimParseProjectEnvelope,env:bimBuildProjectEnvelope};
  window.__a3dMarkTable=bimMlTable;   /* __acad3dV429 */
  window.__a3dLdr=function(){var P=A3D_LDR;return {on:bimLdrOn(),id:P.id,tool:P.tool,pts:P.pts.length,vp:P.vp,z:P.z,x:P.x,y:P.y,fit:P.fit,snap:P.snap?P.snap.kind:null,typed:P.typed,word:P.word,say:bimLdrOn()?bimLdrPrompt():'',sel:A3D_BDE.sel.slice()};};   /* __acad3dV390 */
  window.__a3dLdrCatch=function(){return bimLdrOn()?bimLdrCatchable().L.map(function(q){return q.slice();}):[];};
  window.__a3dBrdRecord=function(id){var b=bimBoardById(id);return b?JSON.parse(JSON.stringify(b)):null;};
  /* __acad3dV175c WO-18: a drawing layout's vector page, as Print and Print set write it */
  window.__a3dBdeSelect=function(ids){A3D_BDE.sel=(ids||[]).slice();refreshProps();return A3D_BDE.sel.length;};
  window.__a3dLayoutSvg=function(id){var r=bimLoLayoutSvg(bimBoardById(id),'technical');return r.why?{why:r.why}:{svg:r.svg,w:r.w,h:r.h};};
  window.__a3dBrdEdit=function(on){return bimBrdEdit(!!on);};
  /* the board on screen: its figures where they are drawn, in reading order */
  window.__a3dBrdState=function(){
    var b=bimClbEl(),A=b?b.querySelector('.a3d-clb-arr'):null,ar=A?A.getBoundingClientRect():null,figs=[],x=[],B=bimBrdRec();
    if(A)[].forEach.call(A.querySelectorAll('.a3d-clb-fig'),function(f){
      var r=f.getBoundingClientRect(),n=f.querySelector('.a3d-clb-fno'),c=f.querySelector('.a3d-clb-card,.a3d-clb-tcard');
      figs.push({k:f.getAttribute('data-brdk'),f:f.getAttribute('data-brdf'),no:n?n.textContent:'',l:r.left-ar.left,t:r.top-ar.top,w:r.width,h:r.height,
        cls:f.className,over:c?c.scrollHeight>c.clientHeight+2:false,title:(f.querySelector('.a3d-clb-h2,.a3d-clb-texth')||{}).textContent||''});
    });
    if(b)[].forEach.call(b.querySelectorAll('.a3d-clb-extra [data-brdx]'),function(e){x.push(e.getAttribute('data-brdx'));});
    return {open:A3D_CLB.open,kind:A3D_CLB.kind,cid:A3D_CLB.cid,board:A3D_CLB.board,edit:A3D_CLB.edit,narrow:A3D_CLB.narrow,dlg:A3D_BRD.dlg?A3D_BRD.dlg.getAttribute('aria-label'):null,
      arranged:!!A,z:A?parseFloat(A.style.getPropertyValue('--z'))||1:null,zoomed:A?getComputedStyle(A).zoom:null,figs:figs,extra:x,bands:A?A.querySelectorAll('.a3d-clb-band').length:0,
      rec:B?JSON.parse(JSON.stringify(B)):null,editBar:!!(b&&b.querySelector('.a3d-clb-ebar')),editBtn:!!(b&&b.querySelector('.a3d-clb-bar [data-brd="edit"]')),
      label:b?b.getAttribute('aria-label'):null,h1:b&&b.querySelector('.a3d-clb-h1')?b.querySelector('.a3d-clb-h1').textContent:null};
  };
  window.__a3dBrdWorking=function(){var B=bimBrdRec();return B?bimBrdWorking(B):null;};
  window.__a3dBrdMeasure=function(kind){return bimBrdMeasureDefault(kind);};
  window.__a3dBrdNatH=function(f,w,o){try{return bimBrdNatH({k:'f1',f:f,o:o||undefined},w);}catch(e){return bimBrdHookErr(e);}};
  window.__a3dBrdSnap=function(mode,F0,dx,dy,others,z){return bimBrdSnap(mode,F0,dx,dy,others||[],z||1);};
  window.__a3dBrdBands=function(L){return bimBrdBands(L).map(function(D){return {t:D.t,b:D.b,k:D.f.map(function(F){return F.k;})};});};
  window.__a3dBrdValid=function(L){return bimBrdFigsValid(L);};
  window.__a3dBrdAdd=function(f,o){try{return bimBrdAddFig(f,o);}catch(e){return bimBrdHookErr(e);}};
  window.__a3dBrdRemove=function(k){return bimBrdRemove(k);};
  window.__a3dBrdDup=function(k){return bimBrdDup(k);};
  window.__a3dBrdFit=function(k){return bimBrdFit(k);};
  window.__a3dBrdSwap=function(k,d){return bimBrdSwap(k,d);};
  window.__a3dBrdOpts=function(k,o){return bimBrdOptsSet(k,o);};
  window.__a3dBrdNudge=function(k,dx,dy,size){return bimBrdNudge(k,dx,dy,!!size);};
  window.__a3dBrdReset=function(){return bimBrdReset();};
  window.__a3dBrdNew=function(name){try{return bimBrdNewUi(name);}catch(e){return bimBrdHookErr(e);}};
  window.__a3dBrdDupBoard=function(id){try{return bimBrdDupBoard(id);}catch(e){return bimBrdHookErr(e);}};
  window.__a3dBrdRename=function(n){return bimBrdRename(n);};
  window.__a3dBrdCatalogue=function(){return bimBrdCatalogue();};
  window.__a3dBrdOptsDlg=function(k){return bimBrdOptsDlg(k);};
  window.__a3dBrdDlgClose=function(){bimBrdDlgClose();return true;};
  window.__a3dBrdMenu=function(k){var ok=bimBrdMenu(k,40,40),m=document.getElementById('a3d-ltmenu'),it=m?[].map.call(m.querySelectorAll('[data-ltm]'),function(b){return [b.textContent,b.getAttribute('data-ltm')];}):[];bimLtMenuClose();return ok?it:null;};
  window.__a3dBrdOpen=function(key){return bimClbOpen(key);};
  window.__a3dBrdHtmlFor=function(key,narrow){return bimBoardHtmlFor(key,!!narrow);};
  /* __acad3dV175a: live text on a board: fields, numbers, overrides, Reset, Unlink; the units kept with the project */
  window.__acad3dV175a='fields,numbers,override,reset,keep,unlink,marks,printnote,unitsaved,loadrev';
  window.__a3dLive={tokens:bimLvTokens,group:bimLvGroup,format:bimLvFormat,subst:bimLvSubst,ovSet:bimLvOvSet,ovReset:bimLvOvReset,ovState:bimLvOvState,ovKeep:bimLvOvKeep,
    printNote:bimLvPrintNote,menuItems:bimLvMenuItems,kind:bimLvKind,keys:bimLiveKeys,key:bimLiveKey,get:function(k,id,nm,B){return bimLiveGet(k,id,nm,B||null);},
    show:function(n,B,edit){return bimLiveShow(n,B||null,!!edit);},marks:bimLiveMarks,stale:bimLiveStaleItems,textPatch:bimLvTextPatch,
    insertField:function(k){return bimLvInsertField(k);},addNumber:function(k,id){return bimLvAddNumber(k,id);},override:function(v){return bimLvOverride(v);},
    setDp:function(v){return bimLvSetDp(v);},act:function(a){return bimLvAct(a,40,40);},propsHtml:bimLvPropsHtml,unitState:bimUnitState,applyUnits:bimApplyUnitState,
    bindValid:bimLvBindValid,ovValid:bimLvOvValid,rev:function(){return A3D_REV;},bump:function(){setA3D_REV(A3D_REV+1);return A3D_REV;}};
  /* __acad3dV175b: schedules, single indicators and result charts on a board */
  window.__acad3dV175b='sched,kpi,rchart,hist,sunsix,solarkwh,printlist';
  window.__a3dLiveBoard={state:function(n){return bimLbdState(n,null);},cols:bimLbdCols,rows:function(s){return bimLbdRows(s);},
    schedMenu:function(){return bimLbdSchedMenu(40,40);},kpiMenu:function(){return bimLbdKpiMenu(40,40);},chartMenu:function(){return bimLbdChartMenu(40,40);},
    run:function(id){return bimLbdRun(id);},addLayer:function(R){bimResLayers().unshift(R);setA3D_REV(A3D_REV+1);return R.id;},redraw:function(){bimBrdRedraw();return true;}};
  /* __acad3dV179: Interiors I1, the programme against the model */
  window.__acad3dV179='programme,relations,bubble';
  window.__a3dIntReport=function(){
    var r=bimIntReport();
    return JSON.parse(JSON.stringify({items:r.items,relations:r.relations,matches:r.matches,checks:r.checks,rooms:r.rooms.length,warnings:r.warnings,facts:r.facts||null}));
  };
  /* rooms {name, pts, open} on the active building's first level, as the model's only objects */
  window.__a3dIntRooms=function(list){
    var b=bimIntBuilding(),lv=null,i,o,out=[];
    for(i=0;i<A3D.levels.length;i++)if(A3D.levels[i].buildingId===b.id){lv=A3D.levels[i].id;break;}
    for(i=0;i<list.length;i++){
      o={id:'int-r'+i,t:'room',name:list[i].name,pts:list[i].pts,y:0,area:bimPolyArea(list[i].pts),levelId:lv,col:'#888888'};
      if(list[i].open)o.region={seed:list[i].pts[0],y:0,want:'all',members:[],sig:'',open:true};
      out.push(o);
    }
    A3D.objs=out;A3D.sel=null;A3D.sel2=null;A3D.selSet=[];
    refreshProps();
    return lv;
  };
  window.__a3dIntBubble=function(){var F=bimIntBubbleFig();return F?{title:F.title,dek:F.dek,body:F.body}:null;};
  /* __acad3dV180: Interiors I2, clearance on the model */
  window.__acad3dV180='bodies,zones,doorwidth,turning';
  /* a furniture or fixture model w by d, 0.8 high, on the active level at [x, z] */
  window.__a3dClrItem=function(cat,x,z,w,d){
    var lvl=bimGetActiveLevel(),m=mkBoxP(w,0.8,d),i;
    for(i=0;i<m.v.length;i++)m.v[i][1]+=0.4;
    A3D.counts.familyInstance=(A3D.counts.familyInstance||0)+1;
    var o={id:'a3d-clr-'+(A3D.seq++),t:'solid',name:cat+'_'+A3D.counts.familyInstance,pos:[x,lvl.elev,z],mesh:m,
      bim:{type:'familyInstance',familyId:'test',familyName:cat,category:cat}};
    A3D.objs.push(o);paint();
    return o.id;
  };
  window.__a3dClrState=function(){
    var S=bimClrScene();
    return {lastZones:A3D.lastZones||0,items:S.items.map(function(it){return {id:it.id,kind:it.kind,w:it.box.w,d:it.box.d,rot:it.box.rot,zone:!!it.zone,blocked:it.blocked.slice()};}),walls:S.walls.length};
  };
  window.__a3dClrDoor=function(id){return bimClrDoorCheck(objById(id));};
  window.__a3dClrRoom=function(id){var C=bimClrRoomCheck(objById(id));return {rule:C.rule,d:C.fit.d};};
  /* __acad3dV178: the report, for the suites */
  window.__a3dReport={
    tab:function(){bimShellSetTab('presentation');return !!document.querySelector('[data-prpact="report"]');},
    make:function(da){var R=bimRptNew(da?{sa:true,da:true}:{sa:true});return R?R.boards.slice():null;},
    get:function(){var R=bimRptGet();return R?JSON.parse(JSON.stringify(R)):null;},
    head:function(id){var B=bimBoardById(id);return B&&B.figs[0]&&B.figs[0].o?B.figs[0].o.t:null;},
    figs:function(id){var B=bimBoardById(id);return B?B.figs.map(function(F){return F.f;}):null;},
    tokens:function(t){return bimRptTokens(t,null);},
    override:function(id,k,v){var R=bimRptGet();if(!R||!R.insts[id])return false;R.insts[id].overrides[k]=v;bimRptSetHead(R,id);return true;},
    sync:function(){return bimRptSync();},
    detach:function(id){return bimRptDetach(id);},
    freeze:function(){return bimRptFreeze();},
    status:function(){return bimRptStatus();},
    png:function(id,cb){bimRptBoardPng(id,function(ok,v){cb({ok:ok,len:ok?v.length:0,why:ok?'':v});});},
    legend:function(n){var r=[],i;for(i=0;i<n;i++)r.push({col:'#123456',name:'Row '+i});var L=bimRptLegend(r,12);return {rows:L.rows.length,more:L.more};}
  };
  /* __acad3dV182: sightlines, for the suites */
  window.__a3dIso={
    start:function(){return bimIsoStart();},
    at:function(x,z){var R=bimIsoRun([x,z]);return R?{area:R.area,walls:R.walls,n:R.poly.length,windows:R.windows.map(function(w){return {name:w.name,fraction:w.fraction};})}:null;},
    eye:function(v){return bimIsoSetEye(v);},
    stop:function(){return bimIsoStop();},
    on:function(){return A3D_ISO.on;},
    scene:function(y){var S=bimIsoScene(y);return {segs:S.segs.length,windows:S.windows.length,walls:S.walls};}
  };
  /* __acad3dV193: openings on a facade, for the suites */
  window.__a3dFop={
    open:function(id){return bimFopOpen(id);},
    add:function(x,y,w,h){return bimFopAdd(x,y,w,h);},
    rects:function(){return JSON.parse(JSON.stringify(A3D_FOP.rects));},
    check:function(){var o=objById(A3D_FOP.wall);return o?bimFopCheck(o,bimFopPath(o)).map(function(c){return c.ok?c.kind:c.why;}):null;},
    reg:function(t){if(typeof t==='number')A3D_FOP.tol=t;return bimFopRegularise();},
    apply:function(){return bimFopApply();},
    note:function(){return A3D_FOP.note;},
    src:function(id){var o=objById(id);return o&&o.bim&&o.bim.src?o.bim.src.from:null;},
    close:function(){bimFopClose();return true;}
  };
  /* __acad3dV398: the link to Claude, for the suites */
  window.__a3dAssist={url:function(u){return bimAsUrl(u);},open:function(){return bimAsOpen();},st:function(){var S=A3D_AS,T=bimAsTalk();return {open:S.open,key:!!S.key,busy:S.busy,wait:S.wait?S.wait.e.t:'',msgs:JSON.parse(JSON.stringify(T.msgs)),owe:T.owe.length,log:T.log.map(function(e){return {t:e.t,text:e.text||e.q||e.title||''};}),used:T.used,kind:S.kind,models:S.models.map(function(m){return m.kind;})};}};
  window.__a3dLook={open:function(){return bimLnkOpen();},make:function(){return bimLnkMake();},st:function(){return JSON.parse(JSON.stringify(A3D_LNK));}};   /* __acad3dV401 */
  window.__a3dClaude={url:function(u){return bimClUrl(u);},key:function(){return bimClKey();},st:function(){return {st:A3D_CL.st,say:A3D_CL.say,ask:A3D_CL.ask?A3D_CL.ask.name:'',last:A3D_CL.last};},
    read:function(){return bimClRead();},answer:function(n){return bimClAnswer(n);},plan:function(n,a){var p=bimClPlan(n,a);return p.error?{error:p.error}:{A:p.A,at:bimClRings(p.at)};},on:function(){return bimClOn();},off:function(){return bimClOff();}};
  /* __acad3dV397: the lot split into smaller lots, for the suites */
  window.__a3dLotSplit={lay:function(){return bimLsLay();},out:function(){return bimLsOut();},set:function(k,v){return bimLsPutSet(k,v);},rec:function(){var r=bimLsRec();return r?r.split:null;}};
  /* __acad3dV396: parking laid out from the steps, for the suites */
  window.__a3dPark={lay:function(){return bimPkLay();},out:function(){return bimPkOut();},set:function(k,v){return bimPkPutSet(k,v);},rec:function(){var r=bimPkRec();return r?r.park:null;},busy:function(){return A3D_PK.busy;},stamp:function(){return bimSimStamp();}};
  /* __acad3dV213: massing, for the suites */
  window.__a3dMass={
    gen:function(){return bimMassGenerate();},
    panel:function(){return /data-saact="znmass"/.test(bimZnSaHtml());},
    act:function(){return bimSaAct('znmass');},
    list:function(){return A3D.objs.filter(function(o){return o.massing;}).map(function(o){return {name:o.name,storey:o.massing.storey,storeys:o.massing.storeys,ftf:o.massing.ftf,gfa:o.massing.area*(o.usage?bimUsageById(o.usage).gfa:1),area:o.massing.area,usage:o.massing.usage,y:o.mesh.v[0][1]};});},
    calc:function(){var C=bimZnCalc();return C.ok?{achievable:C.achievable,plates:C.plates.slice(),governs:C.governs,top:C.hTop}:{error:C.error};}
  };
  /* __acad3dV219: the GPU check, for the suites */
  window.__a3dGc={
    open:function(){return bimGcOpen();},
    close:function(){bimGcClose();return true;},
    check:function(){return bimGcCheck();},
    verdict:function(){return bimGcVerdict();},
    use:function(on){return bimGcSetUse(on);},
    run:function(a,n,al,st){return bimGcDiffuseRun(a,n,al,st).then(function(r){return {on:r.on,sum:bimGcSum(r.grid)};});},
    gpu:function(a,n,al,st){return bimGcGpuDiffuse(a,n,al,st).then(function(g){return Array.prototype.slice.call(g);});}
  };
  /* __acad3dV246: form-finding, for the suites */
  window.__a3dFormFind={
    open:function(){return bimFfOpen();},
    close:function(){bimFfClose();return true;},
    set:function(k,v){return bimFfSetKey(k,v);},
    fdm:function(){return bimFfRunFdm();},
    relax:function(){return new Promise(function(res){bimFfRelax(function(r){res(r);});});},
    run:function(){return A3D_FF.run;},
    drawn:function(){return A3D_FF.drawn;},
    centre:function(){var N=A3D_FF.net,R=A3D_FF.res;if(!N||!R)return null;var k=Math.floor(N.nz/2)*(N.nx+1)+Math.floor(N.nx/2);return R.xyz[k].slice();},
    keep:function(){return bimFfKeep();}
  };
  /* __acad3dV228, __acad3dV229: the facade generator, for the suites */
  window.__a3dFacadeGen={
    open:function(){return bimFgOpen();},
    close:function(){bimFgClose();return true;},
    make:function(wallId){var g=bimFgNew(wallId);return g&&g.id?g.id:g;},
    run:function(gid){return bimFgRun(gid);},
    param:function(gid,k,v){return bimFgSetParam(gid,k,v);},
    rules:function(gid,t){return bimFgSetRules(gid,t);},
    override:function(id,p,v){return bimFgOverride(id,p,v);},
    list:function(){return JSON.parse(JSON.stringify(bimFgList()));},
    openings:function(gid){return bimFgMarkers(gid).map(function(o){return {id:o.id,type:o.bim.type,key:o.bim.gen.k,width:o.bim.width,height:o.bim.height,sill:o.bim.sillHeight,center:o.bim.center.slice(),cut:!!o.bim.dir};});},
    sorted:function(gid){var g=bimFgById(gid),S=bimFgSort(g);return {apply:S.apply.length,dormant:S.dormant.length,listed:S.listed.length};},
    last:function(){return A3D_FG.last;}
  };
  /* __acad3dV227: the drone capture planner, for the suites */
  window.__a3dDrone={
    open:function(){return bimDrnOpen();},
    close:function(){bimDrnClose();return true;},
    run:function(){var p=bimDrnRun();return p&&!p.error?{height:p.height,alt:p.alt,gsd:p.gsd,fp:p.fp,fwd:p.fwd,side:p.side,count:p.count,photos:p.photos,along:p.along,len:p.len,wid:p.wid,top:p.top}:p;},
    set:function(k,v){return bimDrnSet(k,v);},
    settings:function(){return JSON.parse(JSON.stringify(bimDrnSettings()));},
    csv:function(){var p=A3D_DRN.plan;return p&&!p.error?bimDrnCsv(p,bimMapOrigin()):null;},
    drawn:function(){return A3D_DRN.drawn;},
    saved:function(){return JSON.stringify(bimProjectRecord().drone||null);}
  };
  /* __acad3dV220: the ponds' water in the rendered view, for the suites */
  window.__a3dWater={
    open:function(){return bimWtrOpen();},
    close:function(){bimWtrClose();return true;},
    set:function(on,anim){return bimWtrSet(on,anim);},
    state:function(){return {on:A3D_WTR.on,anim:A3D_WTR.anim,drawn:A3D_WTR.drawn,tick:A3D_WTR.tick,ponds:A3D_SIM.rain?A3D_SIM.rain.ponds.length:null,note:!!document.getElementById('a3d-wtr-note')};},
    advance:function(k){var i,ok=true;for(i=0;i<(k||1);i++)ok=bimWtrAdvance()&&ok;return ok;},
    arrays:function(eye){var R=A3D_SIM.rain;if(!R)return null;var A=bimWtrArrays(R,eye),t=A.arr.tr,lo=Infinity,hi=-Infinity,i,amin=1,amax=0;
      for(i=1;i<t.pos.length;i+=3){lo=Math.min(lo,t.pos[i]);hi=Math.max(hi,t.pos[i]);}
      for(i=3;i<t.col.length;i+=4){amin=Math.min(amin,t.col[i]);amax=Math.max(amax,t.col[i]);}
      return {cells:A.cells,n:t.n,lo:lo,hi:hi,amin:amin,amax:amax};}
  };
  /* __acad3dV218: 3D Tiles, for the suites */
  window.__a3dTiles={
    open:function(){return bimTilOpen();},
    close:function(){bimTilClose();return true;},
    add:function(u,c){return bimTilAdd(u,c);},
    set:function(id,k,v){return bimTilSet(id,k,v);},
    remove:function(id){return bimTilRemove(id);},
    site:function(lat,lon){if(!A3D.site)A3D.site={};if(!A3D.site.sun)A3D.site.sun={};A3D.site.sun.lat=lat;A3D.site.sun.lon=lon;return true;},
    sets:function(){var o={},k,S;for(k in A3D_TIL.sets)if(A3D_TIL.sets.hasOwnProperty(k)){S=A3D_TIL.sets[k];o[k]={st:S.st,err:S.err,tiles:S.tiles,drawn:S.drawn||0,ecef:!!(S.F&&S.F.ecef),version:S.version,auto:S.auto,root:S.root?S.root.boundingVolume.sphere.slice():null};}return o;},
    shown:function(){return (A3D_TIL.shown||[]).slice();},
    content:function(){var o={},k;for(k in A3D_TIL.content)if(A3D_TIL.content.hasOwnProperty(k))o[k.replace(/^.*\//,'')]=A3D_TIL.content[k].st+(A3D_TIL.content[k].err?': '+A3D_TIL.content[k].err:'');return o;},
    select:function(id,eye,h){var S=A3D_TIL.sets[id];return S&&S.root?bimTilesSelect(S.root,eye,h,BIM_TIL.fov,BIM_TIL.maxSse):null;},
    lowest:function(){var lo=Infinity,k,C;for(k in A3D_TIL.content)if(A3D_TIL.content.hasOwnProperty(k)){C=A3D_TIL.content[k];if(C.arr&&C.arr.lo<lo)lo=C.arr.lo;}return lo;},
    saved:function(){return JSON.stringify(bimProjectRecord().tiles||[]);}
  };
  /* __acad3dV217: sharing and the access log, for the suites */
  window.__a3dSharing={
    open:function(){return bimShrOpen();},
    close:function(){bimShrClose();return true;},
    grant:function(u,r,el,deny){return bimShrGrant(u,r,el,deny);},
    remove:function(i){return bimShrRemove(i);},
    check:function(u,a,el){return bimShrCheck(u,a,el);},
    acl:function(){return JSON.parse(JSON.stringify(bimShrAcl()));},
    log:function(){return JSON.parse(JSON.stringify(bimShrLog()));},
    saved:function(){var r=bimProjectRecord();return JSON.stringify({acl:r.acl,log:r.accessLog});}
  };
  /* __acad3dV216: share and sync, for the suites */
  window.__a3dHubSync={
    open:function(){return bimHubOpen();},
    close:function(){bimHubClose();return true;},
    set:function(k,v){return bimHubSet(k,v);},
    push:function(){return bimHubPush();},
    pull:function(){return bimHubPull();},
    choose:function(i,s){return bimHubChoose(i,s);},
    fix:function(id,how){return bimHubFix(id,how);},
    apply:function(){return bimHubApply();},
    state:function(){return JSON.parse(JSON.stringify(bimHubState()));},
    msg:function(){return A3D_HSY.msg;},
    merge:function(){var M=A3D_HSY.merge;if(!M)return null;var Q=bimHubResolved(M);return {taken:M.taken.slice(),conflicts:M.conflicts.map(function(c){return {id:c.id,kind:c.kind,fields:c.fields.map(function(f){return f.f;}),choice:c.choice||null};}),orphans:Q.orphans};},
    saved:function(){return JSON.stringify(bimProjectRecord().hub||null);},
    file:function(o){var c=bimHubCanonical(o);return {text:c+'\n',hash:bimHubHash(c)};}
  };
  /* __acad3dV215: flows and apps, for the suites */
  window.__a3dFlw={
    open:function(t){return bimFlwOpen(t);},
    close:function(){bimFlwClose();return true;},
    addNode:function(n,op){return bimFlwAddNode(n,op);},
    set:function(f,v){return bimFlwSet(f,v);},
    apply:function(){return bimFlwApply();},
    addApp:function(n,u){return bimFlwAddApp(n,u);},
    run:function(i){return bimFlwRunApp(i);},
    last:function(){return A3D_FLW.res?JSON.parse(JSON.stringify(A3D_FLW.res)):null;},
    handle:function(m,o){return JSON.parse(JSON.stringify(bimSdkHandle(m,o)));},
    saved:function(){var r=bimProjectRecord();return JSON.stringify({apps:r.sdkApps||[],flows:r.objs.filter(function(o){return o.flow;}).map(function(o){return o.flow;})});}
  };
  /* __acad3dV234: the Programme workspace, for the suites */
  window.__a3dPg={
    open:function(){return bimPgOpen();},
    close:function(){bimPgClose();return true;},
    tab:function(t){A3D_PG.tab=t;bimPgOpen();return true;},
    settle:function(){return bimPgSettleNow();},
    nodes:function(){return A3D_PG.sim?A3D_PG.sim.nodes.map(function(n){return {id:n.id,x:n.x,y:n.y,r:n.r,building:n.building,pinned:n.fx!==null};}):[];},
    links:function(){return A3D_PG.sim?A3D_PG.sim.links.slice():[];},
    csv:function(t){return bimPgImportCsv(t);},
    cell:function(bid,a,b,s){return bimPgSetCell(bid,a,b,s);},
    weight:function(bid,k,v){return bimPgSetWeight(bid,k,v);},
    suggest:function(bid){return bimPgSuggest(bid);},
    decide:function(bid,ix,st){return bimPgDecide(bid,ix,st);},
    pin:function(id,p){return bimPgPin(id,p);},
    keep:function(){return bimPgKeep();},
    closeAll:function(on){A3D_PG.close=!!on;return bimPgPicture().links.length;},
    svg:function(){return bimPgSvgOut();},
    drawn:function(){return bimPgDraw();},
    view:function(){return A3D_PG.view;},
    saved:function(){var r=bimProjectRecord();return r.buildings.map(function(b){var g=b.progGraph||{};return {pos:Object.keys(g.pos||{}).length,pins:Object.keys(g.pins||{}).length};});},
    lab:function(){A3D_PG.tab='lab';bimPgOpen();var R=bimGlMeasure();return JSON.parse(JSON.stringify({hubs:R.hubs,depth:R.depth,blocks:R.blocks,clusters:R.clusters,coverage:R.coverage,shape:R.shape}));},   /* __acad3dV235 */
    colour:function(c){A3D_GLAB.colour=c;return bimPgDraw();},
    gamma:function(g){A3D_GLAB.gamma=g;return bimGlMeasure().clusters.count;},
    path:function(start){return bimGlSuggest(start);},
    pathAct:function(a,i,arg){return bimGlPathAct(a,i,arg);},
    paths:function(){return JSON.parse(JSON.stringify(bimGlPaths()));},
    showPath:function(i){A3D_GLAB.path=i;var D=bimPgPicture();return D.path?D.path.length:0;},
    open:function(bid,use,v){return bimGlSetOpen(bid,use,v);},
    marks:function(){var D=bimPgPicture();return {rings:D.nodes.filter(function(n){return n.ring;}).length,red:D.links.filter(function(l){return l.hl;}).length};},
    layout:function(set){var k;A3D_PG.tab='layout';bimPgOpen();if(set)for(k in set)if(set.hasOwnProperty(k))bimLySetKey(A3D_PLY.plan.bid,k,set[k]);var p=A3D_PLY.plan;
      return p.error?{error:p.error}:p.adaptive?{rooms:p.ctx.ids,score:p.metrics,drawn:bimLyDraw()}:{bay:p.bay.bay,rooms:p.rects.map(function(r){return r.id;}),length:p.length,spare:p.bands.spare,score:p.score,entrance:p.entrance,stair:!!p.stair,problems:p.problems,noDoor:p.noDoor,corr:p.corr?{direct:p.corr.direct.length,spurs:p.corr.spurs.length,noAccess:p.corr.noAccess,edges:Object.keys(p.corr.edges).length}:null,drawn:bimLyDraw()};},   /* __acad3dV236 */
    place:function(){return bimLyPlace(A3D_PLY.plan.bid);},
    rooms:function(){return A3D.objs.filter(function(o){return o.t==='room'&&o.gen&&o.gen.g.indexOf('layout-')===0;}).map(function(o){return {id:o.id,name:o.name,area:o.area,pts:o.pts};});},
    model:function(){var M=bimPgModel();return {items:M.items.length,rels:M.rels.map(function(r){return {a:r.a,b:r.b,strength:r.strength,status:r.status};})};}
  };
  /* __acad3dV221: Wind, for the suites */
  window.__a3dWind={
    open:function(){return bimWindOpen();},
    set:function(k,v){return bimWindSet(k,v);},
    size:function(cells,flows){A3D_WIND.cells=cells||0;A3D_WIND.flows=flows||0;return true;},
    run:function(){return bimWindRun();},
    stop:function(){bimWindStop();return true;},
    clear:function(){bimWindClear();return true;},
    weather:function(){return bimWindFromWeather();},
    state:function(){var J=A3D_WIND.job,R=A3D_WIND.res;return {st:A3D_WIND.st,err:A3D_WIND.err,drawn:A3D_WIND.drawn,dir:A3D_WIND.dir,speed:A3D_WIND.speed,at:A3D_WIND.at,
      dom:J?{nx:J.dom.nx,ny:J.dom.ny,nz:J.dom.nz,dx:J.dom.dx,k:J.k,steps:J.steps,blocks:J.blocks.length}:null,done:R?R.done:0,lo:R?R.lo:null,hi:R?R.hi:null};}
  };
  /* __acad3dV192: Facade, for the suites */
  window.__a3dFacTex=function(id){var o=objById(id);return o&&o.facade?o.facade.tex:null;};
  window.__a3dFac={
    open:function(){return bimFacOpen();},
    close:function(){bimFacClose();return true;},
    faces:function(id){var o=objById(id);return o?JSON.parse(JSON.stringify(bimFacFaces(o))):null;},
    face:function(k){return bimFacPickFace(k);},
    photo:function(u){return bimFacSetPhoto(u);},
    click:function(kind,p){return bimFacClick(kind,p);},
    check:function(on){A3D_FAC.check=!!on;return true;},
    res:function(){return A3D_FAC.res?{error:A3D_FAC.res.error||null,rms:A3D_FAC.res.rms,checks:A3D_FAC.res.checks,measurable:A3D_FAC.res.measurable,why:A3D_FAC.res.why}:null;},
    rectify:function(){return bimFacRectify();},
    remove:function(){return bimFacRemove();},
    saved:function(id){var r=bimProjectRecord(),o=r.objs.filter(function(x){return x.id===id;})[0];return o&&o.facade?{rms:o.facade.rms,checks:o.facade.checks,measurable:o.facade.measurable,tex:o.facade.tex.slice(0,23),photo:!!o.facade.photo,pairs:o.facade.pairs.length}:null;},
    items:function(){var a=[];bimFacItems(a);return a.map(function(x){return x.key;});},
    rv:function(){var P=bimRvPlan(false,null);return {on:A3D_RV.on,st:A3D_RV.st,drew:A3D_RV.drew,fac:P.items.filter(function(x){return x.facade;}).length};}
  };
  /* __acad3dV225: OpenBridge's palettes, for the suites */
  window.__a3dOb={
    apply:function(m){var C=bimObApply(m===undefined?null:m);return C?{mode:C.mode,ok:C.ok}:null;},
    mode:function(){return A3D_OB.mode;},
    check:function(m){return JSON.parse(JSON.stringify(bimObCheck(m)));},
    summary:function(){return bimObSummary();}
  };
  /* __acad3dV224: Field, for the suites */
  window.__a3dFld={
    open:function(){return bimFldOpen();},
    close:function(){bimFldClose();return true;},
    known:function(){return bimFldKnown();},
    sight:function(id,az){return bimFldSight(id,az);},
    where:function(){return bimFldWhere();},
    mark:function(){return bimFldMark();},
    decl:function(v){return bimFldSet('decl',v);},
    step:function(t,a){return bimFldAddStep(t,a);},
    done:function(id,on){return bimFldDone(id,on);},
    photo:function(id,f){return bimFldPhoto(id,f);},
    heading:function(ev){bimFldHeading(ev);return A3D_FLD.heading;},
    data:function(){return JSON.parse(JSON.stringify(bimFldData()));},
    saved:function(){return JSON.stringify(bimProjectRecord().field||null);},
    toEN:function(x,z){return bimFldToEN(x,z);}
  };
  /* __acad3dV214: the pro forma, for the suites */
  window.__a3dPfm={
    saved:function(){return JSON.stringify(bimProjectRecord().proforma||null);},
    open:function(){return bimPfmOpen();},
    close:function(){bimPfmClose();return true;},
    add:function(k){return bimPfmAdd(k);},
    set:function(p,v){return bimPfmSet(p,v);},
    data:function(){return JSON.parse(JSON.stringify(bimPfmData()));},
    work:function(){return JSON.parse(JSON.stringify(bimPfmWork()));}
  };
  /* __acad3dV248: the viewshed's settings, and the shape of the ground's runs */
  window.__a3dViewshed={
    get:function(){return JSON.parse(JSON.stringify(bimLsVs()));},
    set:function(k,v){return bimLsVsSet(k,v);},
    pick:function(){bimLsPickStart();return A3D.sk?A3D.sk.tool:null;},
    ws:function(id){bimWsChoose(id);return bimWsCur();}
  };
  /* __acad3dV274: the headset mode */
  window.__a3dHeadset={
    start:function(){return bimHsStart();},
    stop:function(){return bimHsStop();},
    set:function(k,v){return bimHsSetting(k,v);},
    look:function(y,p){A3D_HS.look=[y,p];if(A3D.on)paint();return true;},
    props:function(){refreshProps();return true;},
    state:function(){var L=A3D_HS.last;return {on:A3D_HS.on,motion:A3D_HS.motion,events:A3D_HS.events,rv:A3D_RV.on,drew:A3D_RV.drew,
      lensL:L?L.L.lensL:null,lensR:L?L.L.lensR:null,note:L?L.note:'',q:L?L.q:null,tan:L?L.tan:null};}
  };
  /* __acad3dV275: the Explode view */
  window.__a3dExplode={
    set:function(a){return bimXvSet(a);},
    cmd:function(){return bimXvCommand();},
    state:function(){return JSON.parse(JSON.stringify(bimXvState()));},
    dy:function(id){return bimXvDy(objById(id));},
    levels:function(L){A3D.levels=L;A3D_XV.key='';return A3D.levels.length;},
    assign:function(id,lv){var o=objById(id);if(!o)return false;o.bim=o.bim||{};o.bim.levelId=lv;A3D_XV.key='';return true;},
    /* the screen point of an element's middle, as drawn */
    at:function(id){var o=objById(id),m=meshOf(o),b,p,V;if(!m)return null;b=bimMeshBox(m);p=bimXvPos(o);V=camVecs(A3D.cam);
      var s=toScreen([p[0]+(b[0]+b[3])/2,p[1]+(b[1]+b[4])/2,p[2]+(b[2]+b[5])/2],V,cvW(),cvH());
      var r=el.cv.getBoundingClientRect();return [s[0],s[1],s[0]+r.left,s[1]+r.top];},
    /* the saved views' Explode settings, a view saved by name, an element's position and the undo list's length */
    views:function(){return A3D.views.map(function(v){return v.explode||null;});},
    save:function(n){bimSaveCurrentView(n);return A3D.views.length;},
    pos:function(id){var o=objById(id);return o?JSON.stringify(o):null;},
    undo:function(){return UNDO_STACK.length;}
  };
  /* __acad3dV276: the hands, fed without a camera */
  window.__a3dHands={
    start:function(){return bimHvTestStart();},
    stop:function(){bimHvCommand(false);return A3D_HT.on;},
    feed:function(hands,t,w,h){return JSON.parse(JSON.stringify(bimHtFeed(hands,t,w||640,h||480),function(k,v){return k==='j'||k==='cam'?undefined:v;}));},
    joints:function(side){var hd=A3D_HT.hands[side];return hd?hd.j:null;},
    screen:function(side){var hd=A3D_HT.hands[side];return hd?bimHiScreen(hd):null;},
    log:function(){return A3D_HI.log.slice();},
    clear:function(){A3D_HI.log.length=0;return true;},
    bones:function(side){var m=A3D_HV.models[side];return m&&A3D_HV.ready[side]?m.bones.filter(function(b){return !!b;}).length:0;},
    visible:function(side){var r=A3D_HV.roots[side];return !!(r&&r.visible);},
    physics:function(){var P=A3D_HP;return {on:P.on,world:!!P.W,left:P.hands.left?P.hands.left.length:0,right:P.hands.right?P.hands.right.length:0,
      holding:Object.keys(P.hold).filter(function(k){return !!P.hold[k];}),falling:P.free.length};},
    tip:function(side,i){var P=A3D_HP,b=P.hands[side];return b&&P.W?bimHpWhere(P.W,b[i].id):null;},
    movable:function(on){return bimHpMovable(on);},
    calib:function(){return bimHtSettings();},
    /* __acad3dV362: how the hand is drawn now, and the calibration's state */
    look:function(side){var V=A3D_HV,r=V.roots[side],m=V.mesh[side],l=V.line[side],g=V.tips[side];
      return {look:V.look,root:!!(r&&r.visible),mesh:!!(m&&m.visible),meshOpacity:m?m.material.opacity:null,line:!!(l&&l.visible),
        lineOpacity:l?l.material.opacity:null,tips:!!(g&&g.visible)};},
    calibState:function(){return {st:A3D_HC.st,text:A3D_HC.text,frames:A3D_HC.frames.length,hold:A3D_HC.holdZ.length};},
    focal:function(){return bimHtFocal();},
    drawn:function(){var c=A3D_HV.cv;return c?{w:c.width,h:c.height}:null;},
    sel:function(){return (A3D.selSet&&A3D.selSet.length)?A3D.selSet.slice():(A3D.sel?[A3D.sel]:[]);},
    camera:function(){var c=A3D.cam;return {yaw:c.yaw,pitch:c.pitch,dist:c.dist,tx:c.tx,ty:c.ty,tz:c.tz};},
    /* MediaPipe itself, from runtime/: started as HANDS starts it, then one blank frame through it */
    tracker:function(){return bimHtTracker(bimHtBase()).then(function(){return {mode:A3D_HT.mode,delegate:A3D_HT.delegate};});},
    blank:function(){
      var H=A3D_HT,c=document.createElement('canvas'),n=H.n,g;c.width=320;c.height=240;g=c.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,320,240);
      return createImageBitmap(c).then(function(bm){
        if(H.worker)H.worker.postMessage({type:'frame',bitmap:bm,t:performance.now()},[bm]);
        else if(H.main){bimHtFeed([],performance.now());}
        return new Promise(function(res){var t0=Date.now();(function wait(){if(H.n!==n||H.fps)res({answered:true,hands:(H.hands.left?1:0)+(H.hands.right?1:0)});else if(Date.now()-t0>20000)res({answered:false});else setTimeout(wait,50);})();});
      });
    }
  };
