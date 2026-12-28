/* __acad3dV120: the shell -- the top bar, the command palette and the project tabs, and the boot
   into the BIM workspace. The engine is the next script. */
(function acadTopBar(){
  /* __acad3dV120: the top bar -- the quick-access buttons, and the host for the project tabs that
     the project section below fills. Each button runs its command through the BIM engine. */
  try{
    var QAT=[
      ['saveJson','Save','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h8V3"/><rect x="8" y="13" width="8" height="8"/></svg>'],
      ['openJson','Open','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 6h6l2 2h10v11H3z"/><path d="M3 10h18"/></svg>'],
      '|',
      ['undo','Undo','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M9 7H5V3"/><path d="M5 7a9 9 0 1 1 1 10"/></svg>'],
      ['redo','Redo','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M15 7h4V3"/><path d="M19 7A9 9 0 1 0 18 17"/></svg>'],
      '|',
      ['print','Plot','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="7" rx="1"/><path d="M7 16h10v5H7z"/></svg>']
    ];
    var dispatch=function(act){
      if(window.__a3dCmdSupported&&window.__a3dCmdSupported(act)){window.__a3dRunCmd(act);return;}
      console.warn('[BIM] No command runs the act '+act);
      if(window.__a3dToast)window.__a3dToast('That command is not available');
    };
    var shell=document.createElement('div');shell.id='acad-shell';
    var qat=document.createElement('div');qat.id='acad-qat';
    qat.innerHTML='<div class="acad-logo" title="CAD/BIM workspace">A</div>'+QAT.map(function(q){
      if(q==='|')return '<div class="acad-qsep"></div>';
      return '<button class="acad-qbtn" data-acad-act="'+q[0]+'" title="'+q[1]+'">'+q[2]+'</button>';
    }).join('')+
      /* __acad3dV349f: the file toolbar's other moves (W7): Home, every app's export at once, and any tool by name */
      '<div class="acad-qsep"></div>'+
      '<button class="acad-qbtn acad-qtxt" data-acad-ui="home" title="Home: workspaces, recent projects, help">Home</button>'+
      '<button class="acad-qbtn acad-qtxt" data-acad-ui="export" title="Export set: every app\'s files in one zip">Export</button>'+
      '<button class="acad-qbtn acad-qtxt" data-acad-ui="workflow" title="Workflow: the project\'s notes, tasks, timer and calendar">Workflow</button>'+   /* __acad3dV350a */
      '<button class="acad-qbtn acad-qtxt" data-acad-ui="find" title="Find any tool, in every app (Ctrl+K)">Find a tool</button>'+
      '<div class="acad-spring"></div>';
    shell.appendChild(qat);
    var dt=document.createElement('div');dt.id='acad-doctabs';
    shell.appendChild(dt);
    shell.addEventListener('click',function(e){
      var ab=e.target.closest('[data-acad-act]');
      if(ab)dispatch(ab.getAttribute('data-acad-act'));
      var ub=e.target.closest('[data-acad-ui]'),u=ub&&ub.getAttribute('data-acad-ui'),hb;
      if(u==='home'){hb=document.querySelector('#acad-doctabs [data-dt="start"]');if(hb)hb.click();}
      else if(u==='workflow'){if(window.__a3dWorkflow)window.__a3dWorkflow();}
      else if(u==='find'){if(window.openPalette)window.openPalette();}
      else if(u==='export'){if(window.__a3dExportSetAsk)window.__a3dExportSetAsk();else if(window.__a3dToast)window.__a3dToast('Open a project first');}
    });
    document.body.appendChild(shell);
    document.body.classList.add('acad-on');
  }catch(err){
    console.warn('[BIM] The top bar could not be built.',err);
    setTimeout(function(){if(window.__a3dToast)window.__a3dToast('The top bar could not be built; reload the page');},1500);
  }
})();

