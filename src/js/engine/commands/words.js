/* words.js -- V374 part B (docs/work-orders/v374/SPEC.md): the words people use at work, and the tools each leads to. Find a tool puts
   these first, before what it finds by the tools' own names. A row: [phrases, ids, a line said above the answers (only when typed in
   full)]. An id is a row of the search; craft:bim:<command> is BimCraft's, shown as the app's own command where that is the same tool.
   Every id is proven to exist (tests/unit/work-by-role.test.mjs). */
var BIM_WORDS_NONE='No tool here works this out. The nearest:';
var BIM_WORDS=[
  [['tool chest','markup tools','saved markups','my tools','symbols','hatch markup'],['cmd:MARKUP'],'Tools, in a sheet\u2019s Markup row, keeps markups and symbols ready; a right click adds one:'],
  [['marked-up pdf','import comments','import markups','review back','comments from pdf','merge markups'],['cmd:MARKUP'],'Comments, beside a sheet, has Bring in a marked-up PDF: each markup goes onto its sheet:'],   /* __acad3dV435 */
  [['detail number','view number','view title','drawing title','fill the sheet','arrange views'],['tab:presentation'],'Views fill a sheet as you press them, each numbered. To place one:'],   /* __acad3dV434 */
  [['viewport scale','view scale','drawing scale','scale list','zoom xp','custom scale'],['tab:presentation'],'Choose a view on a sheet: its scale is in the bottom bar. To place one:'],   /* __acad3dV433 */
  [['issue','bulletin','addendum','what changed','compare sheets','revision clouds'],['tab:presentation'],'Present has Issues of the set: issue it, see what changed since, cloud the changes:'],   /* __acad3dV432 */
  [['detail mark','section mark','elevation mark','callout bubble'],['tab:presentation'],'On a sheet, Detail mark is in the row of tools:'],
  [['markup legend','legend of markups','takeoff legend','room area','perimeter','cutout','measure angle'],['cmd:MARKUP'],'On a sheet, Markup has Measures: perimeter, room area, volume, angle, a legend that counts itself:'],   /* __acad3dV431 */
  [['markups list','markup table','comments table','custom columns'],['cmd:MARKUP'],'Comments, beside a sheet, has As a table: every markup of the set along the bottom:'],   /* __acad3dV429 */
  [['markup summary','comments summary','markup report','bluebeam'],['cmd:MARKUP'],'Comments, beside a sheet, makes a PDF of its list; Bluebeam and Acrobat list the markups of an exported sheet:'],
  [['punch list','punch item','snag','snag list','defect','deficiency'],['cmd:FIELDREPORT','cmd:MARKUP','cmd:WFAPPS'],'Punch items are pinned to the model in the Field report; on a sheet, as markups in Present:'],
  [['daily log','daily report','site diary','site report'],['cmd:FIELDREPORT'],'Daily reports are kept in the Field report:'],
  [['photo','progress photo','site photo'],['cmd:FIELDREPORT','cmd:FIELD','cmd:FACADE']],
  [['checklist','safety','inspection'],['cmd:FIELD']],
  [['rfi','submittal'],['cmd:FIELDREPORT','cmd:WORKFLOW'],BIM_WORDS_NONE],
  [['shop drawing'],['craft:detail:act:shop','cmd:WFAPPS']],
  [['task','to do','deadline','meeting','calendar'],['cmd:WORKFLOW']],
  [['transmittal','issue drawings'],['cmd:ISSUESET']],
  [['schedule'],['craft:bim:schedule','cmd:WORKFLOW']],
  [['door schedule','window schedule','room schedule'],['craft:bim:schedule']],
  [['gantt','programme','construction schedule'],['cmd:WORKFLOW']],
  [['price','cost','estimate','budget'],['craft:takeoff:act:prices','cmd:TAKEOFF']],
  [['compare revisions','revision','slip sheet'],['cmd:REVCLOUD','cmd:HISTORY','cmd:MARKUP']],
  [['civil 3d','landxml'],['cmd:LANDXMLOUT','cmd:LANDXMLIN']],
  [['clash','clash detection','coordination'],['craft:bim:clash','cmd:WFAPPS']],
  [['duct','hvac','ductwork'],['craft:bim:duct','craft:bim:mep.equipment']],
  [['pipe','plumbing'],['craft:bim:pipe','craft:civil:cmd:pipe']],
  [['panel schedule'],['craft:bim:schedule','craft:bim:electrical']],
  [['electrical','outlet','light fixture','lighting'],['craft:bim:electrical','craft:bim:build.electrical']],
  [['sprinkler'],['craft:bim:mep.equipment','craft:bim:loadfamily']],
  [['rebar','reinforcement'],['craft:detail:act:tool:footing','craft:detail:act:rc-sheets','craft:detail:act:report']],
  [['truss','joist','framing'],['craft:bim:framing']],
  [['base plate','steel connection'],['craft:detail:act:baseplate','craft:detail:act:sheartabs','cmd:DETAIL']],
  [['shear tab'],['craft:detail:act:sheartabs']],
  [['lot','draw a lot','draw the site','parcel','plot','site boundary','property boundary'],['cmd:DRAWLOT','cmd:PROPERTYLINE']],
  [['ai','assistant','ask','chat','chatbot','artificial intelligence','claude'],['cmd:ASSISTANT','cmd:CLAUDE']],
  [['share','share a link','send a link','send to a client','view only','web viewer'],['cmd:LOOKLINK']],
  [['connect claude','mcp'],['cmd:CLAUDE']],
  [['subdivide','subdivision','split the lot','split a lot','smaller lots','divide the land','plots','cul-de-sac'],['cmd:SPLITLOT']],
  [['parking','car park','parking lot','parking spaces','stalls'],['cmd:PARKING']],
  [['template','start from a template','homes','apartments','mixed use','warehouse','industrial','logistics'],['cmd:TEMPLATE']],
  [['set the gap','gap between','distance between','spacing'],['cmd:SETGAP','cmd:DISTRIBUTE']],
  [['room table','space program','room list','brief','department areas'],['cmd:PROGRAM','cmd:AREAS']],
  [['copy and paste','stack','put on top','tower on a podium'],['cmd:COPYCLIP','cmd:PASTECLIP']],
  [['select all of the same type','select similar','isolate','show only this'],['cmd:SELECTSIMILAR','cmd:ISOLATEOBJECTS','cmd:UNISOLATEOBJECTS']],
  [['light theme','dark theme','white background'],['cmd:LIGHTLOOK']],
  [['save the layout','panel layout','workspace layout','move the toolbar'],['cmd:PANELLAYOUTS']],
  [['update all views','refresh the sheets'],['cmd:UPDATEVIEWS','cmd:PLOT']],
  [['copy a floor','typical floor','duplicate storey','copy up'],['cmd:COPYUP','cmd:COPYDOWN','cmd:MAKEUNIQUE']],
  [['space evenly','spread out','equal spacing','equal gaps'],['cmd:DISTRIBUTE','cmd:ALIGN','cmd:ARRAYRECT']],
  [['retaining wall'],['craft:bim:wall','craft:civil:cmd:pad','craft:civil:cmd:geo-soil']],
  [['pile','foundation'],['craft:bim:foundation','craft:bim:model.footing']],
  [['load','moment','deflection'],['craft:bim:analysis']],
  [['storm drain','sewer','manhole','culvert','inlet'],['craft:civil:cmd:pipe','craft:civil:cmd:utilities']],
  [['boring','borehole','soil','groundwater','settlement','slope stability'],['craft:civil:cmd:geo-soil']],
  [['traverse','control survey'],['craft:civil:cmd:geo-survey','cmd:SURVEYCHECK']],
  [['earthwork'],['craft:civil:cmd:eg-earthwork','cmd:CUTFILL']],
  [['cut and fill'],['cmd:CUTFILL','craft:civil:cmd:eg-earthwork']],
  [['contour'],['craft:civil:cmd:ground-contours','cmd:SURVEY']],
  [['floor plan'],['craft:bim:plan','act:v:top','act:m:exportpdf']],
  [['print plan'],['act:m:exportpdf','cmd:PLOT']],
  [['north arrow'],['act:m:exportpdf','cmd:TRUENORTH'],'The printed plan carries the north:'],
  [['elevation'],['craft:bim:elevation','cmd:SPOTELEV','cmd:ELEVATIONMAP']],
  [['as-built'],['craft:civil:cmd:eg-progress','craft:bim:checks','craft:civil:cmd:gis-export']],
  [['heat load'],['cmd:CLIMATE'],BIM_WORDS_NONE],
  [['bearing capacity'],['craft:civil:cmd:geo-soil'],BIM_WORDS_NONE],
  [['change order'],['craft:takeoff:act:prices','cmd:WFAPPS'],BIM_WORDS_NONE]
];

