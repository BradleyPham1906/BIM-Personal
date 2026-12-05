import { A3D, el } from '../core/state.js';
import { a3dToast } from '../core/app-util.js';
import { bimEarthwork } from '../survey/survey-check.js';
import { bimAlignScheduleRows, bimProfileScheduleRows } from '../site/alignment-profile.js';
import { BIM_MAT_COLS, bimMatRow, bimMergeRow } from '../bim/type-instance-params.js';
import { bimTriggerDownload } from '../annotation/annotation-pick.js';
import { bimFileStem } from '../io/project-file.js';
import { bimEsc } from '../layers/layer-manager.js';
import { bimDispNum } from '../properties/palette.js';
import { bimUsageNum, bimUsageSwatch } from '../properties/usages.js';
import { bimBuildRoomSchedule, bimLevelName } from '../views/schedules.js';
import {
  bimBuildAreaSchedule, bimBuildBeamSchedule, bimBuildCeilingSchedule, bimBuildDoorSchedule,
  bimBuildFootingSchedule, bimBuildWallSchedule, bimBuildWindowSchedule, bimUsageScheduleRows, bimUsageSummary
} from '../bim/usages-live-areas.js';
import { refreshBrowser } from '../sheets/presentation-panel.js';

  /* __acad3dV166b: the project's areas by usage, in Areas by usage's row: each usage, then the total */
  function bimAnzAreasHtml(){
    var s=bimUsageSummary(null),h='';
    if(!s.rows.length)return '<div class="a3d-anzcap">Give a room, a floor or a mass a usage in its Properties (USAGE).</div>';
    s.rows.forEach(function(g){
      var k,v=[];
      for(k in g.values)if(g.values.hasOwnProperty(k))v.push(k+' '+bimUsageNum(g.values[k]));
      h+='<div class="a3d-anzarea" data-anzarea="'+bimEsc(g.usage)+'"><div class="a3d-anzareahd">'+bimUsageSwatch(g.color)+'<span class="a3d-anzareanm">'+bimEsc(g.name)+'</span>'+
        '<span class="a3d-anzarean">'+g.count+'</span></div>'+
        '<div class="a3d-anzareav">GBA '+bimDispNum(g.GBA,2)+' \u00b7 GFA '+bimDispNum(g.GFA,2)+' \u00b7 NSA '+bimDispNum(g.NSA,2)+' m\u00b2</div>'+
        (v.length?'<div class="a3d-anzareav">'+bimEsc(v.join(', '))+'</div>':'')+
        (g.errors?'<div class="a3d-anzareav a3d-anzareaerr">'+g.errors+' formula error'+(g.errors===1?'':'s')+'</div>':'')+'</div>';
    });
    if(s.rows.length>1)h+='<div class="a3d-anzarea a3d-anzareatot"><div class="a3d-anzareahd"><span class="a3d-anzareanm">Total</span></div>'+
      '<div class="a3d-anzareav">GBA '+bimDispNum(s.total.GBA,2)+' \u00b7 GFA '+bimDispNum(s.total.GFA,2)+' \u00b7 NSA '+bimDispNum(s.total.NSA,2)+' m\u00b2</div></div>';
    return h;
  }
  function bimBuildColumnSchedule(){
    return A3D.objs.filter(function(o){return o.t==='solid'&&o.bim&&o.bim.type==='column';}).map(function(o){
      return bimMergeRow(bimMatRow(o),{name:o.name,width:o.bim.width,depth:o.bim.depth,height:o.bim.height,level:bimLevelName(o.bim.levelId)});
    });
  }
  var SCHEDULE_DEFS={
    room:{label:'Rooms',build:bimBuildRoomSchedule,cols:[{key:'number',label:'Number'},{key:'name',label:'Name'},{key:'level',label:'Level'},{key:'area',label:'Area (m\u00b2)',fmt:2},{key:'dept',label:'Department'},{key:'occupancy',label:'Occupancy'},{key:'loadFactor',label:'Load Factor (m²/person)',fmt:2},{key:'loadBasis',label:'Basis'},{key:'loadSrc',label:'Factor Source'},{key:'occupants',label:'Occupant Load'},{key:'finishFloor',label:'Floor'},{key:'finishWall',label:'Wall'},{key:'finishCeiling',label:'Ceiling'},{key:'source',label:'Source'}]},
    door:{label:'Doors',build:bimBuildDoorSchedule,cols:[{key:'name',label:'Name'},{key:'hostWall',label:'Host Wall'},{key:'width',label:'Width (m)',fmt:2},{key:'height',label:'Height (m)',fmt:2}]},
    window:{label:'Windows',build:bimBuildWindowSchedule,cols:[{key:'name',label:'Name'},{key:'hostWall',label:'Host Wall'},{key:'width',label:'Width (m)',fmt:2},{key:'height',label:'Height (m)',fmt:2},{key:'sillHeight',label:'Sill (m)',fmt:2}]},
    wall:{label:'Walls',build:bimBuildWallSchedule,cols:[{key:'name',label:'Name'},{key:'level',label:'Level'},{key:'length',label:'Length (m)',fmt:2},{key:'thickness',label:'Thickness (m)',fmt:2},{key:'height',label:'Height (m)',fmt:2},{key:'area',label:'Area (m\u00b2)',fmt:2}].concat(BIM_MAT_COLS)},
    ceiling:{label:'Ceilings',build:bimBuildCeilingSchedule,cols:[{key:'name',label:'Name'},{key:'level',label:'Level'},{key:'area',label:'Area (m\u00b2)',fmt:2},{key:'height',label:'Height (m)',fmt:2},{key:'thickness',label:'Thickness (m)',fmt:3}].concat(BIM_MAT_COLS)},
    column:{label:'Columns',build:bimBuildColumnSchedule,cols:[{key:'name',label:'Name'},{key:'level',label:'Level'},{key:'width',label:'Width (m)',fmt:2},{key:'depth',label:'Depth (m)',fmt:2},{key:'height',label:'Height (m)',fmt:2}].concat(BIM_MAT_COLS)},
    earthwork:{label:'Earthwork',build:bimEarthwork,cols:[{key:'pad',label:'Pad'},{key:'surface',label:'Surface'},{key:'padElev',label:'Pad Elevation (m)',fmt:3},{key:'padArea',label:'Pad Area (m\u00b2)',fmt:2},{key:'onSurface',label:'Measured (m\u00b2)',fmt:2},{key:'cut',label:'Cut (m\u00b3)',fmt:2},{key:'fill',label:'Fill (m\u00b3)',fmt:2},{key:'net',label:'Net Cut (m\u00b3)',fmt:2},{key:'method',label:'Method'},{key:'note',label:'Note'}]},   /* __acad3dV108 */
    footing:{label:'Isolated Footings',build:function(){return bimBuildFootingSchedule('footing');},cols:[{key:'name',label:'Name'},{key:'type',label:'Type'},{key:'host',label:'Under'},{key:'width',label:'Width (m)',fmt:2},{key:'length',label:'Length (m)',fmt:2},{key:'thickness',label:'Thickness (m)',fmt:2},{key:'volume',label:'Concrete (m\u00b3)',fmt:3},{key:'level',label:'Level'}]},   /* __acad3dV102 */
    stripfooting:{label:'Wall Foundations',build:function(){return bimBuildFootingSchedule('stripfooting');},cols:[{key:'name',label:'Name'},{key:'type',label:'Type'},{key:'host',label:'Under'},{key:'length',label:'Length (m)',fmt:2},{key:'width',label:'Width (m)',fmt:2},{key:'thickness',label:'Thickness (m)',fmt:2},{key:'volume',label:'Concrete (m\u00b3)',fmt:3},{key:'level',label:'Level'}]},
    beam:{label:'Beams',build:bimBuildBeamSchedule,cols:[{key:'name',label:'Name'},{key:'level',label:'Level'},{key:'span',label:'Span (m)',fmt:2},{key:'width',label:'Width (m)',fmt:2},{key:'depth',label:'Depth (m)',fmt:2},{key:'topY',label:'Top elev (m)',fmt:3}].concat(BIM_MAT_COLS)},
    alignment:{label:'Alignment',build:bimAlignScheduleRows,cols:[{key:'alignment',label:'Alignment'},{key:'pi',label:'PI'},{key:'station',label:'Station'},{key:'delta',label:'Deflection (\u00b0)'},{key:'turn',label:'Turn'},{key:'radius',label:'Radius (m)',fmt:3},{key:'tangent',label:'T (m)',fmt:3},{key:'length',label:'L (m)',fmt:3},{key:'external',label:'E (m)',fmt:3},{key:'pc',label:'PC'},{key:'pt',label:'PT'},{key:'note',label:'Note'}]},   /* __acad3dV127 */
    profile:{label:'Profile',build:bimProfileScheduleRows,cols:[{key:'alignment',label:'Alignment'},{key:'pvi',label:'PVI'},{key:'station',label:'Station'},{key:'elev',label:'Elevation (m)',fmt:3},{key:'gin',label:'Grade in (%)',fmt:3},{key:'gout',label:'Grade out (%)',fmt:3},{key:'L',label:'Curve L (m)',fmt:2},{key:'K',label:'K',fmt:2},{key:'kind',label:'Curve'},{key:'turn',label:'High / low point'},{key:'note',label:'Note'}]},
    usage:{label:'Areas by Usage',build:bimUsageScheduleRows,cols:[{key:'usage',label:'Usage'},{key:'level',label:'Level'},{key:'objects',label:'Objects'},{key:'gba',label:'GBA (m\u00b2)',fmt:2},{key:'gfa',label:'GFA (m\u00b2)',fmt:2},{key:'nsa',label:'NSA (m\u00b2)',fmt:2},{key:'values',label:'Formulas'}]},   /* __acad3dV131 */
    arealevel:{label:'Areas by Level',build:bimBuildAreaSchedule,cols:[{key:'level',label:'Level'},{key:'gross',label:'Gross (m\u00b2)',fmt:2},{key:'net',label:'Net (m\u00b2)',fmt:2},{key:'efficiency',label:'Efficiency (%)',fmt:1},{key:'rooms',label:'Rooms'},{key:'occupants',label:'Occupant Load'},{key:'note',label:'Note'}]}   /* __acad3dV105b */
  };
  /* __acad3dV74: schedules are a REGISTRY now, not a literal plus two hand-kept lists.

     The bug that forced this: SCHEDULE_DEFS had seven entries and the Project Browser listed
     six from a hardcoded array that omitted 'beam'. Since the only other chooser
     (#a3d-schedcat) is display:none, the Beams schedule was unreachable -- built, columned and
     CSV-exportable, with no way for a user to open it. Adding 'beam' to the literal would fix
     today and drift again on the next schedule; deriving every list from SCHEDULE_DEFS fixes
     the class, and is the same change that lets a domain pack register its own.

     A registered schedule needs nothing else: the renderer, the CSV export and the Project
     Browser all read this one object. BIM_MAT_COLS is published alongside so a domain that
     wants the Material / Volume / Mass takeoff columns reuses the same three rather than
     inventing a parallel set that formats differently. */
  function bimScheduleKeys(){
    var out=[],k;
    for(k in SCHEDULE_DEFS)if(SCHEDULE_DEFS.hasOwnProperty(k))out.push(k);
    return out;
  }
  function bimRegisterSchedule(spec){
    if(!spec||!spec.id||typeof spec.build!=='function')return false;
    if(!spec.cols||!spec.cols.length)return false;
    SCHEDULE_DEFS[spec.id]={label:spec.label||spec.id,build:spec.build,cols:spec.cols.slice()};
    bimSyncScheduleCats();
    if(el.browser)refreshBrowser();
    return true;
  }
  /* The category select is hidden (the Project Browser is the chooser), but it is still the
     element refreshSchedule and the CSV export read their category from -- so it has to carry
     every registered id or a registered schedule could be listed and then fail to open. */
  function bimSyncScheduleCats(){
    if(!el.schedcat)return;
    var keys=bimScheduleKeys(),h='',i,cur=el.schedcat.value;
    for(i=0;i<keys.length;i++)
      h+='<option value="'+bimEsc(keys[i])+'">'+bimEsc(SCHEDULE_DEFS[keys[i]].label)+'</option>';
    if(el.schedcat.innerHTML!==h){
      el.schedcat.innerHTML=h;
      if(cur&&SCHEDULE_DEFS[cur])el.schedcat.value=cur;
    }
  }
  function bimFmtScheduleValue(v,fmt){
    if(v===null||v===undefined)return '\u2014';
    if(fmt&&typeof v==='number')return v.toFixed(fmt);
    return String(v);
  }
  function bimScheduleToCSV(rows,columns){
    function esc(v){
      if(v===null||v===undefined)return '';
      var s=String(v);
      if(s.indexOf(',')>=0||s.indexOf('"')>=0||s.indexOf('\n')>=0)return '"'+s.replace(/"/g,'""')+'"';
      return s;
    }
    var lines=[columns.map(function(c){return esc(c.label);}).join(',')],i;
    for(i=0;i<rows.length;i++)lines.push(columns.map(function(c){return esc(rows[i][c.key]);}).join(','));
    return lines.join('\r\n');
  }
  function refreshSchedule(){
    if(!el.schedbody)return;
    var cat=el.schedcat?el.schedcat.value:'room';
    var def=SCHEDULE_DEFS[cat];
    if(!def){el.schedbody.innerHTML='';return;}
    var rows=def.build();
    if(!rows.length){el.schedbody.innerHTML='<div class="a3d-propnote">No '+def.label.toLowerCase()+' in the model yet.</div>';return;}
    var h='<table class="a3d-schedtbl"><thead><tr>';
    var i,j;
    for(j=0;j<def.cols.length;j++)h+='<th>'+def.cols[j].label+'</th>';
    h+='</tr></thead><tbody>';
    for(i=0;i<rows.length;i++){
      h+='<tr>';
      for(j=0;j<def.cols.length;j++)h+='<td>'+bimFmtScheduleValue(rows[i][def.cols[j].key],def.cols[j].fmt)+'</td>';
      h+='</tr>';
    }
    h+='</tbody></table><div class="a3d-propnote">'+rows.length+' '+def.label.toLowerCase()+'</div>';
    el.schedbody.innerHTML=h;
  }
  function bimExportScheduleCSV(){
    var cat=el.schedcat?el.schedcat.value:'room';
    var def=SCHEDULE_DEFS[cat];
    if(!def)return;
    var rows=def.build();
    if(!rows.length){a3dToast('No '+def.label.toLowerCase()+' to export');return;}
    var csv=bimScheduleToCSV(rows,def.cols);
    bimTriggerDownload(csv,bimFileStem()+'-'+def.label.toLowerCase()+'_schedule.csv','text/csv');
    a3dToast('Exported '+bimFileStem()+'-'+def.label.toLowerCase()+'_schedule.csv ('+rows.length+' rows)');
  }
export {
  SCHEDULE_DEFS, bimAnzAreasHtml, bimExportScheduleCSV, bimFmtScheduleValue, bimRegisterSchedule,
  bimScheduleKeys, bimScheduleToCSV, bimSyncScheduleCats, refreshSchedule
};
