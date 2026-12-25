/* manifests.js -- V326: what each block provides, as data (hub/hub.js reads it). A block is the app's own engine
   ("app"), BimCraft ("bimcraft"), CivilCraft ("civilcraft", V337), CadCraft ("cadcraft", V338), PartCraft ("partcraft", V339), TakeoffCraft ("takeoffcraft", V341), MarkupCraft ("markupcraft", V342), ModelCraft ("modelcraft", V343), DetailCraft ("detailcraft", V344) or That Open ("thatopen"); a later repo adds its own lines, and hubCollisions and
   hubOverlaps say at once what it duplicates. A line: the capability, its domain ("site": the app's model and map;
   "building": the project's IFC building in the BIM mode; "civil": civil design in the Civil mode, V337; "any"), its
   label, and how it runs: cmd (a command of the app's map) or press (a control in BimCraft's page). docs/research/
   plan-block-architecture.md lists them with the owner's decisions. */
var HUB_MANIFESTS=[
  /* the app's own engine: the site, its analysis and the app's own model */
  {block:'app',cap:'measure.length',domain:'site',label:'Measure',cmd:'measure'},
  {block:'app',cap:'walk',domain:'site',label:'Walk',cmd:'walk'},
  {block:'app',cap:'render',domain:'site',label:'Rendered view',cmd:'render'},
  {block:'app',cap:'select.all',domain:'site',label:'Select all',cmd:'selAll'},
  /* __acad3dV331: wall, grid, room and tag room are BimCraft's in every domain (the owner, 2026-12-05) */
  {block:'app',cap:'text',domain:'site',label:'Text',cmd:'text'},
  {block:'app',cap:'sheet',domain:'site',label:'Sheet layout',cmd:'sheetlayout'},
  {block:'app',cap:'import.ifc',domain:'site',label:'Import IFC',cmd:'ifcin'},
  {block:'app',cap:'export.ifc',domain:'site',label:'Export IFC',cmd:'ifcout'},
  {block:'app',cap:'export.gltf',domain:'site',label:'Export glTF',cmd:'gltfout'},
  /* __acad3dV327: the app's own building tools, in the building's domain, where BimCraft is the owner's choice (D2) */
  {block:'app',cap:'wall',domain:'building',label:'wall',act:'bim:wall'},
  {block:'app',cap:'door',domain:'building',label:'door',act:'bim:door'},
  {block:'app',cap:'window',domain:'building',label:'window',act:'bim:window'},
  {block:'app',cap:'column',domain:'building',label:'column',act:'bim:column'},
  {block:'app',cap:'floor',domain:'building',label:'floor',act:'bim:floor'},
  {block:'app',cap:'roof',domain:'building',label:'roof',act:'bim:roof'},
  {block:'app',cap:'ceiling',domain:'building',label:'ceiling',act:'bim:ceiling'},
  {block:'app',cap:'stair',domain:'building',label:'stair',act:'bim:stair'},
  {block:'app',cap:'room',domain:'building',label:'room',act:'bim:room'},
  {block:'app',cap:'room.tag',domain:'building',label:'room.tag',act:'bim:tagroom'},
  {block:'app',cap:'level',domain:'building',label:'level',act:'bim:level'},
  {block:'app',cap:'beam',domain:'building',label:'beam',act:'bim:beam'},
  {block:'app',cap:'foundation',domain:'building',label:'foundation',act:'bim:footing'},
  {block:'app',cap:'foundation',domain:'building',label:'foundation',act:'bim:foundslab'},
  {block:'app',cap:'foundation',domain:'building',label:'foundation',act:'bim:foundwall'},
  {block:'app',cap:'structure',domain:'building',label:'structure',act:'bim:analyze'},
  /* __acad3dV335: the Build tab's family tools (the app's own library stays, for the site and CAD) */
  {block:'app',cap:'family.place',domain:'building',label:'Component',act:'bim:component'},
  {block:'app',cap:'family.load',domain:'building',label:'Load Family',act:'bim:famimport'},   /* __acad3dV333: the button; the analysis is BimCraft's */
  /* __acad3dV329: the ribbon's other building tools (duplication-audit.md bug 4) */
  {block:'app',cap:'grid',domain:'building',label:'grid',act:'bim:grid'},
  {block:'app',cap:'wall.join',domain:'building',label:'wall.join',act:'bim:joinwalls'},
  {block:'app',cap:'wall.join',domain:'building',label:'wall.join',act:'bim:mergewalls'},
  {block:'app',cap:'room.tagall',domain:'building',label:'room.tagall',act:'bim:tagallrooms'},
  {block:'app',cap:'classification',domain:'building',label:'classification',act:'bim:classification'},
  /* __acad3dV337b: the app's own site tools that CivilCraft does more deeply (research-v336-gaps.md decision 3, the owner's
     "all as recommended"): in the civil domain, CivilCraft's (HUB_WINNERS); the app's ribbon action (act) or typed command
     (cmds) opens the Civil tab and starts CivilCraft's tool. The app's code stays: its TIN is what the analysis boards read */
  {block:'app',cap:'alignment',domain:'civil',label:'Alignment',act:'bim:alignment',cmds:['alignment']},
  {block:'app',cap:'profile',domain:'civil',label:'Profile view',cmds:['profileview']},
  {block:'app',cap:'station.offset',domain:'civil',label:'Station and offset',cmds:['stationoffset']},
  {block:'app',cap:'grading.pad',domain:'civil',label:'Grade pads',cmds:['grade']},
  {block:'app',cap:'breakline',domain:'civil',label:'Breakline',cmds:['breakline']},
  {block:'app',cap:'surface.boundary',domain:'civil',label:'Terrain boundary',cmds:['terrainboundary']},
  {block:'app',cap:'runoff',domain:'civil',label:'Rain flow',cmds:['rainflow']},
  {block:'app',cap:'gis.import',domain:'civil',label:'Import GeoJSON or KML',act:'bim:geoimport',cmds:['geoimport']},
  {block:'app',cap:'gis.export',domain:'civil',label:'Export GeoJSON',cmds:['geoexport']},
  /* BimCraft: the building, in the BIM mode */
  {block:'bimcraft',cap:'measure.length',domain:'building',label:'Measure',press:'[data-toggle="measure"]'},
  {block:'bimcraft',cap:'walk',domain:'building',label:'Walk',press:'[data-toggle="walk"]'},
  {block:'bimcraft',cap:'render',domain:'building',label:'Render',press:'[data-render-open]'},
  {block:'bimcraft',cap:'section.plane',domain:'building',label:'Section',press:'[data-toggle="section"]'},
  {block:'bimcraft',cap:'select.all',domain:'building',label:'Select all',press:'[data-act="select-all"]'},
  {block:'bimcraft',cap:'hide.isolate',domain:'building',label:'Hide, isolate',press:'[data-vis="hide"]'},
  {block:'bimcraft',cap:'wall',domain:'building',label:'Wall',press:'[data-ws-command="wall"]',tab:'architecture'},
  {block:'bimcraft',cap:'door',domain:'building',label:'door',press:'[data-ws-command="door"]',tab:'architecture'},
  {block:'bimcraft',cap:'window',domain:'building',label:'window',press:'[data-ws-command="window"]',tab:'architecture'},
  {block:'bimcraft',cap:'column',domain:'building',label:'column',press:'[data-ws-command="column"]',tab:'architecture'},
  {block:'bimcraft',cap:'floor',domain:'building',label:'floor',press:'[data-ws-command="floor"]',tab:'architecture'},
  {block:'bimcraft',cap:'roof',domain:'building',label:'roof',press:'[data-ws-command="roof"]',tab:'architecture'},
  {block:'bimcraft',cap:'ceiling',domain:'building',label:'ceiling',press:'[data-ws-command="ceiling"]',tab:'architecture'},
  {block:'bimcraft',cap:'stair',domain:'building',label:'stair',press:'[data-ws-command="stair"]',tab:'architecture'},
  {block:'bimcraft',cap:'level',domain:'building',label:'level',press:'[data-ws-command="level"]',tab:'architecture'},
  {block:'bimcraft',cap:'beam',domain:'building',label:'beam',press:'[data-ws-command="model.beam"]',tab:'structure'},   /* __acad3dV374d: it pressed Framing, which frames a wall that is there */
  {block:'bimcraft',cap:'foundation',domain:'building',label:'foundation',press:'[data-ws-command="foundation"]',tab:'structure'},
  {block:'bimcraft',cap:'grid',domain:'building',label:'Grid',press:'[data-ws-command="grid"]'},
  {block:'bimcraft',cap:'wall.join',domain:'building',label:'Join walls',press:'[data-mtool="wrejoin"]'},   /* __acad3dV329: input-bimcraft.js wall.connect */
  {block:'bimcraft',cap:'room.tagall',domain:'building',label:'Tag all rooms',press:'[data-sp-tagall]'},   /* spaces-ui.js: Tag all untagged */
  {block:'bimcraft',cap:'classification',domain:'building',label:'Classification',press:'[data-cls-open]'},   /* classify-ui.js */
  {block:'bimcraft',cap:'room',domain:'building',label:'Room',press:'[data-ws-command="room"]',tab:'architecture'},
  {block:'bimcraft',cap:'room.tag',domain:'building',label:'Tag room',press:'[data-ws-command="tagroom"]',tab:'architecture'},
  {block:'bimcraft',cap:'sheet',domain:'building',label:'Sheet',press:'[data-ws-command="sheet"]'},
  {block:'bimcraft',cap:'schedule',domain:'building',label:'Schedules',press:'[data-ws-command="schedule"]'},
  {block:'bimcraft',cap:'structure',domain:'building',label:'Structural analysis',press:'[data-ws-command="analysis"]',tab:'analyze'},
  {block:'bimcraft',cap:'family.place',domain:'building',label:'Component',press:'[data-ws-command="component"]',tab:'architecture'},
  {block:'bimcraft',cap:'family.load',domain:'building',label:'Load Family',press:'[data-ws-command="loadfamily"]',tab:'insert'},
  {block:'bimcraft',cap:'clash',domain:'building',label:'Interference check',press:'[data-ws-command="clash"]'},
  {block:'bimcraft',cap:'import.ifc',domain:'building',label:'Open IFC',press:'.ws-titlebar [data-ws-command="open"]'},
  {block:'bimcraft',cap:'export.ifc',domain:'building',label:'Save as IFC',press:'.ws-titlebar [data-ws-command="save"]'},
  {block:'bimcraft',cap:'export.gltf',domain:'building',label:'Export glTF',press:'[data-glb-export]'},
  {block:'bimcraft',cap:'pointcloud',domain:'building',label:'Point cloud',press:'[data-cloud-open]'},
  {block:'bimcraft',cap:'vr',domain:'building',label:'VR',press:'[data-xr-enter]'},
  /* __acad3dV337: CivilCraft, civil design, in the Civil mode (research-v336-gaps.md decision 2); pressed in its page */
  {block:'civilcraft',cap:'surface.merge',domain:'civil',label:'Merge and clip surfaces',press:'[data-cmd="surface-merge"]',ribbon:{tab:'civil',panel:'Ground'}},
  {block:'civilcraft',cap:'terrain.contours',domain:'civil',label:'Terrain from contours',press:'[data-cmd="ground-contours"]',ribbon:{tab:'civil',panel:'Ground'}},
  {block:'civilcraft',cap:'breakline',domain:'civil',label:'Breakline',press:'[data-cmd="breakline"]',ribbon:{tab:'civil',panel:'Ground'}},
  {block:'civilcraft',cap:'surface.boundary',domain:'civil',label:'Boundary',press:'[data-cmd="boundary"]',ribbon:{tab:'civil',panel:'Ground'}},   /* __acad3dV337b */
  {block:'civilcraft',cap:'feature.line',domain:'civil',label:'Feature line',press:'[data-cmd="feature"]',ribbon:{tab:'civil',panel:'Ground'}},
  {block:'civilcraft',cap:'section.cross',domain:'civil',label:'Cross sections',press:'[data-cmd="sections"]',ribbon:{tab:'civil',panel:'Ground'}},
  {block:'civilcraft',cap:'alignment',domain:'civil',label:'Alignment',press:'[data-cmd="alignment"]',ribbon:{tab:'civil',panel:'Design'}},
  {block:'civilcraft',cap:'profile',domain:'civil',label:'Profile view',press:'[data-cmd="profile"]',ribbon:{tab:'civil',panel:'Design'}},
  {block:'civilcraft',cap:'corridor',domain:'civil',label:'Corridor templates',press:'[data-cmd="corridor-templates"]',ribbon:{tab:'civil',panel:'Design'}},
  {block:'civilcraft',cap:'grading.pad',domain:'civil',label:'Pad to grade',press:'[data-cmd="pad"]',ribbon:{tab:'civil',panel:'Design'}},
  {block:'civilcraft',cap:'parking',domain:'civil',label:'Parking lot',press:'[data-cmd="parking"]',ribbon:{tab:'civil',panel:'Design'}},
  {block:'civilcraft',cap:'junction',domain:'civil',label:'Junctions and striping',press:'[data-cmd="geo-road"]',ribbon:{tab:'civil',panel:'Design'}},
  {block:'civilcraft',cap:'solar',domain:'civil',label:'Solar arrays',press:'[data-cmd="solar"]',ribbon:{tab:'civil',panel:'Design'}},
  {block:'civilcraft',cap:'pipe.gravity',domain:'civil',label:'Gravity pipe',press:'[data-cmd="pipe"]',ribbon:{tab:'civil',panel:'Networks'}},
  {block:'civilcraft',cap:'pipe.pressure',domain:'civil',label:'Water mains',press:'[data-cmd="water"]',ribbon:{tab:'civil',panel:'Networks'}},
  {block:'civilcraft',cap:'utility',domain:'civil',label:'Utility networks',press:'[data-cmd="utilities"]',ribbon:{tab:'civil',panel:'Networks'}},
  {block:'civilcraft',cap:'pond',domain:'civil',label:'Detention ponds',press:'[data-cmd="eg-pond"]',ribbon:{tab:'civil',panel:'Water and Earth'}},
  {block:'civilcraft',cap:'runoff',domain:'civil',label:'Make it rain',press:'[data-cmd="eg-rain"]',ribbon:{tab:'civil',panel:'Water and Earth'}},
  {block:'civilcraft',cap:'earthwork.balance',domain:'civil',label:'Earthwork balancer',press:'[data-cmd="eg-earthwork"]',ribbon:{tab:'civil',panel:'Water and Earth'}},
  {block:'civilcraft',cap:'route.best',domain:'civil',label:'Best route',press:'[data-cmd="eg-route"]',ribbon:{tab:'civil',panel:'Water and Earth'}},
  {block:'civilcraft',cap:'soils',domain:'civil',label:'Soils and slopes',press:'[data-cmd="geo-soil"]',ribbon:{tab:'civil',panel:'Water and Earth'}},
  {block:'civilcraft',cap:'survey.adjust',domain:'civil',label:'Survey adjustment',press:'[data-cmd="geo-survey"]',ribbon:{tab:'civil',panel:'Survey and GIS'}},
  {block:'civilcraft',cap:'survey.points',domain:'civil',label:'Point groups',press:'[data-cmd="point-groups"]',ribbon:{tab:'civil',panel:'Survey and GIS'}},
  {block:'civilcraft',cap:'crs',domain:'civil',label:'Coordinate system',press:'[data-cmd="crs"]',ribbon:{tab:'civil',panel:'Survey and GIS'}},
  {block:'civilcraft',cap:'gis.import',domain:'civil',label:'Import GIS',press:'[data-cmd="gis-import"]',ribbon:{tab:'civil',panel:'Survey and GIS'}},
  {block:'civilcraft',cap:'gis.export',domain:'civil',label:'Export GIS',press:'[data-cmd="gis-export"]',ribbon:{tab:'civil',panel:'Survey and GIS'}},
  {block:'civilcraft',cap:'gis.analysis',domain:'civil',label:'GIS analysis',press:'[data-cmd="gis-analysis"]',ribbon:{tab:'civil',panel:'Survey and GIS'}},
  {block:'civilcraft',cap:'basemap',domain:'civil',label:'Map layers',press:'[data-cmd="basemap"]',ribbon:{tab:'civil',panel:'Survey and GIS'}},
  {block:'civilcraft',cap:'measure.length',domain:'civil',label:'Measure',press:'[data-cmd="measure"]',ribbon:{tab:'civil',panel:'View'}},
  {block:'civilcraft',cap:'station.offset',domain:'civil',label:'Station and offset',press:'[data-cmd="measure-sta"]',ribbon:{tab:'civil',panel:'View'}},   /* __acad3dV337b */
  {block:'civilcraft',cap:'view.3d',domain:'civil',label:'3D view',press:'[data-cmd="view3d"]',ribbon:{tab:'civil',panel:'View'}},
  {block:'civilcraft',cap:'export.landxml',domain:'civil',label:'Export LandXML',press:'[data-cmd="landxml"]',ribbon:{tab:'civil',panel:'Export'}},
  {block:'civilcraft',cap:'export.dwg',domain:'civil',label:'Export DWG',press:'[data-cmd="dwg"]',ribbon:{tab:'civil',panel:'Export'}},
  {block:'civilcraft',cap:'export.ifc',domain:'civil',label:'Export IFC',press:'[data-cmd="ifc"]',ribbon:{tab:'civil',panel:'Export'}},
  /* __acad3dV338: CadCraft, the drawing block (cad/cadcraft-app.js), in a domain of its own: each a [data-cmd] control of its page */
  {block:'cadcraft',cap:'file.open',domain:'cad',label:'Open DWG or DXF',press:'[data-cmd="OPEN"]',ribbon:{tab:'cad',panel:'File'}},
  {block:'cadcraft',cap:'file.save',domain:'cad',label:'Save',press:'[data-cmd="SAVE"]',ribbon:{tab:'cad',panel:'File'}},
  {block:'cadcraft',cap:'plot.pdf',domain:'cad',label:'Plot',press:'[data-cmd="PLOT"]',ribbon:{tab:'cad',panel:'File'}},
  {block:'cadcraft',cap:'line',domain:'cad',label:'Line',press:'[data-cmd="LINE"]',ribbon:{tab:'cad',panel:'Draw'}},
  {block:'cadcraft',cap:'polyline',domain:'cad',label:'Polyline',press:'[data-cmd="PLINE"]',ribbon:{tab:'cad',panel:'Draw'}},
  {block:'cadcraft',cap:'circle',domain:'cad',label:'Circle',press:'[data-cmd="CIRCLE"]',ribbon:{tab:'cad',panel:'Draw'}},
  {block:'cadcraft',cap:'move',domain:'cad',label:'Move',press:'[data-cmd="MOVE"]',ribbon:{tab:'cad',panel:'Modify'}},
  {block:'cadcraft',cap:'offset',domain:'cad',label:'Offset',press:'[data-cmd="OFFSET"]',ribbon:{tab:'cad',panel:'Modify'}},
  {block:'cadcraft',cap:'trim',domain:'cad',label:'Trim',press:'[data-cmd="TRIM"]',ribbon:{tab:'cad',panel:'Modify'}},
  {block:'cadcraft',cap:'dim.linear',domain:'cad',label:'Linear dimension',press:'[data-cmd="DIMLINEAR"]',ribbon:{tab:'cad',panel:'Annotate'}},
  {block:'cadcraft',cap:'leader',domain:'cad',label:'Leader',press:'[data-cmd="MLEADER"]',ribbon:{tab:'cad',panel:'Annotate'}},
  {block:'cadcraft',cap:'block.insert',domain:'cad',label:'Insert block',press:'[data-cmd="INSERT"]',ribbon:{tab:'cad',panel:'Blocks'}},
  {block:'cadcraft',cap:'sheet.new',domain:'cad',label:'New sheet',press:'[data-cmd="LAYOUT"]',ribbon:{tab:'cad',panel:'Sheets'}},
  /* __acad3dV339: PartCraft, the block for parts and assemblies (parts/partcraft-app.js), in a domain of its own */
  {block:'partcraft',cap:'part.new',domain:'parts',label:'New part',press:'[data-cmd="new"]',ribbon:{tab:'parts',panel:'File'}},
  {block:'partcraft',cap:'part.open',domain:'parts',label:'Open part',press:'[data-cmd="open"]',ribbon:{tab:'parts',panel:'File'}},
  {block:'partcraft',cap:'sketch',domain:'parts',label:'Sketch',press:'[data-cmd="sketch"]',ribbon:{tab:'parts',panel:'Sketch'}},
  {block:'partcraft',cap:'extrude',domain:'parts',label:'Extrude',press:'[data-cmd="extrude"]',ribbon:{tab:'parts',panel:'Features'}},
  {block:'partcraft',cap:'cut.extrude',domain:'parts',label:'Cut extrude',press:'[data-cmd="cut-extrude"]',ribbon:{tab:'parts',panel:'Features'}},
  {block:'partcraft',cap:'revolve',domain:'parts',label:'Revolve',press:'[data-cmd="revolve"]',ribbon:{tab:'parts',panel:'Features'}},
  {block:'partcraft',cap:'hole',domain:'parts',label:'Hole',press:'[data-cmd="hole"]',ribbon:{tab:'parts',panel:'Features'}},
  {block:'partcraft',cap:'fillet',domain:'parts',label:'Fillet',press:'[data-cmd="fillet"]',ribbon:{tab:'parts',panel:'Features'}},
  {block:'partcraft',cap:'chamfer',domain:'parts',label:'Chamfer',press:'[data-cmd="chamfer"]',ribbon:{tab:'parts',panel:'Features'}},
  {block:'partcraft',cap:'shell',domain:'parts',label:'Shell',press:'[data-cmd="shell"]',ribbon:{tab:'parts',panel:'Features'}},
  {block:'partcraft',cap:'part.drawing',domain:'parts',label:'Drawing',press:'[data-cmd="drawing"]',ribbon:{tab:'parts',panel:'Drawing'}},
  {block:'partcraft',cap:'gdt.fcf',domain:'parts',label:'Feature control frame',press:'[data-cmd="dr-fcf"]',ribbon:{tab:'parts',panel:'Drawing'}},
  {block:'partcraft',cap:'assembly.new',domain:'parts',label:'New assembly',press:'[data-cmd="asm-new"]',ribbon:{tab:'parts',panel:'Assembly'}},
  {block:'partcraft',cap:'assembly.joint',domain:'parts',label:'Joint',press:'[data-cmd="asm-joint"]',ribbon:{tab:'parts',panel:'Assembly'}},
  {block:'partcraft',cap:'assembly.check',domain:'parts',label:'Check interference',press:'[data-cmd="asm-check"]',ribbon:{tab:'parts',panel:'Assembly'}},
  /* __acad3dV341: TakeoffCraft, the block for quantity takeoff and estimating (takeoff/takeoffcraft-app.js), in a domain of its own */
  {block:'takeoffcraft',cap:'takeoff.new',domain:'takeoff',label:'New takeoff',press:'[data-act="new-takeoff"]',ribbon:{tab:'takeoff',panel:'File'}},
  {block:'takeoffcraft',cap:'plans.open',domain:'takeoff',label:'Open plans',press:'[data-act="open-pdf"]',ribbon:{tab:'takeoff',panel:'File'}},
  {block:'takeoffcraft',cap:'takeoff.open',domain:'takeoff',label:'Open takeoff',press:'[data-act="open-project"]',ribbon:{tab:'takeoff',panel:'File'}},
  {block:'takeoffcraft',cap:'takeoff.save',domain:'takeoff',label:'Save takeoff',press:'[data-act="save-project"]',ribbon:{tab:'takeoff',panel:'File'}},
  {block:'takeoffcraft',cap:'scale.calibrate',domain:'takeoff',label:'Calibrate',press:'[data-tool="calibrate"]',ribbon:{tab:'takeoff',panel:'Measure'}},
  {block:'takeoffcraft',cap:'measure.linear',domain:'takeoff',label:'Linear',press:'[data-tool="linear"]',ribbon:{tab:'takeoff',panel:'Measure'}},
  {block:'takeoffcraft',cap:'measure.area',domain:'takeoff',label:'Area',press:'[data-tool="area"]',ribbon:{tab:'takeoff',panel:'Measure'}},
  {block:'takeoffcraft',cap:'room.fill',domain:'takeoff',label:'Room fill',press:'[data-tool="room"]',ribbon:{tab:'takeoff',panel:'Measure'}},
  {block:'takeoffcraft',cap:'count',domain:'takeoff',label:'Count',press:'[data-tool="count"]',ribbon:{tab:'takeoff',panel:'Count'}},
  {block:'takeoffcraft',cap:'count.auto',domain:'takeoff',label:'Auto count',press:'[data-tool="autocount"]',ribbon:{tab:'takeoff',panel:'Count'}},
  {block:'takeoffcraft',cap:'estimate.xlsx',domain:'takeoff',label:'Estimate as XLSX',press:'[data-act="export-xlsx"]',ribbon:{tab:'takeoff',panel:'Export'}},
  {block:'takeoffcraft',cap:'estimate.csv',domain:'takeoff',label:'Estimate as CSV',press:'[data-act="export-csv"]',ribbon:{tab:'takeoff',panel:'Export'}},
  {block:'takeoffcraft',cap:'materials.list',domain:'takeoff',label:'Material list',press:'[data-act="export-materials"]',ribbon:{tab:'takeoff',panel:'Export'}},
  {block:'takeoffcraft',cap:'plans.marked',domain:'takeoff',label:'Marked PDF',press:'[data-act="export-pdf"]',ribbon:{tab:'takeoff',panel:'Export'}},
  /* __acad3dV342: MarkupCraft, the block for reviewing sheets and PDFs (markup/markupcraft-app.js), in a domain of its own */
  {block:'markupcraft',cap:'sheets.open',domain:'markup',label:'Open sheets',press:'[data-act="open"]',ribbon:{tab:'markup',panel:'File'}},
  {block:'markupcraft',cap:'markup.save',domain:'markup',label:'Save marked-up PDF',press:'[data-act="save"]',ribbon:{tab:'markup',panel:'File'}},
  {block:'markupcraft',cap:'markup.cloud',domain:'markup',label:'Cloud',press:'[data-tool="cloud"]',ribbon:{tab:'markup',panel:'Revise'}},
  {block:'markupcraft',cap:'markup.callout',domain:'markup',label:'Callout',press:'[data-tool="callout"]',ribbon:{tab:'markup',panel:'Annotate'}},
  {block:'markupcraft',cap:'markup.text',domain:'markup',label:'Text',press:'[data-tool="text"]',ribbon:{tab:'markup',panel:'Annotate'}},
  {block:'markupcraft',cap:'markup.stamp',domain:'markup',label:'Stamp',press:'[data-tool="stamp"]',ribbon:{tab:'markup',panel:'Annotate'}},
  {block:'markupcraft',cap:'markup.measure',domain:'markup',label:'Measure',press:'[data-tool="measure"]',ribbon:{tab:'markup',panel:'Measure'}},
  {block:'markupcraft',cap:'markup.area',domain:'markup',label:'Area',press:'[data-tool="area"]',ribbon:{tab:'markup',panel:'Measure'}},
  {block:'markupcraft',cap:'markup.count',domain:'markup',label:'Count',press:'[data-tool="count"]',ribbon:{tab:'markup',panel:'Measure'}},
  {block:'markupcraft',cap:'sheets.compare',domain:'markup',label:'Compare revisions',press:'[data-act="compare"]',ribbon:{tab:'markup',panel:'Revise'}},
  {block:'markupcraft',cap:'sheets.ocr',domain:'markup',label:'Read text (OCR)',press:'[data-act="ocr"]',ribbon:{tab:'markup',panel:'File'}},
  {block:'markupcraft',cap:'issues.bcf',domain:'markup',label:'Issues as BCF',press:'[data-act="list-bcf"]',ribbon:{tab:'markup',panel:'File'}},
  {block:'markupcraft',cap:'issues.xlsx',domain:'markup',label:'Markup list as XLSX',press:'[data-act="list-xlsx"]',ribbon:{tab:'markup',panel:'File'}},
  /* __acad3dV343: ModelCraft, the block for free-form 3D modelling (model/modelcraft-app.js), in a domain of its own beside the app's modeller (D3) */
  {block:'modelcraft',cap:'model.new',domain:'model',label:'New model',press:'[data-act="new"]',ribbon:{tab:'model',panel:'File'}},
  {block:'modelcraft',cap:'model.open',domain:'model',label:'Open model',press:'[data-act="open"]',ribbon:{tab:'model',panel:'File'}},
  {block:'modelcraft',cap:'model.import',domain:'model',label:'Import',press:'[data-act="import"]',ribbon:{tab:'model',panel:'File'}},
  {block:'modelcraft',cap:'model.save',domain:'model',label:'Save model',press:'[data-act="save"]',ribbon:{tab:'model',panel:'File'}},
  {block:'modelcraft',cap:'model.stl',domain:'model',label:'Export STL',press:'[data-export="stl"]',ribbon:{tab:'model',panel:'File'}},
  {block:'modelcraft',cap:'model.pushpull',domain:'model',label:'Push/Pull',press:'[data-tool="push"]',ribbon:{tab:'model',panel:'Modify'}},
  {block:'modelcraft',cap:'model.follow',domain:'model',label:'Follow Me',press:'[data-tool="follow"]',ribbon:{tab:'model',panel:'Modify'}},
  {block:'modelcraft',cap:'model.offset',domain:'model',label:'Offset',press:'[data-tool="offset"]',ribbon:{tab:'model',panel:'Modify'}},
  {block:'modelcraft',cap:'model.move',domain:'model',label:'Move',press:'[data-tool="move"]',ribbon:{tab:'model',panel:'Modify'}},
  {block:'modelcraft',cap:'model.rotate',domain:'model',label:'Rotate',press:'[data-tool="rotate"]',ribbon:{tab:'model',panel:'Modify'}},
  {block:'modelcraft',cap:'model.scale',domain:'model',label:'Scale',press:'[data-tool="scale"]',ribbon:{tab:'model',panel:'Modify'}},
  {block:'modelcraft',cap:'model.component',domain:'model',label:'Make component',press:'[data-act="component"]',ribbon:{tab:'model',panel:'Organize'}},
  {block:'modelcraft',cap:'model.group',domain:'model',label:'Make group',press:'[data-act="group"]',ribbon:{tab:'model',panel:'Organize'}},
  {block:'modelcraft',cap:'model.union',domain:'model',label:'Solid union',press:'[data-act="solid-union"]',ribbon:{tab:'model',panel:'Organize'}},
  {block:'modelcraft',cap:'model.subtract',domain:'model',label:'Solid subtract',press:'[data-act="solid-subtract"]',ribbon:{tab:'model',panel:'Organize'}},
  /* __acad3dV344: DetailCraft, the block for steel detailing (detail/detailcraft-app.js), in a domain of its own */
  {block:'detailcraft',cap:'detail.new',domain:'detail',label:'New model',press:'[data-act="new"]',ribbon:{tab:'detail',panel:'File'}},
  {block:'detailcraft',cap:'detail.open',domain:'detail',label:'Open model',press:'[data-act="open"]',ribbon:{tab:'detail',panel:'File'}},
  {block:'detailcraft',cap:'detail.save',domain:'detail',label:'Save model',press:'[data-act="save"]',ribbon:{tab:'detail',panel:'File'}},
  {block:'detailcraft',cap:'detail.ifc',domain:'detail',label:'Export IFC',press:'[data-act="ifc"]',ribbon:{tab:'detail',panel:'File'}},
  {block:'detailcraft',cap:'steel.beam',domain:'detail',label:'Beam',press:'[data-act="tool:beam"]',ribbon:{tab:'detail',panel:'Place'}},
  {block:'detailcraft',cap:'steel.column',domain:'detail',label:'Column',press:'[data-act="tool:column"]',ribbon:{tab:'detail',panel:'Place'}},
  {block:'detailcraft',cap:'steel.brace',domain:'detail',label:'Brace',press:'[data-act="tool:brace"]',ribbon:{tab:'detail',panel:'Place'}},
  {block:'detailcraft',cap:'steel.plate',domain:'detail',label:'Plate',press:'[data-act="tool:plate"]',ribbon:{tab:'detail',panel:'Place'}},
  {block:'detailcraft',cap:'conn.endplates',domain:'detail',label:'End plates',press:'[data-act="endplates"]',ribbon:{tab:'detail',panel:'Connect'}},
  {block:'detailcraft',cap:'conn.baseplate',domain:'detail',label:'Base plate',press:'[data-act="baseplate"]',ribbon:{tab:'detail',panel:'Connect'}},
  {block:'detailcraft',cap:'conn.splice',domain:'detail',label:'Splice',press:'[data-act="splice"]',ribbon:{tab:'detail',panel:'Connect'}},
  {block:'detailcraft',cap:'conn.gusset',domain:'detail',label:'Gusset',press:'[data-act="gusset"]',ribbon:{tab:'detail',panel:'Connect'}},
  {block:'detailcraft',cap:'conn.sheartabs',domain:'detail',label:'Shear tabs',press:'[data-act="sheartabs"]',ribbon:{tab:'detail',panel:'Connect'}},
  {block:'detailcraft',cap:'shop.drawings',domain:'detail',label:'Drawings',press:'[data-act="drawings"]',ribbon:{tab:'detail',panel:'Output'}},
  {block:'detailcraft',cap:'shop.nc1',domain:'detail',label:'NC1 files',press:'[data-act="nc"]',ribbon:{tab:'detail',panel:'Output'}},
  {block:'detailcraft',cap:'shop.bom',domain:'detail',label:'Bill of materials',press:'[data-act="bom"]',ribbon:{tab:'detail',panel:'Output'}},
  /* That Open: the IFC reader behind the app's Import IFC (V334: its Review retired; IFC files are looked at in the BIM mode) */
  {block:'thatopen',cap:'ifc.read',domain:'any',label:'IFC reader (web-ifc)'}
];
/* __acad3dV337c: the sister apps as tabs of the app's ribbon, beside Architecture and Structure (the owner, 2026-12-05:
   "civil and other craft products should be on the top nav bar ... they must act like in the same app"): a tab of the
   app's ribbon that opens its block's mode, its panels the block's tools (manifest lines with ribbon {tab: id}); rail,
   the left rail's tab that is the mode. A later app (CadCraft, PartCraft) adds its line. */