/* ---- pure (tests/unit/work-by-role.test.mjs) ---- */
function bimWdPlain(s){
  return String(s==null?'':s).toLowerCase().replace(/-/g,' ').replace(/\s+/g,' ').replace(/^ | $/g,'').split(' ').map(function(w){
    return w.length>3&&/[^s]s$/.test(w)?w.slice(0,-1):w;}).join(' ');
}
/* WO-01: the ids a phrase leads to: a row's phrase that is it, then one that begins with it, then one that stands in it */
function bimWdFind(q,T){
  var p=bimWdPlain(q),out=[],seen={},pass,i,j,k,r,ph,hit;
  if(!p)return out;
  for(pass=0;pass<3;pass++)for(i=0;i<(T||[]).length;i++){
    r=T[i];hit=false;
    for(j=0;j<r[0].length&&!hit;j++){
      ph=bimWdPlain(r[0][j]);
      hit=pass===0?ph===p:pass===1?p.length>=3&&ph.indexOf(p)===0:(' '+p+' ').indexOf(' '+ph+' ')>=0;
    }
    if(hit)for(k=0;k<r[1].length;k++)if(!seen['$'+r[1][k]]){seen['$'+r[1][k]]=1;out.push(r[1][k]);}
  }
  return out;
}
/* the line to say above the answers, when one of its row's phrases was typed in full; or '' */
function bimWdNote(q,T){
  var p=bimWdPlain(q),i,j;
  for(i=0;p&&i<(T||[]).length;i++)if(T[i][2])for(j=0;j<T[i][0].length;j++)if(bimWdPlain(T[i][0][j])===p)return T[i][2];
  return '';
}
export { BIM_WORDS, bimWdFind, bimWdNote, bimWdPlain };
