/* manifests.js -- V326: what each block provides, as data (hub/hub.js reads it). A block is the app's own engine
   ("app"), BimCraft ("bimcraft") or That Open ("thatopen"); a later repo adds its own lines, and hubCollisions and
   hubOverlaps say at once what it duplicates. A line: the capability, its domain ("site": the app's model and map;
   "building": the project's IFC building in the BIM mode; "review": IFC files open in That Open's Review; "any"), its
   label, and how it runs: cmd (a command of the app's map) or press (a control in BimCraft's page). docs/research/
   plan-block-architecture.md lists them with the owner's decisions. */
var HUB_MANIFESTS=[
  /* the app's own engine: the site, its analysis and the app's own model */
  {block:'app',cap:'measure.length',domain:'site',label:'Measure',cmd:'measure'},
  {block:'app',cap:'walk',domain:'site',label:'Walk',cmd:'walk'},
  {block:'app',cap:'render',domain:'site',label:'Rendered view',cmd:'render'},
  {block:'app',cap:'select.all',domain:'site',label:'Select all',cmd:'selAll'},
  {block:'app',cap:'wall',domain:'site',label:'Wall',cmd:'wall'},
  {block:'app',cap:'grid',domain:'site',label:'Grid',cmd:'grid'},
  {block:'app',cap:'room',domain:'site',label:'Room',cmd:'room'},
  {block:'app',cap:'room.tag',domain:'site',label:'Tag room',cmd:'roomtag'},
  {block:'app',cap:'text',domain:'site',label:'Text',cmd:'text'},
  {block:'app',cap:'sheet',domain:'site',label:'Sheet layout',cmd:'sheetlayout'},
  {block:'app',cap:'structure',domain:'site',label:'Structural loads',cmd:'structload'},
  {block:'app',cap:'import.ifc',domain:'site',label:'Import IFC',cmd:'ifcin'},
  {block:'app',cap:'export.ifc',domain:'site',label:'Export IFC',cmd:'ifcout'},
  {block:'app',cap:'export.gltf',domain:'site',label:'Export glTF',cmd:'gltfout'},
  {block:'app',cap:'ifc.read',domain:'any',label:'IFC reader (cc-ifc)'},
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
  /* __acad3dV329: the ribbon's other building tools (duplication-audit.md bug 4) */
  {block:'app',cap:'grid',domain:'building',label:'grid',act:'bim:grid'},
  {block:'app',cap:'wall.join',domain:'building',label:'wall.join',act:'bim:joinwalls'},
  {block:'app',cap:'wall.join',domain:'building',label:'wall.join',act:'bim:mergewalls'},
  {block:'app',cap:'room.tagall',domain:'building',label:'room.tagall',act:'bim:tagallrooms'},
  {block:'app',cap:'classification',domain:'building',label:'classification',act:'bim:classification'},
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
  {block:'bimcraft',cap:'beam',domain:'building',label:'beam',press:'[data-ws-command="framing"]',tab:'structure'},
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
  {block:'bimcraft',cap:'clash',domain:'building',label:'Interference check',press:'[data-ws-command="clash"]'},
  {block:'bimcraft',cap:'import.ifc',domain:'building',label:'Open IFC',press:'.ws-titlebar [data-ws-command="open"]'},
  {block:'bimcraft',cap:'export.ifc',domain:'building',label:'Save as IFC',press:'.ws-titlebar [data-ws-command="save"]'},
  {block:'bimcraft',cap:'export.gltf',domain:'building',label:'Export glTF',press:'[data-glb-export]'},
  {block:'bimcraft',cap:'pointcloud',domain:'building',label:'Point cloud',press:'[data-cloud-open]'},
  {block:'bimcraft',cap:'vr',domain:'building',label:'VR',press:'[data-xr-enter]'},
  /* That Open: IFC files under review (Review), and the IFC reader of the app's import */
  {block:'thatopen',cap:'review',domain:'review',label:'Review IFC',cmd:'review',ribbon:{tab:'a3dinsert',panel:'Review'}},
  {block:'thatopen',cap:'measure.length',domain:'review',label:'Length',cmd:'review'},
  {block:'thatopen',cap:'measure.area',domain:'review',label:'Area',cmd:'review'},
  {block:'thatopen',cap:'section.plane',domain:'review',label:'Section plane',cmd:'review'},
  {block:'thatopen',cap:'hide.isolate',domain:'review',label:'Hide, isolate',cmd:'review'},
  {block:'thatopen',cap:'pointcloud',domain:'review',label:'Point cloud',cmd:'review'},
  {block:'thatopen',cap:'splat',domain:'review',label:'Gaussian splat',cmd:'review'},
  {block:'thatopen',cap:'ifc.read',domain:'any',label:'IFC reader (web-ifc)'}
];
/* the owner's choices where two blocks do one thing in one domain (docs/research/plan-block-architecture.md, D1) */
var HUB_WINNERS={'ifc.read':'thatopen',
  /* D2, the owner 2026-11-30 ("as long as they not colliding, each has each purpose, as they were designed for"): the
     building is BimCraft's, the site the app's, Review That Open's */
  'wall@building':'bimcraft','door@building':'bimcraft','window@building':'bimcraft','column@building':'bimcraft','floor@building':'bimcraft',
  'roof@building':'bimcraft','ceiling@building':'bimcraft','stair@building':'bimcraft','room@building':'bimcraft','room.tag@building':'bimcraft',
  'level@building':'bimcraft','beam@building':'bimcraft','foundation@building':'bimcraft','structure@building':'bimcraft',
  /* __acad3dV329 */
  'grid@building':'bimcraft','wall.join@building':'bimcraft','room.tagall@building':'bimcraft','classification@building':'bimcraft'};
export { HUB_MANIFESTS, HUB_WINNERS };