var HUB_CRAFTS=[{id:'civil',name:'Civil',block:'civilcraft',domain:'civil',rail:'civilcraft'},
  {id:'cad',name:'CAD',block:'cadcraft',domain:'cad',rail:'cadcraft'},   /* __acad3dV338 */
  {id:'parts',name:'Parts',block:'partcraft',domain:'parts',rail:'partcraft'},   /* __acad3dV339 */
  {id:'takeoff',name:'Takeoff',block:'takeoffcraft',domain:'takeoff',rail:'takeoffcraft'},   /* __acad3dV341 */
  {id:'markup',name:'Markup',block:'markupcraft',domain:'markup',rail:'markupcraft'},   /* __acad3dV342 */
  {id:'model',name:'Model',block:'modelcraft',domain:'model',rail:'modelcraft'},   /* __acad3dV343 */
  {id:'detail',name:'Detail',block:'detailcraft',domain:'detail',rail:'detailcraft'}];   /* __acad3dV344 */
/* the owner's choices where two blocks do one thing in one domain (docs/research/plan-block-architecture.md, D1) */
var HUB_WINNERS={'ifc.read':'thatopen',
  /* D2, the owner 2026-11-30 ("as long as they not colliding, each has each purpose, as they were designed for"): the
     building is BimCraft's, the site the app's */
  'wall@building':'bimcraft','door@building':'bimcraft','window@building':'bimcraft','column@building':'bimcraft','floor@building':'bimcraft',
  'roof@building':'bimcraft','ceiling@building':'bimcraft','stair@building':'bimcraft','room@building':'bimcraft','room.tag@building':'bimcraft',
  'level@building':'bimcraft','beam@building':'bimcraft','foundation@building':'bimcraft','structure@building':'bimcraft','family.place@building':'bimcraft','family.load@building':'bimcraft',
  /* __acad3dV329 */
  'grid@building':'bimcraft','wall.join@building':'bimcraft','room.tagall@building':'bimcraft','classification@building':'bimcraft',
  /* __acad3dV337b: decision 3, the civil overlaps are CivilCraft's */
  'alignment@civil':'civilcraft','profile@civil':'civilcraft','station.offset@civil':'civilcraft','grading.pad@civil':'civilcraft','breakline@civil':'civilcraft',
  'surface.boundary@civil':'civilcraft','runoff@civil':'civilcraft','gis.import@civil':'civilcraft','gis.export@civil':'civilcraft'};
export { HUB_CRAFTS, HUB_MANIFESTS, HUB_WINNERS };
