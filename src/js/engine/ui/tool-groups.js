/* tool-groups.js -- V405 (docs/work-orders/v405/SPEC.md): the toolbar's tools in four groups a step: pick, make, change, know. Pure.
   A tool: {name, id, icon, lit, more}: icon, one of tool-icons.js or of the ribbon's own; lit, the drawing tools it lights for; more, its variants, itself first. The one
   used last is on the button. An id is one of clean-tools.js. Not here, for want of a command of their own: two lots merged (in the Lots card) and a building made again
   (Make building does it, once there is one). */
var BIM_TG_MOST=9;
function bimTgT(name,id,icon,lit,more){
  var t={name:name,id:id,icon:icon};
  if(lit)t.lit=lit;
  if(more)t.more=[{name:name,id:id,icon:icon}].concat(more.map(function(m){return {name:m[0],id:m[1],icon:m[2]};}));
  return t;
}
var BIM_TG_SELECT=bimTgT('Select','cs:select','select'),BIM_TG_PAN=bimTgT('Pan','cs:pan','pan'),
  BIM_TG_MEASURE=bimTgT('Measure','cmd:DIST','bim:dim',['inqdist','inqarea'],[['Measure area','cmd:AREA','area']]),BIM_TG_ROOM=bimTgT('Room','cmd:ROOM','bim:room',['room']);
