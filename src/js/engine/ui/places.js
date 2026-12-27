/* places.js -- V404 (docs/work-orders/v404/SPEC.md): the one zone each thing lives in, and how the lists are held to it. Pure. Zones: 'bar' what is true of the
   whole project, 'left' what is in it, 'tools' what makes or changes, 'right' what is selected and what is the answer, 'view' how it is seen, 'line' what now,
   'menu', 'set' the Settings; what is named nowhere is in 'all', under All tools and Find. An id is one of clean-tools.js. The lists are bimCsZones(), there. */
var BIM_PLACES={kinds:{step:'bar',path:'tools',view:'left',tab:'left',page:'left',rail:'set',cs:'set',nav:'view'},exact:(function(){
  var P={menu:['cs:home','cmd:NEW','cmd:OPEN','cmd:SAVE','cmd:SAVEAS','cmd:HISTORY','cmd:CLOSE','cmd:LOOKLINK','act:m:exportset','cmd:PLOT','rail:capture','cmd:WORKFLOW','act:bim:hubsync','act:bim:sharing','cmd:CLAUDE'],
    set:['cmd:DOCS'],bar:['cs:projects','cmd:UNDO','cmd:REDO','cs:program','cs:find'],right:['cs:props','cs:areas','cmd:ASSISTANT'],view:['rail:zoom','cmd:EXPLODEVIEW','act:v:lengths'],
    tools:['cs:select','cs:pan','cs:address','act:box','page:sheets']},o={},z;
  P.tools=P.tools.concat('SPLITLOT DATALAYERS COPYUP ARRAYRECT AREA BUBBLES DRAWLOT ZONING MAP CONTEXT SURVEY DIST PRESSPULL USAGE COPY WALL DOOR WINDOW ROOM STAIR SUNHOURS SUNSTUDY SOLAR WIND TRAFFIC RAINFLOW OPTIONS RENDER WALK SECTION COLUMN BEAM FOOTING ANALYZE LANDXMLIN ALIGNMENT CUTFILL SLOPEMAP SPOTELEV FIELDREPORT SURVEYCHECK ISSUESET'
    .split(' ').map(function(n){return 'cmd:'+n;}),['act:bim:facadeopenings','act:bim:facadegen','craft:bim:duct','craft:bim:pipe','craft:bim:electrical','craft:bim:mep.equipment']);
  for(z in P)P[z].forEach(function(id){o[id]=z;});
  return o;
})()};
/* the second doors allowed, each with its reason */
var BIM_PL_TWICE={
  'view:site':['card'],'view:model3d':['card'],'view:building':['card'],'view:steel':['card'],'view:parts':['card'],'view:drawing':['card'],'view:sheets':['card'],'view:quantities':['card'],   /* the views a step works in, in its card (V349b) */
  'path:lots':['card'],'path:mass':['card'],'path:makebuilding':['card'],'path:analyzedesign':['card'],'path:presentdesign':['card'],   /* the step's next move, in its card */
  'path:deal':['view'],   /* the yield is one of the design's numbers, in the drawing's corner */
  'act:m:exportset':['tools'],'cmd:PLOT':['tools'],   /* Present ends with them */
  'cmd:LOOKLINK':['bar'],   /* Share, in one press; the other ways are in the Menu */
  'cs:areas':['tools'],   /* beside the room table, its answer */
  'cmd:WORKFLOW':['tools'],   /* what a manager and a person on site present is their tasks */
  'cmd:ASSISTANT':['bar'],   /* asked from anywhere: it opens at the right */
  'rail:units':['line'],   /* the unit in use is always read there; a press changes it */
  'cs:props':['bar']   /* the button that opens and shuts the right side */
};
/* Find's rows for what is a place and not a command: [name, id, what it does, other words for it] */
var BIM_PL_ROWS=[
  ['Project','tab:browser','the storeys, views, sheets, schedules and families','project browser tree list'],['Layers panel','tab:layers','what is drawn, and how','layer manager'],
  ['Library','tab:assets','models, families, materials and templates to place','assets furniture content'],['Analyze panel','tab:analyze','every analysis of the site and the design',''],['Present panel','tab:presentation','pages, layouts and the report','presentation'],
  ['Properties','cs:props','what is selected, and what can be changed of it','palette parameters'],
  ['Look','rail:appear','light or dark, and how the drawing is drawn','theme appearance light dark'],['Snaps','rail:snaps','what a point catches, and the size of the grid','osnap'],['Units','rail:units','metres, millimetres or feet and inches','metric imperial feet inches'],
  ['User interface','cs:ui','which parts of the screen show','panels hide'],['Pin all tools','cs:full','keep the ribbon and the panels open','full screen ribbon classic'],
  ['Building view','view:building','production design and documentation','bim bimcraft'],['Civil view','view:site','roads, corridors, grading, pipes and survey','site civilcraft'],['2D drawing view','view:drawing','DWG and DXF drafting','cad cadcraft'],
  ['3D model view','view:model3d','free-form modelling','modelcraft'],['Parts view','view:parts','mechanical parts and assemblies','partcraft'],['Steel view','view:steel','connections and shop drawings','detailcraft'],
  ['Quantities view','view:quantities','the takeoff and the estimate','takeoffcraft cost'],['Sheets and markup view','view:sheets','review of sheets and PDFs','markupcraft']
];
/* where Find says a thing is: its zone, and for a tool the first step that has it; under All tools, its tab of the ribbon */
function bimPlSay(ids,where,steps){
  var i,z,k,S={menu:'Menu',set:'Settings',bar:'Top bar',left:'Left',right:'Right',view:'View buttons',line:'Bottom line'};
  for(i=0;i<ids.length;i++){
    z=bimPlOf(ids[i],BIM_PLACES);
    if(z==='tools')for(k in steps)if(steps[k].some(function(t){return t[1]===ids[i];}))return 'Toolbar, '+k.charAt(0).toUpperCase()+k.slice(1);
    if(S.hasOwnProperty(z))return S[z]+(ids[i].indexOf('view:')===0?', Project, Views':'');
  }
  return where.length?'All tools, '+where[0].split(' \u203a ')[0]:'';
}
function bimPlOf(id,P){
  var k=String(id).split(':')[0];
  if(P.exact.hasOwnProperty(id))return P.exact[id];
  return P.kinds.hasOwnProperty(k)?P.kinds[k]:'all';
}
function bimPlAudit(shown,P,twice){
  var out={away:[],again:[]},at={},order=[],z,i,id;
  for(z in shown)if(shown.hasOwnProperty(z))for(i=0;i<shown[z].length;i++){
    id=shown[z][i];
    if(!at.hasOwnProperty(id)){at[id]=[];order.push(id);}
    if(at[id].indexOf(z)<0)at[id].push(z);
  }
  order.forEach(function(id){
    var home=bimPlOf(id,P),ok=twice[id]||[];
    at[id].forEach(function(z){if(z!==home&&ok.indexOf(z)<0)out.away.push([id,z,home]);});
    if(at[id].filter(function(z){return ok.indexOf(z)<0;}).length>1)out.again.push([id,at[id]]);
  });
  return out;
}
function bimPlLost(before,shown,all){
  var S={},z;
  function add(id){S[id]=1;}
  for(z in shown)if(shown.hasOwnProperty(z))shown[z].forEach(add);
  all.forEach(add);
  return before.filter(function(id,i){return S[id]!==1&&before.indexOf(id)===i;});
}
export { BIM_PL_ROWS, bimPlSay };
