import { A3D, A3D_DOCS, el } from '../core/state.js';
import { a3dToast, objById } from '../core/app-util.js';
import { A3D_SNAP, doRedo, doUndo } from '../drawing/plan-mode-sketch.js';
import { openPolygonDlg, startArcTool, startSketch } from '../drawing/command-ending.js';
import {
  bimOpenHatchDlg, bimOpenSpacingDlg, startBoundaryTool, startClineTool, startPointTool
} from '../drawing/point-node.js';
import {
  bimBoundaryCommand, bimBreaklineCommand, bimLandXmlExport, bimLandXmlPick, bimTerrainViewCommand
} from '../terrain/breaklines.js';
import {
  bimCutFillCommand, bimCutFillMapCommand, bimGradeCommand, bimSlopeArrowsCommand, bimSpotCommand
} from '../terrain/grading.js';
import {
  bimHistBranches, bimHistCommitCommand, bimHistReveal, setA3D_BR_CMP
} from '../history/branches-merge.js';
import { bimOpNew } from '../history/options-run.js';
import { bimIsProperty, bimPropertyFromSketch, openPropertyDlg } from '../site/property.js';
import {
  bimAlignmentCommand, bimStartProfileViewTool, bimStartStationTool, openSurveyDlg, openTrueNorthDlg
} from '../site/alignment-profile.js';
import { bimFootingsUnderAllColumns } from '../bim/footings.js';
import { bimPgCommand } from '../bim/program-panel.js';
import { bimCycleRoomScheme } from '../bim/room-colour-fill.js';
import { startDimTool, startLeaderTool, startTextTool } from '../annotation/dimensions.js';
import { bimListCommand, startInquiryTool } from '../annotation/inquiry.js';
import { bimCountCommand, bimMassprop, openCalDlg } from '../annotation/inquiry-more.js';
import { openDimStyleDlg, openTextStyleDlg, startDimChainTool } from '../annotation/dim-tools.js';
import { bimFileOpen, bimFileSave } from '../io/file-save.js';
import { bimSelectByRule } from '../layers/select-change.js';
import {
  bimLayAll, bimLayCmdApply, bimLayIso, bimLayMcur, bimLayUniso, bimLayerPrevious, bimSelLayerIds
} from '../layers/layer-commands.js';
import { bimLayerManagerOpen } from '../layers/layer-manager.js';
import { bimUsageCommand, bimUsageLibraryCommand } from '../properties/usages.js';
import { bimStdCommand } from '../properties/site-standards.js';
import {
  bimGeoExport, bimGeoImportPick, bimMapCommand, openFindAddressDlg
} from '../properties/map-address-site-data.js';
import {
  bimDataCommand, bimFindCommand, bimLensCommand, bimSurveyCheckCommand
} from '../properties/context-lod-data.js';
import { BIM_APP_VERSION, bimDocsOpen } from '../ui/guide-versions.js';
import { bimAnalyzeDesign } from '../analysis/design-study.js';
import {
  bimRainCommand, bimResultLayerAdd, bimSimClear, bimSolarCommand, bimSunHoursCommand
} from '../analysis/results-layers.js';
import { bimAnalyzeCommandTab, bimAnzView, bimSaGoto } from '../analysis/analyze-tab.js';
import { bimWindCommand } from '../analysis/wind-panel.js';
import { bimAnimPlay } from '../site-analysis/motion.js';
import { bimSiteAnalyze } from '../site-analysis/analyze-site.js';
import { bimClimFetch } from '../site-analysis/climate-data.js';
import { A3D_ZN, bimZnBuild } from '../site-analysis/zoning-envelope.js';
import { bimAccFetch } from '../site-analysis/access-data.js';
import { bimSaRefresh, refreshProps } from '../site-analysis/panel.js';
import { bimTrCommand } from '../simulation/traffic-ui.js';
import { bimAwEnter, bimAwTraffic } from '../site-analysis/analysis-workspace.js';
import { bimPkStart } from '../site-tools/parking-lot-run.js';
import { bimLsStart } from '../site-tools/lot-split-run.js';
import { bimTpOpen } from '../site-tools/start-kinds-run.js';
import { bimMbCommand } from '../site-tools/mass-building-run.js';
import { bimTlCommand } from '../site-tools/panel.js';
import { bimExportDWG } from '../io/dwg-io.js';
import { bimXattach, openXrefDlg } from '../io/xref.js';
import {
  bimOcctBoolean, bimOcctExportStep, bimOcctLoft, startOcctEdges, startOcctExtrude, startOcctRevolve,
  startOcctShell
} from '../solids/occt-tools.js';
import {
  bimOcctSweep, startOcctDraft, startOcctPattern, startOcctThickness
} from '../solids/occt-features.js';
import { openViewbaseDlg } from '../solids/occt-views.js';
import { bimMeshRepairCommand, bimMeshToSolidCommand } from '../editing/mesh-repair.js';
import { openBomDlg, openJointDlg } from '../assembly/joints.js';
import { bimSkpPick } from '../io/sketchup-import.js';
import { bimGltfExport, bimGltfPick } from '../io/gltf.js';
import { bimIfcPick } from '../io/ifc-full.js';
import { bimCraftAppCommand, bimIfcExport } from '../bim/bimcraft-app.js';
import { civilCraftAppCommand } from '../civil/civilcraft-app.js';
import { cadCraftAppCommand } from '../cad/cadcraft-app.js';
import { partCraftAppCommand } from '../parts/partcraft-app.js';
import { takeoffCraftAppCommand } from '../takeoff/takeoffcraft-app.js';
import { modelCraftAppCommand } from '../model/modelcraft-app.js';
import { detailCraftAppCommand } from '../detail/detailcraft-app.js';
import { bimHvCommand } from '../xr/hand-view.js';
import { bimRvCommand } from '../render/rendered-view.js';
import { bimHsCommand } from '../render/headset-view.js';
import { bimBenchmark, bimGraphicsCommand } from '../render/webgpu.js';
import { bimCtxFetch, bimCtxRemove } from '../map/surroundings-3d.js';
import { bimLodCheck } from '../map/lod-solids.js';
import { bimCityJsonExport, bimCityJsonPick } from '../map/cityjson.js';
import { bimDlStart } from '../map/site-draw-run.js';
import { paint } from '../map/terrain-3d.js';
import { bimFacCommand } from '../map/facade-panel.js';
import { bimWalkCommand } from '../walk/walk-mode.js';
import { bimSetSnap, bimSyncSnapPill } from '../ui/shortcuts.js';
import { bimGizmoCommand } from '../gizmo/gizmo-handles.js';
import { bimPressPullCommand } from '../editing/faces-push-pull.js';
import { bimSeAsk, bimSpaceEvenly } from '../editing/space-evenly-run.js';
import { bimOmShowAll } from '../editing/object-menu-run.js';
import { startConstraintTool } from '../drawing/sketch-constraints.js';
import { delSelection, duplicateSelection } from '../editing/selection-tools.js';
import { bimFcCopy, bimFcIds, bimTwFree } from '../editing/floor-copy.js';
import { bimSmOnlyKeys, bimSmSameKeys } from '../editing/quick-picks.js';
import { bimCbCopy, bimCbHere } from '../editing/clipboard.js';
import { startMirrorTool, startPolarArrayTool, startRotateTool } from '../editing/precision-editing.js';
import { bimTogglePolar, openOsnapDlg } from '../drawing/object-snaps.js';
import {
  bimDmSelIds, bimExplodeSelection, bimJoinCommand, bimOverkill, openDrawOrderDlg, startCopyTool,
  startMatchPropTool, startMoveTool, startStretchTool
} from '../editing/drafting-modify.js';
import { startDonutTool, startWipeoutTool } from '../drawing/hatch-more.js';
import {
  applyFilletCorner, openAlignDlg, openArrayDlg, openOffsetDlg, startBreakTool, startChamferTool,
  startExtendTool, startLengthenTool, startScaleTool, startTrimTool
} from '../editing/modify-toolbox.js';
import { bimOpenLibraryAt } from '../assets/library.js';
import { bimShellSetTab, fitScene } from '../ui/tool-palette.js';
import { startSectionTool } from '../views/section-tool.js';
import { bimDocsClose } from '../assets/templates.js';
import { openSheetDlg } from '../views/spreadsheet.js';
import { bimToggleAreaPlan, bimToggleSun } from '../site/shadows.js';
import { bimFldCommand } from '../site/field-panel.js';
import { frCommand } from '../field/fr-panel.js';
import { openSaveBlockDlg } from '../assets/blocks.js';
import { bimAttedit, openAttdefDlg } from '../assets/block-attribs.js';
import { openBcloseDlg, openBeditDlg } from '../assets/block-editor.js';
import { openMaterialsDlg } from '../assets/material-browser.js';
import { A3D_VIEW } from '../views/saved-views.js';
import { bimRtOpen } from '../bim/room-table-run.js';
import { bimArOpen } from '../bim/area-panel-run.js';
import { bimXvCommand } from '../views/explode-view.js';
import { bimSheetById } from '../sheets/sheets.js';
import { bimSheetOnScreen, bimShowModel } from '../sheets/present.js';
import { bimPrintSheet, bimSetModelSpace, bimSetPaperSpace } from '../sheets/viewports.js';
import { bimLayoutNew } from '../sheets/layout-tabs.js';
import { bimLoOpenSheet } from '../sheets/layout-open.js';
import { bimBoardShow } from '../sheets/boards.js';
import { bimExportPDF } from '../sheets/plan-print.js';
import { bimOcOpen } from '../sheets/design-options.js';
import { bimPresentDesign } from '../sheets/design-present.js';
import { bimVdUpdate } from '../sheets/views-panel-run.js';
import { refreshTree } from '../sheets/presentation-panel.js';
import { bimOpenToolsPanel } from '../ui/discipline-tabs.js';
import { bimViewGo } from '../ui/view-tabs.js';
import { bimPbMenu } from '../ui/path-bar.js';
import { bimStwNew } from '../ui/start-window-run.js';
import { bimLnkOpen } from '../io/look-link-run.js';
import { bimClOpen } from '../ai/claude-link-run.js';
import { bimAsOpen } from '../ai/assist-ui.js';
import { bimLkLight, bimLkSet } from '../ui/light-look.js';
import { bimCsClean, bimCsMenu } from '../ui/clean-screen.js';
import { bimWfOpen } from '../workflow/wf-panel.js';
import { hubHandOffCmd } from '../hub/hub.js';
import { bimCmdHandOff } from './command-catalogue.js';
import { bimDesignPanelOpen } from './design-tools.js';

  /* ================= __acad3dV86: the command palette runs against the BIM engine =========

     Every entry here was driven before it was listed. A command with no BIM implementation is
     NOT in this table and therefore is not offered by the palette -- that is the point. */
  /* __acad3dV115: PLOT plots what is on screen, as AutoCAD's does: the open sheet goes to the print
     dialog as vector, and model space goes to PDF -- AutoCAD's default plotter is a PDF writer too. */
  function bimPlot(){
    if(el.sheetview&&el.sheetview.classList.contains('open')&&bimSheetById(A3D.activeSheetId)){bimPrintSheet();return;}
    bimExportPDF();
  }
  /* __acad3dV115: the only commands that make sense with no project current */
  var BIM_START_CMDS={newProject:1,openJson:1};
  var BIM_SHEET_CMDS={saveJson:1,saveJsonAs:1,openJson:1,newProject:1,closeProject:1,undo:1,redo:1,print:1,   /* __acad3dV116 */
    newSheet:1,modelTab:1,mspace:1,pspace:1,shortcuts:1,layers:1};   /* __acad3dV121: LAYER works on a sheet, as AutoCAD's does */
  var BIM_SHEET_ACTS={'bim:sheet':1,'bim:titleblock':1,'bim:projinfo':1,'bim:uipanels':1,'m:saveproj':1,'m:openproj':1};
  var BIM_CMD_MAP={
    line:function(){startSketch('line');},
    poly:function(){startSketch('poly');},
    rect:function(){startSketch('rect');},
    circle:function(){startSketch('circle');},
    text:function(){startTextTool();},
    leader:function(){startLeaderTool();},
    bimDims:function(){startDimTool();},
    measure:function(){startDimTool();},
    trim:function(){startTrimTool();},
    /* __acad3dV87: rotate, arrayRect and arrayPolar, reachable from the command line. A working
       tool that no command can start is the same leftover as a control that no longer does
       anything. */
    arc:function(){startArcTool();},          /* __acad3dV88 */
    polygon:function(){openPolygonDlg();},    /* __acad3dV93 */
    /* __acad3dV95: the BIM toolset, reachable from the command line. */
    room:bimBuildingCmd('room'),
    roomtag:bimBuildingCmd('roomtag'),          /* __acad3dV101 */
    roomtagall:bimBuildingCmd('roomtagall'),         /* __acad3dV101 */
    colourby:function(){bimLensCommand();},          /* __acad3dV136 */
    roomcolor:function(){bimCycleRoomScheme();},       /* __acad3dV105 */
    areaplan:function(){bimToggleAreaPlan();},        /* __acad3dV105b */
    sunstudy:function(){bimToggleSun();},             /* __acad3dV107 */
    workflow:function(){bimWfOpen();},                /* __acad3dV350a: notes, tasks, timer, calendar */
    wfrecords:function(){bimWfOpen('records');},
    wfpeople:function(){bimWfOpen('people');},        /* __acad3dV350d: contacts and the call log */
    wfapps:function(){bimWfOpen('apps');},            /* __acad3dV350c: clash checks, office standard, Quick Kits, site instructions, BCF, review link */      /* __acad3dV350b: restore points, issue a set, report binder */
    survey:function(){openSurveyDlg();},              /* __acad3dV108 */
    surveycheck:function(){bimSurveyCheckCommand();},  /* __acad3dV138 */
    breakline:function(){if(!hubHandOffCmd('breakline'))bimBreaklineCommand();},      /* __acad3dV144 */
    grade:function(){if(!hubHandOffCmd('grade'))bimGradeCommand();},              /* __acad3dV145 */
    commit:function(){bimHistCommitCommand();},        /* __acad3dV146 */
    history:function(){bimHistReveal(false);},
    branch:function(){bimHistReveal(false);setTimeout(function(){var i=document.querySelector('#a3d-propsbody [data-brname]');if(i)i.focus();},0);},   /* __acad3dV151 */
    merge:function(){bimHistReveal(false);if(bimHistBranches().length<2)a3dToast('There is one branch: start another with BRANCH');},
    comparebranches:function(){setA3D_BR_CMP(true);bimHistReveal(false);},
    graphics:function(){bimGraphicsCommand();},   /* __acad3dV153 */
    render:function(){bimRvCommand();},   /* __acad3dV194 */
    headset:function(){bimHsCommand();},   /* __acad3dV274 */
    hands:function(){bimHvCommand();},   /* __acad3dV276 */
    field:function(){bimFldCommand();},   /* __acad3dV224 */
    fieldreport:function(){frCommand();},   /* __acad3dV363 */
    facade:function(){bimFacCommand();},   /* __acad3dV192 */
    wind:function(){bimWindCommand();},
    modelgraph:function(){bimDesignPanelOpen('model');},
    designtools:function(){bimDesignPanelOpen('tools');},
    layouts:function(){bimDesignPanelOpen('layout');},
    sitedesign:function(){bimDesignPanelOpen('site');},
    bubbles:function(){bimPgCommand();},   /* __acad3dV234 */   /* __acad3dV221 */
    explodeview:function(){bimXvCommand();},   /* __acad3dV275 */
    walk:function(){bimWalkCommand();},   /* __acad3dV203 */
    sheetlayout:function(){if(A3D_VIEW.kind!=='sheet'){a3dToast('Open a sheet first: SHEETLAYOUT opens the sheet on screen as a layout');return;}bimLoOpenSheet(A3D.activeSheetId);},   /* __acad3dV175c */
    benchmark:function(){bimBenchmark();},   /* __acad3dV155 */
    cutfill:function(){bimCutFillCommand();},
    cutfillmap:function(){bimCutFillMapCommand();},
    spotelev:function(){bimSpotCommand();},
    slopearrows:function(){bimSlopeArrowsCommand();},
    terrainboundary:function(){if(!hubHandOffCmd('terrainboundary'))bimBoundaryCommand();},
    slopemap:function(){bimTerrainViewCommand('slope');},
    elevationmap:function(){bimTerrainViewCommand('elevation');},
    aspectmap:function(){bimTerrainViewCommand('aspect');},
    terrainviewoff:function(){bimTerrainViewCommand('');},
    landxmlout:function(){bimLandXmlExport(null);},
    landxmlin:function(){bimLandXmlPick();},
    footing:bimBuildingCmd('footing'),  /* __acad3dV102 */
    footingall:function(){bimFootingsUnderAllColumns();},
    wallfoundation:bimBuildingCmd('wallfoundation'),
    foundslab:bimBuildingCmd('foundslab'),
    propertyline:function(){openPropertyDlg(null);},                                   /* __acad3dV103 */
    propertyshape:function(){bimPropertyFromSketch(objById(A3D.sel));},
    propertyedit:function(){var o=objById(A3D.sel);if(bimIsProperty(o))openPropertyDlg(o);else a3dToast('Select a property line to edit');},
    truenorth:function(){openTrueNorthDlg();},
    floorTool:bimBuildingCmd('floorTool'),
    ceilingTool:bimBuildingCmd('ceilingTool'),
    roofTool:bimBuildingCmd('roofTool'),
    stairTool:bimBuildingCmd('stairTool'),
    columnTool:bimBuildingCmd('columnTool'),
    beamTool:bimBuildingCmd('beamTool'),
    doorTool:bimBuildingCmd('doorTool'),
    windowTool:bimBuildingCmd('windowTool'),
    gridline:bimBuildingCmd('gridline'),
    sectionTool:function(){startSectionTool();},
    hatch:function(){bimOpenHatchDlg('new');},     /* __acad3dV96 */
    hatchedit:function(){bimOpenHatchDlg('edit');},/* __acad3dV96 */
    boundary:function(){startBoundaryTool();},/* __acad3dV95 */
    xline:function(){startClineTool(false);}, /* __acad3dV94 */
    ray:function(){startClineTool(true);},    /* __acad3dV94 */
    pointTool:function(){startPointTool();},  /* __acad3dV93 */
    divide:function(){bimOpenSpacingDlg('divide');},     /* __acad3dV93 */
    measurePts:function(){bimOpenSpacingDlg('measure');},/* __acad3dV93 */
    wall:bimBuildingCmd('wall'),        /* __acad3dV90: built in V5, unreachable until now */
    extend:function(){startExtendTool();},
    'break':function(){startBreakTool(false);},
    breakat:function(){startBreakTool(true);},
    lengthen:function(){startLengthenTool();},
    chamfer:function(){startChamferTool();},
    fillet:function(){applyFilletCorner();},
    scale:function(){startScaleTool();},
    gizmo:function(){bimGizmoCommand();},     /* __acad3dV110 */
    presspull:function(){bimPressPullCommand();},   /* __acad3dV123 */
    blockmake:function(){openSaveBlockDlg();},                   /* __acad3dV124 */
    analyze:bimBuildingCmd('analyze'),   /* __acad3dV333: BimCraft's analysis */
    analyses:function(){bimAnalyzeCommandTab();},                 /* __acad3dV141 */
    docs:function(){bimDocsOpen('index.html');},                  /* __acad3dV142 */
    sunhours:function(){bimSunHoursCommand();},                   /* __acad3dV143 */
    solar:function(){bimSolarCommand();},
    analyzedesign:function(){bimAnalyzeDesign();},               /* __acad3dV366 */
    presentdesign:function(){bimPresentDesign();},               /* __acad3dV367 */
    newoption:function(){bimOpNew('copy');},                     /* __acad3dV369 */
    options:function(){bimOcOpen()||bimPbMenu();},
    rainflow:function(){if(!hubHandOffCmd('rainflow'))bimRainCommand(null);},
    simclear:function(){var n=bimSimClear();a3dToast(n?'Simulations cleared':'No simulation to clear');},
    releasenotes:function(){bimDocsOpen('changelog.html',BIM_APP_VERSION.v.toLowerCase());},
    alignment:function(){if(!hubHandOffCmd('alignment'))bimAlignmentCommand();}   /* __acad3dV337b: these civil tools are CivilCraft's (hub) */,
    usage:function(){bimUsageCommand();},                        /* __acad3dV131 */
    usages:function(){bimUsageLibraryCommand();},
    makebuilding:function(){bimMbCommand();},                    /* __acad3dV365 */
    map:function(){bimMapCommand();},                            /* __acad3dV132 */
    findaddress:function(){openFindAddressDlg();},
    standards:function(){bimStdCommand();},                      /* __acad3dV167 */
    geoimport:function(){if(!hubHandOffCmd('geoimport'))bimGeoImportPick();},
    geoexport:function(){if(!hubHandOffCmd('geoexport'))bimGeoExport();},
    context:function(){bimCtxFetch();},                          /* __acad3dV133 */
    siteanalysis:function(){bimAnzView();},                      /* __acad3dV158; __acad3dV162: Analyze is one list */
    siteworkspace:function(){bimAwEnter();},                     /* __acad3dV171b: the analysis workspace */
    analyzesite:function(){bimAnzView();bimSiteAnalyze('');},   /* __acad3dV164 */
    animplay:function(){bimAnimPlay();},   /* __acad3dV170 */
    traffic:function(){if(bimTrCommand(true))bimAwTraffic();else bimSaGoto('access');},   /* __acad3dV171; __acad3dV171b: in focus in the workspace */
    trafficoff:function(){bimTrCommand(false);},
    sitetools:function(){bimTlCommand('history');},tlbuffer:function(){bimTlCommand('buffer');},tldistance:function(){bimTlCommand('distance');},   /* __acad3dV172 */
    tlslope:function(){bimTlCommand('slopecls');},tlexclude:function(){bimTlCommand('exclude');},tlsuit:function(){bimTlCommand('suit');},
    tllocate:function(){bimTlCommand('locate');},tlsynth:function(){bimTlCommand('synth');},tlcapacity:function(){bimTlCommand('capacity');},
    climate:function(){bimBoardShow('climate');},                     /* __acad3dV162: the board's page in the set */
    zoning:function(){A3D_ZN.edit=true;bimSaGoto('legal');bimSaRefresh(true);},   /* __acad3dV160; __acad3dV162: in Legal */
    envelope:function(){bimZnBuild();},
    zoningboard:function(){bimBoardShow('zoning');},                           /* __acad3dV159 */
    climateget:function(){bimClimFetch();},                      /* __acad3dV159 */
    accessget:function(){bimAccFetch();},                        /* __acad3dV161 */
    access:function(){bimBoardShow('access');},
    walktimes:function(){bimResultLayerAdd('walk');},
    contextremove:function(){bimCtxRemove();},
    lodcheck:function(){bimLodCheck();},              /* __acad3dV139 */
    cityjsonout:function(){bimCityJsonExport();},
    cityjsonin:function(){bimCityJsonPick();},
    ifcin:function(){bimIfcPick();},   /* __acad3dV196 */
    review:function(){bimShellSetTab('bimcraft');},   /* __acad3dV334: IFC files are looked at in the BIM mode (Review retired) */
    design:function(){bimShellSetTab('bimcraft');},   /* __acad3dV332: DESIGN opens the BIM mode, where the building is edited */
    bimcraft:function(){bimCraftAppCommand();},   /* __acad3dV309 */
    civilcraft:function(){civilCraftAppCommand();},   /* __acad3dV337 */
    cadcraft:function(){cadCraftAppCommand();},   /* __acad3dV338 */
    partcraft:function(){partCraftAppCommand();},   /* __acad3dV339 */
    takeoffcraft:function(){takeoffCraftAppCommand();},   /* __acad3dV341 */
    markupcraft:function(){bimViewGo('sheets');},   /* __acad3dV426: a sheet's own markup tools */
    modelcraft:function(){modelCraftAppCommand();},   /* __acad3dV343 */
    detailcraft:function(){detailCraftAppCommand();},   /* __acad3dV344 */
    gltfin:function(){bimGltfPick();},   /* __acad3dV195 */
    gltfout:function(){bimGltfExport();},
    ifcout:function(){bimIfcExport();},
    dwgout:function(){bimExportDWG();},   /* __acad3dV252 */   /* __acad3dV177 */
    skpin:function(){bimSkpPick();},                  /* __acad3dV163 */
    finddata:function(){bimFindCommand();},                      /* __acad3dV135 */
    datalayers:function(){bimDataCommand();},                    /* __acad3dV134 */                /* __acad3dV127 */
    profileview:function(){if(!hubHandOffCmd('profileview'))bimStartProfileViewTool();},
    stationoffset:function(){if(!hubHandOffCmd('stationoffset'))bimStartStationTool();},
    blockinsert:function(){bimOpenLibraryAt('blocks');},
    assets:function(){bimOpenLibraryAt(null);},
    rotate:function(){startRotateTool();},
    arrayRect:function(){openArrayDlg();},
    arrayPolar:function(){startPolarArrayTool();},
    align:function(){openAlignDlg();},
    distribute:function(){bimSpaceEvenly();},   /* __acad3dV380 */
    setGap:function(){bimSeAsk();},   /* __acad3dV383 */
    copyUp:function(){bimFcCopy(bimFcIds(),1,true);},   /* __acad3dV391 */
    lightLook:function(){bimLkSet(!bimLkLight());},   /* __acad3dV394 */
    panelLayouts:function(){if(bimCsClean())setTimeout(function(){bimCsMenu('layouts');},0);else a3dToast('Panel layouts are in the Menu of the clean screen');},
    updateViews:function(){bimVdUpdate();},
    clipCopy:function(){bimCbCopy();},   /* __acad3dV393 */
    clipPaste:function(){bimCbHere();},
    selSame:function(){bimSmSameKeys();},
    isolateObjs:function(){bimSmOnlyKeys();},
    showAllObjs:function(){bimOmShowAll();},
    copyDown:function(){bimFcCopy(bimFcIds(),-1,true);},
    makeUnique:function(){bimTwFree(bimFcIds());},
    program:function(){bimRtOpen(true);},   /* __acad3dV392 */
    areas:function(){bimArOpen();},
    drawLot:function(){bimDlStart();},   /* __acad3dV386 */
    parking:function(){bimPkStart();},   /* __acad3dV396 */
    splitLot:function(){bimLsStart();},   /* __acad3dV397 */
    assistant:function(){bimAsOpen();},connectClaude:function(){bimClOpen();},   /* __acad3dV398 */
    lookLink:function(){bimLnkOpen();},   /* __acad3dV401 */
    startTemplate:function(){bimTpOpen();},   /* __acad3dV385 */
    join:function(){bimJoinCommand();},   /* __acad3dV250: polylines first, then walls */
    moveTool:function(){startMoveTool();},
    dimbase:function(){startDimChainTool('base');},   /* __acad3dV258 */
    dimcont:function(){startDimChainTool('cont');},
    dimord:function(){startDimChainTool('ord');},
    dimstyle:function(){openDimStyleDlg();},
    textstyle:function(){openTextStyleDlg();},   /* __acad3dV259 */
    attdef:function(){openAttdefDlg();},   /* __acad3dV260 */
    donut:function(){startDonutTool();},   /* __acad3dV265 */
    bedit:function(){openBeditDlg();},
    xattach:function(){bimXattach();},
    xref:function(){openXrefDlg();},
    bclose:function(){openBcloseDlg();},
    circlettr:function(){startSketch('circlettr');},
    wipeout:function(){startWipeoutTool();},
    occtextrude:function(){startOcctExtrude();},   /* __acad3dV264: the solid tools, on OpenCASCADE */
    filletedge:function(){startOcctEdges('fillet');},
    chamferedge:function(){startOcctEdges('chamfer');},
    occtshell:function(){startOcctShell();},
    occtrevolve:function(){startOcctRevolve();},
    occtloft:function(){bimOcctLoft();},
    solidunion:function(){bimOcctBoolean('fuse');},
    solidsubtract:function(){bimOcctBoolean('cut');},
    solidintersect:function(){bimOcctBoolean('intersect');},
    exportstep:function(){bimOcctExportStep();},
    materials:function(){openMaterialsDlg();},   /* __acad3dV268 */
    spreadsheet:function(){openSheetDlg();},   /* __acad3dV269 */
    meshrepair:function(){bimMeshRepairCommand();},   /* __acad3dV271 */
    viewbase:function(){openViewbaseDlg();},   /* __acad3dV272 */
    joint:function(){openJointDlg();},   /* __acad3dV273 */
    bom:function(){openBomDlg();},
    meshtosolid:function(){bimMeshToSolidCommand();},
    gctangent:function(){startConstraintTool('tangent');},   /* __acad3dV267 */
    dcradius:function(){startConstraintTool('radius');},
    dcdiameter:function(){startConstraintTool('diameter');},
    gcpointonarc:function(){startConstraintTool('pointonarc');},
    occtdraft:function(){startOcctDraft();},   /* __acad3dV266 */
    occtsweep:function(){bimOcctSweep();},
    occtpattern:function(){startOcctPattern();},
    occtthickness:function(){startOcctThickness();},
    massprop:function(){bimMassprop();},   /* __acad3dV262 */
    countblocks:function(){bimCountCommand();},
    cal:function(){openCalDlg();},
    attedit:function(){bimAttedit();},
    layiso:function(){bimLayIso();},   /* __acad3dV256 */
    layuniso:function(){bimLayUniso();},
    layoff:function(){bimLayCmdApply(bimSelLayerIds(),'visible',false,{none:'LAYOFF: select objects on the layers to turn off',done:'LAYOFF: # layer(s) turned off'});},
    layfrz:function(){bimLayCmdApply(bimSelLayerIds(),'frozen',true,{none:'LAYFRZ: select objects on the layers to freeze',done:'LAYFRZ: # layer(s) frozen'});},
    laylck:function(){bimLayCmdApply(bimSelLayerIds(),'locked',true,{none:'LAYLCK: select objects on the layers to lock',done:'LAYLCK: # layer(s) locked'});},
    layon:function(){bimLayAll('visible',true,'LAYON');},
    laythw:function(){bimLayAll('frozen',false,'LAYTHW');},
    layulkall:function(){bimLayAll('locked',false,'LAYULK');},
    laymcur:function(){bimLayMcur();},
    layerp:function(){bimLayerPrevious();},
    inqid:function(){startInquiryTool('id');},   /* __acad3dV255 */
    inqdist:function(){startInquiryTool('dist');},
    inqarea:function(){startInquiryTool('area');},
    inqlist:function(){bimListCommand();},
    circle2p:function(){startSketch('circle2p');},   /* __acad3dV253 */
    circle3p:function(){startSketch('circle3p');},
    ellipse:function(){startSketch('ellipse');},
    revcloud:function(){startSketch('revcloud');},
    copyTool:function(){startCopyTool();},
    stretch:function(){startStretchTool();},
    explode:function(){bimExplodeSelection();},
    overkill:function(){bimOverkill(bimDmSelIds());},
    draworder:function(){openDrawOrderDlg();},
    matchprop:function(){startMatchPropTool();},
    mirror:function(){startMirrorTool();},
    offset:function(){openOffsetDlg();},
    duplicate:function(){duplicateSelection();},
    del:function(){delSelection();},
    zoomFit:function(){fitScene();},
    layers:function(){bimLayerManagerOpen();},   /* __acad3dV121: LAYER, listed since V86 and never run */
    selAll:function(){bimSelectByRule(A3D.objs);},   /* __acad3dV121: AutoCAD's ALL -- frozen and locked layers left out */
    selNone:function(){
      A3D.sel=null;A3D.sel2=null;A3D.selSet=[];
      refreshTree();refreshProps();paint();
    },
    bimSnap:function(){bimSetSnap({point:!A3D_SNAP.point});bimSyncSnapPill();paint();
      a3dToast('Object snap '+(A3D_SNAP.point?'on':'off'));},
    bimOrtho:function(){bimSetSnap({ortho:!A3D_SNAP.ortho});bimSyncSnapPill();paint();
      a3dToast('Ortho '+(A3D_SNAP.ortho?'on':'off'));},
    osnapSettings:function(){openOsnapDlg();},   /* __acad3dV249 */
    polar:function(){bimTogglePolar();},
    grid:function(){bimSetSnap({grid:!A3D_SNAP.grid});bimSyncSnapPill();paint();
      a3dToast('Grid snap '+(A3D_SNAP.grid?'on':'off'));},
    /* __acad3dV115: the document commands, which the quick-access bar's Save, Open, Undo, Redo and
       Plot run. */
    saveJson:function(){bimFileSave(false);},   /* __acad3dV172g: to its file where the browser can (D2) */
    saveJsonAs:function(){bimFileSave(true);},   /* __acad3dV172g: SAVEAS, plain or compressed (G3) */
    newSheet:function(){bimLayoutNew();},          /* __acad3dV116: LAYOUT */
    modelTab:function(){bimShowModel();},          /* __acad3dV116: MODEL */
    mspace:function(){bimSetModelSpace(null);},    /* __acad3dV116: MSPACE */
    pspace:function(){if(!bimSetPaperSpace()&&!bimSheetOnScreen())a3dToast('PSPACE works on a sheet: open one from Presentation, at the left');},   /* __acad3dV116 */
    openJson:function(){bimFileOpen();},   /* __acad3dV172g */
    newProject:function(){bimStwNew();},
    closeProject:function(){bimDocsClose(A3D_DOCS.active);},
    undo:function(){doUndo();},
    redo:function(){doRedo();},
    print:function(){bimPlot();},
    /* Opens the V85 sheet through its own rail button, so there is one shortcuts sheet with one
       renderer rather than a second copy that could drift from the first. */
    shortcuts:function(){
      bimOpenToolsPanel();   /* __acad3dV130: the panel; already open, it stays open (the one guard is there) */
    }
  };
  window.__a3dCmdSupported=function(act){return !!BIM_CMD_MAP[act];};
/* __acad3dV331: the building's tools are BimCraft's (plan-building-handover.md): their typed names stay, and go to
   BimCraft's tool as the ribbon's buttons do (__a3dRunCmd hands them off first; this is the answer when it cannot) */
function bimBuildingCmd(cad){
  return function(){if(!bimCmdHandOff(cad))a3dToast('That tool is in the BIM mode: open BIM from the left rail');};
}

export { BIM_CMD_MAP, BIM_SHEET_ACTS, BIM_SHEET_CMDS, BIM_START_CMDS };
