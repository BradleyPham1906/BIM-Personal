/* roles.js -- V374 part D (docs/work-orders/v374/SPEC.md): what a person does, and what they start with. Pure. A role is a workspace of
   V347b, the ribbon tab to stand on under All tools, and a few tools; it hides nothing. A tool's id is a row of Find a tool
   (cmd:, act:, craft:), or path: a button of the path's cards, field: a page of the Field report, wf: a page of Workflow, tab: a panel
   of the left rail. Each starts in a project with nothing in it: what needs a drawing or a surface first (print the plan, cut and
   fill between surfaces, export LandXML, check a surface) is not here. */
var BIM_ROLES=[
  {id:'arch',name:'Architect',ws:'build',tab:'arch',does:[['Address of the site','cmd:FINDADDRESS'],['Draw a mass','path:mass'],['Wall','cmd:WALL'],
    ['Room','cmd:ROOM'],['Section','craft:bim:section'],['Sheets and boards','tab:presentation']]},
  {id:'struct',name:'Structural engineer',ws:'build',tab:'struct',does:[['Open the building','path:building'],['Column','cmd:COLUMN'],['Beam','cmd:BEAM'],
    ['Footing','craft:bim:model.footing'],['Structural analysis','cmd:ANALYZE'],['Steel connections','cmd:DETAIL']]},
  {id:'civil',name:'Civil engineer',ws:'site',tab:'a3dmassing',does:[['Address and ground','cmd:FINDADDRESS'],['Open LandXML','cmd:LANDXMLIN'],['Alignment','cmd:ALIGNMENT'],
    ['Pipes','craft:civil:cmd:pipe'],['Parking lot','craft:civil:cmd:parking'],['Earthwork','craft:civil:cmd:eg-earthwork']]},
  {id:'geo',name:'Geotechnical engineer',ws:'site',tab:'a3dmassing',does:[['Address and ground','cmd:FINDADDRESS'],['Soils and slopes','craft:civil:cmd:geo-soil'],['Survey points','cmd:SURVEY'],
    ['Retaining wall','cmd:WALL'],['Site notes and photos','field:items']]},
  {id:'survey',name:'Surveyor',ws:'site',tab:'a3dmassing',does:[['Survey points','cmd:SURVEY'],['Survey adjustment','craft:civil:cmd:geo-survey'],['Property line','cmd:PROPERTYLINE'],
    ['Open LandXML','cmd:LANDXMLIN'],['Address and ground','cmd:FINDADDRESS']]},
  {id:'mep',name:'MEP engineer',ws:'build',tab:'arch',does:[['Open the building','path:building'],['Duct','craft:bim:duct'],['Pipe','craft:bim:pipe'],
    ['Electrical','craft:bim:electrical'],['Equipment','craft:bim:mep.equipment'],['Clash check','craft:bim:clash']]},
  {id:'site',name:'On site',ws:'issue',tab:'a3dannotate',does:[['Punch item','field:items'],['Daily report','field:day'],['Drawings','cmd:MARKUP'],
    ['Checklist','cmd:FIELD'],['Tasks','wf:tasks']]},
  {id:'manager',name:'Manager',ws:'price',tab:'a3dmanage',does:[['Quantities','cmd:TAKEOFF'],['Prices','craft:takeoff:act:prices'],['Tasks and dates','wf:tasks'],
    ['Punch list','field:items'],['Issue a set','cmd:ISSUESET'],['Work in every app','cmd:WFAPPS']]}
];
/* what asks for a wider screen than a phone's, so a phone does not offer it */
var BIM_ROLE_WIDE=['craft:bim:clash'];

/* WO-05: a role's start: the tools that are there, six at most */
function bimRoStart(R,id,has){
  var i,r;
  for(i=0;R&&i<R.length;i++)if(R[i].id===id){
    r=R[i];
    return {id:r.id,name:r.name,ws:r.ws,tab:r.tab,does:r.does.filter(function(d){return has(d[1]);}).slice(0,6)};
  }
  return null;
}
/* the choice as this browser keeps it: a role's id, 'no' when the question was passed over, '' when it was never answered */
function bimRoRead(s,R){return s==='no'||bimRoStart(R,s,function(){return false;})?s:'';}
/* "an architect", "a surveyor": the words of Home's heading */
function bimRoHead(r){
  if(r.id==='site')return 'Start on site';
  return 'Start as '+(/^(MEP|[AEIO])/.test(r.name)?'an ':'a ')+(r.id==='mep'?r.name:r.name.charAt(0).toLowerCase()+r.name.slice(1));
}
/* what a tool's id is: [kind, the rest] */
function bimRoKind(id){var i=id.indexOf(':'),k=id.slice(0,i);return /^(path|field|wf|tab)$/.test(k)?[k,id.slice(i+1)]:['cmd',id];}
export { BIM_ROLES, BIM_ROLE_WIDE, bimRoHead, bimRoKind, bimRoRead, bimRoStart };
