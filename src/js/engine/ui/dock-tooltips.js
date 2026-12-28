import { A3D } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { TYPES } from '../core/mesh-primitives.js';
import { startArcTool, startSketch } from '../drawing/command-ending.js';
import { openClassificationDlg } from '../bim/classification.js';
import { bimHubOpen } from '../history/hub-sync.js';
import { bimShrOpen } from '../history/hub-share.js';
import { bimPropertyFromSketch, openPropertyDlg } from '../site/property.js';
import { bimAlignmentCommand, openTrueNorthDlg } from '../site/alignment-profile.js';
import { bimIsoStart } from '../bim/interiors-views-model.js';
import { bimFopOpen } from '../bim/facade-openings-ui.js';
import { bimPfmOpen } from '../bim/proforma-panel.js';
import { bimPgOpen } from '../bim/program-panel.js';
import {
  startAngularDimTool, startDimTool, startLeaderTool, startRadialDimTool, startTextTool
} from '../annotation/dimensions.js';
import { bimFileOpen, bimFileSave } from '../io/file-save.js';
import { bimExportDXF } from '../io/export-mappings.js';
import { bimExportSVG } from '../layers/plot-by-layers.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimUsageCommand, bimUsageLibraryCommand } from '../properties/usages.js';
import {
  bimGeoExport, bimGeoImportPick, bimMapCommand, openFindAddressDlg
} from '../properties/map-address-site-data.js';
import { bimDataCommand } from '../properties/context-lod-data.js';
import { bimGcOpen } from '../analysis/gpu-compute.js';
import { bimFfOpen } from '../analysis/form-panel.js';
import { bimWindOpen } from '../analysis/wind-panel.js';
import { bimMbCommand } from '../site-tools/mass-building-run.js';
import { bimExportDWG } from '../io/dwg-io.js';
import { bimIfcExport } from '../bim/bimcraft-app.js';
import { bimXsetAsk } from '../io/export-set.js';
import { openPadDlg } from '../io/import-entry.js';
import { bimCtxFetch } from '../map/surroundings-3d.js';
import { paint } from '../map/terrain-3d.js';
import { bimFacOpen } from '../map/facade-panel.js';
import { bimTilOpen } from '../map/tiles3d-layer.js';
import { bimWtrOpen } from '../render/water-layer.js';
import { bimWalkCommand } from '../walk/walk-mode.js';
import { bimPtLengthsToggle } from '../gizmo/pointer-answers.js';
import { A3D_MODKEY } from './shortcuts.js';
import { bimPressPullCommand } from '../editing/faces-push-pull.js';
import { bimSeAsk, bimSpaceEvenly } from '../editing/space-evenly-run.js';
import { startConstraintTool } from '../drawing/sketch-constraints.js';
import { delSelection, duplicateSelection } from '../editing/selection-tools.js';
import { bimFcCopy, bimFcIds, bimTwFree } from '../editing/floor-copy.js';
import {
  openCheckModelDlg, startMirrorTool, startPolarArrayTool, startRotateTool
} from '../editing/precision-editing.js';
import { bimFgOpen } from '../bim/facade-generator.js';
import { applySyncClones, openCloneLinkedDlg } from '../bim/region-dependents.js';
import { bimJoinCommand, bimJoinOurs } from '../editing/drafting-modify.js';
import {
  applyFilletCorner, openAlignDlg, openArrayDlg, openOffsetDlg, setView, startBreakTool, startChamferTool,
  startExtendTool, startLengthenTool, startScaleTool, startTrimTool
} from '../editing/modify-toolbox.js';
import { fitScene } from './tool-palette.js';
import { bimExitSection, bimFlipSection, startSectionTool } from '../views/section-tool.js';
import { bimFldOpen } from '../site/field-panel.js';
import { frPanelOpen } from '../field/fr-panel.js';
import { bimDrnOpen } from '../site/drone-panel.js';
import { openSaveAsFamilyDlg } from '../assets/scale-assets.js';
import { bimActivateView, bimSaveCurrentView } from '../views/saved-views.js';
import { bimRtOpen } from '../bim/room-table-run.js';
import { bimArOpen } from '../bim/area-panel-run.js';
import { bimXvCommand } from '../views/explode-view.js';
import { bimSheetById } from '../sheets/sheets.js';
import { bimSheetOnScreen } from '../sheets/present.js';
import { bimOpenNewSheetDlg, bimOpenTitleBlockDlg } from '../sheets/viewports.js';
import { A3D_BROWSER_OPEN } from './project-browser.js';
import { bimLoGo } from '../sheets/layout-open.js';
import { bimExportPDF, bimExportPNG } from '../sheets/plan-print.js';
import { refreshTree } from '../sheets/presentation-panel.js';
import { openDlg, ric } from './touch-input.js';
import { doBool } from '../bim/csg-booleans.js';
import {
  A3DR_TABS, A3DR_UNIMPL, a3drActOf, a3drExt, a3drIsUnimpl, a3drLabel, bimActUsed, bimBuildDock,
  bimOpenToolsPanel, setA3D_DISC_CUR
} from './discipline-tabs.js';
import { bimRoRun } from './roles-run.js';
import { hubHandOff } from '../hub/hub.js';
import { BIM_ACT_CMD, bimCmdCatalog } from '../commands/command-catalogue.js';
import { bimLoadUIPanelPrefs, bimSaveUIPanelPrefs, bimUiPanelsMenu } from './build-ui.js';
import { BIM_SHEET_ACTS } from '../commands/command-map.js';
import { bimFlwOpen } from '../commands/flows-panel.js';

  /* ================= __acad3dV129: the dock's tooltips and its names ================= */
  var A3DR_MORE_ICON=ric('<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>');
  function bimDockLabelsOn(){var p=bimLoadUIPanelPrefs();return p.dockLabels!==false;}
  function bimSetDockLabels(on){
    var p=bimLoadUIPanelPrefs();p.dockLabels=!!on;bimSaveUIPanelPrefs(p);
    bimBuildDock();
    a3dToast(on?'Tool names are shown on the dock':'The dock shows icons only; hover a tool for its name');
  }
  /* what a tooltip says: the tool's name, its keys, what to type for it, what it does, where it is */
  function bimDockTipData(spec){
    if(spec==='__search')return {name:'Search tools and commands',keys:[A3D_MODKEY,'K'],desc:'Or just start typing a command on the drawing',type:[],where:''};
    if(spec==='__all')return {name:'All tools and shortcuts',keys:['?'],desc:'Every tool and key: search, filter, sort, and pin tools to the dock',type:[],where:''};   /* __acad3dV130 */
    var cat=bimCmdCatalog(),cad=BIM_ACT_CMD[spec],it=null,i;
    for(i=0;i<cat.length;i++)if((cad&&cat[i].cad===cad)||cat[i].act===spec||cat[i].ribbon===spec){it=cat[i];break;}
    if(a3drIsUnimpl(spec))return {name:a3drLabel(spec),keys:null,desc:'Not built yet',type:[],where:'',off:true};
    if(!it)return {name:a3drLabel(spec),keys:null,desc:'',type:[],where:''};
    return {name:a3drLabel(spec),keys:it.keys,desc:it.desc,type:[it.name].concat(it.aliases.slice(0,1)),where:it.where[0]||''};
  }
  function bimDockTipHtml(spec){
    var d=bimDockTipData(spec),h='<div class="a3d-tiphd"><strong>'+bimEsc(d.name)+'</strong>',k;
    if(d.keys){h+='<span class="a3d-tipkeys">';for(k=0;k<d.keys.length;k++)h+=(k?'<i>+</i>':'')+'<kbd>'+bimEsc(d.keys[k])+'</kbd>';h+='</span>';}
    h+='</div>';
    if(d.type.length)h+='<div class="a3d-tiptype">Type '+d.type.map(function(x){return '<b>'+bimEsc(x)+'</b>';}).join(' or ')+'</div>';
    if(d.desc)h+='<div class="a3d-tipdesc'+(d.off?' off':'')+'">'+bimEsc(d.desc)+'</div>';
    if(d.where)h+='<div class="a3d-tipwhere">'+bimEsc(d.where)+'</div>';
    return h;
  }
  var A3D_TIP={el:null,timer:null,at:null};
  function bimTipHide(){
    if(A3D_TIP.timer){clearTimeout(A3D_TIP.timer);A3D_TIP.timer=null;}
    if(A3D_TIP.el)A3D_TIP.el.classList.remove('show');
    if(A3D_TIP.at){A3D_TIP.at.removeAttribute('aria-describedby');A3D_TIP.at=null;}
  }
  function bimTipShow(target){
    var spec=target&&target.getAttribute('data-a3dtip');
    if(!spec||!document.body.contains(target))return;
    var el=A3D_TIP.el;
    if(!el){el=A3D_TIP.el=document.createElement('div');el.id='a3d-tip';el.setAttribute('role','tooltip');document.body.appendChild(el);}
    el.innerHTML=bimDockTipHtml(spec);
    el.classList.add('show');
    var r=target.getBoundingClientRect(),w=el.offsetWidth,hh=el.offsetHeight;
    var left=Math.max(8,Math.min(window.innerWidth-w-8,r.left+r.width/2-w/2)),top=r.top-hh-10;
    if(top<8)top=r.bottom+10;
    el.style.left=Math.round(left)+'px';el.style.top=Math.round(top)+'px';
    target.setAttribute('aria-describedby','a3d-tip');A3D_TIP.at=target;
  }
  /* after a short pause on hover (so a pointer passing over does not flash them), at once on focus */
  function bimBindDockTips(host){
    if(host.getAttribute('data-tips'))return;
    host.setAttribute('data-tips','1');
    host.addEventListener('mouseover',function(ev){
      var tg=ev.target&&ev.target.closest?ev.target.closest('[data-a3dtip]'):null;
      if(!tg||tg===A3D_TIP.at)return;
      bimTipHide();
      A3D_TIP.timer=setTimeout(function(){A3D_TIP.timer=null;bimTipShow(tg);},350);
    });
    host.addEventListener('mouseout',function(ev){
      var tg=ev.target&&ev.target.closest?ev.target.closest('[data-a3dtip]'):null;
      if(tg&&!(ev.relatedTarget&&tg.contains(ev.relatedTarget)))bimTipHide();
    });
    host.addEventListener('focusin',function(ev){
      var tg=ev.target&&ev.target.closest?ev.target.closest('[data-a3dtip]'):null;
      bimTipHide();if(tg&&tg.matches(':focus-visible'))bimTipShow(tg);
    });
    host.addEventListener('focusout',bimTipHide);
    host.addEventListener('pointerdown',bimTipHide,true);
    host.addEventListener('keydown',function(ev){if(ev.key==='Escape')bimTipHide();});
    window.addEventListener('scroll',bimTipHide,true);
  }
  var A3DR_ALL_ICON=ric('<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>');   /* __acad3dV130 */
  var A3DR_PIN_ICON=ric('<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>');
  var A3DR_SEARCH_ICON=ric('<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>');
  /* Every action in every tab, with the tab and panel it came from so a result can say where it
     lives. Rebuilt per query rather than cached: A3DR_TABS is extensible at runtime through
     a3drRegisterTab, and a stale index is a tool that cannot be found. */
  function a3drAllCommands(){
    var out=[],seen={},i,j,k,t,p,a;
    for(i=0;i<A3DR_TABS.length;i++){
      t=A3DR_TABS[i];
      for(j=0;j<t.panels.length;j++){
        p=t.panels[j];
        if(p.big)for(k=0;k<p.big.length;k++){
          a=a3drActOf(p.big[k]);
          if(!seen[a]){seen[a]=1;out.push({act:a,tab:t,panel:p.t});}
          if(p.big[k].menu){var m;for(m=0;m<p.big[k].menu.length;m++){
            a=p.big[k].menu[m][0];
            if(!seen[a]){seen[a]=1;out.push({act:a,tab:t,panel:p.t});}
          }}
        }
        if(p.small)for(k=0;k<p.small.length;k++){
          a=p.small[k];
          if(!seen[a]){seen[a]=1;out.push({act:a,tab:t,panel:p.t});}
        }
      }
    }
    return out;
  }
  var A3D_DOCK_BOUND=false;
  function bimBindDock(){
    if(A3D_DOCK_BOUND)return;
    var host=document.getElementById('a3d-dock');
    if(!host)return;
    A3D_DOCK_BOUND=true;
    host.addEventListener('click',function(ev){
      /* __acad3dV130: All tools opens the panel */
      if(ev.target&&ev.target.closest&&ev.target.closest('#a3d-dall')){ev.stopPropagation();bimOpenToolsPanel();return;}
      /* __acad3dV128: the magnifier opens THE command search, not a second one */
      var sbtn=ev.target&&ev.target.closest?ev.target.closest('#a3d-dsearch'):null;
      if(sbtn){
        ev.stopPropagation();
        if(window.openPalette)window.openPalette();
        return;
      }
      /* Any other click inside the dock is a command; the document dispatcher runs it. */
    });
    host.addEventListener('change',function(ev){
      if(ev.target&&ev.target.id==='a3d-discsel'){
        setA3D_DISC_CUR(ev.target.value);
        bimBuildDock();
        a3dToast('Discipline: '+ev.target.options[ev.target.selectedIndex].text);
      }
    });
  }
  document.addEventListener('click',function(ev){
    var t=ev.target;
    if(!t||!t.closest)return;
    var b=t.closest('[data-a3dr]');
    if(!b||!A3D.on)return;
    var ra=b.getAttribute('data-a3dr');
    if(bimRunAct(ra)!==false&&(b.closest('#a3d-dock')||b.closest('#a3d-rupop')))bimActUsed(ra);   /* __acad3dV130 */
  });
  /* __acad3dV128: a ribbon action, run as its button runs it -- by a click, or from the command
     search. false when it was refused or is not a command; anything else ran. */
  function bimRunAct(act){
    if(!(act==='bim:mergewalls'&&bimJoinOurs())&&hubHandOff(act))return true;   /* __acad3dV327: the building's tools are BimCraft's (hub, the owner's D2) */
    if(bimSheetOnScreen()&&!BIM_SHEET_ACTS[act]){a3dToast('That works on the model: go to the Model tab first');return false;}   /* __acad3dV116 */
    /* __acad3dV71: registered commands run first, so a domain pack does not have to reach into
       the 60-branch chain below -- and can deliberately override a built-in for its domain. */
    var xr=a3drExt(act);
    if(xr){
      if(xr.unimpl){a3dToast(a3drLabel(act)+' is not implemented yet');return false;}
      if(xr.run){xr.run(act);return;}
    }
    if(act.indexOf('s:')===0){startSketch(act.slice(2));return;}
    if(act.indexOf('con:')===0){startConstraintTool(act.slice(4));return;}
    if(act==='bim:mergewalls'){bimJoinCommand();return;}   /* __acad3dV413: here only for lines (bimJoinOurs); two walls went to Building above */
    if(act==='p:pad'){openPadDlg('pad');return;}
    if(act==='p:pocket'){openPadDlg('pocket');return;}
    if(act==='bim:property'){openPropertyDlg(null);return;}              /* __acad3dV103 */
    if(act==='bim:propshape'){bimPropertyFromSketch(objById(A3D.sel));return;}
    if(act==='bim:truenorth'){openTrueNorthDlg();return;}
    if(act==='bim:alignment'){bimAlignmentCommand();return;}
    if(act==='bim:sightlines'){bimIsoStart();return;}
    if(act==='bim:facadeopenings'){bimFopOpen();return;}
    if(act==='bim:facadegen'){bimFgOpen();return;}   /* __acad3dV229 */
    if(act==='bim:gpucheck'){bimGcOpen();return;}                     /* __acad3dV219 */
    if(act==='bim:tiles3d'){bimTilOpen();return;}                      /* __acad3dV218 */
    if(act==='bim:wind'){bimWindOpen();return;}
    if(act==='bim:bubbles'){bimPgOpen();return;}                    /* __acad3dV234 */                     /* __acad3dV221 */
    if(act==='bim:formfind'){bimFfOpen();return;}                     /* __acad3dV246 */
    if(act==='bim:field'){bimFldOpen();return;}   /* __acad3dV224 */
    if(act==='bim:fieldreport'){frPanelOpen();return;}   /* __acad3dV363 */
    if(act==='bim:facade'){bimFacOpen();return;}   /* __acad3dV192 */
    if(act==='bim:drone'){bimDrnOpen();return;}                        /* __acad3dV227 */
    if(act==='bim:water'){bimWtrOpen();return;}                        /* __acad3dV220 */
    if(act==='bim:sharing'){bimShrOpen();return;}                      /* __acad3dV217 */
    if(act==='bim:hubsync'){bimHubOpen();return;}                      /* __acad3dV216 */
    if(act==='bim:flows'){bimFlwOpen('flow');return;}                   /* __acad3dV215 */
    if(act==='bim:apps'){bimFlwOpen('apps');return;}
    if(act==='bim:proforma'){bimPfmOpen();return;}                      /* __acad3dV214 */               /* __acad3dV193 */                  /* __acad3dV182 */
    if(act==='bim:usage'){bimUsageCommand();return;}                    /* __acad3dV131 */
    if(act==='bim:makebuilding'){bimMbCommand();return;}                /* __acad3dV365 */
    if(act==='bim:usages'){bimUsageLibraryCommand();return;}
    if(act==='bim:map'){bimMapCommand();return;}                         /* __acad3dV132 */
    if(act==='bim:findaddress'){openFindAddressDlg();return;}
    if(act==='bim:geoimport'){bimGeoImportPick();return;}
    if(act==='m:exportgeojson'){bimGeoExport();return;}
    if(act==='bim:context'){bimCtxFetch();return;}                      /* __acad3dV133 */
    if(act==='bim:datalayers'){bimDataCommand();return;}                /* __acad3dV134 */            /* __acad3dV127 */
    if(act==='bim:dim'){startDimTool();return;}
    if(act==='bim:text'){startTextTool();return;}
    if(act==='bim:section'){startSectionTool();return;}
    if(act==='bim:offset'){openOffsetDlg();return;}
    if(act==='bim:trim'){startTrimTool();return;}
    if(act==='bim:align'){openAlignDlg();return;}
    if(act==='bim:copyup'||act==='bim:copydown'){bimFcCopy(bimFcIds(),act==='bim:copyup'?1:-1,true);return;}   /* __acad3dV391 */
    if(act==='bim:unique'){bimTwFree(bimFcIds());return;}
    if(act==='bim:program'){bimRtOpen(true);return;}   /* __acad3dV392 */
    if(act==='bim:areas'){bimArOpen();return;}
    if(act==='bim:distribute'){bimSpaceEvenly();return;}   /* __acad3dV380 */
    if(act==='bim:setgap'){bimSeAsk();return;}   /* __acad3dV383 */
    if(act==='bim:checkmodel'){openCheckModelDlg();return;}
    if(act==='bim:clonelinked'){openCloneLinkedDlg();return;}
    if(act==='bim:syncclones'){applySyncClones();return;}
    if(A3DR_UNIMPL[act]){a3dToast(a3drLabel(act)+' is not implemented yet');return false;}
    if(act==='bim:famsave'){openSaveAsFamilyDlg();return;}
    if(act==='bim:linkifc'||act==='bim:importcad'){var fi2=document.getElementById('a3d-filein');if(fi2){fi2.value='';fi2.click();}return;}
    if(act==='bim:saveview'){bimSaveCurrentView();return;}
    if(act==='v:walk'){bimWalkCommand();return;}   /* __acad3dV203 */
    if(act==='bim:sheet'){if(!A3D.sheets.length&&bimLoGo())return;if(A3D.sheets.length){bimActivateView('sheet',A3D.activeSheetId&&bimSheetById(A3D.activeSheetId)?A3D.activeSheetId:A3D.sheets[0].id);}else{bimOpenNewSheetDlg();}return;}   /* __acad3dV116 */
    if(act==='bim:titleblock'){bimOpenTitleBlockDlg();return;}
    if(act==='bim:level'){if(typeof openAddLevelDlg==='function')openAddLevelDlg();else a3dToast('Add a level from the Project Browser');return;}
    if(act==='bim:layers'){bimRoRun('tab:layers');return;}   /* __acad3dV408: each opens where it lives */
    if(act==='bim:levels'){A3D_BROWSER_OPEN.storeys=true;bimRoRun('tab:browser');return;}
    if(act==='bim:classification'){openClassificationDlg();return;}
    if(act==='bim:uipanels'){bimUiPanelsMenu();return;}   /* __acad3dV416 */
    if(act==='bim:dimang'){startAngularDimTool();return;}
    if(act==='bim:dimrad'){startRadialDimTool(false);return;}
    if(act==='bim:dimdia'){startRadialDimTool(true);return;}
    if(act==='bim:leader'){startLeaderTool();return;}
    if(act==='v:lengths'){bimPtLengthsToggle();return;}   /* __acad3dV376 */
    if(act==='v:apart'){bimXvCommand();return;}   /* __acad3dV417 */
    if(act==='v:fit'){fitScene();return;}
    if(act==='v:iso'){setView('iso');return;}
    if(act.indexOf('v:')===0){setView(act.slice(2));return;}
    if(act.indexOf('b:')===0){doBool(act.slice(2));return;}
    if(act==='m:del'){delSelection();return;}
    if(act==='m:dup'){duplicateSelection();return;}
    if(act==='m:array'){openArrayDlg();return;}
    if(act==='m:exportpng'){bimExportPNG();return;}
    if(act==='m:exportpdf'){bimExportPDF();return;}
    if(act==='m:exportdxf'){bimExportDXF();return;}
    if(act==='m:exportdwg'){bimExportDWG();return;}   /* __acad3dV252 */
    if(act==='m:exportsvg'){bimExportSVG();return;}
    if(act==='m:exportifc'){bimIfcExport();return;}   /* __acad3dV177 */
    if(act==='m:exportset'){bimXsetAsk();return;}   /* __acad3dV347c */
    if(act==='m:saveproj'){bimFileSave(false);return;}   /* __acad3dV172g */
    if(act==='m:openproj'){bimFileOpen();return;}   /* __acad3dV115: opens in a tab of its own; __acad3dV172g */   /* __acad3dV115: opens in a tab of its own */
    if(act==='m:exitsection'){bimExitSection();return;}
    if(act==='m:flipsection'){bimFlipSection();return;}
    if(act==='bim:mirror'){startMirrorTool();return;}
    if(act==='bim:rotate'){startRotateTool();return;}
    if(act==='bim:polararray'){startPolarArrayTool();return;}
    if(act==='bim:extend'){startExtendTool();return;}
    if(act==='bim:arc'){startArcTool();return;}
    if(act==='bim:fillet'){applyFilletCorner();return;}
    if(act==='bim:chamfer'){startChamferTool();return;}
    if(act==='bim:break'){startBreakTool(false);return;}
    if(act==='bim:lengthen'){startLengthenTool();return;}
    if(act==='bim:scale'){startScaleTool();return;}
    if(act==='bim:presspull'){bimPressPullCommand();return;}   /* __acad3dV123 */
    if(act==='m:desel'){A3D.sel=null;A3D.sel2=null;A3D.selSet=[];refreshTree();paint();return;}
    if(TYPES[act]){openDlg(act);return;}
    return false;
  }
export {
  A3DR_ALL_ICON, A3DR_PIN_ICON, A3DR_SEARCH_ICON, a3drAllCommands, bimBindDock, bimBindDockTips,
  bimDockLabelsOn, bimDockTipData, bimRunAct, bimSetDockLabels, bimTipHide
};
