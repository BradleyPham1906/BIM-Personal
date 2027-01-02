import { A3D, el } from '../core/state.js';
import { objById } from '../core/app-util.js';
import { camVecs } from '../core/mesh-primitives.js';
import {
  A3D_TYPING, bimClinesOnPlane, bimEnterDraftingMode, bimObjOffset, pushUndo
} from '../drawing/plan-mode-sketch.js';
import { startPolygonTool } from '../drawing/command-ending.js';
import {
  BIM_SKETCH_KEYS, bimCommitTypedPoint, bimSetArcMode, bimSketchKeyFor, skPlacePoint
} from '../drawing/drawing-input.js';
import {
  bimAddCline, bimAddPoint, bimApplyBoundary, bimApplyDivide, bimApplyHatchAt, bimApplyHatchEdit,
  bimApplyMeasure, bimClineReadyDir, bimDivideSource, bimHatchDefaults, bimIsPoint, bimPointMarkerSegs,
  bimSketchOutline
} from '../drawing/point-node.js';
import { bimGetActiveLevel } from '../bim/levels-walls-floors.js';
import {
  bimOpChanged, bimOpDelete, bimOpList, bimOpNew, bimOpOpen, bimOpRename
} from '../history/options-run.js';
import {
  bimFormatBearing, bimLegsFromRing, bimParseBearing, bimParseLegs, bimSetbackRing, bimTraverse
} from '../survey/survey-arithmetic.js';
import {
  bimIsProperty, bimPropertyFromSketch, bimPropertyGeometry, bimSetbackViolations
} from '../site/property.js';
import { bimSetTrueNorth } from '../site/alignment-profile.js';
import {
  bimPickGrid, bimRenameGrid, bimSelectGrid, bimSelectedGrid, bimSetGridEnds
} from '../bim/grid-editing.js';
import {
  bimAddFootingUnder, bimFootingOf, bimFootingVolume, bimFootingsUnderAllColumns, bimFoundationSlabAt
} from '../bim/footings.js';
import {
  bimIsLocked, bimSetLocked, bimTryRecoverWallFromRectProfile, buildWallSolid
} from '../bim/import-compliance.js';
import {
  BIM_HATCH_PATTERNS, bimApplyTypeToInstances, bimAssignTypeTo, bimEnsureTypes, bimFindType,
  bimPatternRotation
} from '../bim/type-instance-params.js';
import {
  bimBoundaryEdges, bimFindEnclosingWallFace, bimFindRoomBoundaryAt, bimPointInPoly, bimPolyArea
} from '../bim/rooms.js';
import { bimNextRoomNumber, bimSetRoomField } from '../bim/room-colour-fill.js';
import { bimRoomLabelPoint, bimRoomTagText, bimRoomTagged, bimTagRoomAt } from '../bim/room-tags.js';
import {
  bimCircleFrom3Points, bimComputeAngularDim, bimCreateAngularDim, bimCreateDim, bimCreateLeader,
  bimCreateRadialDim, bimCreateTextLabel
} from '../annotation/dimensions.js';
import { bimDimStyle, bimTextStyle } from '../annotation/dim-tools.js';
import { bimBuildSimplePdf } from '../annotation/annotation-pick.js';
import {
  bimBuildProjectEnvelope, bimExportProjectFile, bimImportProjectFile, bimParseProjectEnvelope
} from '../io/project-file.js';
import { bimRectFootprint } from '../bim/columns-openings.js';
import { bimBuildDXF, bimExportDXF } from '../io/export-mappings.js';
import { bimFloorProfileFrom, buildFloorSolid } from '../bim/ceiling-floor-profile.js';
import { bimFindRoofBoundaryAt, buildRoofSolid } from '../bim/roofs.js';
import {
  bimBuildStairGuardMesh, bimBuildStairLayout, bimBuildStairPathGeometry, buildStairSolid
} from '../bim/stairs.js';
import { bimLayerByName } from '../layers/select-change.js';
import { bimBldUseChange } from '../properties/building-usage.js';
import { bimGeoPublicState } from '../properties/map-address-site-data.js';
import { bimDsAll, bimDsStudy } from '../analysis/design-solids.js';
import { bimAnalyzeDesign, bimDesignRec, bimDesignText } from '../analysis/design-study.js';
import { A3D_WIND, bimWindSetup } from '../analysis/wind-panel.js';
import { refreshProps } from '../site-analysis/panel.js';
import {
  bimMnFill, bimMnFits, bimMnList, bimMnNew, bimMnOf, bimMnSet
} from '../site-tools/mass-numbers-run.js';
import { bimMassToBuilding } from '../site-tools/mass-building-run.js';
import { bimMbMake, bimMbNow, bimMbPlain, bimMbUnmake, bimMbUpdate } from '../site-tools/mass-remake.js';
import { bimImportDXF } from '../io/import-dxf.js';
import { bimXrefList } from '../io/xref.js';
import { A3D_OCCT, bimOcctIsSolid, bimOcctShapeOf } from '../solids/occt-adapter.js';
import {
  BIM_GLTF, bimGltfArrays, bimGltfElements, bimGltfExportBytes, bimGltfFeatureEdges, bimGltfGather,
  bimGltfHex, bimGltfImportBuffer, bimGltfParts, bimGltfWeld, bimGltfWhy
} from '../io/gltf.js';
import { BIM_IFC, bimIfcClass, bimIfcImportBuffer, bimIfcPropsHtml } from '../io/ifc-full.js';
import { bimTorCompare, bimTorGuidValid } from '../io/ifc-review.js';
import { A3D_TOE, bimToeLoad, bimToeRead } from '../io/thatopen-runtime.js';
import {
  A3D_BCA, bimCraftAppBring, bimCraftAppIfcText, bimCraftAppLoad, bimCraftAppPut, bimCraftAppSend
} from '../bim/bimcraft-app.js';
import { A3D_CCA, civilCraftAppAct, civilCraftAppBring, civilCraftAppSend } from '../civil/civilcraft-app.js';
import { A3D_KCA, cadCraftAppAct, cadCraftAppBring, cadCraftAppSend } from '../cad/cadcraft-app.js';
import { A3D_PCA, partCraftAppAct, partCraftAppBring, partCraftAppSend } from '../parts/partcraft-app.js';
import {
  A3D_TCA, takeoffCraftAppAct, takeoffCraftAppRows, takeoffCraftAppSend
} from '../takeoff/takeoffcraft-app.js';
import {
  A3D_MDC, modelCraftAppAct, modelCraftAppBring, modelCraftAppModelStl, modelCraftAppSend
} from '../model/modelcraft-app.js';
import {
  A3D_DTC, detailCraftAppAct, detailCraftAppInfo, detailCraftAppSend
} from '../detail/detailcraft-app.js';
import {
  A3D_CRAFTDOC, bimCraftDocCapture, bimCraftDocFlush, bimCraftDocLeave, bimCraftDocsForFile
} from '../io/craft-docs.js';
import { bimRouteFile, bimRouteGo, bimRouteKind, bimRouteTargets } from '../io/file-route.js';
import { BIM_XSET, bimXsetAsk, bimXsetMake, bimXsetOff } from '../io/export-set.js';
import { bimBldCommit, bimBldDraw, bimBldLevels } from '../bim/bim-model.js';
import { toScreen } from '../io/import-entry.js';
import { A3D_GL, setA3D_GL, setA3D_GL_FAILED } from '../render/webgl.js';
import {
  BIM_SK_PAL, bimSkCol, bimSkKey, bimSkPalette, bimSkRoofy, bimSkSet
} from '../render/surface-kinds.js';
import {
  A3D_CULL, A3D_GL_BATCH, A3D_SCENE, bimSceneExtras, bimSceneRelease, bimSceneSync, setA3D_CULL,
  setA3D_GL_BATCH
} from '../render/gpu-batches.js';
import { A3D_PICK_GPU, setA3D_PICK_GPU } from '../render/gpu-pick.js';
import {
  BIM_RV_NIGHT, bimRvBasis, bimRvCross, bimRvFarPlane, bimRvHalton, bimRvHemisphere, bimRvJitter,
  bimRvSunDisc, bimRvUnit
} from '../render/rendered-core.js';
import {
  bimRvBoxAdd, bimRvBuild, bimRvChunkArrays, bimRvChunkSig, bimRvLin, bimRvPlan, bimRvRowColour,
  bimRvTerrainArrays, bimRvTerrainItem
} from '../render/rendered-scene.js';
import {
  bimRvMapCanvas, bimRvMapDrape, bimRvMapFlatItem, bimRvMapFrame, bimRvMapLayout, bimRvMapTilesSig, bimRvMapUV
} from '../render/rendered-map.js';
import { A3D_SPLAT_W } from '../render/splat-draw.js';
import {
  A3D_SPL, BIM_SPLAT_LAYER, bimSplatFlip, bimSplatImport, bimSplatItems, bimSplatPlaceStart, bimSplatRemove,
  bimSplatSetPlace
} from '../render/splat-layer.js';
import {
  A3D_RV, BIM_RV_FILE, BIM_RV_KEY, BIM_RV_SRI, BIM_RV_VER, bimRvDrop, bimRvLoad, bimRvSetOn, bimRvSetting,
  bimRvSettings, bimRvSources, bimRvStateText
} from '../render/rendered-view.js';
import {
  A3D_GPU, bimBenchmark, bimGpuCompare, bimGpuPref, bimGpuStart, bimGraphicsLabel, bimGraphicsSet,
  bimRenderBench, bimStressModel
} from '../render/webgpu.js';
import { bimLensValue } from '../map/colour-lens.js';
import { A3D_MAP, bimMapDrop, bimMapTileCorners, bimMapTileUrl } from '../map/map-tiles.js';
import { A3D_SLT, bimSltAct, bimSltFrom, bimSltPress, bimSltSelect } from '../map/site-lots-run.js';
import { bimDrapeTiles, bimTerrainMeshData, paint } from '../map/terrain-3d.js';
import { bimWalkPhysChar } from '../walk/walk-physics.js';
import { A3D_WALK, bimWalkCam, bimWalkEnter, bimWalkLeave } from '../walk/walk-mode.js';
import { bimAnnotGripPoints } from '../annotation/annotation-grips.js';
import { bimShortcutGroups } from '../ui/shortcuts.js';
import { bimGizmoWantsKey } from '../gizmo/gizmo-handles.js';
import { bimFaceCurrent, bimFaceKeyFor } from '../editing/faces-push-pull.js';
import { bimInsertSketchVertex, bimSketchSegMid } from '../drawing/add-vertex.js';
import { pick } from '../drawing/sketch-constraints.js';
import { bimApplyMarquee, duplicateSelection } from '../editing/selection-tools.js';
import {
  bimComputeTransformedGeometry, bimJoinWalls, bimMirrorObject, bimRotatePoint
} from '../editing/precision-editing.js';
import { bimGraphRelationsOf, bimGraphRoomSourceId, bimSourceTypeOf } from '../bim/dependency-graph.js';
import { bimFollowsText, bimSourceBoundaryWorld } from '../bim/source-contract.js';
import { bimFollowSource, bimIsRegionDep, bimPropagateFrom } from '../bim/region-dependents.js';
import { bimObjBounds2D, bimOffsetObject } from '../editing/offset-align-trim.js';
import {
  bimArcSegments, bimBulgeArc, bimBulgeFrom3Pts, bimBulgedArea, bimBulgedLength, bimBulgedSignedArea,
  bimFlattenPoly, bimFlattenSketch
} from '../drawing/arc-storage.js';
import { openOsnapDlg, setOsnapModes } from '../drawing/object-snaps.js';
import { bimAddHatch, bimHatchArea, bimHatchGraphics, bimIsHatch } from '../drawing/hatch.js';
import {
  bimClineArcIntersect, bimClineCrossings, bimClineDir, bimClineModeForKey, bimClineModeLabels,
  bimClineSegIntersect, bimClineVisibleSeg, bimClipInfinite, bimDrawingExtent2D, bimIsCline
} from '../drawing/construction-lines.js';
import {
  bimArrangeEdges, bimEdgeDirAt, bimSplitEdge, bimTraceBoundary
} from '../drawing/planar-arrangement.js';
import {
  bimCircleSketch, bimDividePoints, bimMeasurePoints, bimPointAtLength, bimPointOnSweptArc, bimPolygonSketch
} from '../drawing/curve-walking.js';
import { bimExtendBulged, bimGrowEnd, bimLengthenBulged } from '../drawing/curve-extend.js';
import {
  bimArcPointAt, bimBreakBulged, bimIntersectBulgedSegs, bimProjectOntoBulged, bimPtDistToBulgedSeg,
  bimSplitBulgedAt, bimTrimBulged
} from '../drawing/curve-break.js';
import {
  bimCircleLineIntersect, bimOffsetBulged, bimSegEndDir, bimTangentBulge
} from '../drawing/curve-offset.js';
import {
  bimAlignSelection, bimApplyBreak, bimApplyChamfer, bimApplyExtend, bimApplyFillet, bimApplyLengthen,
  bimChamferPolylines, bimFilletCorner, bimPolyLength, bimProjectOntoPolyline, bimScalePoint,
  bimScaleSelection, bimWallIsCurved
} from '../editing/modify-toolbox.js';
import { bimShellSetTab } from '../ui/tool-palette.js';
import {
  bimClipMeshToPlane, bimComputeSectionCuts, bimEnterSection, bimExitSection, bimFlipSection
} from '../views/section-tool.js';
import { saveSoon } from '../core/objects-save.js';
import { bimRegenerateRegions } from '../bim/region-regenerate.js';
import { bimBuildRoomSchedule, bimWallLength } from '../views/schedules.js';
import { bimBuildDoorSchedule, bimBuildWallSchedule } from '../bim/usages-live-areas.js';
import { bimScheduleToCSV } from '../structure/analysis-properties.js';
import {
  bimFamilyLibraryAdd, bimFamilyLibraryGet, bimFamilyLibraryRemove
} from '../assets/family-library.js';
import { bimPlaceFamilyInstance } from '../assets/blocks.js';
import { bimActivateView, bimCaptureView, bimToggleLevelFilter } from '../views/saved-views.js';
import { bimKeyForControl } from '../sheets/viewports.js';
import { bimBoardById, bimBoardHtmlFor } from '../sheets/boards.js';
import { bimLiveGet } from '../sheets/live-sources.js';
import { A3D_DVP, bimDvFacts } from '../sheets/design-views.js';
import { A3D_OPC, bimOcAll, bimOcOpen } from '../sheets/design-options.js';
import { bimDbFig } from '../sheets/design-boards.js';
import { bimPrdNeeds, bimPrdStudySet, bimPresentDesign } from '../sheets/design-present.js';
import { bimRptExportPdf, bimRptFill, bimRptGet } from '../sheets/report-build.js';
import { drag, refreshBrowser, refreshTree } from '../sheets/presentation-panel.js';
import { bimTouchDist, bimTouchFakeEvent, bimTouchMid } from '../ui/touch-input.js';
import { bimRibTab } from '../ui/ribbon.js';
import { bimHomeAct, bimHomePage } from '../ui/home.js';
import { bimViewGo } from '../ui/view-tabs.js';
import { A3D_CDOCK } from '../ui/craft-docks.js';
import { A3D_SPLIT } from '../ui/view-split.js';
import { A3D_PA, bimPbAct, bimPbDraw, bimPbFacts } from '../ui/path-bar.js';
import { bimWfOpen } from '../workflow/wf-panel.js';
import { bimSelGuids } from '../hub/hub-select.js';
import { bimSelApi, bimSelInBim, bimSelPull, bimSelPush } from '../hub/hub-live.js';
import { bimLoadUIPanelPrefs, bimSetUIPanelVisible } from '../ui/build-ui.js';
import { cvH, cvW } from '../ui/canvas-size.js';

  /* __acad3dV87: the geometry core is exposed directly so the suite asserts on the POINTS a
     modify command produces, not on the picture drawn from them. */
  /* __acad3dV88: the arc core, exposed so the suite asserts on the stored bulge and the
     geometry it describes rather than on a rendered picture. */
  /* __acad3dV97 */
  window.__a3dSourceBoundaryWorld=function(id){var b=bimSourceBoundaryWorld(objById(id));return b;};
  window.__a3dFollowSource=function(id){var ctx={};var ok=bimFollowSource(objById(id),ctx);return {ok:ok,ctx:ctx};};
  window.__a3dSourceOf=function(id){var o=objById(id);return o?{id:bimGraphRoomSourceId(o),type:bimSourceTypeOf(o)}:null;};
  window.__a3dInsertSketchVertex=function(id,seg,pt){
    var o=objById(id);
    var r=bimInsertSketchVertex(o,seg,pt||(o?bimSketchSegMid(o,seg):null));
    if(!r.error)bimPropagateFrom([id],'rebuild');
    return r;
  };
  window.__a3dSketchSegMid=function(id,seg){var o=objById(id);return o?bimSketchSegMid(o,seg):null;};
  window.__acad3dV97='sourcecontract,everydependentfollows,dependentframe,cutsaysso,addvertex,constraintindexshift,chainedsources';
  /* __acad3dV98: annotations and grids can be touched and edited. */
  window.__a3dCreateAngularDim=bimCreateAngularDim;
  window.__a3dCreateRadialDim=bimCreateRadialDim;
  window.__a3dCreateLeader=bimCreateLeader;
  window.__a3dAnnotGripPoints=function(id){
    var o=objById(id),p=o?bimAnnotGripPoints(o):null;
    return p?JSON.parse(JSON.stringify(p)):null;
  };
  window.__a3dSelectedGrid=function(){var g=bimSelectedGrid();return g?g.id:null;};
  window.__a3dSelectGrid=bimSelectGrid;
  window.__a3dRenameGrid=bimRenameGrid;
  window.__a3dSetGridEnds=bimSetGridEnds;
  window.__a3dPickGrid=function(x,y){var g=bimPickGrid(x,y);return g?g.id:null;};
  window.__acad3dV98='edgesource,annotpickfirst,annotallkinds,annotgrips,gridselect,gridgrips,griddrag,griddelete,gridprops';
  /* __acad3dV99: region dependents. */
  window.__a3dRegenerateRegions=bimRegenerateRegions;
  window.__a3dIsRegionDep=function(id){return bimIsRegionDep(objById(id));};
  window.__a3dRegionOf=function(id){var o=objById(id);return (o&&o.region)?JSON.parse(JSON.stringify(o.region)):null;};
  window.__a3dFollowsText=function(id){return bimFollowsText(objById(id));};
  window.__a3dGraphRelationsOf=function(id){return bimGraphRelationsOf(id);};
  window.__a3dFloorOnRegionAt=function(pt,y,thk){
    var b=bimFindRoomBoundaryAt(pt,y||0);
    if(!b)return null;
    var o=buildFloorSolid(bimFloorProfileFrom(b),thk||0.2,'Concrete Slab',bimGetActiveLevel());
    return o?o.id:null;
  };
  window.__acad3dV99='regiondependent,regiontrace,regiongraph,regionregen,regionopen,legacywallgroup,deletedsource,followstext';
  window.__acad3dV100='escapekeeps,viewchangekeeps,newcommandkeeps,plineenteropen,plinetwopoints';
  /* __acad3dV101: room data and room tags. */
  window.__a3dTagRoomAt=function(pt){var t=bimTagRoomAt(pt);return t?t.id:null;};
  window.__a3dSetRoomField=function(id,k,v){return bimSetRoomField(objById(id),k,v);};
  window.__a3dNextRoomNumber=bimNextRoomNumber;
  window.__a3dRoomTagText=function(id){var o=objById(id);return o?bimRoomTagText(o):null;};
  window.__a3dRoomTagged=bimRoomTagged;
  window.__a3dRoomLabelPoint=function(id){var o=objById(id);return o?bimRoomLabelPoint(o):null;};
  window.__acad3dV101='roomdata,roomnumbering,roomtag,tagall,taglayout,tagfollowsmove,tagdeletedwithroom,orphansweep,exportlabels';
  /* __acad3dV102: structural foundations and the type catalogue. */
  window.__a3dAddFootingUnder=function(hostId){var f=bimAddFootingUnder(objById(hostId));return f?f.id:null;};
  window.__a3dFootingsUnderAll=bimFootingsUnderAllColumns;
  window.__a3dFootingOf=function(hostId){var f=bimFootingOf(hostId);return f?f.id:null;};
  window.__a3dFootingVolume=function(id){return bimFootingVolume(objById(id));};
  window.__a3dTypesOf=function(cat){bimEnsureTypes();return JSON.parse(JSON.stringify(A3D.types[cat]||[]));};
  window.__a3dAssignType=function(id,typeId){var o=objById(id);if(!o||!o.bim)return false;pushUndo();var ok=bimAssignTypeTo(o,o.bim.type,typeId);saveSoon();return ok;};
  window.__a3dApplyTypeParams=function(cat,typeId,params){
    var t=bimFindType(cat,typeId),k;if(!t)return null;pushUndo();
    for(k in params)if(params.hasOwnProperty(k))t.params[k]=params[k];
    var r=bimApplyTypeToInstances(cat,typeId);saveSoon();return r;};
  window.__a3dFoundationSlabAt=function(pt,y){var o=bimFoundationSlabAt(pt,y||0);return o?o.id:null;};
  window.__a3dRectFootprint=bimRectFootprint;
  /* __acad3dV103: site -- property lines, setbacks, true north. */
  window.__a3dParseBearing=bimParseBearing;
  window.__a3dFormatBearing=bimFormatBearing;
  window.__a3dParseLegs=bimParseLegs;
  window.__a3dTraverse=bimTraverse;
  window.__a3dLegsFromRing=bimLegsFromRing;
  window.__a3dSetbackRing=bimSetbackRing;
  window.__a3dPropertyGeometry=function(id){var o=objById(id);return bimIsProperty(o)?JSON.parse(JSON.stringify(bimPropertyGeometry(o))):null;};
  window.__a3dSetbackViolations=function(id){var o=objById(id);return bimIsProperty(o)?bimSetbackViolations(o).list:null;};
  window.__a3dPropertyFromSketch=function(id){var p=bimPropertyFromSketch(objById(id));return p?p.id:null;};
  window.__a3dSetTrueNorth=bimSetTrueNorth;
  window.__acad3dV104='exportoffset,dxfnorthup,dxfbulgeflip,dxfimportinverse,svgnorthup,viewportframing';
  window.__a3dNorthArrow=function(){return A3D.lastNorth?JSON.parse(JSON.stringify(A3D.lastNorth)):null;};
  window.__acad3dV103='bearings,traverse,closure,propertyline,propertyfromshape,setbacks,setbackviolations,truenorth,northarrow,propertyexport';
  window.__acad3dV102='typecatalogue,beamtypes,footingtypes,isolatedfooting,wallfoundation,foundationslab,footingfollowshost,footingschedules,rotatedfootprintexport';
  /* __acad3dV96 */
  window.__a3dPatternRotation=bimPatternRotation;
  window.__a3dIsHatch=function(id){return bimIsHatch(objById(id));};
  window.__a3dHatchGraphics=function(id){var o=objById(id);return o?bimHatchGraphics(o):null;};
  window.__a3dHatchArea=function(id){var o=objById(id);return o?bimHatchArea(o):null;};
  window.__a3dAddHatch=function(pts,bulges,y,opts){
    var o=bimAddHatch(pts,bulges,y,opts);
    if(o){refreshTree();paint();}
    return o?o.id:null;
  };
  window.__a3dApplyHatchAt=function(pt,y,opts){
    var o=bimApplyHatchAt(pt,y,opts||bimHatchDefaults());
    return o?o.id:null;
  };
  window.__a3dApplyHatchEdit=function(id,opts){
    var o=bimApplyHatchEdit(id,opts);
    return o?o.id:null;
  };
  window.__a3dHatchPatternNames=function(){
    return BIM_HATCH_PATTERNS.filter(function(n){return n!=='none';});
  };
  window.__acad3dV96='hatchobject,patternangle,onegraphicsfieldvalidator,materialangleheeded,hatchcommand,hatchedit,bothmodes';
  /* __acad3dV95 */
  window.__a3dBulgedSignedArea=bimBulgedSignedArea;
  window.__a3dEdgeDirAt=bimEdgeDirAt;
  window.__a3dSplitEdge=bimSplitEdge;
  window.__a3dArrangeEdges=bimArrangeEdges;
  window.__a3dTraceBoundary=bimTraceBoundary;
  window.__a3dBoundaryEdges=bimBoundaryEdges;
  window.__a3dApplyBoundary=bimApplyBoundary;
  window.__acad3dV95='planararrangement,edgesplitatcrossings,tangentangularkey,signedbulgedarea,boundarycommand,islandreported,wallfacetracerreplaced';
  /* __acad3dV94: whether the drawing will consume a plain letter -- true only when it will. The
     V94 suite asks it. */
  window.__a3dWantsKey=function(ev){
    try{
      if(!A3D.on||!ev)return false;
      if(bimKeyForControl(ev))return false;   /* __acad3dV117 */
      if(el.dlg||A3D_TYPING.active)return false;
      if(bimGizmoWantsKey(ev))return true;               /* __acad3dV112 */
      if(A3D.face&&!drag&&!ev.ctrlKey&&!ev.metaKey&&!ev.altKey&&bimFaceKeyFor(ev)&&bimFaceCurrent())return true;   /* __acad3dV123 */
      return !!(A3D.sk&&bimSketchKeyFor(A3D.sk,ev));
    }catch(eW){console.warn('[BIM] Key claim check failed',eW);return false;}
  };
  window.__a3dSketchKeyNames=function(){
    return BIM_SKETCH_KEYS.map(function(k){return k.name;});
  };
  /* __acad3dV94 */
  window.__a3dClipInfinite=bimClipInfinite;
  window.__a3dClineSegIntersect=bimClineSegIntersect;
  window.__a3dClineArcIntersect=bimClineArcIntersect;
  window.__a3dClineCrossings=bimClineCrossings;
  window.__a3dClineDir=bimClineDir;
  window.__a3dClineModeLabels=bimClineModeLabels;
  window.__a3dClineModeForKey=bimClineModeForKey;
  window.__a3dDrawingExtent2D=bimDrawingExtent2D;
  window.__a3dIsCline=function(id){return bimIsCline(objById(id));};
  window.__a3dClineVisibleSeg=function(id){var o=objById(id);return o?bimClineVisibleSeg(o,null):null;};
  window.__a3dClinesOnPlane=bimClinesOnPlane;
  window.__a3dAddCline=function(p,dir,ray,y){
    var o=bimAddCline(p,dir,ray,y);
    if(o){refreshTree();paint();}
    return o?o.id:null;
  };
  window.__a3dSkCline=function(){
    var sk=A3D.sk;
    if(!sk||sk.tool!=='xline')return null;
    return {mode:sk.mode||null,angle:(typeof sk.angle==='number')?sk.angle:null,
            ray:!!sk.ray,pts:sk.pts.length,readyDir:bimClineReadyDir(sk)};
  };
  window.__a3dPickAt=function(x,y){var o=pick(x,y);return o?o.id:null;};
  window.__acad3dV94='xline,ray,liangbarskyclip,derivedextent,clinecrossingsnap,clinepick,pointpickfix';
  /* __acad3dV93 */
  window.__a3dPointAtLength=bimPointAtLength;
  window.__a3dDividePoints=bimDividePoints;
  window.__a3dMeasurePoints=bimMeasurePoints;
  window.__a3dCircleSketch=bimCircleSketch;
  window.__a3dPolygonSketch=bimPolygonSketch;
  window.__a3dSketchOutline=function(id){var o=objById(id);return o?bimSketchOutline(o):null;};
  window.__a3dIsPoint=function(id){return bimIsPoint(objById(id));};
  window.__a3dPointMarkerSegs=bimPointMarkerSegs;
  window.__a3dAddPoint=function(x,z,y){var o=bimAddPoint(x,z,y);refreshTree();paint();return o.id;};
  window.__a3dStartPolygon=startPolygonTool;
  window.__a3dApplyDivide=bimApplyDivide;
  window.__a3dApplyMeasure=bimApplyMeasure;
  window.__a3dDivideSource=function(id){var o=objById(id);var s=bimDivideSource(o);
    return s?{pts:s.pts.map(function(p){return [p[0],p[1]];}),bulges:s.bulges?s.bulges.slice():null,closed:s.closed}:null;};
  window.__acad3dV93='realcircle,polygon,pointnode,divide,measure,arclengthwalk,viewportflattens';
  /* __acad3dV92 */
  window.__a3dGrowEnd=bimGrowEnd;
  window.__a3dLengthenBulged=bimLengthenBulged;
  window.__a3dExtendBulged=bimExtendBulged;
  window.__acad3dV92='arcextend,arclengthen,growendsweep,startendasymmetry,straightonlyversionsdeleted';
  /* __acad3dV91 */
  window.__a3dProjectOntoBulged=bimProjectOntoBulged;
  window.__a3dPtDistToBulgedSeg=bimPtDistToBulgedSeg;
  window.__a3dIntersectBulgedSegs=bimIntersectBulgedSegs;
  window.__a3dSplitBulgedAt=bimSplitBulgedAt;
  window.__a3dTrimBulged=bimTrimBulged;
  window.__a3dBreakBulged=bimBreakBulged;
  window.__a3dArcPointAt=bimArcPointAt;
  window.__acad3dV91='arcawaretrim,arcawarebreak,sweepparameter,arcarcintersection,curvepicking';
  /* __acad3dV90 */
  window.__a3dTangentBulge=bimTangentBulge;
  window.__a3dSegEndDir=bimSegEndDir;
  window.__a3dOffsetBulged=bimOffsetBulged;
  window.__a3dCircleLineIntersect=bimCircleLineIntersect;
  window.__a3dSetArcMode=function(on){return bimSetArcMode(A3D.sk,on);};
  window.__a3dSkBulges=function(){return A3D.sk&&A3D.sk.bulges?A3D.sk.bulges.slice():null;};
  window.__a3dSkArcMode=function(){return !!(A3D.sk&&A3D.sk.arcMode);};
  window.__acad3dV90='arcmodeonwallandpline,tangentcontinuation,arcawareoffset,curvedpreview,offsetrefusalremoved';
  /* __acad3dV89 */
  window.__a3dFilletCorner=bimFilletCorner;
  window.__a3dApplyFillet=bimApplyFillet;
  window.__a3dWallIsCurved=function(id){var o=objById(id);return bimWallIsCurved(o);};
  window.__a3dWallLength=function(id){
    var o=objById(id);
    return (o&&o.bim&&o.bim.centerline)?bimWallLength(o.bim.centerline,o.bim.closed,o.bim.bulges):null;
  };
  window.__a3dCurvedWall=function(pts,bulges,thk,hgt,align,closed){
    var lvl=bimGetActiveLevel();
    var o=buildWallSolid(pts,lvl.elev,hgt||lvl.height,thk||0.3,align||'center',!!closed,bulges);
    return o?o.id:null;
  };
  window.__acad3dV89='curvedwalls,filletradius,arclengthinschedules,mirrornegatesbulge,curverefusals';
  window.__a3dBulgeArc=bimBulgeArc;
  window.__a3dBulgeFrom3Pts=bimBulgeFrom3Pts;
  window.__a3dFlattenPoly=bimFlattenPoly;
  window.__a3dFlattenSketch=function(id){var o=objById(id);return o?bimFlattenSketch(o):null;};
  window.__a3dBulgedLength=bimBulgedLength;
  window.__a3dBulgedArea=bimBulgedArea;
  window.__a3dPointOnSweptArc=bimPointOnSweptArc;
  window.__a3dArcSegments=bimArcSegments;
  window.__acad3dV88='bulgestorage,arc3point,flattenonce,arcpicking,arcprompts';
  window.__a3dChamferPolylines=bimChamferPolylines;
  window.__a3dScalePoint=bimScalePoint;
  window.__a3dPolyLength=bimPolyLength;
  window.__a3dProjectOntoPolyline=bimProjectOntoPolyline;
  window.__a3dPlacePoint=function(gx,gz){skPlacePoint(gx,gz,null);};
  window.__a3dApplyExtend=bimApplyExtend;
  window.__a3dApplyBreak=bimApplyBreak;
  window.__a3dApplyLengthen=bimApplyLengthen;
  window.__a3dApplyChamfer=bimApplyChamfer;
  window.__a3dScaleSelection=bimScaleSelection;
  window.__a3dTypedPoint=bimCommitTypedPoint;
  window.__acad3dV87='extend,break,breakatpoint,lengthen,chamfer,scale,typedpointroutedthroughplace,filletradius0,rotateandarraycommandsreachable';
  window.__acad3dV86='palettewired,linetool,autocadcoords,autocadprompts,closeundo,repeatlast';
  window.__a3dShortcuts=function(){return JSON.parse(JSON.stringify(bimShortcutGroups()));};   /* __acad3dV122 */
  window.__acad3dV85='shortcutsheet,deadhelpremoved,railstackhelp,unearnedclaimdropped';
  window.__acad3dV84='viewactivation,planisnotflat,viewfollowsribbon,viewlabel,browserviewrows';
  window.__a3dOffsetObject=bimOffsetObject;
  window.__a3dAlignSelection=bimAlignSelection;
  window.__a3dObjBounds=bimObjBounds2D;
  window.__a3dRefreshBrowser=function(){refreshBrowser();};
  window.__a3dGlRender=function(){return !!A3D_GL;};
  window.__a3dGlFaces=function(){return A3D.glFaces||0;};
  window.__a3dGpu=function(){var P=A3D_GPU;return {state:P.state,why:P.why,engine:P.engine,fallback:P.fallback,pref:bimGpuPref(),label:bimGraphicsLabel(),bundleDraws:P.bdraws,format:P.format};};   /* __acad3dV153 */
  window.__a3dGraphics=function(pref){return bimGraphicsSet(pref);};
  /* __acad3dV194: the rendered view: its state; with true or false, turned on or off (a promise of its state) */
  window.__a3dRendered=function(on){
    var R=A3D_RV;
    if(on===true||on===false)return bimRvSetOn(on).then(function(){return window.__a3dRendered();});
    return {on:R.on,state:R.st,err:R.err,drew:R.drew,done:R.done,want:R.want,settings:JSON.parse(JSON.stringify(bimRvSettings())),
      sun:R.sun?R.sun.text:null,sky:R.sky?R.sky.n:null,info:R.info,canvas:!!R.cv,text:bimRvStateText()};
  };
  window.__a3dRenderedSet=function(k,v){return bimRvSetting(k,v);};
  /* __acad3dV205 WO-06: splat captures, a backdrop in the rendered view */
  window.__acad3dV205='splats: import, layer, place, rendered';
  window.__a3dSplat={
    open:function(bytes,name){var r=bimSplatImport(new Uint8Array(bytes).buffer,name);return r?r.id:null;},
    list:function(){return JSON.parse(JSON.stringify(A3D.splats||[]));},
    data:function(id){var D=A3D_SPL.data[id];return typeof D==='string'?D:(D?{n:D.S.n}:null);},
    items:function(){return bimSplatItems([]).map(function(it){return it.key;});},
    place:function(id,a0,a1,b0,b1){return bimSplatSetPlace(id,a0,a1,b0,b1);},
    placeStart:function(id){return bimSplatPlaceStart(id);},
    placing:function(){return A3D_SPL.place?JSON.parse(JSON.stringify(A3D_SPL.place)):null;},
    flip:function(id){return bimSplatFlip(id);},remove:function(id){return bimSplatRemove(id);},
    layer:function(){var L=bimLayerByName(BIM_SPLAT_LAYER);return L?{id:L.id,visible:L.visible!==false,current:A3D.activeLayer===L.id}:null;},
    stats:function(){return A3D_RV.core?A3D_RV.core.stats():null;},
    worker:function(){return !!A3D_SPLAT_W.w;},
    /* the splat meshes in the picture: their squares and the numbers their shader takes */
    meshes:function(){
      var S=A3D_RV.core?A3D_RV.core.three:null,out=[];
      if(S)S.traverse(function(o){
        var u=o.material&&o.material.uniforms;
        if(u&&u.tP)out.push({count:o.geometry.instanceCount,visible:o.visible,vp:[u.vp.value.x,u.vp.value.y],fo:[u.fo.value.x,u.fo.value.y],persp:u.persp.value,
          first:Array.prototype.slice.call(u.tP.value.image.data,0,4),sidx:Array.prototype.slice.call(o.geometry.getAttribute('sidx').array,0,3)});
      });
      return out;
    }
  };
  /* __acad3dV198: the map in the rendered view */
  window.__acad3dV198='rvmap,rvdrape,atlas';
  window.__a3dRvMap={layout:bimRvMapLayout,uv:bimRvMapUV,frame:bimRvMapFrame,flat:bimRvMapFlatItem,drape:bimRvMapDrape,
    canvas:bimRvMapCanvas,tilesSig:bimRvMapTilesSig,plan:bimRvPlan,build:bimRvBuild,meshData:bimTerrainMeshData,drapeTiles:bimDrapeTiles,
    corners:bimMapTileCorners,tileUrl:bimMapTileUrl};
  /* __acad3dV177, __acad3dV334: IFCOUT, the project's building as BimCraft wrote it, with the site's place */
  window.__acad3dV334='ifcout,thatopenonly,manifold';
  window.__a3dIfcExport=function(){return bimCraftAppIfcText();};
  /* __acad3dV197: colours by surface kind */
  window.__acad3dV197='colours,study,natural,roofrows,kinds';
  window.__a3dKinds={pal:BIM_SK_PAL,key:bimSkKey,col:bimSkCol,roofy:bimSkRoofy,set:bimSkSet,palette:bimSkPalette,
    sync:bimSceneSync,scene:function(){return A3D_SCENE;}};
  /* __acad3dV196: full IFC import */
  window.__acad3dV196='ifcin,openings,storeys,psets,ifcclasslayers';
  /* __acad3dV206: That Open, its reader and which engine the import uses first (docs/research/experiments/thatopen/e03) */
  window.__acad3dV206='thatopen,toeread';
  /* __acad3dV311: the building, BimCraft's IFC model in the project (bim/bim-model.js) */
  window.__acad3dV311='building,bimmodel,b1';
  window.__a3dBuilding={state:function(){
    var b=A3D.bimModel,objs=A3D.objs.filter(function(o){return o.bim&&o.bim.building;}),mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
    objs.forEach(function(o){var v=o.mesh&&o.mesh.v||[];for(var i=0;i<v.length;i++)for(var k=0;k<3;k++){mn[k]=Math.min(mn[k],v[i][k]);mx[k]=Math.max(mx[k],v[i][k]);}});
    return {rev:b?b.rev:0,name:b?b.name:'',bytes:b?b.ifc.length:0,objs:objs.length,walls:objs.filter(function(o){return o.bim.type==='wall';}).length,
      guids:objs.filter(function(o){return o.bim.guid;}).length,pages:(A3D.pres&&A3D.pres.boards||[]).filter(function(b){return /^BIM [A-Z]+-?\d/.test(String(b.name||''));}).map(function(b){return {name:b.name,img:(b.objs||[]).filter(function(o){return o.t==='image'&&o.src;}).length,page:b.page?b.page.key:''};}),dups:(function(){var g={},d=0;A3D.objs.forEach(function(o){var k=o.bim&&o.bim.guid;if(k){if(g[k])d++;g[k]=1;}});return d;})(),box:objs.length?[mn,mx]:null,locked:objs.every(function(o){return o.locked;})};
  },draw:bimBldDraw,commit:bimBldCommit};
  /* __acad3dV309: BimCraft whole (bim/bimcraft-app.js) */
  window.__acad3dV309='bimcraft,edition,handoff';
  window.__a3dBimCraft={state:function(){return A3D_BCA;},send:bimCraftAppSend,bring:bimCraftAppBring,put:bimCraftAppPut,load:bimCraftAppLoad};
  /* __acad3dV337: CivilCraft whole (civil/civilcraft-app.js) */
  window.__acad3dV337='civilcraft,edition,landxml';
  window.__a3dCivilCraft={state:function(){return A3D_CCA;},send:civilCraftAppSend,bring:civilCraftAppBring,act:civilCraftAppAct};
  /* __acad3dV338: CadCraft whole (cad/cadcraft-app.js) */
  window.__acad3dV338='cadcraft,edition,dxf';
  window.__a3dCadCraft={state:function(){return A3D_KCA;},send:cadCraftAppSend,bring:cadCraftAppBring,act:cadCraftAppAct};
  /* __acad3dV339: PartCraft whole (parts/partcraft-app.js) */
  window.__acad3dV339='partcraft,edition,stl';
  window.__a3dPartCraft={state:function(){return A3D_PCA;},send:partCraftAppSend,bring:partCraftAppBring,act:partCraftAppAct,
    select:function(ids){A3D.selSet=(ids||[]).slice();A3D.sel=A3D.selSet[0]||null;return A3D.selSet.length;}};
  /* __acad3dV341: TakeoffCraft whole (takeoff/takeoffcraft-app.js) */
  window.__acad3dV341='takeoffcraft,edition,quantities';
  window.__a3dTakeoffCraft={state:function(){return A3D_TCA;},send:takeoffCraftAppSend,rows:takeoffCraftAppRows,act:takeoffCraftAppAct};
  window.__acad3dV427='punch items on the sheets,for and due';
  window.__acad3dV426='markup in Present only,tesseract on its own,unsaved markup found';
  window.__a3dOldMarkup=function(k){return k==='rail'?bimShellSetTab('markupcraft'):k==='ribbon'?bimRibTab('markup'):bimViewGo('sheets');};   /* the old ways to the tab */
  /* __acad3dV343: ModelCraft whole (model/modelcraft-app.js) */
  window.__acad3dV343='modelcraft,edition,solids';
  window.__a3dModelCraft={state:function(){return A3D_MDC;},send:modelCraftAppSend,bring:modelCraftAppBring,stl:modelCraftAppModelStl,act:modelCraftAppAct};
  /* __acad3dV344: DetailCraft whole (detail/detailcraft-app.js) */
  window.__acad3dV344='detailcraft,edition,members';
  window.__acad3dV345='crafts,record,file';
  window.__acad3dV346='search,crafts,off';
  window.__acad3dV347a='route,drop,ask';
  window.__acad3dV347b='workspaces,stage tabs,panels';
  window.__acad3dV347c='export set,zip,readme';
  window.__acad3dV349a='home,rail,greeting,quick actions,workspace cards,chips,help,recent,this project,fold';
  window.__acad3dV349b='views row,view names,workspace name,starting up,browser workspaces';
  window.__acad3dV349c='workspace tabs,mixed groups,view group names,finalize and export';
  window.__acad3dV349d='docks fed by every app';
  window.__acad3dV349e='split view,page tabs';
  window.__acad3dV349f='status bar,prompt line,file toolbar';
  window.__acad3dV350a='workflow: notes,tasks,timer,calendar';
  window.__a3dWorkflow=function(tab){return bimWfOpen(tab);};   /* the top bar's and Home's Workflow */
  window.__acad3dV350b='workflow: restore points, issue a set, report binder';
  window.__acad3dV350c='workflow: the apps\' own items';
  window.__acad3dV350d='workflow: contacts and a call log';
  window.__acad3dV351='takeoff live,building by type,gone rows to 0,pinned project,detail live';
  window.__acad3dV364='building areas,building usage,one selection';
  window.__acad3dV365='mass to building';
  window.__a3dBldUse={levels:function(){return bimBldLevels();},set:bimBldUseChange,use:function(){return A3D.bimModel&&A3D.bimModel.use;}};
  window.__a3dMakeBuilding=bimMassToBuilding;
  window.__acad3dV366='analyze the design';
  window.__a3dStudy={run:bimAnalyzeDesign,rec:bimDesignRec,text:bimDesignText,study:function(ids){var D=bimDsStudy(ids||null);return {cut:D.cut,by:D.by,count:D.count,ids:D.T.map(function(t){return t.o.id;})};},
    lens:bimLensValue,live:function(k){return bimLiveGet(k);},wind:function(){return bimWindSetup(bimDsAll().objs,A3D_WIND.dir,A3D_WIND.speed,A3D_WIND.at,0,0);},winds:A3D_WIND};
  window.__acad3dV367='present the design';
  window.__a3dPresent={run:bimPresentDesign,needs:function(){return bimPrdNeeds();},study:bimPrdStudySet,facts:bimDvFacts,live:function(k){return bimLiveGet(k);},fig:function(f,o,n){return bimDbFig(f,o||null,!!n);},
    fill:bimRptFill,pdf:bimRptExportPdf,rpt:function(){return bimRptGet();},board:function(id){return bimBoardById(id);},html:function(id,n){return bimBoardHtmlFor(id,!!n);},pics:function(){return {drawn:A3D_DVP.drawn,ids:Object.keys(A3D_DVP.img)};}};
  window.__acad3dV368='the path always in view';
  window.__a3dBuildingText=function(){return A3D.bimModel?A3D.bimModel.ifc:'';};
  window.__acad3dV369='design options';
  window.__a3dOptions={list:bimOpList,make:bimOpNew,open:bimOpOpen,rename:bimOpRename,del:bimOpDelete,all:bimOcAll,compare:bimOcOpen,changed:bimOpChanged,ms:function(){return A3D_OPC.ms;}};
  window.__a3dPath={facts:bimPbFacts,draw:bimPbDraw,act:bimPbAct,state:function(){return {ms:A3D_PA.ms,open:A3D_PA.open,now:bimMbNow(),plain:bimMbPlain(A3D.bimModel)};},update:bimMbUpdate,back:bimMbUnmake,make:bimMbMake};
  /* __acad3dV371: a mass by its numbers */
  window.__acad3dV371='storeys,filltothelimit,drawamass,massesnotstoreys';
  window.__a3dMn={list:function(){return bimMnList().map(function(o){var M=bimMnOf(o);return {id:o.id,name:o.name,n:M.n,h:M.h,y0:M.y0,gfa:M.gfa,gba:M.m.GBA,units:M.m.values.units,usage:o.usage||'',straight:M.straight};});},set:bimMnSet,fill:bimMnFill,fits:function(id){return bimMnFits(objById(id));},add:bimMnNew};
  /* __acad3dV370: the lots around an address */
  window.__acad3dV370='addresslot,noowners,onlypublishedlimits';
  window.__a3dLots={from:bimSltFrom,state:function(){var S=A3D_SLT;return {st:S.st,n:S.lots.length,sel:S.sel,d:S.d,err:S.err};},lots:function(){return A3D_SLT.lots;},act:bimSltAct,press:bimSltPress,pickLot:bimSltSelect,clean:bimGeoPublicState};
  window.__a3dBimSel={get:function(){return {sel:A3D.sel,sel2:A3D.sel2,set:A3D.selSet};},push:bimSelPush,pull:bimSelPull,read:function(){var m=bimSelApi();return m?bimSelInBim(m):null;},
    objs:function(){return A3D.objs;},model:function(){return bimSelGuids(A3D.objs,A3D.selSet);},
    select:function(ids){A3D.selSet=ids.slice();A3D.sel=ids[0]||null;A3D.sel2=null;refreshTree();refreshProps();paint();}};
  window.__a3dExportSetAsk=bimXsetAsk;   /* __acad3dV349f: the top bar's Export set */
  window.__a3dSplit=function(){return A3D_SPLIT.on;};
  window.__a3dCraftDock=function(){return {id:A3D_CDOCK.id,left:!!A3D_CDOCK.L,right:!!A3D_CDOCK.R};};
  window.__a3dHome={page:bimHomePage,act:bimHomeAct};   /* __acad3dV349a: shell.js draws the Home page with it */
  window.__a3dExportSet={rows:function(){return BIM_XSET.map(function(r){return {id:r.id,fmt:r.fmt,by:r.by,off:bimXsetOff(r)};});},make:function(ids){return bimXsetMake(ids,false).then(function(x){return {name:x.name,size:x.zip.length,done:x.done,left:x.left,zip:x.zip};});},ask:bimXsetAsk};
  window.__a3dRoute={kind:bimRouteKind,targets:bimRouteTargets,file:bimRouteFile,go:bimRouteGo};
  window.__a3dDetailCraft={state:function(){return A3D_DTC;},send:detailCraftAppSend,info:detailCraftAppInfo,act:detailCraftAppAct};
  window.__a3dCraftDocs={state:function(){return A3D_CRAFTDOC;},record:function(){return A3D.crafts;},capture:bimCraftDocCapture,leave:bimCraftDocLeave,flush:bimCraftDocFlush,forFile:bimCraftDocsForFile};   /* __acad3dV345 */
  window.__a3dToe={load:bimToeLoad,read:bimToeRead,state:function(){return {st:A3D_TOE.st,err:A3D_TOE.err};},
    compare:bimTorCompare,
    /* the levels an IFC import made ("... (IFC)"), and their removal, so e03 compares each engine's storeys */
    levels:function(){return A3D.levels.filter(function(l){return /\(IFC\)$/.test(l.name);}).map(function(l){return {name:l.name,elev:Math.round(l.elev*1000)/1000};});},
    clearLevels:function(){for(var i=A3D.levels.length-1;i>=0;i--)if(/\(IFC\)$/.test(A3D.levels[i].name))A3D.levels.splice(i,1);},
    /* what an import made, for e03: elements by IFC class, valid GlobalIds, storeys, sets, triangles, the box (metres) */
    summary:function(ids){
      var set={},by={},cols={},bad=[],g=0,ps=0,tri=0,st={},mn=[1e18,1e18,1e18],mx=[-1e18,-1e18,-1e18],i,k,o;
      for(i=0;i<(ids||[]).length;i++)set[ids[i]]=true;
      for(i=0;i<A3D.objs.length;i++){
        o=A3D.objs[i];if(!set[o.id]||!o.bim)continue;
        k=bimIfcClass(o.bim.ifcType);by[k]=(by[k]||0)+1;cols[o.col]=(cols[o.col]||0)+1;
        if(bimTorGuidValid(o.bim.guid))g++;else if(bad.length<4)bad.push([o.bim.ifcType,String(o.bim.guid).slice(0,40),o.name]);
        ps+=(o.bim.psets||[]).length;if(o.bim.storey)st[o.bim.storey]=1;
        tri+=o.mesh&&o.mesh.f?o.mesh.f.length:0;
        for(k=0;o.mesh&&k<o.mesh.v.length;k++){var v=o.mesh.v[k];
          mn=[Math.min(mn[0],v[0]),Math.min(mn[1],v[1]),Math.min(mn[2],v[2])];mx=[Math.max(mx[0],v[0]),Math.max(mx[1],v[1]),Math.max(mx[2],v[2])];}
      }
      return {byClass:by,cols:cols,guids:g,bad:bad,psets:ps,storeys:Object.keys(st).length,tris:tri,
        box:[mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2]].map(function(x){return Math.round(x*1000)/1000;}),min:mn};
    }};
  window.__a3dIfc={importBuffer:bimIfcImportBuffer,cls:bimIfcClass,propsHtml:bimIfcPropsHtml,limits:BIM_IFC};
  /* __acad3dV195: glTF in and out */
  window.__acad3dV195='gltfin,gltfout,draco,meshopt,featureedges,assets';
  window.__a3dGltf={importBuffer:bimGltfImportBuffer,exportBytes:bimGltfExportBytes,weld:bimGltfWeld,edges:bimGltfFeatureEdges,
    gather:bimGltfGather,parts:bimGltfParts,why:bimGltfWhy,hex:bimGltfHex,elements:bimGltfElements,arrays:bimGltfArrays,limits:BIM_GLTF};
  window.__acad3dV194='rendered,threejs,passes,sky,ground,edges,terrain,saveimage';
  /* __acad3dV203: Walk. The keys and the pointer are the page's own (a test sends real events); these read the walk and
     put the walker somewhere to start a case */
  window.__acad3dV203='walk,jolt,firstperson,thirdperson,fly,ghost,joystick,rvmoving';
  window.__a3dWalk={
    state:function(){var W=A3D_WALK;return {on:W.on,st:W.st,err:W.err,mode:W.mode,view:W.view,ghost:W.ghost,p:W.p.slice(),yaw:W.yaw,pitch:W.pitch,
      cap:W.cap,held:Object.keys(W.held),joy:W.joy,tris:W.phys?W.phys.tris:0,extra:bimSceneExtras().map(function(o){return o.id;}),
      cam:JSON.parse(JSON.stringify(A3D.cam)),flat:!!A3D.flat};},
    place:function(p,yaw){var W=A3D_WALK;if(!W.on)return false;W.p=[p[0],p[1],p[2]];if(typeof yaw==='number'){W.yaw=yaw;W.pitch=0;}
      bimWalkPhysChar(W.phys,W.cap,W.p);bimWalkCam();return true;},
    enter:function(){return bimWalkEnter();},leave:function(){return bimWalkLeave();}
  };
  window.__a3dRv={halton:bimRvHalton,unit:bimRvUnit,cross:bimRvCross,basis:bimRvBasis,hemisphere:bimRvHemisphere,sunDisc:bimRvSunDisc,
    farPlane:bimRvFarPlane,jitter:bimRvJitter,lin:bimRvLin,rowColour:bimRvRowColour,chunkSig:bimRvChunkSig,chunkArrays:bimRvChunkArrays,
    terrainItem:bimRvTerrainItem,terrainArrays:bimRvTerrainArrays,boxAdd:bimRvBoxAdd,sources:bimRvSources,load:bimRvLoad,drop:bimRvDrop,
    night:BIM_RV_NIGHT,file:BIM_RV_FILE,sri:BIM_RV_SRI,ver:BIM_RV_VER,key:BIM_RV_KEY};
  window.__a3dGpuCompare=function(){return bimGpuCompare();};
  window.__a3dGpuRestart=function(){if(A3D_GPU.state==='starting'||A3D_GPU.state==='ready')return A3D_GPU.state;A3D_GPU.state='off';A3D_GPU.why='';bimGpuStart();return A3D_GPU.state;};
  window.__a3dGpuTiles=function(){var k,e,n=0,lv=[];for(k in A3D_MAP.cache)if(A3D_MAP.cache.hasOwnProperty(k)){e=A3D_MAP.cache[k];if(e.gtx&&e.gtx.dev===A3D_GPU.device){n++;lv.push(e.gtx.tex.mipLevelCount);}}return {textures:n,levels:lv,live:A3D_GPU.tileLive||0};};   /* __acad3dV154 */
  window.__a3dMapDropAll=function(){var k,L=[];for(k in A3D_MAP.cache)if(A3D_MAP.cache.hasOwnProperty(k))L.push(A3D_MAP.cache[k]);L.forEach(bimMapDrop);return L.length;};
  window.__a3dGpuBreakNext=function(){A3D_GPU.breakNext=true;return true;};
  window.__a3dGpuLose=function(){if(!A3D_GPU.device)return false;A3D_GPU.device.destroy();return true;};   /* as a driver reset would */
  window.__a3dGpuWait=function(ms){var t0=Date.now();return new Promise(function(res){(function w(){if(A3D_GPU.state!=='starting'||Date.now()-t0>(ms||8000))res(A3D_GPU.state);else setTimeout(w,50);})();});};
  window.__a3dGlBatch=function(on){if(on!==undefined){setA3D_GL_BATCH(!!on);paint();}return A3D_GL_BATCH;};   /* __acad3dV152 */
  window.__a3dGlStats=function(){return A3D.glStats?JSON.parse(JSON.stringify(A3D.glStats)):null;};
  window.__a3dGlBatchInfo=function(){var B=A3D_SCENE;if(!B)return (A3D_GL&&A3D_GL.gb)||A3D_GPU.state==='ready'?{chunks:[],slots:0,cap:0,free:0}:null;
    return {chunks:B.chunks.map(function(c){return {objects:c.ids.length,verts:c.count,edges:c.ecount};}),slots:Object.keys(B.slots).length,cap:B.cap,free:B.free.length};};
  window.__a3dGlTotals=function(){var B=A3D_SCENE;return B&&B.tot?JSON.parse(JSON.stringify(B.tot)):{frames:0,rebuilt:0,rebuiltVerts:0,uploads:0,uploadBytes:0};};
  window.__a3dGlTableOf=function(id){var B=A3D_SCENE;if(!B||!B.slots.hasOwnProperty(id))return null;var s=B.slots[id];return [].slice.call(B.data.subarray(s*8,s*8+8));};
  /* a grid of n boxes, each its own element, for measuring; the mesh is shared, as a family's is */
  window.__a3dStressModel=function(n,size){var r=bimStressModel(n,size);paint();return r;};   /* __acad3dV155: the app's own */
  window.__a3dRenderBench=function(frames){return bimRenderBench(frames).then(function(r){paint();return r;});};
  window.__a3dBenchmark=function(){return bimBenchmark().then(function(r){return JSON.parse(JSON.stringify(r));});};
  window.__a3dPickMode=function(m){if(m==='on'||m==='off'||m==='auto')setA3D_PICK_GPU(m);return A3D_PICK_GPU;};   /* __acad3dV156 */
  window.__a3dPickInfo=function(x,y){var t=performance.now(),o=pick(x,y);return {id:o&&o.id?o.id:null,path:A3D.lastPickPath||null,ms:performance.now()-t};};
  window.__a3dCull=function(on){if(on!==undefined){setA3D_CULL(!!on);paint();}return A3D_CULL;};
  window.__a3dChunkCells=function(){var B=A3D_SCENE;return B?B.chunks.map(function(c){return {cell:c.cell,objects:c.ids.length,cull:c.cull,box:c.wb?c.wb.slice(0,6):null};}):[];};
  /* __acad3dV249: the running object snaps' settings and the live hover (kind, polar angle) */
  window.__a3dOsnap={set:function(o){return JSON.parse(JSON.stringify(setOsnapModes(o||{})));},
    hover:function(){var h=A3D.sk&&A3D.sk.hover;return h?JSON.parse(JSON.stringify(h)):null;},
    dialog:function(){openOsnapDlg();return !!(el.dlg&&el.dlg.querySelector('[data-a3dos]'));}};
  /* __acad3dV250: every sketch as world points, for the modify commands' check */
  window.__a3dSketchWorld=function(){return A3D.objs.filter(function(o){return o.t==='sketch';}).map(function(o){
    var q=bimObjOffset(o);return {id:o.id,closed:o.closed!==false,col:o.col||null,layer:o.layer||null,bulges:o.bulges||null,
      pts:o.pts.map(function(p){return [Math.round((p[0]+q[0])*1e6)/1e6,Math.round((p[1]+q[2])*1e6)/1e6];})};});};
  window.__a3dSketchSetProps=function(id,props){var o=objById(id),k;if(!o)return false;for(k in props)if(props.hasOwnProperty(k))o[k]=props[k];paint();return true;};
  /* __acad3dV258: every dimension as stored, and the dimension style */
  window.__a3dDimsAll=function(){return JSON.parse(JSON.stringify(A3D.objs.filter(function(o){return o.t==='dim';})));};
  window.__a3dDimStyle=function(){return JSON.parse(JSON.stringify(bimDimStyle()));};
  window.__a3dTextObjs=function(){return JSON.parse(JSON.stringify(A3D.objs.filter(function(o){return o.t==='text';})));};   /* __acad3dV259 */
  window.__a3dTextStyle=function(){return JSON.parse(JSON.stringify(bimTextStyle()));};
  /* __acad3dV264: the solids made by OpenCASCADE, each with its B-rep's volume as OpenCASCADE measures it */
  window.__a3dOcct={solids:function(){
    var R=A3D_OCCT.R;
    return A3D.objs.filter(bimOcctIsSolid).map(function(o){return {id:o.id,name:o.name,tris:o.mesh.f.length,
      volume:R?R.measureVolume(bimOcctShapeOf(R,o)):null};});
  },state:function(){return {st:A3D_OCCT.st,err:A3D_OCCT.err};},
  brep:function(id){var o=objById(id);return o&&o.occt?o.occt.brep:null;}};
  window.__a3dHatches=function(){return JSON.parse(JSON.stringify(A3D.objs.filter(function(o){return o.t==='hatch';})));};   /* __acad3dV265 */
  window.__a3dBlockRefs=function(){return A3D.objs.filter(function(o){return !!o.blockRef;}).map(function(o){return {id:o.id,t:o.t,blockRef:o.blockRef};});};
  window.__a3dXrefs=function(){return bimXrefList(A3D.objs);};
  window.__a3dTestSetObjs=function(list){A3D.objs=list;A3D.sel=null;A3D.sel2=null;A3D.selSet=[];};
  window.__a3dTestObjs=function(){return A3D.objs;};   /* __acad3dV350b: the model's elements, as they are */
  window.__a3dTestPaint=function(){paint();};
  window.__a3dTestRotate=function(d){A3D.cam.yaw+=d;};
  window.__a3dTestForceCpu=function(on){setA3D_GL_FAILED(!!on);A3D_GPU.forceOff=!!on;if(on){bimSceneRelease();setA3D_GL(null);}};
  window.__a3dAngularDim=bimComputeAngularDim;
  window.__a3dCircleFrom3=bimCircleFrom3Points;
  window.__a3dBuildDXF=bimBuildDXF;
  /* __acad3dV88: the DXF round trip, and a projection the suite can aim a click with. */
  window.__a3dImportDXF=function(text){return bimImportDXF(text,'test.dxf');};
  window.__a3dToScreen=function(p,y){
    return toScreen([p[0],(typeof y==='number')?y:0,p[1]],camVecs(A3D.cam),cvW(),cvH());
  };
  window.__a3dExportDXF=bimExportDXF;
  window.__a3dCaptureView=bimCaptureView;
  window.__a3dApplyView=function(id){return bimActivateView('saved',id);};   /* __acad3dV119: through the record */
  window.__a3dToggleLevelFilter=bimToggleLevelFilter;
  window.__a3dFindEnclosingWallFace=bimFindEnclosingWallFace;
  window.__a3dFamilyAdd=bimFamilyLibraryAdd;
  window.__a3dFamilyGet=bimFamilyLibraryGet;
  window.__a3dFamilyRemove=bimFamilyLibraryRemove;
  window.__a3dPlaceFamily=bimPlaceFamilyInstance;
  window.__a3dSetUIPanelVisible=bimSetUIPanelVisible;
  window.__a3dLoadUIPanelPrefs=bimLoadUIPanelPrefs;
  window.__a3dRoomSchedule=bimBuildRoomSchedule;
  window.__a3dDoorSchedule=bimBuildDoorSchedule;
  window.__a3dWallSchedule=bimBuildWallSchedule;
  window.__a3dScheduleCSV=bimScheduleToCSV;
  window.__a3dEnterDraftingMode=bimEnterDraftingMode;
  window.__a3dMirrorObject=bimMirrorObject;
  window.__a3dRotatePoint=bimRotatePoint;
  window.__a3dJoinWalls=bimJoinWalls;
  window.__a3dComputeTransformedGeometry=bimComputeTransformedGeometry;
  window.__a3dEnterSection=bimEnterSection;
  window.__a3dExitSection=bimExitSection;
  window.__a3dFlipSection=bimFlipSection;
  window.__a3dComputeSectionCuts=bimComputeSectionCuts;
  window.__a3dClipMeshToPlane=bimClipMeshToPlane;
  window.__a3dExportProject=bimExportProjectFile;
  window.__a3dProjectEnvelope=bimBuildProjectEnvelope;
  window.__a3dImportProject=bimImportProjectFile;
  window.__a3dParseProjectEnvelope=bimParseProjectEnvelope;
  window.__a3dCreateDim=bimCreateDim;
  window.__a3dCreateText=bimCreateTextLabel;
  window.__a3dBuildPdf=bimBuildSimplePdf;
  window.__a3dBuildRoof=buildRoofSolid;
  window.__a3dBuildStair=buildStairSolid;
  window.__a3dBuildStairPathGeometry=bimBuildStairPathGeometry;
  window.__a3dStairLayout=bimBuildStairLayout;
  window.__a3dStairGuardMesh=bimBuildStairGuardMesh;
  window.__a3dSkPush=function(pt){if(A3D.sk)A3D.sk.pts.push([pt[0],pt[1]]);return A3D.sk?A3D.sk.pts.length:null;};
  window.__a3dFindRoofBoundary=bimFindRoofBoundaryAt;
  window.__a3dIsLocked=bimIsLocked;
  window.__a3dSetLocked=bimSetLocked;
  window.__a3dRecoverWall=bimTryRecoverWallFromRectProfile;
  window.__a3dRoomBoundaryAt=bimFindRoomBoundaryAt;
  window.__a3dPolyArea=bimPolyArea;
  window.__a3dPointInPoly=bimPointInPoly;
  window.__a3dTouchFakeEvent=bimTouchFakeEvent;
  window.__a3dTouchDist=bimTouchDist;
  window.__a3dTouchMid=bimTouchMid;
  window.__a3dMarquee=bimApplyMarquee;
  window.__a3dDuplicate=duplicateSelection;
  window.__a3dSelSet=function(){return A3D.selSet.slice();};
  window.__a3dLayers=function(){return JSON.parse(JSON.stringify(A3D.layers));};