/* step: [pick, make, change, know] */
var BIM_TG_STEPS={
  site:[[bimTgT('Address','cs:address','bim:findaddress')],
    [bimTgT('Lots','path:lots','lots',['lot'],[['Draw the lot','cmd:DRAWLOT','bim:property'],['Split the lot','cmd:SPLITLOT','split']])],
    [bimTgT('Zoning','cmd:ZONING','zoning')],
    [bimTgT('Map','cmd:MAP','bim:map',null,[['Around it','cmd:CONTEXT','bim:context'],['Data layers','cmd:DATALAYERS','bim:datalayers']]),bimTgT('Survey','cmd:SURVEY','survey'),BIM_TG_MEASURE]],
  mass:[[BIM_TG_SELECT],
    [bimTgT('Draw a mass','path:mass','mass',null,[['Box','act:box','box'],['Homes','path:kind:homes','homes'],['Mixed use','path:kind:mixed','mixed'],['Industrial','path:kind:industrial','industrial']])],
    [bimTgT('Push a face','cmd:PRESSPULL','bim:presspull'),bimTgT('Copy','cmd:COPY','dup',null,[['Copy up','cmd:COPYUP','bim:copyup'],['Array','cmd:ARRAYRECT','array']])],
    [bimTgT('Use','cmd:USAGE','bim:usage'),bimTgT('Cost','path:deal','cost'),BIM_TG_MEASURE]],
  building:[[BIM_TG_SELECT],
    [bimTgT('Wall','cmd:WALL','bim:wall',['wall']),bimTgT('Door','cmd:DOOR','bim:door',['door']),
      bimTgT('Window','cmd:WINDOW','bim:window',['window'],[['Facade openings','act:bim:facadeopenings','bim:facadeopenings'],['Facade generator','act:bim:facadegen','bim:facadegen']]),BIM_TG_ROOM,bimTgT('Stair','cmd:STAIR','bim:stair',['stair'])],
    [bimTgT('Make building','path:makebuilding','bim:makebuilding')],
    [BIM_TG_MEASURE]],
  analyze:[[bimTgT('Analyze design','path:analyzedesign','bim:checkmodel')],
    [bimTgT('Sun hours','cmd:SUNHOURS','sun',null,[['Solar','cmd:SOLAR','solar']]),bimTgT('Shadows','cmd:SUNSTUDY','shadow'),bimTgT('Wind','cmd:WIND','bim:wind'),bimTgT('Rain','cmd:RAINFLOW','rain'),bimTgT('Traffic','cmd:TRAFFIC','traffic')],
    [],
    [bimTgT('Options','cmd:OPTIONS','options')]],
  present:[[bimTgT('Present design','path:presentdesign','present')],
    [bimTgT('Rendered','cmd:RENDER','rendered'),bimTgT('Walk','cmd:WALK','v:walk'),bimTgT('Section','cmd:SECTION','bim:section')],
    [bimTgT('Sheets','page:sheets','bim:sheet')],
    [bimTgT('Export','act:m:exportset','exportset'),bimTgT('Print','cmd:PLOT','print')]],
  program:[[BIM_TG_SELECT],[BIM_TG_ROOM,bimTgT('Relations','cmd:BUBBLES','bim:bubbles')],[],[bimTgT('Areas','cs:areas','bim:areas'),BIM_TG_MEASURE]]
};
/* what a role puts first in Make: [name, id, icon] */
var BIM_TG_ROLES={
  arch:{building:[['Section','cmd:SECTION','bim:section']]},
  struct:{building:[['Column','cmd:COLUMN','bim:column'],['Beam','cmd:BEAM','bim:beam'],['Footing','cmd:FOOTING','bim:footing']],analyze:[['Structure','cmd:ANALYZE','bim:analyze']]},
  civil:{site:[['Open LandXML','cmd:LANDXMLIN','landxml'],['Alignment','cmd:ALIGNMENT','bim:alignment'],['Cut and fill','cmd:CUTFILL','cutfill']]},
  geo:{site:[['Slopes','cmd:SLOPEMAP','slopes'],['Spot heights','cmd:SPOTELEV','spot'],['Field report','cmd:FIELDREPORT','bim:fieldreport']]},
  survey:{site:[['Check a survey','cmd:SURVEYCHECK','surveycheck'],['Open LandXML','cmd:LANDXMLIN','landxml']]},
  mep:{building:[['Duct','craft:bim:duct','duct'],['Pipe','craft:bim:pipe','pipe'],['Electrical','craft:bim:electrical','electrical'],['Equipment','craft:bim:mep.equipment','equipment']]},
  site:{present:[['Field report','cmd:FIELDREPORT','bim:fieldreport'],['Workflow','cmd:WORKFLOW','workflow']]},
  manager:{present:[['Workflow','cmd:WORKFLOW','workflow'],['Issue a set','cmd:ISSUESET','issue']]}
};
/* what a tool does, where it is not a command that says so itself */
var BIM_TG_SAY={
  'cs:select':'pick what is in the drawing','cs:pan':'move the view with one finger','cs:address':'find the lot by its address','path:lots':'choose the lot from those around',
  'path:mass':'the first mass, from the lot and its limits','path:kind:homes':'a first design of homes','path:kind:mixed':'a first design of shops with homes above','path:kind:industrial':'a first design of a warehouse',
  'path:deal':'what it costs, earns and yields','path:makebuilding':'walls, floors and roofs from the masses, and again after a change','path:analyzedesign':'sun hours and a year of sun, in one press',
  'path:presentdesign':'the sheets, made from the model','page:sheets':'the set of sheets','cs:areas':'the areas against what is asked for','act:box':'a box by its corner and sizes',
  'act:bim:facadeopenings':'openings laid out on a facade','act:bim:facadegen':'a facade from a pattern','act:m:exportset':'PDF, DWG, IFC and more in one zip'
};
/* a step's groups for a role, a finger's Pan among them; nothing twice */
function bimTgGroups(step,role,touch){
  var G=BIM_TG_STEPS[step]||BIM_TG_STEPS.site,own=((BIM_TG_ROLES[role]||{})[step])||[],ids={};
  own.forEach(function(t){ids[t[1]]=1;});
  return G.map(function(g,i){
    var L=g.filter(function(t){return !ids[t.id];});
    if(i===0&&touch)L=L.concat([BIM_TG_PAN]);   /* a finger has no middle button */
    return i===1?own.map(function(t){return bimTgT(t[0],t[1],t[2]);}).concat(L):L;
  });
}
/* the same as rows [name, id, the first drawing tool it lights for], every variant after its tool */
function bimTgFlat(groups){
  var out=[],seen={};
  groups.forEach(function(g){g.forEach(function(t){(t.more||[t]).forEach(function(v){
    if(seen[v.id])return;
    seen[v.id]=1;out.push(t.lit&&v.id===t.id?[v.name,v.id,t.lit[0]]:[v.name,v.id]);
  });});});
  return out;
}
/* what is on a tool's button: the variant used last, or the tool itself; how many ways it has */
function bimTgPick(tool,used){
  var m=tool.more||[],v=tool,i;
  for(i=0;i<m.length;i++)if(m[i].id===used[tool.id])v=m[i];
  return {slot:tool.id,name:v.name,id:v.id,icon:v.icon,more:m.length};
}
/* the first n tools that are there, a line between two groups that both show something; and the others that are there */
function bimTgRow(groups,has,n){
  var row=[],more=[],left=n;
  groups.forEach(function(g){
    var first=true;
    g.forEach(function(t){
      if(!has(t.id))return;
      if(left<=0){more.push(t);return;}
      if(first&&row.length)row.push({line:true});
      first=false;row.push(t);left--;
    });
  });
  return {row:row,more:more};
}
function bimTgTip(name,key,hint){return name+(key?' ('+key+')':'')+(hint?': '+hint:'');}
export {
  BIM_TG_MOST, BIM_TG_ROLES, BIM_TG_SAY, BIM_TG_STEPS, bimTgFlat, bimTgGroups, bimTgPick, bimTgRow, bimTgTip
};