(function acadWorkspaceV1(){
  try{

  // ============ SHARED COMMAND REGISTRY (palette == command line) ============
  var CADCMDS=[
    ['LINE',['L'],'line','Draw a line'],['PLINE',['PL','POLYLINE','POLY'],'poly','Draw a polyline'],
    ['WALL',['WA'],'wall','Draw a wall (A for arc segments)'],
    ['RECTANG',['REC','RECT','RECTANGLE'],'rect','Draw a rectangle'],['CIRCLE',['C'],'circle','Draw a circle'],['CIRCLE2P',['C2P'],'circle2p','Draw a circle by the two ends of its diameter'],['CIRCLETTR',['TTR'],'circlettr','Draw a circle tangent to two lines with a radius'],['CIRCLE3P',['C3P'],'circle3p','Draw a circle through three points'],['REVCLOUD',['RC'],'revcloud','Draw a revision cloud round a rectangle'],
    ['ARC',['A'],'arc','Draw a 3-point arc'],['ELLIPSE',['EL'],'ellipse','Draw an ellipse'],
    ['POLYGON',['POL'],'polygon','Draw a polygon'],['SKETCH',['DRAW'],'draw','Freehand sketch'],
    ['MTEXT',['T','MT'],'text','Multiline text, with its height and rotation'],['TEXT',['DT','DTEXT'],'text','Text, with its height and rotation'],
    ['SPLINE',['SPL'],'spline','Spline through fit points'],
    ['ROOM',['RM'],'room','Make a room from an enclosed region'],
    ['ROOMTAG',['RT','TAGROOM'],'roomtag','Tag a room with its number and name'],
    ['TAGALLROOMS',['TAGALL'],'roomtagall','Tag every untagged room on the active level'],
    ['COLOURBY',['COLORBY','LENS'],'colourby','Colour the model by usage, level, type, layer, material, height or any property, with a legend'],   /* __acad3dV136 */
    ['ROOMCOLOR',['COLORFILL','ROOMCOLOUR'],'roomcolor','Fill rooms by Department, then by Occupancy, then off'],   /* __acad3dV105 */
    ['AREAPLAN',['GROSSAREA','AP'],'areaplan','Show or hide the gross area inside the exterior walls on this level'],   /* __acad3dV105b */
    ['WORKFLOW',['WF','NOTES','TASKS','TIMER'],'workflow','The project\'s notes, tasks, timer and calendar'],   /* __acad3dV350a */
    ['ISSUESET',['ISSUE','RESTOREPOINT','BINDER'],'wfrecords','Restore points, issue a set and the report binder'],   /* __acad3dV350b */
    ['CONTACTS',['CALLLOG','PEOPLE'],'wfpeople','The project\'s contacts and the log of calls with them'],   /* __acad3dV350d */
    ['WFAPPS',['CLASHCHECK','QUICKKITS','BCFTOPICS'],'wfapps','The apps\' own items: clash checks, office standard, Quick Kits, site instructions, BCF topics, review link'],   /* __acad3dV350c */
    ['SUNSTUDY',['SHADOWS','SUNPATH'],'sunstudy','Show or hide the shadows on the ground and the sun path, for the site date and time'],   /* __acad3dV107 */
    ['COMMIT',['CHECKPOINT','SAVEVERSION'],'commit','Keep this state of the model as a version, with a message: what changed, element by element'],   /* __acad3dV146 */
    ['HISTORY',['VERSIONS','VERSIONHISTORY'],'history','The model\'s versions: what changed in each, element by element, and Restore'],
    ['BRANCH',['NEWBRANCH','DESIGNOPTION','OPTION'],'branch','Start a design option: a branch of the history, switched to and compared with the others'],   /* __acad3dV151 */
    ['BENCHMARK',['BENCH','FRAMETIME','SPEEDTEST'],'benchmark','Time this device drawing 5,000 and 20,000 elements, with WebGPU and with WebGL; the model is put back as it was'],   /* __acad3dV155 */
    ['GRAPHICS',['RENDERER','WEBGPU','WEBGL'],'graphics','Draw 3D with WebGPU where the browser has it, or always with WebGL in this browser'],   /* __acad3dV153 */
    ['WALK',['WALKTHROUGH','FIRSTPERSON','WALKMODE'],'walk','Walk through the model as a person: walls stop you, stairs a code allows you climb; V third person, F fly, Esc to leave'],   /* __acad3dV203 */
    ['SHEETLAYOUT',['OPENASLAYOUT','SHEETTOLAYOUT'],'sheetlayout','Open the sheet on screen as a layout in the board editor: its viewports become map frames, it prints as one vector page'],   /* __acad3dV175c */
    ['RENDER',['RENDERED','REALISTIC','VISUALSTYLE','DAYLIGHT'],'render','The model rendered in daylight: materials, the sun and the sky, soft shadows; again for the shaded view'],   /* __acad3dV194 */
    ['EXPLODEVIEW',['STOREYSAPART','EXPLODESTOREYS'],'explodeview','The storeys pulled apart upward so each floor can be seen; a slider sets how far. Display only: nothing moves'],   /* __acad3dV275 */
    ['HEADSET',['CARDBOARD','STEREO','VRVIEW'],'headset','The rendered view for a phone in a cardboard viewer: two eyes on the lenses, turned by the head; again to stop'],   /* __acad3dV274 */
    ['MODELGRAPH',['NODES','EXPLORE'],'modelgraph','Model graph and design space'],
    ['DESIGNTOOLS',['DEFINITIONS','DESIGNPYTHON'],'designtools','Design tools and Python or JSON definitions'],
    ['LAYOUTS',['ADAPTIVEPLAN'],'layouts','Generate, compare and resize programme layouts'],
    ['SITEDESIGN',['BIORETENTION','SLOPEPATH','PARKINGTREES'],'sitedesign','Parking, slope paths and water quality'],
    ['BUBBLES',['BUBBLEDIAGRAM','ADJACENCY','PROGRAMME'],'bubbles','The programme as a bubble diagram, its adjacency matrix and links suggested from parameters; CSV in, SVG out'],   /* __acad3dV234 */
    ['WIND',['WINDFLOW','WINDLBM','CFD'],'wind','Wind around the buildings, qualitative: BimCraft\'s lattice Boltzmann solver, a speed plane at 1.5 m over the plan'],   /* __acad3dV221 */
    ['FACADE',['FACADEPHOTO','RECTIFY','PHOTOWALL'],'facade','Your photo rectified onto a wall of the selection: matching points clicked on both, its error from check points'],   /* __acad3dV192 */
    ['FIELDREPORT',['FREPORT','DAILYREPORT','PUNCHLIST','SITEISSUES'],'fieldreport','Field report: items pinned to the model with photos and comments, the daily report, the structure on site, sent and received as a BCF file'],   /* __acad3dV363 */
    ['FIELD',['FIELDWORK','BEARINGS','RESECT','FIELDSTEPS'],'field','Field: where you stand from compass bearings to points of the model, and the field\'s steps in order, with photos'],   /* __acad3dV224 */
    ['HANDS',['HANDTRACK','HANDTRACKING','CAMERAHANDS'],'hands','Your hands from the camera as an input: pinch to click and drag, two hands to move, turn and scale the view; again to stop'],   /* __acad3dV276 */
    ['MERGE',['MERGEBRANCH'],'merge','Merge another branch into this one, element by element, with conflicts shown side by side'],
    ['COMPAREBRANCHES',['COMPAREOPTIONS','OPTIONS'],'comparebranches','Each branch\'s numbers side by side: walls, rooms, areas, cut and fill'],
    ['GRADE',['GRADING','DAYLIGHT','GRADEPADS'],'grade','Grade the pads onto the ground: cut and fill slopes run out to the daylight line, into a proposed surface'],   /* __acad3dV145 */
    ['CUTFILL',['VOLUMES','TINVOLUME','SURFACEVOLUME'],'cutfill','Cut and fill between two surfaces (the existing one first), or of every proposed surface against its existing one'],
    ['CUTFILLMAP',['CUTFILLCOLOUR','CUTFILLCOLOR'],'cutfillmap','Colour the proposed surface by how deep it cuts or fills'],
    ['SPOTELEV',['SPOT','SPOTELEVATION','SPOTHEIGHT'],'spotelev','Label the selected points with the height of the surface under them'],
    ['SLOPEARROWS',['ARROWS','FLOWARROWS'],'slopearrows','Show or hide arrows down the slope of the terrain, with its percentage'],
    ['BREAKLINE',['BRK','BREAKLINES'],'breakline','Hold the selected polylines in the terrain surface as breaklines: the triangles follow them'],   /* __acad3dV144 */
    ['TERRAINBOUNDARY',['TINBOUNDARY','SURFACEBOUNDARY'],'terrainboundary','Trim the terrain surface to the selected closed polyline'],
    ['SLOPEMAP',['SLOPE','SLOPEANALYSIS','GRADEANALYSIS'],'slopemap','Colour the terrain by slope, in the bands of the standards registry (Properties > Site > Standards), with the area of each'],
    ['ELEVATIONMAP',['ELEVATIONBANDS','HYPSOMETRIC'],'elevationmap','Colour the terrain by elevation, in seven bands, with the area of each'],
    ['ASPECTMAP',['ASPECT','ASPECTANALYSIS'],'aspectmap','Colour the terrain by the way it faces: north, north-east, east ...'],
    ['TERRAINANALYSISOFF',['TERRAINOFF'],'terrainviewoff','Stop colouring the terrain'],
    ['LANDXMLOUT',['EXPORTLANDXML','LANDXML'],'landxmlout','Export the terrain surfaces as LandXML 1.2: points, triangles, breaklines and boundary, in the survey\'s own coordinates'],
    ['LANDXMLIN',['IMPORTLANDXML'],'landxmlin','Import the TIN surfaces of a LandXML file, keeping their own triangles'],
    ['SURVEYCHECK',['VERIFYSURVEY','QA'],'surveycheck','Check a survey surface: every line read, duplicates, the surface through every point, bust shots, check shots, control points, and the public terrain'],   /* __acad3dV138 */
    ['SURVEY',['TOPO','SURFACE'],'survey','Make a terrain surface from survey points: contours, and cut and fill against building pads'],   /* __acad3dV108 */
    ['FOOTING',['FTG'],'footing','Isolated footing under a column'],
    ['FOOTINGSALL',[],'footingall','Footings under every column on the active level'],
    ['WALLFOUNDATION',['WF'],'wallfoundation','Strip footing under a wall'],
    ['FOUNDATIONSLAB',['FS'],'foundslab','Foundation slab in an enclosed region'],
    ['PROPERTYLINE',['PROP'],'propertyline','Property line from bearings and distances'],
    ['PROPERTYFROMSHAPE',['PROPSH'],'propertyshape','Property line from the selected closed shape'],
    ['PROPERTYEDIT',['PROPED'],'propertyedit','Edit the legs of the selected property line'],
    ['TRUENORTH',['TN'],'truenorth','Set the angle from project north to true north'],
    ['FLOOR',['FL','SLAB'],'floorTool','Place a floor slab in a closed region'],
    ['CEILING',['CEIL'],'ceilingTool','Place a ceiling in a closed region'],
    ['ROOF',['RF'],'roofTool','Place a roof over a closed region'],
    ['STAIR',['STAIRS'],'stairTool','Draw a stair run'],
    ['COLUMN',['COL'],'columnTool','Place a column'],
    ['BEAM',['BM'],'beamTool','Draw a beam between two points'],
    ['DOOR',['DR'],'doorTool','Place a door in a wall'],
    ['WINDOW',['WIN'],'windowTool','Place a window in a wall'],
    ['GRIDLINE',['GL'],'gridline','Draw a structural gridline'],
    ['SECTION',['SEC'],'sectionTool','Cut a section through the model'],
    ['GIZMO',['GZ'],'gizmo','Show the transform gizmo, or set its alignment'],
    ['PRESSPULL',['PP','PUSHPULL'],'presspull','Push or pull a face: click the face, then drag its arrow or type'],   /* __acad3dV123 */
    ['HATCHEDIT',['HE'],'hatchedit','Change a hatch pattern, angle or scale'],
    ['BOUNDARY',['BO','BPOLY'],'boundary','Trace the closed region around a picked point'],
    ['XLINE',['XL'],'xline','Construction line, infinite both ways'],
    ['RAY',[],'ray','Construction ray, infinite one way'],
    ['MLINE',['ML'],'mline','Multiline'],
    ['POINT',['PO'],'pointTool','Point'],['HATCH',['H','BH'],'hatch','Hatch closed region'],
    ['LEADER',['LE','QLEADER'],'leader','Leader balloon'],['TRIM',['TR'],'trim','Trim to intersection'],
    ['EXTEND',['EX'],'extend','Extend to boundary'],['FILLET',['F'],'fillet','Fillet two walls (radius 0)'],
    ['CHAMFER',['CHA'],'chamfer','Chamfer a corner between two walls'],['EXPLODE',['X'],'explode','Explode into segments'],
    ['MOVE',['M'],'moveTool','Move selection'],['COPY',['CO','CP'],'copyTool','Copy selection from a base point'],['STRETCH',['S'],'stretch','Stretch what a crossing window catches'],['OVERKILL',['OV'],'overkill','Delete duplicate lines and repeated vertices'],['DRAWORDER',['DR'],'draworder','Bring to front or send to back'],['MATCHPROP',['MA','PAINTER'],'matchprop','Copy one object\'s properties to others'],
    ['BREAK',['BR'],'break','Break a wall between two points'],
    ['BREAKATPOINT',['BRP','BREAKAT'],'breakat','Split a wall at one point'],
    ['LENGTHEN',['LEN'],'lengthen','Change a wall length at one end'],
    ['JOIN',['J'],'join','Join lines end to end into polylines, or two walls into one'],
    ['ALIGN',['AL'],'align','Align objects to the first selected'],
    ['DRAWLOT',['LOTDRAW'],'drawLot','Draw the lot on the map, corner by corner'],
    ['ASSISTANT',['AI','ASK'],'assistant','The assistant beside the drawing: ask, attach a zoning document, get options. It works with your own Anthropic key'],
    ['CLAUDE',['CONNECTCLAUDE'],'connectClaude','Connect your own Claude to this project: it reads it and suggests limits, a mass and its storeys'],
    ['LOOKLINK',['SENDLINK'],'lookLink','A link others open to look at the design in 3D, in any browser, with nothing to install'],
    ['SPLITLOT',['SUBDIVIDE'],'splitLot','Split the lot into smaller lots, with a new road where one gives more'],
    ['PARKING',['PARKINGLAYOUT'],'parking','Parking laid out on the lot, round the buildings, and counted'],
    ['TEMPLATE',['STARTFROM'],'startTemplate','Start a design from a template: homes, mixed use or industrial'],
    ['PROGRAM',['ROOMTABLE'],'program','The rooms in a table: what is asked for beside what is in the model, both ways'],
    ['AREAS',['AREAPANEL'],'areas','The areas by department, name, storey or use, against what is asked for'],
    ['COPYCLIP',[],'clipCopy','Copy what is chosen, to paste where you point, on a roof or in another project'],
    ['PASTECLIP',['PASTE'],'clipPaste','Paste what was copied where the pointer is; over a building, on its roof'],
    ['SELECTSIMILAR',['SELSAME'],'selSame','Select the same: kind, use, storey, layer, room or linked copies'],
    ['ISOLATEOBJECTS',['ISOLATE','SHOWONLY'],'isolateObjs','Show only what is chosen'],
    ['UNISOLATEOBJECTS',['UNISOLATE','SHOWALL'],'showAllObjs','Show everything hidden from the menu again'],
    ['LIGHTLOOK',['DARKLOOK'],'lightLook','The light look, or back to the dark one'],
    ['PANELLAYOUTS',['LAYOUTSKEPT'],'panelLayouts','Keep the panels and the toolbar as they stand under a name, and put them back'],
    ['UPDATEVIEWS',['VIEWSUPDATE'],'updateViews','Draw every view on the sheets again, and fit the ones nobody has scaled to the design as it is now'],
    ['COPYUP',[],'copyUp','Copy what is chosen to the storey above, linked'],
    ['COPYDOWN',[],'copyDown','Copy what is chosen to the storey below, linked'],
    ['MAKEUNIQUE',[],'makeUnique','A linked copy on its own from now on'],
    ['SETGAP',['GAP'],'setGap','Type the gap between two or more: the first one chosen stays, the others move'],
    ['DISTRIBUTE',['SPACEEVENLY'],'distribute','Space three or more evenly: the two at the ends stay, every gap is made the same'],
    ['ARRAYRECT',['AR','ARRAY','ARRAYCLASSIC'],'arrayRect','Rectangular array'],
    ['ARRAYPOLAR',['ARP'],'arrayPolar','Polar array'],
    ['ROTATE',['RO'],'rotate','Rotate about a base point'],['ROTATECCW',['RCC'],'rotCCW','Rotate 90 CCW'],
    ['ROTATE0',['RZ'],'rot0','Reset rotation'],['SCALE',['SC','SCU'],'scale','Scale about a base point'],
    ['SCALEDOWN',['SCD'],'scaleDown','Scale to 80%'],['MIRROR',['MI'],'mirror','Mirrored copy'],
    ['OFFSET',['O'],'offset','Parallel copy'],['ERASE',['E','DEL'],'del','Delete selection'],
    /* __acad3dV93: MEASURE was an alias of DIST. In AutoCAD they are different commands --
       DIST reports a distance, MEASURE steps points off along an object -- so the alias made
       the real command unreachable by its own name. */
    ['DIST',['DI','MEASUREGEOM','MEA'],'inqdist','Measure the distance and angle between two points, leaving nothing in the drawing'],['ID',[],'inqid','Show the coordinates of a point'],['AREA',['AA'],'inqarea','Measure the area and perimeter of picked points or of the selected closed objects'],['LIST',['LI','LS'],'inqlist','List the selected objects\' properties and sizes'],   /* __acad3dV255 */
    ['DIVIDE',['DIV'],'divide','Place points dividing an object into equal parts'],
    ['MEASURE',['ME'],'measurePts','Place points at a set spacing along an object'],['DIMLINEAR',['DLI','DIM'],'bimDims','Linear dimension'],
    ['LAYER',['LA','LAYERS'],'layers','Layer Properties Manager'],['DIMBASELINE',['DBA'],'dimbase','Dimensions from the first point of the last linear dimension'],['DIMCONTINUE',['DCO'],'dimcont','Dimensions chained from the last linear dimension'],['DIMORDINATE',['DOR'],'dimord','The X or Y of a point from the origin'],['XATTACH',['XA'],'xattach','Attach a DXF or DWG drawing as a reference'],['XREF',['XR','EXTERNALREFERENCES'],'xref','The attached drawings: reload, detach'],['BEDIT',['BE'],'bedit','Edit a block definition; every insert follows'],['BCLOSE',[],'bclose','Close the block editor, saving or discarding'],['DONUT',['DO','DOUGHNUT'],'donut','Filled rings and dots'],['WIPEOUT',[],'wipeout','Mask what is under an area with the background'],['EXTRUDE',['EXT'],'occtextrude','Extrude closed sketches into true solids (OpenCASCADE)'],['FILLETEDGE',[],'filletedge','Round the edges of a solid'],['CHAMFEREDGE',[],'chamferedge','Bevel the edges of a solid'],['SHELL',[],'occtshell','Hollow a solid, its top open'],['REVOLVE',['REV'],'occtrevolve','Revolve a closed sketch about an axis'],['LOFT',[],'occtloft','A solid through closed sketches at different heights'],['SOLIDUNION',['UNIONSOLID'],'solidunion','Join solids made by the solid tools'],['SOLIDSUBTRACT',['SUBTRACTSOLID'],'solidsubtract','Cut the other solids out of the first'],['SOLIDINTERSECT',['INTERSECTSOLID'],'solidintersect','Keep where the solids overlap'],['EXPORTSTEP',['STEPOUT'],'exportstep','Export solids as a STEP file'],['JOINT',['ASSEMBLYJOINT'],'joint','Join two parts: fixed, a hinge or a slider (the base first)'],['BOM',['PARTSLIST'],'bom','Bill of materials of an assembly, as CSV'],['VIEWBASE',['TECHDRAW','SOLIDVIEWS'],'viewbase','Drawing views of solids: front, top, right, isometric, hidden lines exact'],['MESHREPAIR',['MESHFIX'],'meshrepair','Repair meshes: weld points, drop bad faces, turn faces outward, report holes'],['MESHTOSOLID',['CONVTOSOLID'],'meshtosolid','Make closed meshes true solids (OpenCASCADE)'],['SPREADSHEET',['SHEETCALC','PARAMSHEET'],'spreadsheet','A spreadsheet whose cells read and drive the model (FreeCAD\'s Spreadsheet)'],['MATERIALS',['MAT','MATBROWSEROPEN','RMAT'],'materials','The material library: cards, FreeCAD .FCMat import and export, assign'],['GCTANGENT',[],'gctangent','Constraint: a line tangent to an arc of the selected sketch'],['DCRADIUS',[],'dcradius','Constraint: the radius of an arc of the selected sketch'],['DCDIAMETER',[],'dcdiameter','Constraint: the diameter of an arc of the selected sketch'],['GCPOINTONARC',[],'gcpointonarc','Constraint: a point on an arc of the selected sketch'],['DRAFTANGLE',['TAPER'],'occtdraft','Tilt the sides of a solid by a draft angle'],['SWEEP',[],'occtsweep','Sweep a closed sketch along an open one into a solid'],['SOLIDPATTERN',['PATTERN'],'occtpattern','Linear, polar or mirrored copies joined into a solid'],['THICKNESS',['THICKEN'],'occtthickness','Hollow a solid, the top, the bottom or both open'],['MASSPROP',[],'massprop','Area, centroid and moments of inertia of the selected closed outlines'],['COUNT',[],'countblocks','How many inserts of each block the drawing holds'],['QUICKCALC',['QC','CAL'],'cal','A calculator'],['ATTDEF',['ATT'],'attdef','Define an attribute a block asks for when it is inserted'],['ATTEDIT',['ATE','EATTEDIT'],'attedit','Edit the attributes of a selected block insert'],['STYLE',['ST'],'textstyle','The text style: font and the height of new text'],['DIMSTYLE',['D','DST','DDIM'],'dimstyle','The dimension style: text, arrows, precision, spacing'],['LAYISO',[],'layiso','Isolate the layers of the selected objects: every other layer off'],['LAYUNISO',[],'layuniso','Put back the layers LAYISO turned off'],['LAYOFF',[],'layoff','Turn off the layers of the selected objects'],['LAYFRZ',[],'layfrz','Freeze the layers of the selected objects'],['LAYLCK',[],'laylck','Lock the layers of the selected objects'],['LAYON',[],'layon','Turn every layer on'],['LAYTHW',[],'laythw','Thaw every layer'],['LAYULK',[],'layulkall','Unlock every layer'],['LAYMCUR',[],'laymcur','Make the selected object\'s layer current'],['LAYERP',['LAYP'],'layerp','Undo the last change to the layer settings'],['OSNAP',['OS','DSETTINGS','DS','SE'],'osnapSettings','Object snap and polar tracking settings'],['OSMODE',['F3'],'bimSnap','Toggle object snap'],['POLAR',[],'polar','Toggle polar tracking (F10)'],
    ['ORTHO',[],'bimOrtho','Toggle ortho mode'],['GRID',[],'grid','Toggle grid'],
    ['ZOOM',['Z','ZE','FIT'],'zoomFit','Zoom to fit'],['ZOOMIN',['ZI'],'zoomIn','Zoom in'],
    ['ZOOMOUT',['ZO'],'zoomOut','Zoom out'],['ZOOM100',['Z1'],'view100','Zoom to 100%'],
    ['SELECTALL',['SA','ALL'],'selAll','Select every object'],['CLEAR',[],'selNone','Clear selection'],
    ['SHORTCUTS',['KEYS','HELP','?'],'shortcuts','Keyboard shortcuts'],
    /* __acad3dV115: the document commands, last so the palette's opening list is unchanged */
    ['NEW',['QNEW'],'newProject','Start a new project in a tab of its own'],
    ['OPEN',[],'openJson','Open a project file in a tab of its own'],
    ['CLOSE',[],'closeProject','Close this project\'s tab'],
    ['SAVE',['QSAVE'],'saveJson','Save this project to its file'],
    ['SAVEAS',[],'saveJsonAs','Save this project to a new file, plain or compressed'],   /* __acad3dV172g */
    ['PLOT',['PRINT'],'print','Plot the open sheet, or model space to PDF'],
    ['UNDO',['U'],'undo','Undo the last change'],
    ['REDO',[],'redo','Redo what was undone'],
    /* __acad3dV116: the layout commands */
    ['LAYOUT',['NEWSHEET'],'newSheet','New sheet, the last page in Presentation'],
    ['MODEL',[],'modelTab','Back to the Model tab'],
    ['MSPACE',['MS'],'mspace','Work in the model through a viewport on this sheet'],
    ['PSPACE',['PS'],'pspace','Back to paper space on this sheet'],
    /* __acad3dV124: the library */
    ['BLOCK',['B','BMAKE'],'blockmake','Save the selection to the library as a block'],
    /* __acad3dV125: the frame analysis -- a display turned on and off, as Rhino's analysis modes are */
    ['ANALYZE',['ANALYSE','AN'],'analyze','Open the structural analysis in the BIM mode'],
    ['SUNHOURS',['SUNLIGHTHOURS','DAYLIGHTHOURS'],'sunhours','Hours of direct sun on the ground through the site\'s date, drawn over the plan'],   /* __acad3dV143 */
    ['ANALYZEDESIGN',['ANALYSEDESIGN','AD'],'analyzedesign','Sun hours on the ground and a year of sun on the design\'s roofs and facades, in one step'],   /* __acad3dV366 */
    ['PRESENTDESIGN',['PD'],'presentdesign','Make the design\'s sheets from the model, or bring them up to date, and show them full screen'],   /* __acad3dV367 */
    ['NEWOPTION',['NOP'],'newoption','Make a design option: a copy of the design on screen, which is kept'],   /* __acad3dV369 */
    ['OPTIONS',['DESIGNOPTIONS','COMPAREOPTIONS'],'options','Compare the design options side by side, and open one'],
    ['SOLAR',['SOLARRADIATION','INSOLATION','IRRADIATION'],'solar','A clear-sky year of sun on the roofs and facades: kWh/m2 on each building, shaded by the others'],
    ['RAINFLOW',['RAIN','DRAINAGE','PONDING','RUNOFF'],'rainflow','Where rain runs and ponds on the terrain: flow lines and ponds over the plan'],
    ['SIMCLEAR',['CLEARSIM'],'simclear','Clear the simulations from the drawing'],
    ['DOCS',['GUIDE','MANUAL','USERGUIDE'],'docs','Open the user guide: getting started, every topic, and the command reference'],   /* __acad3dV142 */
    ['RELEASENOTES',['VERSION','WHATSNEW'],'releasenotes','What changed in this version, and every version before it'],
    ['ANALYSES',['ANALYZEPANEL','ANALYSISPANEL'],'analyses','The Analyze tab: every analysis, what it shows now, and its settings'],   /* __acad3dV141 */
    /* __acad3dV127: the alignment */
    ['ALIGNMENT',['ALIGN_CREATE','ALN'],'alignment','Make the selected open polyline an alignment: its vertices become the PIs'],
    ['PROFILEVIEW',['PV'],'profileview','Place the selected alignment\'s profile view where you click'],
    ['STATION',['STA','STAOFF'],'stationoffset','Read the station and offset of points along the selected alignment'],
    /* __acad3dV131: usages */
    ['USAGE',['US'],'usage','Give the selected rooms, floors or masses a usage (Residential, Office...); with none selected, the usages'],
    ['MAKEBUILDING',['MASSTOBUILDING','MB'],'makebuilding','Make the selected masses a BIM building: levels, outer walls and floors, with the same areas and usage'],   /* __acad3dV365 */
    ['USAGES',['USES'],'usages','The usages: each one\'s colour, area ratios, floor-to-floor height, parameters and formulas'],
    /* __acad3dV132: the map */
    ['MAP',['BASEMAP'],'map','The basemap under the drawing: off, street map, satellite, your own tiles -- each run the next'],
    ['FINDADDRESS',['ADDRESS','GEOCODE'],'findaddress','Find an address on OpenStreetMap and put the site there: model 0,0'],
    ['STANDARDS',['STANDARDSREGISTRY','CODES','STDS'],'standards','Standards: the editions in force for the site\'s place and date, their sources, overrides with a reason, the codes in force there, and standards packs, in Properties, Site'],   /* __acad3dV167 */
    ['GEOIMPORT',['IMPORTGEOJSON','KML','GEOJSON'],'geoimport','Import GeoJSON or KML as site data, placed by longitude and latitude'],
    /* __acad3dV133: site context */
    ['CONTEXT',['SITECONTEXT','OSM'],'context','Get the buildings, roads, bridges, tunnels, railways, airports, power lines, land use, water, green, trees and terrain around the site, from OpenStreetMap and AWS Terrain Tiles'],   /* __acad3dV158: V157's kinds named */
    ['SITEANALYSIS',['SA','SITEAN','SITEPROCESS'],'siteanalysis','Site analysis, in the Analyze tab: Analyze site, the ten categories, the analyses drawn in the model and the findings with their sources'],   /* __acad3dV158; __acad3dV159 */
    ['ZONING',['ZONINGSUMMARY','ZONINGANALYSIS','ZONE'],'zoning','The site\'s zoning: district, uses, FAR, height, setbacks by side, steps and angular planes, coverage, parking (Site analysis)'],   /* __acad3dV160 */
    ['ENVELOPE',['ZONINGENVELOPE','BUILDABLEENVELOPE','ENV'],'envelope','Build the zoning envelope in 3D from the zoning record and the property, and flag massing outside it'],
    ['ZONINGBOARD',['YIELD','YIELDSTUDY','FEASIBILITY'],'zoningboard','The Zoning and yield board: the zoning analysis table, sections, the rules by side, the plan, floor plates, the yield'],
    ['CLIMATE',['CLIMATEBOARD','CLIMATEANALYSIS','WINDROSE','PSYCHROMETRIC','DEGREEDAYS','SEISMIC','AIRQUALITY'],'climate','The Climate and risk board: temperature, rain, hourly heat map, wind rose, sun path, degree days, solar, psychrometric comfort, air quality, earthquakes'],
    ['ACCESS',['ACCESSBOARD','PEOPLEBOARD','WALKABILITY','DEMOGRAPHICS'],'access','The Access and people board: the walk-time map, daily needs, transit, the street hierarchy and frontage, connectivity, and the census tract against its county and state'],   /* __acad3dV161 */
    ['ACCESSGET',['GETACCESS','CENSUSGET','WALKABILITYDATA'],'accessget','Get walk times to daily needs and transit, the streets the lot fronts, connectivity, and the census tract\'s people, from OpenStreetMap and the US Census (free, no key)'],   /* __acad3dV161 */
    ['WALKTIMES',['WALKSHED','ISOCHRONES','SERVICEAREA'],'walktimes','Draw the walk times (5, 10 and 15 minutes along the streets from the lot) on the plan, as a layer'],
    ['CLIMATEGET',['GETCLIMATE','WEATHERDATA','CLIMATEDATA'],'climateget','Get the site\'s climate (ten years of ERA5), air quality (PM2.5) and earthquakes within 100 km, from free open sources'],   /* __acad3dV159 */
    ['ANALYZESITE',['SITEANALYZE','RUNSITEANALYSIS','SAFILL','SITEANALYSISFILL','SAFROMMODEL'],'analyzesite','Analyze site: get what is around the site from free open data and draw each analysis in the model -- compass, sun paths, shadows, winds, views, noise, contours, slope, aspect, water flow, ponds, flood zones, street hierarchy, cycling stress, transit, walk times, daily needs, vehicle access -- on Layers, Site analysis; one undo step'],   /* __acad3dV164; __acad3dV165; __acad3dV166 */
    ['PLAY',['ANIMATE','PAUSE','MOTION','PLAYANALYSIS'],'animplay','Play or pause the site analysis in motion: marching dashes along flows, walks and transit, winds drawn on, the distance rings growing, the layers in turn, the sun and the shadows through the day; Stop in the status bar gives the still drawing back'],   /* __acad3dV170 */
    ['SITEWORKSPACE',['ANALYSISWORKSPACE','SAWORKSPACE','SITEWS'],'siteworkspace','The site analysis as a workspace: the analyses on the left, one in focus and others ticked under it; its panel on the right with what it shows, its settings, its chart, its key and its source; the view quiet in the app\'s light or dark mode'],   /* __acad3dV171b */
    ['TRAFFIC',['TRAFFICSIM','SIMULATETRAFFIC','PEDESTRIANS','TRAFFICON'],'traffic','Simulate traffic and people around the site: cars on the streets by the IDM with each junction\'s own assumed signal plan, walkers on the sidewalks crossing on green, and the design\'s own trips; it plays on the clock (Play, Pause and Stop)'],   /* __acad3dV171 */
    ['TRAFFICOFF',['TRAFFICSTOP'],'trafficoff','Stop simulating traffic and people'],
    /* __acad3dV172: the site analysis tools, in the analysis workspace */
    ['SITETOOLS',['GEOPROCESSING','TOOLHISTORY','GPHISTORY'],'sitetools','The site analysis tools and their History: buffer, distance, slope classes, exclusions, suitability, locate, constraints and opportunities, buildable area'],
    ['BUFFER',['SABUFFER','BUFFERZONE'],'tlbuffer','Buffer: the area within a distance of the streets, the lot line, the trees, the flood zones or another layer'],
    ['DISTANCEFROM',['EUCLIDEANDISTANCE','SADISTANCE'],'tldistance','Distance: the straight-line distance from every cell to the nearest of a layer\'s features'],
    ['SLOPECLASSES',['SLOPECLASS','SASLOPE'],'tlslope','Slope classes: the ground\'s slope in the standards registry\'s classes for development'],
    ['EXCLUSIONS',['RESTRICTED','SAEXCLUDE'],'tlexclude','Exclusions: where building is restricted -- outside the lot, the setbacks, flood zones, wetlands, steep slopes, buildings, a buffer'],
    ['SUITABILITY',['WEIGHTEDOVERLAY','SUITABILITYMODEL','SASUIT'],'tlsuit','Suitability: the criteria turned to a common scale, weighted and added, the restricted cells left out, as Esri\'s Suitability Modeler'],
    ['LOCATE',['LOCATEREGIONS','BESTSITE'],'tllocate','Locate: the best connected region of a given area in a suitability map'],
    ['CONSTRAINTSMAP',['OPPORTUNITIES','CONSTRAINTSOPPORTUNITIES','SASYNTH'],'tlsynth','Constraints and opportunities: what limits the site and what it offers, on one plan'],
    ['BUILDABLE',['SITECAPACITY','NETBUILDABLE','BUILDABLEAREA'],'tlcapacity','Buildable area: Pennsylvania\'s site capacity calculation -- the net buildable site area, and where to build within the setbacks'],
    ['CONTEXTREMOVE',['CONTEXTCLEAR'],'contextremove','Remove the site context'],
    /* __acad3dV139: LOD and CityJSON */
    ['LODCHECK',['CHECKSOLIDS','VALIDATESOLIDS','VAL3DITY'],'lodcheck','Check every building: its LOD, and whether it is a valid solid (closed, outward, flat faces, one piece)'],
    ['CITYJSONOUT',['EXPORTCITYJSON','CITYJSON'],'cityjsonout','Export the buildings as CityJSON 2.0, in the site\'s UTM zone'],
    ['CITYJSONIN',['IMPORTCITYJSON'],'cityjsonin','Import a CityJSON file\'s buildings, placed by their UTM coordinates'],
    ['IFCIN',['IMPORTIFC','IFC','OPENIFC'],'ifcin','Open an IFC model (IFC2x3, IFC4, IFC4.3): every element in its colour with its openings, on layers by class, its storeys as levels and its property sets in Properties'],   /* __acad3dV196 */
    ['REVIEW',['IFCREVIEW','REVIEWIFC','VIEWIFC'],'review','Open the BIM mode, where IFC files are opened to look at: select, section, measure, hide and isolate'],   /* __acad3dV334 */
    ['DESIGN',['BIMDESIGN','BUILDING'],'design','Design a building with typed compound walls, doors and windows by type, floors, ceilings, roofs, rooms and section lines on a live plan with door swings; make the drawing set (plans, elevations, sections, schedules) as a PDF; send it to the model'],   /* __acad3dV308 */
    ['BIMMODE',['BIMCRAFT','BIMAPP','PRODUCTION'],'bimcraft','BIM mode: production design and documentation (walls by type, curtain walls, stairs, families, phases, grids, sheets, schedules, clash, structure, MEP, energy); load our model into it as IFC and apply its model back'],   /* __acad3dV309; __acad3dV310: our own name */
    ['CIVIL',['CIVILMODE','CIVILCRAFT'],'civilcraft','Civil mode: alignments, profiles, corridors, grading, pipe and utility networks, survey adjustment, GIS and coordinate systems; send the site\'s ground to it as LandXML and bring its surfaces back'],   /* __acad3dV337 */
    ['CAD',['CADMODE','CADCRAFT','DRAFTING'],'cadcraft','CAD mode: DWG and DXF drafting (lines, polylines, dimensions, blocks, walls, constraints, sheets, plotting); send our model to it as a drawing and bring what is drawn back'],   /* __acad3dV338 */
    ['PARTS',['PARTMODE','PARTCRAFT','PARTDESIGN'],'partcraft','Parts mode: mechanical parts and assemblies (sketches, features with history and parameters, joints, interference, GD&T drawings, CAM, sheet metal); send the selected solids to it and bring the part back in their place'],   /* __acad3dV339 */
    ['TAKEOFF',['TAKEOFFMODE','TAKEOFFCRAFT','ESTIMATE'],'takeoffcraft','Takeoff mode: quantity takeoff from PDF and DWG plans, counts, prices and the estimate; our model\'s quantities come in linked, updated in place when the model changes'],   /* __acad3dV341 */
    ['MARKUP',['MARKUPMODE','MARKUPCRAFT','REVIEWPDF'],'markupcraft','Markup mode: review sheets and PDFs with clouds, callouts, stamps and measures, compare revisions, read text (OCR), issues as BCF; our plan comes in as a sheet'],   /* __acad3dV342 */
    ['MODELCRAFT',['MODELMODE','FREEFORM','SKETCHMODEL'],'modelcraft','Model mode: free-form 3D modelling beside the app\'s own (push/pull, follow me, components, solid tools); selected solids go there and come back in place'],   /* __acad3dV343 */
    ['DETAIL',['DETAILMODE','DETAILCRAFT','STEELDETAIL','CONNECTIONS'],'detailcraft','Detail mode: steel detailing (connections, plates, bolts and welds, shop drawings, NC1 files); our steel columns and beams come in linked, updated in place when the model changes'],   /* __acad3dV344 */
    ['GLTFIN',['IMPORTGLTF','GLB','GLTF','IMPORTGLB'],'gltfin','Open a glTF or GLB model: its meshes as solids by material, on a layer named after the file, and kept in Assets as a block'],   /* __acad3dV195 */
    ['GLTFOUT',['EXPORTGLTF','EXPORTGLB'],'gltfout','Export the model shown as a .glb, an element a mesh under a node for its layer, for Blender, SketchUp, game engines and headsets'],
    ['EXPORTDWG',['DWGOUT','SAVEDWG'],'dwgout','Export the plan as an AutoCAD DWG file (2013 format) through cc-dwg'],   /* __acad3dV252 */
    ['IFCOUT',['EXPORTIFC','SAVEIFC','SAVEASIFC'],'ifcout','Save the project\'s building as an IFC file, as the BIM mode wrote it, with the site\'s place'],   /* __acad3dV177; __acad3dV334 */
    ['SKPIN',['IMPORTSKP','SKETCHUP'],'skpin','Open a SketchUp file: its faces as solids, its tags as layers, its components as blocks'],   /* __acad3dV163 */
    /* __acad3dV134: data layers */
    ['FINDDATA',['OPENDATA','PORTAL'],'finddata','Find open data: search a US city, county, state or federal portal and add what it holds as a data layer'],   /* __acad3dV135 */
    ['DATALAYERS',['DATA','PARCELS','ZONING','FLOOD'],'datalayers','Parcels, zoning, flood zones: ArcGIS, WFS or GeoJSON data around the site, drawn on the plan and read by a click'],
    ['GEOEXPORT',['EXPORTGEOJSON'],'geoexport','Export the plan as GeoJSON, in longitude and latitude'],
    ['INSERT',['I','DDINSERT'],'blockinsert','Insert a block: drag it from the library onto the drawing'],
    ['ASSETS',['ADCENTER','CONTENT','TOOLPALETTES'],'assets','Open the Assets library of models, blocks and templates']
  ];
  /* __acad3dV86: a command runs through the BIM engine and reports whether it ran, so a command
     that did nothing cannot report success (V120: the engine is the only thing it can run on). */
  function runCadAct(act){
    if(!window.__a3dOn||!window.__a3dRunCmd){
      console.warn('[BIM] A command was asked for before the BIM workspace was on: '+act);
      return false;
    }
    try{ return !!window.__a3dRunCmd(act); }
    catch(e){ console.warn('[BIM] Palette command failed: '+act,e); return false; }
  }
  var REGISTRY=[];
  CADCMDS.forEach(function(c){ REGISTRY.push({name:c[0],aliases:c[1],desc:c[3],cad:c[2]}); });

  /* __acad3dV128: the command search. The engine owns the catalogue (every command and every ribbon
     tool, window.__a3dCommandSearch) and runs an entry (window.__a3dCommandRun); this draws it. */
  window.__wsRegistry=REGISTRY;
  function buildPalette(){
    var pal=document.createElement('div'); pal.id='a3d-cmdpal';
    pal.setAttribute('role','dialog'); pal.setAttribute('aria-label','Command search');
    pal.innerHTML='<div class="a3d-cmdinput"><span aria-hidden="true">&gt;_</span><input placeholder="Search commands, tools and shortcuts \u2014 or type a command: L, WA, TRIM" aria-label="Search commands, tools and shortcuts" role="combobox" aria-expanded="true" aria-controls="a3d-cmdlist" aria-autocomplete="list" autocomplete="off" spellcheck="false"></div>'+
      '<div class="a3d-cmdresults" id="a3d-cmdlist" role="listbox" aria-label="Commands"></div>'+
      '<div class="a3d-cmdfoot"><span><kbd>\u2191</kbd><kbd>\u2193</kbd> or <kbd>Tab</kbd> choose</span><span><kbd>Enter</kbd> run</span>'+
      '<span><kbd>?</kbd> keyboard shortcuts</span><span><kbd>Esc</kbd> close</span><span class="a3d-cmdcount"></span></div>';
    document.body.appendChild(pal);
    var input=pal.querySelector('input'), results=pal.querySelector('.a3d-cmdresults'), count=pal.querySelector('.a3d-cmdcount');
    var rows=[], active=0;
    function escH(s){return String(s==null?'':s).replace(/[&<>"]/g,function(ch){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch];});}
    function nameHtml(c){
      var n=c.name,on={},h='',i;
      if(!c.hl||!c.hl.length)return escH(n);
      for(i=0;i<c.hl.length;i++)on[c.hl[i]]=1;
      for(i=0;i<n.length;i++)h+=on[i]?'<b class="a3d-cmdhl">'+escH(n.charAt(i))+'</b>':escH(n.charAt(i));
      return h;
    }
    function kbdHtml(k,alt){
      return (k&&k.length)?'<span class="a3d-cmdkbd">'+k.map(function(x){return '<kbd>'+escH(x)+'</kbd>';}).join(alt?'<i>/</i>':'<i>+</i>')+'</span>':'';
    }
    function rowHtml(c,i){
      var meta='';
      if(c.off)meta+='<span class="a3d-cmdoff">'+escH(c.off)+'</span>';
      else if(c.place)meta+='<span class="a3d-cmdwhere"'+(c.where.length?' title="Under All tools: '+escH(c.where.join('; '))+'"':'')+'>'+escH(c.place)+'</span>';   /* __acad3dV404: where it lives */
      else if(c.where&&c.where.length)meta+='<span class="a3d-cmdwhere" title="On the ribbon: '+escH(c.where.join('; '))+'">'+escH(c.where[0])+(c.where.length>1?' +'+(c.where.length-1):'')+'</span>';
      if(c.aliases&&c.aliases.length)meta+='<span class="a3d-cmdkey" title="Also typed as '+escH(c.aliases.join(', '))+'">'+escH(c.aliases[0])+'</span>';
      meta+=kbdHtml(c.keys);
      return '<div class="a3d-cmdrow'+(c.off?' a3d-cmdrowoff':'')+'" role="option" id="a3d-cmdopt-'+i+'" aria-selected="false" data-idx="'+i+'">'+
        '<span class="a3d-cmdmain"><span class="a3d-cmdname">'+nameHtml(c)+'</span><span class="a3d-cmddesc"> \u2014 '+escH(c.desc)+'</span></span>'+
        '<span class="a3d-cmdmeta">'+meta+'</span></div>';
    }
    /* ? -- the keyboard shortcuts, searched by what they do or by the key itself */
    function keyRows(q){
      var g=window.__a3dShortcuts?window.__a3dShortcuts():[],out=[],norm=function(s){return String(s).toLowerCase().replace(/cmd|ctrl|control|meta|\u2318/g,'mod');};
      var words=norm(q).split(/\s+/).filter(function(w){return !!w;});
      g.forEach(function(grp){grp.rows.forEach(function(r){
        var hay=norm(r.keys.join(' ')+' '+r.keys.join('+')+' '+r.label+' '+grp.grp);
        if(words.every(function(w){return hay.indexOf(w)>=0;}))out.push({kind:'key',keys:r.keys,alt:!!r.alt,desc:r.label,grp:grp.grp,cmd:r.cmd||null});
      });});
      return out;
    }
    function keyRowHtml(c,i){
      return '<div class="a3d-cmdrow a3d-cmdkeyrow" role="option" id="a3d-cmdopt-'+i+'" aria-selected="false" data-idx="'+i+'">'+
        '<span class="a3d-cmdmain"><span class="a3d-cmdname">'+kbdHtml(c.keys,c.alt)+'</span><span class="a3d-cmddesc"> \u2014 '+escH(c.desc)+'</span></span>'+
        '<span class="a3d-cmdmeta"><span class="a3d-cmdwhere">'+escH(c.grp)+'</span>'+(c.cmd?'<span class="a3d-cmdkey">'+escH(c.cmd)+'</span>':'')+'</span></div>';
    }
    function draw(){
      var q=input.value.trim(),h='',i;
      if(q.charAt(0)==='?'){
        rows=keyRows(q.slice(1).trim());
        if(rows.length)h+='<div class="a3d-cmdhd">Keyboard shortcuts</div>';
        for(i=0;i<rows.length;i++)h+=keyRowHtml(rows[i],i);
        count.textContent=rows.length+' shortcut'+(rows.length===1?'':'s');
        if(!rows.length)h='<div class="a3d-cmdrow a3d-cmdnone">No matching shortcut</div>';
      }else{
        var res=window.__a3dCommandSearch?window.__a3dCommandSearch(q,q?80:0):[];
        var rec=(!q&&window.__a3dCommandRecent)?window.__a3dCommandRecent(5):[],seen={},typoAt=-1;
        rec.forEach(function(c){seen[c.id]=1;});
        var rest=res.filter(function(c){return !seen[c.id];});
        rows=rec.concat(rest);
        for(i=0;i<rows.length;i++){
          if(i===0&&rec.length)h+='<div class="a3d-cmdhd">Recently used</div>';
          if(i===rec.length&&rec.length)h+='<div class="a3d-cmdhd">All commands</div>';
          if(rows[i].typo&&typoAt<0){typoAt=i;h+='<div class="a3d-cmdhd">Did you mean</div>';}
          h+=rowHtml(rows[i],i);
        }
        count.textContent=q?(res.length+' match'+(res.length===1?'':'es')):(res.length+' commands');
        /* __acad3dV374: what the words lead to is introduced; a word nothing answers to can be told */
        var note=q&&rows.length&&window.__a3dWordNote?window.__a3dWordNote(q):'';
        if(note)h='<div class="a3d-cmdhd a3d-cmdnote">'+escH(note)+'</div>'+h;
        if(!rows.length){
          h='<div class="a3d-cmdrow a3d-cmdnone">No tool found for \u201c'+escH(q)+'\u201d \u2014 try fewer letters, or ? for the keyboard shortcuts</div>';
          if(q&&window.__a3dWordReport)h+='<a class="a3d-cmdrow a3d-cmdtell" href="'+escH(window.__a3dWordReport(q))+'" target="_blank" rel="noopener"><span class="a3d-cmdmain"><span class="a3d-cmdname">Tell us the word</span>'+
            '<span class="a3d-cmddesc"> \u2014 opens a report page with it filled in; nothing is sent until you press there</span></span></a>';
        }
      }
      results.innerHTML=h;
      active=0;
      highlight();
    }
    function highlight(){
      var els=results.querySelectorAll('.a3d-cmdrow[data-idx]'),i,cur=null;
      for(i=0;i<els.length;i++){
        var on=(+els[i].getAttribute('data-idx')===active);
        els[i].classList.toggle('active',on);els[i].setAttribute('aria-selected',on?'true':'false');
        if(on)cur=els[i];
      }
      if(cur){input.setAttribute('aria-activedescendant',cur.id);try{cur.scrollIntoView({block:'nearest'});}catch(eS){}}
      else input.removeAttribute('aria-activedescendant');
    }
    /* __acad3dV86: hand the keyboard back to the drawing.

       The BIM key chain begins "if the event target is an INPUT, return", so leaving focus in
       the palette's hidden input meant every keystroke AFTER a command was swallowed: the tool
       started, and then typing a coordinate, pressing C to close or pressing Escape to cancel
       all did nothing at all. Measured: activeElement was INPUT and the typing buffer stayed
       empty. A command line that keeps the keyboard after it runs is not a command line. */
    function closePal(){
      pal.classList.remove('show');
      try{input.blur();}catch(eB){}
      try{if(document.activeElement===input)document.body.focus();}catch(eF){}
    }
    function runIdx(i){
      var c=rows[i],tell=results.querySelector('.a3d-cmdtell'); if(!c){if(tell&&tell.classList.contains('active')){tell.click();closePal();}else if(tell)tell.classList.add('active');return;}   /* __acad3dV374: Enter chooses it, Enter again opens it: a slip of the hand opens nothing */
      closePal();
      if(c.kind==='key'){
        if(c.cmd&&window.__a3dCommandRun){if(!window.__a3dCommandRun('cmd:'+c.cmd)&&window.__a3dToast)window.__a3dToast(c.cmd+' is not available here');}
        else if(window.__a3dToast)window.__a3dToast('Press '+c.keys.join(c.alt?' or ':'+')+' on the drawing: '+c.desc);
        return;
      }
      /* A command that cannot run says so, instead of closing the palette over nothing. */
      var ok=window.__a3dCommandRun?window.__a3dCommandRun(c.id):runCadAct(c.cad);
      if(!ok&&window.__a3dToast)window.__a3dToast(c.name+' is not available here'+(c.off?': '+c.off:''));   /* __acad3dV120 */
    }
    input.addEventListener('input',draw);
    input.addEventListener('keydown',function(e){
      var n=rows.length;
      if(e.key==='ArrowDown'){active=Math.min(n-1,active+1);highlight();e.preventDefault();}
      else if(e.key==='ArrowUp'){active=Math.max(0,active-1);highlight();e.preventDefault();}
      else if(e.key==='Tab'){if(n){active=(active+(e.shiftKey?n-1:1))%n;highlight();}e.preventDefault();}   /* AutoCAD: Tab cycles */
      else if(e.key==='Enter'){runIdx(active);e.preventDefault();e.stopPropagation();}
      else if(e.key==='F1'){   /* __acad3dV142: the highlighted command's page in the guide */
        var hc=rows[active];e.preventDefault();e.stopPropagation();
        if(hc&&hc.kind!=='key'&&window.__a3dDocsOpen){closePal();window.__a3dDocsOpen('commands.html',hc.id);}
        else if(window.__a3dDocsOpen){closePal();window.__a3dDocsOpen('index.html');}
      }
      else if(e.key==='Escape'){closePal();}
    });
    results.addEventListener('pointerdown',function(e){
      var row=e.target.closest('.a3d-cmdrow'); if(!row||row.dataset.idx===undefined) return;
      e.preventDefault(); e.stopPropagation();
      runIdx(+row.dataset.idx);
    });
    draw();
    /* __acad3dV113: Ctrl+K opens the palette; Escape, or a pointer outside it, closes it.
       window.openPalette and window.closePalette are what the suites drive. */
    function openPal(initial){
      pal.classList.add('show');
      input.value=(typeof initial==='string')?initial:'';
      draw();
      /* the caret goes in at once, so the letters typed after the first land in the search too */
      try{input.focus();input.setSelectionRange(input.value.length,input.value.length);}catch(eO){}
      setTimeout(function(){try{if(pal.classList.contains('show')&&document.activeElement!==input)input.focus();}catch(eO2){}},20);
    }
    window.openPalette=openPal;
    window.closePalette=closePal;
    document.addEventListener('keydown',function(e){
      if((e.metaKey||e.ctrlKey)&&e.key&&e.key.toLowerCase()==='k'){e.preventDefault();openPal();return;}
      if(e.key==='Escape'&&pal.classList.contains('show')){closePal();return;}
      /* __acad3dV128: AutoCAD's command line takes a letter typed on the drawing. The engine's
         key chain has already run (window, capture) and has not claimed the key; the engine says
         whether anything else is listening for it -- a tool, a dialog, a held face -- and only
         when nothing is does the letter open the search. */
      if(!pal.classList.contains('show')&&!e.defaultPrevented&&!e.isComposing&&window.__a3dTypeAnywhere&&window.__a3dTypeAnywhere(e)){
        /* __acad3dV129: ? is the keyboard shortcuts panel (Linear's and GitHub's key) */
        if(e.key==='?'&&window.__a3dRunCmd){e.preventDefault();window.__a3dRunCmd('shortcuts');return;}
        e.preventDefault();openPal(e.key);
      }
    });
    document.addEventListener('pointerdown',function(e){
      if(!pal.classList.contains('show'))return;
      if(!e.target.closest('#a3d-cmdpal'))closePal();
    },true);
    window.__wsPaletteCount=REGISTRY.length;
    window.__wsPaletteOwner='acadWorkspaceV1';
  }
  buildPalette();

  // ============ PROJECT TABS + START SCREEN ============
  /* __acad3dV115: AutoCAD's file tabs. Start, then one tab per open project, then +. Each project
     tab is its own model with its own undo history; x closes it, and a closed project waits on the
     Start page until it is opened again or deleted there. The list belongs to the BIM engine
     (window.__a3dDocs); this section only draws it and passes clicks on. */
  function docsApi(){ return window.__a3dDocs||null; }
  function escHtml(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function startShown(){ var s=document.getElementById('acad-start'); return !!(s&&s.classList.contains('show')); }
  function docCount(n){ return n+' object'+(n===1?'':'s'); }
  function docWhen(ms){
    if(!ms) return '';
    try{ return new Date(ms).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}); }
    catch(eW){ return ''; }
  }
  var lastTabHtml='';
  function renderDocTabs(){
    var dt=document.getElementById('acad-doctabs'); if(!dt) return;
    var api=docsApi(), list=api?api.list():[], open=api?api.open():[], act=api?api.active():null, byId={}, i, d;
    for(i=0;i<list.length;i++) byId[list[i].id]=list[i];
    var onStart=startShown()||!act;
    var html='<button class="acad-doctab'+(onStart?' active':'')+'" data-dt="start">Start</button>';
    for(i=0;i<open.length;i++){
      d=byId[open[i]]; if(!d) continue;
      html+='<button class="acad-doctab dt-doc'+(!onStart&&d.id===act?' active':'')+'" data-dt="doc" data-doc="'+escHtml(d.id)+'" title="'+escHtml(d.name)+' \u2014 '+docCount(d.objs)+'">'+
        '<span class="dt-name">'+escHtml(d.name)+'</span>'+
        (d.file&&(d.file.kind==='unsaved'||d.file.kind==='changed')?'<span class="dt-dot" title="'+escHtml(d.file.text)+'" aria-label="'+escHtml(d.file.text)+'"></span>':'')+   /* __acad3dV172g */
        '<span class="dt-x" data-dtx="'+escHtml(d.id)+'" title="Close '+escHtml(d.name)+'">\u00d7</span></button>';
    }
    html+='<button class="acad-doctab acad-plus" data-dt="new" title="New project">+</button>';
    if(html!==lastTabHtml){ dt.innerHTML=html; lastTabHtml=html; }
  }
  function buildStart(){
    var s=document.getElementById('acad-start');
    if(!s){ s=document.createElement('div'); s.id='acad-start'; document.body.appendChild(s); }
    var api=docsApi(), list=api?api.list():[], open=api?api.open():[], ordered=[], cards='', i, j, d, meta;
    /* the open projects in tab order, then the closed ones, most recently used first */
    for(i=0;i<open.length;i++) for(j=0;j<list.length;j++) if(list[j].id===open[i]) ordered.push(list[j]);
    list.filter(function(x){ return !x.open; })
        .sort(function(a,b){ return ((b.loaded?1:0)-(a.loaded?1:0))||(b.saved-a.saved); })
        .forEach(function(x){ ordered.push(x); });
    for(i=0;i<ordered.length;i++){
      d=ordered[i];
      meta=docCount(d.objs)+' \u00b7 '+(d.open?'open':(d.loaded?'last open':(docWhen(d.saved)?'closed '+docWhen(d.saved):'closed')));
      var del=!d.open&&!d.loaded;
      cards+='<div class="st-card'+(del?' st-has-del':'')+'" data-st="doc" data-doc="'+escHtml(d.id)+'">'+
        '<div class="st-name">'+escHtml(d.name)+'</div><div class="st-meta">'+meta+'</div>'+
        (del?'<button class="st-del" data-st="del" data-doc="'+escHtml(d.id)+'" title="Delete '+escHtml(d.name)+' from this browser">Delete</button>':'')+
        '</div>';
    }
    /* __acad3dV349a: the Home page, drawn by the engine (ui/home.js); the Start page below until the engine is there */
    if(window.__a3dHome){
      var actId=api?api.active():null,actDoc=null;
      for(i=0;i<list.length;i++)if(list[i].id===actId)actDoc=list[i];
      try{
        s.innerHTML=window.__a3dHome.page(cards,actDoc,ordered); s.classList.add('hm-page');   /* __acad3dV349g: the list too, for its rows */
        /* the page covers everything under the project tabs, the ribbon too, as a home screen does */
        var dtb=document.getElementById('acad-doctabs'); if(dtb) s.style.top=Math.round(dtb.getBoundingClientRect().bottom)+'px';
        return;
      }
      catch(eH){ console.warn('[BIM] The Home page could not be drawn; the Start page shows instead',eH); }
    }
    s.innerHTML='<div class="st-wrap"><h1>Start</h1>'+
      '<div class="st-sub">CAD/BIM workspace \u2014 drafting, modelling and documentation</div>'+
      '<div class="st-cols"><div class="st-left">'+
      '<button data-st="new">New project</button>'+
      '<button class="st-sec" data-st="open">Open project file\u2026</button>'+
      '</div><div class="st-right"><div class="st-sect">Projects</div><div class="st-grid">'+
      (cards||'<div class="st-empty">No projects yet</div>')+
      '</div></div></div></div>';
  }
  window.__a3dHomeRebuild=function(){ if(startShown()) buildStart(); };   /* __acad3dV349g: Home redraws after a task is added */
  function showStart(){ buildStart(); document.getElementById('acad-start').classList.add('show'); document.body.classList.add('acad-startpage'); renderDocTabs(); }
  function hideStart(){
    var api=docsApi();
    if(api&&!api.active()){ showStart(); return; }   /* with no project open, Start is all there is */
    var s=document.getElementById('acad-start'); if(s) s.classList.remove('show');
    document.body.classList.remove('acad-startpage');
    renderDocTabs();
  }
  function docAct(fn,arg){
    var api=docsApi();
    if(!api){
      console.warn('[BIM] The project list is not ready yet');
      if(window.__a3dToast)window.__a3dToast('The workspace is still loading; try again in a moment');   /* __acad3dV120 */
      return false;
    }
    try{ return api[fn](arg); }
    catch(eD){
      console.warn('[BIM] Project '+fn+' failed',eD);
      if(window.__a3dToast)window.__a3dToast('That did not work: '+(eD&&eD.message?eD.message:eD));   /* __acad3dV120 */
      return false;
    }
  }
  /* the engine says what changed; opening a project takes the Start page away, and losing the last
     open one brings it back */
  window.addEventListener('a3ddocs',function(e){
    var k=e&&e.detail?e.detail.kind:'';
    if(k==='activate'||k==='create'||k==='open') hideStart();
    else if(startShown()) buildStart();
    var api=docsApi();
    if(api&&!api.active()) showStart();
    renderDocTabs();
  });
  document.addEventListener('click',function(e){
    var x=e.target.closest&&e.target.closest('#acad-doctabs [data-dtx]');
    if(x){
      e.preventDefault(); e.stopPropagation();
      var was=startShown();
      docAct('close',x.getAttribute('data-dtx'));
      if(was) showStart();
      return;
    }
    var t=e.target.closest&&e.target.closest('#acad-doctabs [data-dt]');
    if(t){
      var k=t.getAttribute('data-dt');
      if(k==='start') showStart();
      else if(k==='new') docAct('start');   /* __acad3dV387 */
      else if(docAct('activate',t.getAttribute('data-doc'))) hideStart();
      return;
    }
    var hm=e.target.closest&&e.target.closest('#acad-start [data-home]');   /* __acad3dV349a */
    if(hm&&window.__a3dHome){
      e.preventDefault();
      window.__a3dHome.act(hm,{active:function(){var x=docsApi();return !!(x&&x.active());},
        create:function(){docAct('create');},hide:hideStart,rebuild:buildStart});
      return;
    }
    var st=e.target.closest&&e.target.closest('#acad-start [data-st]');
    if(!st) return;
    var a=st.getAttribute('data-st'), id=st.getAttribute('data-doc');
    if(a==='new') docAct('start');
    else if(a==='open'){
      if(!window.__a3dRunCmd||!window.__a3dRunCmd('openJson')){
        console.warn('[BIM] The project file picker could not be opened');
        if(window.__a3dToast)window.__a3dToast('The workspace is still loading; try Open again in a moment');   /* __acad3dV120 */
      }
    }
    else if(a==='del'){
      var card=st.closest('.st-card'), nmEl=card?card.querySelector('.st-name'):null;
      var nm=st.getAttribute('data-name')||(nmEl?nmEl.textContent:'this project');   /* __acad3dV349g: Home's rows carry the name */
      if(window.__a3dAsk) window.__a3dAsk('Delete "'+nm+'" from this browser?','This cannot be undone.','Delete',function(){docAct('remove',id);});   /* __acad3dV417 */
    }
    else if(a==='doc'&&docAct('activate',id)) hideStart();
  });
  /* The tab carries the project's name, which is edited elsewhere (Properties, the title block).
     A one-second look is cheap and cannot miss an edit path; the DOM is only touched when a label
     actually changed. */
  var dtBoot=0;
  (function bootTabs(){
    if(document.getElementById('acad-doctabs')&&docsApi()){
      renderDocTabs();
      if(!docsApi().active()) showStart();
      setInterval(renderDocTabs,1000);
      return;
    }
    if(++dtBoot<60) setTimeout(bootTabs,250);
    else console.warn('[BIM] The document tabs never found the project list');
  })();
  }catch(err){
    window.__wsErr=String(err&&err.stack||err);
    console.warn('[BIM] The command palette and the project tabs could not be set up.',err);   /* __acad3dV120 */
    setTimeout(function(){if(window.__a3dToast)window.__a3dToast('The command palette could not be set up; reload the page');},1500);
  }
})();

(function acadBoot(){
  /* __acad3dV120: the boot into the BIM workspace. The engine publishes window.__a3dEnter when it
     has loaded; this waits for it, for about three seconds at most, then opens the plan view. */
  function boot(tries){
    if(typeof window.__a3dEnter!=='function'){
      if(tries>0)setTimeout(function(){boot(tries-1);},120);
      else{
        console.warn('[BIM] The BIM workspace did not load; reload the page to try again.');
        document.body.insertAdjacentHTML('beforeend','<div style="position:fixed;left:50%;top:40%;transform:translateX(-50%);padding:14px 18px;background:#2a2f35;color:#e6eef6;border:1px solid #c0504d;border-radius:6px;font:13px sans-serif;z-index:99999">The workspace did not load. Reload the page to try again.</div>');
      }
      return;
    }
    try{
      window.ACAD_WS_CUR='da';
      window.__a3dEnter();
      if(window.__a3dSetPlanView)window.__a3dSetPlanView();
    }catch(eB){
      console.warn('[BIM] Startup entry into the drafting workspace failed.',eB);
      if(window.__a3dToast)window.__a3dToast('The workspace could not start; reload the page');
    }
  }
  setTimeout(function(){boot(25);},60);
})();
