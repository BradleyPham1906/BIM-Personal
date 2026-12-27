import { BIM_TG_MOST, BIM_TG_ROLES, BIM_TG_STEPS, bimTgFlat, bimTgGroups, bimTgRow } from './tool-groups.js';

/* clean-tools.js -- V377 (docs/work-orders/v377/SPEC.md): what the clean screen shows. Pure. Nothing here removes a tool: the nine of a
   step are a way in; All tools is the ribbon as it was, the Menu holds what stood round the drawing, and Find a tool finds every one.
   An id is a row of Find a tool (cmd:, act:, craft:), path: a button of the path's cards, tab: a panel of the left rail, view: a view of
   V349b, rail: one of the rail's menus, or cs: a move of the clean screen itself. */
/* __acad3dV405: the tools are tool-groups.js's; here as rows [name, id, the drawing tool it lights for], step by step */
var BIM_CS_STEPS=(function(){var o={},k;for(k in BIM_TG_STEPS)o[k]=bimTgFlat(BIM_TG_STEPS[k]);return o;})(),BIM_CS_ROLES=BIM_TG_ROLES;
/* the views each step works in, named in its card */
var BIM_CS_VIEWS={site:['site'],mass:['model3d'],building:['building','steel','parts'],analyze:[],present:['drawing','sheets','quantities']};
/* the Menu: the project, and what is sent of it. The projects open are a list of their own; everything else has its own zone (places.js, V404) */
var BIM_CS_MENU=[
  ['Project',[['Home','cs:home'],['New project','cmd:NEW'],['Open a file','cmd:OPEN'],['Save','cmd:SAVE'],['Save as','cmd:SAVEAS'],['Versions','cmd:HISTORY'],['Close this project','cmd:CLOSE']]],
  ['Share',[['Send a link to look','cmd:LOOKLINK'],['Export','act:m:exportset'],['Print','cmd:PLOT'],['Save a picture','rail:capture'],['Workflow','cmd:WORKFLOW'],['Sync with GitHub','act:bim:hubsync'],['People and roles','act:bim:sharing'],['Connect Claude','cmd:CLAUDE']]]
];
/* Settings, at the rail's foot: how the app is, not what is in the project */
var BIM_CS_SET=[
  ['Settings',[['Look','rail:appear'],['Snaps','rail:snaps'],['Units','rail:units'],['Keyboard shortcuts','rail:help'],['User guide','cmd:DOCS']]],
  ['Screen',[['Pin all tools','cs:full'],['Panel layouts\u2026','cs:layouts'],['Whole bottom line','cs:line'],['User interface','cs:ui']]]
];
/* the left: its panels, and the views listed in Project */
var BIM_CS_LEFT=[['Project','tab:browser'],['Layers','tab:layers'],['Library','tab:assets'],['Analyze','tab:analyze'],['Present','tab:presentation'],['Project model','view:own'],['Building','view:building'],['Civil','view:site'],['2D drawing','view:drawing'],
  ['3D model','view:model3d'],['Parts','view:parts'],['Steel','view:steel'],['Quantities','view:quantities'],['Sheets and markup','view:sheets'],['Schedules','page:schedules']];
/* what the drawing shows, under Display of the view buttons */
var BIM_CS_SHOW=[['Storeys apart','cmd:EXPLODEVIEW'],['Side lengths','act:v:lengths']];
function bimCsKind(id){var i=String(id).indexOf(':');return [id.slice(0,i),id.slice(i+1)];}
/* the nine a step starts with, for a role */
function bimCsTools(step,role,has,touch){
  return bimTgRow(bimTgGroups(step,role,touch),has||function(){return true;},BIM_TG_MOST).row.filter(function(t){return !t.line;}).map(function(t){return [t.name,t.id];});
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
/* __acad3dV404: what stands in each zone (places.js), for every step and role: read by the tests that a thing has one home and that nothing was lost */
function bimCsZones(){
  var Z={bar:['cs:projects','cs:program','cmd:UNDO','cmd:REDO','cs:find','cmd:ASSISTANT','cmd:LOOKLINK','cs:props'],left:BIM_CS_LEFT.map(function(t){return t[1];}),tools:['cs:pan'],card:['path:lots','path:mass','path:makebuilding','path:analyzedesign','path:presentdesign'],
    right:['cs:props','cs:areas','cmd:ASSISTANT'],view:['nav:flip','nav:show','rail:zoom','path:deal'].concat(BIM_CS_SHOW.map(function(t){return t[1];})),line:['rail:units'],menu:[],set:[]},k,r;
  function to(z){return function(t){if(Z[z].indexOf(t[1])<0)Z[z].push(t[1]);};}
  for(k in BIM_CS_STEPS)BIM_CS_STEPS[k].forEach(to('tools'));
  for(r in BIM_CS_ROLES)for(k in BIM_CS_ROLES[r])BIM_CS_ROLES[r][k].forEach(to('tools'));
  for(k in BIM_CS_VIEWS)BIM_CS_VIEWS[k].forEach(function(v){to('card')(['','view:'+v]);});
  BIM_CS_MENU.forEach(function(g){g[1].forEach(to('menu'));});
  BIM_CS_SET.forEach(function(g){g[1].forEach(to('set'));});
  return Z;
}
function bimCsReach(){
  var Z=bimCsZones(),R={},k;
  for(k in Z)Z[k].forEach(function(id){R[id]=1;});
  return Object.keys(R);
}
export {
  BIM_CS_MENU, BIM_CS_SET, BIM_CS_SHOW, BIM_CS_STEPS, BIM_CS_VIEWS, bimCsFor, bimCsKeys, bimCsKind,
  bimCsProps, bimCsReach, bimCsRead, bimCsStep
};
