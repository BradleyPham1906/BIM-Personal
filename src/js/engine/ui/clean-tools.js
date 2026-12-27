/* clean-tools.js -- V377 (docs/work-orders/v377/SPEC.md): what the clean screen shows. Pure. Nothing here removes a tool: the nine of a
   step are a way in; All tools is the ribbon as it was, the Menu holds what stood round the drawing, and Find a tool finds every one.
   An id is a row of Find a tool (cmd:, act:, craft:), path: a button of the path's cards, tab: a panel of the left rail, view: a view of
   V349b, rail: one of the rail's menus, or cs: a move of the clean screen itself. */
var BIM_CS_MOST=9;
/* the step in use: [name, id, the drawing tools it lights for] */
var BIM_CS_STEPS={
  site:[['Address','cs:address'],['Lots','path:lots'],['Draw the lot','cmd:DRAWLOT','lot'],['Zoning','cmd:ZONING'],['Map','cmd:MAP'],['Around it','cmd:CONTEXT'],
    ['Survey','cmd:SURVEY'],['Civil','view:site'],['Measure','cmd:DIST','inqdist']],
  mass:[['Select','cs:select'],['Draw a mass','path:mass'],['Box','act:box'],['Push a face','cmd:PRESSPULL'],['Use','cmd:USAGE'],['Copy','cmd:COPY'],
    ['Costs','path:deal'],['3D model','view:model3d'],['Measure','cmd:DIST','inqdist']],
  building:[['Select','cs:select'],['Make building','path:makebuilding'],['Wall','cmd:WALL','wall'],['Door','cmd:DOOR','door'],['Window','cmd:WINDOW','window'],
    ['Room','cmd:ROOM','room'],['Stair','cmd:STAIR','stair'],['Open in BIM','view:building'],['Measure','cmd:DIST','inqdist']],
  analyze:[['Analyze design','path:analyzedesign'],['Sun hours','cmd:SUNHOURS'],['Shadows','cmd:SUNSTUDY'],['Solar','cmd:SOLAR'],['Wind','cmd:WIND'],['Traffic','cmd:TRAFFIC'],
    ['Rain','cmd:RAINFLOW'],['Options','cmd:OPTIONS'],['Every analysis','tab:analyze']],
  present:[['Present design','path:presentdesign'],['Sheets','page:sheets'],['Rendered','cmd:RENDER'],['Walk','cmd:WALK'],['Section','cmd:SECTION'],
    ['2D drawing','view:drawing'],['Quantities','view:quantities'],['Export','act:m:exportset'],['Print','cmd:PLOT']]
};
/* the views each step works in, named in its card */
var BIM_CS_VIEWS={site:['site'],mass:['model3d'],building:['building','steel','parts'],analyze:[],present:['drawing','sheets','quantities']};
/* what a role puts first in a step; the step's own tools follow until there are nine */
var BIM_CS_ROLES={
  arch:{building:[['Section','cmd:SECTION']]},
  struct:{building:[['Column','cmd:COLUMN'],['Beam','cmd:BEAM'],['Footing','cmd:FOOTING'],['Steel','view:steel']],analyze:[['Structure','cmd:ANALYZE']]},
  civil:{site:[['Open LandXML','cmd:LANDXMLIN'],['Alignment','cmd:ALIGNMENT'],['Cut and fill','cmd:CUTFILL']]},
  geo:{site:[['Survey','cmd:SURVEY'],['Slopes','cmd:SLOPEMAP'],['Spot heights','cmd:SPOTELEV'],['Site notes','cmd:FIELDREPORT']]},
  survey:{site:[['Survey','cmd:SURVEY'],['Check a survey','cmd:SURVEYCHECK'],['Open LandXML','cmd:LANDXMLIN']]},
  mep:{building:[['Duct','craft:bim:duct'],['Pipe','craft:bim:pipe'],['Electrical','craft:bim:electrical'],['Equipment','craft:bim:mep.equipment']]},
  site:{present:[['Field report','cmd:FIELDREPORT'],['Markup','view:sheets'],['Tasks','cmd:WORKFLOW']]},
  manager:{present:[['Quantities','view:quantities'],['Tasks','cmd:WORKFLOW'],['Issue a set','cmd:ISSUESET']]}
};
/* the Menu: what stood in the four strips, the rail and the bar at the bottom. The projects open, the roles and the workspaces are lists of their own */
var BIM_CS_MENU=[
  ['Project',[['Home','cs:home'],['New project','cmd:NEW'],['Open a file','cmd:OPEN'],['Save','cmd:SAVE'],['Save as','cmd:SAVEAS'],['Redo','cmd:REDO'],['Versions','cmd:HISTORY'],['Close this project','cmd:CLOSE']]],
  ['Share',[['Send a link to look','cmd:LOOKLINK'],['Export','act:m:exportset'],['Print','cmd:PLOT'],['Workflow','cmd:WORKFLOW'],['Assistant','cmd:ASSISTANT'],['Connect Claude','cmd:CLAUDE'],['Share and sync','act:bim:hubsync'],['Sharing','act:bim:sharing']]],
  ['Panels',[['Properties','cs:props'],['Areas','cs:areas'],['Program, the room table','cs:program'],['Project Browser','tab:browser'],['Layers','tab:layers'],['Presentation','tab:presentation'],['Assets','tab:assets'],['Analyze','tab:analyze']]],
  ['Views',[['Project model','view:own'],['Building','view:building'],['Site','view:site'],['2D drawing','view:drawing'],['3D model','view:model3d'],['Parts','view:parts'],['Steel','view:steel'],
    ['Quantities','view:quantities'],['Sheets and markup','view:sheets'],['Schedules','page:schedules'],['Storeys apart','cmd:EXPLODEVIEW']]],
  ['Settings',[['Zoom','rail:zoom'],['Light or dark','rail:appear'],['Snaps','rail:snaps'],['Units','rail:units'],['Save image','rail:capture'],['Keyboard shortcuts','rail:help'],['User guide','cmd:DOCS']]],
  ['Screen',[['Light look','cs:light'],['Pin all tools','cs:full'],['Panel layouts\u2026','cs:layouts'],['Whole bottom line','cs:line'],['User interface','cs:ui']]]
];
function bimCsKind(id){var i=String(id).indexOf(':');return [id.slice(0,i),id.slice(i+1)];}
/* a step's tools for a role: Select stays first, the role's come next, then the step's own; none twice, nine at most, only those there */
function bimCsTools(step,role,has,touch){
  var own=BIM_CS_STEPS[step]||BIM_CS_STEPS.site,first=((BIM_CS_ROLES[role]||{})[step])||[],seen={},out=[];
  function put(t){if(out.length<BIM_CS_MOST&&!seen[t[1]]&&(!has||has(t[1]))){seen[t[1]]=1;out.push(t);}}
  if(own[0][1]==='cs:select')put(own[0]);
  if(touch)put(['Pan','cs:pan']);   /* a finger has no middle button */
  first.forEach(put);own.forEach(put);
  return out;
}
/* what is kept in this browser: {v, mode:'clean'|'full', panel, props, line, told}; before: this browser has used the app already */
function bimCsRead(s,before){
  var o=null,out={v:2,mode:'clean',panel:true,props:false,line:false,told:!before};
  try{o=JSON.parse(s||'null');}catch(e){o=null;}
  if(!o||typeof o!=='object')return out;
  if(o.mode==='full')out.mode='full';
  ['props','line'].forEach(function(k){out[k]=o[k]===true;});
  if(o.v===2)out.panel=o.panel!==false;   /* V389: open until it is shut; what was kept before was shut by the app, not by the person */
  out.told=o.told!==false;
  if(/^(top|left|right)$/.test(o.bar||''))out.bar=o.bar;   /* __acad3dV394: the toolbar's edge; none, the foot */
  return out;
}
/* Properties: open while something is selected, unless this selection's was shut; open when asked for or kept open */
function bimCsProps(o){return !!(o.keep||o.asked||(o.sel&&o.shut!==o.sel));}
/* the step in use: the one pressed, else the path's next, else the last */
function bimCsStep(picked,S){
  var i;
  if(picked&&BIM_CS_STEPS[picked])return picked;
  for(i=0;i<S.length;i++)if(S[i].next)return S[i].id;
  return 'present';
}
/* __acad3dV402: whose tools an open panel of the left brings: Analyze's and Presentation's are their steps' */
function bimCsFor(step,panel){
  var P={analyze:'analyze',presentation:'present'};
  return P.hasOwnProperty(panel)?P[panel]:step;
}
/* the keys that work now: [key, what it does]. s: {tool, n points, types (it takes typed points), runs (a run of points Enter ends), closes, face, sel, slide ('slide' while something is slid, 'move' while it is lifted or a face is pushed)} */
function bimCsKeys(s,mod){
  var out=[];
  if(s.slide)return [['Shift',s.slide==='move'?'move freely':'slide freely'],['0-9','type a distance'],['Esc','put it back']];   /* __acad3dV379 */
  if(s.tool){
    if(s.tab)return [['Tab',s.tab],['Enter','put it there'],['Esc','stop typing']];   /* __acad3dV393 */
    if(s.types)out.push(s.n?['0-9','type a length']:['x,y','type a point']);
    if(s.runs&&s.n)out.push(['Enter','finish']);
    if(s.types&&s.n)out.push(['U','last point back']);
    if(s.closes)out.push(['C','close']);
    if(s.runs&&s.n)out.push(['F8','straight']);
    return out.concat([['Esc','stop']]);
  }
  if(s.face)return [['0-9','type a distance'],['Enter','apply'],['Esc','stop']];
  if(s.sel)return [['Arrows','move']].concat(s.storeys?[['[ ]','storeys']]:[],[['Delete','remove'],[mod+' D','copy'],['Esc','let go']]);
  return out;
}
/* everything a person can press on the clean screen, All tools and Find a tool aside: for the test that nothing was lost */
function bimCsReach(){
  var R={},k;
  function add(t){R[t[1]]=1;}
  for(k in BIM_CS_STEPS)if(BIM_CS_STEPS.hasOwnProperty(k))BIM_CS_STEPS[k].forEach(add);
  BIM_CS_MENU.forEach(function(g){g[1].forEach(add);});
  return Object.keys(R);
}
export {
  BIM_CS_MENU, BIM_CS_STEPS, BIM_CS_VIEWS, bimCsFor, bimCsKeys, bimCsKind, bimCsProps, bimCsReach, bimCsRead,
  bimCsStep, bimCsTools
};
